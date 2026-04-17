<template>
  <Card class="race-card cursor-pointer" @click="$emit('click')" style="cursor:pointer;">
    <template #title>
      <div class="flex justify-content-between align-items-center">
        <div>
          <span class="font-bold">{{ round.title || round.id }}</span>
          <span class="text-500 text-sm ml-2">{{ round.id }}</span>
        </div>
        <Tag :value="statusName" :severity="statusSeverity" />
      </div>
    </template>
    <template #content>
      <div class="flex gap-3 flex-wrap text-sm font-mono" style="color:#6c757d;">
        <span v-if="round.ownerName">{{ LANG.loft || 'Loft' }}: {{ round.ownerName }}</span>
        <span>{{ LANG.pigeons || 'Pigeons' }}: {{ round.pigeonCount || 0 }}</span>
        <span>{{ LANG.bet_open || 'Bet Open' }}: {{ fmtTime(round.betOpenAt) }}</span>
        <span>{{ LANG.race_start || 'Race Start' }}: {{ fmtTime(round.drawAt) }}</span>
        <span>{{ LANG.bets || 'Bets' }}: {{ round.betCount || 0 }}</span>
      </div>
    </template>
  </Card>
</template>

<script setup>
import { computed } from 'vue'
import Card from 'primevue/card'
import Tag from 'primevue/tag'
import { LANG } from '../composables/useLang.js'

const props = defineProps({ round: Object })
defineEmits(['click'])

const STATUS_NAMES = () => LANG.status || ['Created', 'Betting Open', 'Betting Closed', 'Race In Progress', 'Race Ended', 'Settled']
const SEVERITIES = ['secondary', 'info', 'warn', 'danger', 'help', 'success']

const statusName = computed(() => STATUS_NAMES()[props.round.status || 0])
const statusSeverity = computed(() => SEVERITIES[props.round.status || 0])

function fmtTime(ts) {
  if (!ts) return '--'
  return new Date(ts * 1000).toLocaleString('en', { month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' })
}
</script>

<style scoped>
.race-card:hover { box-shadow: 0 4px 12px rgba(0,0,0,0.1); }
</style>
