<script setup lang="ts">
import { computed } from 'vue'

/** The signed-in member, shown as a round badge of their initials; hidden while the name is unknown. */
const props = defineProps<{ name?: string | null }>()

const initials = computed(() =>
  (props.name ?? '')
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word.charAt(0).toUpperCase())
    .join(''),
)
</script>

<template>
  <span
    v-if="initials"
    role="img"
    :aria-label="name ?? undefined"
    :title="name ?? undefined"
    class="grid size-8 shrink-0 place-items-center rounded-full border text-xs font-medium text-white select-none border-dark-600 bg-dark-500"
  >
    {{ initials }}
  </span>
</template>