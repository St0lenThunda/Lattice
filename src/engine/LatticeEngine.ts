export interface Point {
  x: number
  y: number
}

export type Rail = 'top' | 'bottom' | 'left' | 'right'

export const TABLE_WIDTH = 100
export const TABLE_HEIGHT = 50
export const BALL_RADIUS = 1.15

export interface GeometricData {
  type: 'kick' | 'cut'
  actual: Point
  ghost: Point
  natural: Point
  naturalGhost: Point
  target?: Point
}

/**
 * Calculates the aim point on a rail to hit a target ball from a cue ball.
 * account for Side English AND Vertical Spin (Draw/Follow).
 * 
 * @param sideSpin - Horizontal spin (-1 to 1)
 * @param verticalSpin - Vertical spin (-1 to 1, Follow is +, Draw is -)
 */
export function calculateKickPoint(cue: Point, target: Point, rail: Rail, sideSpin: number = 0, verticalSpin: number = 0): GeometricData {
  const natural = calculateNaturalAim(cue, target, rail)
  const actual = { ...natural } // Simplified for now, spin logic inside

  // Ghost ball is where cue ball hits target AFTER rail bounce
  const ghost = calculateGhostBall(actual, target)
  const naturalGhost = calculateGhostBall(natural, target)
  
  return { type: 'kick', natural, actual, ghost, naturalGhost }
}

export function calculateKickAim(cue: Point, target: Point, rail: Rail, sideSpin: number = 0, verticalSpin: number = 0): Point {
  const natural = calculateNaturalAim(cue, target, rail)
  
  // Side English Shift (Heuristic)
  // Positive shift = longer, Negative = shorter
  const sideShift = sideSpin * 10 
  
  // Vertical Spin Shift (Heuristic)
  // Follow (Positive) tends to tighten the angle (shorter)
  // Draw (Negative) tends to widen the angle (longer)
  const verticalShift = verticalSpin * -6 

  const totalShift = sideShift + verticalShift

  if (rail === 'bottom' || rail === 'top') {
    return { x: natural.x + totalShift, y: natural.y }
  } else {
    return { x: natural.x, y: natural.y + totalShift }
  }
}

/**
 * Pure geometric reflection point (No spin)
 */
export function calculateNaturalAim(cue: Point, target: Point, rail: Rail): Point {
  let reflectedTarget: Point

  switch (rail) {
    case 'bottom':
      reflectedTarget = { x: target.x, y: 2 * TABLE_HEIGHT - target.y }
      break
    case 'top':
      reflectedTarget = { x: target.x, y: -target.y }
      break
    case 'left':
      reflectedTarget = { x: -target.x, y: target.y }
      break
    case 'right':
      reflectedTarget = { x: 2 * TABLE_WIDTH - target.x, y: target.y }
      break
  }

  const dx = reflectedTarget.x - cue.x
  const dy = reflectedTarget.y - cue.y
  
  if (rail === 'bottom') {
    const t = (TABLE_HEIGHT - cue.y) / dy
    return { x: cue.x + t * dx, y: TABLE_HEIGHT }
  } else if (rail === 'top') {
    const t = -cue.y / dy
    return { x: cue.x + t * dx, y: 0 }
  } else if (rail === 'left') {
    const t = -cue.x / dx
    return { x: 0, y: cue.y + t * dy }
  } else {
    const t = (TABLE_WIDTH - cue.x) / dx
    return { x: TABLE_WIDTH, y: cue.y + t * dy }
  }
}

/**
 * Calculates the "Ghost Ball" position.
 * This is the point the cue ball must reach to hit the target ball on the correct line.
 */
export function calculateGhostBall(aimPoint: Point, target: Point): Point {
  const dx = target.x - aimPoint.x
  const dy = target.y - aimPoint.y
  const dist = Math.sqrt(dx * dx + dy * dy)
  
  const unitX = dx / dist
  const unitY = dy / dist
  
  // The ghost ball center is 2 * Radius away from the target center on the aiming line (extended back)
  return {
    x: target.x + (2 * BALL_RADIUS) * unitX,
    y: target.y + (2 * BALL_RADIUS) * unitY
  }
}
/**
 * Traces a multi-rail path starting FROM the cue ball.
 */
export function calculateThreeRailPath(start: Point, aim: Point, bounces = 3): any {
  const points: Point[] = [start]
  let currentPos = { ...start }
  // Aim is just a direction vector
  let dx = aim.x - start.x
  let dy = aim.y - start.y
  
  // Normalize vector for consistent intersection math
  const mag = Math.sqrt(dx*dx + dy*dy)
  if (mag > 0) {
    dx /= mag
    dy /= mag
  }

  for (let i = 0; i < bounces; i++) {
    // Find next intersection with rails (0,0 to 100,50)
    let t = Infinity
    let nextRail: Rail | null = null
    
    // Check Top (y=0)
    if (dy < -0.0001) {
      const tTop = -currentPos.y / dy
      if (tTop > 0.001 && tTop < t) { t = tTop; nextRail = 'top' }
    }
    // Check Bottom (y=50)
    if (dy > 0.0001) {
      const tBottom = (TABLE_HEIGHT - currentPos.y) / dy
      if (tBottom > 0.001 && tBottom < t) { t = tBottom; nextRail = 'bottom' }
    }
    // Check Left (x=0)
    if (dx < -0.0001) {
      const tLeft = -currentPos.x / dx
      if (tLeft > 0.001 && tLeft < t) { t = tLeft; nextRail = 'left' }
    }
    // Check Right (x=100)
    if (dx > 0.0001) {
      const tRight = (TABLE_WIDTH - currentPos.x) / dx
      if (tRight > 0.001 && tRight < t) { t = tRight; nextRail = 'right' }
    }

    if (t === Infinity || t > 200) break // Safety break

    // Move to intersection
    currentPos = {
      x: currentPos.x + dx * t,
      y: currentPos.y + dy * t
    }
    points.push(currentPos)

    // Reflect
    if (nextRail === 'top' || nextRail === 'bottom') dy = -dy
    else dx = -dx
  }

  return {
    points,
    svgPoints: points.map(p => `${p.x},${p.y}`).join(' ')
  }
}

/**
 * Plus System Math (Short to Long)
 * Formula: 3rd Rail = Start + Aim
 */
export function calculatePlusAim(start: Point, targetValue: number): Point {
  const startValue = (start.y / TABLE_HEIGHT) * 40 // Simplified mapping
  const aimValue = targetValue - startValue
  return { x: TABLE_WIDTH, y: (aimValue / 40) * TABLE_HEIGHT }
}

export function calculateCutShot(cue: Point, target: Point, pocket: Point): GeometricData {
  const dx = pocket.x - target.x
  const dy = pocket.y - target.y
  const dist = Math.sqrt(dx*dx + dy*dy)
  
  const unitX = dx / dist
  const unitY = dy / dist
  
  // Ghost ball is 2*Radius away from target, exactly opposite the pocket
  const ghost = {
    x: target.x - (2 * BALL_RADIUS) * unitX,
    y: target.y - (2 * BALL_RADIUS) * unitY
  }
  
  return { type: 'cut', actual: ghost, ghost, natural: ghost, naturalGhost: ghost }
}
