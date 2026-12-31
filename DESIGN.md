# POS frontend design

The backend’s [DESIGN.md](https://github.com/devansh0627/pos/blob/HEAD/DESIGN.md) is the source of truth for business rules and API contracts. Use the copy from the matching backend branch when testing unmerged changes. This note covers the checkout UI and its recovery behavior.

## Sale checkout

- **Draft → confirmed.** Create Order holds the cart and selected customer in memory. The preview uses integer centavos, uses the total units handed over (paid and free), and shows promo and member savings separately. It applies the member discount only to the paid subtotal and rounds each line as defined by the backend. Confirm paid cash sale means the cashier collected the displayed amount. A selling cashier can choose credit for a member instead; confirmation records the starting balance without collecting cash. Checkout recovery freezes the payment method with the rest of the original request.
- **Confirmed → submitting.** An explicit confirmation creates a UUID and saves the exact expected staff ID (from `/me`), customer ID, product IDs, quantities, and decimal total with that key in tab-scoped session storage, under the signed-in staff ID. The UI locks the draft and blocks duplicate submission. Each request uses a fresh CSRF token. If the browser cannot store the retry record, it does not submit.
- **Unknown outcome → retry same sale.** A lost response is not proof the sale failed. Keep the saved request and key, including across refresh or reauthentication in the same tab. The expected staff ID is never rewritten. The backend matches it to the session on the sale POST; a mismatch (`STAFF_SESSION_CHANGED`) blocks that checkout and leaves the attempt for the original cashier. Do not start a replacement sale for the same payment. The backend returns the original receipt if the write already committed. Recovery is not shared across devices or tabs, and closing the tab or clearing browser data can discard the retry record. If the record is gone, use View Orders or ask an admin to check before taking payment again. No credentials or customer phone are stored.
- **Definitive response.** A created or replayed receipt clears the retry record. A changed total ends the previous attempt and refreshes catalog and customer inputs and presents the server amount for explicit confirmation with a new key. Reconfirmation is blocked if the refreshed breakdown does not match that amount; the cashier can refresh the breakdown or return to the cart. Documented stock or availability rejections return control to the cashier to correct the draft. Unrecognized errors (including bare 400, 404, or 422), key reuse, and expired sessions do not discard an unresolved request. If a legacy retry record lacks the expected staff ID, the UI cannot safely replay it; ask an admin to check View Orders.

## Staff session changes

Sign-in and sign-out notify other tabs through BroadcastChannel. Notifications carry no staff details; each tab checks `/me` and blocks checkout while checking. A signed-out tab returns to sign-in. If the cookie now belongs to another staff account, the tab asks staff to continue as that account or explicitly sign out to switch back. It never signs out the new account automatically. Each staff account has its own retry record in the tab; continuing as someone else does not expose or clear the original attempt. The server-side staff check still protects checkout if a tab misses the notification.

## Product offers

Admins set both quantities together when saving and enabling an offer. A toggle sends only the enabled flag, so the backend retains the saved quantities. A product is priced independently; quantities are never pooled across products. Cashiers do not see offer controls. A failed update with an uncertain outcome should be checked by reloading Products.

## Receipts

After save, navigate to the receipt URL by sale ID. The page loads the saved snapshot through the backend on navigation, refresh, and when opened from **Reprint** in View Orders. The list only offers Reprint when the backend reports a snapshot. The receipt displays the saved paid/free quantities, promo/member savings, totals, names, address, and purchase time (shown in Philippine time), without the customer phone. Printing uses the browser print dialog and does not write anything. The backend decides which staff can read a receipt, including direct links.

## Credit and payment review

- Credit sale receipts display the snapshotted due date and rate. The admin's daily rate setting distinguishes zero from an unset rate; updates apply to future sales only. View Orders sends the Paid/Unpaid filter to the server.
- The payment view shows the server's principal, late interest, outstanding total and as-of date. Pending submissions do not reduce the balance. The cashier can refresh the balance after review without re-entering any amount. The UI never accrues interest or applies a payment locally.
- Collection recovery stores the original order, amount, expected staff ID and UUID per staff and order in the tab. A pending submission hides the new-payment form. A retained attempt can still be retried with the same body and key to resolve an uncertain response. A new payment requires a new explicit submission.
- The admin queue sends an explicit approve or reject decision with the expected staff ID. A retained decision can be replayed after refresh even if the item has left the pending queue; the UI does not send the opposite decision to recover. Refresh the queue and use the order balance link after review.
- Only an approved payment offers a link to its saved receipt. Receipt output reads the server's saved allocation and remaining amounts, not the current balance. Reprinting never changes payment state.
