# Axioms Store — Frontend

React single-page application for the Axioms Store: customer storefront, stealth admin dashboard and tokenized review form.

<p>
  <img src="https://img.shields.io/badge/React_19-20232A?style=flat-square&logo=react&logoColor=61DAFB" alt="React" />
  <img src="https://img.shields.io/badge/Vite_8-646CFF?style=flat-square&logo=vite&logoColor=white" alt="Vite" />
  <img src="https://img.shields.io/badge/React_Router_7-CA4245?style=flat-square&logo=react-router&logoColor=white" alt="React Router" />
</p>

> Part of the [Axioms monorepo](../README.md). The API lives in [`../backend`](../backend).

---

## Stack

| Concern | Implementation |
|---|---|
| UI | React 19 (JSX + TSX entry) |
| Build | Vite 8 |
| Routing | React Router 7 (`BrowserRouter`) |
| Styling | Hand-written responsive CSS |
| State | React hooks + `localStorage` cart persistence |

## Routes

| Path | Component | Purpose |
|---|---|---|
| `/` | `src/customer.jsx` | Storefront, product pages, cart, checkout, reviews |
| `/axm-locushdq` | `src/admin.jsx` | Hidden admin dashboard (JWT protected) |
| `/review?token=...` | `src/reviewform.jsx` | Tokenized customer review form |

`src/main.tsx` wires the three routes; `src/App.tsx` is the original Vite starter component and is not mounted.

## Setup

```bash
npm install
copy .env.example .env         # Windows
# cp .env.example .env         # macOS / Linux
```

`.env`:

```env
VITE_API_BASE_URL=http://localhost:8000
```

Start the dev server:

```bash
npm run dev
# http://localhost:5173
```

The backend must be running, and the URL must have no trailing slash.

## Scripts

| Command | Purpose |
|---|---|
| `npm run dev` | Vite development server with HMR |
| `npm run build` | Production build to `dist/` |
| `npm run preview` | Serve the production build locally |
| `npm run lint` | ESLint |

## Production

`vercel.json` rewrites every path to `index.html`, so React Router routes survive a refresh. On Vercel:

- Framework preset: **Vite**
- Build command: `npm run build`
- Output directory: `dist`
- Environment variable: `VITE_API_BASE_URL=https://<your-api-host>`

Vite inlines `VITE_*` variables at build time, so set the variable before building.

## Project structure

```text
frontend/
├── public/            logo.svg, sidelogo.ico
├── src/
│   ├── main.tsx       Router entry
│   ├── customer.jsx   Storefront + cart + checkout
│   ├── admin.jsx      Admin dashboard
│   ├── reviewform.jsx Review submission
│   ├── admin.css
│   ├── styles.css
│   ├── reviewform.css
│   ├── index.css
│   ├── App.css
│   └── assets/
├── index.html
├── vite.config.ts
├── vercel.json
└── package.json
```

## Notes

- The admin URL is intentionally obscure rather than linked from the storefront.
- Cart data is stored in `localStorage` under the browser profile.
- Receipts are generated client-side; invoices open in WhatsApp via `wa.me`.
- Never commit `.env`; only `.env.example` is tracked.

## License

GNU General Public License v3.0. See [LICENSE](LICENSE).
