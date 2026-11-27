<script setup lang="ts">
import { onUnmounted, ref } from 'vue'

// A canvas over its positioned parent: burst(x, y) throws confetti in the heat colours
// from that point (coordinates relative to the parent).
const canvas = ref<HTMLCanvasElement>()
const COLOURS = [
  '--color-heat-low',
  '--color-heat-medium',
  '--color-heat-high',
  '--color-heat-extreme',
  '--color-gold',
  '--color-gold',
  '--color-me',
  '--color-partner',
]
const DURATION_MS = 4500

let frame = 0

const burst = (x: number, y: number) => {
  const el = canvas.value
  // Nothing to draw on when the canvas has no size (not displayed)
  if (!el || !el.clientWidth || typeof requestAnimationFrame !== 'function') return
  const context = el.getContext('2d')
  if (!context) return

  const ratio = window.devicePixelRatio || 1
  const width = el.clientWidth
  const height = el.clientHeight
  el.width = width * ratio
  el.height = height * ratio
  context.setTransform(ratio, 0, 0, ratio, 0, 0)

  const styles = getComputedStyle(document.documentElement)
  const colours = COLOURS.map((name) => styles.getPropertyValue(name).trim())
  const edge = styles.getPropertyValue('--color-ink').trim()
  const fewer = matchMedia('(prefers-reduced-motion: reduce)').matches
  const pieces = Array.from({ length: fewer ? 20 : 150 }, () => ({
    x,
    y,
    vx: (Math.random() - 0.5) * 15,
    vy: -Math.random() * 13 - 4,
    w: 7 + Math.random() * 7,
    h: 5 + Math.random() * 5,
    angle: Math.random() * 6.3,
    spin: (Math.random() - 0.5) * 0.4,
    colour: colours[Math.floor(Math.random() * colours.length)],
  }))

  cancelAnimationFrame(frame)
  const start = performance.now()
  const draw = (now: number) => {
    context.clearRect(0, 0, width, height)
    let alive = 0
    for (const p of pieces) {
      p.vy += 0.38
      p.vx *= 0.985
      p.x += p.vx
      p.y += p.vy
      p.angle += p.spin
      if (p.y > height + 20) continue
      alive++
      context.save()
      context.translate(p.x, p.y)
      context.rotate(p.angle)
      context.fillStyle = p.colour
      context.fillRect(-p.w / 2, -p.h / 2, p.w, p.h)
      context.lineWidth = 1.5
      context.strokeStyle = edge
      context.strokeRect(-p.w / 2, -p.h / 2, p.w, p.h)
      context.restore()
    }
    if (alive && now - start < DURATION_MS) frame = requestAnimationFrame(draw)
    else context.clearRect(0, 0, width, height)
  }
  frame = requestAnimationFrame(draw)
}

onUnmounted(() => {
  if (typeof cancelAnimationFrame === 'function') cancelAnimationFrame(frame)
})

defineExpose({ burst })
</script>

<template>
  <canvas
    ref="canvas"
    class="pointer-events-none absolute inset-0 z-40 h-full w-full"
    aria-hidden="true"
  ></canvas>
</template>
