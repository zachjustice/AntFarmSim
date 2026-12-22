# AGENTS.md

Browser game. Plain scripts, no build, no dependencies. `README.md` has the controls and a file list. Pushing to `main` updates the GitHub Pages site. Keep all paths relative.

## Check your work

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
- Soil, room decor and scaffolding are cached in tiles. If one changes, call `dirtyRoom(o)` or `dirtyArea(l, t, r, b)`, or it will not redraw.
- Call `fitOut(o)` after changing a room's role or scaffolding. Use `setRole()` to change a role.
- Ant behaviors are generators that run one step per tick. A loop without `yield` freezes the page. `walk()` returns false if it was interrupted, so check the result.
- `a.x, a.y` is the ant's position for path finding. `a.px, a.py` is where it is drawn.
- `V` is the visible area. `B` is the explorable area. Ant behavior should use `B`.
- Colonies can have 500 ants. Do not loop over the whole grid (`N`) or do slow work per ant per tick.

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
