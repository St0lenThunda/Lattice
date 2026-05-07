<script setup lang="ts">
import { useToast } from '../composables/useToast'
import { CheckCircle, AlertTriangle, Info, XCircle } from 'lucide-vue-next'

const { toasts } = useToast()

const getIcon = (type: string) => {
  switch (type) {
    case 'success': return CheckCircle
    case 'warning': return AlertTriangle
    case 'error': return XCircle
    default: return Info
  }
}

const getColor = (type: string) => {
  switch (type) {
    case 'success': return 'text-emerald-400 border-emerald-500/30 bg-emerald-950/40'
    case 'warning': return 'text-amber-400 border-amber-500/30 bg-amber-950/40'
    case 'error': return 'text-red-400 border-red-500/30 bg-red-950/40'
    default: return 'text-cyan-400 border-cyan-500/30 bg-cyan-950/40'
  }
}
</script>

<template>
  <div class="fixed bottom-6 right-6 z-[150] flex flex-col gap-3 pointer-events-none">
    <TransitionGroup name="toast">
      <div v-for="toast in toasts" :key="toast.id" 
           class="flex items-start gap-4 p-4 rounded-xl border shadow-2xl backdrop-blur-md pointer-events-auto max-w-sm w-full"
           :class="getColor(toast.type)">
        <component :is="getIcon(toast.type)" class="w-6 h-6 flex-shrink-0 mt-0.5" />
        <div class="flex flex-col gap-1">
          <span class="font-bold text-sm tracking-wide text-white">{{ toast.title }}</span>
          <span class="text-xs text-slate-300 leading-relaxed">{{ toast.message }}</span>
        </div>
      </div>
    </TransitionGroup>
  </div>
</template>

<style scoped>
.toast-enter-active,
.toast-leave-active {
  transition: all 0.4s cubic-bezier(0.175, 0.885, 0.32, 1.275);
}
.toast-enter-from,
.toast-leave-to {
  opacity: 0;
  transform: translateX(120px) scale(0.9);
}
</style>
