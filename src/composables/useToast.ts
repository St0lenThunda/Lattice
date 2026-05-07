import { ref } from 'vue'

export interface Toast {
  id: string
  title: string
  message: string
  type: 'info' | 'success' | 'warning' | 'error'
}

const toasts = ref<Toast[]>([])

export function useToast() {
  const addToast = (toast: Omit<Toast, 'id'>, duration = 4000) => {
    const id = Math.random().toString(36).substr(2, 9)
    console.log(`[TOAST]: ${toast.title} - ${toast.message} (${toast.type})`)
    toasts.value.push({ ...toast, id })
    setTimeout(() => {
      removeToast(id)
    }, duration)
  }

  const removeToast = (id: string) => {
    toasts.value = toasts.value.filter(t => t.id !== id)
  }

  return {
    toasts,
    addToast,
    removeToast
  }
}
