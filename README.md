# Cozy cabin

An old trapper's cabin on a dark, snowy night, made for Meta Quest 3 and viewable in any modern browser. A fire you can feed, a lantern you can put out, a bed piled with furs, and Balto, a husky who follows you in, shakes off the snow and settles by the hearth.

| Quest controller | What it does |
| --- | --- |
| Left stick | Walk |
| Right stick | Turn |
| Point and pull the trigger | Use the door, coat pegs, log pile, kettle, lantern, journal, bed, chair, Balto or his food bowl, or go to that spot on the ground |
| A | Lantern on or off |
| X | Open or close the bedtime journal |
| B or Y | Lie down on the bed, get up |

You start outside with three choices: explore on your own, a guided bedtime routine that prompts each step, or an auto bedtime routine that takes you in from the snow and all the way to bed while you relax. X brings the routines back later. In the guided routine a bright card names the next step and a golden arrow hangs over the thing to use; point at either and pull the trigger.

It is made to be used sitting down. If your eyes are lower than a standing adult's, you are lifted to standing height until you get into bed; then lie back for real and the view settles onto the pillow.

The door shuts behind you and only opens when you point at it.

At the coat pegs you take off your gloves, boots, coat and hat one at a time. Look down to watch, or pull the trigger to hurry. Lying in bed, pat the covers (or point at them) and Balto jumps up and curls up with you.

Point at Balto to kneel and pet him. The fire is low when you arrive: add logs to build it up, or leave it.

The bedtime journal is on the nightstand. It starts either bedtime routine. Auto: snowy things off, kettle on, the classical station, a log on the fire, supper for Balto, lantern out, a hot drink by the fire, goodnight to Balto, bed, and Balto joins you. Guided prompts you for each of those, and asks whether you want the drink, the radio and a book in bed, to read yourself or have read to you. It also sets how long the fire takes to burn down once you are in bed, a wake-up after a nap, and the volume of the fire, the storm, the cabin's own creaks and Balto. A nap ends with a slow dawn, a few birds and Balto stirring. Getting up brings the room back; lying down again brings back the night.

The old AM radio on the window sill has three stations with static in between: classical, old-time country and late-night quiet. Point at it to turn it on and tune it. It fades away as the cabin goes to sleep.

*The Call of the Wild* can also be read to you. Choose "Read to me" under the open book. The voice fades out after the time you set, and the page and the voice keep the same place.

The red book on the shelf over the trunk is *The Call of the Wild*, whole. Take it down, then get into bed or sit by the fire and it opens. The right stick turns the pages, or point at a page. It keeps your place, offers larger type, and the cabin won't start going to sleep until you put it down. After ten minutes on one page it closes itself and the lantern goes out.

Hand tracking works too: pinch and point, then let go. The hands you see follow your own fingers.

## Changing it

`site/` is the finished page. `build/` generates its data: `scene.mjs` is the cabin, `bake.mjs` works out the light, `dog.mjs` is the husky, `gear.mjs` is the winter clothing, `hand.mjs` sculpts your hands (`handrig.js` holds the bones and `poses.mjs` works out each grip), `textures.mjs` is the surface detail. `wardrobe.js` is the undressing. `life.js` is the petting, the bedtime ritual, sleep mode and the journal. `radio.js` is the radio; its recordings are in `radio/`, with `build/stations.mjs` setting their levels. `narrator.js` is the reading aloud; its recordings are in `voice/`. `site/audio.js` plays the recorded sounds, cut from `sounds/originals/` by `build/cutsounds.mjs`, and makes the rest itself.

    npm install
    npm run build
    npm run serve

`node build/publish.mjs` lays out `out/`, which is what the `gh-pages` branch holds. Each release gets its own folder, so returning visitors always get matching, current files.

Built with [three.js](https://threejs.org) (MIT). The fire is a real recording: "Fireplace Sound Loop" by PagDev, [OpenGameArt](https://opengameart.org/content/fireplace-sound-loop), CC0. The coat, boots, steps, door, kettle, blankets and most of Balto are CC0 recordings from Freesound; see [sounds/RIGHTS.md](sounds/RIGHTS.md).

The radio plays old public domain and CC0 recordings. Each one's source and rights are listed in [radio/RIGHTS.md](radio/RIGHTS.md). The book's text comes from [Standard Ebooks](https://standardebooks.org/ebooks/jack-london/the-call-of-the-wild); see [site/books/RIGHTS.md](site/books/RIGHTS.md). It is read by Mark F. Smith for LibriVox, in the public domain; see [voice/RIGHTS.md](voice/RIGHTS.md).
