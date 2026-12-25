# VaporSpace

![VaporSpace banner](docs/banner.png)

VaporSpace is an infinite spatial AI canvas for system design. Type a prompt and it builds canvas nodes for you: flowcharts, database ERDs, UI wireframes, landing pages, presentations and tech stacks. Pan, zoom and share a workspace so others can open and clone it.

## Status

The public demo at vaporspace.world is offline right now (the host returns HTTP 402). Run the app locally with the steps below.

## Screenshots

![Home page](docs/screenshots/01-home.jpg)

![Templates](docs/screenshots/02-templates.jpg)

## Run locally

You need Node.js 18 or newer.

```bash
npm install
npm run dev
```

Open http://localhost:5173.

The app is built on Base44. Authentication, data storage and the AI functions run on the Base44 backend. To use the hosted backend, set these variables in `.env.local`:

```env
VITE_BASE44_APP_ID=your_app_id
VITE_BASE44_APP_BASE_URL=https://your-app.base44.app
VITE_BASE44_FUNCTIONS_VERSION=your_functions_version
```

Or run `base44 dev` to start a local backend.

## Built with

- React 18, Vite, Tailwind CSS, shadcn/ui and Framer Motion
- Base44 SDK for auth, data and backend functions
- Nebius Token Factory and NVIDIA models (Nemotron / Llama 3.1 70B Instruct) to generate structured JSON: Mermaid flowcharts, ERDs, tech stacks and React wireframes

## License

MIT
