<script setup lang="ts">
import { ref, computed, watch, onMounted } from 'vue'
import { 
  type Point, 
  type Rail, 
  calculateKickPoint, 
  calculateCutShot,
  calculateThreeRailPath,
  BALL_RADIUS 
} from '../engine/LatticeEngine'

const props = defineProps<{
  showGhostBall: boolean
  showBaseline: boolean
  showAimLine: boolean 
  shotMode?: 'kick' | 'cut'
  sideSpin: number
  verticalSpin: number
  shotSpeed: number
  activeSystems: string[]
  activeTutorialStep: number
  drillCuePos?: Point | null
  drillTargetPos?: Point | null
  tutorialAimTarget?: Point | null
  cuePos: Point
  aimTarget: Point
  lockPositions?: boolean
  highlightDiamonds?: boolean
  showSolution?: boolean
  tutorialCallouts?: Array<{x: number, y: number, text: string, arrowTo?: Point}>
}>()

const emit = defineEmits([
  'drillAttempt',
  'update:cuePos',
  'update:aimTarget',
  'update:pathPoints'
])

// Simulation State
const isSimulating = ref(false)
const hoveredTrack = ref<number | null>(null)
const simCuePos = ref<Point | null>(null)
const simTargetPos = ref<Point | null>(null)
const pathPoints = ref<Point[]>([])

// Local table state
const internalCueBall = ref<Point>({ x: 25, y: 25 })
const internalTargetBall = ref<Point>({ x: 75, y: 25 })
const internalPocketTarget = ref<Point>({ x: 100, y: 0 })
const activeRail = ref<Rail>('bottom')
const userAimTarget = ref<Point | null>(null)

const cueBall = computed(() => {
  const base = (isSimulating.value && simCuePos.value) ? simCuePos.value : (props.drillCuePos || internalCueBall.value)
  // Clamp to table boundaries (0-100, 0-50)
  return {
    x: Math.max(0, Math.min(100, base.x)),
    y: Math.max(0, Math.min(50, base.y))
  }
})

const diamonds = computed(() => {
  const pts = []
  // Top Rail (Aim Rail - F): 1, 2, 3... starting from left
  for (let i = 1; i < 8; i++) {
    const x = i * 12.5
    pts.push({ x, y: 0, label: i.toString(), f: i })
  }
  // Bottom Rail (D & T): 
  // D = 5, 4.5, 4... from left
  // T = 1, 2, 3... from right
  for (let i = 0; i <= 8; i++) {
    const x = i * 12.5
    pts.push({ 
      x, y: 50, 
      label: i.toString(), 
      d: 5 - (i * 0.5),
      t: (8 - i)
    })
  }
  // Short Rail (Left - D continuation): 6, 7, 8...
  for (let i = 1; i < 4; i++) {
    const y = 50 - (i * 12.5) // going up from corner
    pts.push({ x: 0, y, label: i.toString(), d: 5 + i })
  }
  return pts
})

const targetBall = computed(() => {
  const base = (isSimulating.value && simTargetPos.value) ? simTargetPos.value : (props.drillTargetPos || internalTargetBall.value)
  return {
    x: Math.max(0, Math.min(100, base.x)),
    y: Math.max(0, Math.min(50, base.y))
  }
})

const activeAimTarget = computed(() => {
  if (isSimulating.value && simTargetPos.value) return simTargetPos.value
  if (dragMode.value === 'aim') return userAimTarget.value
  return userAimTarget.value || props.tutorialAimTarget || diamondData.value?.actual || null
})

const diamondData = computed(() => {
  if (props.shotMode === 'kick') {
    return calculateKickPoint(cueBall.value, targetBall.value, activeRail.value)
  } else {
    const cutData = calculateCutShot(cueBall.value, targetBall.value, internalPocketTarget.value)
    if (!cutData) return null
    const { actual, ghost, natural, naturalGhost } = cutData
    return { type: 'cut', actual, ghost, natural, naturalGhost, target: internalPocketTarget.value }
  }
})

const threeRailPath = computed(() => {
  if (props.shotMode !== 'kick' || !activeAimTarget.value) return null
  try {
    const path = calculateThreeRailPath(cueBall.value, activeAimTarget.value)
    emit('update:pathPoints', path.points)
    return path
  } catch (e) {
    return null
  }
})

const collisionGhostBall = computed(() => {
  if (!threeRailPath.value || !targetBall.value) return null
  
  const ballRadius = BALL_RADIUS
  const points = threeRailPath.value.points
  
  for (let i = 0; i < points.length - 1; i++) {
    const p1 = points[i]
    const p2 = points[i+1]
    const dx = p2.x - p1.x
    const dy = p2.y - p1.y
    const segLen = Math.sqrt(dx*dx + dy*dy)
    if (segLen === 0) continue

    const ux = dx / segLen
    const uy = dy / segLen
    const tx = targetBall.value.x - p1.x
    const ty = targetBall.value.y - p1.y
    const proj = tx * ux + ty * uy
    
    if (proj < -ballRadius || proj > segLen + ballRadius) continue

    const distSq = (tx*tx + ty*ty) - (proj*proj)
    if (distSq < (ballRadius * 2)**2) {
      const a = 1
      const b = -2 * proj
      const c = (tx*tx + ty*ty) - (ballRadius * 2)**2
      const disc = b*b - 4*a*c
      if (disc >= 0) {
        const d_impact = (-b - Math.sqrt(disc)) / (2 * a)
        if (d_impact >= 0 && d_impact <= segLen) {
          return { x: p1.x + d_impact * ux, y: p1.y + d_impact * uy }
        }
      }
    }
  }
  return null
})

// Reset manual aim when tutorial target changes
watch(() => props.tutorialAimTarget, (newTarget) => {
  if (newTarget) userAimTarget.value = { ...newTarget }
  else userAimTarget.value = null
}, { immediate: true })

watch(() => props.drillTargetPos, () => {
  userAimTarget.value = null
})

// Sync internal balls with tutorial overrides
watch(() => props.drillCuePos, (newPos) => {
  if (newPos) internalCueBall.value = { ...newPos }
}, { immediate: true })

watch(() => props.drillTargetPos, (newPos) => {
  if (newPos) internalTargetBall.value = { ...newPos }
}, { immediate: true })

// Calculate distance between two points
const getDist = (p1: Point, p2: Point) => Math.sqrt(Math.pow(p2.x - p1.x, 2) + Math.pow(p2.y - p1.y, 2))

const getPointSegmentDist = (p: Point, a: Point, b: Point) => {
  const dx = b.x - a.x
  const dy = b.y - a.y
  const l2 = dx*dx + dy*dy
  if (l2 === 0) return getDist(p, a)
  const t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / l2))
  return getDist(p, { x: a.x + t * dx, y: a.y + t * dy })
}

// Drag and Drop Logic
const isDragging = ref(false)
const dragMode = ref<'cue' | 'target' | 'aim' | null>(null)
const poolTableRef = ref<SVGSVGElement | null>(null)

const startDragging = (mode: 'cue' | 'target' | 'aim') => {
  if (props.lockPositions && mode !== 'aim') return
  isDragging.value = true
  dragMode.value = mode
  document.body.style.cursor = 'grabbing'
  window.addEventListener('mousemove', handleDrag)
  window.addEventListener('mouseup', stopDragging)
  window.addEventListener('touchmove', handleDrag, { passive: false })
  window.addEventListener('touchend', stopDragging)
}

const stopDragging = () => {
  isDragging.value = false
  dragMode.value = null
  document.body.style.cursor = ''
  window.removeEventListener('mousemove', handleDrag)
  window.removeEventListener('mouseup', stopDragging)
  window.removeEventListener('touchmove', handleDrag)
  window.removeEventListener('touchend', stopDragging)
}

const handleDrag = (e: MouseEvent | TouchEvent) => {
  if (!isDragging.value || !poolTableRef.value) return
  e.preventDefault() // Stop scrolling while dragging
  
  const svg = poolTableRef.value
  const pt = svg.createSVGPoint()
  
  if (e instanceof MouseEvent) {
    pt.x = e.clientX
    pt.y = e.clientY
  } else {
    pt.x = e.touches[0].clientX
    pt.y = e.touches[0].clientY
  }

  const cursor = pt.matrixTransform(svg.getScreenCTM()?.inverse())

  if (dragMode.value === 'cue') {
    internalCueBall.value = { x: cursor.x, y: cursor.y }
    emit('update:cuePos', internalCueBall.value)
  }
  else if (dragMode.value === 'target') {
    internalTargetBall.value = { x: cursor.x, y: cursor.y }
  }
  else if (dragMode.value === 'aim') {
    const distToCue = getDist(cursor, cueBall.value)
    // If the cursor is behind the cue ball, we're pivoting the cue
    // We want the CUE stick to follow the hand, so the AIM should be the exact opposite side
    const dx = cueBall.value.x - cursor.x
    const dy = cueBall.value.y - cursor.y
    const angle = Math.atan2(dy, dx)
    
    // Set the aim target to the opposite side so the cue naturally aligns with the cursor
    userAimTarget.value = {
      x: cueBall.value.x + Math.cos(angle) * 60,
      y: cueBall.value.y + Math.sin(angle) * 60
    }
    emit('update:aimTarget', userAimTarget.value)
  }
}

const handleTableClick = (e: MouseEvent) => {
  if (isDragging.value) return
  
  const svg = poolTableRef.value!
  const pt = svg.createSVGPoint()
  pt.x = e.clientX; pt.y = e.clientY
  const cursor = pt.matrixTransform(svg.getScreenCTM()?.inverse())

  // Only handle manual aim setting on click if explicitly locked/tutorial mode
  if (props.lockPositions) {
    userAimTarget.value = { x: cursor.x, y: cursor.y }
    emit('update:aimTarget', userAimTarget.value)
  }
}

// Shot Execution Simulation
const fireShot = async () => {
  if (isSimulating.value || !threeRailPath.value) return
  
  try {
    isSimulating.value = true
    const path = threeRailPath.value.points
    let hitDetected = false

    const animateSegment = (start: Point, end: Point) => {
      return new Promise((resolve) => {
        const duration = 1500 / (path.length - 1)
        const startTime = performance.now()
        let lastFramePos = { ...start }

        const animate = (time: number) => {
          const elapsed = time - startTime
          const progress = Math.min(elapsed / duration, 1)
          
          const currentPos = {
            x: start.x + (end.x - start.x) * progress,
            y: start.y + (end.y - start.y) * progress
          }
          simCuePos.value = currentPos

          // Continuous collision check
          if (targetBall.value) {
             const d = getPointSegmentDist(targetBall.value, lastFramePos, currentPos)
             if (d < BALL_RADIUS * 2) hitDetected = true
          }
          
          lastFramePos = { ...currentPos }

          if (progress < 1 && !hitDetected) requestAnimationFrame(animate)
          else resolve(true)
        }
        requestAnimationFrame(animate)
      })
    }

    for (let i = 0; i < path.length - 1; i++) {
      await animateSegment(path[i], path[i+1])
      if (hitDetected) break
    }

    // Pedagogical delay to see results
    await new Promise(resolve => setTimeout(resolve, 500))

    emit('drillAttempt', hitDetected)
  } finally {
    isSimulating.value = false
    simCuePos.value = null
  }
}

defineExpose({ fireShot })

// Corner 5 Track Definitions (Dr. Dave Benchmark 5-3-2)
const trackSpecs = computed(() => [
  { start: 5, aim: 3, target: 2, p: '0,50 37.5,0 100,28.5 75,50', main: true, label: '5 - 3 = 2' },
  { start: 4.5, aim: 2.5, target: 2, p: '12.5,50 31.25,0 100,28.5 75,50', label: '4.5 - 2.5 = 2' },
  { start: 4, aim: 2, target: 2, p: '25,50 25,0 100,28.5 75,50', label: '4 - 2 = 2' }
])

const isDiamondHighlighted = (diamond: any, rail: 'top' | 'bottom') => {
  if (hoveredTrack.value === null) return false
  const track = trackSpecs.value[hoveredTrack.value]
  if (!track) return false
  
  if (rail === 'bottom') {
    return diamond.d === track.start || diamond.t === track.target
  } else {
    return diamond.f === track.aim
  }
}

const getTrackPoints = (pStr: string) => {
  return pStr.split(' ').map(p => {
    const [x, y] = p.split(',').map(Number)
    return { x, y }
  })
}

const cueStick = ref({ visible: true, distance: 5 })

const cueStickPoints = computed(() => {
  if (!activeAimTarget.value || !cueBall.value) return null
  const dx = activeAimTarget.value.x - cueBall.value.x
  const dy = activeAimTarget.value.y - cueBall.value.y
  const dist = Math.sqrt(dx*dx + dy*dy)
  const unitX = dx / dist
  const unitY = dy / dist
  
  const startDist = cueStick.value.distance + BALL_RADIUS
  const endDist = startDist + 35
  
  return {
    tip: {
      x: cueBall.value.x - unitX * startDist,
      y: cueBall.value.y - unitY * startDist
    },
    butt: {
      x: cueBall.value.x - unitX * endDist,
      y: cueBall.value.y - unitY * endDist
    }
  }
})

onMounted(() => {
  // Global cleanup if needed, but listeners are now dynamic
})
</script>

<template>
  <div class="relative w-full aspect-[2/1] select-none touch-none overflow-visible">
    <svg 
      ref="poolTableRef"
      viewBox="-20 -15 140 80" 
      class="w-full h-full drop-shadow-[0_20px_50px_rgba(0,0,0,0.5)] overflow-visible"
      @mousemove="handleDrag"
      @click="handleTableClick"
    >
      <defs>
        <radialGradient id="feltGradient" cx="50%" cy="50%" r="70%" fx="50%" fy="50%">
          <stop offset="0%" stop-color="#0f5a3e" />
          <stop offset="100%" stop-color="#073a28" />
        </radialGradient>

        <radialGradient id="ballShine" cx="30%" cy="30%" r="50%">
          <stop offset="0%" stop-color="white" stop-opacity="0.4" />
          <stop offset="100%" stop-color="black" stop-opacity="0.2" />
        </radialGradient>
        
        <filter id="dropShadow" x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur in="SourceAlpha" stdDeviation="0.4" />
          <feOffset dx="0.1" dy="0.2" result="offsetblur" />
          <feComponentTransfer>
            <feFuncA type="linear" slope="0.7" />
          </feComponentTransfer>
          <feMerge>
            <feMergeNode />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>

      <!-- External Frame -->
      <rect x="-4.5" y="-4.5" width="109" height="59" rx="3.5" fill="#111" />
      <rect x="-2.5" y="-2.5" width="105" height="55" rx="2" fill="#1e293b" />
      
      <!-- Table Felt -->
      <rect x="0" y="0" width="100" height="50" rx="1" fill="url(#feltGradient)" />
      
      <!-- Pockets -->
      <g class="pockets opacity-90">
        <circle cx="0" cy="0" r="3.2" fill="#000" />
        <circle cx="50" cy="0" r="2.8" fill="#000" />
        <circle cx="100" cy="0" r="3.2" fill="#000" />
        <circle cx="0" cy="50" r="3.2" fill="#000" />
        <circle cx="50" cy="50" r="2.8" fill="#000" />
        <circle cx="100" cy="50" r="3.2" fill="#000" />
      </g>

      <!-- Table Markings -->
      <line x1="25" y1="0" x2="25" y2="50" stroke="rgba(255,255,255,0.08)" stroke-width="0.1" />
      <line x1="75" y1="0" x2="75" y2="50" stroke="rgba(255,255,255,0.08)" stroke-width="0.1" />
      <circle cx="25" cy="25" r="0.4" fill="rgba(255,255,255,0.15)" />

      <!-- Aim Lines & Geometry -->
      <g v-if="!isSimulating && showAimLine">
        <!-- Multi-Rail Trajectory (Connected Dotted Line) -->
        <polyline v-if="threeRailPath"
                  :points="threeRailPath.svgPoints"
                  fill="none"
                  stroke="#34d399"
                  stroke-width="0.5"
                  stroke-dasharray="1.5,1.5"
                  class="pointer-events-none" />
        
        <!-- Target Markers for non-kick shots -->
        <template v-if="diamondData && diamondData.type === 'cut'">
            <line :x1="targetBall.x" :y1="targetBall.y" :x2="diamondData.target!.x" :y2="diamondData.target!.y" stroke="#38bdf8" stroke-width="0.4" />
        </template>
      </g>

      <!-- Aim Target Point (Impact) - Only show when NOT dragging the cue -->
      <g v-if="userAimTarget && dragMode !== 'aim'" class="target-point cursor-move"
         @mousedown.stop="startDragging('aim')"
         @touchstart.stop="startDragging('aim')">
        <!-- Invisible hit area for better grabbing -->
        <circle :cx="userAimTarget.x" :cy="userAimTarget.y" r="6" fill="transparent" />
        <circle :cx="userAimTarget.x" :cy="userAimTarget.y" r="2.5" fill="cyan" fill-opacity="0.15" class="animate-pulse" />
        <line :x1="userAimTarget.x - 2" :y1="userAimTarget.y" :x2="userAimTarget.x + 2" :y2="userAimTarget.y" stroke="cyan" stroke-width="0.3" />
        <line :x1="userAimTarget.x" :y1="userAimTarget.y - 2" :x2="userAimTarget.x" :y2="userAimTarget.y + 2" stroke="cyan" stroke-width="0.3" />
        <circle :cx="userAimTarget.x" :cy="userAimTarget.y" r="0.6" fill="cyan" />
      </g>

      <!-- Ghost Ball (Impact Point) -->
      <g v-if="showGhostBall && collisionGhostBall && !isSimulating" class="ghost-ball">
        <!-- Solid white fill with low opacity, and bright stroke -->
        <circle :cx="collisionGhostBall.x" :cy="collisionGhostBall.y" :r="BALL_RADIUS" 
                fill="rgba(255,255,255,0.15)" stroke="white" stroke-width="0.3" stroke-dasharray="0.8,0.8" />
        <circle :cx="collisionGhostBall.x" :cy="collisionGhostBall.y" :r="0.4" fill="white" />
      </g>

      <!-- Physical Diamonds -->
      <g class="diamonds-physical pointer-events-none">
        <circle v-for="(diamond, i) in diamonds" :key="'dot-'+i"
                :cx="diamond.x" :cy="diamond.y" r="0.5" fill="#94a3b8" />
      </g>

      <!-- Diamond Numbering Overlay (Standard 0-8) -->
      <g v-if="activeSystems.includes('diamond-labels')" class="diamond-labels pointer-events-none">
        <template v-for="(diamond, i) in diamonds" :key="'label-'+i">
          <text :x="diamond.x" :y="diamond.y + (diamond.y < 1 ? -3 : 4)" 
                font-size="2" text-anchor="middle" font-weight="900" fill="#22d3ee" opacity="0.6">
            {{ diamond.label }}
          </text>
        </template>
      </g>

      <!-- Specialized Corner 5 Numbering (50, 40, 30...) -->
      <g v-if="activeSystems.includes('corner-5-labels')" class="corner-5-labels pointer-events-none">
        <template v-for="(diamond, i) in diamonds" :key="'c5-'+i">
          <Transition name="fade">
            <text v-if="diamond.y > 49 && (hoveredTrack === null || isDiamondHighlighted(diamond, 'bottom'))" 
                  :x="diamond.x" :y="diamond.y + 8" 
                  font-size="2.4" text-anchor="middle" font-weight="900" fill="#f59e0b"
                  :opacity="hoveredTrack !== null ? 1 : 0.8">
              {{ diamond.d || diamond.t }}
            </text>
          </Transition>
          <Transition name="fade">
            <text v-if="diamond.y < 1 && (hoveredTrack === null || isDiamondHighlighted(diamond, 'top'))" 
                  :x="diamond.x" :y="diamond.y - 7" 
                  font-size="2.4" text-anchor="middle" font-weight="900" fill="#f59e0b"
                  :opacity="hoveredTrack !== null ? 1 : 0.8">
              {{ diamond.f }}
            </text>
          </Transition>
        </template>
      </g>

      <!-- Solution Indicator -->
      <g v-if="showSolution && tutorialAimTarget">
        <circle :cx="tutorialAimTarget.x" :cy="tutorialAimTarget.y" r="1.8" fill="#f59e0b" fill-opacity="0.4" class="animate-pulse" />
        <circle :cx="tutorialAimTarget.x" :cy="tutorialAimTarget.y" r="0.8" fill="#f59e0b" />
        <text :x="tutorialAimTarget.x" :y="tutorialAimTarget.y - 3" text-anchor="middle" fill="#f59e0b" class="text-[2px] font-black uppercase tracking-tighter">
          Aim Here
        </text>
      </g>

      <!-- Corner 5 Track Overlay (Dr. Dave High-Fidelity Specs) -->
      <g v-if="activeSystems.includes('track-lines') && activeTutorialStep !== 3" class="track-lines">
        <g v-for="(track, idx) in trackSpecs" :key="track.p" 
           class="transition-all duration-300 pointer-events-auto"
           :class="[hoveredTrack === null || hoveredTrack === idx ? 'opacity-90' : 'opacity-10']"
           @mouseenter="hoveredTrack = idx"
           @mouseleave="hoveredTrack = null">
          
          <!-- Invisible wide hit-area for better hover sensitivity -->
          <polyline :points="track.p" fill="none" stroke="transparent" stroke-width="4" class="cursor-help" />
          
          <polyline :points="track.p" 
                    fill="none" 
                    stroke="#22d3ee" 
                    :stroke-width="track.main ? 1 : 0.5" 
                    :stroke-dasharray="track.main ? 'none' : '1,1'" 
                    class="drop-shadow-[0_0_2px_rgba(34,211,238,0.5)]" />
          
          <!-- Positional Labels (Start, Aim, Target) -->
          <template v-if="hoveredTrack === idx">
            <g v-for="(pt, pIdx) in getTrackPoints(track.p)" :key="'pt-'+pIdx" class="animate-in fade-in zoom-in duration-300">
              <rect v-if="pIdx !== 2" :x="pt.x - 4" :y="pt.y + (pt.y < 1 ? -6 : 2)" width="8" height="4" rx="1" fill="#0f172a" stroke="#f59e0b" stroke-width="0.2" />
              <text v-if="pIdx === 0" :x="pt.x" :y="pt.y + 4.5" text-anchor="middle" font-size="1.8" fill="#f59e0b" font-weight="900">START: {{ track.start }}</text>
              <text v-if="pIdx === 1" :x="pt.x" :y="pt.y - 3.5" text-anchor="middle" font-size="1.8" fill="#f59e0b" font-weight="900">AIM: {{ track.aim }}</text>
              <text v-if="pIdx === 3" :x="pt.x" :y="pt.y + 4.5" text-anchor="middle" font-size="1.8" fill="#f59e0b" font-weight="900">TARGET: {{ track.target }}</text>
            </g>
          </template>
        </g>
      </g>

      <!-- Cue Stick (Master Aim Controller) -->
      <g v-if="activeAimTarget && !isSimulating && cueStickPoints" 
         class="cursor-move"
         @mousedown.stop="startDragging('aim')"
         @touchstart.stop="startDragging('aim')">
        <!-- Cue Shaft -->
        <line :x1="cueStickPoints.butt.x" :y1="cueStickPoints.butt.y" 
              :x2="cueStickPoints.tip.x" :y2="cueStickPoints.tip.y" 
              stroke="#d97706" stroke-width="1.2" stroke-linecap="round" />
        <!-- Cue Tip (Blue) -->
        <line :x1="cueStickPoints.tip.x" :y1="cueStickPoints.tip.y" 
              :x2="cueStickPoints.tip.x + (cueBall.x - activeAimTarget.x) * 0.02" 
              :y2="cueStickPoints.tip.y + (cueBall.y - activeAimTarget.y) * 0.02" 
              stroke="#38bdf8" stroke-width="1.2" stroke-linecap="round" />
        <!-- Polish: High-end highlight on cue -->
        <line :x1="cueStickPoints.butt.x" :y1="cueStickPoints.butt.y" 
              :x2="cueStickPoints.tip.x" :y2="cueStickPoints.tip.y" 
              stroke="white" stroke-width="0.3" stroke-linecap="round" opacity="0.1" 
              transform="translate(0, -0.2)" />
      </g>

      <!-- Balls -->
      <g class="balls">
        <g :transform="`translate(${cueBall.x}, ${cueBall.y})`" filter="url(#dropShadow)">
          <circle cx="0" cy="0" :r="BALL_RADIUS" fill="#f8fafc" />
          <circle cx="0" cy="0" :r="BALL_RADIUS" fill="url(#ballShine)" />
        </g>
        <g :transform="`translate(${targetBall.x}, ${targetBall.y})`" filter="url(#dropShadow)">
          <circle cx="0" cy="0" :r="BALL_RADIUS" fill="#0f172a" />
          <circle cx="0" cy="0" r="0.8" fill="white" />
          <text x="0" y="0.4" font-size="1.2" text-anchor="middle" font-weight="900" fill="#0f172a">8</text>
          <circle cx="0" cy="0" :r="BALL_RADIUS" fill="url(#ballShine)" />
        </g>
      </g>

      <!-- Tutorial Callouts -->
      <g v-if="tutorialCallouts" class="tutorial-callouts pointer-events-none">
        <g v-for="(callout, i) in tutorialCallouts" :key="'callout'+i">
          <line v-if="callout.arrowTo" 
                :x1="callout.x" :y1="callout.y" 
                :x2="callout.arrowTo.x" :y2="callout.arrowTo.y" 
                stroke="#facc15" stroke-width="0.25" stroke-dasharray="0.4,0.4" />
          
          <g :transform="`translate(${callout.x}, ${callout.y})`">
            <rect :x="-(callout.text.length * 0.75)" y="-2" :width="callout.text.length * 1.5" height="4" fill="#0f172a" stroke="#facc15" stroke-width="0.15" rx="1.5" />
            <text x="0" y="0.6" font-size="1.8" text-anchor="middle" font-weight="900" fill="#facc15">{{ callout.text }}</text>
          </g>
        </g>
      </g>
    </svg>

    <div v-if="isSimulating" class="absolute inset-0 bg-emerald-500/5 flex items-center justify-center pointer-events-none">
       <div class="px-6 py-3 bg-slate-900/80 backdrop-blur-xl border border-emerald-500/30 rounded-2xl shadow-2xl flex items-center gap-3 animate-pulse">
         <div class="w-2 h-2 rounded-full bg-emerald-500"></div>
         <span class="text-xs font-black uppercase tracking-widest text-emerald-400">Physics Simulation Active</span>
       </div>
    </div>
  </div>
</template>

<style scoped>
.diamond-labels text {
  font-family: 'Plus Jakarta Sans', sans-serif;
  pointer-events: none;
}
.fade-enter-active, .fade-leave-active { transition: opacity 0.3s ease; }
.fade-enter-from, .fade-leave-to { opacity: 0; }
</style>
