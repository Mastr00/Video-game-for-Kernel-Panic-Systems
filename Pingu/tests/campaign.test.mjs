import assert from "node:assert/strict";
import test from "node:test";
import { BREAKER, CHASE_DELAY, EXIT, MAP, TUX, advance, createRun, restorePower } from "../cave/chase.mjs";
import { LEVELS } from "../js/levels.mjs";
import { createPhysics } from "../js/physics.mjs";
import { completedCount, recordWin } from "../js/progress.mjs";

const neutral = { forward: 0, strafe: 0, turn: 0 };

function playLevel(level, route) {
    const platforms = level.layout.map(({ x, y, width, role }) => ({
        left: x,
        right: x + width,
        top: y,
        spring: role === "spring",
        checkpoint: role === "checkpoint",
    }));
    const beacons = level.beacons.map(([x, y]) => ({ left: x, right: x + 33, top: y, bottom: y + 33 }));
    const physics = createPhysics({
        platforms,
        beacons,
        spawn: platforms[0],
        width: 960,
        height: 400,
        playerWidth: 48,
        playerHeight: 54,
    });
    for (const [target, jump] of route) {
        physics.step({ direction: 1, jump });
        for (let frame = 0; frame < 142 && physics.player.x < target; frame++)
            physics.step({ direction: 1, jump: false });
        for (let frame = 0; frame < 65; frame++) physics.step({ direction: 0, jump: false });
    }
    assert.equal(physics.player.support, platforms.at(-1));
    assert.equal(physics.player.collected.size, beacons.length);
}

test("les nouvelles pistes mènent à leur relais en récupérant chaque balise", () => {
    playLevel(LEVELS[1], [
        [188, true],
        [328, true],
        [451, true],
        [583, false],
        [703, true],
        [850, true],
    ]);
    playLevel(LEVELS[2], [
        [184, true],
        [328, true],
        [482, true],
        [626, true],
        [735, false],
        [874, true],
    ]);
});

test("une victoire avance une seule fois et les niveaux s’enchaînent dans l’ordre", () => {
    assert.equal(completedCount("3"), 3);
    assert.equal(completedCount("03"), 0);
    assert.equal(completedCount("4"), 0);
    assert.equal(recordWin(0, 2), 0);
    assert.equal(recordWin(0, 0), 1);
    assert.equal(recordWin(1, 0), 1);
    assert.equal(recordWin(1, 1), 2);
    assert.equal(recordWin(2, 2), 3);
});

function followMaze(state, end) {
    const target = [Math.floor(end.x), Math.floor(end.y)];
    const queue = [[Math.floor(state.player.x), Math.floor(state.player.y), []]];
    const seen = new Set();
    for (const [x, y, path] of queue) {
        if (x === target[0] && y === target[1]) {
            for (const [dx, dy] of path) {
                state.player.angle = Math.atan2(dy, dx);
                for (let i = 0; i < 20; i++) advance(state, { ...neutral, forward: 1 }, 1 / 61);
            }
            return;
        }
        for (const [dx, dy] of [
            [1, 0],
            [0, 1],
            [-1, 0],
            [0, -1],
        ]) {
            const nx = x + dx;
            const ny = y + dy;
            const key = nx + "," + ny;
            if (MAP[ny]?.[nx] == null || MAP[ny][nx] === "#" || seen.has(key)) continue;
            seen.add(key);
            queue.push([nx, ny, [...path, [dx, dy]]]);
        }
    }
    assert.fail("La destination est bloquée dans le labyrinthe");
}

test("Linus rattrape le joueur immobile après le délai de départ", () => {
    const state = createRun();
    advance(state, neutral, CHASE_DELAY / 2);
    assert.equal(state.result, null);
    advance(state, neutral, CHASE_DELAY / 2);
    assert.equal(state.result, "caught");
});

test("le passage devant Tux puis le disjoncteur permettent de sortir", () => {
    const state = createRun();
    assert.equal(restorePower(state), false);
    followMaze(state, TUX);
    assert.equal(state.result, null);
    followMaze(state, BREAKER);
    assert.equal(restorePower(state), true);
    followMaze(state, EXIT);
    assert.equal(state.result, "escaped");
});
