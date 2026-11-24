<template>
  <v-app>
    <v-main>
      <router-view />
    </v-main>
  </v-app>
  <PopupHost></PopupHost>
</template>

<script lang="ts" setup>
import { onMounted } from 'vue';
import PopupHost from './core/popup/PopupHost.vue';
import { useUserStore } from './core/stores/user.ts';

onMounted(() => {
  useUserStore().loginDemo();
})
</script>