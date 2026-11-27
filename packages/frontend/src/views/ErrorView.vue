<script setup lang="ts">
import BaseLink from '@/components/ui/BaseLink.vue'
import BaseText from '@/components/ui/BaseText.vue'
</script>
<template>
  <main class="p-8">
    <BaseText as="h1" content="Oups, cette partie n'existe pas" class="my-8" />
    <BaseLink to="/">Retour à l'accueil</BaseLink>
  </main>
</template>
