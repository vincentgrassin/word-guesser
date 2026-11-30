<script setup lang="ts" generic="T extends string | number">
// A radio group drawn as joined buttons: keyboard arrows move the choice, as for any radio group.
const { legend, name, options } = defineProps<{
  legend: string
  name: string
  options: { value: T; label: string }[]
}>()

const model = defineModel<T>({ required: true })
</script>

<template>
  <fieldset class="flex flex-col gap-2">
    <legend class="mb-2 text-sm font-bold text-ink">{{ legend }}</legend>
    <div
      class="grid overflow-hidden rounded-lg border-2 border-ink bg-white"
      :style="{ gridTemplateColumns: `repeat(${options.length}, minmax(0, 1fr))` }"
    >
      <label
        v-for="(option, index) in options"
        :key="option.value"
        :class="[
          'flex min-h-11 cursor-pointer items-center justify-center px-1 text-[15px] font-bold focus-within:outline focus-within:outline-[3px] focus-within:-outline-offset-[5px] focus-within:outline-primary',
          index < options.length - 1 && 'border-r-2 border-ink',
          model === option.value ? 'bg-ink text-white' : 'text-ink hover:bg-light',
        ]"
      >
        <input v-model="model" type="radio" :name="name" :value="option.value" class="sr-only" />
        {{ option.label }}
      </label>
    </div>
  </fieldset>
</template>
