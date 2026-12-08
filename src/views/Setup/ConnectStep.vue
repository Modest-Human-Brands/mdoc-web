<script setup lang="ts">
import BrandMark from '@/components/ui/BrandMark.vue'
import { Form, useForm } from 'notform'
import { computed, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { z } from 'zod'
import IconHash from '~icons/lucide/hash'
import IconKey from '~icons/lucide/key-round'
import IconUser from '~icons/lucide/user'

import { ApiError } from '@/api'
import { verifyAccess } from '@/api/access'
import {
  accessErrors,
  emptyAccess,
  loadAccess,
  ORGANIZATIONS_KEY,
  safeNext,
  saveAccess,
  type Access,
} from '@/domain/access'
import { fromProfile, rememberOrganization } from '@/domain/organizations'

const route = useRoute()
const router = useRouter()

/** "Add organization" opens the form empty, keeping only the API key, and offers a way back. */
const adding = route.query.add === '1'
const initialAccess = (): Access =>
  adding ? { ...emptyAccess(), apiKey: loadAccess().apiKey } : loadAccess()

const accessSchema = z
  .object({ organizationId: z.string(), userId: z.string(), apiKey: z.string() })
  .superRefine((value, ctx) => {
    for (const [path, message] of Object.entries(accessErrors(value)))
      if (message) ctx.addIssue({ code: 'custom', path: [path], message })
  })

// Only what this browser saved is offered back; runtime config and .env are never shown here.
const form = useForm({ schema: accessSchema, initialValues: initialAccess() })
const busy = ref(false)
const serverError = ref('')

const fields = [
  {
    key: 'organizationId',
    label: 'Organization ID',
    icon: IconHash,
    placeholder: 'Your organization ID',
    autocomplete: 'organization',
  },
  {
    key: 'userId',
    label: 'Member ID',
    icon: IconUser,
    placeholder: 'Your member ID',
    autocomplete: 'username',
  },
  {
    key: 'apiKey',
    label: 'API key',
    icon: IconKey,
    placeholder: '••••••••••••',
    autocomplete: 'current-password',
    type: 'password',
  },
] as const

/** Continue stays off until all three details are typed. */
const ready = computed(() => fields.every(({ key }) => form.values[key].trim() !== ''))
const errorOf = (key: keyof Access) => form.field(key).errors[0]?.message

// Once a submit showed errors, they follow the typing.
watch(
  () => ({ ...form.values }),
  () => {
    if (form.errors.length) void form.validate()
  },
)

async function connect() {
  serverError.value = ''
  if ((await form.validate()).issues) return
  const access: Access = { ...form.values }
  busy.value = true
  try {
    const profile = await verifyAccess(access)
    saveAccess(access)
    rememberOrganization(ORGANIZATIONS_KEY, fromProfile(access, profile))
    // A full load, so the API client and every store start from the saved details.
    window.location.assign(
      `${import.meta.env.BASE_URL.replace(/\/$/, '')}${safeNext(route.query.next)}`,
    )
  } catch (error) {
    serverError.value =
      error instanceof ApiError ? error.message : 'Could not reach MDoc. Try again in a moment.'
    busy.value = false
  }
}
</script>

<template>
  <main class="grid min-h-full place-items-center bg-dark-400 p-4">
    <Form
      :form="form"
      class="flex w-full max-w-md flex-col gap-5 rounded-2xl bg-dark-500 p-6"
      aria-labelledby="connect-title"
      novalidate
      @submit.prevent="connect"
    >
      <BrandMark />

      <h1 id="connect-title" class="text-lg font-medium text-white">Connect to MDoc</h1>
      <p class="text-sm text-light-500">
        The organization scopes what you see. The API key grants access. Details stay in this
        browser.
      </p>

      <div>
        <div v-for="field in fields" :key="field.key">
          <label class="flex items-center gap-3 border-b border-white/10 py-4">
            <span class="flex w-36 shrink-0 items-center gap-2 text-sm text-light-500">
              <component :is="field.icon" class="size-4 opacity-70" aria-hidden="true" />
              {{ field.label }}
            </span>
            <input
              v-model="form.values[field.key]"
              :type="'type' in field ? field.type : 'text'"
              :placeholder="field.placeholder"
              :autocomplete="field.autocomplete"
              autocapitalize="off"
              spellcheck="false"
              :aria-invalid="!!errorOf(field.key)"
              class="min-w-0 flex-1 bg-transparent text-sm text-white outline-none placeholder:text-light-500"
            />
          </label>
          <p v-if="errorOf(field.key)" role="alert" class="pt-1.5 text-xs text-alert-500">
            {{ errorOf(field.key) }}
          </p>
        </div>
      </div>

      <p v-if="serverError" role="alert" class="text-sm text-alert-500">{{ serverError }}</p>

      <button
        type="submit"
        :disabled="busy || !ready"
        class="h-10 w-full cursor-pointer rounded-md bg-white text-sm font-medium text-dark-400 disabled:cursor-not-allowed disabled:bg-overlay disabled:text-light-500"
      >
        {{ busy ? 'Checking…' : 'Continue' }}
      </button>
      <button
        v-if="adding"
        type="button"
        class="-mt-3 w-full cursor-pointer text-center text-sm text-light-400 hover:text-white"
        @click="router.push(safeNext(undefined))"
      >
        Cancel
      </button>
    </Form>
  </main>
</template>