<template>
  <div class="gps-panel">
    <div class="gps-title">{{ LANG.gps_status || 'GPS Status' }}</div>
    <div v-if="!pigeons.length" class="gps-empty">{{ LANG.no_data || 'No data' }}</div>
    <div v-for="(p, i) in pigeons" :key="p.id" class="gps-item">
      <span class="gps-id" :style="{ color: pigeonColor(i) }">
        {{ p.customId || ('#' + p.id) }}
      </span>
      <span :class="statusClass(p)" class="gps-val">{{ statusText(p) }}</span>
      <span class="gps-val">{{ p.distToEnd ? p.distToEnd.toFixed(1) + 'km' : '--' }}</span>
    </div>
  </div>
</template>

<script setup>
import { LANG } from '../composables/useLang.js'

defineProps({
  pigeons: { type: Array, default: () => [] }
})

const PIGEON_COLORS = [
  '#3b82f6','#ef4444','#22c55e','#fbbf24','#a855f7',
  '#ec4899','#14b8a6','#f97316','#06b6d4','#8b5cf6',
  '#10b981','#f43f5e','#0ea5e9','#d946ef','#84cc16',
  '#e11d48','#2dd4bf','#fb923c','#818cf8','#facc15'
]

function pigeonColor(idx) {
  return PIGEON_COLORS[idx % PIGEON_COLORS.length]
}

function statusClass(p) {
  if (p.lost) return 'gps-lost'
  if (p.finished) return 'gps-finished'
  if (p.isLeading) return 'gps-leading'
  return ''
}

function statusText(p) {
  if (p.lost) return LANG.lost || 'LOST'
  if (p.finished) return `#${p.rank} ${LANG.arrived || 'Arrived'}`
  if (p.isLeading) return LANG.leading || 'Leading'
  return `${(p.progress * 100).toFixed(1)}%`
}
</script>

<style scoped>
.gps-panel {
  position: fixed;
  top: 40px;
  right: 12px;
  z-index: 100;
  background: rgba(255,255,255,0.95);
  border: 1px solid #dee2e6;
  border-radius: 8px;
  padding: 8px 12px;
  font-size: 11px;
  max-width: 220px;
  max-height: 50vh;
  overflow-y: auto;
  box-shadow: 0 2px 8px rgba(0,0,0,0.1);
}
.gps-title {
  font-weight: bold;
  color: #0d6efd;
  margin-bottom: 4px;
  font-size: 12px;
}
.gps-empty {
  color: #6b7280;
}
.gps-item {
  display: flex;
  justify-content: space-between;
  gap: 8px;
  padding: 2px 0;
  border-bottom: 1px solid #eee;
}
.gps-item:last-child {
  border-bottom: none;
}
.gps-id {
  font-weight: bold;
}
.gps-val {
  font-family: Consolas, monospace;
  color: #6c757d;
}
.gps-lost { color: #dc3545; }
.gps-finished { color: #198754; }
.gps-leading { color: #0d6efd; }

@media (max-width: 600px) {
  .gps-panel {
    max-width: 160px;
    font-size: 10px;
    padding: 6px 8px;
  }
}
</style>
