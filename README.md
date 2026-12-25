# VaporSpace

![VaporSpace banner](docs/banner.png)

An infinite spatial AI canvas for system design. Type a prompt and VaporSpace builds cards on the canvas: flowcharts, database ERDs, UI wireframes, landing pages, presentations, tech stacks, ad copy and pseudocode. Pan, zoom, rearrange, share a workspace and clone public ones from Explore.

Live demo: https://mohammadharrisbin.github.io/vaporspace/

## Screenshots

![Canvas with a generated checkout flow and database schema](docs/screenshots/01-canvas.jpg)

![Template gallery](docs/screenshots/02-templates.jpg)

![Explore shared workspaces](docs/screenshots/03-explore.jpg)

## What works without a server

The app now runs fully in the browser. With no Base44 app id set, it starts on a built-in local backend:

- One local user, no sign-in wall. Credits show 500.
- Canvases and cards persist in `localStorage`.
- The AI chat suggests cards for your prompt, and each generator makes prompt-aware content for its type: checkout prompts give a checkout flow, store prompts give an orders schema, and so on.
- Explore comes pre-filled with four shared workspaces you can like and clone.
- File attachments work (stored in the browser as data URLs), and images are generated as inline SVG.

If you set the Base44 variables, the app uses the hosted Base44 backend instead. The local fallback is skipped in that case.

## Run locally

Needs Node.js 18 or newer.

```bash
npm install
npm run dev
```

Open http://localhost:5173. `npm run build` makes a static site in `dist/` (relative paths, hash routing), which is what the Pages workflow deploys.

## Stack

React 18, Vite, Tailwind CSS, shadcn/ui, Framer Motion, react-router. Content generation runs in the browser in local mode, or through Base44 functions when a Base44 app id is set.

## License

MIT
