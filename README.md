# Rise and fall

Elon Musk's milestones and failures as one 3D line, from 2002 to today. Built with Three.js and Vite.

Live page: https://marcosmeli.github.io/ElonVinci/

## Run it

```
npm install
npm run dev
```

`npm run build` writes the site to `dist/`. Every push to `main` builds and deploys it to GitHub Pages. In the repository settings, Pages > Source must be set to GitHub Actions.

## Where things are

- `src/milestones.json`: every entry, with dates, text, importance (`imp`: 3 defining, 2 major, 1 minor, 0 idea) and sources
- `src/models.js`: one simple 3D object per entry
- `src/world.js`: the line, the falls, the camera
- `src/main.js`: page state, filters, quotes and timeline
