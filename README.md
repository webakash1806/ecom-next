# client-next

The Printer Point storefront on Next.js (App Router). The pages, components, Redux store and API
calls are the same code as `../client`. Next.js adds server-generated SEO on top:

- per-page `<title>`, description and canonical URL
- link previews (`og:` / `twitter:` tags) on product, category and brand pages
- schema.org `Product` data (price, stock, brand, rating) on product pages
- `/sitemap.xml` built from the live catalog, refreshed at most once an hour
- `/robots.txt` that blocks cart, account, auth and checkout pages

The backend and admin panel are unchanged.

## How it maps to the Vite client

| Vite client | Here |
|---|---|
| `src/pages/*` | `src/views/*` (renamed: Next treats a `pages` folder as routes) |
| `App.tsx` routes | `src/app/**/page.tsx`, one folder per URL |
| `App.tsx` providers, auth guard, scroll-to-top | `src/app/_shell/ClientShell.tsx` |
| `react-router-dom` | aliased to `src/lib/router-compat.tsx` (built on `next/navigation`) |
| `import logo from '@/assets/logo.png'` | `'/assets/logo.png'` served from `public/assets` |
| `VITE_*` env vars | `NEXT_PUBLIC_*` (same names otherwise) |

## Run locally

```bash
npm install
npm run dev        # http://localhost:5174
```

The API only allows CORS from known origins (`localhost:5173` locally), so API calls fail on 5174.
To test against the real API, stop the Vite client and run this app on 5173: `npm run dev -- -p 5173`.

## Environment

Copy `.env.example` to `.env.local` and set:

- `NEXT_PUBLIC_API_BASE_URL`, `NEXT_PUBLIC_API_KEY`, `NEXT_PUBLIC_GOOGLE_CLIENT_ID`, ... (same values as the Vite `VITE_*` ones)
- `NEXT_PUBLIC_SITE_URL`: public URL of the store, used in canonical links and the sitemap (default `https://printerpoint.co.in`). At any other address the shop tells Google not to list it, so set this before building the live shop
- `NEXT_PUBLIC_SITE_NAME`: suffix for page titles (default `Printer Point`)
- `API_BASE_URL_INTERNAL` (optional): API URL the Next server uses for SEO fetches, e.g. `http://127.0.0.1:3000/v1` on the same machine

`NEXT_PUBLIC_*` values are baked in at build time: rebuild after changing them.

## Deploy

```bash
npm ci
npm run build
pm2 start npm --name client-next -- start      # listens on 5174
```

nginx: proxy the storefront domain to `http://127.0.0.1:5174` instead of serving the Vite `dist/` folder.
Keep the old `dist/` config around to roll back.
