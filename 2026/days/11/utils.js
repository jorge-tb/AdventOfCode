/**
 * Finds the index of the first equal or greater element of an ascending ordered list.
 * @param {number[]} list 
 * @param {number} element 
 */
export function binaryFindIndex(list, element) {
    let min = 0;
    let max = list.length - 1;
    let index;
    while (true) {
        index = Math.floor((min + max) / 2);
        if (list[index] == element)
            return index;
        else if (index == -1)
            return 0;
        else if (index == list.length - 1)
            return index;
        else if (min == max)
            return index;
        else if (list[index] >= element && (list[index - 1] < element || index == 0))
            return index;
        else if (list[index] < element && list[index + 1] >= element)
            return index + 1;
        else if (list[index] < element && list[index + 1] <= element) {
            if (index + 1 == max) return max;
            min = index;
        } else if (list[index] > element && list[index - 1] >= element) {
            if (index - 1 == min) return min;
            max = index;
        }
    }
}

export function compact(list, range) {
    const lowerIndex = binaryFindIndex(list, range[0]);
    const upperIndex = binaryFindIndex(list, range[1]);

    if (list.length == 0) {
        list.push(...range);
        return;
    }

    if (lowerIndex == upperIndex) {
        if (lowerIndex == 0) {
            if (range[1] < list[lowerIndex]) {
                // if (Math.abs(range[1] - list[lowerIndex]) == 1)
                //     return compact(list, [range[0], list[lowerIndex]]);
                list.unshift(...range);
            } else if (range[1] == list[lowerIndex]) {
                list[lowerIndex] = range[0];
            }
        } else if (lowerIndex == list.length - 1) {
            if (range[0] > list[lowerIndex]) {
                // if (Math.abs(range[0] - list[lowerIndex]) == 1)
                //     return compact(list, [list[lowerIndex], range[1]]);
                list.push(...range);
            } else if (range[0] == list[lowerIndex]) {
                list[lowerIndex] = range[1];
            }
        } else {
            if (range[0] > list[lowerIndex - 1] && range[1] < list[lowerIndex]) {
                if (Math.abs(range[0] - list[lowerIndex - 1]) == 1 && Math.abs(range[1] - list[lowerIndex]) == 1)
                    return compact(list, [list[lowerIndex - 1], list[lowerIndex]]);
                else if (Math.abs(range[0] - list[lowerIndex - 1]) == 1)
                    return compact(list, [list[lowerIndex - 1], range[1]]);
                else if (Math.abs(range[1] - list[lowerIndex]) == 1)
                    return compact(list, [range[0], list[lowerIndex]]);
                list.splice(lowerIndex, 0, ...range);
            } else if (range[0] == list[lowerIndex - 1] && range[1] < list[lowerIndex]) {
                list[lowerIndex - 1] = range[1];
            } else if (range[0] > list[lowerIndex - 1] && range[1] == list[lowerIndex]) {
                list[lowerIndex] = range[0];
            }
        }
    } else {
        let isLowerLimit = (index) => index % 2 == 0;
        let isUpperLimit = (index) => index % 2 != 0;
         
        let compacted = [];
        if (isLowerLimit(lowerIndex) && isUpperLimit(upperIndex)) {
            // case A: The lowerIndex points to a lower limit of some range and the upperIndex points to
            // some upper limit of another range.
            compacted = [
                Math.min(...[list[lowerIndex], range[0]]),
                Math.max(...[list[upperIndex], range[1]])
            ];
            list.splice(lowerIndex, upperIndex - lowerIndex + 1, ...compacted);
        } else if (!isLowerLimit(lowerIndex) && isUpperLimit(upperIndex)) {
            // case B: The lowerIndex points to an upper limit of some range and the upperIndex points to
            // some other upper limit of another range.
            compacted = [
                list[lowerIndex - 1],
                Math.max(...[list[upperIndex], range[1]])
            ];
            list.splice(lowerIndex - 1, upperIndex - lowerIndex + 2, ...compacted);
        } else if (isLowerLimit(lowerIndex) && !isUpperLimit(upperIndex)) {
            // case C: The lowerIndex points to a lower limit of some range and the upperIndex points to
            // some lower limit of another range.
            compacted = [
                Math.min(...[list[lowerIndex], range[0]]),
                range[1]
            ];
            list.splice(lowerIndex, upperIndex - lowerIndex, ...compacted);
        } else if (!isLowerLimit(lowerIndex) && !isUpperLimit(upperIndex)) {
            // case D: The lowerIndex points to an upper limit of some range and the upperIndex points to
            // some lower limit of another range.

            if (list[upperIndex] > range[1]) {
                compacted = [
                    list[lowerIndex - 1],
                    range[1]
                ];
                list.splice(lowerIndex - 1, upperIndex - lowerIndex + 1, ...compacted);
            } else {
                compacted = [
                    list[lowerIndex - 1],
                    list[upperIndex + 1]
                ];
                list.splice(lowerIndex - 1, upperIndex - lowerIndex + 3, ...compacted);
            }
        }
    }
}