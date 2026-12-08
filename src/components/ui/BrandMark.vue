<script setup lang="ts">
withDefaults(defineProps<{ name?: string }>(), { name: 'MDoc' })
</script>

<template>
  <span class="inline-flex items-center gap-2">
    <span
      class="flex size-6 items-center justify-center rounded-sm bg-white text-xs font-bold text-dark-400"
      aria-hidden="true"
    >
      M
    </span>
    <span class="text-base font-semi-bold text-white">{{ name }}</span>
  </span>
</template>