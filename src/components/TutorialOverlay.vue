<script setup lang="ts">
import { ref } from 'vue'
import { X, ChevronRight, ChevronLeft, Check } from 'lucide-vue-next'
import { tutorialSlides as slides } from '../data/tutorialData'

const props = defineProps<{
  isComplete?: boolean
  evaluationStatus?: 'idle' | 'success' | 'fail' | 'solution'
}>()

const emit = defineEmits(['close', 'stepChange'])

const step = ref(0)

const next = () => {
  if (step.value < slides.length - 1) {
    step.value++
    emit('stepChange', step.value)
  }
  else emit('close')
}
const prev = () => {
  if (step.value > 0) {
    step.value--
    emit('stepChange', step.value)
  }
}
</script>

<template>
  <div class="fixed inset-0 z-[100] pointer-events-none flex items-center justify-end p-8 overflow-hidden">
    <!-- Subtile Backdrop (No blur to keep table sharp) -->
    <div class="absolute inset-0 bg-slate-950/10 transition-opacity duration-1000"></div>

    <div class="w-[420px] max-h-[85vh] bg-slate-900/60 backdrop-blur-3xl border border-white/10 rounded-[3rem] shadow-[0_30px_100px_rgba(0,0,0,0.6)] flex flex-col overflow-hidden pointer-events-auto relative group animate-in slide-in-from-right fade-in duration-500">
      
      <!-- Glowing Edge -->
      <div class="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-cyan-400/50 to-transparent"></div>

      <div class="p-10 flex-grow overflow-y-auto custom-scrollbar flex flex-col">
        <div class="flex justify-between items-center mb-10">
          <div class="flex items-center gap-4">
            <div class="w-12 h-12 rounded-2xl bg-cyan-400/10 border border-cyan-400/20 flex items-center justify-center text-cyan-400 font-black text-xl shadow-[0_0_15px_rgba(34,211,238,0.1)]">
              {{ step + 1 }}
            </div>
            <div>
              <span class="text-[10px] font-black uppercase tracking-[0.3em] text-slate-500 block mb-1">Module Protocol</span>
              <div class="h-1 w-12 bg-cyan-500/30 rounded-full"></div>
            </div>
          </div>
          <button @click="$emit('close')" class="p-3 hover:bg-white/5 rounded-2xl text-slate-500 hover:text-white transition-all">
            <X class="w-5 h-5" />
          </button>
        </div>

        <h2 class="text-4xl font-black text-white mb-6 tracking-tight leading-[1.1]" v-html="slides[step].title"></h2>
        
        <div class="tutorial-content text-slate-300/90 text-lg leading-relaxed font-medium space-y-4" v-html="slides[step].content">
        </div>
        
        <div class="mt-auto pt-10 opacity-20 group-hover:opacity-40 transition-opacity">
           <p class="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400 italic">Lattice Neural Geometry Engine // v0.8.2</p>
        </div>
      </div>

      <!-- Control Deck -->
      <div class="p-8 bg-black/20 border-t border-white/5 backdrop-blur-md flex flex-col gap-6">
        <!-- Exercise Status Badge (integrated) -->
        <div v-if="evaluationStatus" class="px-4 py-3 bg-slate-800/50 rounded-2xl border border-white/5 flex items-center justify-between">
           <span class="text-[10px] font-black text-slate-500 uppercase tracking-widest">Exercise Status</span>
           <div class="flex items-center gap-2">
              <div class="w-1.5 h-1.5 rounded-full" :class="evaluationStatus === 'success' ? 'bg-emerald-500 animate-pulse' : 'bg-orange-500'"></div>
              <span class="text-[10px] font-black uppercase tracking-widest" :class="evaluationStatus === 'success' ? 'text-emerald-400' : 'text-orange-400'">
                {{ evaluationStatus === 'success' ? 'Confirmed' : evaluationStatus === 'fail' ? 'Incorrect' : 'Pending' }}
              </span>
           </div>
        </div>

        <div class="flex gap-2 px-1">
          <div v-for="(_, i) in slides" :key="i" 
               class="h-1 rounded-full transition-all duration-500" 
               :class="i === step ? 'w-12 bg-cyan-400 shadow-[0_0_10px_rgba(34,211,238,0.4)]' : 'w-3 bg-slate-800'"></div>
        </div>
        
        <div class="flex gap-4">
          <button @click="prev" :disabled="step === 0" 
                  class="p-4 rounded-2xl bg-slate-800/50 border border-white/5 disabled:opacity-10 hover:bg-slate-700/50 transition-all text-white group/btn">
            <ChevronLeft class="w-6 h-6 group-hover/btn:-translate-x-1 transition-transform" />
          </button>
          <button @click="next" 
                  :class="[isComplete ? 'bg-emerald-500 shadow-[0_0_40px_rgba(16,185,129,0.4)]' : 'bg-cyan-500 shadow-[0_10px_30px_rgba(6,182,212,0.3)]']"
                  class="flex-grow flex items-center justify-center gap-3 py-4 rounded-2xl text-slate-950 font-black uppercase tracking-widest text-sm transition-all hover:scale-[1.02] active:scale-[0.98]">
            {{ step === slides.length - 1 ? 'Start Protocol' : 'Continue' }}
            <Check v-if="isComplete" class="w-5 h-5" />
            <ChevronRight v-else class="w-5 h-5" />
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.tutorial-content :deep(p) { margin-bottom: 1.5rem; }
.tutorial-content :deep(strong) { color: #22d3ee; font-weight: 900; }
.custom-scrollbar::-webkit-scrollbar { width: 3px; }
.custom-scrollbar::-webkit-scrollbar-track { background: transparent; }
.custom-scrollbar::-webkit-scrollbar-thumb { background: rgba(255,255,255,0.1); border-radius: 10px; }

@keyframes slide-in-right {
  from { transform: translateX(100px); opacity: 0; }
  to { transform: translateX(0); opacity: 1; }
}
.animate-in { animation: slide-in-right 0.6s cubic-bezier(0.16, 1, 0.3, 1); }
</style>
