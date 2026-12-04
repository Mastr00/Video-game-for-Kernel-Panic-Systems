export const STEP_MS = 1000 / 60;

const GRAVITY = 0.5;
const WALK_SPEED = 5;
const JUMP_SPEED = -12;
const SPRING_SPEED = -15;

export function createPhysics({ platforms, beacons, spawn, width, height, playerWidth, playerHeight }) {
    let player;

    function placeAt(platform) {
        player.x = platform === spawn ? spawn.left + 24 : (platform.left + platform.right - playerWidth) / 2;
        player.y = platform.top - playerHeight;
        player.velocity = 0;
        player.support = platform;
    }

    function reset() {
        player = { checkpoint: spawn, collected: new Set(), direction: 1 };
        placeAt(spawn);
        return player;
    }

    function land(previousBottom) {
        player.support = null;
        if (player.velocity < 0) return false;

        for (const platform of platforms) {
            if (player.x + playerWidth <= platform.left || player.x >= platform.right) continue;
            if (previousBottom > platform.top || player.y + playerHeight < platform.top) continue;
            if (!player.support || platform.top < player.support.top) player.support = platform;
        }

        const platform = player.support;
        if (!platform) return false;
        player.y = platform.top - playerHeight;
        player.velocity = 0;
        if (!platform.checkpoint || player.checkpoint === platform) return false;
        player.checkpoint = platform;
        return true;
    }

    function collect() {
        const previous = player.collected.size;
        for (const beacon of beacons) {
            if (player.collected.has(beacon)) continue;
            if (player.x + playerWidth <= beacon.left || player.x >= beacon.right) continue;
            if (player.y + playerHeight <= beacon.top || player.y >= beacon.bottom) continue;
            player.collected.add(beacon);
        }
        return player.collected.size !== previous;
    }

    function step({ direction, jump }) {
        const previousBottom = player.y + playerHeight;
        player.x = Math.max(0, Math.min(player.x + direction * WALK_SPEED, width - playerWidth));
        if (direction) player.direction = direction;
        if (jump && player.support)
            player.velocity = player.support.spring ? SPRING_SPEED : JUMP_SPEED;

        player.velocity += GRAVITY;
        player.y += player.velocity;
        const checkpoint = land(previousBottom);
        const collected = collect();
        const respawn = player.y > height + 20;
        if (respawn) placeAt(player.checkpoint);
        return { checkpoint, collected, respawn };
    }

    reset();
    return { get player() { return player; }, reset, step };
}
