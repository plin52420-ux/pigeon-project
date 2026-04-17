import { ref, onMounted, onUnmounted } from 'vue'

const isMobile = ref(window.innerWidth < 768)

function update() {
  isMobile.value = window.innerWidth < 768
}

export function useResponsive() {
  onMounted(() => window.addEventListener('resize', update))
  onUnmounted(() => window.removeEventListener('resize', update))
  return { isMobile }
}
