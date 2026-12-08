import { ref } from 'vue'

import { verifyAccess, type Profile } from '@/api/access'
import { loadAccess } from '@/domain/access'

let pending: Promise<Profile | null> | undefined

/** Who the saved details belong to, asked once per page load; null while unknown or on failure. */
export function useCurrentProfile() {
  const profile = ref<Profile | null>(null)
  pending ??= verifyAccess(loadAccess()).catch(() => null)
  void pending.then((value) => (profile.value = value))
  return profile
}