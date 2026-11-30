<script setup lang="ts">
import type { Game } from '@word-guesser/shared'
import { RouterLink } from 'vue-router'
import { creatorName, minutesLabel, openGamesCountLabel } from '@/game/lobby'

const { games } = defineProps<{ games: Game[] }>()
</script>

<template>
  <section id="open-games" aria-labelledby="open-title" class="flex scroll-mt-6 flex-col gap-4">
    <div class="flex flex-wrap items-baseline justify-between gap-2">
      <h2 id="open-title" class="text-[22px] font-extrabold leading-tight md:text-[28px]">
        Parties qui attendent des joueurs
      </h2>
      <span v-if="games.length" class="text-sm text-muted">
        {{ openGamesCountLabel(games.length) }}
      </span>
    </div>

    <ul v-if="games.length" class="grid gap-4 sm:grid-cols-[repeat(auto-fill,minmax(300px,1fr))]">
      <li
        v-for="game in games"
        :key="game.gameId"
        class="flex flex-col gap-3 rounded-[10px] border-2 border-ink bg-white p-4 shadow-[4px_4px_0_var(--color-ink)]"
      >
        <div class="min-w-0">
          <p class="truncate text-[17px] font-bold">{{ game.settings.name }}</p>
          <p v-if="creatorName(game)" class="text-sm text-muted">
            Créée par {{ creatorName(game) }}
          </p>
        </div>
        <div class="flex flex-wrap gap-2 text-[13px]">
          <span class="rounded-full border-2 border-ink bg-light px-2.5 py-0.5">
            <strong>{{ game.players.length }}</strong> / {{ game.settings.maxPlayers }} joueurs
          </span>
          <span class="rounded-full border-2 border-ink bg-light px-2.5 py-0.5">
            <strong>{{ minutesLabel(game.settings.duration) }}</strong> de jeu
          </span>
        </div>
        <RouterLink
          :to="`/game/${game.gameId}`"
          :aria-label="`Rejoindre ${game.settings.name}`"
          class="inline-flex min-h-11 items-center self-start rounded-lg border-2 border-ink bg-primary px-[18px] font-bold hover:bg-light"
        >
          Rejoindre
        </RouterLink>
      </li>
    </ul>

    <div
      v-else
      class="flex flex-col items-center gap-2.5 rounded-[10px] border-2 border-dashed border-ink bg-white px-5 py-6 text-center"
    >
      <svg
        width="40"
        height="40"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        stroke-width="1.8"
        stroke-linecap="round"
        stroke-linejoin="round"
        class="text-muted"
        aria-hidden="true"
      >
        <path d="M3 21h18M6 21V4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v17M14 12h.01" />
      </svg>
      <p class="font-bold">Aucune partie ouverte pour l'instant</p>
      <p class="text-sm text-muted">
        Crée-en une et partage le lien, ou joue contre le bot en attendant.
      </p>
    </div>
  </section>
</template>
