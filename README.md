# Drop Day Storefront

A high-fidelity storefront simulating real-time flash-sale product drops under high-concurrency customer demand. Built for the Frontend Developer Assignment using **Next.js (App Router)**, **TypeScript**, **Redux Toolkit**, and **Tailwind CSS**.

---

## ⚡ Quick Start (≤3 Commands)

Get the application up and running locally:

```bash
# 1. Install all dependencies
npm install --legacy-peer-deps

# 2. Start the local development server
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser. To see multi-tab synchronization in action, open two windows side-by-side!

---

## 🏗️ Architecture Tour

The project is structured with a clean separation between the user interface, state management, client service boundary, and the simulated database server.

```
c:\Users\RAHUL\Desktop\Inventory
├── src
│   ├── app
│   │   ├── api
│   │   │   ├── cart
│   │   │   │   └── route.ts       # GET, POST, DELETE user holds
│   │   │   ├── checkout
│   │   │   │   └── route.ts       # POST checkout confirmation
│   │   │   └── products
│   │   │       └── route.ts       # GET drops list with latency & mock faults
│   │   ├── globals.css            # Tailwind CSS direct configuration
│   │   ├── layout.tsx             # Root page shell
│   │   └── page.tsx               # Redux wrapper page
│   │
│   ├── components
│   │   ├── DropDayApp.tsx         # Main application controller
│   │   ├── ProductCard.tsx        # Card with live countdowns & watcher hype
│   │   ├── CartDrawer.tsx         # Holds drawer with Panic Mode (last 10s red pulse)
│   │   ├── CheckoutModal.tsx      # Handles payments & mid-checkout expiry failure
│   │   └── StoreProvider.tsx      # Redux store provider wrapper
│   │
│   ├── lib
│   │   ├── apiService.ts          # API Client Service Boundary (swappable)
│   │   └── db.ts                  # Server-side In-memory DB Singleton & Competitor Sim
│   │
│   └── store
│       ├── index.ts               # Redux Toolkit store setup
│       ├── productsSlice.ts       # Products slice
│       └── cartSlice.ts           # Cart holds & ticking timer slice
│
├── DECISIONS.md                   # Detailed design & architectural answers
└── package.json                   # Dependencies list
```

### Key Technical Systems

1. **Server-Side In-Memory DB (`src/lib/db.ts`)**
   - Stores products with dynamic drop times (live, upcoming, sold out).
   - Manages active reservations (60s holds) and checkouts.
   - Run a simulated competitor loop (`setInterval`) that randomly reserves stock, fluctuates watcher counts, and checkouts, causing product stocks to deplete live on the user's screen.

2. **State Management (`src/store/`)**
   - Configured with Redux Toolkit.
   - The user session ID is stored in `localStorage` to identify the shopper session across browser reloads and multiple open tabs.
   - The `cart` slice manages the active holds array, ticking down remaining seconds every 1000ms using a local action `tickTimers`.

3. **Multi-Tab Sync & Real-Time Polling**
   - The client application polls the server database state every 3 seconds.
   - By polling, two open tabs share the exact same `localStorage` session ID and pull identical holds list, resulting in real-time visual synchronizations of timers, additions, and deletions.

4. **Wildcards Included**
   - **Panic Mode**: Triggered automatically in the final 10 seconds of a hold. The item card pulses red, displays an alert, and flashes the countdown timer.
   - **Hype Meter (Watchers)**: Real-time viewer counts fluctuate. Products with >200 viewers display an animated glowing border and "Hyped" badge indicating competitive urgency.
