<template>
  <div>
    <!-- Login -->
    <LoginDialog v-if="!isLoggedIn" @login-success="onLoginSuccess" />

    <!-- Main Content -->
    <div v-if="isLoggedIn" class="control-wrap">
      <!-- Header -->
      <div class="header-bar">
        <h4 class="header-title">{{ LANG.control_panel || 'Control Panel' }}</h4>
        <div class="header-actions" :class="{ 'header-actions-mobile': isMobile }">
          <span v-if="ownerName" class="owner-name">{{ ownerName }} |</span>
          <Button label="Devices" severity="secondary" size="small" outlined @click="showDeviceDialog = true; requestDeviceList()" />
          <Button label="Pigeons" severity="secondary" size="small" outlined @click="showPigeonDialog = true; requestPigeonList()" />
          <Button label="GPS Track" severity="info" size="small" outlined @click="showGpsHistory = true; requestDeviceList()" />
          <Button :label="'+ ' + (LANG.new_race || 'New Race')" size="small" @click="openEditModal(null)" />
          <Button label="Logout" severity="danger" size="small" outlined @click="doLogout" />
        </div>
      </div>

      <!-- Connection status -->
      <div v-if="!connected" class="connecting-bar">
        <i class="pi pi-spin pi-spinner"></i> {{ LANG.connecting || 'Connecting...' }}
      </div>

      <!-- Round List -->
      <RoundList
        :rounds="rounds"
        :isMobile="isMobile"
        @edit="id => openEditModal(id)"
        @flow="id => openFlowModal(id)"
        @delete="deleteRound"
        @next-step="onNextStep"
      />

      <!-- Edit Dialog -->
      <RoundEditDialog
        v-if="showEditDialog"
        ref="editDialogRef"
        :visible="showEditDialog"
        @update:visible="v => showEditDialog = v"
        :editRound="editRound"
        :rounds="rounds"
        :pigeonInfoList="pigeonInfoList"
        :deviceList="deviceList"
        @save="saveRound"
        @pick-map="openMapPicker"
      />

      <!-- Flow Dialog -->
      <RoundFlowDialog
        v-if="showFlowDialog"
        :visible="showFlowDialog"
        @update:visible="v => showFlowDialog = v"
        :roundId="flowRoundId"
        :title="flowTitle"
        :state="flowState"
        :status="flowStatus"
        :pigeons="flowPigeons"
        :bets="flowBets"
        :enabledGames="flowEnabledGames"
        :settledRanks="flowSettledRanks"
        :settledLosts="flowSettledLosts"
        :rankOverrides="flowRankOverrides"
        :lostOverrides="flowLostOverrides"
        :startLat="flowStartLat"
        :startLng="flowStartLng"
        :endLat="flowEndLat"
        :endLng="flowEndLng"
        :mapMode="flowMapMode"
        @fsm-action="onFsmAction"
        @settle="onSettle"
        @toggle-game="onToggleGame"
        @update-ranks="onUpdateRanks"
        @toggle-map="onToggleMap"
      />

      <!-- Device Dialog -->
      <DeviceDialog
        v-if="showDeviceDialog"
        :visible="showDeviceDialog"
        @update:visible="v => showDeviceDialog = v"
        :devices="deviceList"
        @add="addDevice"
        @delete="deleteDevice"
      />

      <!-- Pigeon Dialog -->
      <PigeonDialog
        v-if="showPigeonDialog"
        :visible="showPigeonDialog"
        @update:visible="v => showPigeonDialog = v"
        :pigeons="pigeonInfoList"
        @add="addPigeon"
        @edit="editPigeon"
        @delete="deletePigeon"
      />

      <!-- GPS History -->
      <GpsHistoryDialog
        v-if="showGpsHistory"
        :visible="showGpsHistory"
        @update:visible="v => showGpsHistory = v"
        :deviceList="deviceList"
        :wsSend="send"
        :wsOn="on"
      />

      <!-- Map Picker -->
      <MapPickerDialog
        v-if="showMapPicker"
        :visible="showMapPicker"
        @update:visible="v => showMapPicker = v"
        :target="mapPickerTarget"
        :initialLat="mapPickerLat"
        :initialLng="mapPickerLng"
        @confirm="onMapConfirm"
      />
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, onUnmounted, nextTick } from 'vue'
import Button from 'primevue/button'
import { useToast } from 'primevue/usetoast'
import { LANG } from '../composables/useLang.js'
import { useWebSocket } from '../composables/useWebSocket.js'
import { useAuth } from '../composables/useAuth.js'
import { useResponsive } from '../composables/useResponsive.js'

import LoginDialog from '../components/LoginDialog.vue'
import RoundList from '../components/RoundList.vue'
import RoundEditDialog from '../components/RoundEditDialog.vue'
import RoundFlowDialog from '../components/RoundFlowDialog.vue'
import DeviceDialog from '../components/DeviceDialog.vue'
import PigeonDialog from '../components/PigeonDialog.vue'
import MapPickerDialog from '../components/MapPickerDialog.vue'
import GpsHistoryDialog from '../components/GpsHistoryDialog.vue'

const toast = useToast()
const { ownerToken, ownerName, isLoggedIn, logout } = useAuth()
const { isMobile } = useResponsive()
const { connected, on, send, connect, close } = useWebSocket()

// ---- State ----
const rounds = ref([])
const deviceList = ref([])
const pigeonInfoList = ref([])

// Dialog visibility
const showEditDialog = ref(false)
const showFlowDialog = ref(false)
const showDeviceDialog = ref(false)
const showPigeonDialog = ref(false)
const showMapPicker = ref(false)
const showGpsHistory = ref(false)

// Edit dialog
const editRound = ref(null)
const editDialogRef = ref(null)
const mapPickerTarget = ref('start')
const mapPickerLat = ref(25.033)
const mapPickerLng = ref(121.565)

// Flow dialog state
const flowRoundId = ref('')
const flowTitle = ref('')
const flowState = ref('')
const flowStatus = ref(0)
const flowPigeons = ref([])
const flowBets = ref([])
const flowEnabledGames = ref({})
const flowSettledRanks = ref([])
const flowSettledLosts = ref([])
const flowRankOverrides = ref([])
const flowLostOverrides = ref([])
const flowStartLat = ref(25.033)
const flowStartLng = ref(121.565)
const flowEndLat = ref(24.148)
const flowEndLng = ref(120.674)
const flowMapMode = ref(false)

// Pending edit action
let pendingEdit = null

// ---- WebSocket Handlers ----
function setupWsHandlers() {
  on('/round/list', (data) => {
    rounds.value = Array.isArray(data) ? data : []
    if (pendingEdit === 'edit') {
      pendingEdit = null
      toast.add({ severity: 'success', summary: LANG.saved || 'Saved!', life: 2000 })
      showEditDialog.value = false
    }
  })

  on('/round/created', (data) => {
    pendingEdit = null
    if (data && data.id) {
      toast.add({ severity: 'success', summary: (LANG.created || 'Created') + ': ' + data.id, life: 2000 })
      showEditDialog.value = false
    }
  })

  on('/round/state', (data) => {
    if (data && data.id === flowRoundId.value) {
      applyFlowState(data)
    }
  })

  on('/round/update', (data) => {
    if (data && data.id === flowRoundId.value) {
      flowPigeons.value = Array.isArray(data.pigeons) ? data.pigeons : []
    }
  })

  on('/game/enabledGames', (data) => {
    if (flowRoundId.value) {
      flowEnabledGames.value = data || {}
    }
  })

  on('/game/betConfirmed', (data) => {
    if (data && data.id === flowRoundId.value && data.bet) {
      flowBets.value.push(data.bet)
    }
  })

  on('/device/list', (data) => {
    deviceList.value = Array.isArray(data) ? data : []
  })

  on('/pigeon/list', (data) => {
    pigeonInfoList.value = Array.isArray(data) ? data : []
  })

  on('/game/error', (data) => {
    toast.add({ severity: 'error', summary: data?.errmsg || data || 'Error', life: 3000 })
  })
}

function applyFlowState(data) {
  flowState.value = data.state || ''
  flowStatus.value = data.status || 0
  flowTitle.value = data.title || data.id || flowRoundId.value
  if (data.pigeons) flowPigeons.value = data.pigeons
  if (data.bets && Array.isArray(data.bets)) flowBets.value = data.bets
  if (data.settledRanks) flowSettledRanks.value = data.settledRanks
  if (data.settledLosts) flowSettledLosts.value = data.settledLosts
  if (data.rankOverrides) flowRankOverrides.value = data.rankOverrides
  if (data.lostOverrides) flowLostOverrides.value = data.lostOverrides
  if (data.enabledGames) flowEnabledGames.value = data.enabledGames
  if (data.startLat) flowStartLat.value = data.startLat
  if (data.startLng) flowStartLng.value = data.startLng
  if (data.endLat) flowEndLat.value = data.endLat
  if (data.endLng) flowEndLng.value = data.endLng
  if (data.mapMode !== undefined) flowMapMode.value = !!data.mapMode
}

// ---- Actions ----
function onLoginSuccess({ token, ownerID, name }) {
  localStorage.setItem('ownerToken', token)
  localStorage.setItem('ownerID', ownerID)
  localStorage.setItem('ownerName', name)
  // Reload to re-init auth state
  location.reload()
}

function doLogout() {
  close()
  logout()
  location.reload()
}

function openEditModal(id) {
  if (id) {
    editRound.value = rounds.value.find(r => r.id === id) || null
  } else {
    editRound.value = null
  }
  send('/pigeon/list')
  send('/device/list')
  showEditDialog.value = true
}

function saveRound(data) {
  if (data.id) {
    pendingEdit = 'edit'
    send('/round/edit', data)
  } else {
    pendingEdit = 'create'
    send('/round/create', data)
  }
}

function deleteRound(id) {
  if (confirm('Delete ' + id + '?')) {
    send('/round/delete', { id })
  }
}

function onNextStep(id, path) {
  if (path === '/round/settle') {
    openFlowModal(id)
    return
  }
  send(path, { id })
}

function openFlowModal(id) {
  flowRoundId.value = id
  flowPigeons.value = []
  flowBets.value = []
  flowState.value = ''
  flowStatus.value = 0
  flowSettledRanks.value = []
  flowSettledLosts.value = []
  flowRankOverrides.value = []
  flowLostOverrides.value = []
  flowEnabledGames.value = {}
  send('/round/getState', { id })
  showFlowDialog.value = true
}

function onFsmAction(path) {
  if (path === '/round/settle') {
    // Collect ranks from current overrides
    const ranks = flowRankOverrides.value.length > 0
      ? flowRankOverrides.value
      : flowPigeons.value.filter(p => !p.lost && p.rank > 0).map((p, i) => ({ id: p.id, rank: p.rank || i + 1 }))
    const losts = flowLostOverrides.value.length > 0
      ? flowLostOverrides.value
      : flowPigeons.value.filter(p => p.lost).map(p => ({ id: p.id, lost: true }))
    send('/round/settle', { id: flowRoundId.value, ranks, losts })
  } else {
    send(path, { id: flowRoundId.value })
  }
}

function onSettle(ranks, losts) {
  send('/round/settle', { id: flowRoundId.value, ranks, losts })
}

function onToggleGame(gt, en) {
  send('/game/toggleGame', { gameType: gt, enabled: en })
}

function onUpdateRanks(ranks, losts) {
  flowRankOverrides.value = ranks
  flowLostOverrides.value = losts
  send('/round/updateRanks', { id: flowRoundId.value, ranks, losts })
}

function onToggleMap(enabled) {
  flowMapMode.value = enabled
  send('/round/mapMode', { id: flowRoundId.value, enabled })
}

function openMapPicker(target) {
  mapPickerTarget.value = target
  if (editDialogRef.value) {
    // Read current coords from the edit form via the exposed setCoords sibling data
    // We pass current form values from edit dialog's internal state
  }
  if (target === 'start') {
    mapPickerLat.value = 25.033
    mapPickerLng.value = 121.565
  } else {
    mapPickerLat.value = 24.148
    mapPickerLng.value = 120.674
  }
  showMapPicker.value = true
}

function onMapConfirm({ lat, lng }) {
  if (editDialogRef.value) {
    editDialogRef.value.setCoords(mapPickerTarget.value, lat, lng)
  }
  showMapPicker.value = false
}

function requestDeviceList() {
  send('/device/list')
}

function requestPigeonList() {
  send('/pigeon/list')
}

function addDevice(deviceId) {
  send('/device/add', { deviceId })
}

function deleteDevice(deviceId) {
  send('/device/delete', { deviceId })
}

function addPigeon(data) {
  send('/pigeon/add', data)
}

function editPigeon(data) {
  send('/pigeon/edit', data)
}

function deletePigeon(ringId) {
  send('/pigeon/delete', { ringId })
}

// ---- Lifecycle ----
onMounted(() => {
  if (isLoggedIn.value) {
    setupWsHandlers()
    connect()
    // Request initial data after connection
    nextTick(() => {
      send('/round/list')
    })
  }
})

onUnmounted(() => {
  close()
})
</script>

<style scoped>
.control-wrap {
  max-width: 1200px;
  margin: 0 auto;
  padding: 16px;
}
.header-bar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 16px;
  flex-wrap: wrap;
  gap: 8px;
}
.header-title {
  font-weight: bold;
  margin: 0;
}
.header-actions {
  display: flex;
  gap: 8px;
  align-items: center;
  flex-wrap: wrap;
}
.header-actions-mobile {
  flex-direction: column;
  width: 100%;
}
.header-actions-mobile > * {
  width: 100%;
}
.owner-name {
  color: #6c757d;
  font-size: 13px;
}
.connecting-bar {
  text-align: center;
  padding: 8px;
  color: #6c757d;
  font-size: 13px;
}
</style>
