import { defineStore } from "pinia";
import { ref } from "vue";
import { Server, type TableUser } from "../api/Server.ts";

export const useUserStore = defineStore('user', {
    state: () => {
        // ref user for component reactivity
        const user = ref<TableUser | null>(null);

        return {
            user,

            /** logs in with the given user id using the server api */
            async login(uuid: string) {
                user.value = await Server.getUser(uuid);
            },
            /** logs into the demo account */
            async loginDemo() {
                await this.login('e5499d60-a8f5-4e26-aea8-2f3e369a0a5b');
            },

            /** @returns whether or not the user is currently logged in */
            isLoggedIn() {
                return user.value !== null;
            }
        };
    }
});