<script setup lang="ts">
import { ref } from 'vue'
import CreateGameForm from '@/components/lobby/CreateGameForm.vue'
import BaseModal from '@/components/ui/BaseModal.vue'

const isFormOpen = ref(false)
const closeForm = () => (isFormOpen.value = false)
</script>

<template>
  <section
    aria-labelledby="multi-title"
    class="flex flex-col gap-4 rounded-xl border-[3px] border-ink bg-white p-5 text-ink shadow-[6px_6px_0_var(--color-ink)] md:p-6"
  >
    <div class="flex items-center gap-3">
      <span
        class="hidden h-12 w-12 shrink-0 place-items-center rounded-lg border-2 border-ink bg-primary md:grid"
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
          <circle cx="9" cy="8" r="3.5" />
          <path d="M2.5 20c0-3.6 2.9-6 6.5-6s6.5 2.4 6.5 6" />
          <circle cx="17" cy="9" r="2.8" />
          <path d="M17 14.2c2.7.3 4.5 2.4 4.5 5.3" />
        </svg>
      </span>
      <div>
        <h3 id="multi-title" class="text-[22px] font-extrabold leading-tight md:text-2xl">
          À plusieurs
        </h3>
        <p class="text-sm md:text-[15px]">Crée une partie et envoie le lien à tes amis.</p>
      </div>
    </div>
    <p class="text-sm text-muted">
      De 2 à 6 joueurs. La partie démarre quand tout le monde est là.
    </p>
    <div class="mt-auto flex flex-wrap items-center gap-4">
      <button
        type="button"
        class="min-h-12 w-full rounded-lg border-2 border-ink bg-primary px-6 font-bold shadow-[4px_4px_0_var(--color-ink)] transition-transform active:translate-x-1 active:translate-y-1 active:shadow-none md:w-auto"
        @click="isFormOpen = true"
      >
        Créer une partie
      </button>
      <a href="#open-games" class="hidden font-bold underline hover:text-muted md:inline">
        ou rejoindre une partie ↓
      </a>
    </div>
    <BaseModal :is-open="isFormOpen" :close="closeForm" title="Nouvelle partie à plusieurs">
      <template #description>
        <p class="text-sm text-muted">Elle démarre quand tous les joueurs sont là.</p>
      </template>
      <CreateGameForm :close="closeForm" />
    </BaseModal>
  </section>
</template>
