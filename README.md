# Rise and fall

Elon Musk's milestones and failures as one 3D line, from 2002 to today, and what is planned next. Built with Three.js and Vite.

Live page: https://marcosmeli.github.io/ElonVinci/

## Run it

```
npm install
npm run dev
```

`npm run build` writes the site to `dist/`. Every push to `main` builds and deploys it to GitHub Pages. In the repository settings, Pages > Source must be set to GitHub Actions.

## Controls

Scroll or pinch to zoom, drag to turn, Shift and drag to move, right click to reset. Arrow keys move between entries, `+`, `-` and `0` zoom and reset, `F` goes full screen, `Esc` closes the full story or ends the ride.

The Future button shows or hides what is only planned. It is on by default.

## Light and dark

The page is dark unless the device asks for light. Page colours are at the top of `src/app.css`, and the 3D colours are in `src/world.js` and `src/models.js`.

## Languages

English, Spanish, German and French. The page takes the first of these in the browser's language list, and English if there is none. Add `?lang=es` (or `de`, `fr`, `en`) to the address to see one directly.

English entries stay in `src/milestones.json` and `src/leonardo.json`, and the rest of the English text is in `src/i18n/en.json`. Each other language is one file in `src/i18n/` with the same ids, and anything missing there shows in English. After adding or changing English text, update the three files; `npm run check-i18n` lists what is missing.

## Visitor counts

Page visits are counted with [GoatCounter](https://www.goatcounter.com), without cookies. The numbers are at https://marcosmeli.goatcounter.com. The script is at the end of `index.html`, and it skips visits from `localhost`.

## Where things are

- `src/milestones.json`: every entry, with dates, text, importance (`imp`: 3 defining, 2 major, 1 minor, 0 idea) and sources. `kind` is `milestone`, `failure`, `idea` or `future` (planned, drawn see-through, with `dateText` for the stated date)
- `src/i18n.js`: picks the language and formats dates
- `src/leonardo.json`: the Leonardo and Musk comparison on the landing page
- `src/models.js`: one simple 3D object per entry, and Musk on his Starship
- `src/world.js`: the line, the falls, the camera and the ride
- `src/motion.js`: how each object moves when you arrive at it
- `src/scene2008.js`: the 2008 scene and its timing
- `src/main.js`: page state, filters, timeline and full stories
