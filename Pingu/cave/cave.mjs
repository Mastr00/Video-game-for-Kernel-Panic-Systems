import { advance, BREAKER, createRun, distance, restorePower } from "./chase.mjs";
import { createView } from "./view.mjs";
import { tellMuseum } from "../js/progress.mjs";

const $ = (id) => document.getElementById(id);
const canvas = $("cave");
const draw = createView(canvas);
const embedded = window.parent !== window;
const keys = new Set();
const moves = new Set();
const keymap = {
    z: "forward",
    w: "forward",
    ArrowUp: "forward",
    s: "back",
    ArrowDown: "back",
    q: "strafeLeft",
    a: "strafeLeft",
    d: "strafeRight",
    ArrowLeft: "left",
    ArrowRight: "right",
};
let unlocked = false;
let run = createRun();
let active = false;
let frame;
let previous = 0;
let dragging;

function approvedParent(origin) {
    if (origin === "https://mastr00.github.io") return true;
    try {
        const url = new URL(origin);
        return url.protocol === "http:" && ["localhost", "127.0.0.1"].includes(url.hostname);
    } catch {
        return false;
    }
}

function showScreen(title, detail, action) {
    $("screen-title").textContent = title;
    $("screen-detail").textContent = detail;
    $("start").textContent = action || "";
    $("start").hidden = !action;
    $("museum-link").hidden = Boolean(action) || embedded;
    $("screen").hidden = false;
}

function readInput() {
    const has = (move) => Number(moves.has(move) || Array.from(keys).some((key) => keymap[key] === move));
    return {
        forward: has("forward") - has("back"),
        strafe: has("strafeRight") - has("strafeLeft"),
        turn: has("right") - has("left"),
    };
}

function updateHud() {
    const nearBreaker = !run.power && distance(run.player, BREAKER) <= 0.85;
    const label = run.power
        ? "Courant rétabli. Trouve la sortie."
        : nearBreaker
          ? "Disjoncteur à portée. Appuie sur E."
          : "Trouve le disjoncteur dans les couloirs.";
    if ($("objective").textContent !== label) $("objective").textContent = label;
    $("action").disabled = !active || !nearBreaker;
}

function endRun() {
    active = false;
    updateHud();
    if (run.result === "escaped") {
        showScreen("Tu es ressorti", "Courant rétabli. La sortie de service est ouverte.", "Redescendre");
    } else {
        showScreen(
            "Linus t’a rattrapé",
            "Repars de la borne et garde une avance dans les couloirs.",
            "Réessayer",
        );
    }
    $("start").focus();
}

function tick(timestamp) {
    if (!active) return;
    const elapsed = Math.min(0.048, (timestamp - (previous || timestamp)) / 1000);
    previous = timestamp;
    if (!document.hidden) advance(run, readInput(), elapsed);
    updateHud();
    draw(run);
    if (run.result) endRun();
    else frame = requestAnimationFrame(tick);
}

function start() {
    if (!unlocked) return;
    cancelAnimationFrame(frame);
    run = createRun();
    active = true;
    previous = 0;
    clearControls();
    document.body.removeAttribute("data-power");
    $("screen").hidden = true;
    canvas.focus();
    frame = requestAnimationFrame(tick);
}

function interact() {
    if (!active || !restorePower(run)) return;
    document.body.dataset.power = "";
    updateHud();
    canvas.focus();
}

function clearControls() {
    keys.clear();
    moves.clear();
    dragging = undefined;
}

function leave() {
    if (embedded) tellMuseum("pingu:exit");
    else location.href = $("museum-link").href;
}

window.addEventListener("message", (event) => {
    if (unlocked || !embedded || event.source !== window.parent || !approvedParent(event.origin)) return;
    if (event.data?.type !== "pingu:cave:access" || event.data.granted !== true) return;
    unlocked = true;
    showScreen(
        "Quelqu’un te suit",
        "Réarme le disjoncteur, puis rejoins la sortie. Les lumières jaunes éclairent les croisements.",
        "Descendre",
    );
    $("start").focus();
});

window.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
        event.preventDefault();
        leave();
    } else if (active && event.key.toLowerCase() === "e") {
        event.preventDefault();
        interact();
    } else {
        const key = event.key.length === 1 ? event.key.toLowerCase() : event.key;
        if (!active || !keymap[key]) return;
        event.preventDefault();
        keys.add(key);
    }
});
window.addEventListener("keyup", (event) =>
    keys.delete(event.key.length === 1 ? event.key.toLowerCase() : event.key),
);
window.addEventListener("blur", clearControls);
document.addEventListener("visibilitychange", clearControls);
$("start").addEventListener("click", start);
$("action").addEventListener("click", interact);
$("leave").addEventListener("click", leave);

for (const button of document.querySelectorAll("[data-move]")) {
    const move = button.dataset.move;
    button.addEventListener("pointerdown", (event) => {
        if (!active || event.button !== 0) return;
        event.preventDefault();
        button.setPointerCapture(event.pointerId);
        moves.add(move);
    });
    for (const name of ["pointerup", "pointercancel", "lostpointercapture"])
        button.addEventListener(name, () => moves.delete(move));
    button.addEventListener("keydown", (event) => {
        if (active && (event.key === " " || event.key === "Enter")) {
            event.preventDefault();
            moves.add(move);
        }
    });
    button.addEventListener("keyup", () => moves.delete(move));
    button.addEventListener("blur", () => moves.delete(move));
}

canvas.addEventListener("pointerdown", (event) => {
    if (!active || event.button !== 0) return;
    canvas.setPointerCapture(event.pointerId);
    dragging = event.clientX;
});
canvas.addEventListener("pointermove", (event) => {
    if (dragging == null) return;
    run.player.angle += (event.clientX - dragging) * 0.009;
    dragging = event.clientX;
});
for (const name of ["pointerup", "lostpointercapture", "pointercancel"])
    canvas.addEventListener(name, () => {
        dragging = undefined;
    });

draw(run);
if (embedded) tellMuseum("pingu:cave:ready");
