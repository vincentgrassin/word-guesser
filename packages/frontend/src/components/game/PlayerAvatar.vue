<script setup lang="ts">
import type { User } from '@word-guesser/shared'
import { computed } from 'vue'

const { user, side } = defineProps<{ user: User; side: 'me' | 'partner' }>()

const initial = computed(() => user.userName.trim().charAt(0).toUpperCase() || '?')
</script>

<template>
  <span
    :title="user.userName"
    :class="[
      'grid h-8 w-8 shrink-0 place-items-center rounded-full border-[3px] border-ink font-display text-sm font-extrabold text-ink',
      side === 'me' ? 'bg-me' : 'bg-partner',
    ]"
  >
    <svg
      v-if="user.isBot"
      viewBox="0 0 24 24"
      class="h-4 w-4"
      fill="none"
      stroke="currentColor"
      stroke-width="2.5"
      stroke-linejoin="round"
      aria-hidden="true"
    >
      <rect x="4" y="8" width="16" height="12" rx="2" />
      <path d="M12 8V4M9 13h.01M15 13h.01M9 17h6" stroke-linecap="round" />
    </svg>
    <span v-else aria-hidden="true">{{ initial }}</span>
    <span class="sr-only">{{ user.userName }}</span>
  </span>
</template>
