import assert from "node:assert/strict";
import test from "node:test";
import { createPhysics } from "../js/physics.mjs";

const spawn = { left: 34, right: 199, top: 329 };
const paragraph = { left: 229, right: 398, top: 273 };
const checkpoint = { left: 420, right: 560, top: 216, checkpoint: true };
const upperStep = { left: 575, right: 693, top: 165 };
const spring = { left: 713, right: 825, top: 282, spring: true };
const relay = { left: 830, right: 934, top: 100 };
const platforms = [spawn, paragraph, checkpoint, upperStep, spring, relay];
const beacons = [
    { left: 295, right: 328, top: 227, bottom: 260 },
    { left: 617, right: 650, top: 118, bottom: 151 },
    { left: 753, right: 786, top: 235, bottom: 268 }
];

function level() {
    return createPhysics({ platforms, beacons, spawn, width: 960, height: 400, playerWidth: 48, playerHeight: 54 });
}

function moveTo(game, x, jump = false) {
    game.step({ direction: 1, jump });
    for (let frame = 0; frame < 192 && game.player.x < x; frame++)
        game.step({ direction: 1, jump: false });
    for (let frame = 0; frame < 60; frame++) game.step({ direction: 0, jump: false });
}

test("les trois balises et le tremplin donnent accès au relais", () => {
    const game = level();
    moveTo(game, 273, true);
    moveTo(game, 467, true);
    moveTo(game, 624, true);
    moveTo(game, 745);
    assert.deepEqual([...game.player.collected], beacons);
    assert.equal(game.player.support, spring);
    moveTo(game, 863, true);
    assert.equal(game.player.support, relay);
});

test("une chute conserve les balises et le point de reprise", () => {
    const game = level();
    moveTo(game, 273, true);
    moveTo(game, 467, true);
    assert.equal(game.player.checkpoint, checkpoint);
    while (game.player.x < 565) game.step({ direction: 1, jump: false });
    let respawned = false;
    for (let frame = 0; frame < 100; frame++) {
        if (game.step({ direction: 0, jump: false }).respawn) {
            respawned = true;
            break;
        }
    }
    assert.ok(respawned);
    assert.equal(game.player.support, checkpoint);
    assert.equal(game.player.collected.size, 1);
    game.reset();
    assert.equal(game.player.support, spawn);
    assert.equal(game.player.collected.size, 0);
});
