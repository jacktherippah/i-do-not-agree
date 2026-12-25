# I DO NOT AGREE

A website has updated its Terms. You click **I do not agree**, and the letter **I** falls off the button.

That's you. The rest of the game takes place inside the contract. The words are the floor, and they are also the laws of physics. Take `NOT` out of *"I shall NOT jump"* and you can jump, but there is now a hole where you were standing.

**Play: https://jacktherippah.github.io/i-do-not-agree/**

| | |
|---|---|
| Move | Arrow keys, or A and D |
| Jump, if permitted | Space, W or Up |
| Take or place a word | E, X or Enter |
| Restart page | R |
| Sound | M |
| Contents | Esc |

It works on phones too. It has no dependencies, build step or tracking, and the company is not real.

## How it works

- `js/engine.js` reads each clause as *subject, modal, NOT?, property* and turns it into physics. It never touches the DOM.
- `js/levels.js` holds the pages as text on a 64 by 22 grid.
- `js/main.js` draws everything and runs the suspiciously normal website.
- `js/audio.js` synthesises the typewriter, the rubber stamp and the hold music.
- `tools/solve.mjs` plays every page by brute force and finds the fewest word-thefts that beat it. If a page can be beaten with fewer than intended, it fails.

```sh
python3 -m http.server     # play locally at localhost:8000
node tools/solve.mjs       # check every page
node tools/trace.mjs 9 4   # spoiler: the solver's route through page 9
```

The typeface is [Courier Prime](https://quoteunquoteapps.com/courierprime/), used under the SIL Open Font License (`fonts/OFL.txt`).
