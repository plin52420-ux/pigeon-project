<template>
  <div>
    <h6 class="section-title">{{ LANG.game_toggle || 'Game Toggle' }}</h6>
    <div class="toggle-grid">
      <div
        v-for="(label, gt) in gameNames"
        :key="gt"
        class="toggle-item"
        :class="{ disabled: !isEnabled(gt) }"
      >
        <ToggleSwitch
          :modelValue="isEnabled(gt)"
          @update:modelValue="val => emit('toggle', gt, val)"
        />
        <span class="toggle-label">{{ label }}</span>
      </div>
    </div>
  </div>
</template>

<script setup>
import ToggleSwitch from 'primevue/toggleswitch'
import { LANG } from '../composables/useLang.js'

const props = defineProps({
  enabledGames: { type: Object, default: () => ({}) },
  gameNames: { type: Object, default: () => ({}) }
})

const emit = defineEmits(['toggle'])

function isEnabled(gt) {
  return props.enabledGames[gt] !== false
}
</script>

<style scoped>
.section-title {
  text-transform: uppercase;
  color: #6c757d;
  font-size: 12px;
  font-weight: bold;
  margin-bottom: 8px;
}
.toggle-grid {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}
.toggle-item {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 4px 8px;
  background: #f8f9fa;
  border-radius: 6px;
  font-size: 12px;
  border: 1px solid #dee2e6;
  user-select: none;
}
.toggle-item:hover {
  border-color: #0d6efd;
}
.toggle-item.disabled {
  opacity: 0.4;
}
.toggle-label {
  white-space: nowrap;
}
</style>
