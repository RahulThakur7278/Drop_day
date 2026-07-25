"use client";

import React from "react";
import { useSelector, useDispatch } from "react-redux";
import { RootState, AppDispatch } from "@/store";
import { releaseHold, dismissExpiredHold } from "@/store/cartSlice";
import { X, Trash2, ShieldAlert, ShoppingBag } from "lucide-react";
import { Product } from "@/lib/db";

interface CartDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  onCheckout: () => void;
  products: Product[];
}

export default function CartDrawer({
  isOpen,
  onClose,
  onCheckout,
  products,
}: CartDrawerProps) {
  const dispatch = useDispatch<AppDispatch>();
  const { holds, sessionId } = useSelector((state: RootState) => state.cart);

  if (!isOpen) return null;

  const handleRelease = (holdId: string) => {
    dispatch(releaseHold({ holdId, sessionId }));
  };

  const handleDismiss = (holdId: string) => {
    dispatch(dismissExpiredHold(holdId));
  };

  const activeHolds = holds.filter((h) => !h.isExpired);
  const expiredHolds = holds.filter((h) => h.isExpired);

  const getProductDetails = (productId: string) => {
    return products.find((p) => p.id === productId);
  };

  // Calculate order subtotal
  const subtotal = activeHolds.reduce((sum, hold) => {
    const prod = getProductDetails(hold.productId);
    return sum + (prod ? prod.price * hold.quantity : 0);
  }, 0);

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/70 backdrop-blur-sm transition-opacity"
        onClick={onClose}
      />

      {/* Drawer Body */}
      <div className="relative z-10 flex h-full w-full max-w-md flex-col bg-zinc-950 border-l border-zinc-800 text-white shadow-2xl p-6">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-zinc-900 pb-4">
          <div className="flex items-center gap-2">
            <ShoppingBag className="h-5 w-5 text-pink-500" />
            <h2 className="text-lg font-black uppercase tracking-wider">Reserved Holds</h2>
            {activeHolds.length > 0 && (
              <span className="rounded-full bg-pink-600 px-2 py-0.5 text-xs font-bold font-mono">
                {activeHolds.length}
              </span>
            )}
          </div>
          <button
            onClick={onClose}
            className="rounded p-1 text-zinc-400 hover:bg-zinc-900 hover:text-white cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Content Area */}
        <div className="flex-1 overflow-y-auto py-4 space-y-4 pr-1">
          {/* Active Holds */}
          {activeHolds.length > 0 && (
            <div className="space-y-3">
              <h3 className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest font-mono">
                Active Reservations
              </h3>
              {activeHolds.map((hold) => {
                const product = getProductDetails(hold.productId);
                if (!product) return null;

                const isPanicMode = hold.timeLeft <= 10;
                const percentLeft = (hold.timeLeft / 60) * 100;

                return (
                  <div
                    key={hold.id}
                    className={`relative overflow-hidden rounded-lg border p-4 transition-all duration-300 ${
                      isPanicMode
                        ? "border-red-500 bg-red-950/10 shadow-[0_0_15px_rgba(239,68,68,0.15)] animate-[pulse_1.5s_infinite]"
                        : "border-zinc-800 bg-zinc-900/30"
                    }`}
                  >
                    {/* Urgency flash bar */}
                    <div className="absolute top-0 left-0 w-full h-1 bg-zinc-950">
                      <div
                        className={`h-full transition-all duration-1000 ${
                          isPanicMode ? "bg-red-500" : "bg-gradient-to-r from-pink-500 to-indigo-500"
                        }`}
                        style={{ width: `${percentLeft}%` }}
                      />
                    </div>

                    <div className="flex justify-between items-start gap-4">
                      <div>
                        <h4 className="text-sm font-bold text-white leading-tight">{product.name}</h4>
                        <span className="text-xs text-zinc-500 font-mono mt-1 block">
                          Price: ${product.price} | Qty: {hold.quantity}
                        </span>
                      </div>
                      
                      {/* Ticking countdown */}
                      <div className="text-right">
                        <span
                          className={`text-sm font-black font-mono tracking-wider ${
                            isPanicMode ? "text-red-500 animate-pulse font-extrabold" : "text-pink-400"
                          }`}
                        >
                          {hold.timeLeft}s
                        </span>
                        <span className="text-[9px] text-zinc-500 block uppercase font-mono tracking-widest mt-0.5">
                          Hold Time
                        </span>
                      </div>
                    </div>

                    {/* Panic Mode Warning */}
                    {isPanicMode && (
                      <div className="mt-3 flex items-center gap-1.5 rounded bg-red-950/40 p-2 border border-red-900/30 text-[10px] text-red-400 font-semibold font-mono uppercase tracking-wide">
                        <ShieldAlert className="h-3.5 w-3.5 animate-bounce" />
                        <span>Panic Mode: Confirm checkout before release!</span>
                      </div>
                    )}

                    {/* Actions */}
                    <div className="mt-3 flex justify-between items-center pt-2 border-t border-zinc-900">
                      <span className="text-xs font-semibold font-mono text-zinc-400">
                        Total: ${product.price * hold.quantity}
                      </span>
                      <button
                        onClick={() => handleRelease(hold.id)}
                        className="text-xs text-zinc-500 hover:text-red-400 flex items-center gap-1 hover:underline font-mono cursor-pointer"
                      >
                        <Trash2 className="h-3 w-3" />
                        Release Stock
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Expired holds - Graceful non-silent expiry announcement */}
          {expiredHolds.length > 0 && (
            <div className="space-y-3 pt-2">
              <h3 className="text-[10px] font-bold text-red-500 uppercase tracking-widest font-mono">
                Expired (Returned to pool)
              </h3>
              {expiredHolds.map((hold) => {
                const product = getProductDetails(hold.productId);
                return (
                  <div
                    key={hold.id}
                    className="rounded-lg border border-red-900/30 bg-red-950/20 p-4 relative"
                  >
                    <div className="flex justify-between items-start gap-4 opacity-75">
                      <div>
                        <h4 className="text-sm font-bold text-zinc-400 line-through leading-tight">
                          {product?.name || "Unknown Product"}
                        </h4>
                        <span className="text-[10px] text-red-400 font-bold font-mono mt-1 block uppercase">
                          Stock hold reservation expired
                        </span>
                      </div>
                      <span className="text-xs font-black font-mono text-red-500 uppercase px-1.5 py-0.5 rounded border border-red-500/20 bg-red-500/10">
                        EXPIRED
                      </span>
                    </div>

                    <p className="text-[10px] text-zinc-500 mt-2 font-mono leading-tight">
                      We held this item for 60 seconds. Since checkout wasn&apos;t completed, it was returned to the inventory pool for other shoppers.
                    </p>

                    <div className="mt-3 flex justify-end">
                      <button
                        onClick={() => handleDismiss(hold.id)}
                        className="text-xs font-bold text-white hover:underline font-mono cursor-pointer bg-zinc-900 px-3 py-1 rounded"
                      >
                        Dismiss Alert
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Empty State */}
          {activeHolds.length === 0 && expiredHolds.length === 0 && (
            <div className="flex flex-col items-center justify-center text-center py-20 px-4 space-y-4">
              <div className="rounded-full bg-zinc-900 p-4 ring-1 ring-zinc-800 text-zinc-600">
                <ShoppingBag className="h-10 w-10" />
              </div>
              <div>
                <h4 className="text-sm font-bold text-zinc-400">Cart is Empty</h4>
                <p className="text-xs text-zinc-600 mt-1 max-w-[240px]">
                  Reserve items from the drop storefront to put them on a 60-second checkout hold.
                </p>
              </div>
            </div>
          )}
        </div>

        {/* Footer with checkout summary */}
        {activeHolds.length > 0 && (
          <div className="border-t border-zinc-900 pt-4 space-y-4">
            <div className="flex justify-between text-sm font-mono">
              <span className="text-zinc-500">Subtotal:</span>
              <span className="text-white font-bold">${subtotal}</span>
            </div>
            <div className="flex justify-between text-sm font-mono">
              <span className="text-zinc-500">Reservation Fees:</span>
              <span className="text-green-400 font-bold">$0.00 (FREE)</span>
            </div>
            <div className="flex justify-between text-base font-black border-t border-zinc-900 pt-3">
              <span>ESTIMATED TOTAL:</span>
              <span className="text-pink-400 font-mono">${subtotal}</span>
            </div>

            <button
              onClick={onCheckout}
              className="w-full bg-gradient-to-r from-pink-600 to-purple-600 hover:from-pink-500 hover:to-purple-500 py-3 rounded-lg text-sm font-black uppercase tracking-widest text-white active:scale-[0.98] shadow-lg shadow-pink-500/10 cursor-pointer"
            >
              Checkout Now
            </button>
            <p className="text-[10px] text-center text-zinc-600 font-mono">
              Note: Entering checkout does NOT freeze the hold expiry. Checkout quickly!
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
