(() => {
    const game = document.querySelector("#pingu-game");
    if (!game) return;

    if (window.self !== window.top) document.body.classList.add("is-arcade");

    const field = game.querySelector(".game-field");
    const world = game.querySelector("#game-world");
    const pingu = game.querySelector("#pingu");
    const spring = game.querySelector("#pingu-spring");
    const relay = game.querySelector("#pingu-relay");
    const submit = relay.querySelector("button");
    const start = game.querySelector("[data-start]");
    const replay = game.querySelector("[data-replay]");
    const winPanel = game.querySelector(".game-win");
    const status = game.querySelector("#game-status");
    const transmission = game.querySelector("#transmission-state");
    const counter = game.querySelector("#beacon-count");
    const meterLights = game.querySelectorAll(".meter-lights i");

    // Measure the HTML terrain before applying the camera transform.
    const origin = world.getBoundingClientRect();
    function measure(selector) {
        return Array.from(world.querySelectorAll(selector), (element) => {
            const rect = element.getBoundingClientRect();
            return {
                element,
                left: rect.left - origin.left,
                right: rect.right - origin.left,
                top: rect.top - origin.top,
                bottom: rect.bottom - origin.top
            };
        });
    }

    const platforms = measure("[data-platform]");
    const beacons = measure("[data-beacon]");
    const spawn = platforms.find(({ element }) => element.hasAttribute("data-spawn"));
    const playerWidth = pingu.offsetWidth;
    const playerHeight = pingu.offsetHeight;
    const worldWidth = world.offsetWidth;
    const worldHeight = world.offsetHeight;
    const gravity = 0.5;
    const jumpForce = -12;
    const springForce = -15;
    const speed = 5;
    const timeStep = 1000 / 60;

    const keys = {
        arrowleft: "left", q: "left", a: "left",
        arrowright: "right", d: "right",
        arrowup: "jump", z: "jump", w: "jump", " ": "jump",
        e: "activate"
    };
    const pressed = new Map();
    const pointers = new Map();

    let active = false;
    let frame;
    let lastTime;
    let accumulator = 0;
    let x = 0;
    let y = 0;
    let velocityY = 0;
    let support;
    let checkpoint = spawn;
    let jumpRequested = false;
    let beaconsFound = 0;
    let message = status.textContent;
    let viewportWidth = 0;
    let scale = 1;
    let assistDirection = "";
    let assistSteps = 0;

    function clearInput() {
        pressed.clear();
        pointers.clear();
        jumpRequested = false;
        assistSteps = 0;
    }

    function placeAt(platform) {
        x = platform === spawn ? spawn.left + 24 : (platform.left + platform.right - playerWidth) / 2;
        y = platform.top - playerHeight;
        velocityY = 0;
        support = platform;
        jumpRequested = false;
    }

    function updateCounter() {
        counter.textContent = `${beaconsFound} / ${beacons.length} balises`;
        meterLights.forEach((light, index) => {
            light.classList.toggle("is-lit", index < beaconsFound);
        });
    }

    function updateInteractions() {
        const onSpring = active && support?.element === spring;
        const onRelay = active && support?.element === relay;
        const ready = onRelay && beaconsFound === beacons.length;

        spring.disabled = !onSpring;
        submit.disabled = !ready;
        relay.classList.toggle("is-ready", ready);

        let hint = message;
        if (ready) {
            hint = "Appuie sur E ou sur « Activer » pour rallumer le relais.";
        } else if (onRelay) {
            hint = "Le relais a besoin des trois balises.";
        } else if (onSpring) {
            hint = "Saute depuis le tremplin pour atteindre le relais.";
        }

        if (status.textContent !== hint) status.textContent = hint;
    }

    function startGame() {
        cancelAnimationFrame(frame);
        clearInput();
        active = true;
        lastTime = undefined;
        accumulator = 0;
        checkpoint = spawn;
        beaconsFound = 0;
        message = "Récupère les trois balises pour rallumer le relais.";
        beacons.forEach(({ element }) => { element.hidden = false; });
        game.querySelector(".is-checkpoint")?.classList.remove("is-checkpoint");
        winPanel.hidden = true;
        field.classList.remove("is-won");
        pingu.classList.remove("faces-left");
        transmission.textContent = "Transmission coupée";
        start.textContent = "Recommencer";
        placeAt(spawn);
        updateCounter();
        updateInteractions();
        render();
        field.focus({ preventScroll: true });
        frame = requestAnimationFrame(gameLoop);
    }

    start.addEventListener("click", startGame);
    replay.addEventListener("click", startGame);

    spring.addEventListener("click", () => {
        jumpRequested = true;
        field.focus({ preventScroll: true });
    });

    relay.addEventListener("submit", (event) => {
        event.preventDefault();
        if (submit.disabled) return;

        active = false;
        cancelAnimationFrame(frame);
        clearInput();
        message = "Transmission rétablie !";
        transmission.textContent = message;
        field.classList.add("is-won");
        winPanel.hidden = false;
        start.textContent = "Rejouer";
        replay.focus({ preventScroll: true });
        updateInteractions();
    });

    game.addEventListener("keydown", (event) => {
        const key = event.key.toLowerCase();
        const action = keys[key];
        if (!action || !field.contains(event.target) || field.classList.contains("is-won")) return;
        if (event.altKey || event.ctrlKey || event.metaKey) return;
        if (key === " " && event.target instanceof HTMLButtonElement) return;

        event.preventDefault();
        if (action === "activate") {
            if (!submit.disabled) relay.requestSubmit(submit);
            return;
        }

        if (!active) startGame();
        if (action === "jump") {
            if (!event.repeat) jumpRequested = true;
        } else {
            pressed.set(key, action);
        }
    });

    window.addEventListener("keyup", (event) => pressed.delete(event.key.toLowerCase()));
    window.addEventListener("blur", clearInput);
    game.addEventListener("focusout", (event) => {
        if (!game.contains(event.relatedTarget)) clearInput();
    });
    document.addEventListener("visibilitychange", () => {
        if (document.hidden) clearInput();
    });

    for (const control of game.querySelectorAll("[data-control]")) {
        const action = control.dataset.control;
        control.addEventListener("pointerdown", (event) => {
            if (event.button !== 0 || !winPanel.hidden) return;
            event.preventDefault();
            if (!active) startGame();
            control.setPointerCapture(event.pointerId);
            if (action === "jump") {
                jumpRequested = true;
            } else {
                pointers.set(event.pointerId, action);
            }
        });

        for (const eventName of ["pointerup", "pointercancel", "lostpointercapture"]) {
            control.addEventListener(eventName, (event) => pointers.delete(event.pointerId));
        }

        control.addEventListener("click", (event) => {
            if (event.detail !== 0 || !winPanel.hidden) return;
            if (!active) startGame();
            if (action === "jump") {
                jumpRequested = true;
            } else {
                assistDirection = action;
                assistSteps = 5;
            }
        });
    }

    function move() {
        const actions = new Set([...pressed.values(), ...pointers.values()]);
        if (assistSteps > 0) {
            actions.add(assistDirection);
            assistSteps -= 1;
        }

        const direction = Number(actions.has("right")) - Number(actions.has("left"));
        x = Math.max(0, Math.min(x + direction * speed, worldWidth - playerWidth));
        if (direction !== 0) pingu.classList.toggle("faces-left", direction < 0);

        if (jumpRequested && support) {
            velocityY = support.element === spring ? springForce : jumpForce;
        }
        jumpRequested = false;
    }

    function checkCollisions(previousBottom) {
        support = undefined;
        if (velocityY < 0) return;

        for (const platform of platforms) {
            if (x + playerWidth <= platform.left || x >= platform.right) continue;
            if (previousBottom > platform.top || y + playerHeight < platform.top) continue;
            if (!support || platform.top < support.top) support = platform;
        }

        if (!support) return;
        y = support.top - playerHeight;
        velocityY = 0;

        if (support.element.hasAttribute("data-checkpoint") && checkpoint !== support) {
            checkpoint = support;
            support.element.classList.add("is-checkpoint");
            message = "Point de reprise activé.";
        }
    }

    function collectBeacons() {
        for (const beacon of beacons) {
            if (beacon.element.hidden) continue;
            if (x + playerWidth <= beacon.left || x >= beacon.right) continue;
            if (y + playerHeight <= beacon.top || y >= beacon.bottom) continue;

            beacon.element.hidden = true;
            beaconsFound += 1;
            message = beaconsFound === beacons.length
                ? "Les trois balises sont récupérées. Rejoins le relais."
                : `Balises récupérées : ${beaconsFound} sur ${beacons.length}.`;
            updateCounter();
        }
    }

    function update() {
        const previousBottom = y + playerHeight;
        move();
        velocityY += gravity;
        y += velocityY;
        checkCollisions(previousBottom);
        collectBeacons();

        if (y > worldHeight + 20) {
            placeAt(checkpoint);
            message = checkpoint === spawn ? "Retour au départ." : "Retour au point de reprise.";
            if (beaconsFound > 0) message += " Tes balises sont conservées.";
        }

        updateInteractions();
    }

    function render() {
        pingu.style.left = `${x}px`;
        pingu.style.top = `${y}px`;
        const cameraLimit = Math.max(0, worldWidth * scale - viewportWidth);
        const follow = (x + playerWidth / 2) * scale - viewportWidth * 0.37;
        const camera = Math.max(0, Math.min(follow, cameraLimit));
        world.style.transform = `translateX(${-camera}px) scale(${scale})`;
    }

    function resize() {
        viewportWidth = field.clientWidth;
        scale = Math.max(0.78, viewportWidth / worldWidth);
        render();
    }

    function gameLoop(currentTime) {
        accumulator += Math.min(currentTime - (lastTime ?? currentTime), 100);
        lastTime = currentTime;

        while (accumulator >= timeStep) {
            update();
            accumulator -= timeStep;
        }

        render();
        frame = requestAnimationFrame(gameLoop);
    }

    placeAt(spawn);
    new ResizeObserver(resize).observe(field);
    resize();
})();
