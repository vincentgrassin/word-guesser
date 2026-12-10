<script setup lang="ts">
import { computed, nextTick, onUnmounted, ref, watch } from 'vue'
import WordCard from '@/components/game/WordCard.vue'
import { CARD_GAP, HEAT_LABELS, cardGap, closeness, heatColor, heatOf } from '@/game/heat'
import type { PathRow } from '@/game/path'

// One round of the path: my card, the heat between the two words, the partner's card.
// `live`: the latest revealed round, the only one that pulses.
const { row, live, isCurrent } = defineProps<{
  row: PathRow
  live: boolean
  isCurrent: boolean
}>()

const emit = defineEmits<{ fused: [card: HTMLElement] }>()

const heat = computed(() => heatOf(row.score))
const levelClass = computed(() => (row.isFusion ? 'lvl-fusion' : `lvl-${heat.value.level}`))
const heatTone = computed(() => (row.isFusion ? 'var(--color-gold)' : heatColor(heat.value.level)))
const gap = computed(() => {
  if (row.isFusion) return CARD_GAP.min
  return row.isComplete ? cardGap(row.score) : CARD_GAP.max
})
const gaugeEmpty = computed(() =>
  typeof row.score === 'number' ? (1 - closeness(row.score)) * 100 : 100,
)

// The heat label pops when the round is revealed on screen, not on page load
const justRevealed = ref(false)
let revealTimer: ReturnType<typeof setTimeout> | undefined
watch(
  () => row.isComplete,
  (isComplete, wasComplete) => {
    if (!isComplete || wasComplete !== false) return
    justRevealed.value = true
    clearTimeout(revealTimer)
    revealTimer = setTimeout(() => (justRevealed.value = false), 700)
  },
)
// Fusion: after the partner's card flips, both cards slide together and merge
// into one gold card. Already merged when the page loads on a won game.
const FLIP_MS = 430
const MERGE_MS = 430
const rowEl = ref<HTMLElement>()
const fusedEl = ref<HTMLElement>()
const fusion = ref<'none' | 'merging' | 'fused'>(row.isFusion ? 'fused' : 'none')
const fusionTimers: ReturnType<typeof setTimeout>[] = []
const reducedMotion = () =>
  typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches

const merge = () => {
  const el = rowEl.value
  if (el) {
    const box = el.getBoundingClientRect()
    const center = box.left + box.width / 2
    el.querySelectorAll<HTMLElement>('.slot').forEach((slot) => {
      const slotBox = slot.getBoundingClientRect()
      slot.style.setProperty('--dx', `${center - (slotBox.left + slotBox.width / 2)}px`)
    })
  }
  fusion.value = 'merging'
  fusionTimers.push(
    setTimeout(async () => {
      fusion.value = 'fused'
      await nextTick()
      if (fusedEl.value) emit('fused', fusedEl.value)
    }, MERGE_MS),
  )
}

watch(
  () => row.isFusion,
  (isFusion, wasFusion) => {
    if (!isFusion || wasFusion !== false) return
    fusionTimers.push(setTimeout(merge, reducedMotion() ? 0 : FLIP_MS))
  },
)
onUnmounted(() => {
  clearTimeout(revealTimer)
  fusionTimers.forEach(clearTimeout)
})
</script>

<template>
  <li
    ref="rowEl"
    data-row
    :class="[
      'row',
      levelClass,
      {
        complete: row.isComplete,
        live,
        'just-revealed': justRevealed,
        merging: fusion !== 'none',
        'is-fused': fusion === 'fused',
      },
    ]"
    :style="{ '--gap': `${gap}px`, '--heat': heatTone }"
  >
    <div class="slot" data-side="me">
      <WordCard :seat="row.me" side="me" :revealed="true" :is-current="isCurrent" />
    </div>
    <div class="link">
      <template v-if="row.isComplete && heat.level !== 'none'">
        <div v-if="heat.degrees !== null" class="gauge" aria-hidden="true">
          <div class="gauge-mask" :style="{ width: `${gaugeEmpty}%` }"></div>
        </div>
        <p class="label">
          <span class="level">{{ HEAT_LABELS[heat.level] }}</span>
          <span class="detail">{{
            heat.degrees !== null ? `${heat.degrees}°` : 'Mot inconnu'
          }}</span>
        </p>
      </template>
      <p v-else-if="!row.isComplete" class="label">
        <span class="detail round">Round {{ row.index + 1 }}</span>
      </p>
    </div>
    <div class="slot" data-side="partner">
      <WordCard
        :seat="row.partner"
        side="partner"
        :revealed="row.isComplete"
        :is-current="isCurrent"
      />
    </div>
    <div v-if="fusion === 'fused'" ref="fusedEl" class="fused" data-fused>
      <span class="fused-tag fused-tag-me">Toi</span>
      <span class="fused-tag fused-tag-partner">{{ row.partner?.user.userName }}</span>
      {{ row.me.word }}
    </div>
  </li>
</template>

<style scoped>
/* The gap between the cards encodes the heat: cold rows sit far apart, hot rows close in.
   Card width stays the same whatever the gap, so the cards slide. */
.row {
  --gap: 140px;
  --card-width: calc((100% - 140px - 16px) / 2);
  position: relative;
  z-index: 1;
  display: grid;
  grid-template-columns: var(--card-width) var(--gap) var(--card-width);
  justify-content: center;
  align-items: stretch;
  gap: 8px;
  width: 100%;
  max-width: 560px;
  margin-inline: auto;
  transition: grid-template-columns 0.65s cubic-bezier(0.3, 1.25, 0.5, 1);
}
.slot {
  min-width: 0;
  perspective: 700px;
  display: grid;
}
.link {
  align-self: center;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 6px;
  min-width: 0;
}
.gauge {
  position: relative;
  width: 100%;
  height: 16px;
  overflow: hidden;
  border: 3px solid var(--color-ink);
  box-shadow: 2px 2px 0 var(--color-ink);
  background: linear-gradient(
    90deg,
    var(--color-heat-low) 0%,
    var(--color-heat-medium) 43%,
    var(--color-heat-high) 60%,
    var(--color-heat-extreme) 83%,
    var(--color-heat-extreme) 100%
  );
}
.gauge-mask {
  position: absolute;
  inset: 0 0 0 auto;
  background: white;
  border-left: 2px solid var(--color-ink);
  transition: width 0.6s cubic-bezier(0.2, 0.9, 0.3, 1.25);
}
.label {
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
  line-height: 1.15;
  white-space: nowrap;
  color: var(--color-ink);
}
.level {
  font-family: var(--font-display);
  font-weight: 800;
  font-size: 0.98rem;
}
.detail {
  font-size: 0.72rem;
  font-weight: 600;
  color: var(--color-muted);
  font-variant-numeric: tabular-nums;
}
.round {
  text-transform: uppercase;
  letter-spacing: 0.06em;
}
.just-revealed .label {
  animation: pop 0.38s cubic-bezier(0.2, 1.8, 0.4, 1);
}

/* Revealed rows keep their heat colour as the card shadow */
.row.complete :deep(.card:not(.hole)) {
  box-shadow: 4px 4px 0 var(--heat);
}

/* Heartbeat: only the latest revealed round pulses, faster as it gets hotter */
.row.live.lvl-medium {
  --beat: 1.5s;
}
.row.live.lvl-high {
  --beat: 0.95s;
}
.row.live.lvl-extreme {
  --beat: 0.6s;
}
.row.live:is(.lvl-medium, .lvl-high) .slot {
  animation: beat var(--beat) ease-in-out infinite;
}
.row.live.lvl-extreme .slot {
  animation: beat-hot var(--beat) ease-in-out infinite;
}
.row.live:is(.lvl-medium, .lvl-high, .lvl-extreme) :deep(.card) {
  animation: glow var(--beat) ease-in-out infinite;
}
.row.live:is(.lvl-medium, .lvl-high, .lvl-extreme) .gauge {
  animation: glow-gauge var(--beat) ease-in-out infinite;
}

/* Fusion: the cards slide to the centre with a little run-up, then a gold card replaces them */
.row.merging .slot {
  transform: translateX(var(--dx, 0)) scale(0.9);
  transition: transform 0.42s cubic-bezier(0.55, -0.4, 0.75, 1);
}
.row.merging .link {
  opacity: 0;
  transform: scale(0.3);
  transition:
    opacity 0.25s,
    transform 0.3s;
}
.row.is-fused .slot {
  opacity: 0;
  transition: opacity 0.12s;
}
.fused {
  position: absolute;
  left: 50%;
  top: 50%;
  z-index: 2;
  transform: translate(-50%, -50%);
  padding: 16px 26px;
  white-space: nowrap;
  background: var(--color-gold);
  color: var(--color-ink);
  border: 3px solid var(--color-ink);
  font-family: var(--font-display);
  font-weight: 800;
  font-size: clamp(1.5rem, 7vw, 2rem);
  line-height: 1;
  animation:
    fuse 0.6s cubic-bezier(0.2, 1.7, 0.4, 1) both,
    glow-gold 1.4s ease-in-out 0.6s infinite;
}
.fused-tag {
  position: absolute;
  top: -12px;
  padding: 0 6px;
  border: 2px solid var(--color-ink);
  font-family: Inter, system-ui, sans-serif;
  font-size: 10px;
  font-weight: 700;
  line-height: 1.6;
  letter-spacing: 0.07em;
  text-transform: uppercase;
}
.fused-tag-me {
  left: 8px;
  background: var(--color-me);
}
.fused-tag-partner {
  right: 8px;
  background: var(--color-partner);
}
@keyframes fuse {
  from {
    transform: translate(-50%, -50%) scale(0.3) rotate(-8deg);
    opacity: 0;
  }
  to {
    transform: translate(-50%, -50%) scale(1) rotate(0);
    opacity: 1;
  }
}
@keyframes glow-gold {
  0%,
  100% {
    box-shadow:
      6px 6px 0 var(--color-ink),
      0 0 0 0 transparent;
  }
  50% {
    box-shadow:
      6px 6px 0 var(--color-ink),
      0 0 0 12px color-mix(in srgb, var(--color-gold) 45%, transparent);
  }
}

@keyframes pop {
  from {
    transform: scale(0.4);
    opacity: 0;
  }
  to {
    transform: scale(1);
    opacity: 1;
  }
}
@keyframes beat {
  0%,
  50%,
  100% {
    transform: scale(1);
  }
  12% {
    transform: scale(1.05);
  }
  24% {
    transform: scale(1);
  }
  36% {
    transform: scale(1.03);
  }
}
@keyframes beat-hot {
  0%,
  50%,
  100% {
    transform: scale(1) rotate(0);
  }
  12% {
    transform: scale(1.07) rotate(-1.4deg);
  }
  24% {
    transform: scale(1) rotate(0.9deg);
  }
  36% {
    transform: scale(1.04) rotate(-0.6deg);
  }
}
@keyframes glow {
  0%,
  50%,
  100% {
    box-shadow:
      4px 4px 0 var(--heat),
      0 0 0 0 transparent;
  }
  12% {
    box-shadow:
      4px 4px 0 var(--heat),
      0 0 0 8px color-mix(in srgb, var(--heat) 55%, transparent);
  }
}
@keyframes glow-gauge {
  0%,
  50%,
  100% {
    box-shadow:
      2px 2px 0 var(--color-ink),
      0 0 0 0 transparent;
  }
  12% {
    box-shadow:
      2px 2px 0 var(--color-ink),
      0 0 0 6px color-mix(in srgb, var(--heat) 50%, transparent);
  }
}
</style>
