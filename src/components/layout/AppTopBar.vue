<script setup lang="ts">
import { computed } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'

import MemberAvatar from '@/components/layout/MemberAvatar.vue'
import OrgSwitcher from '@/components/layout/OrgSwitcher.vue'
import { useCurrentProfile } from '@/composables/useCurrentProfile'
import { loadAccess, ORGANIZATIONS_KEY, safeNext, saveAccess } from '@/domain/access'
import type { SavedOrganization } from '@/domain/organizations'
import BrandMark from '@/components/ui/BrandMark.vue'
import UiButton from '@/components/ui/UiButton.vue'
import { STEPS } from '@/stores/wizard'

const route = useRoute()
const router = useRouter()

const access = loadAccess()
const profile = useCurrentProfile()

/** A full load, so every store and cache starts again for the chosen organization. */
function switchTo(entry: SavedOrganization) {
  saveAccess(entry)
  window.location.assign(router.resolve(safeNext(undefined)).href)
}

function addOrganization() {
  void router.push({ path: '/setup', query: { add: '1' } })
}

const onTerms = computed(() => String(route.name).startsWith('term'))
const NAV = [
  { to: '/documents', label: 'Documents', terms: false },
  { to: '/terms', label: 'Terms', terms: true },
] as const
const current = (terms: boolean) => route.name !== 'analytics' && onTerms.value === terms
</script>

<template>
  <header class="flex items-center justify-between gap-6 px-8 py-4 max-md:px-4">
    <div class="flex shrink-0 items-center gap-2">
      <RouterLink to="/documents" class="outline-none focus-visible:shadow-focus-ring">
        <BrandMark />
      </RouterLink>
      <span class="text-light-400" aria-hidden="true">/</span>
      <OrgSwitcher
        :storage-key="ORGANIZATIONS_KEY"
        :current="access"
        :profile="profile"
        @switch="switchTo"
        @add="addOrganization"
      />
    </div>
    <nav class="flex items-center gap-5 text-sm max-md:hidden" aria-label="Main">
      <RouterLink
        v-for="item in NAV"
        :key="item.to"
        :to="item.to"
        class="outline-none focus-visible:shadow-focus-ring"
        :class="
          current(item.terms) ? 'font-semi-bold text-white' : 'text-light-400 hover:text-white'
        "
        :aria-current="current(item.terms) ? 'page' : undefined"
      >
        {{ item.label }}
      </RouterLink>
    </nav>
    <div class="flex shrink-0 items-center gap-3">
      <UiButton variant="secondary" @click="router.push('/analytics')">Analytics</UiButton>
      <UiButton v-if="onTerms" @click="router.push('/terms/new')">New term</UiButton>
      <UiButton v-else @click="router.push(STEPS[0].path)">New document</UiButton>
      <MemberAvatar :name="profile?.member.name" />
    </div>
  </header>
</template>