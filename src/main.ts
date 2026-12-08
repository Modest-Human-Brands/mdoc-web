import { createApp } from 'vue'
import { createPinia } from 'pinia'

import App from './App.vue'
import { UNAUTHORIZED_EVENT } from './api/http'
import { clearAccess } from './domain/access'
import { registerWebMcp } from './mcp/register'
import router from './router'
import { useWizardStore } from './stores/wizard'
import 'unfonts.css'
import './style.css'

const app = createApp(App)
const pinia = createPinia()

app.use(pinia)
app.use(router)

registerWebMcp({ wizard: useWizardStore(pinia), router })

// The API rejected the saved details: forget them and ask for them again.
window.addEventListener(UNAUTHORIZED_EVENT, () => {
  clearAccess()
  const { name, fullPath } = router.currentRoute.value
  if (name !== 'setup' && name !== 'sign')
    void router.push({ name: 'setup', query: { next: fullPath } })
})

app.mount('#app')