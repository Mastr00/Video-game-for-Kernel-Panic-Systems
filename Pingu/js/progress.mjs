export const LEVELS_KEY = "memoria:pingu:solo:v1";
export const GAME_LEVELS = 3;

export function completedCount(value) {
    return /^(0|1|2|3)$/.test(value ?? "") ? Number(value) : 0;
}

export function recordWin(completed, levelIndex) {
    return levelIndex === completed && completed < GAME_LEVELS ? completed + 1 : completed;
}

export function loadProgress() {
    try {
        return completedCount(localStorage.getItem(LEVELS_KEY));
    } catch {
        return 0;
    }
}

export function shareProgress(completed) {
    try {
        completed = Math.max(loadProgress(), completed);
        localStorage.setItem(LEVELS_KEY, String(completed));
    } catch {
        // A session without browser storage can still finish inside the arcade.
    }
    tellMuseum("pingu:progress", { completed });
    return completed;
}

export function tellMuseum(type, detail = {}) {
    // These messages carry only game progress and arcade interactions.
    if (window.parent !== window) window.parent.postMessage({ type, ...detail }, "*");
}
