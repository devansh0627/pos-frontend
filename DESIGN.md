# POS frontend design

The backend’s [DESIGN.md](https://github.com/devansh0627/pos/blob/HEAD/DESIGN.md) is the source of truth for business rules and API contracts. Use the copy from the matching backend branch when testing unmerged changes. This note covers the checkout UI and its recovery behavior.

## Cash checkout

- **Draft → confirmed.** Create Order holds the cart and selected customer in memory. The preview uses integer centavos, uses the total units handed over (paid and free), and shows promo and member savings separately. It applies the member discount only to the paid subtotal and rounds each line as defined by the backend. Confirm paid cash sale means the cashier has collected the displayed amount; the browser does not process payments.
- **Confirmed → submitting.** An explicit confirmation creates a UUID and saves the exact expected staff ID (from `/me`), customer ID, product IDs, quantities, and decimal total with that key in tab-scoped session storage, under the signed-in staff ID. The UI locks the draft and blocks duplicate submission. Each request uses a fresh CSRF token. If the browser cannot store the retry record, it does not submit.
- **Unknown outcome → retry same sale.** A lost response is not proof the sale failed. Keep the saved request and key, including across refresh or reauthentication in the same tab. The expected staff ID is never rewritten. The backend matches it to the session on the sale POST; a mismatch (`STAFF_SESSION_CHANGED`) blocks that checkout and leaves the attempt for the original cashier. Do not start a replacement sale for the same payment. The backend returns the original receipt if the write already committed. Recovery is not shared across devices or tabs, and closing the tab or clearing browser data can discard the retry record. If the record is gone, use View Orders or ask an admin to check before taking payment again. No credentials or customer phone are stored.
- **Definitive response.** A created or replayed receipt clears the retry record. A changed total ends the previous attempt and refreshes catalog and customer inputs and presents the server amount for explicit confirmation with a new key. Reconfirmation is blocked if the refreshed breakdown does not match that amount; the cashier can refresh the breakdown or return to the cart. Documented stock or availability rejections return control to the cashier to correct the draft. Unrecognized errors (including bare 400, 404, or 422), key reuse, and expired sessions do not discard an unresolved request. If a legacy retry record lacks the expected staff ID, the UI cannot safely replay it; ask an admin to check View Orders.

## Staff session changes

Sign-in and sign-out notify other tabs through BroadcastChannel. Notifications carry no staff details; each tab checks `/me` and blocks checkout while checking. A signed-out tab returns to sign-in. If the cookie now belongs to another staff account, the tab asks staff to continue as that account or explicitly sign out to switch back. It never signs out the new account automatically. Each staff account has its own retry record in the tab; continuing as someone else does not expose or clear the original attempt. The server-side staff check still protects checkout if a tab misses the notification.

## Product offers

Admins set both quantities together when saving and enabling an offer. A toggle sends only the enabled flag, so the backend retains the saved quantities. A product is priced independently; quantities are never pooled across products. Cashiers do not see offer controls. A failed update with an uncertain outcome should be checked by reloading Products.

## Receipts

After save, navigate to the receipt URL by sale ID. The page loads the saved snapshot through the backend on navigation, refresh, and when opened from **Reprint** in View Orders. The list only offers Reprint when the backend reports a snapshot. The receipt displays the saved paid/free quantities, promo/member savings, totals, names, address, and purchase time (shown in Philippine time), without the customer phone. Printing uses the browser print dialog and does not write anything. The backend decides which staff can read a receipt, including direct links.

Credit and later payments are outside this workflow.
