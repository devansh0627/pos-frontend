# POS frontend

React and Vite staff interface for the POS backend. See [frontend design](./DESIGN.md) for checkout recovery and receipt behavior.

## Local development

Use Node.js ^20.19.0 or >=22.12.0.

```sh
npm ci
npm run dev
```

The browser calls the same-origin `/backend` path. Vite strips that prefix and forwards requests to Spring Boot, defaulting to `http://localhost:8080`. To override it, copy `.env.example` to `.env` and set `VITE_SERVER_URL`. Do not put credentials in Vite environment variables.

A production host must route `/backend/*` to Spring Boot (stripping the prefix) before applying SPA fallback. Preserve session cookies and do not cache auth responses. The Vite proxy is not part of the built SPA.

## Checks

Run `npm run lint` and `npm run build`. For local integration, start the checkout-capable backend against a test database and check `/backend/actuator/health` through Vite.

## Current scope

Use staff accounts provisioned on the backend; there is no public signup. The browser restores the server-issued session on refresh. Cashiers see Create Order and View Orders, while admins also see catalog, customer, and staff lists. Order visibility is decided by the backend.

Create Order supports customer lookup, saving a missing phone number, paid cash sales, and member credit sales. The selling cashier can submit credit payments and admins can manage the daily rate and review those payments. Saved receipts can be reopened and printed. Admins can configure and toggle Buy N Get M Free offers in Products. The customer and staff lists are read-only.
