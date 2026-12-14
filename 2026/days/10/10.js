import fs from 'fs';
import { isNativeError } from 'util/types';

const TIME_CRYSTAL_SYMBOL = '#';
const PATH_SYMBOL = '.';
const ROBOT_SYMBOL = '@';
const SHELTER_SYMBOL = 'S';

const MOVES = {
    UP: 'U',
    DOWN: 'D',
    RIGHT: 'R',
    LEFT: 'L'
}

/**
 * @typedef {{ x: number, y: number}} Coordinate
 * @typedef {{ pos: Coordinate, actions: string }} Candidate
 * @typedef {string[]} Region
 */

/**
 * Deserializes example.txt file.
 * @returns {Region[]}
 */
function readExample() {
    const exampleText = fs.readFileSync('./example.txt', { encoding: 'utf-8' });
    return _textToRegions(exampleText);
}

/**
 * Deserializes input.txt file.
 * @returns {Region[]}
 */
function readInput() {
    const inputText = fs.readFileSync('./input.txt', { encoding: 'utf-8' });
    return _textToRegions(inputText);
}

function _textToRegions(text) {
    const regions = [];
    let regionIdx = 0;
    text
        .split(/\r?\n/)
        .forEach(row => {
            if (row.length) {
                if(regions.length < regionIdx + 1) 
                    // Create new region as an empty array.
                    regions.push([]);
                regions[regionIdx].push(row);
            } else {
                regionIdx++;
            }
        });

    return regions;
}

const toKey = (object) => JSON.stringify(object);

// Move functions.
const leftMove = (position) => ({ x: position.x, y: position.y - 1 });
const rightMove = (position) => ({ x: position.x, y: position.y + 1 });
const upMove = (position) => ({ x: position.x - 1, y: position.y });
const downMove = (position) => ({ x: position.x + 1, y: position.y });

// Cell type functions.
const isPath = (region, position) => region[position.x][position.y] == PATH_SYMBOL;
const isTimeCrystal = (region, position) => region[position.x][position.y] == TIME_CRYSTAL_SYMBOL;
const isShelter = (region, position) => region[position.x][position.y] == SHELTER_SYMBOL;
const isRobot = (region, position) => region[position.x][position.y] == ROBOT_SYMBOL;


/**
 * Generates all valid positions in certain region from the specified origin position.
 * @param {Region} region
 * @param {Candidate} candidate
 * @returns {Candidate[]}
 */
function moves(region, candidate) {
    const validMoves = [];
    // Note: this condition is potentially wrong if to solve this puzzle some of the robots need to pass through the same shelter before finding its own.
    if (!isShelter(region, candidate.pos)) {
        if (tryMove(region, leftMove(candidate.pos)))
            validMoves.push({ 
                pos: leftMove(candidate.pos), 
                actions: [...candidate.actions, MOVES.LEFT]
            });
        if (tryMove(region, rightMove(candidate.pos)))
            validMoves.push({
                pos: rightMove(candidate.pos),
                actions: [...candidate.actions, MOVES.RIGHT]
            });
        if (tryMove(region, upMove(candidate.pos)))
            validMoves.push({
                pos: upMove(candidate.pos),
                actions: [...candidate.actions, MOVES.UP]
            });
        if (tryMove(region, downMove(candidate.pos)))
            validMoves.push({
                pos: downMove(candidate.pos),
                actions: [...candidate.actions, MOVES.DOWN]
            });
    }

    return validMoves;
}

/**
 * Validates a position.
 * @param {Region} region 
 * @param {Coordinate} position 
 */
function tryMove(region, position) {
    return isPath(region, position) || isShelter(region, position);
}

/**
 * Returns coordinates matched in the region by the specified symbol.
 * @param {Region} region 
 * @param {string} symbol 
 * @returns {Coordinate[]}
 */
function find(region, symbol) {
    if (![PATH_SYMBOL, ROBOT_SYMBOL, TIME_CRYSTAL_SYMBOL, SHELTER_SYMBOL].includes(symbol))
        throw new Error('Uknown symbol');
    
    const coordinates = [];
    region.forEach((r, i) => {
        for (let j = 0; j < r.length; j++) {
            if (r[j] == symbol)
                coordinates.push({ x: i, y: j });
        }
    });

    return coordinates;
}

// Note: 'findShortestPath' has enough performance to compute any path between robots and shelters.
// The idea is to compute all them obtaining a total ROBOTS x SHELTERS solutions and then combine them
// to figure out wich is the most efficient combination.
// Input: [[r1_solutions],[r2_solutions], ...[rk_solutions]] (length=k) considering there're K robots and shelters.

// Note: I should collapse options when they're the same... that's the only way to face 12!

/**
 * 
 * @param {number[][]} solutions 
 */
function findBestCombination(solutions) {
    let candidates = [{ visitedShelters: [], cost: 0 }];
    let done = false;
    let current, children;
    while (candidates.length > 0 && !done) {
        current = candidates.shift();
        children = combine(solutions, current);
        if (!children.length) {
            done = true;
        } else {
            candidates = candidates.concat(children);
        }
        candidates.sort((c1, c2) => c1.cost - c2.cost);
    }

    if (done)
        return current;
    else
        throw new Error('Not solved');
}

function findBestCombination_v2(solutions) {
    const compacted = collapse(solutions);
    let candidates = [{ visitedValues: [], cost: 0 }];
    let current, children;
    let done = false;
    while (candidates.length > 0 && !done) {
        current = candidates.shift();
        children = combine
    }

}

function collapse(solutions) {
    const map = new Map();
    for (let i = 0; i < solutions.length; i++) {
        if (map.has(i)) {

        } else {}
    }
}

function combine(solutions, candidate) {
    if (solutions.length == candidate.visitedShelters.length)
        return [];

    let combinations = solutions[candidate.visitedShelters.length].map((s, i) => {
        if (candidate.visitedShelters.includes(i))
            return null;
        else
            return { visitedShelters: [...candidate.visitedShelters, i], cost: candidate.cost + s }
    });
    return combinations.filter(c => c);
}

/**
 * Greedy BFS to obtain shortest connection between two points.
 * @param {Region} region 
 * @param {Coordinate} origin 
 * @param {Coordinate} dest 
 * @returns {Candidate}
 */
function findShortestPath(region, origin, dest) {
    const candidateSet = new Set([toKey(origin)]);

    let done = false;
    let current, children;
    let candidates = [{ pos: origin, actions: [] }];
    while (candidates.length > 0 && !done) {
        current = candidates.pop();
        children = moves(region, current);
        if (!children.length && isShelter(region, current.pos))
            done = true;
        else {
            // Discard already generated candidates.
            children = children.filter(c => !candidateSet.has(toKey(c.pos)));
            // Cache new candidates.
            children.forEach(c => candidateSet.add(toKey(c.pos)));
            // Add priority.
            children.forEach(c => c.priority = smartDistance(region, c.pos, dest));
            // Concat prioritized new candidates.
            candidates = candidates.concat(children);
        }
        // Sort by priority.
        candidates.sort((c1, c2) => c2.priority - c1.priority);
    }

    if (done)
        return current;
    else
        throw new Error('not solved');
}

/**
 * Computes an approximate distance between two points in the specified region.
 * @param {Region} region 
 * @param {Coordinate} origin 
 * @param {Coordinate} dest 
 */
function smartDistance(region, origin, dest) {
    const isLateral = (before, after) => before.x == after.x && before.y != after.y;
    const isVertical = (before, after) => before.x != after.x && before.y == after.y;
    const path = straightPath(region, origin, dest);
    return path.reduce((distance, nextPos, i) => {
        if (isPath(region, nextPos))
            distance++;
        else if (isTimeCrystal(region, nextPos)) {
            let prevPos = i == 0 ? origin : path[i - 1];
            if (isLateral(prevPos, nextPos)) distance += 2 * closestPathDistance(region, nextPos, 'lateral');
            if (isVertical(prevPos, nextPos)) distance += 2 * closestPathDistance(region, nextPos, 'vertical');
        }
        return distance;
    }, 0);
}

/**
 * 
 * @param {Region} region 
 * @param {Coordinate} position 
 * @param {'lateral'|'vertical'} mode
 * @returns {number}
 */
function closestPathDistance(region, position, mode) {
    if (!['lateral','vertical'].includes(mode))
        throw new Error('Unknown mode');

    let distance = Infinity;
    let currentDistance;
    if (mode == 'lateral') {
        for (let x = 0; x < region.length; x++) {
            if (isPath(region, { x, y: position.y })) {
                currentDistance = manhattan(position, { x, y: position.y });
                if (distance > currentDistance)
                    distance = currentDistance;
            }
        }
    } else {
        for (let y = 0; y < region[position.x].length; y++) {
            if (isPath(region, { x: position.x, y })) {
                currentDistance = manhattan(position, { x: position.x, y });
                if (distance > currentDistance)
                    distance = currentDistance;
            }
        }
    }

    return distance;
}

/**
 * Generates a straight path that connects two points in a region.
 * @param {Region} region 
 * @param {Coordinate} origin 
 * @param {Coordinate} dest 
 * @returns {Coordinate[]}
 */
function straightPath(region, origin, dest) {
    const symbolicPath = [];
    const path = [];
    let xMoves = Math.abs(dest.x - origin.x);
    let yMoves = Math.abs(dest.y - origin.y);
    const totalMoves = xMoves + yMoves;
    const xSign = dest.x > origin.x ? 1 : -1;
    const ySign = dest.y > origin.y ? 1 : -1; 
    let x = origin.x;
    let y = origin.y;
    for (let _ = 0; _ < totalMoves * 2; _++) {
        if (_ % 2 == 0 && xMoves) {
            xMoves--;
            x += 1 * xSign;
            symbolicPath.push(region[x][y]);
            path.push({ x, y });
        } else if (_ % 2 != 0 && yMoves) {
            yMoves--;
            y += 1 * ySign;
            symbolicPath.push(region[x][y]);
            path.push({ x, y });
        }
    }

    // console.log('[straightPath] symbolic path:', symbolicPath);
    return path;
}

/**
 * Computes Manhattan distance from origin point to dest one.
 * @param {Coordinate} origin 
 * @param {Coordinate} dest 
 * @returns {number}
 */
function manhattan(origin, dest) {
    return Math.abs(origin.x - dest.x) + Math.abs(origin.y - dest.y);
}

function answer_part1() {
    // const regions = readExample();
    const regions = readInput();
    const costs = [];
    regions.forEach(r => {
        console.log('region:', r);
        const robots = find(r, ROBOT_SYMBOL);
        const shelters = find(r, SHELTER_SYMBOL);
        const solutions = robots.map(robotPos => 
            shelters.map(s => findShortestPath(r, robotPos, s).actions.length));
        // Note: every robot is at same distance of the rest of shelters.
        const sum0 = solutions.reduce((sum, s) => {
            return sum + s[0];
        }, 0);
        costs.push(sum0);
    });

    const answer = costs.reduce((prev, c) => {
        return prev *= c
    }, 1);
    console.log('Answer:', answer);
}

answer_part1();

// const regions = readExample();
// const first = regions[0];
// console.log(regions);
// const robots = find(first, ROBOT_SYMBOL);
// const shelters = find(first, SHELTER_SYMBOL);
// console.log('robots:', robots);
// console.log('shelters:', shelters);
// const path_0_0 = findShortestPath(first, robots[0], shelters[0]);
// console.log(path_0_0);

// for (let i = 0; i < robots.length; i++) {
//     console.log(`robot ${i}`);
//     shelters.forEach((s, idx) => {
//         const solution = findShortestPath(first, robots[i], s);
//         console.log(`path to shelter ${idx} ->`, solution.actions.length);
//     });
// }