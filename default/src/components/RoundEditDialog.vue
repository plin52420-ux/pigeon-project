<template>
  <Dialog
    :visible="visible"
    @update:visible="v => emit('update:visible', v)"
    :modal="true"
    :draggable="false"
    :style="dialogStyle"
    :header="editRound ? (LANG.edit_race || 'Edit Race') + ' - ' + editRound.id : (LANG.new_race || 'New Race')"
    :maximizable="isMobile"
    :position="isMobile ? 'top' : 'center'"
  >
    <div class="edit-form">
      <!-- Title + Mode -->
      <div class="field-group">
        <div class="field">
          <label class="form-label">{{ LANG.title || 'Title' }}</label>
          <InputText v-model="form.title" :placeholder="LANG.title || 'Title'" class="w-full" size="small" />
        </div>
        <div class="field" style="max-width:160px;">
          <label class="form-label">{{ LANG.mode || 'Mode' }}</label>
          <Select v-model="form.mode" :options="modeOptions" optionLabel="label" optionValue="value" class="w-full" size="small" />
        </div>
      </div>

      <!-- Start Coords -->
      <div class="field-group">
        <div class="field">
          <label class="form-label">{{ LANG.start_lat || 'Start Lat' }}</label>
          <InputNumber v-model="form.startLat" :minFractionDigits="4" :maxFractionDigits="6" :step="0.0001" class="w-full" inputClass="w-full" size="small" />
        </div>
        <div class="field">
          <label class="form-label">{{ LANG.start_lng || 'Start Lng' }}</label>
          <InputNumber v-model="form.startLng" :minFractionDigits="4" :maxFractionDigits="6" :step="0.0001" class="w-full" inputClass="w-full" size="small" />
        </div>
        <div class="field-btn">
          <Button label="Map" size="small" @click="emit('pick-map', 'start')" />
        </div>
      </div>

      <!-- End Coords -->
      <div class="field-group">
        <div class="field">
          <label class="form-label">{{ LANG.end_lat || 'End Lat' }}</label>
          <InputNumber v-model="form.endLat" :minFractionDigits="4" :maxFractionDigits="6" :step="0.0001" class="w-full" inputClass="w-full" size="small" />
        </div>
        <div class="field">
          <label class="form-label">{{ LANG.end_lng || 'End Lng' }}</label>
          <InputNumber v-model="form.endLng" :minFractionDigits="4" :maxFractionDigits="6" :step="0.0001" class="w-full" inputClass="w-full" size="small" />
        </div>
        <div class="field-btn">
          <Button label="Map" size="small" @click="emit('pick-map', 'end')" />
        </div>
      </div>

      <!-- Distance -->
      <div class="distance-display">{{ distanceKm }} <small>km</small></div>

      <!-- Count + Speed + Arrival Radius -->
      <div class="field-group">
        <div class="field">
          <label class="form-label">{{ LANG.pigeon_count || 'Pigeon Count' }}</label>
          <InputNumber v-model="form.count" :min="1" :max="50" class="w-full" inputClass="w-full" size="small" @input="buildRows(form.count || 5)" />
        </div>
        <div class="field">
          <label class="form-label">{{ LANG.speed || 'Speed' }}: {{ form.speedMul.toFixed(1) }}x</label>
          <input type="range" class="speed-slider" v-model.number="form.speedMul" min="0.1" max="5" step="0.1" />
        </div>
        <div class="field" style="max-width:140px;">
          <label class="form-label">Arrival Radius (m)</label>
          <InputNumber v-model="form.arrivalRadius" :min="50" :max="2000" :step="50" class="w-full" inputClass="w-full" size="small" />
        </div>
      </div>

      <!-- Pigeon Config -->
      <div class="config-section">
        <div class="config-header">
          <label class="form-label" style="margin:0;">{{ LANG.pigeon_config || 'Pigeon Config' }}</label>
          <div class="load-row">
            <Select v-model="loadFromRoundId" :options="loadFromOptions" optionLabel="label" optionValue="value"
              :placeholder="'-- ' + (LANG.load_from || 'Load') + ' --'" size="small" style="font-size:11px;min-width:140px;" />
            <Button label="Load" severity="info" size="small" outlined style="font-size:11px;" @click="doLoadFrom" />
          </div>
        </div>
        <div v-for="(row, idx) in pigeonRows" :key="idx" class="cfg-row">
          <span class="cfg-num">#{{ idx + 1 }}</span>
          <Select v-model="row.ringId" :options="pigeonOptions(idx)" optionLabel="label" optionValue="value" optionDisabled="disabled"
            placeholder="--" size="small" class="field" />
          <Select v-model="row.deviceId" :options="deviceOptions(idx)" optionLabel="label" optionValue="value" optionDisabled="disabled"
            placeholder="--" size="small" class="field" />
          <Button icon="pi pi-times" severity="secondary" size="small" outlined style="padding:2px 7px;width:30px;" @click="clearRow(idx)" />
        </div>
      </div>

      <hr style="margin:12px 0;" />

      <!-- Schedule -->
      <div class="field-group">
        <div class="field">
          <label class="form-label">{{ LANG.bet_open_time || 'Bet Open' }}</label>
          <input type="datetime-local" class="dt-input" v-model="form.betOpenAt" />
        </div>
        <div class="field">
          <label class="form-label">{{ LANG.bet_close_time || 'Bet Close' }}</label>
          <input type="datetime-local" class="dt-input" v-model="form.betCloseAt" />
        </div>
      </div>
      <div class="field-group">
        <div class="field">
          <label class="form-label">{{ LANG.race_start_time || 'Race Start' }}</label>
          <input type="datetime-local" class="dt-input" v-model="form.drawAt" />
        </div>
        <div class="field">
          <label class="form-label">{{ LANG.race_end_time || 'Race End' }}</label>
          <input type="datetime-local" class="dt-input" v-model="form.endAt" />
        </div>
      </div>
    </div>

    <template #footer>
      <Button label="Cancel" severity="secondary" size="small" @click="emit('update:visible', false)" />
      <Button :label="editRound ? 'Save' : 'Create'" size="small" @click="doSave" />
    </template>
  </Dialog>
</template>

<script setup>
import { ref, computed, watch } from 'vue'
import Dialog from 'primevue/dialog'
import InputText from 'primevue/inputtext'
import InputNumber from 'primevue/inputnumber'
import Select from 'primevue/select'
import Button from 'primevue/button'
import { LANG } from '../composables/useLang.js'
import { useResponsive } from '../composables/useResponsive.js'

const { isMobile } = useResponsive()

const props = defineProps({
  visible: { type: Boolean, default: false },
  editRound: { type: Object, default: null },
  rounds: { type: Array, default: () => [] },
  pigeonInfoList: { type: Array, default: () => [] },
  deviceList: { type: Array, default: () => [] }
})
const emit = defineEmits(['update:visible', 'save', 'pick-map'])

const dialogStyle = computed(() => isMobile.value
  ? { width: '100vw', height: '100vh', maxHeight: '100vh' }
  : { width: '90vw', maxWidth: '900px' }
)

const modeOptions = [
  { label: LANG.mode_test || 'Test (Simulation)', value: 0 },
  { label: LANG.mode_device || 'Device (Real GPS)', value: 1 }
]

const form = ref(getDefaultForm())
const pigeonRows = ref([])
const loadFromRoundId = ref(null)

function getDefaultForm() {
  const now = Date.now()
  return {
    title: '', mode: 0, startLat: 25.033, startLng: 121.5654, endLat: 24.1477, endLng: 120.6736,
    count: 5, speedMul: 1.0, arrivalRadius: 500,
    betOpenAt: toLocalDatetimeMs(now), betCloseAt: toLocalDatetimeMs(now + 60000),
    drawAt: toLocalDatetimeMs(now + 90000), endAt: toLocalDatetimeMs(now + 120000)
  }
}

function toLocalDatetime(ts) { if (!ts) return ''; const d = new Date(ts * 1000), o = d.getTimezoneOffset() * 60000; return new Date(d.getTime() - o).toISOString().slice(0, 16) }
function toLocalDatetimeMs(ms) { const d = new Date(ms), o = d.getTimezoneOffset() * 60000; return new Date(d.getTime() - o).toISOString().slice(0, 16) }
function fromLocalDatetime(v) { return v ? Math.floor(new Date(v).getTime() / 1000) : 0 }

const distanceKm = computed(() => {
  const R = 6371, dL = (form.value.endLat - form.value.startLat) * Math.PI / 180, dG = (form.value.endLng - form.value.startLng) * Math.PI / 180
  const a = Math.sin(dL / 2) ** 2 + Math.cos(form.value.startLat * Math.PI / 180) * Math.cos(form.value.endLat * Math.PI / 180) * Math.sin(dG / 2) ** 2
  return (R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))).toFixed(2)
})

const loadFromOptions = computed(() =>
  props.rounds.filter(r => r.id !== props.editRound?.id && r.pigeonCfg?.length > 0)
    .map(r => ({ label: r.id + ' ' + (r.title || '') + ' (' + r.pigeonCfg.length + ')', value: r.id }))
)

function pigeonOptions(i) {
  const used = new Set(); pigeonRows.value.forEach((r, j) => { if (j !== i && r.ringId) used.add(r.ringId) })
  return [{ label: '--', value: '' }, ...props.pigeonInfoList.map(p => ({ label: p.ringId + (p.name ? ' - ' + p.name : '') + (used.has(p.ringId) ? ' (taken)' : ''), value: p.ringId, disabled: used.has(p.ringId) }))]
}
function deviceOptions(i) {
  const used = new Set(); pigeonRows.value.forEach((r, j) => { if (j !== i && r.deviceId) used.add(r.deviceId) })
  return [{ label: '--', value: '' }, ...props.deviceList.map(d => ({ label: d.deviceId + ' [' + d.status + ']' + (used.has(d.deviceId) ? ' (taken)' : ''), value: d.deviceId, disabled: used.has(d.deviceId) }))]
}

function buildRows(cnt) { const prev = [...pigeonRows.value]; pigeonRows.value = Array.from({ length: cnt }, (_, i) => prev[i] || { ringId: '', deviceId: '' }) }
function clearRow(i) { pigeonRows.value[i].ringId = ''; pigeonRows.value[i].deviceId = '' }
function doLoadFrom() { const r = props.rounds.find(x => x.id === loadFromRoundId.value); if (!r?.pigeonCfg?.length) return; form.value.count = r.pigeonCfg.length; pigeonRows.value = r.pigeonCfg.map(c => ({ ringId: c.ringId || '', deviceId: c.deviceId || '' })) }

function doSave() {
  const cfgs = pigeonRows.value.filter(r => r.ringId).map(r => { const p = props.pigeonInfoList.find(x => x.ringId === r.ringId); return { ringId: r.ringId, customId: r.ringId, name: p?.name || '', deviceId: r.deviceId || '' } })
  const data = { title: form.value.title, mode: form.value.mode, startLat: form.value.startLat, startLng: form.value.startLng, endLat: form.value.endLat, endLng: form.value.endLng, count: cfgs.length || form.value.count || 5, speedMul: form.value.speedMul, arrivalRadius: form.value.arrivalRadius || 500, pigeons: cfgs, betOpenAt: fromLocalDatetime(form.value.betOpenAt), betCloseAt: fromLocalDatetime(form.value.betCloseAt), drawAt: fromLocalDatetime(form.value.drawAt), endAt: fromLocalDatetime(form.value.endAt) }
  if (props.editRound) data.id = props.editRound.id
  emit('save', data)
}

function setCoords(target, lat, lng) {
  if (target === 'start') { form.value.startLat = +lat.toFixed(4); form.value.startLng = +lng.toFixed(4) }
  else { form.value.endLat = +lat.toFixed(4); form.value.endLng = +lng.toFixed(4) }
}

watch(() => props.visible, (val) => {
  if (!val) return
  if (props.editRound) {
    const r = props.editRound
    form.value = { title: r.title || '', mode: r.mode || 0, startLat: r.startLat || 25.033, startLng: r.startLng || 121.5654, endLat: r.endLat || 24.1477, endLng: r.endLng || 120.6736, count: r.pigeonCount || 5, speedMul: r.speedMul || 1.0, arrivalRadius: r.arrivalRadius || 500, betOpenAt: toLocalDatetime(r.betOpenAt), betCloseAt: toLocalDatetime(r.betCloseAt), drawAt: toLocalDatetime(r.drawAt), endAt: toLocalDatetime(r.endAt) }
    pigeonRows.value = r.pigeonCfg?.length ? r.pigeonCfg.map(c => ({ ringId: c.ringId || '', deviceId: c.deviceId || '' })) : []; if (!pigeonRows.value.length) buildRows(form.value.count)
  } else { form.value = getDefaultForm(); buildRows(5) }
  loadFromRoundId.value = null
}, { immediate: true })

defineExpose({ setCoords })
</script>

<style scoped>
.edit-form { display: flex; flex-direction: column; gap: 10px; }
.field-group { display: flex; gap: 8px; flex-wrap: wrap; }
.field { flex: 1; min-width: 0; }
.field-btn { display: flex; align-items: flex-end; flex-shrink: 0; }
.form-label { display: block; font-size: 12px; color: #6c757d; margin-bottom: 2px; }
.w-full { width: 100%; }
.distance-display { text-align: center; font-size: 18px; color: #0d9488; font-family: Consolas, monospace; padding: 4px; background: #f0fdf9; border-radius: 6px; border: 1px solid #ccfbf1; }
.distance-display small { font-size: 12px; color: #94a3b8; }
.speed-slider { width: 100%; margin-top: 8px; }
.config-section { margin-top: 4px; }
.config-header { display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 4px; margin-bottom: 6px; }
.load-row { display: flex; gap: 4px; }
.cfg-row { display: flex; gap: 8px; align-items: center; margin-bottom: 4px; flex-wrap: wrap; }
.cfg-num { font-size: 12px; color: #6c757d; width: 28px; text-align: right; flex-shrink: 0; }
.dt-input { width: 100%; padding: 6px 8px; border: 1px solid #ced4da; border-radius: 6px; font-size: 13px; font-family: Consolas, monospace; box-sizing: border-box; }
@media (max-width: 767px) {
  .field-group { flex-direction: column; }
  .field { min-width: 100%; }
}
</style>
