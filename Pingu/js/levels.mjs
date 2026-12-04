const level = (id, name, layout = null, beacons = []) => ({ id, name, layout, beacons });

export const LEVELS = [
    level("relay", "Relais polaire"),
    level(
        "blizzard",
        "Station du blizzard",
        [
            { tag: "header", label: "Abri météo", x: 30, y: 335, width: 118, role: "spawn" },
            { tag: "p", label: "Congère", x: 169, y: 272, width: 100 },
            { tag: "section", label: "Station", x: 301, y: 215, width: 97, role: "checkpoint" },
            { tag: "aside", label: "Mât météo", x: 435, y: 152, width: 92 },
            { tag: "footer", label: "Passerelle", x: 557, y: 245, width: 98 },
            { tag: "article", label: "Cellule solaire", x: 686, y: 194, width: 105 },
            { tag: "form", x: 832, y: 132, width: 106, role: "relay" },
        ],
        [
            [207, 227],
            [477, 111],
            [731, 150],
        ],
    ),
    level(
        "shadow",
        "Antenne des ombres",
        [
            { tag: "header", label: "Poste de nuit", x: 24, y: 338, width: 116, role: "spawn" },
            { tag: "article", label: "Passerelle", x: 174, y: 275, width: 91 },
            { tag: "section", label: "Point de reprise", x: 308, y: 220, width: 104, role: "checkpoint" },
            { tag: "button", label: "Tremplin", x: 462, y: 289, width: 105, role: "spring" },
            { tag: "aside", label: "Balcon de service", x: 609, y: 104, width: 96 },
            { tag: "button", label: "Tremplin", x: 721, y: 266, width: 98, role: "spring" },
            { tag: "form", x: 849, y: 98, width: 98, role: "relay" },
        ],
        [
            [210, 230],
            [655, 59],
            [757, 221],
        ],
    ),
];
