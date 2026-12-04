const KEY_ACTIONS = new Map([
    ["arrowleft", "left"], ["q", "left"], ["a", "left"],
    ["arrowright", "right"], ["d", "right"],
    ["arrowup", "jump"], ["z", "jump"], ["w", "jump"], [" ", "jump"],
    ["e", "activate"]
]);

export function createControls(game, field, { canPlay, ensureStarted, activate }) {
    const pressed = new Map();
    const pointers = new Map();
    let queuedJump = false;
    let assistedDirection = "";
    let assistedSteps = 0;

    function clear() {
        pressed.clear();
        pointers.clear();
        queuedJump = false;
        assistedSteps = 0;
    }

    function jump() {
        queuedJump = true;
    }

    function read() {
        const actions = new Set([...pressed.values(), ...pointers.values()]);
        if (assistedSteps > 0) {
            actions.add(assistedDirection);
            assistedSteps -= 1;
        }
        const result = {
            direction: Number(actions.has("right")) - Number(actions.has("left")),
            jump: queuedJump
        };
        queuedJump = false;
        return result;
    }

    function handleKey(event) {
        const key = event.key.toLowerCase();
        const action = KEY_ACTIONS.get(key);
        if (!action || !field.contains(event.target) || !canPlay() || event.altKey || event.ctrlKey || event.metaKey)
            return;
        if (key === " " && event.target instanceof HTMLButtonElement) return;
        event.preventDefault();
        if (action === "activate") {
            activate();
            return;
        }
        ensureStarted();
        if (action !== "jump") pressed.set(key, action);
        else if (!event.repeat) jump();
    }

    function bindTouch(control) {
        const action = control.dataset.control;
        control.addEventListener("pointerdown", (event) => {
            if (event.button !== 0 || !canPlay()) return;
            event.preventDefault();
            ensureStarted();
            control.setPointerCapture(event.pointerId);
            if (action === "jump") jump();
            else pointers.set(event.pointerId, action);
        });

        for (const eventName of ["pointerup", "pointercancel", "lostpointercapture"])
            control.addEventListener(eventName, (event) => pointers.delete(event.pointerId));

        control.addEventListener("click", (event) => {
            if (event.detail !== 0 || !canPlay()) return;
            ensureStarted();
            if (action === "jump") jump();
            else {
                assistedDirection = action;
                assistedSteps = 5;
            }
        });
    }

    game.addEventListener("keydown", handleKey);
    window.addEventListener("keyup", (event) => pressed.delete(event.key.toLowerCase()));
    window.addEventListener("blur", clear);
    game.addEventListener("focusout", (event) => {
        if (!game.contains(event.relatedTarget)) clear();
    });
    document.addEventListener("visibilitychange", () => {
        if (document.hidden) clear();
    });
    for (const control of game.querySelectorAll("[data-control]")) bindTouch(control);

    return { clear, jump, read };
}
