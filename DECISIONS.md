# Decisions Document (DECISIONS.md)

This document answers the key architectural, UX, and state modeling decisions implemented in the **Drop Day** storefront application.

---

### 1. What exactly happens on screen the moment a hold expires?

Instead of a silent disappearance (which frustrates users and makes them think the app is broken), we implement a **graceful dual-phase visual notification**:
1. **Hold Transition**: When the 60-second hold timer ticks to `0`, the item card in the holds drawer does not immediately vanish. Instead, the UI displays a striking **"EXPIRED" overlay** with a red strike-through on the item details.
2. **Explanatory Banner**: The item card details are replaced by a clear text explanation: *"Stock hold reservation expired. We held this item for 60 seconds. Since checkout wasn't completed, it was returned to the inventory pool."*
3. **Explicit Dismissal**: The expired item remains in the cart in this deactivated state until the user explicitly clicks **"Dismiss Alert"**. This gives the user complete visibility into why their reservation was lost. If they are in the checkout modal and a hold expires, they are immediately presented with a detailed "Transaction Aborted" dialog explaining the high-demand nature of flash sales.

---

### 2. Whose clock is the truth — client or the API layer? How do you handle drift?

The **API layer (Server Clock) is the absolute source of truth**.
- **Server Enforcement**: All expiration validations, hold allocations, and final checkouts are strictly verified on the backend (enforced inside `src/lib/db.ts` and API routes). The client clock is purely a visual approximation for the user interface.
- **Handling Clock Drift**: 
  - To prevent drift between the client's clock and the server's time, the API returns a precise UTC timestamp `expiresAt` when a hold is successfully created.
  - The client calculates the remaining duration by comparing the current local system time to `expiresAt`: `Math.ceil((hold.expiresAt - Date.now()) / 1000)`.
  - Every 3 seconds, a background poller queries the server `/api/cart` endpoint to fetch the exact, server-validated holds list. This forces the client timers to periodically resynchronize with the server's state, absorbing any minor drift or pauses in the browser's thread execution.

---

### 3. Optimistic UI or wait-for-server when placing a hold? Why?

For reserving flash-sale holds, we chose a **Wait-for-Server** model with an interactive loading spinner, rather than an Optimistic UI.
- **Why?**: In high-demand drops with low inventory, stock contention between shoppers is extremely high. Multiple shoppers are trying to reserve the exact same items.
- **UX Risk of Optimistic UI**: If we used Optimistic UI, we would immediately show the item as reserved in the cart. If the server request then failed (due to stock running out or database locks), the UI would have to abruptly snatch the item out of the user's cart. This creates a terrible user experience (false hope followed by disappointment).
- **Wait-for-Server UX**: By using a brief, server-validated loading state, we set the correct expectation. When the user clicks "Reserve", we display a spinner and only add it to the cart once the backend confirms the hold is secured. This guarantees that if it is in the cart, it is truly reserved.

---

### 4. Redux Toolkit (RTK) vs. Zustand vs. Context API — why your pick, for this app specifically?

We used **Redux Toolkit (RTK)** as requested by the user. RTK is exceptionally well-suited for this application for several reasons:
- **Centralized Action Dispatching**: Events like ticking timers (`tickTimers`), adding holds (`addHold`), checking out (`performCheckout`), and synchronizing from background polling (`syncHoldsSilent`) are modeled as clean actions that transition a global state tree.
- **Handling Side Effects (Thunks)**: RTK's `createAsyncThunk` provides standard, built-in lifecycles (`pending`, `fulfilled`, `rejected`) which make it trivial to handle server loading, occasional network failures, and checkout failure dialogs.
- **Structured Slices**: Separating products (`productsSlice`) and cart holds (`cartSlice`) allows clean separation of concerns while enabling cross-slice interactions (e.g. refreshing product listings immediately after a hold or release is confirmed).
- **Compared to Context API**: Context API triggers re-renders on all consumers whenever the value changes. Since our clock ticks every single second, using Context would cause the entire tree to re-evaluate frequently. RTK, combined with `useSelector`'s shallow equality checks, ensures only the specific countdown views re-render, optimizing performance.

---

### 5. What does a user with two open tabs experience?

Because the mock database state is managed in a **server-side in-memory singleton** rather than purely on the client's local page memory:
1. **Shared Session ID**: Both tabs load the same `drop_day_session_id` from `localStorage`.
2. **Synchronized State**: 
   - A background poller on the client queries `/api/cart` and `/api/products` every 3 seconds.
   - If the user reserves an item in Tab 1, it is immediately updated on the server database.
   - Within 3 seconds, Tab 2 polls the server, receives the updated holds list, and automatically dispatches `syncHoldsSilent`, displaying the reserved item and its ticking countdown in Tab 2.
3. **Consistent Expiry**: If a hold expires, it is marked expired on the server. The next poll in both tabs will receive the updated state and trigger the graceful "EXPIRED" screen transition simultaneously in both tabs.
