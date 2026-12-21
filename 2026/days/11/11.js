import fs from 'fs';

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

answer_part2();
