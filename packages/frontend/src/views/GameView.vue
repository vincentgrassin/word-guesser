<script setup lang="ts">
import { findGame, isPlayerInGame } from '@word-guesser/shared'
import { computed, onUnmounted, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import ConfettiBurst from '@/components/game/ConfettiBurst.vue'
import EndScreen from '@/components/game/EndScreen.vue'
import GameHeader from '@/components/game/GameHeader.vue'
import GamePath from '@/components/game/GamePath.vue'
import WordComposer from '@/components/game/WordComposer.vue'
import { endSummary } from '@/game/end'
import { heatColor, heatOf, type HeatLevel } from '@/game/heat'
import { pathRows, teamOf } from '@/game/path'
import { useGameTimer } from '@/hooks/useGameTimer'
import { useUserConnect } from '@/hooks/useUserConnect'
import router from '@/router'
import { useGamesStore } from '@/stores/useGamesStore'
import ErrorView from '@/views/ErrorView.vue'

const { id } = defineProps<{ id: string }>()

const { joinGame, playRound, state } = useGamesStore()
const route = useRoute()
useUserConnect(() => {
  const gameId = route.params.id as string
  const game = findGame(gameId, state.games)
  if (!isPlayerInGame(state.user.userId, game)) {
    joinGame(gameId)
  }
})
const game = computed(() => findGame(id, state.games))
watch(
  () => game.value?.gameId,
  (newGameId) => {
    if (!newGameId) {
      router.push('/404')
      return
    }
    const game = findGame(newGameId, state.games)
    if (!isPlayerInGame(state.user.userId, game)) {
      joinGame(newGameId)
    }
  },
)

// Display only: the server ends the game when time runs out (END_GAME)
const { gameTimer } = useGameTimer(game)

const rows = computed(() => (game.value ? pathRows(game.value, state.user.userId) : []))
const currentRow = computed(() => {
  const last = rows.value[rows.value.length - 1]
  return last && !last.isComplete ? last : undefined
})
const partnerName = computed(
  () => (game.value && teamOf(game.value, state.user.userId).partner?.userName) ?? 'ton partenaire',
)
const isOver = computed(() => ['win', 'loss'].includes(game.value?.settings.status ?? ''))
const isWaitingForPartner = computed(() => game.value?.settings.status === 'opened')

const canPlay = computed(
  () =>
    game.value?.settings.status === 'started' && !!currentRow.value && !currentRow.value.me.played,
)

const composerStatus = computed((): { text: string; kind: 'info' | 'go' } => {
  if (isWaitingForPartner.value) return { text: "En attente d'un partenaire…", kind: 'info' }
  const row = currentRow.value
  if (!row) return { text: '', kind: 'info' }
  if (row.me.played) return { text: `En attente de ${partnerName.value}…`, kind: 'info' }
  if (row.partner?.played) return { text: `${partnerName.value} a joué ✓ À toi !`, kind: 'go' }
  return { text: `${partnerName.value} réfléchit…`, kind: 'info' }
})

// The screen takes a tint of the latest heat, stronger when hotter, gold after a fusion
const TINT: Partial<Record<HeatLevel, string>> = { medium: '22%', high: '30%', extreme: '38%' }
const isFused = ref(false)
const tint = computed(() => {
  const wonOnLoad = isEndVisible.value && rows.value[rows.value.length - 1]?.isFusion
  if (isFused.value || wonOnLoad) return { '--tint': 'var(--color-gold)', '--tint-amount': '44%' }
  const revealed = rows.value.filter((row) => row.isComplete && !row.isFusion)
  const latest = revealed[revealed.length - 1]
  if (!latest) return {}
  const level = heatOf(latest.score).level
  return { '--tint': heatColor(level), '--tint-amount': TINT[level] ?? '0%' }
})

const submitWord = (word: string) => {
  if (game.value) playRound(game.value.gameId, word)
}

// ---- End of the game ----
// Ended while on screen: a win lets the fusion play first, a loss shows the end soon.
// Already ended when the page loads: the end screen shows at once.
const END_DELAY = { afterFusion: 1700, fusionFallback: 2600, loss: 600 }
const summary = computed(() => game.value && endSummary(game.value, state.user.userId))
const isEndVisible = ref(false)
let endTimer: ReturnType<typeof setTimeout> | undefined
const showEndIn = (ms: number) => {
  clearTimeout(endTimer)
  endTimer = setTimeout(() => (isEndVisible.value = true), ms)
}
watch(
  () => game.value?.settings.status,
  (status, previous) => {
    if (status !== 'win' && status !== 'loss') {
      isEndVisible.value = false
      return
    }
    if (previous !== 'started') isEndVisible.value = true
    else showEndIn(status === 'win' ? END_DELAY.fusionFallback : END_DELAY.loss)
  },
  { immediate: true },
)

const screen = ref<HTMLElement>()
const confetti = ref<InstanceType<typeof ConfettiBurst>>()
const impact = ref(false)
let impactTimer: ReturnType<typeof setTimeout> | undefined
const onFused = (card: HTMLElement) => {
  isFused.value = true
  impact.value = true
  clearTimeout(impactTimer)
  impactTimer = setTimeout(() => (impact.value = false), 560)
  const screenBox = screen.value?.getBoundingClientRect()
  const cardBox = card.getBoundingClientRect()
  if (screenBox) {
    confetti.value?.burst(
      cardBox.left - screenBox.left + cardBox.width / 2,
      cardBox.top - screenBox.top + cardBox.height / 2,
    )
  }
  if (!isEndVisible.value) showEndIn(END_DELAY.afterFusion)
}
onUnmounted(() => {
  clearTimeout(endTimer)
  clearTimeout(impactTimer)
})
</script>

<template>
  <main
    v-if="!!game"
    ref="screen"
    :class="['game-screen relative flex h-dvh flex-col overflow-hidden', { impact }]"
    :style="tint"
  >
    <GameHeader :game="game" :round-number="rows.length" :time-left="gameTimer" />
    <GamePath
      :rows="rows"
      :waiting-for-partner="isWaitingForPartner"
      class="flex-1"
      @fused="onFused"
    />
    <WordComposer
      v-if="!isEndVisible"
      :disabled="!canPlay || isOver"
      :status="composerStatus"
      :server-error="state.serverError"
      @submit="submitWord"
      @clear-error="state.serverError = null"
    />
    <EndScreen v-if="isEndVisible && summary" :summary="summary" :partner-name="partnerName" />
    <ConfettiBurst ref="confetti" />
  </main>
  <ErrorView v-else />
</template>

<style scoped>
.game-screen {
  --tint: var(--color-background);
  --tint-amount: 0%;
  background-color: color-mix(in srgb, var(--tint) var(--tint-amount), var(--color-background));
  background-image: radial-gradient(var(--color-primary) 10%, transparent 10%);
  background-size: 15px 15px;
  transition: background-color 0.9s ease;
}
/* Fusion impact: a white flash and a small shake of the whole screen */
.game-screen::before {
  content: '';
  position: absolute;
  inset: 0;
  z-index: 35;
  background: white;
  opacity: 0;
  pointer-events: none;
}
.impact {
  animation: shake 0.42s ease-out;
}
.impact::before {
  animation: flash 0.55s ease-out;
}
@keyframes flash {
  from {
    opacity: 0.85;
  }
  to {
    opacity: 0;
  }
}
@keyframes shake {
  0%,
  100% {
    transform: none;
  }
  20% {
    transform: translate(-5px, 2px);
  }
  40% {
    transform: translate(5px, -2px);
  }
  60% {
    transform: translate(-3px, 1px);
  }
  80% {
    transform: translate(2px, 0);
  }
}
</style>
