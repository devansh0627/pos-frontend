# POS frontend

## Stack and structure

- JavaScript/JSX SPA: React 19, React Router 7, Vite 7, Tailwind CSS 4, Axios, and Lucide icons. Use npm and the checked-in lockfile.
- [main.jsx](./src/main.jsx) mounts React in Strict Mode. [App.jsx](./src/App.jsx) owns the `BrowserRouter`, route table, and layout. `/` and `/Dashboard` show the dashboard; unknown paths redirect to `/Dashboard`. `/Signup` has no sidebar.
- [pages/](./src/pages) holds the dashboard, signup, customer list/add/details/history, product list/add, order entry/list, and receipt screens. Most POS pages render the shared [Navbar](./src/component/Navbar.jsx) with page metadata and `isVisible`; the app layout reserves sidebar space.
- Follow the existing function-component, hook, and inline Tailwind utility patterns. State is page-local; there is no global store or query cache. Customer details and purchase history take their data from router navigation state, not from `:accNo` lookups. Direct entry without that state is not fully supported.

## API and workflow boundaries

- Axios calls are made directly; there is no shared API client. The product list calls `GET http://localhost:3000/api/product/getProducts`; signup calls `POST http://localhost:3000/api/signup` with `username`, `email`, and `password`.
- [products.js](./src/utils/products.js) exports the shared product form defaults and an unwired `addProduct` helper that posts to `${VITE_SERVER_URL}/api/product/addProducts`. `VITE_SERVER_URL` does not configure the active calls above. Product form code is inconsistent about `name` versus `pname`; do not infer a backend schema from the local form.
- Product edits/deletes are local, the standalone add-product form does not persist, and inline product add calls an undefined handler. Customer and order data are fixtures or local state; payment receipt printing does not record a payment.
- Current order UI defaults to Cash and a 20% line discount, also offering Borrowed and 25%. Save requires a customer, cashier, and at least one line. Amounts are displayed in Philippine pesos. Order entry calculates a due date of one calendar month plus six days; purchase history uses one calendar month. These are observed UI behaviors, not confirmed backend policy. Receipt numbers are generated client-side and are not guaranteed unique.
- Some navigation targets do not match the route table, including order save (`/orders` versus `/viewOrders`), customer details/history links with a `/customers` prefix, and receipt/payment links. Check both the route definition and its callers when changing a flow.

## Local checks

- Vite's locked version requires Node.js `^20.19.0 || >=22.12.0`. Install with `npm ci`.
- `npm run dev` starts Vite; `npm run build` creates `dist/`; `npm run preview` serves the production build locally.
- `npm run lint` checks JS/JSX with ESLint. No automated test script or test suite is checked in.
