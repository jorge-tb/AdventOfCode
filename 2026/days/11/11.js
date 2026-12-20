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

function answer_part1() {
    const text = fs.readFileSync('./input.txt', { encoding: 'utf-8' });
    // const text = fs.readFileSync('./example.txt', { encoding: 'utf-8' });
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

answer_part1();

'..'.substring()
// acc = -100
// f2(10)
// console.log(acc);
