# Pocket ant farm

A cartoon ant farm that runs in the browser. You dig the tunnels and leave the food; the ants decide what to do with it all.

There's no build step and nothing to install. It's plain HTML, CSS and JavaScript on one canvas, so GitHub Pages can serve the repo as it is.

## Playing

| Mode | What it does |
| --- | --- |
| **Move** | Drag to look around. Tap an ant to see how it's doing and give it a name, or tap treasure to read about it. |
| **Dig** | Drag in the dirt to dig. Circle or scribble to open a room. |
| **Fill** | Drag to pack dirt back in. |

In every mode, a single tap above the ground drops food. Hold your finger down to see what's next and where it will land, and slide away to cancel.

Pinch, or hold Ctrl and scroll, to zoom. Two fingers scroll in any mode. The crown finds the queen. On a keyboard, `1` `2` `3` switch modes and the arrow keys scroll.

- **Rooms** are any spot that's wide enough. Scouts look a new one over and pick a job for it, based on how deep it is and how close it is to the entrance and the queen.
- **Treasure** is buried all over. Dig one up and it drops into the tunnel, and the ants carry it to a treasure room once they have one.
- **Hobby rooms** are where worn-out ants go to dance, paint, knit and play checkers.
- **Tall rooms** get scaffolding. Diggers carry down twigs and build floors, which hold more food, beds, babies or treasure.
- **The world grows** as you dig towards its edges.
- **Small colonies only settle so much nest.** Anything past that stays dark and cobwebbed, with a sign saying how many ants it needs.
- **Filling** can shrink, split or remove rooms. The colony hands the important jobs to other rooms, and digs its own way out if you seal it in.
- **Colonies** save by themselves in the browser every few seconds. The menu starts new ones and switches between them.

## Running it locally

```sh
python3 -m http.server
```

Then open http://localhost:8000. Opening `index.html` directly works too.

## Putting it on GitHub Pages

In the repo, go to **Settings > Pages**, choose **Deploy from a branch**, then pick `main` and `/ (root)`.

## Where things are

| File | What's in it |
| --- | --- |
| `js/world.js` | The dirt, path finding, rooms and their roles, and how much nest the colony has settled |
| `js/loot.js` | Buried treasure and what it says about itself |
| `js/build.js` | Scaffolding in tall rooms |
| `js/ants.js` | Ants and their jobs, brood, food, the beetle, and the simulation tick |
| `js/draw.js` | Soil tiles, sprites, sky and the frame |
| `js/save.js` | Saving, loading and switching colonies |
| `js/ui.js` | Camera, touch and mouse, panels, and the main loop |

The scripts are ordinary `<script>` tags that share globals and load in that order.

Some numbers worth playing with are `AREA0` and `AREA_EACH` (nest size per ant) and `MAX_ANTS` in `world.js`, and `TUN` (tunnel width) in the same file. `TALL` in `build.js` is how tall a room has to be before it gets scaffolding.
