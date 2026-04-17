<template>
  <div class="p-4" style="max-width:800px;margin:0 auto;">
    <h2 class="text-center mb-4">{{ LANG.race_list || 'Race List' }}</h2>
    <div v-if="!visible.length" class="text-center p-4" style="color:#999;">
      {{ connected ? (LANG.no_available_races || 'No races available') : (LANG.connecting || 'Connecting...') }}
    </div>
    <div class="flex flex-column gap-3">
      <RaceCard v-for="r in visible" :key="r.id" :round="r" @click="goDetail(r.id)" />
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, onUnmounted } from 'vue'
import { useRouter } from 'vue-router'
import { LANG } from '../composables/useLang.js'
import { useWebSocket } from '../composables/useWebSocket.js'
import RaceCard from '../components/RaceCard.vue'

const router = useRouter()
const roundList = ref([])
const { connected, on, send, connect, close } = useWebSocket()

const now = ref(Math.floor(Date.now() / 1000))
let timer = null

const visible = computed(() =>
  roundList.value.filter(r => r.approvalStatus !== 'rejected' && r.betOpenAt && now.value >= r.betOpenAt)
)

function goDetail(id) { router.push({ name: 'race-detail', params: { id } }) }

on('/round/list', (data) => { roundList.value = Array.isArray(data) ? data : [] })

onMounted(() => {
  connect()
  send('/round/list')
  timer = setInterval(() => { now.value = Math.floor(Date.now() / 1000) }, 5000)
})
onUnmounted(() => { close(); if (timer) clearInterval(timer) })
</script>
