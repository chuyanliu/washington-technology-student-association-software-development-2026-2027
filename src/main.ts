/**
 * main.ts
 *
 * Bootstraps Vuetify and other plugins then mounts the App`
 */

// Composables
import { createApp } from 'vue'

// Plugins
import { registerPlugins } from '@/plugins'

// Components
import App from './App.vue'

// Styles
import 'unfonts.css'
import './styles/tailwind.css'
import './styles/main.scss'
import './styles/AutumnNoteOverride.css'

// Simulated Server
import { Server } from './core/api/Server.ts'
Server.load().then(() => {
    // App Setup
    document.title = 'Curio App';

    // App Init
    const app = createApp(App)
    registerPlugins(app)
    app.mount('#app')
});