import fs from 'fs';
import { compact } from './utils.js';

class Command {
    constructor(f, c) {
        this.function = f;
        this.conditional = c;
    }

    apply() {
        if(this.conditional) {
            if (this.conditional()) this.function();
            return;
        } else
            this.function();
    }
}

let acc;
const f1 = (x) => acc = acc + x;
const f2 = (x) => acc = x - acc;
const c1 = (y) => acc < y;
const c2 = (y) => acc > y;

const NUM_REGEX = /[+-]?\d+/g;

function readExample() {
    return fs.readFileSync('./example.txt', { encoding: 'utf-8' });
}

function readInput() {
    return fs.readFileSync('./input.txt', { encoding: 'utf-8' });
}

function answer_part1() {
    const text = readInput();
    console.log(text);

    const commands = [];
    let f, c;
    text
        .split(/\r?\n/)
        .forEach(line => {
            const matches = [...line.matchAll(NUM_REGEX)];
            const funcArg = Number(matches[0][0]);
            const numAcc = [...line.substring(0, matches[0].index).matchAll(/acc/g)].length;
            if (numAcc == 2)
                f = () => f1(funcArg);
            else
                f = () => f2(funcArg);

            const condArg = matches.length == 2 ? Number(matches[1][0]) : undefined;
            if (condArg) {
                if (line.includes('<'))
                    c = () => c1(condArg);
                else
                    c = () => c2(condArg);
            }

            commands.push(new Command(f, c));
            c = undefined;
        });

    acc = 2026;
    commands.forEach(cmd => cmd.apply());
    console.log('Answer [Part 1]:', acc);
}

// answer_part1();


class Candidate {
    constructor(values, conditions) {
        this.values = values ?? [];
        this.conditions = conditions ?? [];
    }

    inherit() {
        return new Candidate([...this.values], [...this.conditions]);
    }

    getAdder(values) {
        return (acc) => values.reduce((total, v) => {
            if (v.type == OP_TYPE.SUM)
                return total + v.value;
            else if (v.type == OP_TYPE.ACC_SUBSTRACT)
                return v.value - total;
        }, acc);
    }
}

const OP_TYPE = {
    SUM: 1,
    ACC_SUBSTRACT: 2
}

function answer_part2() {
    // const text = readExample();
    const text = readInput();
    let candidates = [new Candidate()];
    let news = [];
    text
        .split(/\r?\n/)
        .forEach(line => {
            const matches = [...line.matchAll(NUM_REGEX)];
            const value = Number(matches[0][0]);
            const condValue = matches.length == 2 ? Number(matches[1][0]) : undefined;
            const isSum = () => [...line.substring(0, matches[0].index).matchAll(/acc/g)].length == 2;
            candidates.forEach(c => {
                let candidate1, candidate2;
                let posCond, negCond;

                candidate1 = c.inherit();
                let adder = c.getAdder(c.values);

                if (condValue !== undefined) {
                    candidate2 = c.inherit();
                    if (line.includes('<')) {
                        posCond = (acc) => adder(acc) < condValue;
                        negCond = (acc) => adder(acc) >= condValue;
                        candidate2.conditions.push(posCond);
                        candidate1.conditions.push(negCond);
                    }
                    else {
                        posCond = (acc) => adder(acc) > condValue;
                        negCond = (acc) => adder(acc) <= condValue;
                        candidate2.conditions.push(posCond);
                        candidate1.conditions.push(negCond);
                    }
                    isSum() ? candidate2.values.push({ value, type: OP_TYPE.SUM}) : candidate2.values.push({ value, type: OP_TYPE.ACC_SUBSTRACT });
                } else {
                    isSum() ? candidate1.values.push({ value, type: OP_TYPE.SUM }) : candidate1.values.push({ value, type: OP_TYPE.ACC_SUBSTRACT });
                }

                news.push(candidate1);
                if (candidate2) news.push(candidate2);
            });
            candidates = news;
            news = [];
        });

    const solutions = [];
    const goal = 2026;
    let acc;
    candidates.forEach(c => {
        if (c.getAdder(c.values)(0) - c.getAdder(c.values)(1) == -1)
            acc = goal - c.getAdder(c.values)(0);
        else
            acc = c.getAdder(c.values)(0) - goal;

        if (c.conditions.every(cond => cond(acc)))
            solutions.push(acc); 
    });

    console.log(`Answer [Part 2]: ${solutions} | Total: ${solutions.length}`);
}

// answer_part2();

// Note: non-scalable algorithm, but my suspicion is that the solution should be found as groups defined by ranges instead of individually.
function answer_part2_v2() {
    // const text = readExample();
    const text = readInput();
    let candidates = [{ require: 2026, lines: [] }];
    let news = [];
    const candidateSet = new Set();
    text
        .split(/\r?\n/)
        .reverse()
        .forEach(line => {
            console.log(line);
            const matches = [...line.matchAll(NUM_REGEX)];
            const value = Number(matches[0][0]);
            const condValue = matches.length == 2 ? Number(matches[1][0]) : undefined;
            const isSum = () => [...line.substring(0, matches[0].index).matchAll(/acc/g)].length == 2;
            console.log('candidates length:', candidates.length);
            candidates.forEach((c, i) => {
                let newRequire;
                if (isSum()) {
                    newRequire = c.require - value;
                } else {
                    newRequire = value - c.require;
                }

                let satisfied = false;
                let negCond;
                if (condValue) {
                    if (line.includes('<')) {
                        satisfied = newRequire < condValue;
                        negCond = (value) => value >= condValue;
                    }
                    else if (line.includes('>')) {
                        satisfied = newRequire > condValue;
                        negCond = (value) => value <= condValue;
                    }
                }
                
                if (condValue) {
                    if (satisfied && !candidateSet.has(newRequire))
                        news.push({ require: newRequire, lines: [...c.lines, line] });
                    if (!negCond(c.require)) {
                        console.log('removed element');
                        candidates = candidates.toSpliced(i, 1);
                    }
                }

                if (condValue === undefined) {
                    c.require = newRequire;
                    c.lines.push(line);
                }
                
            });

            news.forEach(c => candidateSet.add(c.require));
            candidates = candidates.concat(news);
            news = [];
        });

        console.log(candidates);
}


function answer_part2_v3() {
    // const text = readExample();
    const text = readInput();
    let candidates_v2 = [];
    let candidates_v2_prev = [2026, 2026];
    text
        .split(/\r?\n/)
        .reverse()
        .forEach((line, i) => {
            console.log(line);
            const matches = [...line.matchAll(NUM_REGEX)];
            const value = Number(matches[0][0]);
            const condValue = matches.length == 2 ? Number(matches[1][0]) : undefined;
            const isSum = [...line.substring(0, matches[0].index).matchAll(/acc/g)].length == 2;
            const isUpperLimit = (line) => (line.includes('>') && !isSum) || (line.includes('<') && isSum);

            for (let i = 0; i < candidates_v2_prev.length; i += 2) {
                const c = { range: [candidates_v2_prev[i], candidates_v2_prev[i + 1]] };
                if (condValue === undefined) {
                    if (isSum) {
                        c.range[0] = c.range[0] - value;
                        c.range[1] = c.range[1] - value;
                    } else {
                        c.range[0] = value - c.range[0];
                        c.range[1] = value - c.range[1];
                    }
                    c.range.sort((l1, l2) => l1 - l2);
                    compact(candidates_v2, c.range);
                }

                if (condValue !== undefined) {
                    // 0. Define preimage range
                    let preimageRange;
                    if (line.includes('<'))
                        preimageRange = [-Infinity, condValue - 1];
                    else
                        preimageRange = [condValue + 1, +Infinity];

                    // 1. Compute limit
                    let limit;
                    if (isSum) 
                        limit = value + condValue; // acc_post = x + acc_prev
                    else
                        limit = value - condValue; // acc_post = x - acc_prev

                    // 2. Compute candidate preimage range
                    let candidatePreimageRange = [0,0];
                    if (isSum) {
                        candidatePreimageRange[0] = c.range[0] - value;
                        candidatePreimageRange[1] = c.range[1] - value;
                    } else {
                        candidatePreimageRange[0] = value - c.range[0];
                        candidatePreimageRange[1] = value - c.range[1];
                    }
                    candidatePreimageRange.sort((l1, l2) => l1 - l2);
                    
                    // 3. Define image range
                    let imageRange;
                    if (isUpperLimit(line))
                        imageRange = [-Infinity, limit - 1];
                    else 
                        imageRange = [limit + 1, +Infinity];

                    // 4. Check if current solution intersects.
                    if (imageRange[0] <= c.range[0] && c.range[1] <= imageRange[1]) {
                        // Then impose candidate preimage range.
                        compact(candidates_v2, candidatePreimageRange);
                    } else if (!(c.range[1] < imageRange[0] || c.range[0] > imageRange[1])) {
                        // Then branching is necessary.
                        if (preimageRange[0] > candidatePreimageRange[0] && preimageRange[1] >= candidatePreimageRange[1])
                            compact(candidates_v2, [preimageRange[0], Math.min(candidatePreimageRange[1], preimageRange[1])]);
                        if (preimageRange[0] <= candidatePreimageRange[0] && preimageRange[1] < candidatePreimageRange[1])
                            compact(candidates_v2, [Math.max(preimageRange[0], candidatePreimageRange[0]), preimageRange[1]]);
                    }

                    // 5. Check if current candidate can still alive
                    if (c.range[0] < preimageRange[0] || c.range[1] > preimageRange[1]) {
                        if (c.range[0] < preimageRange[0])
                            compact(candidates_v2, [c.range[0], Math.min(...[preimageRange[0] - 1, c.range[1]])]);
                        if (c.range[1] > preimageRange[1])
                            compact(candidates_v2, [Math.max(...[preimageRange[1] + 1, c.range[0]]), c.range[1]]);
                    }
                }
            }

            candidates_v2_prev = candidates_v2;
            candidates_v2 = [];
        });

        console.log(candidates_v2_prev.length);
        console.log(candidates_v2_prev);
        console.log(countSolutions(candidates_v2_prev));
}

function countSolutions(candidates) {
    let total = 0;
    for (let i = 0; i < candidates.length; i += 2) {
        if (isFinite(candidates[i]) && isFinite(candidates[i + 1])) {
            total += Math.abs(candidates[i] - candidates[i + 1]) + 1;
        } else
            total++;
    }
    return total;
}


answer_part2_v3()