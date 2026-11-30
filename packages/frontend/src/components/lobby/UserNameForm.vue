<script setup lang="ts">
import { ref } from 'vue'
import { useGamesStore } from '@/stores/useGamesStore'
import { USER_NAME_MAX_LENGTH } from '@/utils/helpers'

const { initialName, submitLabel, done } = defineProps<{
  initialName: string
  submitLabel: string
  done: () => void
}>()

const { setUserName, updatePlayerSettings } = useGamesStore()

const userName = ref(initialName)

const submit = () => {
  const name = userName.value.trim()
  if (!name) return
  setUserName(name)
  updatePlayerSettings({ userName: name })
  done()
}
</script>

<template>
  <form class="flex flex-col gap-5" @submit.prevent="submit">
    <label class="flex flex-col gap-1.5 text-sm font-bold">
      Ton pseudo
      <input
        v-model="userName"
        type="text"
        required
        autocomplete="nickname"
        :maxlength="USER_NAME_MAX_LENGTH"
        class="min-h-12 rounded-lg border-2 border-ink bg-white px-3.5 text-[17px] font-normal text-ink focus:outline focus:outline-[3px] focus:outline-primary"
      />
      <span class="text-[13px] font-normal text-muted">
        Tu pourras le changer à tout moment, en haut de la page.
      </span>
    </label>
    <button
      type="submit"
      class="min-h-12 rounded-lg border-2 border-ink bg-yellow px-6 font-bold text-ink shadow-[4px_4px_0_var(--color-ink)] transition-transform active:translate-x-1 active:translate-y-1 active:shadow-none"
    >
      {{ submitLabel }}
    </button>
  </form>
</template>
