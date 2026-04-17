<template>
  <div v-if="show">
    <h6 class="section-title">{{ LANG.live_map || 'Live Map' }}</h6>
    <div class="flow-map-container">
      <LMap
        ref="mapRef"
        :zoom="8"
        :center="mapCenter"
        :use-global-leaflet="false"
        style="height:100%;width:100%;"
      >
        <LTileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" attribution="&copy; OSM" />
        <!-- Start marker -->
        <LCircleMarker :lat-lng="[startLat, startLng]" :radius="8" color="#22c55e" fillColor="#22c55e" :fillOpacity="0.8">
          <LTooltip :options="{ permanent: true, direction: 'top' }">Start</LTooltip>
        </LCircleMarker>
        <!-- End marker -->
        <LCircleMarker :lat-lng="[endLat, endLng]" :radius="8" color="#ef4444" fillColor="#ef4444" :fillOpacity="0.8">
          <LTooltip :options="{ permanent: true, direction: 'top' }">End</LTooltip>
        </LCircleMarker>
        <!-- Route line -->
        <LPolyline :lat-lngs="[[startLat, startLng], [endLat, endLng]]" color="#999" :weight="1.5" dashArray="8 6" />
        <!-- Pigeon markers -->
        <LCircleMarker
          v-for="(p, i) in pigeons" :key="p.id"
          :lat-lng="[p.lat, p.lng]"
          :radius="p.isLeading ? 7 : 5"
          :color="pigeonFill(p, i)"
          :fillColor="pigeonFill(p, i)"
          :fillOpacity="p.lost ? 0.4 : 0.9"
          :weight="1"
        >
          <LTooltip>{{ p.customId || '#' + p.id }}</LTooltip>
        </LCircleMarker>
        <!-- Trails -->
        <LPolyline
          v-for="(p, i) in pigeonsWithTrail" :key="'trail-' + p.id"
          :lat-lngs="p.trail.map(t => [t.lat, t.lng])"
          :color="(p.isLeading || (p.finished && p.rank === 1)) ? '#dc3545' : '#999'"
          :weight="1.5"
          :opacity="0.6"
          dashArray="4 4"
        />
      </LMap>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { LMap, LTileLayer, LCircleMarker, LPolyline, LTooltip } from '@vue-leaflet/vue-leaflet'
import 'leaflet/dist/leaflet.css'
import { LANG } from '../composables/useLang.js'

const PIGEON_COLORS = [
  '#3b82f6','#ef4444','#22c55e','#fbbf24','#a855f7',
  '#ec4899','#14b8a6','#f97316','#06b6d4','#8b5cf6',
  '#10b981','#f43f5e','#0ea5e9','#d946ef','#84cc16',
  '#e11d48','#2dd4bf','#fb923c','#818cf8','#facc15'
]

const props = defineProps({
  show: { type: Boolean, default: false },
  startLat: { type: Number, default: 25.033 },
  startLng: { type: Number, default: 121.565 },
  endLat: { type: Number, default: 24.148 },
  endLng: { type: Number, default: 120.674 },
  pigeons: { type: Array, default: () => [] }
})

const mapCenter = computed(() => [
  (props.startLat + props.endLat) / 2,
  (props.startLng + props.endLng) / 2
])

const pigeonsWithTrail = computed(() => props.pigeons.filter(p => p.trail && p.trail.length > 1))

function pigeonFill(p, i) {
  if (p.lost) return '#999'
  if (p.isLeading) return '#dc3545'
  return PIGEON_COLORS[i % PIGEON_COLORS.length]
}
</script>

<style scoped>
.section-title { text-transform: uppercase; color: #6c757d; font-size: 12px; font-weight: bold; margin-bottom: 8px; }
.flow-map-container { height: 300px; border-radius: 8px; border: 1px solid #dee2e6; overflow: hidden; }
</style>
