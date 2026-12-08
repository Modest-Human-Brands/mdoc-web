<script setup lang="ts">
import { onMounted, ref } from 'vue'

import { documentsApi } from '@/api'
import AppTopBar from '@/components/layout/AppTopBar.vue'
import { errorMessage } from '@/composables/useTemplates'
import { STATUS_FILTERS, type StatusFilter } from '@/domain/documents'

/** One count per status, read from each list's total; the list endpoint is the only source. */
const counts = ref<Record<StatusFilter, number> | null>(null)
const loading = ref(true)
const error = ref<string | null>(null)

async function load() {
  loading.value = true
  error.value = null
  try {
    const totals = await Promise.all(
      STATUS_FILTERS.map((status) =>
        documentsApi
          .list({ limit: 1, status: status === 'All' ? undefined : status })
          .then((response) => [status, response.pagination.total] as const),
      ),
    )
    counts.value = Object.fromEntries(totals) as Record<StatusFilter, number>
  } catch (e) {
    error.value = errorMessage(e)
  } finally {
    loading.value = false
  }
}

const LABELS: Record<StatusFilter, string> = {
  All: 'Documents',
  Draft: 'Draft',
  Ready: 'Ready',
  Delivered: 'Delivered',
  Void: 'Void',
}

onMounted(load)
</script>

<template>
  <div class="flex h-full min-h-0 flex-col bg-dark-400 text-white">
    <AppTopBar />
    <main class="flex flex-col gap-5 p-8 max-md:p-4" aria-label="Analytics">
      <div>
        <h2 class="text-xl font-semi-bold">Analytics</h2>
        <p class="text-xs text-light-400">Documents by status, across the organization.</p>
      </div>
      <p v-if="error" class="text-sm text-alert-400" role="alert">
        {{ error }}
        <button type="button" class="ml-2 underline" @click="load">Retry</button>
      </p>
      <p v-else-if="loading" class="text-sm text-light-400">Loading analytics…</p>
      <ul v-else-if="counts" class="grid grid-cols-5 gap-4 max-md:grid-cols-2">
        <li
          v-for="status in STATUS_FILTERS"
          :key="status"
          class="flex flex-col gap-1 rounded-md border border-dark-600 bg-dark-500 p-4"
        >
          <span class="text-xs text-light-400">{{ LABELS[status] }}</span>
          <span class="text-2xl font-semi-bold">{{ counts[status] }}</span>
        </li>
      </ul>
    </main>
  </div>
</template>