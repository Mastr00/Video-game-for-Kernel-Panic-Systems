import { createControls } from "./controls.mjs";
import { createPhysics, STEP_MS } from "./physics.mjs";

const game = document.querySelector("#pingu-game");
const find = (selector) => game.querySelector(selector);
const field = find(".game-field");
const world = find("#game-world");
const pingu = find("#pingu");
const spring = find("#pingu-spring");
const relay = find("#pingu-relay");
const submit = relay.querySelector("button");
const start = find("[data-start]");
const replay = find("[data-replay]");
const winPanel = find(".game-win");
const status = find("#game-status");
const transmission = find("#transmission-state");
const counter = find("#beacon-count");

if (window.self !== window.top) document.body.classList.add("is-arcade");

// The terrain is measured once, before the camera transforms the world.
function measure(selector) {
    const origin = world.getBoundingClientRect();
    return Array.from(world.querySelectorAll(selector), (element) => {
        const rect = element.getBoundingClientRect();
        return {
            element,
            left: rect.left - origin.left,
            right: rect.right - origin.left,
            top: rect.top - origin.top,
            bottom: rect.bottom - origin.top,
            spring: element === spring,
            checkpoint: element.hasAttribute("data-checkpoint")
        };
    });
}

const platforms = measure("[data-platform]");
const beacons = measure("[data-beacon]");
const spawn = platforms.find(({ element }) => element.hasAttribute("data-spawn"));
const worldWidth = world.offsetWidth;
const playerWidth = pingu.offsetWidth;
const physics = createPhysics({
    platforms,
    beacons,
    spawn,
    width: worldWidth,
    height: world.offsetHeight,
    playerWidth,
    playerHeight: pingu.offsetHeight
});

const mission = status.textContent;
let message = mission;
let active = false;
let frame;
let lastTime;
let accumulator = 0;
let viewportWidth = 0;
let scale = 1;

const controls = createControls(game, field, {
    canPlay: () => winPanel.hidden,
    ensureStarted: () => { if (!active) startGame(); },
    activate: () => { if (!submit.disabled) relay.requestSubmit(submit); }
});

function paintBeacons() {
    const { collected } = physics.player;
    counter.textContent = `${collected.size} / ${beacons.length} balises`;
    for (const beacon of beacons) beacon.element.hidden = collected.has(beacon);
}

function paintStatus() {
    const { support, collected } = physics.player;
    const onSpring = active && support?.element === spring;
    const onRelay = active && support?.element === relay;
    const ready = onRelay && collected.size === beacons.length;
    spring.disabled = !onSpring;
    submit.disabled = !ready;
    relay.classList.toggle("is-ready", ready);

    let hint = message;
    if (ready) hint = "Appuie sur E ou sur « Activer » pour rallumer le relais.";
    else if (onRelay) hint = "Le relais a besoin des trois balises.";
    else if (onSpring) hint = "Saute depuis le tremplin pour atteindre le relais.";
    if (status.textContent !== hint) status.textContent = hint;
}

function render() {
    const { x, y, direction } = physics.player;
    pingu.style.left = `${x}px`;
    pingu.style.top = `${y}px`;
    pingu.classList.toggle("faces-left", direction < 0);

    const limit = Math.max(0, worldWidth * scale - viewportWidth);
    const follow = (x + playerWidth / 2) * scale - viewportWidth * 0.37;
    const camera = Math.max(0, Math.min(follow, limit));
    world.style.transform = `translateX(${-camera}px) scale(${scale})`;
}

function resize() {
    viewportWidth = field.clientWidth;
    scale = Math.max(0.78, viewportWidth / worldWidth);
    render();
}

function update() {
    const events = physics.step(controls.read());
    const { checkpoint, collected } = physics.player;
    if (events.checkpoint) {
        checkpoint.element.classList.add("is-checkpoint");
        message = "Point de reprise activé.";
    }
    if (events.collected) {
        message = collected.size === beacons.length
            ? "Les balises sont réunies. Rejoins le relais."
            : `Balises récupérées : ${collected.size} sur ${beacons.length}.`;
        paintBeacons();
    }
    if (events.respawn) {
        message = checkpoint === spawn ? "Retour au départ." : "Retour au point de reprise.";
        if (collected.size) message += " Tes balises sont conservées.";
    }
    paintStatus();
}

function gameLoop(currentTime) {
    accumulator += Math.min(currentTime - (lastTime ?? currentTime), 100);
    lastTime = currentTime;
    while (accumulator >= STEP_MS) {
        update();
        accumulator -= STEP_MS;
    }
    render();
    frame = requestAnimationFrame(gameLoop);
}

function startGame() {
    cancelAnimationFrame(frame);
    controls.clear();
    physics.reset();
    active = true;
    lastTime = undefined;
    accumulator = 0;
    message = mission;
    game.querySelector(".is-checkpoint")?.classList.remove("is-checkpoint");
    winPanel.hidden = true;
    game.classList.remove("is-won");
    transmission.textContent = "Signal coupé";
    start.textContent = "Recommencer";
    paintBeacons();
    paintStatus();
    render();
    field.focus({ preventScroll: true });
    frame = requestAnimationFrame(gameLoop);
}

function activateRelay(event) {
    event.preventDefault();
    if (submit.disabled) return;
    active = false;
    cancelAnimationFrame(frame);
    controls.clear();
    message = "Transmission rétablie !";
    transmission.textContent = "Signal rétabli";
    game.classList.add("is-won");
    winPanel.hidden = false;
    start.textContent = "Rejouer";
    replay.focus({ preventScroll: true });
    paintStatus();
}

start.addEventListener("click", startGame);
replay.addEventListener("click", startGame);
relay.addEventListener("submit", activateRelay);
spring.addEventListener("click", () => {
    controls.jump();
    field.focus({ preventScroll: true });
});

new ResizeObserver(resize).observe(field);
resize();
