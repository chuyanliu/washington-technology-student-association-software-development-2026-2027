export function arrayShuffle<T>(array: T[]) {
    let index = array.length - 1;

    while (index > 0) {
        const offset = Math.floor(Math.random() * (index + 1));

        const temp = array[offset];
        array[offset] = array[index];
        array[index] = temp;

        index--;
    }
}