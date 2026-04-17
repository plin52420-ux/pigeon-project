<script setup>
import { ref } from 'vue'
import { QrcodeStream } from 'vue-qrcode-reader'

const result = ref('')
const error = ref('')
const cameraActive = ref(true)

function onDetect(detectedCodes) {
  if (detectedCodes.length > 0) {
    result.value = detectedCodes[0].rawValue
  }
}

function onError(err) {
  if (err.name === 'NotAllowedError') {
    error.value = '請允許攝影機權限以進行掃描'
  } else if (err.name === 'NotFoundError') {
    error.value = '找不到攝影機裝置'
  } else if (err.name === 'NotReadableError') {
    error.value = '攝影機可能被其他應用程式使用中'
  } else if (err.name === 'OverconstrainedError') {
    error.value = '攝影機不支援所需的設定'
  } else {
    error.value = `攝影機錯誤：${err.message}`
  }
}

function copyResult() {
  navigator.clipboard.writeText(result.value)
}

function reset() {
  result.value = ''
  error.value = ''
}
</script>

<template>
  <div class="scanner">
    <div class="camera-wrapper">
      <qrcode-stream
        v-if="cameraActive"
        @detect="onDetect"
        @error="onError"
      />
    </div>

    <div v-if="error" class="error">
      {{ error }}
    </div>

    <div v-if="result" class="result">
      <label>掃描結果：</label>
      <div class="result-content">
        <span class="result-text">{{ result }}</span>
        <button class="btn btn-copy" @click="copyResult">複製</button>
      </div>
      <a
        v-if="result.startsWith('http')"
        :href="result"
        target="_blank"
        rel="noopener noreferrer"
        class="btn btn-link"
      >
        開啟連結
      </a>
      <button class="btn btn-reset" @click="reset">重新掃描</button>
    </div>
  </div>
</template>

<style scoped>
.scanner {
  width: 100%;
  max-width: 480px;
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.camera-wrapper {
  width: 100%;
  aspect-ratio: 1;
  overflow: hidden;
  border-radius: 12px;
  border: 2px solid #ddd;
  background: #000;
}

.error {
  padding: 12px 16px;
  background: #fee;
  color: #c00;
  border-radius: 8px;
  font-size: 14px;
}

.result {
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding: 16px;
  background: #fff;
  border-radius: 12px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
}

.result label {
  font-size: 13px;
  color: #888;
  font-weight: 500;
}

.result-content {
  display: flex;
  gap: 8px;
  align-items: center;
}

.result-text {
  flex: 1;
  word-break: break-all;
  font-size: 15px;
  padding: 8px 12px;
  background: #f5f5f5;
  border-radius: 6px;
}

.btn {
  padding: 8px 16px;
  border: none;
  border-radius: 6px;
  font-size: 14px;
  cursor: pointer;
  transition: opacity 0.2s;
}

.btn:hover {
  opacity: 0.85;
}

.btn-copy {
  background: #4a90d9;
  color: #fff;
  flex-shrink: 0;
}

.btn-link {
  display: inline-block;
  text-align: center;
  text-decoration: none;
  background: #34a853;
  color: #fff;
}

.btn-reset {
  background: #666;
  color: #fff;
}
</style>
