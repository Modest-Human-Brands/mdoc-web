<script setup lang="ts" generic="T extends string">
import IconTag from '~icons/lucide/tag'
import { useId, type Component } from 'vue'

import UiFieldRow from './UiFieldRow.vue'

const model = defineModel<T>({ required: true })

const props = defineProps<{
  label?: string
  options: { value: T; label: string }[]
  icon?: Component
  /** Label above the track instead of a field row, for narrow columns. */
  stacked?: boolean
}>()

const id = useId()
</script>

<template>
  <component
    :is="props.label && !props.stacked ? UiFieldRow : 'div'"
    v-bind="
      props.label && !props.stacked
        ? { label: props.label, icon: props.icon ?? IconTag, labelId: id }
        : { class: 'flex min-w-0 flex-col gap-1.5' }
    "
  >
    <span v-if="label && stacked" :id="id" class="text-sm text-light-500">{{ label }}</span>
    <div
      role="radiogroup"
      :aria-labelledby="label ? id : undefined"
      class="flex min-w-0 gap-0.5 rounded-md border border-field-border bg-field-bg p-0.75"
      :class="label && !stacked ? 'flex-1 md:mr-auto md:max-w-80 md:min-w-60' : ''"
    >
      <button
        v-for="option in options"
        :key="option.value"
        type="button"
        role="radio"
        :aria-checked="model === option.value"
        class="h-7 min-w-0 flex-1 truncate rounded-sm px-2 text-sm font-semi-bold outline-none transition-colors focus-visible:shadow-focus-ring"
        :class="
          model === option.value ? 'bg-overlay text-white' : 'text-light-400 hover:text-white'
        "
        @click="model = option.value"
      >
        {{ option.label }}
      </button>
    </div>
  </component>
</template>