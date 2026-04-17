<template>
  <!-- PC Mode: DataTable -->
  <div v-if="!isMobile">
    <DataTable :value="rounds" size="small" stripedRows :rowHover="true" class="round-table">
      <Column :header="LANG.id || 'ID'" field="id" style="width: 80px;">
        <template #body="{ data }">
          <span class="fw-bold">{{ data.id }}</span>
        </template>
      </Column>
      <Column :header="LANG.title || 'Title'" field="title">
        <template #body="{ data }">{{ data.title || '--' }}</template>
      </Column>
      <Column :header="LANG.next || 'Next'" style="width: 130px;">
        <template #body="{ data }">
          <Button
            v-if="NEXT_ACTIONS[data.status]"
            :label="NEXT_ACTIONS[data.status].label"
            severity="danger"
            size="small"
            style="font-size: 11px; padding: 2px 8px;"
            @click="emit('next-step', data.id, NEXT_ACTIONS[data.status].path)"
          />
          <span v-else class="text-muted" style="font-size: 11px;">--</span>
        </template>
      </Column>
      <Column :header="LANG.status_label || 'Status'" style="width: 110px;">
        <template #body="{ data }">
          <Tag :value="STATUS_NAMES[data.status || 0]" :severity="STATUS_SEVERITY[data.status || 0]" />
        </template>
      </Column>
      <Column :header="LANG.pigeons || 'Pigeons'" field="pigeonCount" style="width: 60px;" />
      <Column :header="LANG.bet_open || 'Bet Open'" style="width: 110px;">
        <template #body="{ data }">
          <span class="time-cell">{{ fmtTime(data.betOpenAt) }}</span>
        </template>
      </Column>
      <Column :header="LANG.bet_close || 'Bet Close'" style="width: 110px;">
        <template #body="{ data }">
          <span class="time-cell">{{ fmtTime(data.betCloseAt) }}</span>
        </template>
      </Column>
      <Column :header="LANG.race_start || 'Race Start'" style="width: 110px;">
        <template #body="{ data }">
          <span class="time-cell">{{ fmtTime(data.drawAt) }}</span>
        </template>
      </Column>
      <Column :header="LANG.race_end || 'Race End'" style="width: 110px;">
        <template #body="{ data }">
          <span class="time-cell">{{ fmtTime(data.endAt) }}</span>
        </template>
      </Column>
      <Column :header="LANG.actions || 'Actions'" style="width: 160px;">
        <template #body="{ data }">
          <div class="action-btns">
            <Button label="Edit" severity="secondary" size="small" outlined @click="emit('edit', data.id)" style="font-size:11px;padding:2px 8px;" />
            <Button label="Flow" severity="info" size="small" outlined @click="emit('flow', data.id)" style="font-size:11px;padding:2px 8px;" />
            <Button label="Del" severity="danger" size="small" outlined @click="emit('delete', data.id)" style="font-size:11px;padding:2px 8px;" />
          </div>
        </template>
      </Column>
      <template #empty>
        <div class="text-center text-muted">{{ LANG.no_races || 'No races' }}</div>
      </template>
    </DataTable>
  </div>

  <!-- Mobile Mode: Cards -->
  <div v-else class="mobile-cards">
    <div v-if="rounds.length === 0" class="empty-msg">{{ LANG.no_races || 'No races' }}</div>
    <Card v-for="r in rounds" :key="r.id" class="round-card">
      <template #title>
        <div class="card-title-row">
          <span class="fw-bold">{{ r.id }}</span>
          <Tag :value="STATUS_NAMES[r.status || 0]" :severity="STATUS_SEVERITY[r.status || 0]" />
        </div>
      </template>
      <template #content>
        <div class="card-info">
          <div><span class="label">{{ LANG.title || 'Title' }}:</span> {{ r.title || '--' }}</div>
          <div><span class="label">{{ LANG.pigeons || 'Pigeons' }}:</span> {{ r.pigeonCount || 0 }}</div>
          <div class="time-row">
            <span class="time-cell">{{ fmtTime(r.betOpenAt) }}</span> ~
            <span class="time-cell">{{ fmtTime(r.endAt) }}</span>
          </div>
        </div>
        <div class="card-actions">
          <Button
            v-if="NEXT_ACTIONS[r.status]"
            :label="NEXT_ACTIONS[r.status].label"
            severity="danger"
            size="small"
            @click="emit('next-step', r.id, NEXT_ACTIONS[r.status].path)"
            class="flex-grow"
          />
          <Button label="Edit" severity="secondary" size="small" outlined @click="emit('edit', r.id)" />
          <Button label="Flow" severity="info" size="small" outlined @click="emit('flow', r.id)" />
          <Button label="Del" severity="danger" size="small" outlined @click="emit('delete', r.id)" />
        </div>
      </template>
    </Card>
  </div>
</template>

<script setup>
import DataTable from 'primevue/datatable'
import Column from 'primevue/column'
import Button from 'primevue/button'
import Tag from 'primevue/tag'
import Card from 'primevue/card'
import { LANG } from '../composables/useLang.js'

defineProps({
  rounds: { type: Array, default: () => [] },
  isMobile: { type: Boolean, default: false }
})

const emit = defineEmits(['edit', 'flow', 'delete', 'next-step'])

const STATUS_NAMES = LANG.status || ['Created','Betting Open','Betting Closed','Race In Progress','Race Ended','Settled']
const STATUS_SEVERITY = ['secondary','info','warn','danger','help','success']

const NEXT_ACTIONS = {
  0: { label: 'Open Betting', path: '/round/start' },
  1: { label: 'Close Betting', path: '/round/close' },
  2: { label: 'Start Race', path: '/round/run' },
  3: { label: 'End Race', path: '/round/end' },
  4: { label: 'Review & Settle', path: '/round/settle' }
}

function fmtTime(ts) {
  if (!ts) return '--'
  const d = new Date(ts * 1000)
  return d.toLocaleString('en', { month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' })
}
</script>

<style scoped>
.round-table { font-size: 13px; }
.fw-bold { font-weight: bold; }
.text-muted { color: #6c757d; }
.text-center { text-align: center; }
.time-cell { font-family: Consolas, monospace; font-size: 12px; }
.action-btns { display: flex; gap: 4px; }
.mobile-cards { display: flex; flex-direction: column; gap: 8px; }
.round-card { margin-bottom: 0; }
.card-title-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
}
.card-info {
  font-size: 13px;
  margin-bottom: 8px;
}
.card-info .label {
  color: #6c757d;
  font-size: 12px;
}
.card-info .time-row {
  font-family: Consolas, monospace;
  font-size: 12px;
  color: #495057;
  margin-top: 4px;
}
.card-actions {
  display: flex;
  gap: 6px;
  flex-wrap: wrap;
}
.flex-grow { flex: 1; }
.empty-msg {
  text-align: center;
  color: #6c757d;
  padding: 32px 0;
}
</style>
