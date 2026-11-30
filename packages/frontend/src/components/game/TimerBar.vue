<script setup lang="ts">
import type { TimerStage } from '@/game/timer'

// Full-width bar at the top of the game screen that shrinks with the time left.
const { timeLeft, duration, stage } = defineProps<{
  timeLeft: number
  duration: number
  stage: TimerStage
}>()
</script>

<template>
  <div class="timer" aria-hidden="true">
    <div
      :class="['fill', stage]"
      :style="{ width: `${duration ? Math.max(0, Math.min(1, timeLeft / duration)) * 100 : 100}%` }"
    ></div>
  </div>
</template>

<style scoped>
.timer {
  position: relative;
  z-index: 20;
  height: 10px;
  background: var(--color-light);
  border-bottom: 3px solid var(--color-ink);
}
.fill {
  height: 100%;
  background: var(--color-heat-low);
  transition:
    width 1s linear,
    background-color 0.4s;
}
.fill.warn {
  background: var(--color-heat-high);
  animation: flare 1.2s ease-in-out infinite;
}
.fill.danger {
  background: var(--color-heat-extreme);
  animation:
    flare 1s ease-in-out infinite,
    jitter 0.12s linear infinite;
}
.fill.hurry {
  background: var(--color-heat-extreme);
  animation:
    flare 0.5s ease-in-out infinite,
    jitter 0.12s linear infinite;
}
@keyframes flare {
  0%,
  50%,
  100% {
    filter: none;
  }
  15% {
    filter: brightness(1.2) saturate(1.4);
  }
}
@keyframes jitter {
  0%,
  100% {
    transform: translateX(0);
  }
  50% {
    transform: translateX(-3px);
  }
}
</style>
