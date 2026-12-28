# Cozy cabin

A small cabin in the falling snow, made for Meta Quest 3 and viewable in any modern browser. A fire, a full moon, a lamp you can switch off, and a husky who follows you in and settles by the hearth.

| Quest controller | What it does |
| --- | --- |
| Left stick | Walk |
| Right stick | Turn |
| Hold and release trigger | Go where you point, or use the lamp or bed |
| A or X | Lamp on or off |
| B or Y | Lie down on the bed, get up |

Hand tracking works too: pinch and point, then let go.

## Changing it

`site/` is the finished page. `build/` generates its data: `scene.mjs` is the cabin, `bake.mjs` works out the light, `dog.mjs` is the husky, `textures.mjs` is the surface detail. All sounds are synthesised in `site/audio.js`.

    npm install
    npm run build
    npm run serve

Built with [three.js](https://threejs.org) (MIT).
