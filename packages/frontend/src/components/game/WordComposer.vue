<script setup lang="ts">
import { isSingleWord } from '@word-guesser/shared'
import { computed, nextTick, ref, watch } from 'vue'

// The input docked at the bottom of the game screen.
// `serverError`: the server's reason for refusing the last word, shown until the player types.
const { disabled, status, serverError } = defineProps<{
  disabled: boolean
  status: { text: string; kind: 'info' | 'go' }
  serverError: string | null
}>()
const emit = defineEmits<{ submit: [word: string]; refused: []; clearError: [] }>()

const word = ref('')
const input = ref<HTMLInputElement>()
const shaking = ref(false)

// The server refuses it too: checking here tells the player before sending.
const isRefused = computed(() => !isSingleWord(word.value))
const error = computed(() =>
  isRefused.value ? "Un seul mot : pas d'espace. Les tirets et apostrophes passent." : serverError,
)

const shake = async () => {
  shaking.value = false
  await nextTick()
  shaking.value = true
}

const handleSubmit = () => {
  const value = word.value.trim()
  if (disabled || !value) return
  if (isRefused.value) {
    shake()
    emit('refused')
    return
  }
  emit('submit', value)
  word.value = ''
}

watch(
  () => serverError,
  (reason) => {
    if (reason) shake()
  },
)
watch(word, () => {
  if (serverError) emit('clearError')
})

// Ready for the next word as soon as the round allows it
watch(
  () => disabled,
  async (isDisabled, wasDisabled) => {
    if (isDisabled || !wasDisabled) return
    await nextTick()
    input.value?.focus({ preventScroll: true })
  },
)
</script>

<template>
  <form
    class="relative z-20 flex flex-col gap-1 border-t-[3px] border-ink bg-white px-4 pb-2 pt-3"
    autocomplete="off"
    @submit.prevent="handleSubmit"
  >
    <label for="word" class="sr-only">Mon mot</label>
    <div class="mx-auto flex w-full max-w-[560px] gap-2">
      <input
        id="word"
        ref="input"
        v-model="word"
        type="text"
        maxlength="30"
        autocapitalize="off"
        spellcheck="false"
        enterkeyhint="send"
        placeholder="Un seul mot…"
        :disabled="disabled"
        :aria-invalid="!!error"
        :class="[
          'min-w-0 flex-1 rounded-none border-[3px] border-ink bg-white px-3 py-2 font-display text-xl font-bold text-ink shadow-[3px_3px_0_var(--color-ink)] placeholder:font-medium placeholder:text-muted disabled:bg-light disabled:shadow-none',
          { shake: shaking, 'border-danger': !!error },
        ]"
        @animationend="shaking = false"
      />
      <button
        type="submit"
        :disabled="disabled"
        class="border-[3px] border-ink bg-primary px-4 font-display font-extrabold text-ink shadow-[4px_4px_0_var(--color-ink)] transition-transform active:translate-x-[3px] active:translate-y-[3px] active:shadow-none disabled:opacity-60"
      >
        Valider
      </button>
    </div>
    <div class="mx-auto min-h-[1.4em] w-full max-w-[560px] text-sm">
      <p v-if="error" role="alert" class="font-bold text-danger">{{ error }}</p>
      <p
        v-else
        role="status"
        :class="status.kind === 'go' ? 'font-bold text-ink' : 'font-medium text-muted'"
      >
        {{ status.text }}
      </p>
    </div>
  </form>
</template>

<style scoped>
.shake {
  animation: nudge 0.38s ease-out;
}
@keyframes nudge {
  0%,
  100% {
    transform: none;
  }
  20% {
    transform: translateX(-7px);
  }
  40% {
    transform: translateX(6px);
  }
  60% {
    transform: translateX(-4px);
  }
  80% {
    transform: translateX(2px);
  }
}
</style>
