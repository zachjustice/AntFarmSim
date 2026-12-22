# AGENTS.md

Browser game. Plain scripts, no build. Pushing to `main` deploys to GitHub Pages, so keep paths relative.

## Commands

```sh
cat js/*.js | node --check -    # syntax and duplicate names
node test/run.js . word         # tests with this word in the file or test name. Leave out ". word" for all
node test/fps.js old_dir .      # real frames per second
node test/bench.js old_dir .    # script time
```

- Tests need Chrome and Playwright. Copy a test in `test/cases/basic.js` to start. Tests use a fixed random seed and stop the main loop. Step the game with `update(1 / 30)`.
- Add a test for each bug you fix.
- Lines are long. Cut search output: `grep -n name js/*.js | cut -c1-200`.

## Traps

- All scripts share one global scope and load in the order in `index.html`. A name used in two files stops the second file from loading.
- Change dirt only with `dig()` and `fill()`. Paths and rooms update over the next few ticks. To update now, call `rebuildNav()`, then `rebuildRooms()`.
- Soil, rooms and scaffolding are cached. After changing how they look, call `dirtyRoom()` or `dirtyArea()`.
- Change a room's role with `setRole()`. After other room changes, call `fitOut()`.
- Ant behaviors are generators. A loop without `yield` freezes the page. `walk()` returns false if interrupted.
- Ants outside the view update every 6th tick. Use `DT` for time. Do not count ticks.
- `a.x, a.y` is for path finding. `a.px, a.py` is where the ant is drawn.
- `V` is the visible area. `B` is the explorable area.

## Saves

Old saves must load, including `v: 1`.

- Ants, items and `NOSTATS()` are saved by position. Add new fields at the end.
- Changing `C`, `GX`, `GY`, `X0`, `Y0` or `STEP` breaks saved scaffolding.
- Changing `hash()` or `findAt()` moves treasure.

## Speed

- Must work with 500 ants. No loops over the grid (`N`), and no slow work per ant, on each tick.
- Test drawing with `fps.js`. Calling `render()` in a loop gives false numbers.
- Already tried, without a graphics card: one shared sprite canvas (slower), stored pictures for 16 angles (116 MB), writing pixels in JavaScript (7 ms of script per frame), WebGL (slower here, may be faster on a phone).

## Text

Plain and flat in the game, docs and comments. Short sentences. No jokes or metaphors. Example: "A small brass key."
