import fs, { read } from 'fs';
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
 * @typedef {{ pos: Coordinate, actions: string[] }} Candidate
 * @typedef {{ pos: Coordinate[], actions: string[] }} CandidateV2
 * @typedef {{ pos: Coordinate, actions: string[] }} CandidateV3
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

const toKey_v2 = (positions) => {
    const ordered = [...positions].sort((p1, p2) => p1.x - p2.x || p1.y - p2.y);
    return JSON.stringify(ordered);
}

// Move functions.
const leftMove = (position) => ({ x: position.x, y: position.y - 1 });
const rightMove = (position) => ({ x: position.x, y: position.y + 1 });
const upMove = (position) => ({ x: position.x - 1, y: position.y });
const downMove = (position) => ({ x: position.x + 1, y: position.y });

// Mapping utility constant between Actions and Move functions.
const actionToFunction = {
    [MOVES.LEFT]: leftMove,
    [MOVES.RIGHT]: rightMove,
    [MOVES.UP]: upMove,
    [MOVES.DOWN]: downMove
};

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
 * Generates all valid positions in certain region from the specified origin positions.
 * @param {Region} region
 * @param {CandidateV2} candidate
 * @returns {CandidateV2[]}
 */
function moves_v2(region, candidate) {
    const validMoves = [];
    const moveFunctions = [leftMove, rightMove, upMove, downMove];
    const actions = [MOVES.LEFT, MOVES.RIGHT, MOVES.UP, MOVES.DOWN];
    moveFunctions.forEach((f, i) => {
        validMoves.push({
            pos: candidate.pos.map((p, j) => tryMove_v2(region, p, actions[i], candidate.pos.toSpliced(j, 1)) ? f(p) : p),
            actions: [...candidate.actions, actions[i]]
        });
    });
    return validMoves;
}

/**
 * 
 * @param {Region} region 
 * @param {Candidate} candidate
 * @param {{Candidate[]}}
 */
function moves_v2_(region, candidate, positions) {
    const validMoves = [];
    const moveFunctions = [leftMove, rightMove, upMove, downMove];
    const actions = [MOVES.LEFT, MOVES.RIGHT, MOVES.UP, MOVES.DOWN];
    let state = applyActions(region, positions, candidate.actions);
    moveFunctions.forEach((f, i) => {
        validMoves.push({
            pos: tryMove_v2(region, candidate.pos, actions[i], state.toSpliced(0, 1)) ? f(candidate.pos) : candidate.pos,
            actions: [...candidate.actions, actions[i]]
        });
    });
    return validMoves;
}

function applyActions(region, positions, actions) {
    let nextState = positions;
    actions.forEach(a => {
        nextState = nextState.map((p, i) => tryMove_v2(region, p, a, nextState.toSpliced(i, 1)) ? actionToFunction[a](p) : p);
    });
    return nextState;
}



/**
 * 
 * @param {Region} region 
 * @param {CandidateV2} candidate
 * @param {Coordinate[]}
 * @returns {CandidateV2[]}
 */
function moves_v3(region, candidate, destinations) {
    const notInShelters = candidate.pos.filter(p => !isShelter(region, p));
    if (!notInShelters.length) return []

    const candidates = []
    notInShelters.forEach(p => {
        console.log('candidate:', candidate);
        const actionsMatrix = destinations.map(d => {
            try {
                return findShortestPath(region, p, d).actions
            } catch {
                return []
            }
        });

        actionsMatrix.forEach(actionList => {
            if (actionList.length > 0)
                candidates.push({ pos: broadcast(region, candidate.pos, actionList), actions: [...candidate.actions, ...actionList ]})
        });
    });
    return candidates;
}

/**
 * 
 * @param {Coordinate[]} positions 
 * @param {string[]} actions
 * @param {Coordinate[]}
 */
function broadcast(region, positions, actions) {
    const copy = positions.map(p => ({ x: p.x, y: p.y }));

    let result = copy;
    actions.forEach(a => {
        result = result.map(p => tryMove(region, actionToFunction[a](p)) ? actionToFunction[a](p) : p);
    });
    return result;
}

/**
 * Validates a position.
 * @param {Region} region 
 * @param {Coordinate} position 
 */
function tryMove(region, position) {
    return isPath(region, position) || isShelter(region, position) || isRobot(region, position);
}

/**
 * @param {Coordinate} position 
 * @param {Coordinate[]} others 
 * @returns {number}
 */
function collision(position, others) {
    return others.findIndex(p => p.x == position.x && p.y == position.y);
}

/**
 * Validates a position taking into account collision effect.
 * @param {Region} region 
 * @param {Coordinate} position 
 * @param {string} action
 * @param {Coordinate[]} others 
 */
function tryMove_v2(region, position, action, others) {
    const nextPosition = actionToFunction[action](position);
    if (tryMove(region, nextPosition)) {
        const coliderIdx = collision(nextPosition, others);
        if (coliderIdx < 0) return true;
        return tryMove_v2(region, others[coliderIdx], action, [...others.toSpliced(coliderIdx, 1), position]);
    }
    return false;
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
        if (current.pos.x == dest.x && current.pos.y == dest.y)
            done = true;
        else {
            // Discard already generated candidates.
            children = children.filter(c => !candidateSet.has(toKey(c.pos)));
            // Cache new candidates.
            children.forEach(c => candidateSet.add(toKey(c.pos)));
            // Add priority.
            //children.forEach(c => c.priority = smartDistance(region, c.pos, dest));
            children.forEach(c => c.priority = c.actions.length);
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
 * Greedy BFS to obtain shortest connection between two point arrays (mode: broadcast).
 * @param {Region} region 
 * @param {Coordinate[]} origin 
 * @param {Coordinate[]} destinations
 * @returns {CandidateV2}
 */
function findShortestPath_v2(region, origins) {
    const costMap = new Map();
    const candidatesMap = new Map();
    const shelters = find(region, SHELTER_SYMBOL);

    const nextPriorityTarget = (map) => {
        if (![...map.keys()].length)
            return Infinity;
        const target = Math.min(...map.keys());
        if (!map.get(target).length) {
            map.delete(target);
            return nextPriorityTarget(map);
        }
        return target;
    }

    let done = false;
    let current, children;
    let candidate0 = { pos: origins, actions: [], priority: smartDistance_v2_(region, origins, shelters) };
    candidatesMap.set(candidate0.priority, [candidate0]);
    let targetPriority = nextPriorityTarget(candidatesMap);
    while ([...candidatesMap.values()].some(l => l.length > 0) && !done) {
        targetPriority = nextPriorityTarget(candidatesMap);
        current = candidatesMap.get(targetPriority).pop();
        children = moves_v2(region, current);
        if (current.pos.every(p => isShelter(region, p)))
            done = true;
        else {
            // Filter those candidates that repeat position with more actions
            children = children.filter(c => {
                if (costMap.has(toKey_v2(c.pos)))
                    return c.actions.length < costMap.get(toKey_v2(c.pos));
                return true;
            });
            // Registry cost on position
            children.forEach(c => costMap.set(toKey_v2(c.pos), c.actions.length));
            // Add priority.
            children.forEach(c => c.priority = smartDistance_v2_(region, c.pos, shelters) + c.actions.length); // c.actions.length

            // Register children in candidatesMap based on their priority
            children.forEach(c => {
                if (candidatesMap.has(c.priority)) {
                    candidatesMap.get(c.priority).push(c);
                } else {
                    candidatesMap.set(c.priority, [c]);
                }
            });
        }
    }

    if (done)
        return current;
    else
        throw new Error('not solved');
}

/**
 * 
 * @param {Region} region 
 * @param {Coordinate[]} origins 
 * @param {Coordinate[]} destinations 
 * @returns {CandidateV2}
 */
function findShortestPath_v3(region, origins, destinations) {
    let candidates = [{ pos: origins, actions: [] }];
    let done = false;
    let current, children;
    while (candidates.length > 0 && !done) {
        current = candidates.pop();
        children = moves_v3(region, current, destinations);
        if (current.pos.every((p, i) => p.x == destinations[i].x && p.y == destinations[i].y))
            done = true;
        else {
            children.forEach(c => c.priority = c.actions.length);
            candidates = candidates.concat(children);
        }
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
 * Computes an approximate distance between two point arrays in the specified region.
 * @param {Region} region 
 * @param {Coordinate[]} origins 
 * @param {Coordinate[]} destinations 
 */
function smartDistance_v2(region, origins, destinations) {
    return origins.reduce((distance, p) => {
        distance += Math.min(...destinations.map(d => smartDistance(region, p, d)));
        return distance;
    }, 0);
}

function smartDistance_v2_(region, origins, destinations) {
    const minDistances = [];
    origins.forEach(p => {
        minDistances.push(Math.min(...destinations.map(d => manhattan(p, d)))); // smartDistance
    });
    return Math.max(...minDistances);
}

/**
 * Computes an approximate distance between two point arrays in the specified region.
 * @param {Region} region 
 * @param {Coordinate[]} origins 
 * @param {Coordinate[]} destinations 
 */
function straightDistance_v2(region, origins, destinations) {
    return origins.reduce((distance, p) => {
        distance += Math.min(...destinations.map(d => straightPath(region, p, d).length));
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

/**
 * 
 * @param {Region} region 
 * @param {Coordinate[]} positions 
 */
function show(region, positions) {
    const copy = [...region.map(r => r.split(''))];
    positions.forEach(p => {
        if (isShelter(region, p))
            copy[p.x][p.y] = 'Y';
        else
            copy[p.x][p.y] = 'X';
    });
    console.log(copy.map(r => r.join(''))); 
}

function answer_part1() {
    // const regions = readExample();
    const regions = readInput();
    const costs = [];
    regions.forEach(r => {
        console.log('region:', r);
        const robots = find(r, ROBOT_SYMBOL);
        const shelters = find(r, SHELTER_SYMBOL);
        let solutions = robots.map(robotPos => 
            shelters.map(s => {
                try {
                    return findShortestPath(r, robotPos, s).actions.length;
                } catch {
                    return Infinity;
                }
            }));
            
        // Note: every robot is at same distance of the rest of shelters.
        let min = Infinity;
        let sum = 0;
        for (let j = 0; j < solutions.length; j++) {
            for (let i = 0; i < solutions.length; i++) {
                if (solutions[i][j] < min)
                    min = solutions[i][j];
            }
            sum += min;
            min = Infinity;
        }
        costs.push(sum);
    });

    const answer = costs.reduce((prev, c) => {
        return prev *= c
    }, 1);
    console.log('[Part 1] Answer:', answer);
}

function answer_part2() {
    // const regions = readExample();
    const regions = readInput();
    const costs = [];
    regions.forEach(r => {
        console.log('region:', r);
        const robots = find(r, ROBOT_SYMBOL);
        const solution = findShortestPath_v2(r, robots);
        costs.push(solution.actions.length);
        console.log('actions:', solution.actions);
    });

    const answer = costs.reduce((prev, c) => {
        return prev *= c;
    }, 1);
    console.log('[Part 2] Answer:', answer);

}

// answer_part1();

answer_part2();

