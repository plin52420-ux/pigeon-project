<template>
  <div>
    <h6 class="section-title">{{ LANG.edit_ranking || 'Edit Ranking' }}</h6>

    <!-- OK list -->
    <div class="rank-section-label ok-label">OK</div>
    <div ref="okListEl" class="rank-list">
      <div
        v-for="(p, idx) in okList"
        :key="'ok-' + p.id"
        class="rank-item"
        draggable="true"
        :data-pigeon-id="p.id"
        @dragstart="onDragStart($event, idx)"
        @dragover.prevent="onDragOver($event, idx)"
        @dragleave="onDragLeave($event)"
        @drop="onDrop($event, idx)"
        @dragend="onDragEnd"
      >
        <span class="rank-num">{{ idx + 1 }}</span>
        <span class="rank-label">
          <b>{{ p.customId || '#' + p.id }}</b>
          <span v-if="p.name"> {{ p.name }}</span>
        </span>
        <button class="miss-toggle-btn not-miss" @click="toggleToMiss(idx)">OK</button>
        <span class="rank-drag">&#x2965;</span>
      </div>
      <div v-if="okList.length === 0" class="text-muted-center">--</div>
    </div>

    <!-- MISS list -->
    <div class="rank-section-label miss-label">MISS</div>
    <div class="rank-list">
      <div
        v-for="(p, idx) in missList"
        :key="'miss-' + p.id"
        class="rank-item is-miss"
      >
        <span class="rank-num" style="color: #ea580c;">X</span>
        <span class="rank-label">
          <b style="color: #ea580c;">{{ p.customId || '#' + p.id }}</b>
          <span v-if="p.name"> {{ p.name }}</span>
        </span>
        <button class="miss-toggle-btn is-miss" @click="toggleToOk(idx)">MISS</button>
      </div>
      <div v-if="missList.length === 0" class="text-muted-center">--</div>
    </div>
  </div>
</template>

<script setup>
import { ref, watch, onMounted } from 'vue'
import { LANG } from '../composables/useLang.js'

const props = defineProps({
  pigeons: { type: Array, default: () => [] },
  rankOverrides: { type: Array, default: () => [] },
  lostOverrides: { type: Array, default: () => [] }
})

const emit = defineEmits(['update'])

const okList = ref([])
const missList = ref([])

let dragIdx = null

function buildLists() {
  const lostIds = new Set((props.lostOverrides || []).map(l => l.id))
  const rankMap = {}
  ;(props.rankOverrides || []).forEach(r => { rankMap[r.id] = r.rank })

  const ok = []
  const miss = []

  // Build from rankOverrides order
  const ranked = [...(props.rankOverrides || [])].sort((a, b) => a.rank - b.rank)
  ranked.forEach(r => {
    const p = props.pigeons.find(x => x.id === r.id)
    if (p && !lostIds.has(p.id)) {
      ok.push({ ...p })
    }
  })

  // Add any pigeon not in rankOverrides and not in lostOverrides
  props.pigeons.forEach(p => {
    if (!rankMap[p.id] && !lostIds.has(p.id)) {
      ok.push({ ...p })
    }
  })

  props.pigeons.forEach(p => {
    if (lostIds.has(p.id)) {
      miss.push({ ...p })
    }
  })

  okList.value = ok
  missList.value = miss
}

function toggleToMiss(idx) {
  const item = okList.value.splice(idx, 1)[0]
  missList.value.push(item)
  emitUpdate()
}

function toggleToOk(idx) {
  const item = missList.value.splice(idx, 1)[0]
  okList.value.push(item)
  emitUpdate()
}

function onDragStart(e, idx) {
  dragIdx = idx
  e.target.classList.add('dragging')
  e.dataTransfer.effectAllowed = 'move'
}

function onDragOver(e, idx) {
  e.dataTransfer.dropEffect = 'move'
  e.currentTarget.classList.add('drag-over')
}

function onDragLeave(e) {
  e.currentTarget.classList.remove('drag-over')
}

function onDrop(e, idx) {
  e.currentTarget.classList.remove('drag-over')
  if (dragIdx === null || dragIdx === idx) return
  const items = [...okList.value]
  const [moved] = items.splice(dragIdx, 1)
  items.splice(idx, 0, moved)
  okList.value = items
  emitUpdate()
}

function onDragEnd(e) {
  e.target.classList.remove('dragging')
  dragIdx = null
}

function emitUpdate() {
  const ranks = okList.value.map((p, i) => ({ id: p.id, rank: i + 1 }))
  const losts = missList.value.map(p => ({ id: p.id, lost: true }))
  emit('update', ranks, losts)
}

watch(() => [props.pigeons, props.rankOverrides, props.lostOverrides], buildLists, { deep: true })
onMounted(buildLists)
</script>

<style scoped>
.section-title {
  text-transform: uppercase;
  color: #6c757d;
  font-size: 12px;
  font-weight: bold;
  margin-bottom: 8px;
}
.rank-section-label {
  font-size: 12px;
  font-weight: bold;
  margin-bottom: 4px;
  margin-top: 8px;
}
.ok-label { color: #198754; }
.miss-label { color: #ea580c; }
.rank-list {
  display: flex;
  flex-direction: column;
  gap: 3px;
}
.rank-item {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 6px 10px;
  background: #f8f9fa;
  border-radius: 6px;
  border-left: 3px solid #0d6efd;
  font-size: 12px;
  font-family: Consolas, monospace;
  cursor: grab;
  user-select: none;
}
.rank-item:active { cursor: grabbing; }
.rank-item.dragging { opacity: 0.5; }
.rank-item.drag-over { border-top: 2px solid #0d6efd; }
.rank-item.is-miss {
  border-left-color: #ea580c !important;
  opacity: 0.7;
  cursor: default;
}
.rank-num {
  font-weight: bold;
  color: #d97706;
  width: 24px;
  text-align: center;
  font-size: 14px;
}
.rank-label { flex: 1; color: #495057; }
.rank-drag { color: #adb5bd; font-size: 14px; }
.miss-toggle-btn {
  padding: 1px 6px;
  border-radius: 3px;
  font-size: 10px;
  cursor: pointer;
  border: 1px solid;
  background: transparent;
}
.miss-toggle-btn.is-miss { color: #ea580c; border-color: #ea580c; }
.miss-toggle-btn.not-miss { color: #0d9488; border-color: #0d9488; }
.text-muted-center {
  text-align: center;
  color: #6c757d;
  font-size: 12px;
  padding: 4px;
}
</style>
