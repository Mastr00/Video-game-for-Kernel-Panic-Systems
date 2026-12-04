import { BREAKER, CHASE_DELAY, EXIT, TUX, wall } from "./chase.mjs";

const FOV = 0.72;
const TEX = 64;

function surface(size, height = size) {
    const canvas = document.createElement("canvas");
    canvas.width = size;
    canvas.height = height;
    return canvas.getContext("2d");
}

function noise(x, y) {
    return ((x * 15731 + y * 789221) ^ (x * 1376312589 + y * 7919)) >>> 24;
}

function wallpaper() {
    const c = surface(TEX);
    const paper = c.createImageData(TEX, TEX);
    for (let y = 0; y < TEX; y++) {
        for (let x = 0; x < TEX; x++) {
            const grain = noise(x, y) / 255;
            const emboss = x % 8 < 2 && (y + Math.floor(x / 8) * 3) % 12 < 8 ? 12 : 0;
            const seam = x < 2 ? 18 : 0;
            const damp = Math.max(0, y - 46) * (0.25 + 0.45 * Math.sin(x / 9) ** 2);
            const shade = Math.round(grain * 17) - emboss - seam - damp;
            const at = (y * TEX + x) * 4;
            paper.data.set([180 + shade, 156 + shade, 95 + shade, 255], at);
        }
    }
    c.putImageData(paper, 0, 0);
    c.fillStyle = "#584732";
    c.fillRect(0, TEX - 4, TEX, 4);
    return c.canvas;
}

function spriteTux() {
    const c = surface(48, 54);
    const tux = new Image();
    tux.onload = () => {
        c.imageSmoothingEnabled = false;
        c.drawImage(tux, 0, 0, 48, 54);
        c.fillStyle = "#7e1c2a";
        for (const [x, y, w, h] of [
            [15, 16, 11, 3],
            [18, 19, 3, 10],
            [26, 22, 6, 3],
            [29, 25, 2, 14],
            [12, 35, 10, 4],
            [16, 39, 2, 8],
            [32, 30, 2, 4],
            [34, 41, 5, 2],
        ]) {
            c.fillRect(x, y, w, h);
        }
        c.fillStyle = "#e5aa80";
        c.fillRect(19, 12, 2, 2);
        c.fillRect(27, 12, 2, 2);
    };
    tux.src = "../assets/tux-pixel.png";
    return c.canvas;
}

function spriteHunter() {
    const c = surface(24, 42);
    function block(color, x, y, w, h) {
        c.fillStyle = color;
        c.fillRect(x, y, w, h);
    }
    block("#151914", 7, 1, 10, 13);
    block("#9a7850", 8, 4, 8, 10);
    block("#504333", 8, 3, 8, 3);
    block("#e2d9a8", 8, 8, 3, 2);
    block("#e2d9a8", 13, 8, 3, 2);
    block("#64533e", 10, 12, 4, 3);
    block("#252c22", 5, 15, 14, 14);
    block("#48513d", 8, 15, 8, 12);
    block("#252c22", 2, 19, 3, 10);
    block("#252c22", 19, 19, 3, 10);
    block("#9a7850", 2, 28, 3, 4);
    block("#9a7850", 19, 28, 3, 4);
    block("#1c211f", 6, 29, 5, 12);
    block("#1c211f", 13, 29, 5, 12);
    return c.canvas;
}

function sign(label, color) {
    const c = surface(58, 25);
    c.fillStyle = "#2b3128";
    c.fillRect(0, 0, 58, 25);
    c.strokeStyle = color;
    c.strokeRect(1, 1, 56, 23);
    c.font = "bold 10px monospace";
    c.textAlign = "center";
    c.fillStyle = color;
    c.fillText(label, 29, 16);
    return c.canvas;
}

function ray(x, y, dx, dy) {
    let cx = Math.floor(x);
    let cy = Math.floor(y);
    const stepX = dx < 0 ? -1 : 1;
    const stepY = dy < 0 ? -1 : 1;
    const deltaX = Math.abs(1 / dx);
    const deltaY = Math.abs(1 / dy);
    let sideX = (stepX > 0 ? cx + 1 - x : x - cx) * deltaX;
    let sideY = (stepY > 0 ? cy + 1 - y : y - cy) * deltaY;
    let distance = 0;
    let side = false;
    while (!wall(cx, cy)) {
        side = sideY < sideX;
        if (side) {
            cy += stepY;
            distance = sideY;
            sideY += deltaY;
        } else {
            cx += stepX;
            distance = sideX;
            sideX += deltaX;
        }
    }
    const position = side ? x + dx * distance : y + dy * distance;
    return {
        depth: Math.max(distance, 0.027),
        column: Math.floor((position - Math.floor(position)) * TEX),
        side,
        cx,
        cy,
    };
}

function roomBase(context, w, h, power) {
    const ceiling = context.createLinearGradient(0, 0, 0, h * 0.5);
    ceiling.addColorStop(0, power ? "#958352" : "#7f7357");
    ceiling.addColorStop(1, "#392f25");
    context.fillStyle = ceiling;
    context.fillRect(0, 0, w, h * 0.5);
    const floor = context.createLinearGradient(0, h * 0.5, 0, h);
    floor.addColorStop(0, "#332a22");
    floor.addColorStop(1, "#685644");
    context.fillStyle = floor;
    context.fillRect(0, h * 0.5, w, h * 0.5);
    for (const line of [0.09, 0.16, 0.25, 0.38, 0.55, 0.78]) {
        context.fillStyle = "#1e1a161e";
        context.fillRect(0, h * (0.5 + line / 2), w, 1);
        context.fillRect(0, h * (0.5 - line / 2), w, 1);
    }
}

function tubeLight(context, player, column, wallTop, h, dx, dy) {
    for (let y = 0; y + 1 < wallTop; y += 2) {
        const reach = h / (h - 2 * y);
        const x = player.x + dx * reach;
        const z = player.y + dy * reach;
        const gridX = Math.floor(x);
        const gridZ = Math.floor(z);
        if ((gridX + gridZ * 2) % 4 !== 1) continue;
        const width = Math.abs(x - gridX - 0.5);
        const length = Math.abs(z - gridZ - 0.5);
        if (width > 0.18 || length > 0.31) continue;
        context.fillStyle = width < 0.12 && length < 0.27 ? "#d9c99e" : "#b49a61";
        context.fillRect(column, y, 1, 2);
    }
}

function paintBillboards(context, walls, player, visible, w, h) {
    const dx = Math.cos(player.angle);
    const dy = Math.sin(player.angle);
    const projected = visible
        .map((sprite) => {
            const sx = sprite.x - player.x;
            const sy = sprite.y - player.y;
            return { ...sprite, depth: dx * sx + dy * sy, side: -dy * sx + dx * sy };
        })
        .filter((sprite) => sprite.depth > 0.18)
        .sort((a, b) => b.depth - a.depth);
    for (const { depth, side, size, lift = 0, art } of projected) {
        const tall = Math.round((h * size) / depth);
        const wide = Math.round((tall * art.width) / art.height);
        const left = Math.round(w * (0.5 + side / depth / (2 * FOV)) - wide / 2);
        const top = Math.round(h * 0.5 + (h * (0.5 - lift)) / depth - tall);
        for (let x = Math.max(left, 0); x < Math.min(left + wide, w); x++) {
            if (walls[x] <= depth) continue;
            context.drawImage(
                art,
                Math.floor(((x - left) * art.width) / wide),
                0,
                1,
                art.height,
                x,
                top,
                1,
                tall,
            );
        }
    }
}

export function createView(canvas) {
    const c = canvas.getContext("2d", { alpha: false });
    const { width: w, height: h } = canvas;
    const paper = wallpaper();
    const tux = spriteTux();
    const hunter = spriteHunter();
    const breaker = sign("COURANT", "#ffcb62");
    const enabled = sign("SORTIE", "#a9f29d");
    const disabled = sign("FERMÉ", "#c18a65");
    const walls = new Float32Array(w);
    const vignette = c.createRadialGradient(w / 2, h / 2, h * 0.16, w / 2, h / 2, w * 0.55);
    vignette.addColorStop(0, "#07050400");
    vignette.addColorStop(1, "#070504db");
    c.imageSmoothingEnabled = false;

    return function draw(state) {
        const { player, power } = state;
        const dx = Math.cos(player.angle);
        const dy = Math.sin(player.angle);
        roomBase(c, w, h, power);
        for (let x = 0; x < w; x++) {
            const offset = ((2 * x) / w - 1) * FOV;
            const rayX = dx - dy * offset;
            const rayY = dy + dx * offset;
            const hit = ray(player.x, player.y, rayX, rayY);
            walls[x] = hit.depth;
            const height = Math.min(h / hit.depth, h * 26);
            const y = (h - height) / 2;
            c.drawImage(paper, hit.column, 0, 1, TEX, x, y, 1, height);
            const light = (hit.cx * 3 + hit.cy * 7) % 5 === 0;
            const shade = Math.min(
                0.86,
                hit.depth * 0.07 + (hit.side ? 0.11 : 0.015) + (light ? -0.035 : 0.09),
            );
            c.fillStyle = "rgba(16, 10, 6, " + Math.max(0, shade) + ")";
            c.fillRect(x, y, 1, height);
            tubeLight(c, player, x, y, h, rayX, rayY);
        }
        const visible = [
            { ...TUX, art: tux, size: 0.51 },
            { ...EXIT, art: power ? enabled : disabled, size: 0.2, lift: 0.55 },
        ];
        if (state.elapsed >= CHASE_DELAY) visible.push({ ...state.hunter, art: hunter, size: 0.92 });
        if (!power) visible.push({ ...BREAKER, art: breaker, size: 0.21, lift: 0.42 });
        paintBillboards(c, walls, player, visible, w, h);
        c.fillStyle = vignette;
        c.fillRect(0, 0, w, h);
    };
}
