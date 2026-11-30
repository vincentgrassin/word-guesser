<script setup lang="ts">
import { ref } from 'vue'
import UserNameForm from '@/components/lobby/UserNameForm.vue'
import BaseModal from '@/components/ui/BaseModal.vue'
import { useGamesStore } from '@/stores/useGamesStore'
import { savedUserName } from '@/utils/helpers'

const { state } = useGamesStore()

// Until a pseudo is chosen, the server knows this player by its random id: never show it
const isFirstVisit = ref(!savedUserName())
const isEditing = ref(false)
</script>

<template>
  <div v-if="!isFirstVisit">
    <!-- Phone: the pseudo and the pencil as one button -->
    <button
      type="button"
      :aria-label="`Modifier mon pseudo, actuellement ${state.user.userName}`"
      class="flex min-h-11 max-w-[11rem] items-center gap-2 rounded-full border-2 border-ink bg-white px-3 text-sm font-bold md:hidden"
      @click="isEditing = true"
    >
      <span class="truncate">{{ state.user.userName }}</span>
      <svg
        width="14"
        height="14"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        stroke-width="2.5"
        stroke-linecap="round"
        stroke-linejoin="round"
        class="shrink-0"
        aria-hidden="true"
      >
        <path d="M12 20h9" />
        <path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z" />
      </svg>
    </button>
    <div
      class="hidden items-center gap-3 rounded-full border-2 border-ink bg-white py-1.5 pl-4 pr-1.5 md:flex"
    >
      <span class="text-sm">
        Tu joues en tant que <strong class="font-bold">{{ state.user.userName }}</strong>
      </span>
      <button
        type="button"
        aria-label="Modifier mon pseudo"
        class="grid h-9 w-9 place-items-center rounded-full border-2 border-ink bg-light hover:bg-primary"
        @click="isEditing = true"
      >
        <svg
          width="16"
          height="16"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="2.5"
          stroke-linecap="round"
          stroke-linejoin="round"
          aria-hidden="true"
        >
          <path d="M12 20h9" />
          <path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z" />
        </svg>
      </button>
    </div>
  </div>

  <BaseModal :is-open="isFirstVisit" title="Bienvenue !">
    <template #description>
      <p>Avant de jouer, choisis le nom que verront les autres joueurs.</p>
    </template>
    <UserNameForm initial-name="" submit-label="C'est parti" :done="() => (isFirstVisit = false)" />
  </BaseModal>

  <BaseModal :is-open="isEditing" :close="() => (isEditing = false)" title="Modifier mon pseudo">
    <UserNameForm
      v-if="isEditing"
      :initial-name="state.user.userName"
      submit-label="Enregistrer"
      :done="() => (isEditing = false)"
    />
  </BaseModal>
</template>
