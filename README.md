# People Simulator

Static web toy: little people wander a blank world, satisfy needs (eat, sleep, TV, toilet, socialize, bond, mate), and can have children. **All control is through the command palette** (`⌘K` / `Ctrl+K`) plus click to select someone.

## Run locally

```bash
npm install
npm run dev
```

## Build (static hosting)

```bash
npm run build
```

Upload the `dist/` folder to any static host (GitHub Pages, Netlify, Cloudflare Pages, S3, etc.). No server or env vars required.

## Controls

| Input | Action |
|--------|--------|
| `⌘K` / `Ctrl+K` | Command palette |
| `WASD` / arrows | Pan camera |
| Mouse wheel | Zoom |
| Click empty space | Deselect (clears selection if you miss people) |
| Click person | Select (inspector bottom-right) |
| `Escape` | Cancel pending object placement |

Use the palette to spawn people, place fridges/beds/TVs/couches/toilets, adjust traits, pause, change speed, save/load to `localStorage`, and reset the world.

## Stack

Vite, React, TypeScript, PixiJS, Zustand, cmdk, Tailwind, seedrandom.

## License

MIT
