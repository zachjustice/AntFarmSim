# AGENTS.md

Browser game. Plain scripts, no build, no dependencies. `README.md` has the controls and a file list. Pushing to `main` updates the GitHub Pages site. Keep all paths relative.

## Check your work

```sh
node test/run.js            # all tests. Needs Playwright and Chrome
node test/run.js . word     # only tests with this word
node test/bench.js old new  # script time, comparing two copies of the game
node test/fps.js old new    # real frames per second
```

Add a test to `test/cases` for each bug you fix. For a syntax check only:

```sh
cat js/*.js | node --check -
```

All files share one global scope, so check them together. A name declared in two files stops the second file from loading.

To test behavior, open the page in headless Chrome and step the game yourself. It is much faster than waiting:

```js
await page.evaluate(() => { window.requestAnimationFrame = () => 0 })  // stop the loop, then wait 100 ms
await page.evaluate(() => { for (let i = 0; i < 30 * 60; i++) update(1 / 30); render(); hud() })  // 60 seconds
```

All globals (`ants`, `rooms`, `items`, `dig`, `cam`) can be used inside `evaluate`. Serve over HTTP to test saves.

## Rules

- Change dirt only with `dig()` and `fill()`. Paths and rooms update on a later `update()`. To update them now, call `rebuildNav()`, then `rebuildRooms()`.
- Ants outside the view update every 6th tick with a longer `DT`. Use `DT` for time in ant code, and do not count ticks.
- Soil, room decor and scaffolding are cached in tiles. If one changes, call `dirtyRoom(o)` or `dirtyArea(l, t, r, b)`, or it will not redraw.
- Call `fitOut(o)` after changing a room's role or scaffolding. Use `setRole()` to change a role.
- Ant behaviors are generators that run one step per tick. A loop without `yield` freezes the page. `walk()` returns false if it was interrupted, so check the result.
- `a.x, a.y` is the ant's position for path finding. `a.px, a.py` is where it is drawn.
- `V` is the visible area. `B` is the explorable area. Ant behavior should use `B`.
- Colonies can have 500 ants. Do not loop over the whole grid (`N`) or do slow work per ant per tick.
- Moving things are drawn in `frame.js` from stored pictures. Straight copies are cheap. Rotated or scaled ones cost about 10 times more without a graphics card.
- Measure drawing with `test/fps.js`. Calling `render()` in a loop gives false numbers, because the browser falls behind.

## Saves

Players have saved colonies. Old saves must still load, including `v: 1`.

- Ants, items and stats are saved as arrays by position. Add new fields at the end only. This includes the key order in `NOSTATS()`.
- Do not change `C`, `GX`, `GY`, `X0`, `Y0` or `STEP` without converting saved scaffolding.
- Do not change `hash()`. Treasure positions and the soil depend on it. Changing `findAt()` also moves buried treasure.

## Adding things

- Room role: `ROLE`, `needs()`, `decide()`, `belongs()`, `slots()`, `decor()`.
- Item type: `THING`, `belongs()`, `deliver()`, `drawItem()`.
- Script file: add it to `index.html` in load order.

## Text

Use plain, flat wording in the game, README and comments. Short sentences. No jokes, metaphors or personality. Example: "A small brass key."
