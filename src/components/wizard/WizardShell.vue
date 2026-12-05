<script setup lang="ts">
import { onDeactivated, ref } from 'vue'
import { useRouter } from 'vue-router'

import UiButton from '@/components/ui/UiButton.vue'
import UiStepper from '@/components/ui/UiStepper.vue'
import { BRAND_PATH, STEPS, useWizardStore } from '@/stores/wizard'

defineProps<{
  step?: number
  title: string
  subtitle: string
  /** Extra button under the full-screen preview on phones. */
  previewAction?: string
  /** Set when there is nothing to preview yet. */
  noPreview?: boolean
}>()

const emit = defineEmits<{ close: []; previewAction: [] }>()

// Phones have no room beside the form, so the preview takes the screen when asked for.
const previewing = ref(false)
onDeactivated(() => (previewing.value = false))

const router = useRouter()
const wizard = useWizardStore()

function changeBranding() {
  void router.push({ path: BRAND_PATH, query: { from: router.currentRoute.value.fullPath } })
}

async function cancel() {
  if (
    wizard.templateId !== null &&
    !window.confirm('Discard this document? Everything entered so far is removed from this device.')
  ) {
    return
  }
  wizard.reset()
  await router.push(STEPS[0].path)
}
</script>

<template>
  <div
    class="relative flex h-full min-h-0 gap-3 overflow-hidden bg-dark-400 p-3 max-md:flex-col max-md:gap-2 max-md:p-0"
  >
    <section
      class="flex w-160 shrink-0 flex-col gap-6 px-8 py-6 max-md:w-full max-md:gap-4 max-md:px-4 max-md:py-4"
      :class="previewing ? 'max-md:pb-0' : 'max-md:min-h-0 max-md:flex-1'"
      aria-label="New document wizard"
    >
      <header class="flex items-center justify-between gap-3">
        <div class="flex items-center gap-2">
          <span
            class="flex size-6 items-center justify-center rounded-sm bg-white text-xs font-bold text-dark-400"
            aria-hidden="true"
          >
            M
          </span>
          <h1 class="text-base font-bold text-white">MDoc</h1>
        </div>
        <div class="flex items-center gap-4 max-md:gap-3">
          <button
            v-if="step !== undefined"
            type="button"
            class="text-sm text-light-500 outline-none hover:text-white focus-visible:shadow-focus-ring"
            @click="router.push('/documents')"
          >
            Documents
          </button>
          <button
            v-if="step !== undefined"
            type="button"
            class="rounded-full border border-dark-600 bg-dark-500 px-3 py-1 text-xs whitespace-nowrap font-semi-bold text-white outline-none hover:bg-dark-600 focus-visible:shadow-focus-ring"
            @click="changeBranding"
          >
            <span class="max-md:hidden">Change branding</span
            ><span class="md:hidden">Branding</span>
          </button>
          <button
            type="button"
            class="text-sm text-light-500 outline-none hover:text-white focus-visible:shadow-focus-ring"
            @click="step === undefined ? emit('close') : cancel()"
          >
            {{ step === undefined ? 'Close' : 'Cancel' }}
          </button>
        </div>
      </header>

      <UiStepper v-if="step !== undefined" :steps="STEPS.map((s) => s.label)" :current="step" />

      <div
        class="flex min-h-0 flex-1 flex-col gap-3.5 overflow-y-auto pr-1 scrollbar-none"
        :class="previewing ? 'max-md:hidden' : ''"
      >
        <div class="flex flex-col gap-1">
          <h2 class="text-xl font-semi-bold tracking-tight break-words text-white">{{ title }}</h2>
          <p class="text-sm text-light-400">{{ subtitle }}</p>
        </div>
        <slot />
      </div>

      <footer class="flex flex-col gap-4 max-md:gap-3" :class="previewing ? 'max-md:hidden' : ''">
        <hr class="h-px border-0 bg-dark-600" />
        <div class="flex min-h-9.25 flex-wrap items-center justify-between gap-4 max-md:gap-2">
          <p class="text-sm text-light-400" role="status">
            <slot name="note" />
          </p>
          <div class="ml-auto flex items-center gap-2 max-md:flex-wrap max-md:justify-end">
            <UiButton
              v-if="$slots.preview && !noPreview"
              variant="ghost"
              class="md:hidden"
              @click="previewing = true"
            >
              Preview
            </UiButton>
            <slot name="actions" />
          </div>
        </div>
      </footer>
    </section>

    <div
      class="flex min-h-0 min-w-0 flex-1"
      :class="previewing ? '' : 'max-md:invisible max-md:absolute max-md:inset-0 max-md:-z-10'"
    >
      <slot name="preview" />
    </div>
    <div v-if="previewing" class="flex justify-end gap-2 px-4 pb-4 md:hidden">
      <UiButton variant="ghost" @click="previewing = false">
        {{ step === 0 ? 'Back to templates' : 'Back to details' }}
      </UiButton>
      <UiButton v-if="previewAction" @click="emit('previewAction')">{{ previewAction }}</UiButton>
    </div>
  </div>
</template>