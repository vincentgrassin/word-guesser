<script lang="ts" setup>
import BaseButton from '@/components/ui/BaseButton.vue'
import BaseModal from '@/components/ui/BaseModal.vue'
import { useToggle } from '@/hooks/useToggle'
import GameCreationForm from './GameCreationForm.vue'
import UserSettingsForm from './UserSettingsForm.vue'

const { isOn: isGameModalOpen, setIsOff: closeGameModal, setIsOn: openGameModal } = useToggle(false)
const { isOn: isUserModalOpen, setIsOff: closeUserModal, setIsOn: openUserModal } = useToggle(false)
</script>

<template>
  <div class="flex flex-wrap justify-end gap-4">
    <BaseModal :isOpen="isGameModalOpen" :close="closeGameModal" title="Créer une partie">
      <GameCreationForm :onSubmit="closeGameModal" />
    </BaseModal>
    <BaseModal :isOpen="isUserModalOpen" :close="closeUserModal" title="Modifier mes réglages">
      <UserSettingsForm :onSubmit="closeUserModal" />
    </BaseModal>
    <BaseButton @:click="openGameModal">Créer une partie</BaseButton>
    <BaseButton @:click="openUserModal">Mes réglages</BaseButton>
  </div>
</template>
