<template>
  <canvas
    ref="canvasEl"
    class="race-canvas"
    :class="{ grabbing: isDragging, 'map-mode': mapMode }"
  ></canvas>
</template>

<script setup>
import { ref, onMounted, onUnmounted, watch } from 'vue'

const props = defineProps({
  pigeons: { type: Array, default: () => [] },
  startLat: { type: Number, default: 25.033 },
  startLng: { type: Number, default: 121.565 },
  endLat: { type: Number, default: 24.148 },
  endLng: { type: Number, default: 120.674 },
  footerOpen: { type: Boolean, default: false },
  mapMode: { type: Boolean, default: false },
  leafletMap: { type: Object, default: null }
})

const PIGEON_COLORS = [
  '#3b82f6','#ef4444','#22c55e','#fbbf24','#a855f7',
  '#ec4899','#14b8a6','#f97316','#06b6d4','#8b5cf6',
  '#10b981','#f43f5e','#0ea5e9','#d946ef','#84cc16',
  '#e11d48','#2dd4bf','#fb923c','#818cf8','#facc15'
]

const canvasEl = ref(null)
let ctx = null
let canvasW = 0, canvasH = 0
let panX = 0, panY = 0, zoom = 1
const isDragging = ref(false)
let dragStartX = 0, dragStartY = 0, panStartX = 0, panStartY = 0
let lastTouchDist = 0
let animFrame = null

function pigeonColor(idx) {
  return PIGEON_COLORS[idx % PIGEON_COLORS.length]
}

function resizeCanvas() {
  const canvas = canvasEl.value
  if (!canvas) return
  canvasW = window.innerWidth
  canvasH = window.innerHeight
  canvas.width = canvasW
  canvas.height = canvasH
}

// Original canvas projection (used when mapMode=false)
function latLngToCanvasLocal(lat, lng) {
  const padding = 80
  const footerH = props.footerOpen ? 260 : 40
  const drawW = canvasW - padding * 2
  const drawH = canvasH - padding * 2 - footerH

  const minLat = Math.min(props.startLat, props.endLat)
  const maxLat = Math.max(props.startLat, props.endLat)
  const minLng = Math.min(props.startLng, props.endLng)
  const maxLng = Math.max(props.startLng, props.endLng)
  const rangeLat = maxLat - minLat || 1
  const rangeLng = maxLng - minLng || 1

  const scaleX = drawW / rangeLng
  const scaleY = drawH / rangeLat
  const scale = Math.min(scaleX, scaleY) * 0.85

  const cx = padding + drawW / 2
  const cy = padding + drawH / 2
  const midLng = (minLng + maxLng) / 2
  const midLat = (minLat + maxLat) / 2

  const x = cx + (lng - midLng) * scale
  const y = cy - (lat - midLat) * scale

  return [
    (x + panX) * zoom + (canvasW * (1 - zoom)) / 2,
    (y + panY) * zoom + (canvasH * (1 - zoom)) / 2
  ]
}

// Leaflet projection (used when mapMode=true)
function latLngToCanvasMap(lat, lng) {
  const map = props.leafletMap
  if (!map) return [canvasW / 2, canvasH / 2]
  const pt = map.latLngToContainerPoint([lat, lng])
  return [pt.x, pt.y]
}

function latLngToCanvas(lat, lng) {
  if (props.mapMode && props.leafletMap) {
    return latLngToCanvasMap(lat, lng)
  }
  return latLngToCanvasLocal(lat, lng)
}

function renderCanvas() {
  if (!ctx) { animFrame = requestAnimationFrame(renderCanvas); return }
  ctx.clearRect(0, 0, canvasW, canvasH)

  if (!props.mapMode) {
    // Background (only in canvas mode)
    ctx.fillStyle = '#fff'
    ctx.fillRect(0, 0, canvasW, canvasH)

    // Grid
    ctx.strokeStyle = 'rgba(0,0,0,0.06)'
    ctx.lineWidth = 1
    const gridStep = 60 * zoom
    if (gridStep > 10) {
      for (let x = (panX * zoom + canvasW * (1 - zoom) / 2) % gridStep; x < canvasW; x += gridStep) {
        ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, canvasH); ctx.stroke()
      }
      for (let y = (panY * zoom + canvasH * (1 - zoom) / 2) % gridStep; y < canvasH; y += gridStep) {
        ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(canvasW, y); ctx.stroke()
      }
    }
  }

  // Effective zoom for sizing (in map mode, use fixed size since Leaflet handles zoom)
  const sizeZoom = props.mapMode ? 1 : zoom

  // Dashed line from start to end
  const [sx, sy] = latLngToCanvas(props.startLat, props.startLng)
  const [ex, ey] = latLngToCanvas(props.endLat, props.endLng)
  ctx.setLineDash([8, 6])
  ctx.strokeStyle = 'rgba(0,0,0,0.15)'
  ctx.lineWidth = 1.5
  ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(ex, ey); ctx.stroke()
  ctx.setLineDash([])

  // Start marker (green S)
  ctx.fillStyle = '#22c55e'
  ctx.beginPath(); ctx.arc(sx, sy, 10 * sizeZoom, 0, Math.PI * 2); ctx.fill()
  ctx.fillStyle = '#fff'
  ctx.font = `bold ${12 * sizeZoom}px sans-serif`
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle'
  ctx.fillText('S', sx, sy)

  // End marker (red E)
  ctx.fillStyle = '#ef4444'
  ctx.beginPath(); ctx.arc(ex, ey, 10 * sizeZoom, 0, Math.PI * 2); ctx.fill()
  ctx.fillStyle = '#fff'
  ctx.fillText('E', ex, ey)

  // Pigeons
  const pigs = props.pigeons
  if (pigs.length > 0) {
    for (let i = 0; i < pigs.length; i++) {
      const p = pigs[i]
      const isRed = p.isLeading
      const isRedTrail = p.isLeading || (p.finished && p.rank === 1)

      // Trail
      if (p.trail && p.trail.length > 1) {
        const trailLen = p.trail.length
        ctx.setLineDash([3 * sizeZoom, 3 * sizeZoom])
        if (isRedTrail) {
          for (let j = 1; j < trailLen; j++) {
            const alpha = 0.4 + (j / trailLen) * 0.6
            ctx.strokeStyle = `rgba(220,53,69,${alpha})`
            ctx.lineWidth = 2 * sizeZoom
            const [x1, y1] = latLngToCanvas(p.trail[j - 1].lat, p.trail[j - 1].lng)
            const [x2, y2] = latLngToCanvas(p.trail[j].lat, p.trail[j].lng)
            ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke()
          }
        } else {
          ctx.strokeStyle = 'rgba(120,120,120,0.45)'
          ctx.lineWidth = 1 * sizeZoom
          ctx.beginPath()
          const [tsx, tsy] = latLngToCanvas(p.trail[0].lat, p.trail[0].lng)
          ctx.moveTo(tsx, tsy)
          for (let j = 1; j < trailLen; j++) {
            const [tx, ty] = latLngToCanvas(p.trail[j].lat, p.trail[j].lng)
            ctx.lineTo(tx, ty)
          }
          ctx.stroke()
        }
        ctx.setLineDash([])
      }

      // Pigeon position
      const [px, py] = latLngToCanvas(p.lat, p.lng)

      // Heading toward end
      const [epx, epy] = latLngToCanvas(props.endLat, props.endLng)
      const drawAngle = Math.atan2(epy - py, epx - px)

      if (p.lost) {
        // Lost pigeon: flashing ?
        const flash = Math.sin(Date.now() / 300) > 0
        if (flash) {
          ctx.fillStyle = '#ef4444'
          ctx.font = `bold ${14 * sizeZoom}px sans-serif`
          ctx.textAlign = 'center'; ctx.textBaseline = 'middle'
          ctx.fillText('?', px, py)
        }
        ctx.fillStyle = 'rgba(239,68,68,0.4)'
        ctx.beginPath(); ctx.arc(px, py, 5 * sizeZoom, 0, Math.PI * 2); ctx.fill()
      } else {
        const birdColor = isRed ? '#dc3545' : '#999999'
        // Red glow for leader
        if (isRed) {
          const grd = ctx.createRadialGradient(px, py, 0, px, py, 24 * sizeZoom)
          grd.addColorStop(0, 'rgba(220,53,69,0.35)')
          grd.addColorStop(1, 'rgba(220,53,69,0)')
          ctx.fillStyle = grd
          ctx.beginPath(); ctx.arc(px, py, 24 * sizeZoom, 0, Math.PI * 2); ctx.fill()
        }

        // Draw bird
        const sz = (isRed ? 10 : 5.5) * sizeZoom
        const flap = Math.sin(Date.now() / 100 + i * 1.7) * 0.35
        const cr = parseInt(birdColor.slice(1, 3), 16)
        const cg = parseInt(birdColor.slice(3, 5), 16)
        const cb = parseInt(birdColor.slice(5, 7), 16)

        ctx.save()
        ctx.translate(px, py)
        ctx.rotate(drawAngle)

        // Left wing
        ctx.save(); ctx.rotate(flap)
        ctx.fillStyle = `rgba(${cr},${cg},${cb},0.7)`
        ctx.beginPath()
        ctx.moveTo(sz * 0.15, 0)
        ctx.bezierCurveTo(0, -sz * 0.7, -sz * 0.7, -sz * 1.7, -sz * 1.1, -sz * 1.5)
        ctx.bezierCurveTo(-sz * 1.3, -sz * 1.1, -sz * 0.9, -sz * 0.3, -sz * 0.4, 0)
        ctx.closePath(); ctx.fill()
        ctx.restore()

        // Right wing
        ctx.save(); ctx.rotate(-flap)
        ctx.fillStyle = `rgba(${cr},${cg},${cb},0.7)`
        ctx.beginPath()
        ctx.moveTo(sz * 0.15, 0)
        ctx.bezierCurveTo(0, sz * 0.7, -sz * 0.7, sz * 1.7, -sz * 1.1, sz * 1.5)
        ctx.bezierCurveTo(-sz * 1.3, sz * 1.1, -sz * 0.9, sz * 0.3, -sz * 0.4, 0)
        ctx.closePath(); ctx.fill()
        ctx.restore()

        // Body (teardrop)
        ctx.fillStyle = birdColor
        ctx.beginPath()
        ctx.moveTo(sz * 1.0, 0)
        ctx.bezierCurveTo(sz * 0.7, -sz * 0.32, sz * 0.15, -sz * 0.4, -sz * 0.3, -sz * 0.25)
        ctx.bezierCurveTo(-sz * 0.55, -sz * 0.12, -sz * 0.6, 0, -sz * 0.6, 0)
        ctx.bezierCurveTo(-sz * 0.6, 0, -sz * 0.55, sz * 0.12, -sz * 0.3, sz * 0.25)
        ctx.bezierCurveTo(sz * 0.15, sz * 0.4, sz * 0.7, sz * 0.32, sz * 1.0, 0)
        ctx.closePath(); ctx.fill()

        // Head
        ctx.fillStyle = birdColor
        ctx.beginPath()
        ctx.arc(sz * 0.8, 0, sz * 0.24, 0, Math.PI * 2); ctx.fill()

        // Eye
        ctx.fillStyle = '#fff'
        ctx.beginPath(); ctx.arc(sz * 0.88, -sz * 0.06, sz * 0.06, 0, Math.PI * 2); ctx.fill()
        ctx.fillStyle = '#111'
        ctx.beginPath(); ctx.arc(sz * 0.9, -sz * 0.06, sz * 0.03, 0, Math.PI * 2); ctx.fill()

        // Beak
        ctx.fillStyle = '#f59e0b'
        ctx.beginPath()
        ctx.moveTo(sz * 1.0, 0)
        ctx.lineTo(sz * 1.25, -sz * 0.03)
        ctx.lineTo(sz * 1.25, sz * 0.03)
        ctx.closePath(); ctx.fill()

        // Tail fan
        ctx.fillStyle = `rgba(${cr},${cg},${cb},0.55)`
        ctx.beginPath()
        ctx.moveTo(-sz * 0.5, 0)
        ctx.lineTo(-sz * 1.3, -sz * 0.45)
        ctx.quadraticCurveTo(-sz * 1.5, 0, -sz * 1.3, sz * 0.45)
        ctx.closePath(); ctx.fill()

        ctx.restore()

        // Finished indicator
        if (p.finished) {
          ctx.strokeStyle = '#22c55e'
          ctx.lineWidth = 2 * sizeZoom
          ctx.beginPath(); ctx.arc(px, py, 10 * sizeZoom, 0, Math.PI * 2); ctx.stroke()
        }
      }

      // Label
      const label = p.customId || ('#' + p.id)
      ctx.fillStyle = p.lost ? '#dc3545' : (isRed ? '#dc3545' : '#999')
      ctx.font = `${10 * sizeZoom}px Consolas, monospace`
      ctx.textAlign = 'center'; ctx.textBaseline = 'bottom'
      ctx.fillText(label, px, py - (isRed ? 12 : 7) * sizeZoom)

      // Rank badge for finished pigeons (top 3)
      if (p.finished && p.rank > 0 && p.rank <= 3) {
        const medals = ['', '\u{1F947}', '\u{1F948}', '\u{1F949}']
        ctx.font = `${14 * sizeZoom}px sans-serif`
        ctx.textAlign = 'center'; ctx.textBaseline = 'top'
        ctx.fillText(medals[p.rank], px, py + 6 * sizeZoom)
      }
    }
  }

  animFrame = requestAnimationFrame(renderCanvas)
}

function initCanvasEvents() {
  const canvas = canvasEl.value
  if (!canvas) return

  canvas.addEventListener('mousedown', (e) => {
    if (props.mapMode) return
    isDragging.value = true; dragStartX = e.clientX; dragStartY = e.clientY
    panStartX = panX; panStartY = panY
  })
  canvas.addEventListener('mousemove', (e) => {
    if (props.mapMode) return
    if (!isDragging.value) return
    panX = panStartX + (e.clientX - dragStartX)
    panY = panStartY + (e.clientY - dragStartY)
  })
  canvas.addEventListener('mouseup', () => { isDragging.value = false })
  canvas.addEventListener('mouseleave', () => { isDragging.value = false })

  canvas.addEventListener('wheel', (e) => {
    if (props.mapMode) return
    e.preventDefault()
    const factor = e.deltaY < 0 ? 1.1 : 0.9
    const mx = e.clientX, my = e.clientY
    const newZoom = Math.max(0.2, Math.min(10, zoom * factor))
    panX = mx - (mx - panX) * (newZoom / zoom)
    panY = my - (my - panY) * (newZoom / zoom)
    zoom = newZoom
  }, { passive: false })

  canvas.addEventListener('touchstart', (e) => {
    if (props.mapMode) return
    if (e.touches.length === 1) {
      isDragging.value = true; dragStartX = e.touches[0].clientX; dragStartY = e.touches[0].clientY
      panStartX = panX; panStartY = panY
    } else if (e.touches.length === 2) {
      isDragging.value = false
      const dx = e.touches[1].clientX - e.touches[0].clientX
      const dy = e.touches[1].clientY - e.touches[0].clientY
      lastTouchDist = Math.sqrt(dx * dx + dy * dy)
    }
  }, { passive: true })

  canvas.addEventListener('touchmove', (e) => {
    if (props.mapMode) return
    e.preventDefault()
    if (e.touches.length === 1 && isDragging.value) {
      panX = panStartX + (e.touches[0].clientX - dragStartX)
      panY = panStartY + (e.touches[0].clientY - dragStartY)
    } else if (e.touches.length === 2) {
      const dx = e.touches[1].clientX - e.touches[0].clientX
      const dy = e.touches[1].clientY - e.touches[0].clientY
      const dist = Math.sqrt(dx * dx + dy * dy)
      if (lastTouchDist > 0) {
        const factor = dist / lastTouchDist
        const cx = (e.touches[0].clientX + e.touches[1].clientX) / 2
        const cy = (e.touches[0].clientY + e.touches[1].clientY) / 2
        const newZoom = Math.max(0.2, Math.min(10, zoom * factor))
        panX = cx - (cx - panX) * (newZoom / zoom)
        panY = cy - (cy - panY) * (newZoom / zoom)
        zoom = newZoom
      }
      lastTouchDist = dist
    }
  }, { passive: false })

  canvas.addEventListener('touchend', () => { isDragging.value = false; lastTouchDist = 0 })
}

onMounted(() => {
  const canvas = canvasEl.value
  if (!canvas) return
  ctx = canvas.getContext('2d')
  resizeCanvas()
  window.addEventListener('resize', resizeCanvas)
  initCanvasEvents()
  renderCanvas()
})

onUnmounted(() => {
  window.removeEventListener('resize', resizeCanvas)
  if (animFrame) cancelAnimationFrame(animFrame)
})
</script>

<style scoped>
.race-canvas {
  display: block;
  width: 100%;
  height: 100%;
  position: fixed;
  top: 0;
  left: 0;
  cursor: grab;
  z-index: 1;
}
.race-canvas.grabbing {
  cursor: grabbing;
}
.race-canvas.map-mode {
  pointer-events: none;
  z-index: 1;
}
</style>
