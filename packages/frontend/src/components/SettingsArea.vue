<script lang="ts" setup>
import BaseModal from '@/components/ui/BaseModal.vue'
import { useToggle } from '@/hooks/useToggle'
import UserSettingsForm from './UserSettingsForm.vue'

const { isOn: isUserModalOpen, setIsOff: closeUserModal, setIsOn: openUserModal } = useToggle(false)
</script>

<template>
  <div class="flex flex-wrap justify-end gap-4">
    <BaseModal :isOpen="isUserModalOpen" :close="closeUserModal" title="Modifier mes réglages">
      <UserSettingsForm :onSubmit="closeUserModal" />
    </BaseModal>
    <button
      type="button"
      class="min-h-11 rounded-lg border-2 border-ink bg-white px-4 font-bold hover:bg-light"
      @click="openUserModal"
    >
      Mes réglages
    </button>
  </div>
</template>
