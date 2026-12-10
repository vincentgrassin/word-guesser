<script setup lang="ts">
import { computed, onUnmounted, ref, watch } from 'vue'
import type { Seat } from '@/game/path'

// One player's card in a row of the path. The partner's card stays face down
// until the round is complete, then flips.
const { seat, side, revealed, isCurrent } = defineProps<{
  seat?: Seat
  side: 'me' | 'partner'
  revealed: boolean
  isCurrent: boolean
}>()

const name = computed(() => (side === 'me' ? 'Toi' : (seat?.user.userName ?? '')))

const holeText = computed(() => {
  if (side === 'me') return isCurrent ? 'À toi…' : '—'
  return seat ? `${seat.user.userName} réfléchit…` : 'En attente…'
})

// Plays the arrival animation only when the card is played while on screen,
// not for cards already played when the page loads.
const justArrived = ref(false)
let arrivalTimer: ReturnType<typeof setTimeout> | undefined
watch(
  () => seat?.played,
  (played, wasPlayed) => {
    if (!played || wasPlayed !== false) return
    justArrived.value = true
    clearTimeout(arrivalTimer)
    arrivalTimer = setTimeout(() => (justArrived.value = false), 600)
  },
)
onUnmounted(() => clearTimeout(arrivalTimer))
</script>

<template>
  <div :class="['word-card', justArrived && (side === 'me' ? 'rise' : 'drop')]">
    <div v-if="!seat?.played" class="card hole" data-hole>
      <span>{{ holeText }}</span>
    </div>
    <div v-else-if="side === 'me'" class="card">
      <span class="tag tag-me">{{ name }}</span>
      <span class="word">{{ seat.word }}</span>
    </div>
    <div v-else :class="['flip', { turned: revealed }]">
      <div class="card back" :aria-hidden="revealed">
        <span class="tag tag-partner">{{ name }}</span>
        <span class="played">a joué ✓</span>
      </div>
      <div class="card front" :aria-hidden="!revealed">
        <span class="tag tag-partner">{{ name }}</span>
        <span class="word">{{ revealed ? seat.word : '' }}</span>
      </div>
    </div>
  </div>
</template>

<style scoped>
.word-card {
  display: grid;
  height: 100%;
}
.card {
  position: relative;
  min-height: 64px;
  height: 100%;
  display: grid;
  place-items: center;
  padding: 14px 10px 10px;
  text-align: center;
  background: white;
  color: var(--color-ink);
  border: 3px solid var(--color-ink);
  box-shadow: 4px 4px 0 var(--color-ink);
  font-family: var(--font-display);
  font-weight: 800;
  font-size: clamp(1rem, 4.4vw, 1.3rem);
  line-height: 1.1;
  overflow-wrap: anywhere;
}
.card.hole {
  background: transparent;
  box-shadow: none;
  color: var(--color-muted);
  border-style: dashed;
  border-color: color-mix(in srgb, var(--color-ink) 40%, transparent);
  font-family: inherit;
  font-weight: 600;
  font-size: 0.82rem;
}
.tag {
  position: absolute;
  top: -12px;
  left: 8px;
  max-width: calc(100% - 16px);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  padding: 0 6px;
  border: 2px solid var(--color-ink);
  font-family: Inter, system-ui, sans-serif;
  font-size: 10px;
  font-weight: 700;
  line-height: 1.6;
  letter-spacing: 0.07em;
  text-transform: uppercase;
  color: var(--color-ink);
}
.tag-me {
  background: var(--color-me);
}
.tag-partner {
  background: var(--color-partner);
}
.flip {
  display: grid;
  height: 100%;
  transform-style: preserve-3d;
  transition: transform 0.45s cubic-bezier(0.3, 1.35, 0.5, 1);
}
.flip > .card {
  grid-area: 1 / 1;
  backface-visibility: hidden;
  -webkit-backface-visibility: hidden;
}
.flip .front,
.flip.turned {
  transform: rotateY(180deg);
}
.card.back {
  background-color: var(--color-partner);
  background-image: radial-gradient(
    color-mix(in srgb, var(--color-ink) 22%, transparent) 18%,
    transparent 19%
  );
  background-size: 9px 9px;
}
.played {
  background: white;
  border: 2px solid var(--color-ink);
  padding: 0 8px;
  font-family: Inter, system-ui, sans-serif;
  font-size: 0.78rem;
  font-weight: 700;
}
.rise {
  animation: rise 0.42s cubic-bezier(0.2, 1.4, 0.4, 1);
}
.drop {
  animation: drop 0.45s cubic-bezier(0.2, 1.6, 0.4, 1);
}
@keyframes rise {
  from {
    transform: translateY(46px) scale(0.9);
    opacity: 0;
  }
  70% {
    transform: translateY(-4px) scale(1.03);
    opacity: 1;
  }
  to {
    transform: none;
  }
}
@keyframes drop {
  from {
    transform: translateY(-18px) scale(0.88);
    opacity: 0;
  }
  60% {
    transform: translateY(3px) scale(1.04);
    opacity: 1;
  }
  to {
    transform: none;
  }
}
</style>
