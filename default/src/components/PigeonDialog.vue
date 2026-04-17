<template>
  <Dialog
    :visible="visible"
    @update:visible="v => emit('update:visible', v)"
    :modal="true"
    :draggable="false"
    :style="{ width: '500px', maxWidth: '95vw' }"
    :header="LANG.pigeon_registry || 'Pigeon Registry'"
  >
    <!-- Add / Edit form -->
    <div class="add-row">
      <InputText
        v-model="ringId"
        :placeholder="LANG.ring_id || 'Ring ID'"
        class="font-mono"
        size="small"
        style="width: 120px;"
        :disabled="!!editingRingId"
      />
      <InputText
        v-model="name"
        :placeholder="LANG.name || 'Name'"
        size="small"
        class="flex-grow"
        @keydown.enter="doSave"
      />
      <Button
        :label="editingRingId ? 'Save' : 'Add'"
        size="small"
        @click="doSave"
      />
      <Button
        v-if="editingRingId"
        label="Cancel"
        severity="secondary"
        size="small"
        @click="cancelEdit"
      />
    </div>

    <!-- Pigeon list -->
    <div class="pigeon-list-wrap">
      <DataTable :value="pigeons" size="small" v-if="pigeons.length > 0" stripedRows>
        <Column :header="LANG.ring_id || 'Ring ID'" field="ringId">
          <template #body="{ data }">
            <span class="font-mono fw-bold" style="font-size: 12px;">{{ data.ringId }}</span>
          </template>
        </Column>
        <Column :header="LANG.name || 'Name'" field="name">
          <template #body="{ data }">
            {{ data.name || '--' }}
          </template>
        </Column>
        <Column header="" style="width: 100px;">
          <template #body="{ data }">
            <div class="action-btns">
              <Button
                label="Edit"
                severity="secondary"
                size="small"
                outlined
                @click="startEdit(data)"
                style="font-size: 10px; padding: 2px 6px;"
              />
              <Button
                label="Del"
                severity="danger"
                size="small"
                outlined
                @click="emit('delete', data.ringId)"
                style="font-size: 10px; padding: 2px 6px;"
              />
            </div>
          </template>
        </Column>
      </DataTable>
      <div v-else class="empty-msg">{{ LANG.no_pigeons || 'No pigeons' }}</div>
    </div>
  </Dialog>
</template>

<script setup>
import { ref } from 'vue'
import Dialog from 'primevue/dialog'
import InputText from 'primevue/inputtext'
import Button from 'primevue/button'
import DataTable from 'primevue/datatable'
import Column from 'primevue/column'
import { LANG } from '../composables/useLang.js'

const props = defineProps({
  visible: { type: Boolean, default: false },
  pigeons: { type: Array, default: () => [] }
})

const emit = defineEmits(['update:visible', 'add', 'edit', 'delete'])

const ringId = ref('')
const name = ref('')
const editingRingId = ref(null)

function doSave() {
  const rid = ringId.value.trim()
  if (!rid) return
  const data = { ringId: rid, name: name.value.trim() }
  if (editingRingId.value) {
    emit('edit', data)
  } else {
    emit('add', data)
  }
  cancelEdit()
}

function startEdit(p) {
  editingRingId.value = p.ringId
  ringId.value = p.ringId
  name.value = p.name || ''
}

function cancelEdit() {
  editingRingId.value = null
  ringId.value = ''
  name.value = ''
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
.fw-bold { font-weight: bold; }
.pigeon-list-wrap {
  max-height: 300px;
  overflow-y: auto;
}
.action-btns {
  display: flex;
  gap: 4px;
}
.empty-msg {
  text-align: center;
  color: #6c757d;
  font-size: 13px;
  padding: 16px;
}
</style>
