import { reactive } from 'vue'

export const LANG = reactive({})

export async function loadLang() {
  const locale = localStorage.getItem('lang') || 'zh-TW'
  try {
    const res = await fetch(`/lang/${locale}.json`)
    if (res.ok) {
      Object.assign(LANG, await res.json())
    }
  } catch (e) {
    console.warn('[lang] Failed to load', e)
  }
}
