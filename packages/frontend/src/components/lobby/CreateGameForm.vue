<script setup lang="ts">
import { ref } from 'vue'
import SegmentedChoice from '@/components/ui/SegmentedChoice.vue'
import { useGamesStore } from '@/stores/useGamesStore'
import { defaultGameName, GAME_NAME_MAX_LENGTH } from '@/utils/helpers'

// Closed on submit too: a refusal then shows in the error banner, not hidden behind the modal
const { close } = defineProps<{ close: () => void }>()

const { state, createGame } = useGamesStore()

// The server accepts up to 8 players: 6 is enough for the lobby
const playerOptions = [2, 3, 4, 5, 6].map((value) => ({ value, label: String(value) }))
const durationOptions = [2, 5, 10].map((value) => ({ value, label: `${value} min` }))

const name = ref(defaultGameName(state.user.userName))
const maxPlayers = ref(2)
const minutes = ref(2)

const submit = () => {
  createGame({
    type: 'basic',
    name: name.value.trim() || defaultGameName(state.user.userName),
    maxPlayers: maxPlayers.value,
    duration: minutes.value * 60_000,
  })
  close()
}
</script>

<template>
  <form class="flex flex-col gap-5" @submit.prevent="submit">
    <label class="flex flex-col gap-1.5 text-sm font-bold">
      Nom de la partie
      <input
        v-model="name"
        type="text"
        :maxlength="GAME_NAME_MAX_LENGTH"
        class="min-h-12 rounded-lg border-2 border-ink bg-white px-3.5 text-base font-normal text-ink focus:outline focus:outline-[3px] focus:outline-primary"
      />
    </label>
    <SegmentedChoice
      v-model="maxPlayers"
      legend="Nombre de joueurs"
      name="max-players"
      :options="playerOptions"
    />
    <SegmentedChoice
      v-model="minutes"
      legend="Temps pour trouver le mot"
      name="duration"
      :options="durationOptions"
    />
    <div class="flex flex-wrap justify-end gap-3 pt-1">
      <button
        type="button"
        class="min-h-12 rounded-lg border-2 border-ink bg-white px-5 font-bold hover:bg-light"
        @click="close"
      >
        Annuler
      </button>
      <button
        type="submit"
        class="min-h-12 rounded-lg border-2 border-ink bg-primary px-6 font-bold shadow-[4px_4px_0_var(--color-ink)] transition-transform active:translate-x-1 active:translate-y-1 active:shadow-none"
      >
        Créer la partie
      </button>
    </div>
  </form>
</template>
