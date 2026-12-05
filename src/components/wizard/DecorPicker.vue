<script setup lang="ts">
import IconChevronDown from '~icons/lucide/chevron-down'
import IconImage from '~icons/lucide/image'
import { computed, onMounted, ref, useId, type Component } from 'vue'

import { decorApi, resolveApiUrl, type DecorSummary } from '@/api'
import UiFieldRow from '@/components/ui/UiFieldRow.vue'
import { errorMessage } from '@/composables/useTemplates'
import { recentDecor } from '@/composables/useRecentDecor'
import { decorKind, describeDecor } from '@/domain/decor'

import DecorDialog from './DecorDialog.vue'

const model = defineModel<string>({ default: '' })

const builtinCache = new Map<string, Promise<DecorSummary[]>>()

function loadBuiltins(slot: string | undefined): Promise<DecorSummary[]> {
  const key = slot ?? ''
  let pending = builtinCache.get(key)
  if (!pending) {
    pending = decorApi.list(slot)
    builtinCache.set(key, pending)
    pending.catch(() => builtinCache.delete(key))
  }
  return pending
}

const props = defineProps<{
  label: string
  widget: 'decor' | 'image'
  decorSlot?: string
  hint?: string
  error?: string
  icon?: Component
}>()

const id = useId()
const builtins = ref<DecorSummary[]>([])
const problem = ref<string | null>(null)
const open = ref(false)

const kind = computed(() => decorKind(model.value))
const builtin = computed(() => builtins.value.find((decor) => decor.id === model.value.trim()))
const uploaded = computed(() => recentDecor.value.find((item) => item.id === model.value.trim()))
const preview = computed(() => {
  const url = builtin.value?.thumbUrl ?? uploaded.value?.url
  return url ? resolveApiUrl(url) : ''
})
const summary = computed(() => {
  if (kind.value === 'none') return 'None'
  return builtin.value?.label ?? describeDecor(model.value)
})

onMounted(async () => {
  if (props.widget !== 'decor') return
  try {
    builtins.value = await loadBuiltins(props.decorSlot)
  } catch (error) {
    problem.value = errorMessage(error)
  }
})

function use(value: string) {
  model.value = value
  open.value = false
}
</script>

<template>
  <div class="flex min-w-0 flex-col">
    <UiFieldRow :label="label" :icon="icon ?? IconImage" :hint="hint" :error="error" :for="id">
      <button
        :id="id"
        type="button"
        class="flex h-9 min-w-0 flex-1 items-center gap-2 rounded-md border border-transparent px-1.75 text-left text-sm text-white outline-none hover:bg-field-hover focus-visible:shadow-focus-ring"
        :aria-label="`${label}: ${summary}`"
        aria-haspopup="dialog"
        @click="open = true"
      >
        <img v-if="preview" :src="preview" alt="" class="size-6 shrink-0 rounded-sm object-cover" />
        <span class="min-w-0 flex-1 truncate">{{ summary }}</span>
        <IconChevronDown class="size-3.5 shrink-0 text-light-500" aria-hidden="true" />
      </button>
    </UiFieldRow>

    <DecorDialog
      :open="open"
      :title="widget === 'decor' ? 'Choose decor' : 'Choose image'"
      :value="model"
      :builtins="builtins"
      :builtin-problem="problem"
      @close="open = false"
      @use="use"
    />
  </div>
</template>