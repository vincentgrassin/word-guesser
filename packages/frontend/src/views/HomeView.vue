<script setup lang="ts">
import { computed, watch } from 'vue'
import { useRouter } from 'vue-router'
import BotCard from '@/components/lobby/BotCard.vue'
import HowItWorks from '@/components/lobby/HowItWorks.vue'
import LobbyHeader from '@/components/lobby/LobbyHeader.vue'
import MultiplayerCard from '@/components/lobby/MultiplayerCard.vue'
import MyGames from '@/components/lobby/MyGames.vue'
import OpenGames from '@/components/lobby/OpenGames.vue'
import PlayerIdentity from '@/components/lobby/PlayerIdentity.vue'
import { splitLobbyGames } from '@/game/lobby'
import { useUserConnect } from '@/hooks/useUserConnect'
import { useGamesStore } from '@/stores/useGamesStore'

const { state } = useGamesStore()
const router = useRouter()
useUserConnect()

const lobbyGames = computed(() => splitLobbyGames(state.games, state.user.userId))

// The server confirmed the game this player asked for: open it
watch(
  () => state.createdGameId,
  (gameId) => {
    if (!gameId) return
    state.createdGameId = null
    router.push(`/game/${gameId}`)
  },
)
</script>

<template>
  <div
    class="mx-auto flex max-w-[1120px] flex-col gap-8 px-4 pb-12 pt-5 text-ink md:gap-12 md:px-6 md:pt-8"
  >
    <LobbyHeader>
      <PlayerIdentity />
    </LobbyHeader>

    <!-- order-*: on a phone, the steps move below the game lists -->
    <main class="flex flex-col gap-8 md:gap-12">
      <section class="order-1 flex flex-col gap-3 md:gap-5">
        <h1
          class="max-w-3xl text-4xl font-extrabold leading-[1.05] tracking-tight text-ink md:text-6xl"
        >
          Trouvez le même mot, sans vous parler.
        </h1>
        <p class="max-w-xl text-base md:text-lg">
          Chacun écrit un mot en secret. Round après round, rapprochez-vous du mot de l'autre. Vous
          gagnez quand vous écrivez le même.
        </p>
      </section>
      <HowItWorks class="order-5 md:order-2 md:-mt-6" />

      <section aria-labelledby="play-title" class="order-2 flex flex-col gap-4 md:order-3">
        <h2 id="play-title" class="sr-only text-[28px] font-extrabold md:not-sr-only">Jouer</h2>
        <div class="grid gap-5 md:grid-cols-2 md:gap-6">
          <BotCard />
          <MultiplayerCard />
        </div>
      </section>

      <MyGames v-if="lobbyGames.mine.length" :games="lobbyGames.mine" class="order-4" />
      <OpenGames :games="lobbyGames.open" class="order-4" />
    </main>

    <!-- Required by the Creative Commons licences of the word vectors (see the README) -->
    <footer class="border-t-2 border-ink pt-4 text-[13px] text-muted">
      Proximité des mots :
      <a
        class="underline hover:text-ink"
        href="https://fasttext.cc/docs/en/crawl-vectors.html"
        target="_blank"
        rel="noopener"
        >fastText</a
      >
      (Facebook AI Research, CC BY-SA 3.0) et
      <a
        class="underline hover:text-ink"
        href="http://www.lexique.org"
        target="_blank"
        rel="noopener"
        >Lexique 3.83</a
      >
      (Boris New, Christophe Pallier, CC BY-SA 4.0).
    </footer>
  </div>
</template>
