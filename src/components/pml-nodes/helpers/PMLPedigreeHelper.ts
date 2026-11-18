import { Mulberry32 } from "@/core/utils/Mulberry32.ts";

export class PMLPedigreeHelper { }

enum Gender {
    Male,
    Female
}

enum InfectionType {
    Mitochondrial,
    XLinkedDominant,
    XLinkedRecessive,
    YLinked,
    AutosomalDominant,
    AutosomalRecessive
}

class Pedigree {
    random: Mulberry32;
    private generations: Generation[] = [];
    constructor(seed: number, generationCount: number, couplesPerGenerationMin: number, couplesPerGenerationMax: number, childCountMin: number, childCountMax: number) {
        this.random = new Mulberry32(seed);
        this.random.next(); // float [0,1)
        this.random.range(0, 100); // int [0,100]
    }
}

class Generation {
    private pedigree: Pedigree;
    constructor(pedigree: Pedigree, individuals: Person[]) {
        this.pedigree = pedigree;
    }
}

class Person {
}