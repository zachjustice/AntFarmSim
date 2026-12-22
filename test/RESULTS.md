# Speed results, December 2026

Old version: commit 8fb88b9. All numbers are for 500 ants, measured on a 2-core machine with no graphics card. Run `bench.js` and `fps.js` to repeat them.

The goal was 10x. It was not reached. Most things are 2 to 3 times as fast.

| What | Old | New | Change |
| --- | --- | --- | --- |
| Frames per second, view still | 26 | 45 | 1.7x |
| Frames per second, scrolling | 44 | 77 | 1.7x |
| Script time for 60 seconds of game time | 5.0 s | 1.5 s | 3.3x |
| Average update | 1.48 ms | 0.49 ms | 3.0x |
| Script time to draw a frame | 2.1 ms | 1.2 ms | 1.7x |
| Longest pause after digging | 142 ms | 16 ms | 9.1x |
| Update the counters | 0.08 ms | 0.13 ms | slower |
| Save | 5.1 ms | 7.1 ms | slower |

With 10 ants there is little change.

## Why not 10x

The old version showed about 29 frames per second in the test view, with 265 ants on screen. 10x is 290, which is 3.4 ms per frame. On this machine, clearing the screen and showing it takes 2.5 ms. That leaves 0.9 ms for everything else. The fastest way found to draw 265 ants takes about 1.6 ms, and it can not rotate them.

The simulation would have to run in 0.15 ms per update. Moving 500 ants, their choices and their items takes more than that, even with path finding almost free.

A device with a graphics card draws much faster. That was not tested.

## What worked

- Two canvases. Soil and sky are painted only when they change.
- Ants, items and labels are drawn once as pictures and reused.
- Routes are read from four path trees. A search is used only when the trees might give a long route.
- Ants outside the view update every 6th tick with a longer time step.
- Rooms that did not change are skipped after digging.
- Work after digging is spread over several updates.
- Ants and items always have the same fields, and `Math.hypot` is not used.

## What was tried and not kept

| Idea | Result |
| --- | --- |
| All pictures on one large canvas | Slower. Chrome copied the whole canvas for each ant. |
| Store ants at 32 angles | Slower. There were too many pictures, so they were made again all the time. |
| Store ants at 16 angles | About 80 to 90 frames per second, but 116 MB of pictures. That can crash a phone. |
| WebGL | Script time fell from 0.7 to 0.15 ms, but the total was slower (27 ms against 22 ms of CPU per frame) without a graphics card. It may be faster with one. |
| Write the pixels in JavaScript | Half the total CPU, but 7 ms of script per frame instead of 0.6 ms. Worse on a phone. |

Not tried: WebAssembly, drawing in a worker, showing fewer frames, and lower resolution. The first two need a second copy of the drawing code or a build step. The last two would look worse.

## A mistake to avoid

An early version of `bench.js` called `render()` in a loop and showed a 42x gain. That was false. The browser had not finished drawing. Measure drawing in real frames.
