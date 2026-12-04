export const MAP = [
    "#################",
    "#P....#.....#..D#",
    "#.###.#.###.#.#.#",
    "#...#...#...#.#.#",
    "###.###.#.###.#.#",
    "#...#...#.....#.#",
    "#.###.###.#####.#",
    "#.....#...#.....#",
    "#.#####.###.###.#",
    "#...#...T...#F..#",
    "###.#.#####.#.#.#",
    "#...........#...#",
    "#################",
];

const DIRECTIONS = [
    [1, 0],
    [0, 1],
    [-1, 0],
    [0, -1],
];

function findTile(symbol) {
    const y = MAP.findIndex((row) => row.includes(symbol));
    return { x: MAP[y].indexOf(symbol) + 0.5, y: y + 0.5 };
}

export const EXIT = findTile("D");
export const BREAKER = findTile("F");
export const TUX = findTile("T");
const START = findTile("P");
export const CHASE_DELAY = 5;

export function wall(x, y) {
    const cell = MAP[Math.floor(y)]?.[Math.floor(x)];
    return cell === "#" || cell == null;
}

function walkable(x, y, radius) {
    return (
        !wall(x - radius, y - radius) &&
        !wall(x + radius, y - radius) &&
        !wall(x - radius, y + radius) &&
        !wall(x + radius, y + radius)
    );
}

function move(actor, dx, dy, radius) {
    if (walkable(actor.x + dx, actor.y, radius)) actor.x += dx;
    if (walkable(actor.x, actor.y + dy, radius)) actor.y += dy;
}

function tile(actor) {
    return { x: Math.floor(actor.x), y: Math.floor(actor.y) };
}

function nextTile(from, to) {
    const stride = MAP[0].length;
    const queue = [{ ...from, first: null }];
    const visited = new Set([from.y * stride + from.x]);
    for (let cursor = 0; cursor < queue.length; cursor++) {
        const { x, y, first } = queue[cursor];
        if (x === to.x && y === to.y) return first;
        for (const [dx, dy] of DIRECTIONS) {
            const nx = x + dx;
            const ny = y + dy;
            const key = ny * stride + nx;
            if (wall(nx, ny) || visited.has(key)) continue;
            visited.add(key);
            queue.push({ x: nx, y: ny, first: first ?? { x: nx + 0.5, y: ny + 0.5 } });
        }
    }
    return null;
}

function walkHunter(state, seconds) {
    const hunter = state.hunter;
    if (!hunter.target || distance(hunter, hunter.target) < 0.035) {
        const start = tile(hunter);
        const goal = tile(state.player);
        hunter.target =
            start.x === goal.x && start.y === goal.y
                ? { x: state.player.x, y: state.player.y }
                : nextTile(start, goal);
    }
    if (!hunter.target) return;
    const length = distance(hunter, hunter.target);
    if (!length) return;
    const rate = state.power ? 1.83 : 1.55;
    const step = Math.min(rate * seconds, length) / length;
    move(hunter, (hunter.target.x - hunter.x) * step, (hunter.target.y - hunter.y) * step, 0.17);
}

export const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

export function createRun() {
    return {
        player: { ...START, angle: 0 },
        hunter: { ...START, target: null },
        elapsed: 0,
        power: false,
        result: null,
    };
}

export function advance(state, { forward, strafe, turn }, seconds) {
    if (state.result) return;
    const player = state.player;
    state.elapsed += seconds;
    player.angle += turn * 2.45 * seconds;
    const x = Math.cos(player.angle);
    const y = Math.sin(player.angle);
    const speed = (3.05 * seconds) / (Math.hypot(forward, strafe) || 1);
    move(player, speed * (x * forward - y * strafe), speed * (y * forward + x * strafe), 0.19);

    if (state.elapsed >= CHASE_DELAY) {
        walkHunter(state, seconds);
        if (distance(player, state.hunter) < 0.46) state.result = "caught";
    }
    if (!state.result && state.power && distance(player, EXIT) < 0.47) state.result = "escaped";
}

export function restorePower(state) {
    if (state.result || state.power || distance(state.player, BREAKER) > 0.85) return false;
    state.power = true;
    return true;
}
