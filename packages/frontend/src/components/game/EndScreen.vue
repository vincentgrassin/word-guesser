<script setup lang="ts">
import { computed } from 'vue'
import { RouterLink } from 'vue-router'
import type { EndSummary, RecapRow } from '@/game/end'
import { HEAT_LABELS, heatColor } from '@/game/heat'
import { formatDuration } from '@/utils/helpers'

// Slides up over the game screen when the game ends.
const { summary, partnerName } = defineProps<{ summary: EndSummary; partnerName: string }>()

const isWin = computed(() => summary.outcome === 'win')

const labelOf = (row: RecapRow) =>
  row.level === 'fusion' ? 'Même mot' : HEAT_LABELS[row.level] || '–'
const colourOf = (row: RecapRow) =>
  row.level === 'fusion' ? 'var(--color-gold)' : heatColor(row.level)

const best = computed(() => {
  if (isWin.value) return 'Même mot'
  return summary.closest ? labelOf(summary.closest) : '–'
})
</script>

<template>
  <section class="end" aria-labelledby="end-title">
    <div class="mx-auto flex max-w-[420px] flex-col gap-5">
      <template v-if="isWin">
        <p class="eyebrow">Même mot au round {{ summary.rounds }}</p>
        <h2 id="end-title" class="big-word">{{ summary.sharedWord }}</h2>
        <p
          class="stars"
          :aria-label="`${summary.stars} étoile${summary.stars > 1 ? 's' : ''} sur 3`"
        >
          <span
            v-for="n in 3"
            :key="n"
            :class="['star', { off: n > summary.stars }]"
            :style="{ animationDelay: `${0.35 + n * 0.15}s` }"
            aria-hidden="true"
            >★</span
          >
        </p>
        <p class="sub">Toi et {{ partnerName }} avez pensé pareil.</p>
      </template>
      <template v-else>
        <p class="eyebrow">Temps écoulé</p>
        <h2 id="end-title" class="big-title">Pas cette fois</h2>
        <p class="sub">
          <template v-if="summary.closest">
            Au plus près avec <b>{{ summary.closest.myWord }}</b> et
            <b>{{ summary.closest.partnerWord }}</b> :
            {{ labelOf(summary.closest).toLowerCase() }} ({{ summary.closest.degrees }}°).
          </template>
          <template v-else>Aucun round terminé.</template>
        </p>
      </template>

      <dl class="grid grid-cols-3 gap-2">
        <div class="stat">
          <dt>Rounds</dt>
          <dd>{{ summary.rounds }}</dd>
        </div>
        <div class="stat">
          <dt>Temps</dt>
          <dd>{{ formatDuration(summary.timeUsed) }}</dd>
        </div>
        <div class="stat">
          <dt>Au mieux</dt>
          <dd>{{ best }}</dd>
        </div>
      </dl>

      <ol v-if="summary.recap.length" class="recap" aria-label="Chemin parcouru">
        <li v-for="(row, index) in summary.recap" :key="index">
          <span class="square" :style="{ background: colourOf(row) }" aria-hidden="true"></span>
          <span class="pair">{{
            row.level === 'fusion' ? row.myWord : `${row.myWord} · ${row.partnerWord}`
          }}</span>
          <span class="level">{{ labelOf(row) }}</span>
        </li>
      </ol>

      <div class="flex justify-center">
        <RouterLink to="/" class="home">Retour à l'accueil</RouterLink>
      </div>
    </div>
  </section>
</template>

<style scoped>
.end {
  position: absolute;
  inset: 0;
  z-index: 30;
  overflow-y: auto;
  padding: 28px 18px;
  background-color: var(--color-background);
  background-image: radial-gradient(var(--color-primary) 10%, transparent 10%);
  background-size: 15px 15px;
  color: var(--color-ink);
  animation: up 0.5s cubic-bezier(0.2, 1.15, 0.4, 1);
}
.eyebrow {
  text-align: center;
  font-size: 0.75rem;
  font-weight: 700;
  letter-spacing: 0.09em;
  text-transform: uppercase;
  color: var(--color-muted);
}
.big-word {
  align-self: center;
  margin: 6px 0;
  padding: 14px 24px;
  transform: rotate(-2deg);
  background: var(--color-gold);
  border: 3px solid var(--color-ink);
  font-family: var(--font-display);
  font-weight: 800;
  font-size: clamp(2.2rem, 10vw, 3.2rem);
  line-height: 1;
  overflow-wrap: anywhere;
  box-shadow: 6px 6px 0 var(--color-ink);
}
.big-title {
  text-align: center;
  font-family: var(--font-display);
  font-weight: 800;
  font-size: clamp(2rem, 9vw, 2.8rem);
  line-height: 1.05;
  text-wrap: balance;
}
.stars {
  display: flex;
  justify-content: center;
  gap: 6px;
}
.star {
  font-size: 2.6rem;
  line-height: 1;
  color: var(--color-gold);
  -webkit-text-stroke: 2px var(--color-ink);
  text-shadow: 3px 3px 0 var(--color-ink);
  animation: star-pop 0.45s cubic-bezier(0.2, 1.8, 0.4, 1) both;
}
.star.off {
  color: white;
  text-shadow: none;
}
.sub {
  text-align: center;
  text-wrap: balance;
}
.stat {
  padding: 8px 6px;
  text-align: center;
  background: white;
  border: 3px solid var(--color-ink);
  box-shadow: 3px 3px 0 var(--color-ink);
}
.stat dt {
  font-size: 0.68rem;
  font-weight: 600;
  letter-spacing: 0.07em;
  text-transform: uppercase;
  color: var(--color-muted);
}
.stat dd {
  font-family: var(--font-display);
  font-weight: 800;
  font-size: 1.3rem;
  line-height: 1.2;
  font-variant-numeric: tabular-nums;
}
.recap {
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 12px 14px;
  list-style: none;
  background: white;
  border: 3px solid var(--color-ink);
  box-shadow: 3px 3px 0 var(--color-ink);
}
.recap li {
  display: grid;
  grid-template-columns: 16px minmax(0, 1fr) auto;
  align-items: center;
  gap: 10px;
}
.square {
  width: 16px;
  height: 16px;
  border: 2px solid var(--color-ink);
}
.pair {
  font-family: var(--font-display);
  font-weight: 700;
  overflow-wrap: anywhere;
}
.level {
  font-size: 0.75rem;
  font-weight: 600;
  color: var(--color-muted);
}
.home {
  padding: 10px 16px;
  background: var(--color-primary);
  border: 3px solid var(--color-ink);
  box-shadow: 4px 4px 0 var(--color-ink);
  font-family: var(--font-display);
  font-weight: 800;
  transition: transform 0.08s;
}
.home:active {
  transform: translate(3px, 3px);
  box-shadow: 1px 1px 0 var(--color-ink);
}
@keyframes up {
  from {
    transform: translateY(100%);
  }
  to {
    transform: none;
  }
}
@keyframes star-pop {
  from {
    transform: scale(0) rotate(-30deg);
    opacity: 0;
  }
  to {
    transform: scale(1) rotate(0);
    opacity: 1;
  }
}
</style>
