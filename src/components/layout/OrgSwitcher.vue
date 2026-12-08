<script setup lang="ts">
import { onClickOutside } from '@vueuse/core'
import { computed, ref, watch } from 'vue'
import IconCheck from '~icons/lucide/check'
import IconChevrons from '~icons/lucide/chevrons-up-down'
import IconPlus from '~icons/lucide/plus'
import IconX from '~icons/lucide/x'

import {
  forgetOrganization,
  fromProfile,
  listOrganizations,
  organizationKey,
  rememberOrganization,
  type AccessProfile,
  type SavedOrganization,
} from '@/domain/organizations'

/** Shows the organization in use and switches to, adds or forgets the others saved in this browser. */
const props = defineProps<{
  storageKey: string
  /** The details the app sends now. */
  current: { organizationId: string; userId: string; apiKey: string }
  /** `GET /api/access` for those details, once known. */
  profile: AccessProfile | null
}>()
const emit = defineEmits<{ switch: [entry: SavedOrganization]; add: [] }>()

const list = ref(listOrganizations(props.storageKey))
const activeKey = computed(() => organizationKey(props.current))
const isActive = (entry: SavedOrganization) => organizationKey(entry) === activeKey.value

// The organization in use joins the list once the API confirms who this is.
watch(
  () => props.profile,
  (profile) => {
    if (profile && props.current.organizationId && props.current.userId)
      list.value = rememberOrganization(props.storageKey, fromProfile(props.current, profile))
  },
  { immediate: true },
)

const label = computed(
  () => list.value.find(isActive)?.slug || props.profile?.organization.slug || 'Organization',
)

const open = ref(false)
const root = ref<HTMLElement | null>(null)
onClickOutside(root, () => (open.value = false))

function pick(entry: SavedOrganization) {
  open.value = false
  if (!isActive(entry)) emit('switch', entry)
}

function forget(entry: SavedOrganization) {
  list.value = forgetOrganization(props.storageKey, entry)
}

function add() {
  open.value = false
  emit('add')
}
</script>

<template>
  <div ref="root" class="relative" @keydown.esc="open = false">
    <button
      type="button"
      class="flex h-9 cursor-pointer items-center gap-2 rounded-md px-2 text-sm text-white outline-none hover:bg-white/5 focus-visible:ring-1 focus-visible:ring-white/40"
      aria-haspopup="menu"
      :aria-expanded="open"
      aria-label="Switch organization"
      @click="open = !open"
    >
      <span class="max-w-40 truncate">{{ label }}</span>
      <IconChevrons class="size-4 text-light-400" aria-hidden="true" />
    </button>
    <div
      v-if="open"
      role="menu"
      aria-label="Organizations"
      class="absolute top-11 left-0 z-30 w-72 rounded-lg border border-dark-600 bg-dark-500 p-1 shadow-lg"
    >
      <p class="px-3 pt-2 pb-1 text-xs text-light-400">Organizations</p>
      <p v-if="!list.length" class="px-3 py-2 text-sm text-light-400">None saved yet.</p>
      <div
        v-for="entry in list"
        :key="organizationKey(entry)"
        class="group flex items-center rounded-md hover:bg-white/5"
      >
        <button
          type="button"
          role="menuitemradio"
          :aria-checked="isActive(entry)"
          class="flex min-w-0 flex-1 cursor-pointer items-center gap-3 px-3 py-2 text-left outline-none focus-visible:ring-1 focus-visible:ring-white/40"
          @click="pick(entry)"
        >
          <span
            class="flex size-6 shrink-0 items-center justify-center rounded-sm border border-dark-600 text-xs text-white uppercase"
            aria-hidden="true"
          >
            {{ entry.slug.charAt(0) || '?' }}
          </span>
          <span class="flex min-w-0 flex-1 flex-col">
            <span class="truncate text-sm text-white">{{ entry.slug }}</span>
            <span class="truncate text-xs text-light-400">{{ entry.memberName }}</span>
          </span>
          <IconCheck v-if="isActive(entry)" class="size-4 shrink-0 text-white" aria-hidden="true" />
        </button>
        <button
          v-if="!isActive(entry)"
          type="button"
          class="mr-2 cursor-pointer rounded p-1 text-light-400 opacity-0 outline-none group-hover:opacity-100 hover:text-white focus-visible:opacity-100"
          :aria-label="`Forget ${entry.slug} in this browser`"
          @click="forget(entry)"
        >
          <IconX class="size-3.5" aria-hidden="true" />
        </button>
      </div>
      <div class="my-1 border-t border-dark-600" />
      <button
        type="button"
        role="menuitem"
        class="flex w-full cursor-pointer items-center gap-3 rounded-md px-3 py-2 text-sm text-white outline-none hover:bg-white/5 focus-visible:ring-1 focus-visible:ring-white/40"
        @click="add"
      >
        <IconPlus class="size-4" aria-hidden="true" />
        Add organization
      </button>
    </div>
  </div>
</template>