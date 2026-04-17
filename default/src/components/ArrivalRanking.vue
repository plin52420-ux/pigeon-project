<template>
  <div v-if="ranked.length > 0 || lostList.length > 0" class="arrival-ranking">
    <!-- Settled: vertical detailed layout -->
    <template v-if="isSettled">
      <div class="settle-label">{{ LANG.ranking?.final || 'FINAL' }}</div>
      <div v-for="r in ranked" :key="'r' + r.rank" class="settle-row settle-ok">
        <b>{{ medal(r.rank) }}#{{ r.rank }}</b> {{ r.label }} &#10003;
      </div>
      <div v-for="l in lostList" :key="'l' + l.id" class="settle-row settle-miss">
        &#10007; {{ l.label }} MISS
      </div>
    </template>

    <!-- Normal: inline medals top 5 -->
    <template v-else>
      <span class="rank-title">{{ LANG.ranking?.arrival || 'Arrival Ranking:' }}</span>
      <span
        v-for="r in ranked.slice(0, 5)"
        :key="r.rank"
        class="arrival-medal"
        :class="'medal-' + r.rank"
      >
        {{ medal(r.rank) }}{{ r.rank }}. {{ r.label }}
      </span>
    </template>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { LANG } from '../composables/useLang.js'

const props = defineProps({
  pigeons: { type: Array, default: () => [] },
  gameState: { type: String, default: '' },
  settledRanks: { type: Array, default: () => [] },
  settledLosts: { type: Array, default: () => [] },
  rankOverrides: { type: Array, default: () => [] },
  lostOverrides: { type: Array, default: () => [] }
})

const MEDALS = ['', '\u{1F947}', '\u{1F948}', '\u{1F949}']

function medal(rank) {
  return rank <= 3 ? MEDALS[rank] : ''
}

const isSettled = computed(() => {
  return props.gameState === '/state/settle' && props.settledRanks.length > 0
})

const ranked = computed(() => {
  const useRanks =
    props.settledRanks.length > 0 ? props.settledRanks :
    props.rankOverrides.length > 0 ? props.rankOverrides : null

  if (useRanks) {
    return useRanks.map(ro => {
      const p = props.pigeons.find(x => x.id === ro.id)
      return { rank: ro.rank, label: p ? (p.customId || '#' + p.id) : '#' + ro.id }
    }).sort((a, b) => a.rank - b.rank)
  }

  return props.pigeons
    .filter(p => p.finished && p.rank > 0)
    .sort((a, b) => a.rank - b.rank)
    .map(p => ({ rank: p.rank, label: p.customId || '#' + p.id }))
})

const lostList = computed(() => {
  const losts = isSettled.value ? props.settledLosts : (props.lostOverrides || [])
  return losts.map(l => {
    const p = props.pigeons.find(x => x.id === l.id)
    return { id: l.id, label: p ? (p.customId || '#' + p.id) : '#' + l.id }
  })
})
</script>

<style scoped>
.arrival-ranking {
  display: flex;
  gap: 8px;
  align-items: center;
  flex-wrap: wrap;
  margin-bottom: 8px;
}
.rank-title {
  font-size: 12px;
  color: #6b7280;
  font-weight: bold;
}
.arrival-medal {
  display: flex;
  align-items: center;
  gap: 4px;
  font-size: 12px;
  font-weight: bold;
}
.medal-1 { color: #d97706; }
.medal-2 { color: #6c757d; }
.medal-3 { color: #b45309; }

/* Settled vertical layout */
.settle-label {
  font-size: 11px;
  color: #6b7280;
  font-weight: bold;
  width: 100%;
  margin-bottom: 4px;
}
.settle-row {
  font-size: 12px;
  font-family: Consolas, monospace;
  padding: 2px 0;
  width: 100%;
}
.settle-ok { color: #198754; }
.settle-miss { color: #dc3545; opacity: 0.7; }

/* When settled, stack vertically */
.arrival-ranking:has(.settle-label) {
  flex-direction: column;
  align-items: flex-start;
}

@media (max-width: 600px) {
  .arrival-medal { font-size: 11px; }
}
</style>
