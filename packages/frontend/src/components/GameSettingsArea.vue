<script lang="ts" setup>
import { useGameTimer } from '@/hooks/useGameTimer'
import { useGamesStore } from '@/stores/useGamesStore'
import BaseModal from '@/components/ui/BaseModal.vue'
import BaseIcon from '@/components/ui/BaseIcon.vue'
import ActionsArea from '@/components/ActionsArea.vue'
import { computed } from 'vue'
import BaseLink from '@/components/ui/BaseLink.vue'
import BaseText from '@/components/ui/BaseText.vue'
import { formatDuration, computeGameStatusIcon, gameTypeLabels } from '@/utils/helpers'
import { botLevelLabels } from '@word-guesser/shared'
import GameSettingItem from '@/components/GameSettingItem.vue'

const { gameId, class: classProp } = defineProps<{ gameId: string; class?: string }>()
const { state } = useGamesStore()
const game = computed(() => state.games.find((g) => g.gameId === gameId))
// Display only: the server ends the game when time runs out (END_GAME)
const { gameTimer } = useGameTimer(game)
</script>

<template>
  <div
    :class="[
      'flex flex-col gap-8 border-b-4 border-b-borderPrimary bg-white bg-yellow p-4 md:border-r-4 md:border-r-borderPrimary',
      classProp,
    ]"
    v-if="!!game"
  >
    <BaseModal
      :isOpen="game.settings.status === 'loss' || game.settings.status === 'win'"
      title="C'est fini"
    >
      <div class="flex flex-col items-center py-4">
        <BaseIcon :name="computeGameStatusIcon(game.settings.status)" height="64px" width="64px" />
        <p class="text-2xl font-bold text-text">
          {{ game.settings.status === 'win' ? 'Tu as gagné' : 'Tu as perdu' }}
        </p>
        <!-- Leaving does not delete the game: the server removes finished games after a while -->
        <div class="my-4">
          <BaseLink to="/">Retour à l'accueil</BaseLink>
        </div>
      </div>
    </BaseModal>
    <div class="flex flex-row gap-2 md:flex-col">
      <BaseText as="h2" :content="game.settings.name" size="2xl" />
      <ActionsArea :game="game" />
    </div>
    <div class="grid w-full grid-cols-2 justify-between gap-1 md:grid-cols-1 md:py-4">
      <GameSettingItem
        label="joueurs"
        :value="`${game.players.length} / ${game.settings.maxPlayers}`"
        icon="player"
        :variant="game.players.length === game.settings.maxPlayers ? 'primary' : 'secondary'"
      />
      <GameSettingItem :value="game.rounds.length" icon="bullet" label="rounds" />
      <GameSettingItem
        :value="formatDuration(gameTimer)"
        icon="timer"
        label="chrono"
        :variant="gameTimer < 30 * 1000 ? 'secondary' : 'primary'"
      />
      <GameSettingItem :value="gameTypeLabels[game.settings.type]" icon="acid" label="mode" />
      <GameSettingItem
        v-if="game.settings.botLevel"
        :value="botLevelLabels[game.settings.botLevel]"
        icon="cog"
        label="niveau du bot"
      />
    </div>
  </div>
</template>
