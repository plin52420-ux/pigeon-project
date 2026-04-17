import { createApp } from 'vue'
import PrimeVue from 'primevue/config'
import Aura from '@primeuix/themes/aura'
import ToastService from 'primevue/toastservice'
import ConfirmationService from 'primevue/confirmationservice'
import 'primeicons/primeicons.css'
import './style.css'
import App from './App.vue'
import router from './router.js'
import { loadLang } from './composables/useLang.js'

loadLang().then(() => {
  const app = createApp(App)
  app.use(router)
  app.use(PrimeVue, {
    theme: {
      preset: Aura,
      options: { darkModeSelector: false }
    }
  })
  app.use(ToastService)
  app.use(ConfirmationService)
  app.mount('#app')
})
