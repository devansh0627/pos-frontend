# POS frontend

## Stack and structure

- JavaScript/JSX SPA: React 19, React Router 7, Vite 7, Tailwind CSS 4, Axios, and Lucide icons. Use npm and the checked-in lockfile.
- [main.jsx](./src/main.jsx) mounts React in Strict Mode. [App.jsx](./src/App.jsx) owns the router and protected layout. Staff sign in at `/login`; public signup is disabled. The shared [Navbar](./src/component/Navbar.jsx) reflects the current staff role. The server enforces the actual access policy.
- Follow the existing function-component, hook, and Tailwind patterns. The session is shared through [SessionProvider](./src/session/SessionProvider.jsx); checkout draft state stays in its page.

## API and workflow boundaries

- [client.js](./src/api/client.js) makes same-origin requests under `/backend`. Vite forwards those requests to Spring using `VITE_SERVER_URL` (see [README](./README.md)); production needs the same prefix rewrite.
- Staff auth uses a server-issued cookie and the Spring auth endpoints. Fetch a fresh CSRF token for each explicit login, logout, product or customer create, phone save, promo update, sale, payment submission, or review attempt. Never persist credentials, roles, or CSRF tokens in browser storage.
- Cashiers have Create Order and View Orders. The active catalog, order history, and admin customer and staff lists use live read endpoints. A protected-list 401 invalidates frontend session state; a 403 is shown as access denied.
- Create Order uses the checkout customer and sale APIs. The backend owns pricing, stock, and saved receipts. See [DESIGN.md](./DESIGN.md) for cash confirmation, idempotent retry, and reprint behavior. Admins can create products and customers, configure product promos and credit rates, and review credit collections. The frontend displays server-calculated balances and prints approved payment snapshots. Editing an existing phone is not available. Do not reuse unmounted prototypes as evidence of a working API.

## Local checks

- Vite's locked version requires Node.js `^20.19.0 || >=22.12.0`. Install with `npm ci`.
- `npm run dev` starts Vite; `npm run build` creates `dist/`; `npm run preview` serves the production build locally.
- `npm run lint` checks JS/JSX with ESLint. No automated test script or test suite is checked in.
