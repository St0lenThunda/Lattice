import { type Point, TABLE_WIDTH, TABLE_HEIGHT } from './LatticeEngine'

export interface DrillTarget {
  id: string
  position: Point
  description: string
}

export interface DrillState {
  currentDrillId: string
  cueBallPosition: Point
  targets: DrillTarget[]
  currentTargetIndex: number
  isComplete: boolean
}

/**
 * Generates a set of targets for the Corner-5 Mastery drill.
 * In this drill, the cue ball is fixed at Diamond 5 (Bottom Rail).
 */
export function generateCorner5Drill(): DrillState {
  // Diamond 5 on bottom rail (0-8 scale) 
  // X = 5 * (100 / 8) = 62.5
  // Y = 50 (Bottom)
  const cuePos = { x: 62.5, y: 47.5 } // Slightly offset from rail for realism

  const targets: DrillTarget[] = [
    { 
      id: 'c5-1', 
      position: { x: 20, y: 10 }, 
      description: 'Long Corner' 
    },
    { 
      id: 'c5-2', 
      position: { x: 40, y: 25 }, 
      description: 'Center Table' 
    },
    { 
      id: 'c5-3', 
      position: { x: 10, y: 40 }, 
      description: 'Deep Rail' 
    }
  ]

  return {
    currentDrillId: 'corner-5-mastery',
    cueBallPosition: cuePos,
    targets,
    currentTargetIndex: 0,
    isComplete: false
  }
}

/**
 * Logic for the "Ladder" Drill:
 * Move cue ball from Diamond 1 to 5, keeping the target fixed.
 */
export function generateLadderDrill(): DrillState {
  const targetPos = { x: 15, y: 10 }
  
  const targets: DrillTarget[] = [1, 2, 3, 4, 5].map(diamond => ({
    id: `ladder-${diamond}`,
    position: targetPos,
    description: `From Diamond ${diamond}`
  }))

  return {
    currentDrillId: 'ladder-drill',
    cueBallPosition: { x: 1 * (100/8), y: 47.5 }, // Initial pos
    targets,
    currentTargetIndex: 0,
    isComplete: false
  }
}
