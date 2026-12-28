# Cozy cabin

An old hunting cabin in the falling snow, made for Meta Quest 3 and viewable in any modern browser. A fire you can feed, a full moon, a lantern you can put out, and a husky who follows you in, shakes off the snow and settles by the hearth.

| Quest controller | What it does |
| --- | --- |
| Left stick | Walk |
| Right stick | Turn |
| Point and pull the trigger | Use the door, coat rack, log pile, lantern, bed, chair or dog, or go to that spot on the ground |
| A or X | Lantern on or off |
| B or Y | Lie down on the bed, get up |

The door shuts behind you and only opens when you point at it.

Hand tracking works too: pinch and point, then let go.

## Changing it

`site/` is the finished page. `build/` generates its data: `scene.mjs` is the cabin, `bake.mjs` works out the light, `dog.mjs` is the husky, `gear.mjs` is the winter clothing, `textures.mjs` is the surface detail. All sounds are synthesised in `site/audio.js`.

    npm install
    npm run build
    npm run serve

`node build/publish.mjs` lays out `out/`, which is what the `gh-pages` branch holds. Each release gets its own folder, so returning visitors always get matching, current files.

Built with [three.js](https://threejs.org) (MIT).
