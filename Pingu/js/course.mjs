import { createPhysics } from "./physics.mjs";

function element(tag, className, label = "") {
    const node = document.createElement(tag);
    node.className = className;
    node.textContent = label;
    return node;
}

function platform({ tag, label, x, y, width, role }) {
    const node = element(tag, "platform");
    node.dataset.platform = "";
    node.style.left = x + "px";
    node.style.top = y + "px";
    node.style.width = width + "px";
    if (role) node.dataset[role] = "";
    node.append(element("span", "html-tag", "<" + tag + ">"));
    if (role === "relay") {
        node.classList.add("relay-pad");
        node.setAttribute("aria-label", "Relais final");
        const antenna = element("span", "antenna");
        antenna.setAttribute("aria-hidden", "true");
        const button = element("button", "relay-submit", "Activer");
        button.type = "submit";
        button.disabled = true;
        node.append(antenna, button);
    } else {
        node.append(element("strong", "", label));
        if (role === "spring") {
            node.classList.add("spring-pad");
            node.type = "button";
            node.disabled = true;
        }
    }
    return node;
}

function beacon([x, y]) {
    const node = element("span", "beacon");
    node.dataset.beacon = "";
    node.setAttribute("aria-hidden", "true");
    node.style.left = x + "px";
    node.style.top = y + "px";
    return node;
}

function measure(world, selector) {
    const origin = world.getBoundingClientRect();
    return Array.from(world.querySelectorAll(selector), (element) => {
        const rect = element.getBoundingClientRect();
        return {
            element,
            left: rect.left - origin.left,
            right: rect.right - origin.left,
            top: rect.top - origin.top,
            bottom: rect.bottom - origin.top,
            spring: element.hasAttribute("data-spring"),
            checkpoint: element.hasAttribute("data-checkpoint"),
        };
    });
}

export function mountCourse(world, initialTerrain, level) {
    const pingu = world.querySelector("#pingu");
    world.style.transform = "";
    world.dataset.course = level.id;
    world.replaceChildren(
        ...(level.layout
            ? level.layout.map(platform).concat(level.beacons.map(beacon))
            : initialTerrain.map((node) => node.cloneNode(true))),
        pingu,
    );
    const platforms = measure(world, "[data-platform]");
    const beacons = measure(world, "[data-beacon]");
    const spawn = platforms.find(({ element }) => element.hasAttribute("data-spawn"));
    const relay = world.querySelector("[data-relay]");
    const width = world.offsetWidth;
    const playerWidth = pingu.offsetWidth;
    const physics = createPhysics({
        platforms,
        beacons,
        spawn,
        width,
        playerWidth,
        height: world.offsetHeight,
        playerHeight: pingu.offsetHeight,
    });
    return {
        physics,
        beacons,
        spawn,
        width,
        playerWidth,
        relay,
        submit: relay.querySelector("button"),
        springs: world.querySelectorAll("[data-spring]"),
    };
}
