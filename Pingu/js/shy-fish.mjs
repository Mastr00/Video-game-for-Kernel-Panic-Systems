import { tellMuseum } from "./progress.mjs";

const key = "memoria:pingu:fish:v1";
let pocketed = false;
function caught() {
    try {
        return pocketed || localStorage.getItem(key) === "1";
    } catch {
        return pocketed;
    }
}

export function mountFish(world, level, spawn) {
    if (level.id !== "blizzard" || caught()) return null;
    const sprite = document.createElement("img");
    sprite.src = "assets/poisson.svg";
    sprite.alt = "Un poisson vert près de l’abri météo";
    sprite.className = "shy-fish";
    world.append(sprite);
    let waiting = 0,
        fled = false;
    let x = spawn.right - 20,
        lastX,
        lastY;
    function tick(player) {
        const px = player.x + 23,
            py = player.y + 24;
        const nearby = Math.abs(px - spawn.right) < 103 && Math.abs(py - spawn.top) < 115;
        const still = player.support && lastX === player.x && lastY === player.y;
        lastX = player.x;
        lastY = player.y;
        if (nearby && !still && !player.support) fled = true;
        waiting = nearby && still ? waiting + 1 : 0;
        const returning = waiting > 100;
        const goal = returning ? px : spawn.right + (fled ? 100 : -20);
        x += Math.sign(goal - x) * Math.min(Math.abs(goal - x), returning ? 1.8 : 3.2);
        sprite.style.left = x - 14 + "px";
        sprite.style.top = (returning ? py : spawn.top - 58) + "px";
        sprite.style.transform = goal > x ? "scaleX(-1)" : "";
        if (!returning || Math.abs(px - x) > 4) return false;
        pocketed = true;
        try {
            localStorage.setItem(key, "1");
        } catch {}
        tellMuseum("pingu:fish");
        sprite.remove();
        return true;
    }
    sprite.style.left = x - 14 + "px";
    sprite.style.top = spawn.top - 58 + "px";
    return { tick };
}
