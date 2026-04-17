<script setup>
import QrcodeScanner from './components/QrcodeScanner.vue'
</script>

<template>
  <div class="app">
    <h1>QR Code 掃描器</h1>
    <QrcodeScanner />
  </div>
</template>

<style scoped>
.app {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 20px;
}

h1 {
  font-size: 24px;
  font-weight: 600;
  margin-top: 10px;
}
</style>
