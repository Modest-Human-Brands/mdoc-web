<script setup lang="ts">
import type { Component } from 'vue'

withDefaults(
  defineProps<{
    label: string
    icon: Component
    hint?: string
    error?: string
    /** `id` of the control, so the label focuses it. Omit for groups of buttons. */
    for?: string
    labelId?: string
    errorId?: string
    top?: boolean
  }>(),
  { for: undefined },
)
</script>

<template>
  <div class="flex min-w-0 flex-col">
    <div
      class="flex min-h-10 gap-2 border-b border-field-border py-0.5"
      :class="top ? 'items-start' : 'items-center'"
    >
      <div class="flex w-32 shrink-0 items-center gap-2 md:w-42" :class="top ? 'py-2' : ''">
        <component :is="icon" class="size-4 shrink-0 text-white opacity-60" aria-hidden="true" />
        <span class="flex min-w-0 flex-1 flex-wrap items-baseline gap-x-1.5">
          <component
            :is="$props.for ? 'label' : 'span'"
            :id="labelId"
            :for="$props.for"
            class="text-sm text-light-500"
          >
            {{ label }}
          </component>
          <span v-if="hint" class="text-xs text-light-400">{{ hint }}</span>
        </span>
      </div>
      <div class="flex min-w-0 flex-1 items-center justify-end gap-2">
        <slot />
      </div>
    </div>
    <p v-if="error" :id="errorId" class="pt-1 text-xs text-alert-400" role="alert">{{ error }}</p>
  </div>
</template>