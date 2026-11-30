<script setup lang="ts">
const steps = [
  { title: 'Écris un mot', detail: "N'importe lequel, en secret." },
  { title: 'Rapprochez-vous', detail: 'Un mot qui relie les deux derniers.' },
  { title: 'Même mot = gagné', detail: 'Avant la fin du temps.' },
]
</script>

<template>
  <section aria-labelledby="how-title" class="flex flex-col gap-3">
    <!-- On desktop the steps follow the pitch, which already introduces them -->
    <h2 id="how-title" class="text-2xl font-extrabold leading-tight text-ink md:sr-only">
      Comment ça marche
    </h2>
    <ol class="grid gap-2 md:grid-cols-3 md:gap-3">
      <li
        v-for="(step, index) in steps"
        :key="step.title"
        class="flex items-center gap-3 rounded-lg border-2 border-ink bg-white px-3 py-2 md:flex-col md:items-start md:gap-1 md:p-3"
      >
        <span
          aria-hidden="true"
          class="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-ink font-display text-sm font-extrabold text-white"
        >
          {{ index + 1 }}
        </span>
        <span class="flex flex-col text-sm leading-snug text-ink">
          <strong class="font-bold md:text-[15px]">{{ step.title }}</strong>
          <span class="text-muted">{{ step.detail }}</span>
        </span>
      </li>
    </ol>
  </section>
</template>
