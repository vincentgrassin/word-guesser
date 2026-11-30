<script setup lang="ts">
import { nextTick, onBeforeUnmount, ref, useId, watch } from 'vue'

// Without `close`, the modal cannot be dismissed: no close button, Escape and a click outside do nothing.
const { isOpen, close, title } = defineProps<{
  title: string
  isOpen: boolean
  close?: () => void
}>()

const titleId = useId()
const panel = ref<HTMLElement | null>(null)
// Focus goes back there when the modal closes
let opener: HTMLElement | null = null

const focusableElements = () =>
  Array.from(
    panel.value?.querySelectorAll<HTMLElement>(
      'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])',
    ) ?? [],
  )

const onKeydown = (e: KeyboardEvent) => {
  if (e.key === 'Escape' && close) {
    close()
    return
  }
  if (e.key !== 'Tab') return
  const elements = focusableElements()
  if (elements.length === 0) return
  const first = elements[0]
  const last = elements[elements.length - 1]
  if (e.shiftKey && document.activeElement === first) {
    e.preventDefault()
    last.focus()
  } else if (!e.shiftKey && document.activeElement === last) {
    e.preventDefault()
    first.focus()
  }
}

watch(
  () => isOpen,
  async (open) => {
    if (open) {
      opener = document.activeElement as HTMLElement | null
      document.addEventListener('keydown', onKeydown)
      await nextTick()
      // The first field, else the first button
      const elements = focusableElements()
      ;(elements.find((el) => el.tagName === 'INPUT') ?? elements[0])?.focus()
    } else {
      document.removeEventListener('keydown', onKeydown)
      opener?.focus()
      opener = null
    }
  },
  { immediate: true },
)

onBeforeUnmount(() => {
  document.removeEventListener('keydown', onKeydown)
})
</script>

<template>
  <Transition
    enter-active-class="duration-200 ease-out"
    enter-from-class="opacity-0"
    leave-active-class="duration-150 ease-in"
    leave-to-class="opacity-0"
  >
    <div
      v-if="isOpen"
      class="fixed inset-0 z-50 flex items-center justify-center bg-[rgba(24,24,24,0.55)] p-4"
      @click.self="close?.()"
    >
      <div
        ref="panel"
        role="dialog"
        aria-modal="true"
        :aria-labelledby="titleId"
        class="flex max-h-[95vh] w-full max-w-lg flex-col gap-5 overflow-y-auto rounded-xl border-[3px] border-ink bg-white p-6 text-ink shadow-[8px_8px_0_var(--color-ink)] md:p-8"
      >
        <div class="flex items-start justify-between gap-4">
          <div class="flex flex-col gap-1">
            <h2 :id="titleId" class="text-2xl font-extrabold leading-tight md:text-[28px]">
              {{ title }}
            </h2>
            <slot name="description" />
          </div>
          <button
            v-if="close"
            type="button"
            aria-label="Fermer"
            class="grid h-11 w-11 shrink-0 place-items-center rounded-lg border-2 border-ink bg-white hover:bg-light"
            @click="close"
          >
            <svg
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="2.5"
              stroke-linecap="round"
              aria-hidden="true"
            >
              <path d="M6 6l12 12M18 6L6 18" />
            </svg>
          </button>
        </div>
        <slot />
      </div>
    </div>
  </Transition>
</template>
