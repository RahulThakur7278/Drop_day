"use client";

import React, { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { RootState, AppDispatch } from "@/store";
import { fetchProducts, updateProductsSilent } from "@/store/productsSlice";
import {
  fetchCart,
  addHold,
  tickTimers,
  clearCartError,
  syncHoldsSilent,
  initializeSession,
} from "@/store/cartSlice";
import ProductCard from "./ProductCard";
import CartDrawer from "./CartDrawer";
import CheckoutModal from "./CheckoutModal";
import { apiService } from "@/lib/apiService";
import {
  ShoppingBag,
  Flame,
  Search,
  AlertCircle,
  RefreshCw,
  SlidersHorizontal,
  Loader2,
} from "lucide-react";

export default function DropDayApp() {
  const dispatch = useDispatch<AppDispatch>();

  // Selectors
  const { items: products, loading: productsLoading, error: productsError } = useSelector(
    (state: RootState) => state.products
  );
  const { holds, loading: cartLoading, error: cartError, sessionId } = useSelector(
    (state: RootState) => state.cart
  );

  // Local UI States
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | "live" | "upcoming" | "sold_out">("all");
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isCheckoutOpen, setIsCheckoutOpen] = useState(false);
  const [activeShoppers, setActiveShoppers] = useState(1482);

  // Initialize session ID on mount
  useEffect(() => {
    dispatch(initializeSession());
  }, [dispatch]);

  // Once session is initialized, trigger initial data load
  useEffect(() => {
    if (!sessionId) return;
    dispatch(fetchProducts());
    dispatch(fetchCart(sessionId));
  }, [dispatch, sessionId]);

  // 1. Timer Ticker: ticks every second to count down user holds locally
  useEffect(() => {
    const timer = setInterval(() => {
      dispatch(tickTimers());
    }, 1000);
    return () => clearInterval(timer);
  }, [dispatch]);

  // 2. Real-time Synchronization Loop (Poller)
  // Polls products and cart state every 3 seconds from the server in-memory database.
  // This updates stock numbers (competitor simulation) and syncs holds across multiple open tabs!
  useEffect(() => {
    if (!sessionId) return;

    const syncInterval = setInterval(async () => {
      try {
        // Silently fetch products and update Redux store
        const productsData = await apiService.fetchProducts();
        dispatch(updateProductsSilent(productsData));

        // Silently fetch cart and update Redux store
        const cartData = await apiService.fetchCart(sessionId);
        dispatch(syncHoldsSilent(cartData));
      } catch (err) {
        console.error("Silent background sync failed:", err);
      }
    }, 3000);

    return () => clearInterval(syncInterval);
  }, [dispatch, sessionId]);

  // Simulate active shoppers count fluctuates slightly to enhance visual hype
  useEffect(() => {
    const shopperInterval = setInterval(() => {
      const fluctuation = Math.floor(Math.random() * 15) - 7;
      setActiveShoppers((prev) => Math.max(500, prev + fluctuation));
    }, 4000);
    return () => clearInterval(shopperInterval);
  }, []);

  const handleReserve = (productId: string) => {
    if (!sessionId) return;
    dispatch(addHold({ productId, quantity: 1, sessionId }));
  };

  const handleOpenCheckout = () => {
    setIsCartOpen(false);
    setIsCheckoutOpen(true);
  };

  // Filtered Products
  const filteredProducts = products.filter((product) => {
    const matchesSearch =
      product.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      product.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
      product.category.toLowerCase().includes(searchQuery.toLowerCase());

    const matchesStatus =
      statusFilter === "all" || product.status === statusFilter;

    return matchesSearch && matchesStatus;
  });

  const activeHolds = holds.filter((h) => !h.isExpired);

  return (
    <div className="min-h-screen bg-zinc-950 text-white font-sans selection:bg-pink-500 selection:text-white">
      {/* Top Urgent Ticker Bar */}
      <div className="bg-gradient-to-r from-pink-600 to-purple-700 py-1.5 px-4 text-center text-xs font-bold font-mono tracking-widest uppercase flex items-center justify-center gap-2">
        <Flame className="h-4 w-4 animate-bounce" />
        <span>FLASH SALE ONLINE — Stock holds last exactly 60 seconds!</span>
        <Flame className="h-4 w-4 animate-bounce" />
      </div>

      {/* Header Navigation */}
      <header className="sticky top-0 z-40 bg-zinc-950/80 backdrop-blur-md border-b border-zinc-900 px-6 py-4">
        <div className="mx-auto max-w-7xl flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="rounded-lg bg-pink-600 p-2 shadow-md shadow-pink-500/20">
              <Flame className="h-6 w-6 text-white" />
            </div>
            <div>
              <h1 className="text-xl font-black tracking-tighter uppercase bg-gradient-to-r from-white via-zinc-200 to-pink-500 bg-clip-text text-transparent">
                DROP DAY
              </h1>
              <p className="text-[10px] text-zinc-500 tracking-wider font-mono uppercase">
                High-Concurrency Commerce Labs
              </p>
            </div>
          </div>

          {/* Real-time stats indicators */}
          <div className="hidden md:flex items-center gap-6 text-xs font-mono">
            <div className="flex items-center gap-2 rounded-full bg-zinc-900 px-3 py-1 border border-zinc-800">
              <span className="h-2 w-2 rounded-full bg-green-500 animate-ping" />
              <span className="text-zinc-400">
                Shoppers Online: <strong className="text-white">{activeShoppers}</strong>
              </span>
            </div>
            <div className="flex items-center gap-2 rounded-full bg-zinc-900 px-3 py-1 border border-zinc-800">
              <span className="text-zinc-400">
                Session: <strong className="text-pink-500 uppercase">{sessionId ? sessionId.substring(5, 11) : "..."}</strong>
              </span>
            </div>
          </div>

          {/* Reserved Holds Button */}
          <button
            onClick={() => setIsCartOpen(true)}
            className="relative flex items-center gap-2.5 bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 hover:border-zinc-700 px-4 py-2.5 rounded-lg text-sm font-bold uppercase tracking-wider transition-all duration-200 cursor-pointer group"
          >
            <ShoppingBag className="h-4 w-4 text-pink-500 group-hover:scale-110 transition-transform" />
            <span>Holds Cart</span>
            {activeHolds.length > 0 && (
              <span className="rounded bg-pink-600 px-2 py-0.5 text-xs font-black font-mono animate-pulse">
                {activeHolds.length}
              </span>
            )}
          </button>
        </div>
      </header>

      {/* Main Container */}
      <main className="mx-auto max-w-7xl px-6 py-8 space-y-8">
        
        {/* Error Alert Display */}
        {cartError && (
          <div className="rounded-xl bg-red-950/20 border border-red-900/40 p-4 text-sm flex items-start gap-3 text-red-400 font-medium">
            <AlertCircle className="h-5 w-5 shrink-0 animate-bounce" />
            <div className="flex-1">
              <strong className="font-bold">Reservation Failure:</strong> {cartError}
            </div>
            <button
              onClick={() => dispatch(clearCartError())}
              className="text-xs underline hover:text-white cursor-pointer font-mono"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* Filter and Search Bar */}
        <section className="flex flex-col md:flex-row gap-4 justify-between items-center bg-zinc-900/30 border border-zinc-900 rounded-xl p-4 backdrop-blur-md">
          {/* Search Box */}
          <div className="relative w-full md:w-96">
            <Search className="absolute left-3.5 top-3 h-4.5 w-4.5 text-zinc-500" />
            <input
              type="text"
              placeholder="Search limited edition items..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-zinc-950 border border-zinc-800 focus:border-pink-500 rounded-lg pl-10 pr-4 py-2.5 text-sm text-zinc-300 placeholder-zinc-600 outline-none transition-colors"
            />
          </div>

          {/* Filters */}
          <div className="w-full md:w-auto flex flex-wrap gap-2 items-center">
            <SlidersHorizontal className="h-4 w-4 text-zinc-500 mr-2 hidden sm:block" />
            
            <button
              onClick={() => setStatusFilter("all")}
              className={`px-4 py-2 text-xs font-bold uppercase tracking-wider rounded-lg border transition-all cursor-pointer ${
                statusFilter === "all"
                  ? "bg-white text-zinc-950 border-white"
                  : "bg-zinc-950 text-zinc-400 border-zinc-900 hover:border-zinc-800"
              }`}
            >
              All Drops
            </button>
            <button
              onClick={() => setStatusFilter("live")}
              className={`px-4 py-2 text-xs font-bold uppercase tracking-wider rounded-lg border transition-all cursor-pointer ${
                statusFilter === "live"
                  ? "bg-green-600 text-white border-green-600"
                  : "bg-zinc-950 text-zinc-400 border-zinc-900 hover:border-zinc-800"
              }`}
            >
              Live
            </button>
            <button
              onClick={() => setStatusFilter("upcoming")}
              className={`px-4 py-2 text-xs font-bold uppercase tracking-wider rounded-lg border transition-all cursor-pointer ${
                statusFilter === "upcoming"
                  ? "bg-amber-500 text-black border-amber-500"
                  : "bg-zinc-950 text-zinc-400 border-zinc-900 hover:border-zinc-800"
              }`}
            >
              Dropping Soon
            </button>
            <button
              onClick={() => setStatusFilter("sold_out")}
              className={`px-4 py-2 text-xs font-bold uppercase tracking-wider rounded-lg border transition-all cursor-pointer ${
                statusFilter === "sold_out"
                  ? "bg-zinc-800 text-zinc-500 border-zinc-800"
                  : "bg-zinc-950 text-zinc-400 border-zinc-900 hover:border-zinc-800"
              }`}
            >
              Sold Out
            </button>
          </div>
        </section>

        {/* Products Loading State */}
        {productsLoading && (
          <div className="flex flex-col items-center justify-center py-32 space-y-4">
            <Loader2 className="h-10 w-10 text-pink-500 animate-spin" />
            <p className="text-sm font-semibold font-mono text-zinc-500">
              Synchronizing Storefront Ledger...
            </p>
          </div>
        )}

        {/* Products Error State */}
        {productsError && !productsLoading && (
          <div className="rounded-xl border border-red-900/30 bg-red-950/10 p-8 text-center max-w-xl mx-auto space-y-4">
            <AlertCircle className="h-12 w-12 text-red-500 mx-auto animate-bounce" />
            <div>
              <h3 className="text-base font-bold text-white">Connection Error</h3>
              <p className="text-xs text-zinc-400 mt-1">
                {productsError || "Could not retrieve current product drop details."}
              </p>
            </div>
            <button
              onClick={() => dispatch(fetchProducts())}
              className="bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-xs font-bold uppercase tracking-wider py-2 px-6 rounded-lg flex items-center gap-2 mx-auto cursor-pointer"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Reconnect
            </button>
          </div>
        )}

        {/* Empty Products List State */}
        {!productsLoading && !productsError && filteredProducts.length === 0 && (
          <div className="rounded-xl border border-zinc-900 p-20 text-center space-y-3">
            <SlidersHorizontal className="h-10 w-10 text-zinc-700 mx-auto" />
            <h4 className="text-base font-bold text-zinc-400">No Drops Found</h4>
            <p className="text-xs text-zinc-600 max-w-[285px] mx-auto">
              We couldn&apos;t find any items matching your selected criteria. Try resetting search parameters or checking other filters.
            </p>
          </div>
        )}

        {/* Grid Storefront (Drop Grid) */}
        {!productsLoading && !productsError && filteredProducts.length > 0 && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {filteredProducts.map((product) => {
              const userHold = holds.find(
                (h) => h.productId === product.id && !h.isExpired
              );
              return (
                <ProductCard
                  key={product.id}
                  product={product}
                  onHold={handleReserve}
                  isHolding={!!userHold}
                  holdDisabled={cartLoading}
                />
              );
            })}
          </div>
        )}
      </main>

      {/* Slides & Modals */}
      <CartDrawer
        isOpen={isCartOpen}
        onClose={() => setIsCartOpen(false)}
        onCheckout={handleOpenCheckout}
        products={products}
      />

      <CheckoutModal
        isOpen={isCheckoutOpen}
        onClose={() => setIsCheckoutOpen(false)}
        products={products}
      />

      {/* Cyberpunk Neon Glow Footer details */}
      <footer className="border-t border-zinc-900 bg-zinc-950 py-12 px-6 text-center text-xs text-zinc-600 font-mono">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row justify-between items-center gap-4">
          <div>
            &copy; 2026 Drop Day storefront labs.
          </div>
          <div className="flex gap-4">
            <span className="text-[10px] text-green-500 flex items-center gap-1.5 uppercase font-bold">
              <span className="h-1.5 w-1.5 rounded-full bg-green-500 animate-ping" />
              API Server Online
            </span>
          </div>
        </div>
      </footer>
    </div>
  );
}
