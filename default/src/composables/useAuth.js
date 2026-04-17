import { ref, computed } from 'vue'

const ownerToken = ref(localStorage.getItem('ownerToken') || '')
const ownerID = ref(localStorage.getItem('ownerID') || '')
const ownerName = ref(localStorage.getItem('ownerName') || '')

export function useAuth() {
  const isLoggedIn = computed(() => !!ownerToken.value)

  async function login(account, password) {
    const res = await fetch('/owner/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ account, password }),
    })
    if (!res.ok) throw new Error('Login failed')
    const data = await res.json()
    ownerToken.value = data.token
    ownerID.value = data.id
    ownerName.value = data.name
    localStorage.setItem('ownerToken', data.token)
    localStorage.setItem('ownerID', data.id)
    localStorage.setItem('ownerName', data.name)
  }

  function logout() {
    ownerToken.value = ''
    ownerID.value = ''
    ownerName.value = ''
    localStorage.removeItem('ownerToken')
    localStorage.removeItem('ownerID')
    localStorage.removeItem('ownerName')
  }

  return { ownerToken, ownerID, ownerName, isLoggedIn, login, logout }
}
