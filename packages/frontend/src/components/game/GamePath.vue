<script setup lang="ts">
import { computed, nextTick, onMounted, onUnmounted, reactive, ref, watch } from 'vue'
import PathRow from '@/components/game/PathRow.vue'
import type { PathRow as Row } from '@/game/path'

// The rounds of the game, newest at the bottom, with one thread per player
// linking that player's cards from one round to the next.
const { rows, waitingForPartner } = defineProps<{
  rows: Row[]
  waitingForPartner: boolean
}>()
const emit = defineEmits<{ fused: [card: HTMLElement] }>()

const liveIndex = computed(() => {
  const revealed = rows.filter((row) => row.isComplete)
  return revealed[revealed.length - 1]?.index ?? -1
})
const lastIndex = computed(() => rows.length - 1)

const list = ref<HTMLElement>()

// ---- Threads ----
type Side = 'me' | 'partner'
const SIDES: Side[] = ['me', 'partner']
const threads = reactive({
  width: 0,
  height: 0,
  me: { solid: '', dashed: '' },
  partner: { solid: '', dashed: '' },
})

const drawThreads = () => {
  const el = list.value
  if (!el) return
  const rowEls = Array.from(el.querySelectorAll<HTMLElement>('[data-row]'))
  const base = el.getBoundingClientRect()
  const point = (node: Element, edge: 'top' | 'bottom') => {
    const box = node.getBoundingClientRect()
    const y = (edge === 'top' ? box.top : box.bottom) - base.top + el.scrollTop
    return [box.left - base.left + box.width / 2, y]
  }
  for (const side of SIDES) {
    let solid = ''
    let dashed = ''
    for (let k = 1; k < rowEls.length; k++) {
      const from = rowEls[k - 1].querySelector(`[data-side="${side}"]`)
      const fused = rowEls[k].querySelector('[data-fused]')
      const toSlot = rowEls[k].querySelector(`[data-side="${side}"]`)
      const to = fused ?? toSlot
      if (!from || !to) continue
      const [x1, y1] = point(from, 'bottom')
      const [x2, y2] = point(to, 'top')
      const middle = (y1 + y2) / 2
      const segment = `M${x1} ${y1}C${x1} ${middle} ${x2} ${middle} ${x2} ${y2}`
      if (!fused && toSlot?.querySelector('[data-hole]')) dashed += segment
      else solid += segment
    }
    if (threads[side].solid !== solid) threads[side].solid = solid
    if (threads[side].dashed !== dashed) threads[side].dashed = dashed
  }
  if (threads.width !== el.clientWidth) threads.width = el.clientWidth
  if (threads.height !== el.scrollHeight) threads.height = el.scrollHeight
}

// Cards slide (card gap, fusion) and pulse: redraw on every frame while mounted.
let frame = 0
const loop = () => {
  drawThreads()
  frame = requestAnimationFrame(loop)
}
onMounted(() => {
  if (typeof requestAnimationFrame === 'function') loop()
})
onUnmounted(() => {
  if (typeof cancelAnimationFrame === 'function') cancelAnimationFrame(frame)
})

// ---- Scroll to the newest round ----
const scrollToBottom = async (smooth: boolean) => {
  await nextTick()
  list.value?.scrollTo?.({ top: list.value.scrollHeight, behavior: smooth ? 'smooth' : 'auto' })
}
onMounted(() => scrollToBottom(false))
watch(
  () => [rows.length, rows[rows.length - 1]?.isComplete],
  () => scrollToBottom(true),
)

// ---- Invitation, while waiting for a partner ----
const inviteUrl = typeof window !== 'undefined' ? window.location.href : ''
const copied = ref(false)
const inviteInput = ref<HTMLInputElement>()
const copyInvite = async () => {
  try {
    await navigator.clipboard.writeText(inviteUrl)
    copied.value = true
    setTimeout(() => (copied.value = false), 2000)
  } catch {
    inviteInput.value?.select()
  }
}
</script>

<template>
  <div ref="list" class="path">
    <svg
      class="threads"
      :width="threads.width"
      :height="threads.height"
      :viewBox="`0 0 ${threads.width || 1} ${threads.height || 1}`"
      aria-hidden="true"
    >
      <template v-for="side in SIDES" :key="side">
        <path :d="threads[side].solid" class="thread-edge" />
        <path :d="threads[side].solid" :class="['thread', `thread-${side}`]" />
        <path :d="threads[side].dashed" :class="['thread', 'thread-dashed', `thread-${side}`]" />
      </template>
    </svg>

    <ol class="rows" aria-label="Rounds de la partie">
      <li v-if="rows.length === 0 && waitingForPartner" class="waiting">
        <div class="waiting-slot">En attente d'un partenaire…</div>
        <p class="text-sm font-semibold text-muted">Envoie-lui le lien de la partie :</p>
        <div class="flex w-full max-w-md flex-wrap gap-2">
          <input
            ref="inviteInput"
            :value="inviteUrl"
            readonly
            aria-label="Lien d'invitation"
            class="min-w-0 flex-1 border-[3px] border-ink bg-white px-2 py-1 font-mono text-sm text-ink"
          />
          <button
            type="button"
            class="border-[3px] border-ink bg-primary px-3 py-1 font-display font-extrabold text-ink shadow-[3px_3px_0_var(--color-ink)] active:translate-x-[2px] active:translate-y-[2px] active:shadow-none"
            @click="copyInvite"
          >
            {{ copied ? 'Lien copié ✓' : "Copier le lien d'invitation" }}
          </button>
        </div>
      </li>

      <PathRow
        v-for="row in rows"
        :key="row.index"
        :row="row"
        :live="row.index === liveIndex && !row.isFusion"
        :is-current="row.index === lastIndex && !row.isComplete"
        @fused="(card) => emit('fused', card)"
      />
    </ol>
  </div>
</template>

<style scoped>
.path {
  position: relative;
  z-index: 1;
  min-height: 0;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
}
.rows {
  position: relative;
  z-index: 1;
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 26px;
  padding: 24px 14px 20px;
  list-style: none;
}
.threads {
  position: absolute;
  top: 0;
  left: 0;
  z-index: 0;
  overflow: visible;
  pointer-events: none;
}
.threads path {
  fill: none;
  stroke-linecap: round;
}
.thread-edge {
  stroke: var(--color-ink);
  stroke-width: 9;
}
.thread {
  stroke-width: 4;
}
.thread-me {
  stroke: var(--color-me);
}
.thread-partner {
  stroke: var(--color-partner);
}
.thread-dashed {
  stroke-dasharray: 1 9;
}
.waiting {
  margin: auto;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 12px;
  width: 100%;
  max-width: 560px;
}
.waiting-slot {
  width: 100%;
  padding: 28px 16px;
  text-align: center;
  font-weight: 700;
  color: var(--color-muted);
  border: 3px dashed color-mix(in srgb, var(--color-ink) 40%, transparent);
}
</style>
