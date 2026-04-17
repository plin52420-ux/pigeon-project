<template>
  <Dialog
    :visible="visible"
    @update:visible="v => emit('update:visible', v)"
    :modal="true"
    :draggable="false"
    :style="{ width: '90vw', maxWidth: '900px' }"
  >
    <template #header>
      <div class="flow-header">
        <h5 class="flow-title">{{ title }}</h5>
        <Tag :value="stateLabel" severity="secondary" />
      </div>
    </template>

    <!-- FSM Buttons -->
    <div class="fsm-buttons">
      <Button
        v-for="btn in fsmButtons"
        :key="btn.path"
        :label="btn.label"
        :severity="btn.active ? 'danger' : 'secondary'"
        :disabled="!btn.active"
        class="flex-fill"
        @click="emit('fsm-action', btn.path)"
      />
    </div>

    <!-- Map Mode Toggle -->
    <div class="map-toggle-row">
      <label class="map-toggle-label">{{ LANG.map_background || 'Map Background' }}</label>
      <InputSwitch :modelValue="mapMode" @update:modelValue="v => emit('toggle-map', v)" />
    </div>

    <!-- Bet Stats -->
    <div class="stat-row">
      <div class="stat-card">
        <div class="stat-num">{{ betStats.count }}</div>
        <div class="stat-label">{{ LANG.bets || 'Bets' }}</div>
      </div>
      <div class="stat-card">
        <div class="stat-num">${{ betStats.totalAmt }}</div>
        <div class="stat-label">{{ LANG.total_bet || 'Total Bet' }}</div>
      </div>
      <div class="stat-card">
        <div class="stat-num">${{ betStats.totalPay }}</div>
        <div class="stat-label">{{ LANG.payout || 'Payout' }}</div>
      </div>
      <div class="stat-card">
        <div class="stat-num" :style="{ color: betStats.profit >= 0 ? '#198754' : '#dc3545' }">
          {{ betStats.profit >= 0 ? '+' : '' }}${{ betStats.profit }}
        </div>
        <div class="stat-label">{{ LANG.profit || 'Profit' }}</div>
      </div>
    </div>

    <!-- Bet List -->
    <div class="bet-list-wrap">
      <DataTable :value="bets" size="small" v-if="bets.length > 0" stripedRows>
        <Column header="#" field="id" style="width: 40px;" />
        <Column :header="LANG.game_type || 'Game'" field="gameType">
          <template #body="{ data }">
            {{ gameNames[data.gameType] || data.gameType }}
          </template>
        </Column>
        <Column :header="LANG.selection || 'Selection'">
          <template #body="{ data }">{{ fmtSel(data.selection) }}</template>
        </Column>
        <Column :header="LANG.amount || 'Amount'">
          <template #body="{ data }">${{ data.amount }}</template>
        </Column>
        <Column :header="LANG.odds || 'Odds'">
          <template #body="{ data }">{{ (data.odds || 0).toFixed(2) }}</template>
        </Column>
        <Column :header="LANG.result_label || 'Result'">
          <template #body="{ data }">
            <span v-if="data.won === true" class="text-success fw-bold">
              {{ LANG.result?.win || 'Win' }} +${{ (data.payout || 0).toFixed(0) }}
            </span>
            <span v-else-if="data.won === false" class="text-danger">
              {{ LANG.result?.lose || 'Lose' }}
            </span>
            <span v-else class="text-muted">--</span>
          </template>
        </Column>
      </DataTable>
      <div v-else class="empty-msg">{{ LANG.no_bets || 'No bets' }}</div>
    </div>

    <!-- Live Ranking -->
    <div v-if="showRanking" class="section">
      <h6 class="section-title">{{ LANG.live_ranking || 'Live Ranking' }}</h6>
      <div class="rank-list-wrap">
        <!-- Settled or Override header -->
        <div v-if="useSettled || useOverrides" class="rank-mode-label">
          {{ useSettled ? 'FINAL (Settled)' : 'Adjusted by Judge' }}
        </div>

        <!-- Settled/Override ranks -->
        <template v-if="useSettled || useOverrides">
          <div v-for="r in sortedRanks" :key="'r-'+r.id" class="rank-line ok">
            <b>{{ rankMedal(r.rank) }}#{{ r.rank }}</b>
            {{ pigeonLabel(r.id) }} ✓
          </div>
          <div v-for="p in lostPigeons" :key="'l-'+p.id" class="rank-line miss">
            ✗ {{ pigeonLabel(p.id) }} MISS
          </div>
        </template>

        <!-- Normal live ranking -->
        <template v-else>
          <div v-for="p in finishedPigeons" :key="'f-'+p.id" class="rank-line ok">
            <b>{{ rankMedal(p.rank) }}#{{ p.rank }}</b>
            {{ pigeonLabel(p.id) }} ✓
          </div>
          <div v-for="p in flyingPigeons" :key="'fly-'+p.id" class="rank-line" :class="{ leading: p.isLeading }">
            {{ p.isLeading ? '>' : '  ' }}
            {{ pigeonLabel(p.id) }}
            <span class="rank-detail">
              {{ (p.progress * 100).toFixed(1) }}% | {{ p.distToEnd ? p.distToEnd.toFixed(1) + 'km' : '--' }}
            </span>
          </div>
          <div v-for="p in lostPigeonsDirect" :key="'lo-'+p.id" class="rank-line miss">
            ✗ {{ pigeonLabel(p.id) }} MISS
          </div>
        </template>

        <div v-if="pigeons.length === 0" class="text-muted">--</div>
      </div>
    </div>

    <!-- Game Toggle -->
    <div class="section">
      <GameToggle
        :enabledGames="enabledGames"
        :gameNames="gameNames"
        @toggle="(gt, en) => emit('toggle-game', gt, en)"
      />
    </div>

    <!-- Flow Map -->
    <div class="section">
      <FlowMap
        :show="showMap"
        :startLat="mapCoords.startLat"
        :startLng="mapCoords.startLng"
        :endLat="mapCoords.endLat"
        :endLng="mapCoords.endLng"
        :pigeons="pigeons"
      />
    </div>

    <!-- Rank Editor (verify state only) -->
    <div v-if="state === '/state/verify'" class="section">
      <RankEditor
        :pigeons="pigeons"
        :rankOverrides="rankOverrides"
        :lostOverrides="lostOverrides"
        @update="(ranks, losts) => emit('update-ranks', ranks, losts)"
      />
    </div>
  </Dialog>
</template>

<script setup>
import { computed } from 'vue'
import Dialog from 'primevue/dialog'
import Button from 'primevue/button'
import Tag from 'primevue/tag'
import InputSwitch from 'primevue/inputswitch'
import DataTable from 'primevue/datatable'
import Column from 'primevue/column'
import GameToggle from './GameToggle.vue'
import FlowMap from './FlowMap.vue'
import RankEditor from './RankEditor.vue'
import { LANG } from '../composables/useLang.js'

const props = defineProps({
  visible: { type: Boolean, default: false },
  roundId: { type: String, default: '' },
  title: { type: String, default: '' },
  state: { type: String, default: '' },
  status: { type: Number, default: 0 },
  pigeons: { type: Array, default: () => [] },
  bets: { type: Array, default: () => [] },
  enabledGames: { type: Object, default: () => ({}) },
  settledRanks: { type: Array, default: () => [] },
  settledLosts: { type: Array, default: () => [] },
  rankOverrides: { type: Array, default: () => [] },
  lostOverrides: { type: Array, default: () => [] },
  startLat: { type: Number, default: 25.033 },
  startLng: { type: Number, default: 121.565 },
  endLat: { type: Number, default: 24.148 },
  endLng: { type: Number, default: 120.674 },
  mapMode: { type: Boolean, default: false }
})

const emit = defineEmits(['update:visible', 'fsm-action', 'settle', 'toggle-game', 'update-ranks', 'toggle-map'])

const gameNames = computed(() => LANG.game || {})

const stateLabel = computed(() => props.state || 'IDLE')

const fsmButtons = computed(() => {
  const s = props.state
  const st = props.status
  const btns = [
    { label: 'Open Betting', path: '/round/start', active: false },
    { label: 'Close Betting', path: '/round/close', active: false },
    { label: 'Start Race', path: '/round/run', active: false },
    { label: 'End Race', path: '/round/end', active: false },
    { label: 'Settle', path: '/round/settle', active: false }
  ]
  if (st >= 5) return btns
  if (s === '/state/bet') btns[1].active = true
  else if (s === '/state/wait') btns[2].active = true
  else if (s === '/state/draw') btns[3].active = true
  else if (s === '/state/verify') btns[4].active = true
  else if (!s || st === 0) btns[0].active = true
  return btns
})

const betStats = computed(() => {
  const count = props.bets.length
  const totalAmt = props.bets.reduce((s, b) => s + (b.amount || 0), 0)
  const totalPay = props.bets.reduce((s, b) => s + (b.payout || 0), 0)
  return {
    count,
    totalAmt: totalAmt.toFixed(0),
    totalPay: totalPay.toFixed(0),
    profit: (totalAmt - totalPay).toFixed(0)
  }
})

const showRanking = computed(() => {
  const s = props.state
  return s === '/state/draw' || s === '/state/verify' || s === '/state/settle'
})

const showMap = computed(() => showRanking.value)

const mapCoords = computed(() => ({
  startLat: props.startLat,
  startLng: props.startLng,
  endLat: props.endLat,
  endLng: props.endLng
}))

const useSettled = computed(() => props.state === '/state/settle' && props.settledRanks.length > 0)
const useOverrides = computed(() => props.state === '/state/verify' && props.rankOverrides.length > 0)

const sortedRanks = computed(() => {
  const ranks = useSettled.value ? props.settledRanks : props.rankOverrides
  return [...ranks].sort((a, b) => a.rank - b.rank)
})

const lostPigeons = computed(() => {
  const losts = useSettled.value ? props.settledLosts : props.lostOverrides
  const lostIds = new Set((losts || []).map(l => l.id))
  return props.pigeons.filter(p => lostIds.has(p.id))
})

const finishedPigeons = computed(() =>
  props.pigeons.filter(p => p.finished && p.rank > 0).sort((a, b) => a.rank - b.rank)
)

const flyingPigeons = computed(() =>
  props.pigeons.filter(p => !p.finished && !p.lost).sort((a, b) => (a.distToEnd || 999) - (b.distToEnd || 999))
)

const lostPigeonsDirect = computed(() =>
  props.pigeons.filter(p => p.lost)
)

function pigeonLabel(id) {
  const p = props.pigeons.find(x => x.id === id)
  if (!p) return '#' + id
  const label = p.customId || '#' + p.id
  return label + (p.name ? ' ' + p.name : '')
}

function rankMedal(rank) {
  const medals = ['', '\uD83E\uDD47', '\uD83E\uDD48', '\uD83E\uDD49']
  return rank <= 3 ? medals[rank] : ''
}

function fmtSel(s) {
  if (s === null || s === undefined) return '--'
  if (Array.isArray(s)) return s.join(',')
  if (typeof s === 'object') return JSON.stringify(s)
  return String(s)
}
</script>

<style scoped>
.flow-header { display: flex; align-items: center; gap: 8px; }
.flow-title { margin: 0; font-weight: bold; }
.fsm-buttons {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-bottom: 12px;
}
.flex-fill { flex: 1 1 0; min-width: 100px; }
.stat-row {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 8px;
  margin-bottom: 12px;
}
.stat-card {
  text-align: center;
  padding: 8px;
  border: 1px solid #dee2e6;
  border-radius: 6px;
}
.stat-num { font-size: 20px; font-weight: bold; font-family: Consolas, monospace; }
.stat-label { font-size: 10px; color: #6c757d; text-transform: uppercase; }
.bet-list-wrap {
  max-height: 200px;
  overflow-y: auto;
  margin-bottom: 12px;
}
.section { margin-bottom: 12px; }
.section-title {
  text-transform: uppercase;
  color: #6c757d;
  font-size: 12px;
  font-weight: bold;
  margin-bottom: 8px;
}
.rank-list-wrap {
  font-family: Consolas, monospace;
  font-size: 12px;
  max-height: 200px;
  overflow-y: auto;
}
.rank-mode-label {
  font-size: 10px;
  color: #6b7280;
  font-weight: bold;
  margin-bottom: 4px;
}
.rank-line {
  padding: 2px 0;
  border-bottom: 1px solid #eee;
}
.rank-line.ok { color: #198754; }
.rank-line.miss { color: #dc3545; opacity: 0.6; }
.rank-line.leading { color: #dc3545; font-weight: bold; }
.rank-detail { color: #6c757d; }
.text-success { color: #198754; }
.text-danger { color: #dc3545; }
.text-muted { color: #6c757d; }
.fw-bold { font-weight: bold; }
.empty-msg {
  text-align: center;
  color: #6c757d;
  font-size: 13px;
  padding: 12px;
}
.map-toggle-row {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 12px;
  padding: 6px 0;
}
.map-toggle-label {
  font-size: 13px;
  font-weight: 600;
  color: #495057;
}
</style>
