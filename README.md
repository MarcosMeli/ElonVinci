# Rise and fall

Elon Musk's milestones and failures as one 3D line, from 2002 to today, and what is planned next. Built with Three.js and Vite.

Live page: https://marcosmeli.github.io/ElonVinci/

## The Starship page

https://marcosmeli.github.io/ElonVinci/Starship/ is a separate page, with every Starship flight, every vehicle lost on the ground, the Raptor engine versions, and the launch tower and pads. It is in English only.

- `flights.js`: every entry, with its text, vehicle versions, sources and the captions (`beats`) shown during its animation
- `scenes.js`: one animation per entry. `flight({...})` builds a full flight from a few options
- `pads.js`: the animations of the launch tower and the two pads
- `raptor.js` and `vehicles.js`: the engines, ships, boosters, prototypes, tower and pads
- `main.js` and `page.css`: what only this page has, the engine diagrams and the results table

## The Tesla page

https://marcosmeli.github.io/ElonVinci/Tesla/ has 50 scenes: every car, the crises, the factories, and each generation of battery and motor. It is in English only.

- `entries.js`: every entry, with its text, specs, sources and captions, and the two tables on the first screen
- `scenes-early.js`, `scenes-middle.js`, `scenes-late.js`: one animation per entry, joined in `scenes.js`
- `cars.js`: the cars, drawn from side and top outlines in `CARS`, and the chassis, trucks and opening doors
- `power.js`: battery cells and the inside of the motors, both at true relative size
- `props.js`: factories, people, robot arms, gauges, charts and houses

Add `#flight-5` (or any other id) to the address to open one entry directly.

## The Optimus page

https://marcosmeli.github.io/ElonVinci/Optimus/ is a separate page with every version of Tesla's robot, from the dancer in a suit to the first production line. It is in English only.

- `entries.js`: every entry, with its text, sources, captions and who was in control of the robot (`who`)
- `scenes.js`: one animation per entry, and the walking versions of the first screen (`intro`)
- `robots.js`: the versions, the people and the large hands. `pose()` places the hands and feet, and the elbows and knees follow. `walk()` gives the pose after a distance walked
- `props.js`: tables, cars, factory arms and the red signal between an operator and a robot
- `main.js` and `page.css`: what only this page has, the sign that says who is in control and the two tables

V3 has not been shown, so it is drawn under a sheet. Where a source does not name the version, the entry says which one is drawn.

## The Neuralink page

https://marcosmeli.github.io/ElonVinci/Neuralink/ is a separate page, with every step of Neuralink, the setbacks, and each version of the implant and the robot. It is in English only.

- `entries.js`: every entry, with its text, sources and captions, and the two tables on the first screen
- `scenes.js`: one animation per entry. `dive()` goes from the room into the brain, and `thr` in a scene feeds the thread counter
- `body.js`: the brain, a slice of skull and brain, neurons, the threads, people and animals
- `hardware.js`: the implants, needle, robots, robotic arm and screens
- `land.js`: a coarse map of the land, for the globe

## The workshop page

https://marcosmeli.github.io/ElonVinci/Workshop/ is a table with one sheet per topic: a drawing after Leonardo, and on it the matching object. It opens the other pages. It is in English only, and uses the objects, movements and entries in `src/`.

- `pages.js`: what lies on the table. A page that is not live yet has no `href`, and its object is see-through. When a page goes live, add its `href` here
- `drawings.js`: the pen drawings, simplified and not copies of the originals
- `table.js`: the table, the camera and the opening of a sheet
- `main.js` and `page.css`: the page and its look

Add `#falcon` (or any other id in `pages.js`) to the address to pick one directly.

## The Falcon page

https://marcosmeli.github.io/ElonVinci/Falcon/ is a separate page about Falcon 1, Falcon 9 and Falcon Heavy: the flights that did something first, failed in a new way or set a record, and the Merlin engine versions. It is in English only.

- `flights.js`: every entry, in the same form as on the Starship page, and the numbers for the results table
- `scenes.js`: one animation per entry. `fly({...})` builds a whole Falcon 9 flight, `heavy({...})` a Falcon Heavy one, `deck(...)` a landing on a drone ship, and `small(...)` a Falcon 1 flight
- `engines.js` and `merlin.js`: the scenes about the engines, and the engines themselves
- `vehicles.js`: rockets, Dragon, payloads, pads and the drone ship, all to one scale (one unit is 10 metres)
- `handover.js`: the last entry, which uses the Starship models from `Starship/vehicles.js`

## What the pages share

Everything in `shared/` is used by every page, so a change there changes them all. Check each page after one.

- `base.css`: colours, type, buttons, the timeline and the language selector
- `parts.js`: the HTML of the shared buttons, the head of the page and the visitor counts. `<!-- @zoom -->` in an `index.html` becomes the zoom buttons when the site is built
- `controls.js`: what the buttons and keys do, the timeline, full screen, light and dark. `icons.js` has the icons
- `i18n.js` and `i18n/`: the language choice and selector, and the words of the shared controls in each language
- `world.js`: the 3D view, the line, and how a visitor zooms, turns and moves
- `shapes.js`: simple solids, time curves and text for models

Pages made of animated scenes, like Starship and Neuralink, share more:

- `scene-page.js`, `scene-page.css`: the whole page, with its play buttons, panel, filters and tour
- `scene-world.js`: the stages on the line, the camera and the clock
- `kit.js`, `stage.js`, `effects.js`: materials, what every scene starts from, and explosions, vapour, debris and splashes

## Add a page

Make a folder with an `index.html`, and it is built as a page of its own. Nothing else needs to list it. For a page made of scenes, copy `Starship/index.html`, change the name, texts and first screen, and write a `main.js`:

```js
import { scenePage } from '../shared/scene-page.js';
import { ENTRIES } from './entries.js';
import { SCENES } from './scenes.js';

scenePage({ entries: ENTRIES, scenes: SCENES, filters: [['all', 'Everything', () => true], ['losses', 'Losses', m => m.kind === 'loss']] });
```

An entry, in order of date:

```js
{ id: 'model-s', date: '2012-06-22', kind: 'win', lift: 1.5, name: 'Model S', result: 'Success',
  spec: [['Range', '426 km']], what: '...', why: '...', beats: [[0, 'Caption', 'Second line']], src: [['Source name', 'https://...']] }
```

- `kind`: `win` and `mixed` (with `lift`, how far the line climbs), `loss` (with `drop`), `plan` (dashed, with `lift`), or a kind of the page's own named in `quiet`, like the engines and pads of Starship
- `when` replaces the date shown, `year` replaces the large year for a plan without a date, and `first` adds a line under the result
- `beats`: captions, each with the second it appears

A scene is a function that returns what `stage(left, right)` gives, plus:

- `dur`: its length in seconds, 0 for one that does not move
- `pose(t)`: puts everything where it is at time `t`, so it can be paused and dragged
- `cam(t)`: `[x, y, height, width]` of what the camera should show
- `rest`: the time it is shown at when it is not playing
- `deep`: true when it reaches far behind the line, so the red area behind losses leaves room for it
- `loop`: true for a scene that starts again by itself

Pass `intro` to `scenePage` with the id of a scene to show that scene on the first screen instead of the line.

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

The page is dark unless the device asks for light. Page colours are at the top of `shared/base.css`. The 3D colours are in `src/world.js` and `src/models.js` for the main page, and in `shared/scene-world.js` and `shared/kit.js` for pages made of scenes.

## Languages

English, Spanish, German and French. The page takes the first of these in the browser's language list, and English if there is none. The selector in the corner of the 3D view changes it, and the browser remembers the choice. Add `?lang=es` (or `de`, `fr`, `en`) to the address to see one directly.

English entries stay in `src/milestones.json` and `src/leonardo.json`, the rest of the page's English text is in `src/i18n/en.json`, and the words of the shared controls are in `shared/i18n/en.json`. Each other language is one file with the same ids next to each `en.json`, and anything missing there shows in English. After adding or changing English text, update the other three files; `npm run check-i18n` lists what is missing.

## Visitor counts

Page visits are counted with [GoatCounter](https://www.goatcounter.com), without cookies. The numbers are at https://marcosmeli.goatcounter.com. Every page has the script, from `shared/parts.js`, and it skips visits from `localhost`.

## Where things are on the main page

- `src/milestones.json`: every entry, with dates, text, importance (`imp`: 3 defining, 2 major, 1 minor, 0 idea) and sources. `kind` is `milestone`, `failure`, `idea` or `future` (planned, drawn see-through, with `dateText` for the stated date)
- `src/i18n.js`: puts the entries in the chosen language
- `src/leonardo.json`: the Leonardo and Musk comparison on the landing page
- `src/models.js`: one simple 3D object per entry, and Musk on his Starship
- `src/world.js`: the line, the falls, the camera and the ride
- `src/motion.js`: how each object moves when you arrive at it
- `src/scene2008.js`: the 2008 scene and its timing
- `src/main.js`: page state, filters, the ride and full stories
