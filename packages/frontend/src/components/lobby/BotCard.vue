<script setup lang="ts">
import { botLevels, type BotLevel } from '@word-guesser/shared'
import { ref } from 'vue'
import SegmentedChoice from '@/components/ui/SegmentedChoice.vue'
import { useGamesStore } from '@/stores/useGamesStore'
import { defaultGameName } from '@/utils/helpers'

const { state, createGame } = useGamesStore()

const levelLabels: Record<BotLevel, string> = {
  easy: 'Facile',
  normal: 'Normal',
  hard: 'Difficile',
}
const levelOptions = [...botLevels].map((value) => ({ value, label: levelLabels[value] }))
const level = ref<BotLevel>('normal')

// The server seats the bot at once: the game starts as soon as it is created
const play = () =>
  createGame({
    type: 'solo',
    botLevel: level.value,
    name: defaultGameName(state.user.userName),
    maxPlayers: 2,
    duration: 2 * 60_000,
  })
</script>

<template>
  <section
    aria-labelledby="bot-title"
    class="flex flex-col gap-4 rounded-xl border-[3px] border-ink bg-yellow p-5 text-ink shadow-[6px_6px_0_var(--color-ink)] md:p-6"
  >
    <div class="flex items-center gap-3">
      <span
        class="hidden h-12 w-12 shrink-0 place-items-center rounded-lg border-2 border-ink bg-white md:grid"
      >
        <svg
          width="26"
          height="26"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="2"
          stroke-linecap="round"
          stroke-linejoin="round"
          aria-hidden="true"
        >
          <rect x="4" y="8" width="16" height="12" rx="3" />
          <path d="M12 8V4M2 13v3M22 13v3" />
          <circle cx="12" cy="3" r="1" />
          <circle cx="9" cy="14" r="1.2" />
          <circle cx="15" cy="14" r="1.2" />
        </svg>
      </span>
      <div>
        <h3 id="bot-title" class="text-[22px] font-extrabold leading-tight md:text-2xl">
          Contre le bot
        </h3>
        <p class="text-sm md:text-[15px]">Seul ? Le bot joue avec toi, tout de suite.</p>
      </div>
    </div>
    <SegmentedChoice
      v-model="level"
      legend="Niveau du bot"
      name="bot-level"
      :options="levelOptions"
    />
    <button
      type="button"
      class="min-h-12 rounded-lg border-2 border-ink bg-ink px-6 font-bold text-white shadow-[4px_4px_0_white] transition-transform active:translate-x-1 active:translate-y-1 active:shadow-none md:self-start"
      @click="play"
    >
      Lancer la partie →
    </button>
  </section>
</template>
