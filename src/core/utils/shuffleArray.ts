export function shuffleArray<T>(array: T[], random: () => number = Math.random) {
    let index = array.length - 1;

    while (index > 0) {
        const offset = Math.floor(random() * (index + 1));

        const temp = array[offset];
        array[offset] = array[index];
        array[index] = temp;

        index--;
    }
}