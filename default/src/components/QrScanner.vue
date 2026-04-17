<template>
  <div v-if="active" class="qr-scanner-wrap">
    <QrcodeStream
      @detect="onDetect"
      @error="onError"
      class="qr-video"
    />
    <div class="qr-footer">
      <small class="text-muted">{{ scannedCount }} scanned</small>
      <Button
        label="Close"
        severity="danger"
        size="small"
        @click="emit('close')"
      />
    </div>
    <div v-if="camError" class="qr-error">{{ camError }}</div>
  </div>
</template>

<script setup>
import { ref } from 'vue'
import { QrcodeStream } from 'vue-qrcode-reader'
import Button from 'primevue/button'

const props = defineProps({
  active: { type: Boolean, default: false }
})

const emit = defineEmits(['detected', 'close'])

const scannedCount = ref(0)
const camError = ref('')
const recentCodes = ref(new Map()) // code -> timestamp

function onDetect(detectedCodes) {
  if (!Array.isArray(detectedCodes)) return
  const now = Date.now()
  detectedCodes.forEach(code => {
    const text = code.rawValue || code
    if (!text) return
    // Duplicate filter: 5 second window
    const lastSeen = recentCodes.value.get(text)
    if (lastSeen && (now - lastSeen) < 5000) return
    recentCodes.value.set(text, now)
    scannedCount.value++
    emit('detected', text)
  })
}

function onError(err) {
  if (err.name === 'NotAllowedError') {
    camError.value = 'Camera permission denied'
  } else if (err.name === 'NotFoundError') {
    camError.value = 'No camera found'
  } else if (err.name === 'NotReadableError') {
    camError.value = 'Camera in use by another app'
  } else {
    camError.value = 'Camera error: ' + (err.message || err.name)
  }
}
</script>

<style scoped>
.qr-scanner-wrap {
  margin-bottom: 8px;
}
.qr-video {
  width: 100%;
  max-width: 360px;
  border-radius: 8px;
  border: 2px solid #0dcaf0;
  display: block;
  margin: 0 auto;
}
.qr-footer {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-top: 6px;
}
.text-muted {
  color: #6c757d;
}
.qr-error {
  color: #dc3545;
  font-size: 12px;
  text-align: center;
  margin-top: 4px;
}
</style>
