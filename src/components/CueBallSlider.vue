<script setup lang="ts">
import { computed } from 'vue'

const props = defineProps<{
  sideSpin: number     // -1 to 1
  verticalSpin: number // -1 to 1
  disabled?: boolean
}>()

const emit = defineEmits(['update:sideSpin', 'update:verticalSpin'])

const tipX = computed(() => ((props.sideSpin + 1) / 2) * 100)
const tipY = computed(() => ((props.verticalSpin * -1 + 1) / 2) * 100) // Flip Y for visual consistency

const handleInteraction = (e: MouseEvent | TouchEvent) => {
  if (props.disabled) return
  
  const rect = (e.currentTarget as HTMLElement).getBoundingClientRect()
  const clientX = 'touches' in e ? e.touches[0].clientX : e.clientX
  const clientY = 'touches' in e ? e.touches[0].clientY : e.clientY
  
  const x = ((clientX - rect.left) / rect.width) * 2 - 1
  const y = (((clientY - rect.top) / rect.height) * 2 - 1) * -1
  
  // Constrain to circle (tip cannot exceed ball radius)
  const dist = Math.sqrt(x*x + y*y)
  const scale = dist > 0.9 ? 0.9 / dist : 1
  
  emit('update:sideSpin', x * scale)
  emit('update:verticalSpin', y * scale)
}

const updateSideSpin = (e: Event) => {
  emit('update:sideSpin', parseFloat((e.target as HTMLInputElement).value))
}

const updateVerticalSpin = (e: Event) => {
  emit('update:verticalSpin', parseFloat((e.target as HTMLInputElement).value))
}
</script>

<template>
  <div class="flex flex-col items-center gap-6 p-4">
    <!-- 2D Interactive Cue Ball -->
    <div 
      @mousedown="handleInteraction"
      @mousemove="(e) => e.buttons === 1 && handleInteraction(e)"
      class="relative w-36 h-36 rounded-full bg-white shadow-[inset_-10px_-10px_30px_rgba(0,0,0,0.1),0_15px_30px_rgba(0,0,0,0.4)] flex items-center justify-center overflow-hidden cursor-crosshair group active:scale-95 transition-transform"
    >
      <!-- Subtle Surface Reflections -->
      <div class="absolute top-4 left-4 w-10 h-10 bg-white opacity-50 rounded-full blur-lg"></div>
      
      <!-- Aiming Crosshair -->
      <div class="absolute w-full h-[1px] bg-slate-200/40"></div>
      <div class="absolute h-full w-[1px] bg-slate-200/40"></div>
      
      <!-- The Tip Contact Point (2D Thumb) -->
      <div 
        class="absolute w-5 h-5 bg-red-500 rounded-full shadow-[0_0_15px_rgba(239,68,68,0.7)] transition-all duration-75 z-10 pointer-events-none"
        :style="{ left: `calc(${tipX}% - 10px)`, top: `calc(${tipY}% - 10px)` }"
      >
        <div class="absolute inset-0 border-2 border-white/30 rounded-full scale-125"></div>
      </div>

      <!-- Surface Texture -->
      <div class="absolute inset-0 bg-gradient-to-br from-white/20 to-black/10 pointer-events-none"></div>
    </div>

    <!-- Spin Controls -->
    <div class="w-full space-y-4">
      <div class="space-y-2">
        <div class="flex justify-between items-center">
          <label class="text-[10px] font-black uppercase text-slate-500">Side English</label>
          <span class="text-xs font-bold" :class="sideSpin > 0 ? 'text-emerald-400' : sideSpin < 0 ? 'text-red-400' : 'text-slate-300'">
            {{ sideSpin > 0.1 ? 'Right' : sideSpin < -0.1 ? 'Left' : 'Center' }}
          </span>
        </div>
        <input 
          type="range" 
          min="-1" 
          max="1" 
          step="0.01" 
          :value="sideSpin"
          @input="updateSideSpin"
          :disabled="disabled"
          class="w-full accent-emerald-500 bg-slate-800 rounded-lg appearance-none h-2 cursor-pointer"
        />
      </div>

      <div class="space-y-2">
        <div class="flex justify-between items-center">
          <label class="text-[10px] font-black uppercase text-slate-500">Vertical Spin</label>
          <span class="text-xs font-bold" :class="verticalSpin > 0 ? 'text-blue-400' : verticalSpin < 0 ? 'text-orange-400' : 'text-slate-300'">
            {{ verticalSpin > 0.1 ? 'Follow' : verticalSpin < -0.1 ? 'Draw' : 'Stun' }}
          </span>
        </div>
        <input 
          type="range" 
          min="-1" 
          max="1" 
          step="0.01" 
          :value="verticalSpin"
          @input="updateVerticalSpin"
          :disabled="disabled"
          class="w-full accent-blue-500 bg-slate-800 rounded-lg appearance-none h-2 cursor-pointer"
        />
      </div>
    </div>
  </div>
</template>

<style scoped>
input[type=range]::-webkit-slider-thumb {
  -webkit-appearance: none;
  height: 16px;
  width: 16px;
  border-radius: 50%;
  background: white;
  cursor: pointer;
  box-shadow: 0 0 10px rgba(0,0,0,0.5);
}
</style>
