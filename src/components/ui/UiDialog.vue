<script setup lang="ts">
import { onMounted, useTemplateRef, watch } from 'vue'

const props = defineProps<{
  open: boolean
  title: string
}>()

const emit = defineEmits<{ close: [] }>()

const dialog = useTemplateRef<HTMLDialogElement>('dialog')

function sync() {
  const element = dialog.value
  if (!element) return
  if (props.open && !element.open) element.showModal()
  else if (!props.open && element.open) element.close()
}

watch(() => props.open, sync, { flush: 'post' })
onMounted(sync)
</script>

<template>
  <dialog
    ref="dialog"
    class="m-auto w-full max-w-120 rounded-2xl border border-dark-600 bg-dark-500 p-0 text-white backdrop:bg-black/60 max-md:mb-0 max-md:max-h-[90dvh] max-md:max-w-full max-md:rounded-b-none max-md:border-x-0 max-md:border-b-0"
    :aria-label="title"
    @close="emit('close')"
    @click.self="emit('close')"
  >
    <div class="flex flex-col gap-4 p-6 max-md:p-4 max-md:pt-3">
      <span class="h-1 w-10 self-center rounded-full bg-dark-600 md:hidden" aria-hidden="true" />
      <h2 class="text-lg font-semi-bold max-md:text-center">{{ title }}</h2>
      <slot />
    </div>
  </dialog>
</template>