<script setup lang="ts">
import type { Game } from '@word-guesser/shared'
import { onMounted, onUnmounted, ref } from 'vue'
import { RouterLink } from 'vue-router'
import { modeLabel, timeLeft } from '@/game/lobby'
import { formatDuration } from '@/utils/helpers'

const { games } = defineProps<{ games: Game[] }>()

// Display only, as on the game screen: the server ends the games
const now = ref(Date.now())
let ticker: ReturnType<typeof setInterval> | undefined
onMounted(() => (ticker = setInterval(() => (now.value = Date.now()), 1000)))
onUnmounted(() => clearInterval(ticker))
</script>

<template>
  <section aria-labelledby="mine-title" class="flex flex-col gap-4">
    <h2 id="mine-title" class="text-[22px] font-extrabold leading-tight md:text-[28px]">
      Tes parties en cours
    </h2>
    <ul class="flex flex-col gap-3">
      <li
        v-for="game in games"
        :key="game.gameId"
        class="flex flex-wrap items-center gap-x-6 gap-y-3 rounded-[10px] border-2 border-ink bg-white px-4 py-3.5 shadow-[4px_4px_0_var(--color-ink)] md:pl-5"
      >
        <div class="min-w-0 flex-[1_1_220px]">
          <p class="truncate text-[17px] font-bold">{{ game.settings.name }}</p>
          <p class="text-sm text-muted">{{ modeLabel(game) }}</p>
        </div>
        <template v-if="game.settings.status === 'started'">
          <span class="text-sm">
            Round <strong>{{ Math.max(game.rounds.length, 1) }}</strong>
          </span>
          <span class="text-sm">
            <strong class="tabular-nums">{{ formatDuration(timeLeft(game, now)) }}</strong>
            restantes
          </span>
          <span class="rounded-full border-2 border-ink bg-yellow px-2.5 py-0.5 text-xs font-bold">
            En cours
          </span>
        </template>
        <span
          v-else
          class="rounded-full border-2 border-ink bg-light px-2.5 py-0.5 text-xs font-bold"
        >
          En attente de joueurs
        </span>
        <RouterLink
          :to="`/game/${game.gameId}`"
          :aria-label="`Reprendre ${game.settings.name}`"
          class="inline-flex min-h-11 items-center rounded-lg bg-ink px-[18px] font-bold text-white hover:bg-muted"
        >
          Reprendre
        </RouterLink>
      </li>
    </ul>
  </section>
</template>
