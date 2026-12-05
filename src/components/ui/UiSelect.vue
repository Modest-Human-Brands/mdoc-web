<script setup lang="ts" generic="T extends string">
import IconChevronDown from '~icons/lucide/chevron-down'
import IconList from '~icons/lucide/list'
import { useId, type Component } from 'vue'

import UiFieldRow from './UiFieldRow.vue'

const model = defineModel<T>({ required: true })

defineProps<{
  label: string
  options: readonly T[]
  icon?: Component
}>()

const id = useId()
</script>

<template>
  <UiFieldRow :label="label" :icon="icon ?? IconList" :for="id">
    <div
      class="relative flex h-9 min-w-0 flex-1 items-center rounded-md border border-transparent focus-within:border-accent-400 focus-within:bg-field-hover focus-within:shadow-focus-ring"
    >
      <select
        :id="id"
        v-model="model"
        class="size-full appearance-none truncate rounded-md bg-transparent pr-8 pl-1.75 text-sm text-white outline-none"
      >
        <option v-for="option in options" :key="option" :value="option" class="bg-dark-500">
          {{ option }}
        </option>
      </select>
      <IconChevronDown
        class="pointer-events-none absolute right-2 size-3.5 text-light-500"
        aria-hidden="true"
      />
    </div>
  </UiFieldRow>
</template>