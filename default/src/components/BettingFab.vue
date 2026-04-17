<template>
  <!-- Floating Action Button (draggable) -->
  <div
    ref="fabEl"
    class="betting-fab"
    :style="fabStyle"
    @mousedown="onDragStart"
    @touchstart="onDragStart"
    @click="onFabClick"
  >
    <i class="pi pi-dollar"></i>
  </div>

  <!-- Overlay backdrop + panel -->
  <Teleport to="body">
    <div v-if="isOpen" class="fab-backdrop" @click="close"></div>
    <Transition name="fab-slide">
      <div v-if="isOpen" class="fab-panel">
        <div class="fab-panel-header">
          <span class="fab-panel-title">{{ LANG.betting || 'Betting' }}</span>
          <button class="fab-close-btn" @click="close"><i class="pi pi-times"></i></button>
        </div>
        <div class="fab-panel-body">
          <BettingPanel
            :pigeons="pigeons"
            :gameState="gameState"
            :allowBet="allowBet"
            :enabledGames="enabledGames"
            :allOdds="allOdds"
            :bracketSize="bracketSize"
            :bets="bets"
            :settledRanks="settledRanks"
            :settledLosts="settledLosts"
            :rankOverrides="rankOverrides"
            :lostOverrides="lostOverrides"
            @place-bet="(data) => $emit('place-bet', data)"
          />
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<script setup>
import { ref, computed, onMounted, onUnmounted } from 'vue'
import { LANG } from '../composables/useLang.js'
import BettingPanel from './BettingPanel.vue'

defineProps({
  pigeons: { type: Array, default: () => [] },
  gameState: { type: String, default: '' },
  allowBet: { type: Boolean, default: false },
  enabledGames: { type: Object, default: () => ({}) },
  allOdds: { type: Array, default: () => [] },
  bracketSize: { type: Number, default: 10 },
  bets: { type: Array, default: () => [] },
  settledRanks: { type: Array, default: () => [] },
  settledLosts: { type: Array, default: () => [] },
  rankOverrides: { type: Array, default: () => [] },
  lostOverrides: { type: Array, default: () => [] }
})

defineEmits(['place-bet'])

const isOpen = ref(false)
const fabEl = ref(null)

// FAB position
const fabX = ref(window.innerWidth - 70)
const fabY = ref(window.innerHeight - 140)

const fabStyle = computed(() => ({
  left: fabX.value + 'px',
  top: fabY.value + 'px'
}))

// Drag state
let dragging = false
let dragMoved = false
let startX = 0, startY = 0, origX = 0, origY = 0

function onDragStart(e) {
  dragging = true
  dragMoved = false
  const touch = e.touches ? e.touches[0] : e
  startX = touch.clientX
  startY = touch.clientY
  origX = fabX.value
  origY = fabY.value

  document.addEventListener('mousemove', onDragMove)
  document.addEventListener('mouseup', onDragEnd)
  document.addEventListener('touchmove', onDragMove, { passive: false })
  document.addEventListener('touchend', onDragEnd)
}

function onDragMove(e) {
  if (!dragging) return
  e.preventDefault()
  const touch = e.touches ? e.touches[0] : e
  const dx = touch.clientX - startX
  const dy = touch.clientY - startY
  if (Math.abs(dx) > 3 || Math.abs(dy) > 3) dragMoved = true
  fabX.value = Math.max(0, Math.min(window.innerWidth - 56, origX + dx))
  fabY.value = Math.max(0, Math.min(window.innerHeight - 56, origY + dy))
}

function onDragEnd() {
  dragging = false
  document.removeEventListener('mousemove', onDragMove)
  document.removeEventListener('mouseup', onDragEnd)
  document.removeEventListener('touchmove', onDragMove)
  document.removeEventListener('touchend', onDragEnd)
}

function onFabClick() {
  if (dragMoved) return
  isOpen.value = !isOpen.value
}

function close() {
  isOpen.value = false
}

function onResize() {
  fabX.value = Math.min(fabX.value, window.innerWidth - 56)
  fabY.value = Math.min(fabY.value, window.innerHeight - 56)
}

onMounted(() => window.addEventListener('resize', onResize))
onUnmounted(() => window.removeEventListener('resize', onResize))
</script>

<style scoped>
.betting-fab {
  position: fixed;
  z-index: 9999;
  width: 52px;
  height: 52px;
  border-radius: 50%;
  background: #198754;
  color: #fff;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 22px;
  box-shadow: 0 4px 12px rgba(0,0,0,0.25);
  cursor: pointer;
  user-select: none;
  touch-action: none;
  transition: background 0.15s;
}
.betting-fab:hover {
  background: #157347;
}

.fab-backdrop {
  position: fixed;
  top: 0; left: 0; right: 0; bottom: 0;
  background: rgba(0,0,0,0.3);
  z-index: 10000;
}

.fab-panel {
  position: fixed;
  bottom: 0;
  left: 0;
  right: 0;
  z-index: 10010;
  background: #f8f9fa;
  border-top: 2px solid #dee2e6;
  border-radius: 16px 16px 0 0;
  max-height: 75vh;
  display: flex;
  flex-direction: column;
}
.fab-panel-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 10px 16px 6px;
  border-bottom: 1px solid #dee2e6;
}
.fab-panel-title {
  font-weight: bold;
  font-size: 14px;
  color: #333;
}
.fab-close-btn {
  background: none;
  border: none;
  font-size: 16px;
  color: #6c757d;
  cursor: pointer;
  padding: 4px;
}
.fab-panel-body {
  overflow-y: auto;
  flex: 1;
}

/* Slide transition */
.fab-slide-enter-active,
.fab-slide-leave-active {
  transition: transform 0.3s ease;
}
.fab-slide-enter-from,
.fab-slide-leave-to {
  transform: translateY(100%);
}
</style>
