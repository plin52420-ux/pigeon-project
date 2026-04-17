import { createRouter, createWebHistory } from 'vue-router'

const routes = [
  { path: '/', name: 'index', component: () => import('./views/IndexView.vue') },
  { path: '/race/:id', name: 'race-detail', component: () => import('./views/RaceDetailView.vue') },
  { path: '/control', name: 'control', component: () => import('./views/ControlView.vue') },
]

export default createRouter({
  history: createWebHistory(),
  routes,
})
