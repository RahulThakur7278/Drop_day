"use client";

import React, { useState } from "react";
import { useSelector, useDispatch } from "react-redux";
import { RootState, AppDispatch } from "@/store";
import { performCheckout, clearCheckoutState } from "@/store/cartSlice";
import { X, CheckCircle, AlertTriangle, Loader2, Sparkles, LogOut } from "lucide-react";
import { Product } from "@/lib/db";

interface CheckoutModalProps {
  isOpen: boolean;
  onClose: () => void;
  products: Product[];
}

export default function CheckoutModal({
  isOpen,
  onClose,
  products,
}: CheckoutModalProps) {
  const dispatch = useDispatch<AppDispatch>();
  const {
    holds,
    sessionId,
    checkoutLoading,
    checkoutError,
    checkoutSuccess,
    lastOrder,
  } = useSelector((state: RootState) => state.cart);

  const [paymentStep, setPaymentStep] = useState<"summary" | "processing" | "success" | "failure">("summary");

  if (!isOpen) return null;

  const activeHolds = holds.filter((h) => !h.isExpired);

  const getProductDetails = (productId: string) => {
    return products.find((p) => p.id === productId);
  };

  const subtotal = activeHolds.reduce((sum, hold) => {
    const prod = getProductDetails(hold.productId);
    return sum + (prod ? prod.price * hold.quantity : 0);
  }, 0);

  const handleConfirmCheckout = async () => {
    setPaymentStep("processing");
    const result = await dispatch(performCheckout(sessionId));
    
    if (performCheckout.fulfilled.match(result)) {
      setPaymentStep("success");
    } else {
      setPaymentStep("failure");
    }
  };

  const handleClose = () => {
    dispatch(clearCheckoutState());
    setPaymentStep("summary");
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Backdrop */}
      <div className="absolute inset-0 bg-black/85 backdrop-blur-md" onClick={paymentStep !== "processing" ? handleClose : undefined} />

      {/* Modal Card */}
      <div className="relative z-10 w-full max-w-lg overflow-hidden rounded-xl border border-zinc-800 bg-zinc-950 p-6 text-white shadow-2xl">
        {/* Header (hidden in processing) */}
        {paymentStep !== "processing" && (
          <div className="flex items-center justify-between border-b border-zinc-900 pb-3">
            <h3 className="text-base font-black uppercase tracking-wider font-mono text-pink-500">
              {paymentStep === "summary" && "Order Confirmation"}
              {paymentStep === "success" && "Drop Secured"}
              {paymentStep === "failure" && "Reservation Lost"}
            </h3>
            <button
              onClick={handleClose}
              className="rounded p-1 text-zinc-400 hover:bg-zinc-900 hover:text-white cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        )}

        {/* 1. Order Summary Step */}
        {paymentStep === "summary" && (
          <div className="mt-4 space-y-4">
            <div className="space-y-3">
              <h4 className="text-xs font-bold text-zinc-500 uppercase tracking-wider font-mono">
                Items Held in Cart
              </h4>

              {activeHolds.length === 0 ? (
                <div className="rounded-lg bg-red-950/20 border border-red-900/30 p-4 text-center">
                  <AlertTriangle className="h-8 w-8 text-red-500 mx-auto mb-2 animate-bounce" />
                  <p className="text-sm font-bold text-red-400">All Reservations Expired!</p>
                  <p className="text-xs text-zinc-500 mt-1">
                    Your stock holds expired before you could checkout. Please return to the storefront to re-reserve.
                  </p>
                </div>
              ) : (
                <div className="divide-y divide-zinc-900 max-h-[220px] overflow-y-auto pr-1">
                  {activeHolds.map((hold) => {
                    const product = getProductDetails(hold.productId);
                    if (!product) return null;

                    return (
                      <div key={hold.id} className="flex justify-between py-2.5 text-sm">
                        <div>
                          <div className="font-bold text-white leading-tight">{product.name}</div>
                          <div className="text-xs text-zinc-500 font-mono mt-0.5">
                            ${product.price} × {hold.quantity}
                          </div>
                        </div>
                        <div className="text-right">
                          <span className="font-bold text-zinc-300 font-mono">
                            ${product.price * hold.quantity}
                          </span>
                          {/* Individual ticker indicators inside checkout! */}
                          <div className={`text-[10px] font-mono font-semibold mt-0.5 ${hold.timeLeft <= 10 ? "text-red-500 animate-pulse font-black" : "text-pink-400"}`}>
                            Holds for {hold.timeLeft}s
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Total breakdown */}
            {activeHolds.length > 0 && (
              <div className="rounded-lg bg-zinc-900/40 p-4 border border-zinc-900 space-y-2">
                <div className="flex justify-between text-xs font-mono">
                  <span className="text-zinc-500">Subtotal</span>
                  <span>${subtotal}</span>
                </div>
                <div className="flex justify-between text-xs font-mono">
                  <span className="text-zinc-500">Shipping</span>
                  <span className="text-green-400 font-semibold">FREE</span>
                </div>
                <div className="flex justify-between text-sm font-black border-t border-zinc-800 pt-2 font-mono">
                  <span>ESTIMATED TOTAL</span>
                  <span className="text-pink-400 text-base">${subtotal}</span>
                </div>
              </div>
            )}

            <div className="pt-2">
              <button
                onClick={handleConfirmCheckout}
                disabled={activeHolds.length === 0}
                className="w-full bg-gradient-to-r from-pink-600 to-purple-600 hover:from-pink-500 hover:to-purple-500 disabled:from-zinc-800 disabled:to-zinc-800 py-3 rounded-lg text-sm font-black uppercase tracking-wider text-white active:scale-[0.98] shadow-lg disabled:cursor-not-allowed cursor-pointer"
              >
                Confirm Mock Order
              </button>
              <p className="text-[10px] text-zinc-500 text-center mt-2 leading-relaxed">
                *Next-gen flash-checkout: This is a mock purchase. No billing details are required.
              </p>
            </div>
          </div>
        )}

        {/* 2. Processing Step (Simulates Payment & Server verification latency) */}
        {paymentStep === "processing" && (
          <div className="flex flex-col items-center justify-center py-16 text-center space-y-4">
            <Loader2 className="h-10 w-10 text-pink-500 animate-spin" />
            <div>
              <h4 className="text-base font-bold text-white">Validating Reservations...</h4>
              <p className="text-xs text-zinc-500 mt-1 max-w-[280px]">
                Checking stock allocation and verifying reservation signatures on the server.
              </p>
            </div>
          </div>
        )}

        {/* 3. Checkout Success Step */}
        {paymentStep === "success" && lastOrder && (
          <div className="mt-4 space-y-4 text-center">
            <div className="mx-auto rounded-full bg-green-500/10 p-3 w-fit border border-green-500/30 text-green-400">
              <CheckCircle className="h-12 w-12" />
            </div>

            <div>
              <h4 className="text-lg font-black text-white uppercase tracking-wider">Order Secured!</h4>
              <p className="text-xs text-zinc-400 font-mono mt-1">
                Order Reference ID: <span className="text-pink-400 font-bold">{lastOrder.id}</span>
              </p>
            </div>

            <div className="rounded-lg bg-zinc-900/40 p-4 border border-zinc-900 text-left space-y-3">
              <h5 className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest font-mono border-b border-zinc-800 pb-1.5">
                Receipt Details
              </h5>
              <div className="space-y-2 divide-y divide-zinc-950">
                {lastOrder.items.map((item) => (
                  <div key={item.productId} className="flex justify-between items-center text-xs py-1.5">
                    <span className="text-zinc-300 font-bold font-sans">
                      {item.name} <span className="text-zinc-500 font-normal">× {item.quantity}</span>
                    </span>
                    <span className="font-mono text-zinc-400">${item.price * item.quantity}</span>
                  </div>
                ))}
              </div>
              <div className="flex justify-between items-center text-xs font-black pt-2 border-t border-zinc-800 font-mono">
                <span>TOTAL MOCK PAID</span>
                <span className="text-green-400 text-sm">${lastOrder.total}</span>
              </div>
            </div>

            <div className="bg-pink-950/20 border border-pink-900/20 rounded-lg p-3 text-xs text-pink-300 font-sans flex items-start gap-2 text-left leading-relaxed">
              <Sparkles className="h-4 w-4 shrink-0 text-pink-400 animate-pulse mt-0.5" />
              <span>
                Congratulations! You beat the clock and other simulated shoppers to secure this drops bundle. Stock allocation has been permanently deducted.
              </span>
            </div>

            <button
              onClick={handleClose}
              className="w-full bg-zinc-900 hover:bg-zinc-800 py-2.5 rounded-lg text-xs font-bold uppercase tracking-wider text-white border border-zinc-800 cursor-pointer"
            >
              Back to Drops Grid
            </button>
          </div>
        )}

        {/* 4. Checkout Failure Step (Expiring mid-checkout or processing error) */}
        {paymentStep === "failure" && (
          <div className="mt-4 space-y-4">
            <div className="mx-auto rounded-full bg-red-500/10 p-3 w-fit border border-red-500/30 text-red-500">
              <AlertTriangle className="h-12 w-12 animate-pulse" />
            </div>

            <div className="text-center">
              <h4 className="text-lg font-black text-white uppercase tracking-wider">Transaction Aborted</h4>
              <p className="text-xs text-red-400 font-bold font-mono mt-1">
                {checkoutError || "Your reservations expired mid-checkout"}
              </p>
            </div>

            <div className="rounded-lg bg-red-950/10 p-4 border border-red-900/30 space-y-2 text-xs leading-relaxed text-zinc-400">
              <p className="font-bold text-red-300 font-sans">Why did this happen?</p>
              <p>
                In high-demand flash-sales, adding an item to your cart only guarantees a reservation hold for exactly **60 seconds**.
              </p>
              <p>
                Because the timer expired while you were processing payment, the server immediately invalidated the session locks and returned the stock back to the public pool. Another buyer has likely secured the remaining units.
              </p>
            </div>

            <button
              onClick={handleClose}
              className="w-full bg-red-900 hover:bg-red-800 py-3 rounded-lg text-xs font-bold uppercase tracking-wider text-white cursor-pointer transition-colors"
            >
              Acquire New Holds
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
