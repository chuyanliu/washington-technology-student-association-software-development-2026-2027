import { defineStore } from "pinia";
import { ref } from "vue";

type User = {
    uuid: string;
    username: string;
    first?: string;
    last?: string;
}

const demoUsers: User[] = [
    {
        uuid: 'e5499d60-a8f5-4e26-aea8-2f3e369a0a5b',
        username: 'jdoe',
        first: 'John',
        last: 'Doe'
    }
]

export const useUserStore = defineStore('user', {
    state: () => {
        const value = ref(demoUsers[0]);

        return value;
    }
});