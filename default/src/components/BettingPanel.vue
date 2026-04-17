<template>
  <div class="betting-panel">
    <!-- Status bar -->
    <div class="status-bar" :class="statusClass">{{ statusText }}</div>

    <!-- Arrival Ranking -->
    <ArrivalRanking
      :pigeons="pigeons"
      :gameState="gameState"
      :settledRanks="settledRanks"
      :settledLosts="settledLosts"
      :rankOverrides="rankOverrides"
      :lostOverrides="lostOverrides"
    />

    <!-- Game type tabs -->
    <div class="bet-tabs">
      <div
        v-for="gt in GAME_ORDER"
        :key="gt"
        class="bet-tab"
        :class="{
          active: currentBetType === gt,
          disabled: isTabDisabled(gt)
        }"
        @click="selectBetType(gt)"
      >
        {{ gameName(gt) }}
      </div>
    </div>

    <!-- Bet type description -->
    <div v-if="currentBetType" class="bet-type-desc">{{ gameDesc(currentBetType) }}</div>

    <!-- Selection area -->
    <div v-if="currentBetType" class="selection-area">

      <!-- champion / place5: single pigeon select -->
      <template v-if="currentBetType === 'champion' || currentBetType === 'place5'">
        <div class="sel-inline">
          <span class="sel-label">{{ LANG.sel?.pigeon || 'Pigeon' }}:</span>
          <select v-model="sel1" class="sel-dropdown" @change="onDropdownChange">
            <option value="">--</option>
            <option v-for="p in pigeons" :key="p.id" :value="String(p.id)">
              {{ p.customId || ('#' + p.id) }}{{ p.name ? ' ' + p.name : '' }}
            </option>
          </select>
        </div>
      </template>

      <!-- top2-5: multiple pigeon selects -->
      <template v-else-if="isTopN">
        <div v-for="(label, idx) in topNLabels" :key="idx" class="sel-inline">
          <span class="sel-label">{{ label }}:</span>
          <select v-model="topSelections[idx]" class="sel-dropdown" @change="onDropdownChange">
            <option value="">--</option>
            <option v-for="p in pigeons" :key="p.id" :value="String(p.id)">
              {{ p.customId || ('#' + p.id) }}{{ p.name ? ' ' + p.name : '' }}
            </option>
          </select>
        </div>
      </template>

      <!-- oddeven -->
      <template v-else-if="currentBetType === 'oddeven'">
        <div class="sel-group">
          <div
            class="sel-btn"
            :class="{ selected: radioVal === 'odd' }"
            @click="selectRadio('odd')"
          >{{ LANG.sel?.odd || 'Odd' }}</div>
          <div
            class="sel-btn"
            :class="{ selected: radioVal === 'even' }"
            @click="selectRadio('even')"
          >{{ LANG.sel?.even || 'Even' }}</div>
        </div>
      </template>

      <!-- bigsmall -->
      <template v-else-if="currentBetType === 'bigsmall'">
        <div class="sel-group">
          <div
            class="sel-btn"
            :class="{ selected: radioVal === 'big' }"
            @click="selectRadio('big')"
          >{{ LANG.sel?.big || 'Big' }}</div>
          <div
            class="sel-btn"
            :class="{ selected: radioVal === 'small' }"
            @click="selectRadio('small')"
          >{{ LANG.sel?.small || 'Small' }}</div>
        </div>
      </template>

      <!-- dragontiger -->
      <template v-else-if="currentBetType === 'dragontiger'">
        <div class="sel-group">
          <div
            class="sel-btn"
            :class="{ selected: radioVal === 'dragon' }"
            @click="selectRadio('dragon')"
          >{{ LANG.sel?.dragon || 'Dragon' }}</div>
          <div
            class="sel-btn"
            :class="{ selected: radioVal === 'tiger' }"
            @click="selectRadio('tiger')"
          >{{ LANG.sel?.tiger || 'Tiger' }}</div>
          <div
            class="sel-btn"
            :class="{ selected: radioVal === 'tie' }"
            @click="selectRadio('tie')"
          >{{ LANG.sel?.tie || 'Tie' }}</div>
        </div>
      </template>

      <!-- elimcount / returnrate / elimrate: button groups from odds keys -->
      <template v-else-if="isBracketType">
        <div class="sel-group">
          <div
            v-for="k in bracketKeys"
            :key="k"
            class="sel-btn"
            :class="{ selected: radioVal === k }"
            @click="selectRadio(k)"
          >{{ bracketLabel(k) }}</div>
        </div>
      </template>

      <!-- combo2-4: checkbox grid -->
      <template v-else-if="isCombo">
        <div class="sel-group">
          <div
            v-for="p in pigeons"
            :key="p.id"
            class="sel-btn"
            :class="{ selected: comboSelected.includes(String(p.id)) }"
            @click="toggleCombo(String(p.id))"
          >{{ p.customId || ('#' + p.id) }}</div>
        </div>
      </template>

      <!-- banker2-4: banker + leg selects -->
      <template v-else-if="isBanker">
        <div class="sel-inline">
          <span class="sel-label">Banker:</span>
          <select v-model="bankerVal" class="sel-dropdown" @change="onDropdownChange">
            <option value="">--</option>
            <option v-for="p in pigeons" :key="p.id" :value="String(p.id)">
              {{ p.customId || ('#' + p.id) }}{{ p.name ? ' ' + p.name : '' }}
            </option>
          </select>
        </div>
        <div v-for="(_, idx) in bankerLegCount" :key="idx" class="sel-inline">
          <span class="sel-label">Leg{{ idx + 1 }}:</span>
          <select v-model="bankerLegs[idx]" class="sel-dropdown" @change="onDropdownChange">
            <option value="">--</option>
            <option v-for="p in pigeons" :key="p.id" :value="String(p.id)">
              {{ p.customId || ('#' + p.id) }}{{ p.name ? ' ' + p.name : '' }}
            </option>
          </select>
        </div>
      </template>
    </div>

    <!-- Bet form -->
    <div v-if="currentBetType" class="bet-form">
      <span class="form-label">{{ LANG.amount || 'Amount' }}:</span>
      <input v-model.number="betAmount" type="number" min="1" step="10" class="bet-input" />
      <span class="form-label">{{ LANG.odds || 'Odds' }}:</span>
      <span class="odds-display">{{ oddsText }}</span>
      <button
        class="place-bet-btn"
        :disabled="!canPlaceBet"
        @click="placeBet"
      >{{ LANG.place_bet || 'Place Bet' }}</button>
    </div>

    <!-- Bet slips -->
    <div v-if="bets.length > 0" class="bet-slips">
      <div v-for="b in bets" :key="b.id" class="bet-slip">
        <span class="slip-type">{{ gameName(b.gameType) }}</span>
        <span class="slip-sel">{{ formatSelection(b.gameType, b.selection) }}</span>
        <span class="slip-amt">${{ b.amount }}</span>
        <span class="slip-odds">{{ b.odds.toFixed(2) }}x</span>
        <span v-if="b.won === true" class="slip-win">{{ LANG.result?.win || 'Win' }} +{{ b.payout.toFixed(0) }}</span>
        <span v-else-if="b.won === false" class="slip-lose">{{ LANG.result?.lose || 'Lose' }}</span>
      </div>
    </div>

    <!-- Settlement section -->
    <div v-if="isSettled" class="settlement-section">
      <div class="settle-title">{{ LANG.settlement || 'Settlement' }}</div>
      <!-- Final ranking -->
      <div v-if="settledRanks.length > 0">
        <div class="settle-subtitle">{{ LANG.ranking?.final || 'FINAL (Settled)' }}</div>
        <div v-for="r in sortedSettledRanks" :key="r.id" class="settle-rank-row">
          <b>{{ medal(r.rank) }}#{{ r.rank }}</b> {{ rankLabel(r) }}{{ rankName(r) }} &#10003;
        </div>
      </div>
      <div v-for="l in settledLosts" :key="l.id" class="settle-lost-row">
        &#10007; {{ lostLabel(l) }}{{ lostName(l) }} {{ LANG.result?.miss || 'MISS' }}
      </div>
      <!-- Bet summary -->
      <div v-if="bets.length > 0" class="settle-summary">
        {{ LANG.bets || 'Bets' }}: {{ bets.length }} |
        {{ LANG.total_bet || 'Total' }}: ${{ totalBet.toFixed(0) }} |
        {{ LANG.result?.win || 'Win' }}: {{ winCount }} |
        {{ LANG.result?.lose || 'Lose' }}: {{ loseCount }} |
        <span :style="{ color: profit >= 0 ? '#22c55e' : '#ef4444' }">
          {{ LANG.profit || 'Profit' }}: ${{ profit.toFixed(0) }}
        </span>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, watch } from 'vue'
import { LANG } from '../composables/useLang.js'
import ArrivalRanking from './ArrivalRanking.vue'

const props = defineProps({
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

const emit = defineEmits(['place-bet'])

const GAME_ORDER = [
  'champion','top2','top3','top4','top5',
  'oddeven','bigsmall','elimcount','returnrate','elimrate',
  'place5','combo2','combo3','combo4',
  'banker2','banker3','banker4','dragontiger'
]

const MEDALS_ARR = ['', '\u{1F947}', '\u{1F948}', '\u{1F949}']
function medal(rank) { return rank <= 3 ? MEDALS_ARR[rank] : '' }

function gameName(gt) {
  return LANG.game?.[gt] || gt
}
function gameDesc(gt) {
  return LANG.gameDesc?.[gt] || ''
}

// --- Tab state ---
const currentBetType = ref('')
const sel1 = ref('')
const topSelections = ref(['', '', '', '', ''])
const radioVal = ref('')
const comboSelected = ref([])
const bankerVal = ref('')
const bankerLegs = ref(['', '', ''])
const betAmount = ref(100)

// --- Status bar ---
const statusText = computed(() => {
  const s = LANG.status || ['Waiting','Betting Open','Betting Closed','Race In Progress','Race Ended','Settled']
  if (props.gameState === '/state/settle') return s[5]
  if (props.gameState === '/state/verify') return s[4]
  if (props.gameState === '/state/draw') return s[3]
  if (props.gameState === '/state/wait') return s[2]
  if (props.gameState === '/state/bet') return s[1]
  return s[0]
})

const statusClass = computed(() => {
  if (props.gameState === '/state/settle') return 'st-settled'
  if (props.gameState === '/state/verify') return 'st-verify'
  if (props.gameState === '/state/draw') return 'st-racing'
  if (props.gameState === '/state/wait') return 'st-waiting'
  if (props.gameState === '/state/bet') return 'st-betting'
  return 'st-waiting'
})

const isSettled = computed(() => props.gameState === '/state/settle')

// --- Tab helpers ---
function isTabDisabled(gt) {
  if (props.enabledGames[gt] === false) return true
  const oddsInfo = props.allOdds.find(o => o.gameType === gt)
  return !oddsInfo || !oddsInfo.odds || Object.keys(oddsInfo.odds).length === 0
}

function selectBetType(gt) {
  if (isTabDisabled(gt)) return
  currentBetType.value = gt
  resetSelection()
}

function resetSelection() {
  sel1.value = ''
  topSelections.value = ['', '', '', '', '']
  radioVal.value = ''
  comboSelected.value = []
  bankerVal.value = ''
  bankerLegs.value = ['', '', '']
}

// --- Type helpers ---
const isTopN = computed(() => ['top2','top3','top4','top5'].includes(currentBetType.value))
const topNCount = computed(() => {
  const m = { top2: 2, top3: 3, top4: 4, top5: 5 }
  return m[currentBetType.value] || 0
})
const topNLabels = computed(() => {
  const labels = ['1st','2nd','3rd','4th','5th']
  return labels.slice(0, topNCount.value)
})

const isBracketType = computed(() => ['elimcount','returnrate','elimrate'].includes(currentBetType.value))
const bracketKeys = computed(() => {
  const oddsInfo = props.allOdds.find(o => o.gameType === currentBetType.value)
  if (!oddsInfo || !oddsInfo.odds) return []
  return Object.keys(oddsInfo.odds).sort((a, b) => parseInt(a) - parseInt(b))
})
function bracketLabel(k) {
  if (currentBetType.value === 'elimcount') return k + ' lost'
  return k + '%~' + (parseInt(k) + props.bracketSize) + '%'
}

const isCombo = computed(() => ['combo2','combo3','combo4'].includes(currentBetType.value))
const comboMax = computed(() => {
  const m = { combo2: 2, combo3: 3, combo4: 4 }
  return m[currentBetType.value] || 0
})

const isBanker = computed(() => ['banker2','banker3','banker4'].includes(currentBetType.value))
const bankerLegCount = computed(() => {
  const m = { banker2: 1, banker3: 2, banker4: 3 }
  return m[currentBetType.value] || 0
})

// --- Selection actions ---
function selectRadio(val) {
  radioVal.value = val
}

function toggleCombo(val) {
  const idx = comboSelected.value.indexOf(val)
  if (idx >= 0) {
    comboSelected.value.splice(idx, 1)
  } else {
    if (comboSelected.value.length >= comboMax.value) return
    comboSelected.value.push(val)
  }
}

function onDropdownChange() {
  // no-op, reactivity handles it
}

// --- Current selection ---
const currentSelection = computed(() => {
  const gt = currentBetType.value
  if (!gt) return null

  switch (gt) {
    case 'champion':
    case 'place5':
      return sel1.value || null

    case 'top2':
    case 'top3':
    case 'top4':
    case 'top5': {
      const vals = topSelections.value.slice(0, topNCount.value)
      if (vals.every(v => v)) return vals.map(v => parseInt(v))
      return null
    }

    case 'oddeven':
    case 'bigsmall':
    case 'dragontiger':
    case 'elimcount':
    case 'returnrate':
    case 'elimrate':
      return radioVal.value || null

    case 'combo2':
    case 'combo3':
    case 'combo4':
      return comboSelected.value.length === comboMax.value
        ? comboSelected.value.map(v => parseInt(v))
        : null

    case 'banker2':
    case 'banker3':
    case 'banker4': {
      const legs = bankerLegs.value.slice(0, bankerLegCount.value)
      if (bankerVal.value && legs.every(v => v)) {
        return { banker: parseInt(bankerVal.value), legs: legs.map(v => parseInt(v)) }
      }
      return null
    }
  }
  return null
})

// --- Odds ---
const oddsText = computed(() => {
  const gt = currentBetType.value
  const sel = currentSelection.value
  if (!gt || sel === null) return '--'

  const oddsInfo = props.allOdds.find(o => o.gameType === gt)
  if (!oddsInfo) return '--'

  // Types with single "value" key
  if (['top2','top3','top4','top5','combo2','combo3','combo4','banker2','banker3','banker4'].includes(gt)) {
    const val = oddsInfo.odds['value']
    return val ? val.toFixed(2) + 'x' : '--'
  }

  // champion/place5: keyed by pigeon id
  if (gt === 'champion' || gt === 'place5') {
    const val = oddsInfo.odds[String(sel)]
    return val ? val.toFixed(2) + 'x' : '--'
  }

  // Radio types
  const val = oddsInfo.odds[String(sel)]
  return val ? val.toFixed(2) + 'x' : '--'
})

// --- Can place bet ---
const canPlaceBet = computed(() => {
  return props.allowBet && currentBetType.value && currentSelection.value !== null && betAmount.value > 0
})

function placeBet() {
  if (!canPlaceBet.value) return
  emit('place-bet', {
    gameType: currentBetType.value,
    selection: currentSelection.value,
    amount: betAmount.value
  })
}

// --- Format selection for bet slips ---
function formatSelection(gameType, sel) {
  if (sel === null || sel === undefined) return '--'

  switch (gameType) {
    case 'champion':
    case 'place5': {
      const p = props.pigeons.find(x => x.id === parseInt(sel))
      return p ? (p.customId || '#' + p.id) : sel
    }
    case 'top2': case 'top3': case 'top4': case 'top5': {
      if (Array.isArray(sel)) {
        return sel.map(id => {
          const p = props.pigeons.find(x => x.id === id)
          return p ? (p.customId || '#' + p.id) : id
        }).join(' > ')
      }
      return String(sel)
    }
    case 'oddeven':
      return sel === 'odd' ? (LANG.sel?.odd || 'Odd') : (LANG.sel?.even || 'Even')
    case 'bigsmall':
      return sel === 'big' ? (LANG.sel?.big || 'Big') : (LANG.sel?.small || 'Small')
    case 'elimcount':
      return sel + ' lost'
    case 'returnrate':
      return sel + '%~' + (parseInt(sel) + props.bracketSize) + '%'
    case 'elimrate':
      return sel + '%~' + (parseInt(sel) + props.bracketSize) + '%'
    case 'combo2': case 'combo3': case 'combo4': {
      if (Array.isArray(sel)) {
        return sel.map(id => {
          const p = props.pigeons.find(x => x.id === id)
          return p ? (p.customId || '#' + p.id) : id
        }).join(', ')
      }
      return String(sel)
    }
    case 'banker2': case 'banker3': case 'banker4': {
      if (sel && typeof sel === 'object') {
        const bankerP = props.pigeons.find(x => x.id === sel.banker)
        const bankerStr = bankerP ? (bankerP.customId || '#' + bankerP.id) : sel.banker
        const legsStr = (sel.legs || []).map(id => {
          const p = props.pigeons.find(x => x.id === id)
          return p ? (p.customId || '#' + p.id) : id
        }).join(', ')
        return `Banker:${bankerStr} Legs:${legsStr}`
      }
      return String(sel)
    }
    case 'dragontiger':
      if (sel === 'dragon') return LANG.sel?.dragon || 'Dragon'
      if (sel === 'tiger') return LANG.sel?.tiger || 'Tiger'
      if (sel === 'tie') return LANG.sel?.tie || 'Tie'
      return sel
    default:
      return String(sel)
  }
}

// --- Settlement helpers ---
const sortedSettledRanks = computed(() => {
  return [...props.settledRanks].sort((a, b) => a.rank - b.rank)
})

function rankLabel(r) {
  const p = props.pigeons.find(x => x.id === r.id)
  return p ? (p.customId || '#' + p.id) : '#' + r.id
}
function rankName(r) {
  const p = props.pigeons.find(x => x.id === r.id)
  return p && p.name ? ' ' + p.name : ''
}
function lostLabel(l) {
  const p = props.pigeons.find(x => x.id === l.id)
  return p ? (p.customId || '#' + p.id) : '#' + l.id
}
function lostName(l) {
  const p = props.pigeons.find(x => x.id === l.id)
  return p && p.name ? ' ' + p.name : ''
}

const totalBet = computed(() => props.bets.reduce((s, b) => s + b.amount, 0))
const winCount = computed(() => props.bets.filter(b => b.won === true).length)
const loseCount = computed(() => props.bets.filter(b => b.won === false).length)
const totalPayout = computed(() => props.bets.filter(b => b.won === true).reduce((s, b) => s + b.payout, 0))
const profit = computed(() => totalPayout.value - totalBet.value)
</script>

<style scoped>
.betting-panel {
  padding: 10px 16px;
}

/* Status bar */
.status-bar {
  text-align: center;
  font-size: 13px;
  font-weight: bold;
  padding: 4px;
  background: #e9ecef;
  border-radius: 4px;
  margin-bottom: 8px;
}
.st-waiting { color: #6c757d; }
.st-betting { color: #0d6efd; }
.st-racing { color: #dc3545; }
.st-verify { color: #6f42c1; }
.st-settled { color: #198754; }

/* Bet type tabs */
.bet-tabs {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
  margin-bottom: 8px;
}
.bet-tab {
  padding: 3px 8px;
  font-size: 11px;
  border-radius: 4px;
  cursor: pointer;
  background: #fff;
  color: #6c757d;
  border: 1px solid #dee2e6;
  user-select: none;
  transition: all 0.15s;
}
.bet-tab:hover { border-color: #0d6efd; color: #333; }
.bet-tab.active { background: #0d6efd; color: #fff; border-color: #0d6efd; }
.bet-tab.disabled { opacity: 0.3; pointer-events: none; }

/* Bet type description */
.bet-type-desc {
  font-size: 11px;
  color: #6b7280;
  margin-bottom: 6px;
}

/* Selection area */
.selection-area {
  margin-bottom: 8px;
}
.sel-group {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
}
.sel-btn {
  padding: 4px 10px;
  font-size: 12px;
  border-radius: 4px;
  cursor: pointer;
  background: #fff;
  color: #495057;
  border: 1px solid #dee2e6;
  user-select: none;
  transition: all 0.15s;
}
.sel-btn:hover { border-color: #d97706; color: #d97706; }
.sel-btn.selected { background: #d97706; color: #fff; border-color: #d97706; font-weight: bold; }

.sel-inline {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  margin: 2px 4px;
}
.sel-label {
  font-size: 11px;
  color: #6b7280;
}
.sel-dropdown {
  width: auto;
  padding: 2px 6px;
  font-size: 12px;
  border-radius: 4px;
  border: 1px solid #dee2e6;
  background: #fff;
  color: #333;
}

/* Bet form */
.bet-form {
  display: flex;
  gap: 8px;
  align-items: center;
  flex-wrap: wrap;
  margin-bottom: 8px;
}
.form-label {
  font-size: 12px;
  color: #6b7280;
}
.bet-input {
  width: 100px;
  padding: 4px 8px;
  font-size: 13px;
  border-radius: 4px;
  background: #fff;
  border: 1px solid #dee2e6;
  color: #333;
  font-family: Consolas, monospace;
}
.odds-display {
  font-size: 13px;
  color: #d97706;
  font-family: Consolas, monospace;
  font-weight: bold;
}
.place-bet-btn {
  padding: 4px 16px;
  font-size: 13px;
  border-radius: 4px;
  background: #198754;
  color: #fff;
  border: none;
  font-weight: bold;
  cursor: pointer;
}
.place-bet-btn:hover { background: #157347; }
.place-bet-btn:disabled { opacity: 0.4; cursor: not-allowed; }

/* Bet slips */
.bet-slips {
  max-height: 150px;
  overflow-y: auto;
}
.bet-slip {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 4px 8px;
  font-size: 11px;
  border-bottom: 1px solid #eee;
  font-family: Consolas, monospace;
}
.slip-type { color: #0d6efd; font-weight: bold; }
.slip-sel { color: #495057; }
.slip-amt { color: #d97706; }
.slip-odds { color: #6c757d; }
.slip-win { color: #198754; font-weight: bold; }
.slip-lose { color: #dc3545; }

/* Settlement */
.settlement-section {
  margin-top: 8px;
  padding: 8px;
  background: #f0fdf4;
  border: 1px solid #bbf7d0;
  border-radius: 6px;
}
.settle-title {
  font-size: 13px;
  font-weight: bold;
  color: #198754;
  margin-bottom: 4px;
}
.settle-subtitle {
  font-size: 11px;
  color: #6b7280;
  font-weight: bold;
  margin-bottom: 4px;
}
.settle-rank-row {
  font-size: 12px;
  font-family: Consolas, monospace;
  padding: 2px 0;
  color: #198754;
}
.settle-lost-row {
  font-size: 12px;
  font-family: Consolas, monospace;
  padding: 2px 0;
  color: #dc3545;
  opacity: 0.7;
}
.settle-summary {
  font-size: 12px;
  color: #6b7280;
  margin-top: 6px;
  padding-top: 6px;
  border-top: 1px solid #e5e7eb;
}

@media (max-width: 600px) {
  .betting-panel { padding: 8px 10px; }
  .bet-tabs { gap: 2px; }
  .bet-tab { font-size: 10px; padding: 2px 6px; }
  .bet-form { gap: 4px; }
  .bet-input { width: 70px; font-size: 12px; }
  .sel-btn { padding: 3px 6px; font-size: 11px; }
  .bet-slip { font-size: 10px; }
}
</style>
