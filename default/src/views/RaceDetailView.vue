<template>
  <div class="race-detail-root">
    <!-- Back link -->
    <router-link to="/" class="back-link">&larr; {{ LANG.back_to_list || 'Back' }}</router-link>

    <!-- Leaflet map background (when mapMode) -->
    <div v-if="mapMode" class="race-map-bg">
      <LMap
        ref="leafletMapRef"
        :zoom="mapZoom"
        :center="mapCenter"
        :use-global-leaflet="false"
        :zoomControl="false"
        style="height:100%;width:100%;"
        @ready="onMapReady"
      >
        <LTileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" attribution="&copy; OSM" />
      </LMap>
    </div>

    <!-- Full-screen Canvas (always rendered, transparent in map mode) -->
    <RaceCanvas
      :pigeons="pigeons"
      :startLat="startLat"
      :startLng="startLng"
      :endLat="endLat"
      :endLng="endLng"
      :footerOpen="footerOpen"
      :mapMode="mapMode"
      :leafletMap="leafletMapInstance"
    />

    <!-- Canvas overlay text -->
    <div v-if="overlayText" class="canvas-overlay">{{ overlayText }}</div>

    <!-- GPS Panel -->
    <GpsPanel :pigeons="pigeons" />

    <!-- PC: fixed footer betting panel -->
    <div v-if="!isMobile" class="betting-footer" :style="footerTransform">
      <div class="footer-toggle" @click="toggleFooter">
        {{ footerOpen ? '\u25BC ' + (LANG.collapse_betting || 'Collapse') : '\u25B2 ' + (LANG.betting || 'Betting') }}
      </div>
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
        @place-bet="onPlaceBet"
      />
    </div>

    <!-- Mobile: floating action button -->
    <BettingFab
      v-if="isMobile"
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
      @place-bet="onPlaceBet"
    />
  </div>
</template>

<script setup>
import { ref, computed, onMounted, onUnmounted, nextTick, watch } from 'vue'
import { useRoute } from 'vue-router'
import { LMap, LTileLayer } from '@vue-leaflet/vue-leaflet'
import 'leaflet/dist/leaflet.css'
import { LANG } from '../composables/useLang.js'
import { useWebSocket } from '../composables/useWebSocket.js'
import { useResponsive } from '../composables/useResponsive.js'
import RaceCanvas from '../components/RaceCanvas.vue'
import GpsPanel from '../components/GpsPanel.vue'
import BettingPanel from '../components/BettingPanel.vue'
import BettingFab from '../components/BettingFab.vue'

const route = useRoute()
const roundId = computed(() => route.params.id)
const { isMobile } = useResponsive()
const { connected, on, send, connect, close } = useWebSocket()

// --- State ---
const pigeons = ref([])
const gameState = ref('')
const gameStopped = ref(false)
const allowBet = ref(false)
const enabledGames = ref({})
const allOdds = ref([])
const bracketSize = ref(10)
const bets = ref([])
const settledRanks = ref([])
const settledLosts = ref([])
const rankOverrides = ref([])
const lostOverrides = ref([])
const startLat = ref(25.033)
const startLng = ref(121.565)
const endLat = ref(24.148)
const endLng = ref(120.674)
const roundTitle = ref('')
const mapMode = ref(false)

// Leaflet map
const leafletMapRef = ref(null)
const leafletMapInstance = ref(null)

const mapCenter = computed(() => [
  (startLat.value + endLat.value) / 2,
  (startLng.value + endLng.value) / 2
])

const mapZoom = computed(() => {
  // Estimate zoom from coordinate range
  const dLat = Math.abs(startLat.value - endLat.value)
  const dLng = Math.abs(startLng.value - endLng.value)
  const maxRange = Math.max(dLat, dLng)
  if (maxRange > 5) return 6
  if (maxRange > 2) return 7
  if (maxRange > 1) return 8
  if (maxRange > 0.5) return 9
  if (maxRange > 0.2) return 10
  return 11
})

function onMapReady() {
  nextTick(() => {
    if (leafletMapRef.value && leafletMapRef.value.leafletObject) {
      leafletMapInstance.value = leafletMapRef.value.leafletObject
      // Add zoom control at bottom-right (avoid overlapping back link)
      import('leaflet').then(L => {
        L.default.control.zoom({ position: 'bottomright' }).addTo(leafletMapInstance.value)
      })
      // Fit bounds to show start + end
      const bounds = [
        [startLat.value, startLng.value],
        [endLat.value, endLng.value]
      ]
      leafletMapInstance.value.fitBounds(bounds, { padding: [60, 60] })
    }
  })
}

// When mapMode turns on, wait for map to mount then grab instance
watch(mapMode, (val) => {
  if (!val) {
    leafletMapInstance.value = null
  }
})

// Footer state (PC)
const footerOpen = ref(true)
const footerInnerHeight = ref(0)

const footerTransform = computed(() => {
  if (footerOpen.value) return { transform: 'translateY(0)' }
  return { transform: `translateY(calc(100% - 0px))` }
})

function toggleFooter() {
  footerOpen.value = !footerOpen.value
}

// --- Overlay text ---
const overlayText = computed(() => {
  const s = LANG.status || ['Waiting','Betting Open','Betting Closed','Race In Progress','Race Ended','Settled']
  if (!gameState.value) return s[0]
  if (gameState.value === '/state/bet') return s[1]
  if (gameState.value === '/state/wait') return s[2]
  if (gameState.value === '/state/draw') return null // hide during race
  if (gameState.value === '/state/verify') return s[4]
  if (gameState.value === '/state/settle') return s[5]
  return s[0]
})

// --- WebSocket handlers ---
function applyState(data) {
  gameState.value = data.state || ''
  gameStopped.value = data.stopped || false
  allowBet.value = data.allowBet || false
  roundTitle.value = data.title || data.id || roundId.value
  document.title = (LANG.race_list || 'Race') + ' - ' + roundTitle.value

  if (data.mapMode !== undefined) mapMode.value = !!data.mapMode

  if (data.rankOverrides) rankOverrides.value = data.rankOverrides
  if (data.lostOverrides) lostOverrides.value = data.lostOverrides
  if (data.pigeons && data.pigeons.length > 0) {
    pigeons.value = data.pigeons
  } else if (data.pigeonCfg && data.pigeonCfg.length > 0) {
    // Bet state: pigeons not initialized yet, generate from config
    pigeons.value = data.pigeonCfg.map((cfg, i) => ({
      id: i + 1,
      customId: cfg.customId || cfg.ringId || '',
      name: cfg.name || '',
      deviceId: cfg.deviceId || '',
      lat: 0, lng: 0, progress: 0, finished: false, lost: false, rank: 0
    }))
  }
  if (data.startLat) startLat.value = data.startLat
  if (data.startLng) startLng.value = data.startLng
  if (data.endLat) endLat.value = data.endLat
  if (data.endLng) endLng.value = data.endLng
  if (data.enabledGames) enabledGames.value = data.enabledGames
  if (data.bets && Array.isArray(data.bets)) bets.value = data.bets
  if (data.settledRanks) settledRanks.value = data.settledRanks
  if (data.settledLosts) settledLosts.value = data.settledLosts
}

on('/round/state', (data) => {
  if (data.id === roundId.value) applyState(data)
})

on('/round/update', (data) => {
  if (data.id === roundId.value) {
    pigeons.value = Array.isArray(data.pigeons) ? data.pigeons : []
  }
})

on('/game/odds', (data) => {
  allOdds.value = Array.isArray(data.odds) ? data.odds : []
  bracketSize.value = data.bracketSize || 10
})

on('/game/enabledGames', (data) => {
  enabledGames.value = data || {}
})

on('/member/bet/response', (data) => {
  if (data.id === roundId.value && data.bet) {
    // Avoid duplicates
    if (!bets.value.find(b => b.id === data.bet.id)) {
      bets.value.push(data.bet)
    }
  }
})

on('/game/error', (data) => {
  alert(data.errmsg || data.message || 'Error')
})

// --- Place bet ---
function onPlaceBet({ gameType, selection, amount }) {
  send('/member/bet', {
    id: roundId.value,
    gameType,
    selection,
    amount
  })
}

// --- Lifecycle ---
onMounted(() => {
  connect()
  // Wait for connection, then request state
  const checkConn = setInterval(() => {
    if (connected.value) {
      clearInterval(checkConn)
      send('/round/getState', { id: roundId.value })
      send('/game/getOdds', { id: roundId.value })
    }
  }, 100)
})

onUnmounted(() => {
  close()
})
</script>

<style scoped>
.race-detail-root {
  width: 100%;
  height: 100vh;
  overflow: hidden;
  position: relative;
}

/* Leaflet map background */
.race-map-bg {
  position: fixed;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  z-index: 0;
}

/* Back link */
.back-link {
  position: fixed;
  top: 8px;
  left: 12px;
  z-index: 200;
  color: #0d6efd;
  text-decoration: none;
  font-size: 13px;
  background: rgba(255,255,255,0.9);
  padding: 4px 10px;
  border-radius: 6px;
  border: 1px solid #dee2e6;
}
.back-link:hover { color: #0a58ca; }

/* Canvas overlay */
.canvas-overlay {
  position: fixed;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  font-size: 28px;
  font-weight: bold;
  color: rgba(0,0,0,0.3);
  text-shadow: none;
  pointer-events: none;
  z-index: 50;
}

/* Betting footer (PC) */
.betting-footer {
  position: fixed;
  bottom: 0;
  left: 0;
  right: 0;
  z-index: 150;
  background: #f8f9fa;
  border-top: 2px solid #dee2e6;
  max-height: 50vh;
  overflow-y: auto;
  transition: transform 0.3s;
}
.footer-toggle {
  position: absolute;
  top: -28px;
  left: 50%;
  transform: translateX(-50%);
  background: #f8f9fa;
  border: 1px solid #dee2e6;
  border-bottom: none;
  border-radius: 8px 8px 0 0;
  padding: 2px 16px;
  cursor: pointer;
  color: #0d6efd;
  font-size: 12px;
  z-index: 151;
  white-space: nowrap;
}

@media (max-width: 600px) {
  .back-link { font-size: 11px; padding: 3px 8px; }
  .canvas-overlay { font-size: 20px; }
}
</style>
