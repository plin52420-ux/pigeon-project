<template>
  <Dialog
    :visible="visible"
    @update:visible="v => emit('update:visible', v)"
    :modal="true"
    :draggable="false"
    :style="{ width: '95vw', maxWidth: '900px' }"
    :header="target === 'start' ? (LANG.select_start || 'Select Start') : (LANG.select_end || 'Select End')"
  >
    <div class="coords-preview">
      {{ pickedLat !== null ? pickedLat.toFixed(4) + ', ' + pickedLng.toFixed(4) : '--' }}
    </div>

    <div class="map-wrap">
      <LMap
        ref="mapRef"
        :zoom="10"
        :center="[initLat, initLng]"
        :use-global-leaflet="false"
        style="height:100%;width:100%;"
        @click="onMapClick"
      >
        <LTileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" attribution="&copy; OSM" />
        <LMarker v-if="pickedLat !== null" :lat-lng="[pickedLat, pickedLng]" />
      </LMap>
    </div>

    <template #footer>
      <Button label="Cancel" severity="secondary" size="small" @click="emit('update:visible', false)" />
      <Button label="Confirm" severity="success" size="small" @click="confirmPick" />
    </template>
  </Dialog>
</template>

<script setup>
import { ref, computed, watch } from 'vue'
import Dialog from 'primevue/dialog'
import Button from 'primevue/button'
import { LMap, LTileLayer, LMarker } from '@vue-leaflet/vue-leaflet'
import 'leaflet/dist/leaflet.css'
import { LANG } from '../composables/useLang.js'

const props = defineProps({
  visible: { type: Boolean, default: false },
  target: { type: String, default: 'start' },
  initialLat: { type: Number, default: 25.033 },
  initialLng: { type: Number, default: 121.565 }
})

const emit = defineEmits(['update:visible', 'confirm'])

const mapRef = ref(null)
const pickedLat = ref(null)
const pickedLng = ref(null)

const initLat = computed(() => props.initialLat || 25.033)
const initLng = computed(() => props.initialLng || 121.565)

function onMapClick(e) {
  pickedLat.value = e.latlng.lat
  pickedLng.value = e.latlng.lng
}

function confirmPick() {
  if (pickedLat.value !== null) {
    emit('confirm', { lat: pickedLat.value, lng: pickedLng.value })
  }
  emit('update:visible', false)
}

watch(() => props.visible, (val) => {
  if (val) {
    pickedLat.value = initLat.value
    pickedLng.value = initLng.value
  }
})
</script>

<style scoped>
.coords-preview {
  text-align: center;
  font-family: Consolas, monospace;
  color: #198754;
  font-size: 14px;
  margin-bottom: 8px;
}
.map-wrap {
  height: 50vh;
  min-height: 300px;
  border-radius: 8px;
  border: 1px solid #dee2e6;
  overflow: hidden;
}
</style>
