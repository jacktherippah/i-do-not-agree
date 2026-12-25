# I DO NOT AGREE

A website has updated its Terms. You click **I do not agree**, and the letter **I** falls off the button.

That's you. The rest of the game takes place inside the contract. The words are the floor, and they are also the laws of physics. Take `NOT` out of *"I shall NOT jump"* and you can jump, but there is now a hole where you were standing.

**Play: https://jacktherippah.github.io/i-do-not-agree/**

![The I falls off the button, then steals words from the contract to escape it](play.gif)

| | |
|---|---|
| Move | Arrow keys, or A and D |
| Jump, if permitted | Space, W or Up |
| Take or place a word | E, X or Enter |
| Restart page | R |
| Hint | H |
| Sound | M |
| Contents | Esc |

It works on phones too. It has no dependencies, build step or tracking, and the company is not real.

## Draft your own terms

Write a page in the [drafting office](https://jacktherippah.github.io/i-do-not-agree/draft.html), have Legal check that it can be escaped, and send someone the link. The whole page is stored inside the link, so there is no server.

## How it works

- `js/engine.js` reads each clause as *subject, modal, NOT?, property* and turns it into physics. It never touches the DOM.
- `js/levels.js` holds the pages and the appendix as text on a 64 by 22 grid.
- `js/main.js` draws everything and runs the suspiciously normal website.
- `js/audio.js` synthesises the typewriter, the rubber stamp and the hold music.
- `js/solver.js` plays pages by brute force. The drafting office runs it in a worker as "Legal".
- `js/draft-format.js` packs a page into a link, and treats every incoming link as hostile.
- `tools/solve.mjs` plays every page by brute force and finds the fewest word-thefts that beat it. If a page can be beaten with fewer than intended, it fails.

```sh
python3 -m http.server     # play locally at localhost:8000
node tools/solve.mjs       # check every page
node tools/routes.mjs      # rebuild the "Show me" demonstrations
node tools/trace.mjs 9 4   # spoiler: the solver's route through page 9
```

The typeface is [Courier Prime](https://quoteunquoteapps.com/courierprime/), used under the SIL Open Font License (`fonts/OFL.txt`).
