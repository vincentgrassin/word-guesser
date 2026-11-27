<script setup lang="ts">
import { findGame, isPlayerInGame } from '@word-guesser/shared'
import { computed, watch } from 'vue'
import { useRoute } from 'vue-router'
import GameHeader from '@/components/game/GameHeader.vue'
import GamePath from '@/components/game/GamePath.vue'
import WordComposer from '@/components/game/WordComposer.vue'
import BaseIcon from '@/components/ui/BaseIcon.vue'
import BaseLink from '@/components/ui/BaseLink.vue'
import BaseModal from '@/components/ui/BaseModal.vue'
import { heatColor, heatOf, type HeatLevel } from '@/game/heat'
import { pathRows, teamOf } from '@/game/path'
import { useGameTimer } from '@/hooks/useGameTimer'
import { useUserConnect } from '@/hooks/useUserConnect'
import router from '@/router'
import { useGamesStore } from '@/stores/useGamesStore'
import { computeGameStatusIcon } from '@/utils/helpers'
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

// The screen takes a tint of the latest heat, stronger when hotter
const TINT: Partial<Record<HeatLevel, string>> = { medium: '22%', high: '30%', extreme: '38%' }
const tint = computed(() => {
  const revealed = rows.value.filter((row) => row.isComplete)
  const latest = revealed[revealed.length - 1]
  if (!latest) return {}
  const level = heatOf(latest.score).level
  return { '--tint': heatColor(level), '--tint-amount': TINT[level] ?? '0%' }
})

const submitWord = (word: string) => {
  if (game.value) playRound(game.value.gameId, word)
}
</script>

<template>
  <main v-if="!!game" class="game-screen flex h-dvh flex-col" :style="tint">
    <GameHeader :game="game" :round-number="rows.length" :time-left="gameTimer" />
    <GamePath :rows="rows" :waiting-for-partner="isWaitingForPartner" class="flex-1" />
    <WordComposer
      v-if="!isOver"
      :disabled="!canPlay"
      :status="composerStatus"
      :server-error="state.serverError"
      @submit="submitWord"
      @clear-error="state.serverError = null"
    />
    <BaseModal :isOpen="isOver" title="C'est fini">
      <div class="flex flex-col items-center py-4">
        <BaseIcon :name="computeGameStatusIcon(game.settings.status)" height="64px" width="64px" />
        <p class="text-2xl font-bold text-text">
          {{ game.settings.status === 'win' ? 'Tu as gagné' : 'Tu as perdu' }}
        </p>
        <div class="my-4">
          <BaseLink to="/">Retour à l'accueil</BaseLink>
        </div>
      </div>
    </BaseModal>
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
</style>
