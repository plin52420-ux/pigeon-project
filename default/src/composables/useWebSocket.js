import { ref } from 'vue'

export function useWebSocket(tokenOverride) {
  const connected = ref(false)
  let ws = null
  const handlers = {}
  const pendingQueue = []

  function on(path, fn) {
    if (!handlers[path]) handlers[path] = []
    handlers[path].push(fn)
  }

  function send(path, data = {}) {
    const msg = JSON.stringify({ path, data })
    if (ws && ws.readyState === WebSocket.OPEN) {
      ws.send(msg)
    } else {
      pendingQueue.push(msg)
    }
  }

  function connect() {
    const proto = location.protocol === 'https:' ? 'wss' : 'ws'
    const token = tokenOverride || localStorage.getItem('ownerToken') || ''
    const q = token ? `?token=${token}` : ''
    ws = new WebSocket(`${proto}://${location.host}/ws${q}`)

    ws.onopen = () => {
      connected.value = true
      while (pendingQueue.length > 0) {
        ws.send(pendingQueue.shift())
      }
    }
    ws.onclose = () => {
      connected.value = false
      setTimeout(connect, 2000)
    }
    ws.onmessage = (e) => {
      try {
        const msg = JSON.parse(e.data)
        const fns = handlers[msg.path]
        if (fns) fns.forEach(fn => fn(msg.data))
      } catch (err) {
        console.warn('[ws] parse error', err)
      }
    }
  }

  function close() {
    if (ws) { ws.onclose = null; ws.close(); ws = null }
    connected.value = false
  }

  return { connected, on, send, connect, close }
}
