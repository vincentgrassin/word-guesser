<script setup lang="ts">
import type { Game } from '@word-guesser/shared'
import { computed, ref } from 'vue'
import { useRouter } from 'vue-router'
import PlayerAvatar from '@/components/game/PlayerAvatar.vue'
import { teamOf } from '@/game/path'
import { useGamesStore } from '@/stores/useGamesStore'
import { formatDuration } from '@/utils/helpers'

const { game, roundNumber, timeLeft } = defineProps<{
  game: Game
  roundNumber: number
  timeLeft: number
}>()

const { state, quitGame, deleteGame } = useGamesStore()
const router = useRouter()

const team = computed(() => teamOf(game, state.user.userId))
const canDelete = computed(() => game.settings.createdBy === state.user.userId)
const isMenuOpen = ref(false)

// Leaving does not delete the game: the server removes finished games after a while
const leave = (action: (gameId: string) => void) => {
  action(game.gameId)
  router.push('/')
}
</script>

<template>
  <header
    class="relative z-20 flex items-center gap-3 border-b-[3px] border-ink bg-white px-4 py-2"
  >
    <div class="flex min-w-0 flex-1 flex-col leading-tight">
      <h1 class="truncate font-display text-lg font-extrabold text-ink">
        {{ game.settings.name }}
      </h1>
      <p class="text-xs font-semibold uppercase tracking-wider text-muted">
        {{ roundNumber > 0 ? `Round ${roundNumber}` : 'Pas encore commencée' }}
      </p>
    </div>
    <div class="flex" aria-label="Joueurs">
      <PlayerAvatar v-if="team.me" :user="team.me" side="me" />
      <PlayerAvatar v-if="team.partner" :user="team.partner" side="partner" class="-ml-2" />
    </div>
    <p class="min-w-[3.5ch] text-right font-display text-xl font-extrabold tabular-nums text-ink">
      <span class="sr-only">Temps restant :</span>{{ formatDuration(timeLeft) }}
    </p>
    <slot name="actions" />
    <div class="relative">
      <button
        type="button"
        class="grid h-9 w-9 place-items-center border-[3px] border-ink bg-white font-display text-lg font-extrabold leading-none text-ink shadow-[2px_2px_0_var(--color-ink)] active:translate-x-[2px] active:translate-y-[2px] active:shadow-none"
        aria-label="Menu de la partie"
        :aria-expanded="isMenuOpen"
        @click="isMenuOpen = !isMenuOpen"
      >
        ⋯
      </button>
      <div
        v-if="isMenuOpen"
        class="absolute right-0 top-11 flex w-52 flex-col border-[3px] border-ink bg-white shadow-[4px_4px_0_var(--color-ink)]"
      >
        <button
          type="button"
          class="px-3 py-2 text-left font-bold text-ink hover:bg-light"
          @click="leave(quitGame)"
        >
          Quitter la partie
        </button>
        <button
          v-if="canDelete"
          type="button"
          class="border-t-2 border-ink px-3 py-2 text-left font-bold text-danger hover:bg-light"
          @click="leave(deleteGame)"
        >
          Supprimer la partie
        </button>
      </div>
    </div>
  </header>
</template>
