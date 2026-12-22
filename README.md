# Pocket ant farm

An ant farm game that runs in the browser. You dig tunnels and drop food. The ants run the colony.

It is plain HTML, CSS and JavaScript. There is no build step.

## Controls

| Mode | What it does |
| --- | --- |
| Move | Drag to scroll. Tap an ant to see its stats or name it. Tap treasure to see what it is. |
| Dig | Drag in the dirt to dig. Draw a circle to make a room. |
| Fill | Drag to add dirt. |

- Tap above the ground to drop food. This works in every mode. Hold to see the next food and where it will land. Drag to cancel.
- Drag with two fingers to scroll. Pinch to zoom.
- With a mouse, use the wheel to scroll. Hold Ctrl and use the wheel to zoom.
- The crown button moves the view to the queen.
- Keys `1`, `2` and `3` change the mode. The arrow keys scroll.

## How it works

- A wide enough space counts as a room. Ants check each new room and choose a use for it. The choice depends on its depth, its size, and its distance from the entrance and the queen.
- Treasure is buried in the dirt. Digging it up drops it into the tunnel. Ants carry it to the treasure room if there is one.
- Working lowers an ant's fun level. When it is low, the ant goes to a hobby room.
- Ants build scaffolding in tall rooms. This adds floors.
- The area you can explore gets bigger as the nest gets bigger.
- A small colony uses only part of a large nest. Unused rooms are dark and show how many ants are needed.
- Filling can shrink, split or remove a room. If an important room is removed, another room takes its role. If the entrance is blocked, the ants dig a new one.
- The limit is 500 ants.
- Colonies are saved in the browser every few seconds. Use the menu to start a new colony or open another one.

## Run it locally

```sh
python3 -m http.server
```

Open http://localhost:8000. You can also open `index.html` directly.

## GitHub Pages

Go to Settings > Pages. Choose "Deploy from a branch". Pick `main` and `/ (root)`.

## Files

| File | Contents |
| --- | --- |
| `js/world.js` | Dirt, path finding, rooms, and which parts of the nest are in use |
| `js/loot.js` | Treasure |
| `js/build.js` | Scaffolding |
| `js/ants.js` | Ants, jobs, eggs, food, the beetle, and the simulation step |
| `js/draw.js` | How soil, rooms, ants and the sky look |
| `js/frame.js` | Puts each frame on the screen |
| `js/save.js` | Saving and loading |
| `js/ui.js` | Camera, input, panels, and the main loop |

`test/` has the tests and speed tests. See `AGENTS.md`.

The scripts share global variables and must load in the order listed in `index.html`.

Settings you can change:

- `MAX_ANTS` in `world.js`: the most ants a colony can have.
- `AREA0` and `AREA_EACH` in `world.js`: how much nest a colony can use.
- `TUN` in `world.js`: tunnel width.
- `TALL` in `build.js`: how tall a room must be to get scaffolding.
