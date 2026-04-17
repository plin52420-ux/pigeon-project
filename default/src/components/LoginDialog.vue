<template>
  <Dialog
    :visible="true"
    :closable="false"
    :modal="true"
    :draggable="false"
    :style="{ width: '360px' }"
    :showHeader="false"
  >
    <div style="text-align: center; margin-bottom: 8px;">
      <h4 style="font-weight: bold; margin-bottom: 4px;">{{ LANG.control_panel || 'Control Panel' }}</h4>
      <p style="font-size: 13px; color: #6c757d; margin: 0;">{{ LANG.loft_owner_login || 'Loft Owner Login' }}</p>
    </div>
    <div class="flex flex-col gap-3">
      <div class="flex flex-col gap-1">
        <label class="text-sm text-gray-500">{{ LANG.account || 'Account' }}</label>
        <InputText
          v-model="account"
          :placeholder="LANG.account || 'Account'"
          autocomplete="username"
          @keydown.enter="doLogin"
        />
      </div>
      <div class="flex flex-col gap-1">
        <label class="text-sm text-gray-500">{{ LANG.password || 'Password' }}</label>
        <Password
          v-model="password"
          :placeholder="LANG.password || 'Password'"
          :feedback="false"
          toggleMask
          autocomplete="current-password"
          inputClass="w-full"
          class="w-full"
          @keydown.enter="doLogin"
        />
      </div>
      <div v-if="errorMsg" style="color: #dc3545; font-size: 13px;">{{ errorMsg }}</div>
      <Button
        :label="LANG.login || 'Login'"
        :loading="loading"
        @click="doLogin"
        class="w-full"
      />
    </div>
  </Dialog>
</template>

<script setup>
import { ref } from 'vue'
import Dialog from 'primevue/dialog'
import InputText from 'primevue/inputtext'
import Password from 'primevue/password'
import Button from 'primevue/button'
import { LANG } from '../composables/useLang.js'

const emit = defineEmits(['login-success'])

const account = ref('')
const password = ref('')
const loading = ref(false)
const errorMsg = ref('')

async function doLogin() {
  errorMsg.value = ''
  if (!account.value.trim()) {
    errorMsg.value = LANG.account_required || 'Account required'
    return
  }
  loading.value = true
  try {
    const res = await fetch('/owner/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ account: account.value.trim(), password: password.value })
    })
    const data = await res.json()
    if (data.result) {
      emit('login-success', { token: data.token, ownerID: data.ownerID, name: data.name })
    } else {
      errorMsg.value = data.msg || LANG.login_failed || 'Login failed'
    }
  } catch (e) {
    errorMsg.value = LANG.server_error || 'Server error'
  } finally {
    loading.value = false
  }
}
</script>

<style scoped>
.text-sm { font-size: 13px; }
.text-gray-500 { color: #6c757d; }
.w-full { width: 100%; }
.flex { display: flex; }
.flex-col { flex-direction: column; }
.gap-1 { gap: 4px; }
.gap-3 { gap: 12px; }
</style>
