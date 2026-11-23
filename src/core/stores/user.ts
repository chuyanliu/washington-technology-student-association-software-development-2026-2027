import { defineStore } from "pinia";
import { ref } from "vue";
import { Server } from "../api/Server.ts";

export const useUserStore = defineStore('user', {
    state: () => {
        const user = ref<NonNullable<Awaited<ReturnType<typeof Server.getUser>>> | null>(null);

        return {
            user,
            async login(uuid: string) {
                user.value = await Server.getUser(uuid);
            },
            isLoggedIn() {
                return user.value !== null;
            }
        };
    }
});