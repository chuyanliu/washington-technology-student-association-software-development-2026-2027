<template>
    <div class="logo-wrapper" v-html="LogoSvg"></div>
</template>

<script setup lang="ts">
import LogoSvg from '@/assets/logo.svg?raw';
</script>

<style>
.logo-wrapper svg {
    width: auto;
    height: 1em;
}
</style>