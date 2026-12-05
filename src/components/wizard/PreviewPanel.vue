<script setup lang="ts">
import IconFile from '~icons/lucide/file-text'
import { useElementSize, useTimeoutFn } from '@vueuse/core'
import {
  computed,
  defineAsyncComponent,
  onBeforeUnmount,
  onDeactivated,
  ref,
  useTemplateRef,
  watch,
} from 'vue'

import type { SignerField, TemplatePage } from '@/api'
import UiDocToolbar from '@/components/ui/UiDocToolbar.vue'
import UiPageRail from '@/components/ui/UiPageRail.vue'
import { blobFromUrl, pdfFileName, printUrl, saveBlob } from '@/domain/download'
import { mostVisiblePage } from '@/domain/pages'
import { marksFor, type FieldMark } from '@/domain/signing'
import { lastShown, showStage } from '@/composables/previewStage'

import ImagePages from './ImagePages.vue'

const PdfDocument = defineAsyncComponent(() => import('./PdfDocument.vue'))

const props = defineProps<{
  label: string
  url: string | null
  pages?: TemplatePage[]
  loading?: boolean
  error?: string | null
  fetchDownload?: () => Promise<Blob>
  downloadName?: string
  resetKey?: string | null
  fields?: SignerField[]
  /** Hand the toolbar's download to the parent (it opens its own dialog). */
  interceptDownload?: boolean
  /** Full-bleed viewer: page thumbnails on the left instead of a framed card. */
  viewer?: boolean
  closable?: boolean
}>()

const emit = defineEmits<{
  mark: [mark: FieldMark]
  loadFailed: [url: string]
  downloadRequested: []
  close: []
  pageCount: [count: number]
}>()

const PAGE_WIDTH = 520
const MIN_ZOOM = 50
const FIT_FLOOR = 25
const MAX_ZOOM = 200
const STAGE_PADDING = 24

const userZoom = ref<number | null>(null)
const page = ref(1)
const pageCount = ref(1)
const aspect = ref(Math.SQRT2)
const renderError = ref<string | null>(null)
const downloading = ref(false)
const downloadError = ref<string | null>(null)

const stage = useTemplateRef<HTMLElement>('stage')
const { width: stageWidth, height: stageHeight } = useElementSize(stage)

watch(
  () => props.resetKey,
  () => {
    page.value = 1
    stage.value?.scrollTo({ top: 0 })
  },
)
watch(
  () => props.url,
  () => (renderError.value = null),
)

const fitZoom = computed(() => {
  if (stageWidth.value <= 0 || stageHeight.value <= 0) return 100
  const byHeight = (stageHeight.value - STAGE_PADDING) / (PAGE_WIDTH * aspect.value)
  const byWidth = (stageWidth.value - STAGE_PADDING) / PAGE_WIDTH
  const fit = Math.floor(Math.min(byHeight, byWidth) * 100)
  // A phone is narrower than the smallest zoom step, so fitting may go below it.
  return Math.min(MAX_ZOOM, Math.max(FIT_FLOOR, fit))
})

const zoom = computed({
  get: () => userZoom.value ?? Math.min(100, fitZoom.value),
  set: (value: number) => (userZoom.value = value),
})

const pageWidth = computed(() => (PAGE_WIDTH * zoom.value) / 100)
const hasImages = computed(() => (props.pages?.length ?? 0) > 0)
const active = computed(() => hasImages.value || props.url !== null || layers.value.length > 0)

interface Layer {
  id: number
  url: string | null
  pages: TemplatePage[] | null
  ready: boolean
}

const layers = ref<Layer[]>([])
let nextLayerId = 0
const source = computed(() => {
  if (hasImages.value && props.pages) return `images:${props.pages.map((p) => p.url).join('|')}`
  return props.url ? `pdf:${props.url}` : null
})

watch(
  source,
  (key) => {
    const held = lastShown.value
    if (key === null) {
      layers.value = held
        ? [{ id: nextLayerId++, url: held.url, pages: held.pages, ready: true }]
        : []
      return
    }
    const shown =
      [...layers.value].reverse().find((layer) => layer.ready) ??
      (held ? { id: nextLayerId++, url: held.url, pages: held.pages, ready: true } : undefined)
    const incoming: Layer = {
      id: nextLayerId++,
      url: hasImages.value ? null : props.url,
      pages: hasImages.value ? (props.pages ?? null) : null,
      ready: false,
    }
    layers.value = shown ? [shown, incoming] : [incoming]
  },
  { immediate: true },
)

const newestId = computed(() => layers.value[layers.value.length - 1]?.id ?? -1)
const newestReady = computed(() => layers.value[layers.value.length - 1]?.ready ?? false)

function layerClass(layer: Layer): string {
  if (layer.id === newestId.value) {
    return layer.ready ? 'opacity-100 blur-0' : 'opacity-0 blur-md'
  }
  return newestReady.value ? 'opacity-0 blur-lg' : 'opacity-100 blur-[3px]'
}

function markReady(id: number) {
  const layer = layers.value.find((item) => item.id === id)
  if (!layer || layer.ready) return
  layer.ready = true
  if (id !== newestId.value) return
  showStage({ url: layer.url, pages: layer.pages })
  layers.value = layers.value.filter((item) => item.id >= id)
}

function holdStage() {
  const newest = layers.value[layers.value.length - 1]
  if (!newest?.ready || !newest.url || newest.pages) return
  const snapshot = captureSnapshot(newest.id)
  if (snapshot) showStage({ url: newest.url, pages: snapshot })
}

onDeactivated(holdStage)
onBeforeUnmount(holdStage)

function captureSnapshot(id: number): TemplatePage[] | null {
  const canvases = [
    ...(stage.value?.querySelectorAll<HTMLCanvasElement>(`[data-layer="${id}"] canvas`) ?? []),
  ]
  if (canvases.length === 0) return null
  return canvases.map((canvas) => ({
    url: canvas.toDataURL('image/jpeg', 0.92),
    width: canvas.width,
    height: canvas.height,
  }))
}

function onLayerPages(id: number, count: number) {
  if (id === newestId.value) onPages(count)
}

function onLayerAspect(id: number, ratio: number) {
  if (id === newestId.value) aspect.value = ratio
}

function onPdfAspect(id: number, ratio: number) {
  onLayerAspect(id, ratio)
  markReady(id)
}

function onPdfFailed(layer: Layer, message: string) {
  renderError.value = message
  if (layer.id === newestId.value && layer.url) emit('loadFailed', layer.url)
}

function onPages(count: number) {
  pageCount.value = count
  emit('pageCount', count)
  if (page.value > count) page.value = count
}

let jumping = false
const jump = useTimeoutFn(() => endJump(), 900, { immediate: false })
let frame = 0

function pageBoxes() {
  const container = stage.value
  if (!container) return []
  const origin = container.getBoundingClientRect().top
  return [...container.querySelectorAll<HTMLElement>('[data-newest] [data-page]')].map((el) => {
    const rect = el.getBoundingClientRect()
    return { top: rect.top - origin, bottom: rect.bottom - origin }
  })
}

function onScroll() {
  if (jumping || frame) return
  frame = requestAnimationFrame(() => {
    frame = 0
    const container = stage.value
    if (!container) return
    page.value = mostVisiblePage(pageBoxes(), 0, container.clientHeight)
  })
}

function endJump() {
  jumping = false
  jump.stop()
}

function goToPage(target: number) {
  const container = stage.value
  const el = container?.querySelector<HTMLElement>(`[data-page="${target}"]`)
  page.value = target
  if (!container || !el) return
  jumping = true
  jump.start()
  const offset = el.getBoundingClientRect().top - container.getBoundingClientRect().top
  container.scrollTo({ top: container.scrollTop + offset - STAGE_PADDING / 2, behavior: 'smooth' })
}

function focusMark(key: string) {
  const marks = stage.value?.querySelectorAll<HTMLElement>('[data-newest] [data-mark]') ?? []
  const target = [...marks].find((mark) => mark.dataset.mark === key)
  if (!target) return
  target.focus({ preventScroll: true })
  target.scrollIntoView({ block: 'center', behavior: 'smooth' })
}

defineExpose({ focusMark })

let scrolledToMarks = ''

watch(
  () => [newestReady.value, pageCount.value, props.fields] as const,
  ([ready, count, fields]) => {
    const first = ready && fields?.length ? marksFor(fields, count)[0] : undefined
    const key = first ? `${props.resetKey}:${count}:${fields?.length}` : ''
    if (!first || key === scrolledToMarks) return
    scrolledToMarks = key
    if (first.page > 1) goToPage(first.page)
  },
)

function print() {
  if (props.url) printUrl(props.url)
}

async function download() {
  if (props.interceptDownload) return emit('downloadRequested')
  if (!props.url || downloading.value) return
  downloading.value = true
  downloadError.value = null
  try {
    const blob = props.fetchDownload ? await props.fetchDownload() : await blobFromUrl(props.url)
    saveBlob(blob, pdfFileName(props.downloadName ?? props.label))
  } catch (e) {
    downloadError.value = e instanceof Error ? e.message : 'Download failed.'
  } finally {
    downloading.value = false
  }
}

let drag: { x: number; y: number; left: number; top: number } | null = null

function onPointerDown(event: PointerEvent) {
  if (!stage.value || event.button !== 0) return
  if ((event.target as HTMLElement | null)?.closest('[data-mark]')) return
  drag = {
    x: event.clientX,
    y: event.clientY,
    left: stage.value.scrollLeft,
    top: stage.value.scrollTop,
  }
  stage.value.setPointerCapture(event.pointerId)
}

function onPointerMove(event: PointerEvent) {
  if (!drag || !stage.value) return
  stage.value.scrollLeft = drag.left - (event.clientX - drag.x)
  stage.value.scrollTop = drag.top - (event.clientY - drag.y)
}

function onPointerUp(event: PointerEvent) {
  drag = null
  stage.value?.releasePointerCapture(event.pointerId)
}
</script>

<template>
  <section
    class="flex min-w-0 flex-1 overflow-hidden"
    :class="
      viewer
        ? 'flex-row bg-dark-400'
        : [
            'flex-col gap-6 rounded-xl border px-8 py-6 max-md:gap-2 max-md:px-4 max-md:py-2',
            !active && !loading && !error ? 'border-dark-600 bg-dark-500' : 'border-transparent',
          ]
    "
    aria-label="Document preview"
  >
    <aside
      v-if="viewer"
      class="no-scrollbar flex w-50 shrink-0 flex-col items-center gap-4 overflow-y-auto border-r border-dark-600 px-5 py-5"
      :class="
        closable
          ? 'max-md:absolute max-md:top-2 max-md:left-2 max-md:z-30 max-md:w-auto max-md:rounded-full max-md:border-0 max-md:bg-dark-500 max-md:p-0 max-md:[&>*:not([aria-label=Close])]:hidden'
          : 'max-md:hidden'
      "
      aria-label="Pages"
    >
      <slot name="rail-top" />
      <button
        v-if="closable"
        type="button"
        class="flex size-8 items-center justify-center self-start text-light-400 hover:text-white"
        aria-label="Close"
        @click="emit('close')"
      >
        ✕
      </button>
      <button
        v-for="n in active ? pageCount : 0"
        :key="n"
        type="button"
        class="flex w-full flex-col items-center gap-2 outline-none"
        :aria-label="`Page ${n}`"
        :aria-current="page === n ? 'page' : undefined"
        @click="goToPage(n)"
      >
        <span
          class="flex aspect-[3/4] w-full flex-col gap-1.5 rounded-sm border-2 bg-white p-3"
          :class="page === n ? 'border-accent-500' : 'border-transparent'"
          aria-hidden="true"
        >
          <span class="h-1 w-3/5 bg-light-600" />
          <span class="h-1 w-4/5 bg-light-600" />
          <span class="h-1 w-2/3 bg-light-600" />
        </span>
        <span class="text-xs text-light-400">{{ n }}</span>
      </button>
    </aside>
    <header v-if="!viewer" class="flex h-4.25 items-center justify-between">
      <h2 class="text-sm font-semi-bold text-light-400">{{ label }}</h2>
      <Transition
        enter-active-class="transition duration-200 ease-out"
        enter-from-class="opacity-0"
        leave-active-class="transition duration-200 ease-in"
        leave-to-class="opacity-0"
      >
        <span
          v-if="(loading && url) || (layers.length > 0 && !newestReady && !renderError)"
          class="flex items-center gap-2 text-xs text-light-400"
          role="status"
        >
          <span
            class="size-3 animate-spin rounded-full border-2 border-light-500 border-t-transparent"
            aria-hidden="true"
          />
          Updating…
        </span>
      </Transition>
    </header>

    <div class="relative flex min-h-0 min-w-0 flex-1 items-center justify-center">
      <div
        v-if="loading && (url || hasImages)"
        class="absolute inset-x-0 top-0 z-10 h-0.5 animate-pulse bg-accent-400"
        role="progressbar"
        aria-label="Rendering preview"
      />
      <div
        v-if="!active && !error && !loading"
        class="flex max-w-64 flex-col items-center gap-2 text-center"
        data-testid="preview-empty"
      >
        <IconFile class="size-8 text-light-400" aria-hidden="true" />
        <p class="text-base font-semi-bold text-white">Nothing to preview yet</p>
        <p class="text-sm text-light-400">Pick a template on the left to see it here.</p>
      </div>
      <p v-else-if="!active && loading" class="text-sm text-light-400" role="status">
        Rendering preview…
      </p>

      <div
        v-if="active"
        ref="stage"
        class="no-scrollbar size-full touch-none overflow-auto max-md:touch-pan-y"
        :class="zoom > fitZoom ? 'cursor-grab active:cursor-grabbing' : ''"
        data-testid="preview-stage"
        @pointerdown="onPointerDown"
        @pointermove="onPointerMove"
        @pointerup="onPointerUp"
        @pointercancel="onPointerUp"
        @scroll.passive="onScroll"
        @scrollend="endJump"
      >
        <TransitionGroup
          tag="div"
          class="grid min-h-full min-w-full place-items-center p-3"
          leave-active-class="transition duration-500 ease-out"
          leave-to-class="opacity-0 blur-lg"
        >
          <div
            v-for="layer in layers"
            :key="layer.id"
            :data-layer="layer.id"
            class="col-start-1 row-start-1 transition-[opacity,filter] duration-500 ease-out"
            :class="[layerClass(layer), layer.id === newestId ? '' : 'pointer-events-none']"
            :data-newest="layer.id === newestId ? '' : undefined"
            :aria-hidden="layer.id === newestId ? undefined : true"
          >
            <ImagePages
              v-if="layer.pages"
              :pages="layer.pages"
              :width="pageWidth"
              @pages="onLayerPages(layer.id, $event)"
              @aspect="onLayerAspect(layer.id, $event)"
              @ready="markReady(layer.id)"
            />
            <PdfDocument
              v-else-if="layer.url"
              :url="layer.url"
              :width="pageWidth"
              :fields="fields"
              @pages="onLayerPages(layer.id, $event)"
              @mark="emit('mark', $event)"
              @aspect="onPdfAspect(layer.id, $event)"
              @failed="onPdfFailed(layer, $event)"
            />
          </div>
        </TransitionGroup>
      </div>

      <Transition
        enter-active-class="transition duration-200 ease-out"
        enter-from-class="opacity-0"
        leave-active-class="transition duration-200 ease-in"
        leave-to-class="opacity-0"
      >
        <p
          v-if="error || renderError || downloadError"
          class="absolute top-0 right-0 left-0 rounded-md bg-alert-600 px-3 py-2 text-xs font-semi-bold text-white"
          role="alert"
        >
          {{
            downloadError
              ? `Download failed: ${downloadError}`
              : `Preview failed: ${error ?? renderError}`
          }}
        </p>
      </Transition>

      <UiPageRail
        v-if="active && pageCount > 1 && !viewer"
        :model-value="page"
        :pages="pageCount"
        class="absolute top-1/2 right-4 -translate-y-1/2 max-md:hidden"
        @update:model-value="goToPage"
      />

      <div
        v-if="active && $slots.overlay"
        class="absolute bottom-16 left-1/2 -translate-x-1/2 max-md:inset-x-0 max-md:bottom-0 max-md:translate-x-0"
      >
        <slot name="overlay" />
      </div>

      <UiDocToolbar
        v-if="active"
        v-model:zoom="zoom"
        :download-disabled="downloading || !url"
        class="absolute bottom-2 left-1/2 -translate-x-1/2 max-md:hidden"
        @fit="userZoom = null"
        @print="print"
        @download="download"
      />
    </div>
  </section>
</template>