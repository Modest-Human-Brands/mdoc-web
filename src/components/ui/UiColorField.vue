<script setup lang="ts">
import IconPalette from '~icons/lucide/palette'
import { computed, useId } from 'vue'

import { normalizeHex } from '@/domain/organization'

import UiFieldRow from './UiFieldRow.vue'

const model = defineModel<string>({ required: true })

defineProps<{ label: string }>()

const id = useId()
const invalid = computed(() => model.value.trim() !== '' && normalizeHex(model.value) === null)

function tidy() {
  const hex = normalizeHex(model.value)
  if (hex) model.value = hex
}
</script>

<template>
  <UiFieldRow
    :label="label"
    :icon="IconPalette"
    :for="id"
    :error="invalid ? 'Use a hex colour like #5945EA' : undefined"
    :error-id="`${id}-error`"
  >
    <div
      class="flex h-9 min-w-0 flex-1 items-center gap-2 rounded-md border px-1.75"
      :class="
        invalid
          ? 'border-alert-500'
          : 'border-transparent focus-within:border-accent-400 focus-within:bg-field-hover focus-within:shadow-focus-ring'
      "
    >
      <span class="relative size-5.5 shrink-0 overflow-hidden rounded-sm border border-dark-600">
        <span
          class="absolute inset-0"
          :style="{ backgroundColor: normalizeHex(model) ?? 'transparent' }"
        />
        <input
          type="color"
          :value="normalizeHex(model)?.toLowerCase() ?? '#000000'"
          class="absolute inset-0 size-full cursor-pointer opacity-0"
          :aria-label="`${label} colour picker`"
          @input="model = ($event.target as HTMLInputElement).value.toUpperCase()"
        />
      </span>
      <input
        :id="id"
        v-model="model"
        maxlength="7"
        spellcheck="false"
        :aria-invalid="invalid ? true : undefined"
        :aria-describedby="invalid ? `${id}-error` : undefined"
        class="min-w-0 flex-1 bg-transparent text-sm uppercase text-white outline-none"
        @blur="tidy"
      />
    </div>
  </UiFieldRow>
</template>