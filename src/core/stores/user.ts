import { defineStore } from "pinia";
import { ref } from "vue";
import { Server, type TableUser } from "../api/Server.ts";

export const useUserStore = defineStore('user', {
    state: () => {
        const user = ref<TableUser | null>(null);

        return {
            user,
            async login(uuid: string) {
                user.value = await Server.getUser(uuid);
            },
            async loginDemo() {
                await this.login('e5499d60-a8f5-4e26-aea8-2f3e369a0a5b');
            },
            isLoggedIn() {
                return user.value !== null;
            }
        };
    }
});