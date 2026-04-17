<template>
  <Dialog
    :visible="visible"
    @update:visible="v => emit('update:visible', v)"
    :modal="true"
    :draggable="false"
    :style="dialogStyle"
    header="GPS Track History"
    :maximizable="isMobile"
    :position="isMobile ? 'top' : 'center'"
  >
    <!-- Query bar -->
    <div class="query-bar">
      <div class="query-field">
        <label class="form-label">Device</label>
        <Select v-model="selectedDevice" :options="deviceOptions" optionLabel="label" optionValue="value"
          placeholder="-- Select Device --" size="small" class="w-full" />
      </div>
      <div class="query-field">
        <label class="form-label">Start</label>
        <input type="datetime-local" class="dt-input" v-model="startTime" />
      </div>
      <div class="query-field">
        <label class="form-label">End</label>
        <input type="datetime-local" class="dt-input" v-model="endTime" />
      </div>
      <div class="query-field query-btn">
        <Button label="Query" icon="pi pi-search" size="small" @click="doQuery" :disabled="!selectedDevice || loading" />
      </div>
    </div>

    <!-- Stats -->
    <div v-if="points.length > 0" class="stats-bar">
      <span>{{ points.length }} points</span>
      <span v-if="points.length > 1">| {{ points[0].gpsTime }} ~ {{ points[points.length - 1].gpsTime }}</span>
      <span v-if="maxSpeed > 0">| Max {{ maxSpeed.toFixed(1) }} km/h</span>
      <span class="label-toggle" @click="showAllLabels = !showAllLabels">| {{ showAllLabels ? 'Hide' : 'Show' }} Labels</span>
    </div>
    <div v-else-if="queried && !loading" class="stats-bar no-data">No GPS data found</div>

    <!-- Map -->
    <div class="map-wrap">
      <LMap
        ref="mapRef"
        :zoom="mapZoom"
        :center="mapCenter"
        :use-global-leaflet="false"
        style="height:100%;width:100%;"
      >
        <LTileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" attribution="&copy; OSM" />
        <!-- Track polyline -->
        <LPolyline v-if="trackLatLngs.length > 1" :lat-lngs="trackLatLngs" :color="'#dc3545'" :weight="3" :opacity="0.8" />
        <!-- Each point with time tooltip -->
        <LCircleMarker
          v-for="(p, i) in points" :key="'pt'+i"
          :lat-lng="[p.lat, p.lng]"
          :radius="i === 0 ? 8 : i === points.length - 1 ? 8 : 4"
          :color="i === 0 ? '#198754' : i === points.length - 1 ? '#dc3545' : '#0d6efd'"
          :fillColor="i === 0 ? '#198754' : i === points.length - 1 ? '#dc3545' : '#0d6efd'"
          :fillOpacity="0.9"
          :weight="1"
        >
          <LTooltip :options="{ permanent: showAllLabels, direction: 'top', offset: [0, -6] }">
            <span style="font-size:11px;font-family:Consolas,monospace;">
              #{{ i + 1 }} {{ shortTime(p.gpsTime) }}<br/>
              {{ (p.speed || 0).toFixed(0) }}km/h · {{ p.deviceVol || '--' }}%
            </span>
          </LTooltip>
        </LCircleMarker>
      </LMap>
    </div>

    <!-- Points table (collapsible) -->
    <div v-if="points.length > 0" class="points-section">
      <div class="points-toggle" @click="showTable = !showTable">
        {{ showTable ? '\u25BC' : '\u25B6' }} Detail Table ({{ points.length }} rows)
      </div>
      <div v-if="showTable" class="points-table-wrap">
        <table class="points-table">
          <thead>
            <tr>
              <th>#</th><th>GPS Time</th><th>Lat</th><th>Lng</th><th>Alt</th><th>Speed</th><th>Battery</th><th>Sat</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="(p, i) in points" :key="i" @click="panTo(p)" class="point-row">
              <td>{{ i + 1 }}</td>
              <td>{{ p.gpsTime }}</td>
              <td>{{ p.lat.toFixed(6) }}</td>
              <td>{{ p.lng.toFixed(6) }}</td>
              <td>{{ (p.altitude || 0).toFixed(1) }}</td>
              <td>{{ (p.speed || 0).toFixed(1) }}</td>
              <td>{{ p.deviceVol || '--' }}</td>
              <td>{{ p.satellite || 0 }}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <template #footer>
      <Button label="Close" severity="secondary" size="small" @click="emit('update:visible', false)" />
    </template>
  </Dialog>
</template>

<script setup>
import { ref, computed, watch, nextTick } from 'vue'
import Dialog from 'primevue/dialog'
import Select from 'primevue/select'
import Button from 'primevue/button'
import { LMap, LTileLayer, LPolyline, LCircleMarker, LTooltip } from '@vue-leaflet/vue-leaflet'
import 'leaflet/dist/leaflet.css'
import { useResponsive } from '../composables/useResponsive.js'

const { isMobile } = useResponsive()

const props = defineProps({
  visible: { type: Boolean, default: false },
  deviceList: { type: Array, default: () => [] },
  wsSend: { type: Function, required: true },
  wsOn: { type: Function, required: true }
})
const emit = defineEmits(['update:visible'])

const dialogStyle = computed(() => isMobile.value
  ? { width: '100vw', height: '100vh', maxHeight: '100vh' }
  : { width: '95vw', maxWidth: '1100px' }
)

// Query state
const selectedDevice = ref('')
const startTime = ref(toLocalDatetime(Date.now() - 3 * 3600000))
const endTime = ref(toLocalDatetime(Date.now()))
const loading = ref(false)
const queried = ref(false)
const points = ref([])
const showTable = ref(false)
const showAllLabels = ref(false)

// Map state
const mapRef = ref(null)
const mapZoom = ref(13)
const mapCenter = ref([24.15, 120.67])

const deviceOptions = computed(() =>
  props.deviceList.map(d => ({ label: d.deviceId + (d.status ? ' [' + d.status + ']' : ''), value: d.deviceId }))
)

const trackLatLngs = computed(() =>
  points.value.filter(p => p.lat && p.lng).map(p => [p.lat, p.lng])
)

const maxSpeed = computed(() => {
  let max = 0
  for (const p of points.value) { if (p.speed > max) max = p.speed }
  return max
})

function shortTime(gpsTime) {
  if (!gpsTime) return ''
  // "2026-04-09 19:24:17" → "19:24:17"
  const parts = gpsTime.split(' ')
  return parts.length > 1 ? parts[1] : gpsTime
}

function toLocalDatetime(ms) {
  const d = new Date(ms)
  const o = d.getTimezoneOffset() * 60000
  return new Date(d.getTime() - o).toISOString().slice(0, 16)
}

function fromLocalDatetime(v) {
  return v ? Math.floor(new Date(v).getTime() / 1000) : 0
}

function doQuery() {
  if (!selectedDevice.value) return
  loading.value = true
  queried.value = false
  points.value = []

  props.wsSend('/gps/history', {
    deviceImei: selectedDevice.value,
    startTime: fromLocalDatetime(startTime.value),
    endTime: fromLocalDatetime(endTime.value)
  })
}

// Listen for response
let registered = false
watch(() => props.visible, (val) => {
  if (val && !registered) {
    props.wsOn('/gps/history', (data) => {
      loading.value = false
      queried.value = true
      points.value = data.points || []
      if (points.value.length > 0) {
        fitBounds()
      }
    })
    registered = true
  }
}, { immediate: true })

function fitBounds() {
  nextTick(() => {
    if (!mapRef.value?.leafletObject || trackLatLngs.value.length === 0) return
    const map = mapRef.value.leafletObject
    // Compute bounds manually
    let minLat = 90, maxLat = -90, minLng = 180, maxLng = -180
    for (const [lat, lng] of trackLatLngs.value) {
      if (lat < minLat) minLat = lat
      if (lat > maxLat) maxLat = lat
      if (lng < minLng) minLng = lng
      if (lng > maxLng) maxLng = lng
    }
    map.fitBounds([[minLat, minLng], [maxLat, maxLng]], { padding: [30, 30] })
  })
}

function panTo(p) {
  if (!mapRef.value?.leafletObject) return
  mapRef.value.leafletObject.setView([p.lat, p.lng], 16)
}
</script>

<style scoped>
.query-bar { display: flex; gap: 8px; flex-wrap: wrap; align-items: flex-end; margin-bottom: 8px; }
.query-field { flex: 1; min-width: 140px; }
.query-field.query-btn { flex: 0 0 auto; min-width: auto; }
.form-label { display: block; font-size: 11px; color: #6c757d; margin-bottom: 2px; }
.w-full { width: 100%; }
.dt-input { width: 100%; padding: 5px 8px; border: 1px solid #ced4da; border-radius: 6px; font-size: 12px; font-family: Consolas, monospace; box-sizing: border-box; }

.stats-bar { font-size: 12px; color: #495057; background: #f0fdf4; border: 1px solid #bbf7d0; border-radius: 4px; padding: 4px 10px; margin-bottom: 8px; font-family: Consolas, monospace; }
.stats-bar.no-data { background: #fef2f2; border-color: #fecaca; color: #dc3545; }
.label-toggle { color: #0d6efd; cursor: pointer; user-select: none; }

.map-wrap { height: 450px; border: 1px solid #dee2e6; border-radius: 6px; overflow: hidden; }

.points-section { margin-top: 8px; }
.points-toggle { font-size: 12px; color: #0d6efd; cursor: pointer; padding: 4px 0; user-select: none; }
.points-table-wrap { max-height: 200px; overflow-y: auto; border: 1px solid #dee2e6; border-radius: 4px; }
.points-table { width: 100%; border-collapse: collapse; font-size: 11px; font-family: Consolas, monospace; }
.points-table th { background: #f8f9fa; padding: 3px 6px; text-align: left; border-bottom: 1px solid #dee2e6; position: sticky; top: 0; }
.points-table td { padding: 2px 6px; border-bottom: 1px solid #f0f0f0; }
.point-row { cursor: pointer; }
.point-row:hover { background: #e8f4fd; }

@media (max-width: 767px) {
  .query-bar { flex-direction: column; }
  .query-field { min-width: 100%; }
  .map-wrap { height: 300px; }
}
</style>
