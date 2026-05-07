<script setup lang="ts">
import { ref, computed, watch } from 'vue'
import { Target, Info, Activity, History, ChevronRight, ChevronLeft, Play, Eye, EyeOff, GraduationCap, X, Layers, Zap, HelpCircle, Check, Loader2 } from 'lucide-vue-next'
import PoolTable from './components/PoolTable.vue'
import CueBallSlider from './components/CueBallSlider.vue'
import ToastNotifications from './components/ToastNotifications.vue'
import { tutorialSlides } from './data/tutorialData'
import { generateCorner5Drill, type DrillState } from './engine/DrillEngine'
import { useToast } from './composables/useToast'

// References
const poolTableRef = ref<any>(null)

// System State
const shotMode = ref<'kick' | 'cut'>('cut')
const sideSpin = ref(0)
const verticalSpin = ref(0)
const shotSpeed = ref(50)
const showAimLine = ref(true)
const showTutorial = ref(true)
const activeSystems = ref(['diamond'])

interface Point { x: number, y: number }
interface TutorialStep {
  shotMode: string
  systems: string[]
  cuePos?: Point
  targetPos?: Point
  aimTarget?: Point
  randomize?: boolean
  goal?: { type: string, value: Point, tolerance: number }
  callouts?: Array<{ x: number, y: number, text: string, arrowTo?: Point }>
}

// Tutorial visual overrides
const activeTutorialStep = ref(0)
const tutorialCuePos = ref<Point | null>(null)
const tutorialTargetPos = ref<Point | null>(null)
const tutorialAimTarget = ref<Point | null>(null)
const tutorialCallouts = ref<Array<{x: number, y: number, text: string, arrowTo?: Point}>>([])

// NEW: Real-time user state (synced from PoolTable)
const userCuePos = ref({ x: 0, y: 0 })
const userAimPos = ref({ x: 0, y: 0 })
const userPathPoints = ref<Point[]>([])

const exerciseSuccess = computed(() => {
  const step = TUTORIAL_STEPS[activeTutorialStep.value]
  if (!step || !step.goal) return false
  
  if (step.goal.type === 'aim-at') {
    const targetPoint = (userPathPoints.value.length > 1) ? userPathPoints.value[1] : userAimPos.value
    // Validate against the Dr. Dave Diamond 100-x/12.5 mapping
    const targetValue = (100 - targetPoint.x) / 12.5
    const goalValue = (100 - step.goal.value.x) / 12.5
    return Math.abs(targetValue - goalValue) < 0.2 // Tight tolerance in diamond units
  }
  return false
})

const TUTORIAL_STEPS = [
  { // 0: Welcome
    shotMode: 'kick',
    systems: ['diamond', 'diamond-labels', 'corner-5-labels'],
    cuePos: { x: 25, y: 25 }
  },
  { // 1: Through Diamond
    shotMode: 'kick',
    systems: ['diamond', 'diamond-labels', 'corner-5-labels'],
    randomize: true,
    goal: { type: 'aim-at', value: { x: 37.5, y: -4.75 }, tolerance: 5 }, 
    callouts: [{ x: 37.5, y: -12, text: 'Goal: Aim Through Diamond 3', arrowTo: { x: 37.5, y: -4.75 } }]
  },
  { // 2: Corner 5 System Intro
    shotMode: 'kick',
    systems: ['diamond', 'diamond-labels', 'track-lines', 'corner-5-labels'],
    cuePos: { x: 0, y: 50 },      // Start 5 (Corner)
    targetPos: { x: 75, y: 50 },  // Target 2 (Diamond 2)
    tutorialAimTarget: { x: 37.5, y: -4.75 }, // Aim 3 (Diamond 3)
    callouts: [
      { x: 50, y: 25, text: 'Observe the 5-3-2 benchmark path' },
      { x: 0, y: 55, text: 'Start: 5' },
      { x: 37.5, y: -8, text: 'Aim: 3' },
      { x: 75, y: 55, text: 'Target: 2' }
    ]
  },
  { // 3: Track 50 Breakdown (Now Randomized Practice)
    shotMode: 'kick',
    systems: ['diamond', 'diamond-labels', 'track-lines', 'corner-5-labels'],
    randomize: true,
    goal: { type: 'aim-at', value: { x: 62.5, y: -4.75 }, tolerance: 2 }, 
    callouts: []
  },
  { // 4: Plus System (Now Randomized)
    shotMode: 'kick',
    systems: ['diamond', 'diamond-labels', 'corner-5-labels'],
    randomize: true,
    goal: { type: 'aim-at', value: { x: 25, y: -4.75 }, tolerance: 2 },
    callouts: []
  }
]

// Watch for alignment changes to reset evaluation state
watch(userAimPos, () => {
  if (evaluationStatus.value === 'fail' || evaluationStatus.value === 'solution') {
    evaluationStatus.value = 'idle'
  }
})

// Current tutorial step config
const currentTutorialStepConfig = computed(() => TUTORIAL_STEPS[activeTutorialStep.value])
const isExercise = computed(() => !!currentTutorialStepConfig.value?.goal)

// Tutorial Orchestration
const prevTutorialStep = () => {
  if (activeTutorialStep.value > 0) {
    handleTutorialStep(activeTutorialStep.value - 1)
  }
}

const nextTutorialStep = () => {
  if (activeTutorialStep.value < tutorialSlides.length - 1) {
    handleTutorialStep(activeTutorialStep.value + 1)
  }
}

const handleTutorialStep = (stepIdx: number) => {
  activeTutorialStep.value = stepIdx
  const config = TUTORIAL_STEPS[stepIdx] as any
  if (!config) return

  // Reset states
  // Ensure diamond labels and corner-5 labels are permanent as requested
  const permanentSystems = ['diamond-labels', 'corner-5-labels']
  activeSystems.value = [...new Set([...config.systems, ...permanentSystems])]
  shotMode.value = config.shotMode as any
  tutorialCallouts.value = config.callouts ? [...config.callouts] : []
  tutorialAimTarget.value = config.tutorialAimTarget ? { ...config.tutorialAimTarget } : null

  // Explicitly set ball positions for non-randomized steps
  if (!config.randomize) {
    tutorialCuePos.value = config.cuePos ? { ...config.cuePos } : { x: 25, y: 25 }
    tutorialTargetPos.value = config.targetPos ? { ...config.targetPos } : { x: 75, y: 25 }
  }

  // Dynamic Randomization for Exercises
  if (config.randomize) {
    if (stepIdx === 1) { // Through Diamond
      tutorialCuePos.value = { x: 25, y: 25 }
      tutorialTargetPos.value = { x: 50, y: 25 }
      tutorialAimTarget.value = { x: 37.5, y: -4.75 }
    } 
    else if (stepIdx === 3) { // Corner 5 System Randomized
      const startValue = 4 + Math.floor(Math.random() * 3) * 0.5 // 4, 4.5, 5
      const targetValue = 1 + Math.floor(Math.random() * 3) // 1, 2, 3
      const aimValue = startValue - targetValue
      
      tutorialCuePos.value = { x: (5 - startValue) * 25, y: 50 }
      tutorialTargetPos.value = { x: 100 - (targetValue * 12.5), y: 50 }
      tutorialAimTarget.value = { x: aimValue * 12.5, y: -4.75 }
      
      config.goal = { 
        type: 'aim-at', 
        value: { x: aimValue * 12.5, y: -4.75 }, 
        tolerance: 0.2 // diamond units
      }
      tutorialCallouts.value = [
        { x: tutorialCuePos.value.x, y: 65, text: `Start: ${startValue}`, arrowTo: { x: tutorialCuePos.value.x, y: 51.5 } },
        { x: 50, y: 25, text: `GOAL: Exit at Diamond ${targetValue}` }
      ]
    }
    else if (stepIdx === 4) { // Plus System
      // Plus System diamonds on short rail are typically 1, 2, 3, 4
      const startShort = 1 + Math.floor(Math.random() * 3)
      const aimLong = 1 + Math.floor(Math.random() * 4)
      
      tutorialCuePos.value = { x: 0, y: startShort * (50 / 4) }
      tutorialAimTarget.value = { x: 50, y: -4.75 }
      
      config.goal = {
        type: 'aim-at',
        value: { x: aimLong * (100 / 8), y: -4.75 },
        tolerance: 3
      }
      
      tutorialCallouts.value = [
        { x: -10, y: tutorialCuePos.value.y, text: `Plus Start: ${startShort}` },
        { x: 50, y: 25, text: `Aim ${aimLong} for Target ${startShort + aimLong}` }
      ]
    }
  } else {
    tutorialCuePos.value = config.cuePos || null
    tutorialTargetPos.value = config.targetPos || null
    tutorialAimTarget.value = config.aimTarget || null
  }
}

const { addToast } = useToast()

const isEvaluating = ref(false)
const evaluationStatus = ref<'idle' | 'success' | 'fail' | 'solution'>('idle')
const missedAttempts = ref(0)
const showSolution = ref(false)

const evaluateTutorial = () => {
  if (evaluationStatus.value === 'success') {
    nextTutorialStep()
    evaluationStatus.value = 'idle'
    missedAttempts.value = 0
    showSolution.value = false
    return
  }
  
  isEvaluating.value = true
  evaluationStatus.value = 'idle'
  handleFire(95)
}

// Handled by handleDrillAttempt below

const handleFire = (powerOverride?: number) => {
  if (powerOverride !== undefined) shotSpeed.value = powerOverride
  poolTableRef.value?.fireShot()
}

const handleDrillAttempt = (hit: boolean) => {
  // Update Tutorial State - Requires BOTH a hit and correct alignment
  if (showTutorial.value) {
    isEvaluating.value = false
    const meetsGeometricGoal = exerciseSuccess.value
    
    if (hit && meetsGeometricGoal) {
      evaluationStatus.value = 'success'
      addToast({ title: 'Perfect Geometry!', message: 'You followed the lesson and hit the target.', type: 'success' })
      missedAttempts.value = 0
    } else {
      missedAttempts.value++
      
      if (missedAttempts.value >= 3) {
        showSolution.value = true
        evaluationStatus.value = 'solution'
        addToast({ title: 'Assistance Active', message: 'Solution overlay enabled to guide your alignment.', type: 'info' })
      } else {
        evaluationStatus.value = 'fail'
        if (hit && !meetsGeometricGoal) {
          addToast({ title: 'Wrong Path', message: `Attempt ${missedAttempts.value}/3: Hit ball via wrong diamond.`, type: 'warning' })
        } else {
          addToast({ title: 'Missed', message: `Attempt ${missedAttempts.value}/3: Shot missed.`, type: 'error' })
        }
      }
    }
    return
  }
  
  // Drill Logic
  if (hit && !showTutorial.value) {
    addToast({
      title: 'Direct Hit!',
      message: 'Perfect geometric calculation.',
      type: 'success'
    })
    if (isDrillActive.value) setTimeout(nextTarget, 1500)
  } else if (!showTutorial.value) {
    addToast({
      title: 'Missed',
      message: 'Check your math and rail values. Try again!',
      type: 'error'
    })
  }
}

// ... existing drill/tutorial logic ...
const isDrillActive = ref(false)
const drillState = ref<DrillState | null>(null)

const startDrill = () => {
  drillState.value = generateCorner5Drill()
  isDrillActive.value = true
  shotMode.value = 'kick'
  sideSpin.value = 0
  verticalSpin.value = 0
  showAimLine.value = false 
  activeSystems.value = ['diamond']
  addToast({
    title: 'Drill Started',
    message: 'Corner-5 Mastery loaded. Try to hit the target without the aim line.',
    type: 'info'
  })
}

const stopDrill = () => { 
  isDrillActive.value = false
  showAimLine.value = true
  addToast({
    title: 'Drill Stopped',
    message: 'Returned to free practice mode.',
    type: 'warning'
  })
}

const nextTarget = () => {
  if (!drillState.value) return
  if (drillState.value.currentTargetIndex < drillState.value.targets.length - 1) {
    drillState.value.currentTargetIndex++
    showAimLine.value = false 
    addToast({
      title: 'Target Updated',
      message: 'Calculate the new geometric angle to hit the target.',
      type: 'info'
    })
  } else {
    drillState.value.isComplete = true
    addToast({
      title: 'Drill Complete!',
      message: 'You have mastered the Corner-5 targets.',
      type: 'success'
    })
    stopDrill()
  }
}

</script>

<template>
  <div class="min-h-screen bg-[#020617] text-slate-100 flex flex-col p-8 font-['Plus_Jakarta_Sans'] relative overflow-hidden">
    
    <ToastNotifications />

    <header class="flex justify-between items-start mb-16 max-w-7xl mx-auto w-full">
      <div>
        <div class="flex items-center gap-3 mb-2"><div class="w-8 h-8 bg-gradient-to-br from-emerald-400 to-cyan-500 rounded-lg shadow-[0_0_15px_rgba(52,211,153,0.3)]"></div><h1 class="text-4xl font-black tracking-tighter uppercase italic">Lattice</h1></div>
        <p class="text-slate-500 text-xs font-bold tracking-[0.2em] uppercase opacity-70">Analytical Pool Instrument</p>
      </div>
      <div v-if="!showTutorial" class="flex gap-4">
         <button @click="handleFire()" class="flex items-center gap-2 px-6 py-3 rounded-xl bg-orange-500/10 border border-orange-500/20 hover:bg-orange-500/20 transition-all text-xs font-black uppercase tracking-widest text-orange-400 shadow-[0_0_20px_rgba(249,115,22,0.1)]">
           <Zap class="w-4 h-4 fill-orange-400" /> Execute Shot
         </button>
      </div>
    </header>

    <main class="grid grid-cols-1 lg:grid-cols-12 gap-12 max-w-7xl mx-auto w-full flex-grow">
      <!-- Table Surface -->
      <section class="lg:col-span-8 space-y-6">
        <!-- Exercise Feedback (Moved outside table container) -->
        <Transition name="fade">
          <div v-if="showTutorial && TUTORIAL_STEPS[activeTutorialStep].goal" 
                class="w-full px-8 py-6 rounded-3xl bg-slate-900/60 backdrop-blur-2xl border border-white/10 flex items-center justify-between shadow-2xl transition-all duration-500"
                :class="{'bg-emerald-500/10 border-emerald-500/30': exerciseSuccess}">
            <div class="flex items-center gap-4">
              <div class="w-10 h-10 rounded-full flex items-center justify-center" 
                    :class="exerciseSuccess ? 'bg-emerald-500 shadow-[0_0_20px_rgba(16,185,129,0.5)]' : 'bg-slate-800'">
                <Check v-if="exerciseSuccess" class="w-6 h-6 text-slate-950" />
                <Target v-else class="w-5 h-5 text-slate-400 animate-pulse" />
              </div>
              <div>
                <span class="text-[10px] font-black uppercase tracking-widest block" :class="exerciseSuccess ? 'text-emerald-400' : 'text-slate-500'">Exercise Evaluation</span>
                <p class="text-white font-bold tracking-tight text-lg">{{ exerciseSuccess ? 'Perfect Geometry' : 'Align for Test' }}</p>
              </div>
            </div>
            
            <div class="flex flex-col gap-2">
              <button @click="evaluateTutorial" 
                      :disabled="isEvaluating"
                      class="px-8 py-4 rounded-2xl text-xs font-black uppercase tracking-widest transition-all transform hover:scale-105 active:scale-95 flex items-center gap-3 shadow-2xl"
                      :class="[
                        evaluationStatus === 'success' ? 'bg-emerald-500 text-slate-950 shadow-emerald-500/40' :
                        evaluationStatus === 'solution' ? 'bg-amber-500 text-slate-950 shadow-amber-500/40' :
                        evaluationStatus === 'fail' ? 'bg-rose-500 text-white shadow-rose-500/40' :
                        'bg-white text-slate-950 shadow-white/20'
                      ]">
                <component :is="isEvaluating ? Loader2 : (evaluationStatus === 'success' ? ChevronRight : Play)" 
                           :class="{'animate-spin': isEvaluating}" class="w-4 h-4" />
                {{ 
                  isEvaluating ? 'Evaluating...' : 
                  (evaluationStatus === 'success' ? 'Success - Next Lesson' : 
                  (evaluationStatus === 'solution' ? 'Solution Overlay Active' :
                  (evaluationStatus === 'fail' ? `Missed (${missedAttempts}/3)` : 'Execute Test (95% Power)'))) 
                }}
              </button>
              <button v-if="evaluationStatus === 'fail' || evaluationStatus === 'solution'" 
                      @click="evaluationStatus = 'idle'" 
                      class="text-[10px] font-bold text-slate-500 uppercase tracking-widest hover:text-white transition-colors">
                Clear & Re-Align
              </button>
            </div>
          </div>
        </Transition>

        <!-- Compact Calculation HUD (Centered Toast Style) -->
        <div v-if="showTutorial" class="flex justify-center mb-4">
          <Transition name="slide-down">
            <div v-if="isExercise || activeTutorialStep === 2" 
                  class="bg-slate-900/80 border border-orange-500/30 px-6 py-3 rounded-full flex items-center justify-center gap-8 backdrop-blur-2xl shadow-2xl scale-90">
              <div class="flex items-center gap-3">
                <span class="text-[8px] font-black text-orange-400 uppercase tracking-widest">Start</span>
                <span class="text-xl font-black text-white">{{ tutorialCuePos ? (5 - (tutorialCuePos?.x ?? 0) / 25).toFixed(1) : '??' }}</span>
              </div>
              <span class="text-2xl font-black text-orange-500/20">−</span>
              <div class="flex items-center gap-3">
                <span class="text-[8px] font-black text-orange-400 uppercase tracking-widest">Aim</span>
                <span class="text-xl font-black text-white">{{ userAimPos ? ((userAimPos?.x ?? 0) / 12.5).toFixed(1) : '??' }}</span>
              </div>
              <span class="text-2xl font-black text-orange-500/20">=</span>
              <div class="flex items-center gap-3">
                <span class="text-[8px] font-black text-orange-400 uppercase tracking-widest">Target</span>
                <span class="text-xl font-black text-white">{{ tutorialTargetPos ? ((100 - (tutorialTargetPos?.x ?? 0)) / 12.5).toFixed(0) : '2' }}</span>
              </div>
            </div>
          </Transition>
        </div>

        <div class="relative rounded-[3.5rem] bg-slate-950/40 p-3 border-2 border-white/10 shadow-[0_60px_150px_rgba(0,0,0,0.9)] backdrop-blur-md">
          <PoolTable 
            ref="poolTableRef"
            :show-ghost-ball="true" 
            :show-baseline="true"
            :show-aim-line="showAimLine"
            :shot-mode="shotMode"
            :side-spin="sideSpin"
            :vertical-spin="verticalSpin"
            :shot-speed="shotSpeed"
            :active-systems="activeSystems"
            :active-tutorial-step="activeTutorialStep"
            :drill-cue-pos="drillState?.cueBallPosition || tutorialCuePos"
            :drill-target-pos="drillState && drillState.targets[drillState.currentTargetIndex] ? drillState.targets[drillState.currentTargetIndex].position : tutorialTargetPos"
            :lock-positions="isDrillActive"
            :tutorial-aim-target="tutorialAimTarget"
            :show-solution="showSolution"
            v-model:cue-pos="userCuePos"
            v-model:aim-target="userAimPos"
            @update:path-points="userPathPoints = $event"
            :highlight-diamonds="activeTutorialStep === 1"
            :tutorial-callouts="tutorialCallouts"
            @drillAttempt="handleDrillAttempt"
          />
        </div>
        
        <!-- Controls HUD (Show during Exercises or Practice) -->
        <div v-if="!showTutorial || isExercise" class="flex flex-col md:flex-row justify-between items-center bg-slate-900/40 p-8 rounded-3xl border border-white/5 backdrop-blur-md gap-6 transition-all duration-500"
             :class="{'opacity-100 translate-y-0': !showTutorial || isExercise, 'opacity-0 translate-y-10 pointer-events-none': showTutorial && !isExercise}">
          <div class="flex items-center gap-6">
            <div class="w-14 h-14 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center"><Activity class="w-7 h-7 text-emerald-400" /></div>
            <div>
              <span class="text-[10px] text-emerald-400 font-black uppercase tracking-widest block mb-1">{{ isDrillActive || isExercise ? 'System Calibration' : 'Idle Mode' }}</span>
              <h2 class="text-2xl font-bold text-white">{{ isDrillActive || isExercise ? 'Live Execution' : 'Free Training' }}</h2>
            </div>
          </div>
          <div class="flex gap-4 w-full md:w-auto">
            <button @click="showTutorial = false" v-if="showTutorial" class="px-6 py-4 bg-slate-800/50 hover:bg-slate-700/50 rounded-2xl text-sm font-black uppercase tracking-widest border border-orange-500/30 text-orange-400">Exit Tutorial</button>
            <button @click="showAimLine = !showAimLine" class="p-4 bg-slate-800/50 hover:bg-slate-700/50 rounded-2xl border border-white/5 transition-all group">
              <Eye v-if="!showAimLine" class="w-6 h-6 text-slate-400 group-hover:text-emerald-400" /><EyeOff v-else class="w-6 h-6 text-emerald-400" />
            </button>
            <button v-if="isExercise" @click="evaluateTutorial" class="px-12 py-4 bg-orange-500 text-slate-950 rounded-2xl text-sm font-black uppercase tracking-widest hover:scale-105 transition-all">Check Answer</button>
            <button v-if="isExercise && evaluationStatus === 'fail'" @click="showSolution = true" class="px-8 py-4 bg-emerald-500 text-slate-950 rounded-2xl text-sm font-black uppercase tracking-widest">Show Solution</button>
            <button v-if="!isDrillActive && !isExercise" @click="startDrill" class="px-12 py-4 bg-emerald-500 text-slate-950 rounded-2xl text-sm font-black uppercase tracking-widest hover:scale-105 transition-all">Start Drill</button>
            <template v-else-if="isDrillActive">
               <button @click="stopDrill" class="px-8 py-4 bg-slate-800/50 hover:bg-slate-700/50 rounded-2xl text-sm font-black uppercase tracking-widest border border-white/5">Stop</button>
               <button @click="nextTarget" class="px-12 py-4 bg-emerald-500 text-slate-950 rounded-2xl text-sm font-black uppercase tracking-widest">Next</button>
            </template>
          </div>
        </div>
      </section>

      <!-- Sidebar -->
      <aside v-if="!showTutorial" class="lg:col-span-4 space-y-6">
        <!-- Shot Power & Execution (Now at Top) -->
        <div class="rounded-3xl bg-slate-900/40 border border-white/5 p-8 backdrop-blur-md">
          <div class="flex justify-between items-center mb-6">
            <h3 class="text-slate-500 text-[10px] font-black tracking-widest uppercase flex items-center gap-2"><Zap class="w-4 h-4" />Shot Power</h3>
            <span class="text-emerald-400 font-black text-xl">{{ shotSpeed }}%</span>
          </div>
          <input type="range" min="1" max="100" v-model.number="shotSpeed" class="w-full accent-emerald-500 cursor-pointer mb-8" :disabled="isDrillActive" />
          
          <button @click="handleFire()" class="w-full py-5 bg-orange-500 hover:bg-orange-400 text-slate-950 rounded-2xl text-sm font-black uppercase tracking-widest transition-all shadow-[0_0_30px_rgba(249,115,22,0.2)] flex items-center justify-center gap-3">
             <Zap class="w-5 h-5 fill-slate-950" /> Execute Shot
          </button>
        </div>

        <!-- English Lab -->
        <div :class="{'ring-4 ring-cyan-500/50 shadow-[0_0_40px_rgba(6,182,212,0.3)] scale-[1.02]': activeTutorialStep === 4}"
             class="rounded-3xl bg-slate-900/40 border border-white/5 p-8 backdrop-blur-md transition-all duration-500">
          <div class="flex justify-between items-center mb-8"><h3 class="text-slate-500 text-[10px] font-black tracking-widest uppercase flex items-center gap-2"><Activity class="w-4 h-4" />English Lab</h3></div>
          <CueBallSlider v-model:sideSpin="sideSpin" v-model:verticalSpin="verticalSpin" :disabled="isDrillActive" />
        </div>
        
        <!-- Visual Overlays (Now at Bottom) -->
        <div class="rounded-3xl bg-slate-900/40 border border-white/5 p-8 backdrop-blur-md">
          <h3 class="text-slate-500 text-[10px] font-black tracking-widest uppercase mb-6 flex items-center gap-2"><Layers class="w-4 h-4" />Visual Systems</h3>
          <div class="space-y-4">
            <button v-for="sys in [
              { id: 'diamond-labels', name: 'Standard Diamonds', icon: Info },
              { id: 'corner-5-labels', name: 'Corner 5 Labels', icon: Layers },
              { id: 'track-lines', name: 'Geometric Tracks', icon: GraduationCap }
            ]" :key="sys.id" 
            @click="activeSystems.includes(sys.id) ? activeSystems = activeSystems.filter(s => s !== sys.id) : activeSystems.push(sys.id)"
            :class="[activeSystems.includes(sys.id) ? 'bg-cyan-500/10 border-cyan-500/30 text-cyan-400' : 'bg-slate-800/30 border-white/5 text-slate-500']"
            class="w-full flex items-center justify-between p-4 rounded-2xl border transition-all hover:bg-white/5 group">
              <div class="flex items-center gap-3">
                <component :is="sys.icon" class="w-5 h-5" />
                <span class="text-xs font-black uppercase tracking-widest">{{ sys.name }}</span>
              </div>
              <div :class="[activeSystems.includes(sys.id) ? 'bg-cyan-500 shadow-[0_0_10px_cyan]' : 'bg-slate-700']" class="w-2 h-2 rounded-full"></div>
            </button>
          </div>
        </div>
      </aside>
      
      <!-- Tutorial Sidebar (Consolidated Guidance) -->
      <aside v-else class="lg:col-span-4 flex flex-col gap-6">
        <div class="flex-grow p-10 rounded-[3rem] bg-slate-900/60 backdrop-blur-3xl border border-white/10 shadow-2xl flex flex-col overflow-hidden animate-in slide-in-from-right duration-500">
          <div class="flex justify-between items-center mb-10">
            <div class="flex items-center gap-4">
              <div class="w-12 h-12 rounded-2xl bg-cyan-400/10 border border-cyan-400/20 flex items-center justify-center text-cyan-400 font-black text-xl shadow-[0_0_15px_rgba(34,211,238,0.1)]">
                {{ activeTutorialStep + 1 }}
              </div>
              <div>
                <span class="text-[10px] font-black uppercase tracking-[0.3em] text-slate-500 block mb-1">Module Protocol</span>
                <div class="h-1 w-12 bg-cyan-500/30 rounded-full"></div>
              </div>
            </div>
            <button @click="showTutorial = false" class="p-3 hover:bg-white/5 rounded-2xl text-slate-500 hover:text-white transition-all">
              <X class="w-5 h-5" />
            </button>
          </div>

          <h2 class="text-3xl font-black text-white mb-6 tracking-tight leading-[1.1]" v-html="tutorialSlides[activeTutorialStep].title"></h2>
          
          <div class="text-slate-300/90 text-lg leading-relaxed font-medium space-y-4 overflow-y-auto custom-scrollbar" 
               v-html="tutorialSlides[activeTutorialStep].content">
          </div>
          
          <div class="mt-auto pt-8">
            <!-- Exercise Status Badge -->
            <div v-if="isExercise" class="px-6 py-4 bg-slate-800/50 rounded-2xl border border-white/5 flex items-center justify-between mb-8">
              <span class="text-[10px] font-black text-slate-500 uppercase tracking-widest">Exercise Status</span>
              <div class="flex items-center gap-2">
                <div class="w-2 h-2 rounded-full" :class="evaluationStatus === 'success' ? 'bg-emerald-500 animate-pulse' : 'bg-orange-500'"></div>
                <span class="text-[10px] font-black uppercase tracking-widest" :class="evaluationStatus === 'success' ? 'text-emerald-400' : 'text-orange-400'">
                  {{ evaluationStatus === 'success' ? 'Confirmed' : evaluationStatus === 'fail' ? 'Incorrect' : 'Pending' }}
                </span>
              </div>
            </div>

            <div class="flex gap-4">
              <button @click="prevTutorialStep" :disabled="activeTutorialStep === 0" 
                      class="p-5 rounded-2xl bg-slate-800/50 border border-white/5 disabled:opacity-10 hover:bg-slate-700/50 transition-all text-white group/btn">
                <ChevronLeft class="w-6 h-6 group-hover/btn:-translate-x-1 transition-transform" />
              </button>
              <button @click="nextTutorialStep" 
                      :class="[exerciseSuccess ? 'bg-emerald-500 shadow-[0_0_40px_rgba(16,185,129,0.4)]' : 'bg-cyan-500 shadow-[0_10px_30px_rgba(6,182,212,0.3)]']"
                      class="flex-grow flex items-center justify-center gap-3 py-5 rounded-2xl text-slate-950 font-black uppercase tracking-widest text-sm transition-all hover:scale-[1.02] active:scale-[0.98]">
                {{ activeTutorialStep === tutorialSlides.length - 1 ? 'Start Practice' : 'Continue' }}
                <Check v-if="exerciseSuccess" class="w-5 h-5" />
                <ChevronRight v-else class="w-5 h-5" />
              </button>
            </div>
          </div>
        </div>
      </aside>
    </main>
  </div>
</template>

<style>
.custom-scrollbar::-webkit-scrollbar { width: 4px; }
.custom-scrollbar::-webkit-scrollbar-track { background: transparent; }
.custom-scrollbar::-webkit-scrollbar-thumb { background: rgba(255,255,255,0.1); border-radius: 10px; }

@keyframes slide-in-right {
  from { transform: translateX(100px); opacity: 0; }
  to { transform: translateX(0); opacity: 1; }
}
.animate-in { animation: slide-in-right 0.6s cubic-bezier(0.16, 1, 0.3, 1); }

.fade-enter-active, .fade-leave-active { transition: all 0.5s ease; }
.fade-enter-from, .fade-leave-to { opacity: 0; transform: translateY(10px); }

.slide-down-enter-active, .slide-down-leave-active { transition: all 0.4s cubic-bezier(0.16, 1, 0.3, 1); }
.slide-down-enter-from, .slide-down-leave-to { opacity: 0; transform: translateY(-20px) scale(0.9); }
</style>
