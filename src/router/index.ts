/**
 * router/index.ts
 *
 * Manual routes for ./src/pages/*.vue
 */

// Composables
import CourseEditorPage from '@/pages/CourseEditorPage.vue'
import CoursePlayerPage from '@/pages/CoursePlayerPage.vue'
import HomePage from '@/pages/HomePage.vue'
import UserPage from '@/pages/UserPage.vue'
import { createRouter, createWebHashHistory } from 'vue-router'

const router = createRouter({
  history: createWebHashHistory(import.meta.env.BASE_URL),
  routes: [
    {
      path: '/',
      component: HomePage,
    },
    {
      path: '/player/:courseId',
      component: CoursePlayerPage,
    },
    {
      path: '/editor/:courseId',
      component: CourseEditorPage,
    },
    {
      path: '/user/:userId',
      component: UserPage,
    },
  ],
})

export default router
