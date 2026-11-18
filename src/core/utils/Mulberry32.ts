// https://emanueleferonato.com/2026/01/08/understanding-how-to-use-mulberry32-to-achieve-deterministic-randomness-in-javascript/
export class Mulberry32 {
    private seed;

    constructor(seed: number) {
        this.seed = seed >>> 0;
    }

    next() {
        let t = this.seed += 0x6D2B79F5;
        t = Math.imul(t ^ (t >>> 15), t | 1);
        t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    }

    range(min: number, max: number) {
        return Math.floor(this.next() * (max - min + 1) + min);
    }
}