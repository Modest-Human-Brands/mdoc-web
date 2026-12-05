<script setup lang="ts">
import IconText from '~icons/lucide/text'
import { useId, type Component } from 'vue'

import UiFieldRow from './UiFieldRow.vue'

const model = defineModel<string>({ default: '' })

withDefaults(
  defineProps<{
    label: string
    icon?: Component
    hint?: string
    placeholder?: string
    suffix?: string
    badge?: string
    multiline?: boolean
    numeric?: boolean
    readonly?: boolean
    type?: 'text' | 'password' | 'email' | 'tel' | 'date' | 'time' | 'number'
    rows?: number
    error?: string
  }>(),
  { type: 'text', rows: 3, icon: undefined },
)

const emit = defineEmits<{ badge: [] }>()
const id = useId()
</script>

<template>
  <UiFieldRow
    :label="label"
    :icon="icon ?? IconText"
    :hint="hint"
    :error="error"
    :for="id"
    :error-id="`${id}-error`"
    :top="multiline"
  >
    <div
      class="flex min-w-0 flex-1 gap-2 rounded-md border px-1.75 transition-colors"
      :class="[
        multiline ? 'min-h-18 items-start py-1.75' : 'h-9 items-center',
        error
          ? 'border-alert-500'
          : readonly
            ? 'border-transparent'
            : 'border-transparent focus-within:border-accent-400 focus-within:bg-field-hover focus-within:shadow-focus-ring',
      ]"
    >
      <textarea
        v-if="multiline"
        :id="id"
        v-model="model"
        :rows="rows"
        :placeholder="placeholder"
        :readonly="readonly"
        :aria-invalid="error ? true : undefined"
        :aria-describedby="error ? `${id}-error` : undefined"
        class="min-w-0 flex-1 resize-y bg-transparent text-sm text-white outline-none placeholder:text-light-500"
      />
      <input
        v-else
        :id="id"
        v-model="model"
        :type="type"
        :placeholder="placeholder"
        :readonly="readonly"
        :aria-invalid="error ? true : undefined"
        :aria-describedby="error ? `${id}-error` : undefined"
        class="min-w-0 flex-1 bg-transparent text-sm text-white outline-none placeholder:text-light-500"
        :class="numeric ? 'text-right' : ''"
      />
      <span v-if="suffix" class="shrink-0 text-xs text-light-400">{{ suffix }}</span>
      <button
        v-if="badge"
        type="button"
        class="shrink-0 rounded-sm bg-overlay px-2 py-0.5 text-xs font-semi-bold text-light-500 hover:text-white"
        @click="emit('badge')"
      >
        {{ badge }}
      </button>
    </div>
  </UiFieldRow>
</template>