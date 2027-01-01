# POS frontend design

The backend’s [DESIGN.md](https://github.com/devansh0627/pos/blob/HEAD/DESIGN.md) is the source of truth for business rules and API contracts. Use the copy from the matching backend branch when testing unmerged changes. This note covers the visual foundation and frontend workflow behavior.

## Porcelain & Teal

[porcelain.css](./src/porcelain.css) is imported through the Tailwind entry point. The staff shell uses a porcelain canvas, and the `.pos-*` styles are opt-in for tables, lists, catalog cards, checkout, and payment screens. [Credit Settings](./src/pages/CreditSettings.jsx) is the reference form for future admin screens.

| Tokens | Use |
| --- | --- |
| `--pos-porcelain`, `--pos-surface`, `--pos-row-alt` | Porcelain canvas, solid white panels, and opaque alternate table rows. Keep forms, tables, prices, and totals opaque. |
| `--pos-ink`, `--pos-muted` | Charcoal for primary values and labels; muted ink for supporting information. |
| `--pos-border`, `--pos-control-border` | Subtle surface dividers and a stronger input/control boundary. |
| `--pos-teal`, `--pos-teal-hover`, `--pos-teal-soft`, `--pos-focus` | Primary actions, hover, selected navigation, and visible keyboard focus. |
| `--pos-danger`, `--pos-danger-soft`, `--pos-success`, `--pos-success-soft` | Text and backgrounds for error and success states. Pair color with a clear message. |
| `--pos-motion` | 140 ms for color changes only, 0 ms with reduced motion. Do not animate fields, prices, or totals. |

- Use `.pos-workspace` for the canvas, `.pos-surface` for opaque content, and `.pos-numeric` for tabular digits in rates, prices, and totals.
- Use `.pos-page` and `.pos-title` for wide staff screens, `.pos-rows` for row separators, and `.pos-table` for a semantic table. When a table needs horizontal scrolling, keep it inside a labeled, keyboard-focusable `.pos-scroll` region. Use `.pos-total` for the amount staff need to confirm; keep it distinct from secondary amounts.
- Pair `.pos-label` and `.pos-input` with an explicit label; use `aria-invalid` and `aria-describedby` to connect inline validation. Use `.pos-button` for the primary action and add `.pos-button-secondary` for a secondary action. Keep control positions and action labels stable while saving.
- Use `.pos-feedback` with `.pos-error`, `.pos-loading`, or `.pos-success`. Announce asynchronous progress and success with `role="status"` and request failures with `role="alert"`. Place request feedback after the action so it does not move the controls.
- The shared header uses an opaque porcelain fallback and a tinted blur where supported. Glass is reserved for navigation and is not used for print. The header and print controls remain hidden in print, and the existing thermal stylesheet still owns receipt sizing.

## Sale checkout

- **Draft → confirmed.** Create Order holds the cart and selected customer in memory. The preview uses integer centavos, uses the total units handed over (paid and free), and shows promo and member savings separately. It applies the member discount only to the paid subtotal and rounds each line as defined by the backend. Confirm paid cash sale means the cashier collected the displayed amount. A selling cashier can choose credit for a member instead; confirmation records the starting balance without collecting cash. Checkout recovery freezes the payment method with the rest of the original request.
- **Confirmed → submitting.** An explicit confirmation creates a UUID and saves the exact expected staff ID (from `/me`), customer ID, product IDs, quantities, and decimal total with that key in tab-scoped session storage, under the signed-in staff ID. The UI locks the draft and blocks duplicate submission. Each request uses a fresh CSRF token. If the browser cannot store the retry record, it does not submit.
- **Unknown outcome → retry same sale.** A lost response is not proof the sale failed. Keep the saved request and key, including across refresh or reauthentication in the same tab. The expected staff ID is never rewritten. The backend matches it to the session on the sale POST; a mismatch (`STAFF_SESSION_CHANGED`) blocks that checkout and leaves the attempt for the original cashier. Do not start a replacement sale for the same payment. The backend returns the original receipt if the write already committed. Recovery is not shared across devices or tabs, and closing the tab or clearing browser data can discard the retry record. If the record is gone, use View Orders or ask an admin to check before taking payment again. No credentials or customer phone are stored.
- **Definitive response.** A created or replayed receipt clears the retry record. A changed total ends the previous attempt and refreshes catalog and customer inputs and presents the server amount for explicit confirmation with a new key. Reconfirmation is blocked if the refreshed breakdown does not match that amount; the cashier can refresh the breakdown or return to the cart. Documented stock or availability rejections return control to the cashier to correct the draft. Unrecognized errors (including bare 400, 404, or 422), key reuse, and expired sessions do not discard an unresolved request. If a legacy retry record lacks the expected staff ID, the UI cannot safely replay it; ask an admin to check View Orders.

## Staff session changes

Sign-in and sign-out notify other tabs through BroadcastChannel. Notifications carry no staff details; each tab checks `/me` and blocks checkout while checking. A signed-out tab returns to sign-in. If the cookie now belongs to another staff account, the tab asks staff to continue as that account or explicitly sign out to switch back. It never signs out the new account automatically. Each staff account has its own retry record in the tab; continuing as someone else does not expose or clear the original attempt. The server-side staff check still protects checkout if a tab misses the notification.

## Admin setup for the pilot

Products and Customers link to their admin-only create forms. Product prices and optional discounts go to the backend as decimal strings, and opening stock is sent as a whole number. Blank discounts use the backend's zero default. Customer phone numbers are sent as text; checkout can distinguish repeated names by customer ID. Promo configuration stays on the Products list.

After a confirmed create, the form returns to the list, reloads it, and shows the saved ID. Every submission fetches a fresh CSRF token. The create endpoints do not deduplicate writes: if the result is uncertain, the form blocks immediate resubmission and asks the admin to check the refreshed list first.

## Product offers

Admins set both quantities together when saving and enabling an offer. A toggle sends only the enabled flag, so the backend retains the saved quantities. A product is priced independently; quantities are never pooled across products. Cashiers do not see offer controls. A failed update with an uncertain outcome should be checked by reloading Products.

## Receipts

**Sale receipt — what was sold and for how much.** After checkout, or from **View sale receipt** in View Orders, load the saved sale by ID. A Pay now sale records that payment was received and displays the actual method (currently Cash). A Buy on credit sale preserves the original starting balance and due date even after later payments. The item table shows total units handed over, with a paid/free note only when there are free units. Nonzero promo and member savings appear separately. No receipt includes the customer phone.

**Credit balance and payments — what is owed now.** Only credit orders offer **View balance and payments**. This staff view shows the backend's current outstanding amount and the payment history. It is not the source for historical receipt balances.

**Payment receipt — what was collected on a specific visit.** Approved entries offer **View payment receipt**. The document shows this payment, the approved total paid through it, and the balance immediately after it. **View current balance** opens the live credit balance separately. Reopening either receipt loads its saved data; printing never writes anything.

## Credit and payment review

- Credit sale receipts display the snapshotted due date and rate. The admin's daily rate setting distinguishes zero from an unset rate; updates apply to future sales only. View Orders sends the Paid/Unpaid filter to the server.
- The payment view shows the server's principal, late interest, outstanding total and as-of date. Pending submissions do not reduce the balance. The cashier can refresh the balance after review without re-entering any amount. The UI never accrues interest or applies a payment locally.
- Collection recovery stores the original order, amount, expected staff ID and UUID per staff and order in the tab. A pending submission hides the new-payment form. A retained attempt can still be retried with the same body and key to resolve an uncertain response. A new payment requires a new explicit submission.
- The admin queue sends an explicit approve or reject decision with the expected staff ID. A retained decision can be replayed after refresh even if the item has left the pending queue; the UI does not send the opposite decision to recover. Refresh the queue and use the order balance link after review.
- Only an approved payment offers a link to its saved receipt. Receipt output uses the saved amount, allocation and balance after that payment. Total paid is the exact sum of approved collections up through that receipt; later, pending and rejected payments are excluded. Printing is unavailable until the payment history can be loaded and the total verified. Reprinting never changes payment state.

## Thermal receipt printing

Cash, credit, and approved payment receipts share a print-only layout for 80 mm roll stock, centered in a conservative 72 mm content area. The driver selects paper size and roll length; the app does not fix page height. Printing hides navigation and controls, keeps label/amount pairs together, and uses the same saved data as the screen. Select 80 mm paper and disable browser headers and footers when printing.

On the store printer, verify the actual printable width, alignment at 100% scale, text weight, and final feed/cut. Test a longer multi-item receipt to check pagination and make sure no amounts or product names clip.
