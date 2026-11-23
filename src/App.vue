<template>
  <v-app>
    <v-main>
      <router-view />
    </v-main>
  </v-app>
  <PopupHost></PopupHost>
</template>

<script lang="ts" setup>
import PopupHost from './core/popup/PopupHost.vue';
</script>
