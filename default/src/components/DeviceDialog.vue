<template>
  <Dialog
    :visible="visible"
    @update:visible="v => emit('update:visible', v)"
    :modal="true"
    :draggable="false"
    :style="{ width: '500px', maxWidth: '95vw' }"
    :header="LANG.device_mgmt || 'Device Management'"
  >
    <!-- Add device row -->
    <div class="add-row">
      <InputText
        v-model="newDeviceId"
        :placeholder="LANG.device_id || 'Device ID'"
        class="flex-grow font-mono"
        size="small"
      />
      <Button label="Add" size="small" @click="doAdd" />
    </div>

    <!-- Device list -->
    <div class="device-list-wrap">
      <DataTable :value="sortedDevices" size="small" v-if="devices.length > 0" stripedRows
        :rowClass="rowHighlight"
      >
        <Column :header="LANG.device_id || 'Device ID'" field="deviceId">
          <template #body="{ data }">
            <span class="font-mono" style="font-size: 12px;">{{ data.deviceId }}</span>
          </template>
        </Column>
        <Column :header="LANG.device_status || 'Status'" field="status">
          <template #body="{ data }">
            <Tag
              :value="data.status"
              :severity="data.status === 'online' ? 'success' : 'secondary'"
            />
          </template>
        </Column>
        <Column header="" style="width: 60px;">
          <template #body="{ data }">
            <Button
              label="Del"
              severity="danger"
              size="small"
              outlined
              @click="emit('delete', data.deviceId)"
              style="font-size: 10px; padding: 2px 6px;"
            />
          </template>
        </Column>
      </DataTable>
      <div v-else class="empty-msg">{{ LANG.no_devices || 'No devices' }}</div>
    </div>

    <!-- QR Scanner (bottom, so scanned devices appear in list above) -->
    <div class="scan-section">
      <Button
        :label="scanning ? 'Stop Scan' : 'Scan QR'"
        :severity="scanning ? 'danger' : 'info'"
        size="small"
        :outlined="!scanning"
        icon="pi pi-qrcode"
        @click="scanning = !scanning"
        class="w-full"
      />
      <QrScanner
        v-if="scanning"
        :active="scanning"
        @detected="onQrDetected"
        @close="scanning = false"
      />
    </div>
  </Dialog>
</template>

<script setup>
import { ref, computed } from 'vue'
import Dialog from 'primevue/dialog'
import InputText from 'primevue/inputtext'
import Button from 'primevue/button'
import DataTable from 'primevue/datatable'
import Column from 'primevue/column'
import Tag from 'primevue/tag'
import QrScanner from './QrScanner.vue'
import { LANG } from '../composables/useLang.js'

const props = defineProps({
  visible: { type: Boolean, default: false },
  devices: { type: Array, default: () => [] }
})

const emit = defineEmits(['update:visible', 'add', 'delete'])

const newDeviceId = ref('')
const scanning = ref(false)
const lastScannedId = ref('')
let highlightTimer = null

// Sort: last scanned device on top
const sortedDevices = computed(() => {
  if (!lastScannedId.value) return props.devices
  const copy = [...props.devices]
  copy.sort((a, b) => {
    if (a.deviceId === lastScannedId.value) return -1
    if (b.deviceId === lastScannedId.value) return 1
    return 0
  })
  return copy
})

// Row highlight class
function rowHighlight(data) {
  return data.deviceId === lastScannedId.value ? 'scanned-row' : ''
}

function doAdd() {
  const id = newDeviceId.value.trim()
  if (!id) return
  emit('add', id)
  newDeviceId.value = ''
}

function onQrDetected(text) {
  newDeviceId.value = text
  doAdd()

  // Highlight last scanned
  lastScannedId.value = text
  if (highlightTimer) clearTimeout(highlightTimer)
  highlightTimer = setTimeout(() => {
    lastScannedId.value = ''
  }, 5000)
}
</script>

<style scoped>
.add-row {
  display: flex;
  gap: 8px;
  margin-bottom: 12px;
}
.flex-grow { flex: 1; }
.font-mono { font-family: Consolas, monospace; }
.device-list-wrap {
  max-height: 300px;
  overflow-y: auto;
}
.empty-msg {
  text-align: center;
  color: #6c757d;
  font-size: 13px;
  padding: 16px;
}
.scan-section {
  margin-top: 12px;
  border-top: 1px solid #dee2e6;
  padding-top: 12px;
}
.w-full { width: 100%; }
</style>

<style>
/* Unscoped — DataTable row class needs global style */
.scanned-row {
  background-color: #d4edda !important;
  animation: scan-fade 5s ease-out forwards;
}
@keyframes scan-fade {
  0% { background-color: #d4edda; }
  70% { background-color: #d4edda; }
  100% { background-color: transparent; }
}
</style>
