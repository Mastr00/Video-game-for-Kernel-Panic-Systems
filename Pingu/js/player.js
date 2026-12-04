import { createControls } from "./controls.mjs";
import { STEP_MS } from "./physics.mjs";
import { LEVELS } from "./levels.mjs";
import { mountFish } from "./shy-fish.mjs";
import { mountCourse } from "./course.mjs";
import { LEVELS_KEY, loadProgress, recordWin, shareProgress, tellMuseum } from "./progress.mjs";

const game = document.querySelector("#pingu-game");
const find = (selector) => game.querySelector(selector);
const field = find(".game-field");
const world = find("#game-world");
const pingu = find("#pingu");
const initialTerrain = Array.from(world.children)
    .filter((node) => node !== pingu)
    .map((node) => node.cloneNode(true));
const start = find("[data-start]");
const replay = find("[data-replay]");
const next = find("[data-next-level]");
const winPanel = find(".game-win");
const winTitle = find("#game-win-title");
const status = find("#game-status");
const transmission = find("#transmission-state");
const counter = find("#beacon-count");
const levelSelect = find("#level-select");

const mission = status.textContent;
let message = mission;
let course;
let levelIndex;
let completed = loadProgress();
let active = false;
let frame;
let lastTime;
let accumulator = 0;
let viewportWidth = 0;
let scale = 1;

if (window.self !== window.top) document.body.classList.add("is-arcade");

const controls = createControls(game, field, {
    canPlay: () => winPanel.hidden,
    ensureStarted: () => {
        if (!active) startGame();
    },
    activate: () => {
        if (!course.submit.disabled) course.relay.requestSubmit(course.submit);
    },
});

function paintBeacons() {
    const { physics, beacons } = course;
    const { collected } = physics.player;
    counter.textContent = collected.size + " / " + beacons.length + " balises";
    for (const beacon of beacons) beacon.element.hidden = collected.has(beacon);
}

function paintStatus() {
    const { physics, relay, submit, springs, beacons } = course;
    const { support, collected } = physics.player;
    const onSpring = active && support?.spring;
    const onRelay = active && support?.element === relay;
    const ready = onRelay && collected.size === beacons.length;
    for (const spring of springs) spring.disabled = !onSpring || support.element !== spring;
    submit.disabled = !ready;
    relay.classList.toggle("is-ready", ready);

    let hint = message;
    if (ready) hint = "Appuie sur E ou sur « Activer » pour rallumer le relais.";
    else if (onRelay) hint = "Le relais a besoin des trois balises.";
    else if (onSpring) hint = "Prends appui sur le tremplin pour le prochain saut.";
    if (status.textContent !== hint) status.textContent = hint;
}

function render() {
    const { physics, width, playerWidth } = course;
    const { x, y, direction } = physics.player;
    pingu.style.left = x + "px";
    pingu.style.top = y + "px";
    pingu.classList.toggle("faces-left", direction < 0);

    const limit = Math.max(0, width * scale - viewportWidth);
    const follow = (x + playerWidth / 2) * scale - viewportWidth * 0.37;
    const camera = Math.max(0, Math.min(follow, limit));
    world.style.transform = "translateX(" + -camera + "px) scale(" + scale + ")";
}

function resize() {
    viewportWidth = field.clientWidth;
    scale = Math.max(0.78, viewportWidth / course.width);
    render();
}

function update() {
    const { physics, spawn, beacons } = course;
    const events = physics.step(controls.read());
    const { checkpoint, collected } = physics.player;
    if (events.checkpoint) {
        checkpoint.element.classList.add("is-checkpoint");
        message = "Point de reprise activé.";
    }
    if (events.collected) {
        message =
            collected.size === beacons.length
                ? "Les balises sont réunies. Rejoins le relais."
                : "Balises récupérées : " + collected.size + " sur " + beacons.length + ".";
        paintBeacons();
    }
    if (events.respawn) {
        message = checkpoint === spawn ? "Retour au départ." : "Retour au point de reprise.";
        if (collected.size) message += " Tes balises sont conservées.";
    }
    if (course.fish?.tick(physics.player)) {
        course.fish = null;
        message = "Le poisson est revenu de lui-même. Il porte un badge du musée.";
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

function stopGame() {
    active = false;
    cancelAnimationFrame(frame);
    controls.clear();
}

function showReady() {
    message = mission;
    world.querySelector(".is-checkpoint")?.classList.remove("is-checkpoint");
    winPanel.hidden = true;
    game.classList.remove("is-won");
    transmission.textContent = "Signal coupé";
    start.textContent = "Jouer";
    paintBeacons();
    paintStatus();
}

function startGame() {
    stopGame();
    course.physics.reset();
    showReady();
    active = true;
    lastTime = undefined;
    accumulator = 0;
    start.textContent = "Recommencer";
    render();
    field.focus({ preventScroll: true });
    frame = requestAnimationFrame(gameLoop);
}

function renderLevelSelect() {
    levelSelect.replaceChildren(
        ...LEVELS.map((level, index) => {
            const option = new Option(index + 1 + " · " + level.name, String(index));
            option.disabled = index > completed;
            return option;
        }),
    );
    levelSelect.value = String(levelIndex);
}

function selectLevel(index) {
    if (!LEVELS[index] || index > completed) return;
    stopGame();
    levelIndex = index;
    course = mountCourse(world, initialTerrain, LEVELS[index]);
    course.fish = mountFish(world, LEVELS[index], course.spawn);
    renderLevelSelect();
    showReady();
    resize();
}

function activateRelay(event) {
    if (event.target !== course.relay) return;
    event.preventDefault();
    if (course.submit.disabled) return;
    stopGame();
    completed = shareProgress(recordWin(Math.max(completed, loadProgress()), levelIndex));
    renderLevelSelect();
    const final = levelIndex === LEVELS.length - 1;
    message = final ? "Les trois relais sont de nouveau en ligne." : "Transmission rétablie !";
    transmission.textContent = "Signal rétabli";
    winTitle.textContent = final ? "Les trois relais sont en ligne" : "Transmission rétablie !";
    game.classList.add("is-won");
    winPanel.hidden = false;
    next.hidden = final;
    start.textContent = "Rejouer";
    (final ? replay : next).focus({ preventScroll: true });
    paintStatus();
}

start.addEventListener("click", startGame);
replay.addEventListener("click", startGame);
levelSelect.addEventListener("change", () => selectLevel(Number(levelSelect.value)));
next.addEventListener("click", () => {
    selectLevel(levelIndex + 1);
    startGame();
});
world.addEventListener("submit", activateRelay);
world.addEventListener("click", (event) => {
    if (!event.target.closest("[data-spring]:enabled")) return;
    controls.jump();
    field.focus({ preventScroll: true });
});
window.addEventListener("storage", (event) => {
    if (event.key !== LEVELS_KEY) return;
    completed = Math.max(completed, loadProgress());
    renderLevelSelect();
});
window.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && window.parent !== window) tellMuseum("pingu:exit");
});

selectLevel(Math.min(completed, LEVELS.length - 1));
new ResizeObserver(resize).observe(field);
tellMuseum("pingu:progress", { completed });
