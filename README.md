# Tux · Relais polaire

Tux, la mascotte de Linux, saute sur les vrais éléments HTML de la page, récupère trois balises et rallume le relais. Ce jeu a été réalisé pour le défi Kernel Panic Systems de la Nuit de l’Info 2026.

- [Jouer avec Tux en ligne](https://mastr00.github.io/Video-game-for-Kernel-Panic-Systems/)
- [Rejoindre la borne d’arcade du musée Mémoria](https://mastr00.github.io/Defi-de-la-Nuit-de-l-info-2026/)

![Tux devant le parcours du Relais polaire, avec le compteur de balises](docs/captures/pingu.webp)

## Jouer

Cette branche `solo` est publiée sur le compte Mastr00. Faites vos modifications sur cette branche et poussez vers `origin`. La branche `main` conserve la copie du dépôt d’équipe.

Cliquez sur **Jouer**. Les flèches **gauche** et **droite** déplacent Tux, **Espace** le fait sauter et **E** active le relais après la collecte des trois balises. Sur téléphone, utilisez les commandes tactiles.

Les trois niveaux s’ouvrent dans l’ordre.

1. **Relais polaire** se termine par un saut depuis le tremplin.
2. **Station du blizzard** fait passer du mât météo à la passerelle, puis au relais de la station.
3. **Antenne des ombres** demande deux sauts au tremplin, dont un vers le balcon de service.

Un poisson curieux se cache près du départ de la Station du blizzard. Le badge qu’il porte vient du service de sécurité du musée.

Après une chute, les balises déjà récupérées restent acquises. Les victoires sont sauvegardées dans le navigateur. Au musée, terminer les trois niveaux et ouvrir toutes les pages du journal débloque un passage depuis la borne.

## Lancer le jeu en local

Depuis la racine du dépôt, servir les fichiers avec Python puis ouvrir [Relais polaire en local](http://127.0.0.1:8000/Pingu/).

```sh
python -m http.server 8000
```

L’application s’exécute dans le navigateur et GitHub Pages la publie depuis la racine de `solo`.

## Modifier le jeu

| Pour modifier | Fichier |
| --- | --- |
| Éléments du parcours et interface | [Pingu/index.html](Pingu/index.html) |
| Placement et aspect des plateformes | [game.css](Pingu/css/game.css) |
| Interface, écran tactile et mode arcade | [ux.css](Pingu/css/ux.css) |
| Parcours des nouveaux niveaux | [levels.mjs](Pingu/js/levels.mjs) |
| Collisions, sauts, balises et reprise | [physics.mjs](Pingu/js/physics.mjs) |
| Commandes clavier et tactiles | [controls.mjs](Pingu/js/controls.mjs) |
| Mesure du terrain, caméra, progression et victoire | [player.js](Pingu/js/player.js) |
| Sprites et illustrations | [Pingu/assets](Pingu/assets) |
| Comportement du poisson | [shy-fish.mjs](Pingu/js/shy-fish.mjs) |

Le sous-sol jouable fait partie de la [scène 3D du musée](https://github.com/Mastr00/Defi-de-la-Nuit-de-l-info-2026/tree/solo/memoria/js).

Un élément de terrain porte l’attribut `data-platform`. Le jeu mesure ses dimensions au chargement pour calculer les collisions. Les sprites sont affichés en pixels nets par le CSS.

## Crédit du personnage

Le sprite est une adaptation pixel art du Tux original dessiné par Larry Ewing avec The GIMP. [Image et autorisation de réutilisation](https://commons.wikimedia.org/wiki/File:Tux.png)

## Lancer les tests

Avec Node.js 18 ou une version ultérieure, depuis la racine du dépôt.

```sh
node --test Pingu/tests/physics.test.mjs Pingu/tests/campaign.test.mjs
```
