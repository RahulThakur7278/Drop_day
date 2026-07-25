"use client";

import React, { useState, useEffect } from "react";
import { Product } from "@/lib/db";
import { Shield, Users, Zap, Hourglass, Flame } from "lucide-react";

interface ProductCardProps {
  product: Product;
  onHold: (productId: string) => void;
  isHolding: boolean;
  holdDisabled: boolean;
}

export default function ProductCard({
  product,
  onHold,
  isHolding,
  holdDisabled,
}: ProductCardProps) {
  const [timeLeft, setTimeLeft] = useState<number>(0);

  // Dynamic countdown timer for upcoming drops
  useEffect(() => {
    if (product.status !== "upcoming") return;

    const calculateTimeLeft = () => {
      const diff = Math.max(0, Math.floor((product.dropTime - Date.now()) / 1000));
      setTimeLeft(diff);
    };

    calculateTimeLeft();
    const interval = setInterval(calculateTimeLeft, 1000);
    return () => clearInterval(interval);
  }, [product.status, product.dropTime]);

  const formatCountdown = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`;
  };

  // Determine card styles based on popularity (watchers count - Hype Meter wildcard)
  const isHyped = product.watchers > 200;
  const isCriticalStock = product.status === "live" && product.currentStock <= 5;

  return (
    <div
      className={`relative flex flex-col justify-between overflow-hidden rounded-xl border bg-black/60 backdrop-blur-md transition-all duration-300 ${
        isHyped
          ? "border-pink-500/50 shadow-[0_0_15px_rgba(236,72,153,0.15)] hover:border-pink-500 hover:shadow-[0_0_20px_rgba(236,72,153,0.25)]"
          : "border-zinc-800 hover:border-zinc-700"
      } group`}
    >
      {/* Popular/Hot Overlay Effect */}
      {isHyped && product.status === "live" && (
        <div className="absolute top-0 right-0 z-10 flex items-center gap-1 rounded-bl-lg bg-pink-600 px-3 py-1 text-xs font-bold uppercase tracking-wider text-white shadow-md animate-pulse">
          <Flame className="h-3 w-3 fill-current" />
          Hyped
        </div>
      )}

      {/* Main product visual slot */}
      <div className="relative flex aspect-video w-full items-center justify-center bg-zinc-900 overflow-hidden">
        {/* Abstract Cyberpunk Background Placeholder Graphics */}
        <div className="absolute inset-0 opacity-20 bg-gradient-to-tr from-purple-900 to-indigo-900" />
        
        {/* Dynamic Vector Shapes acting as premium abstract image representation */}
        <div className="z-10 flex flex-col items-center justify-center text-center p-4">
          <div className="mb-2 rounded-full bg-zinc-800/80 p-3 ring-1 ring-white/10 group-hover:scale-110 transition-transform duration-300">
            {product.image === "jacket" && <Zap className="h-8 w-8 text-pink-500" />}
            {product.image === "keyboard" && <Zap className="h-8 w-8 text-purple-500" />}
            {product.image === "keycap" && <Zap className="h-8 w-8 text-indigo-500" />}
            {product.image === "pods" && <Zap className="h-8 w-8 text-blue-500" />}
            {product.image === "print" && <Zap className="h-8 w-8 text-teal-500" />}
            {product.image === "watch" && <Zap className="h-8 w-8 text-amber-500" />}
            {product.image === "multitool" && <Zap className="h-8 w-8 text-emerald-500" />}
            {product.image === "flask" && <Zap className="h-8 w-8 text-rose-500" />}
            {product.image === "deskmat" && <Zap className="h-8 w-8 text-sky-500" />}
            {product.image === "sunglasses" && <Zap className="h-8 w-8 text-yellow-500" />}
          </div>
          <span className="text-xs uppercase tracking-widest text-zinc-500 font-mono">{product.category}</span>
        </div>

        {/* Live Status Tag */}
        <div className="absolute bottom-3 left-3 z-10 flex items-center gap-1.5 rounded bg-black/80 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider font-mono">
          {product.status === "live" && (
            <>
              <span className="h-2 w-2 rounded-full bg-green-500 animate-ping" />
              <span className="text-green-400">Live</span>
            </>
          )}
          {product.status === "upcoming" && (
            <>
              <span className="h-2 w-2 rounded-full bg-amber-500" />
              <span className="text-amber-400">Upcoming</span>
            </>
          )}
          {product.status === "sold_out" && (
            <>
              <span className="h-2 w-2 rounded-full bg-red-500" />
              <span className="text-red-400">Sold Out</span>
            </>
          )}
        </div>

        {/* Live Watchers Hype Meter */}
        <div className="absolute bottom-3 right-3 z-10 flex items-center gap-1 rounded bg-black/80 px-2 py-0.5 text-[10px] font-semibold text-zinc-400 font-mono">
          <Users className="h-3 w-3" />
          <span>{product.watchers} viewing</span>
        </div>
      </div>

      {/* Body Info */}
      <div className="flex flex-1 flex-col p-4">
        <h3 className="text-base font-bold text-white leading-tight group-hover:text-pink-400 transition-colors duration-200">
          {product.name}
        </h3>
        <p className="mt-1.5 text-xs text-zinc-400 line-clamp-2 leading-relaxed">
          {product.description}
        </p>

        {/* Price Slot */}
        <div className="mt-3 text-lg font-extrabold text-white font-mono">
          ${product.price}
        </div>

        {/* Urgency & Stock Visual State */}
        <div className="mt-4 flex-1 flex flex-col justify-end">
          {product.status === "live" && (
            <div>
              <div className="flex justify-between text-xs font-mono mb-1.5">
                <span className={isCriticalStock ? "text-red-400 font-bold animate-pulse" : "text-zinc-400"}>
                  {isCriticalStock ? "URGENT STOCK: " : "Inventory: "}
                  {product.currentStock} / {product.originalStock} left
                </span>
                <span className="text-zinc-500">
                  {Math.round((product.currentStock / product.originalStock) * 100)}%
                </span>
              </div>
              <div className="h-1.5 w-full bg-zinc-900 rounded-full overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all duration-500 ${
                    isCriticalStock ? "bg-red-500 animate-pulse" : "bg-gradient-to-r from-green-500 to-emerald-400"
                  }`}
                  style={{ width: `${(product.currentStock / product.originalStock) * 100}%` }}
                />
              </div>
            </div>
          )}

          {product.status === "upcoming" && (
            <div className="rounded-lg bg-zinc-950 p-2.5 border border-zinc-900 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Hourglass className="h-4 w-4 text-amber-500 animate-spin" style={{ animationDuration: "3s" }} />
                <span className="text-xs font-semibold text-zinc-300 font-mono">DROPPING IN</span>
              </div>
              <span className="text-sm font-black text-amber-400 font-mono tracking-wider">
                {timeLeft > 0 ? formatCountdown(timeLeft) : "00:00"}
              </span>
            </div>
          )}

          {product.status === "sold_out" && (
            <div className="rounded-lg bg-red-950/20 p-2.5 border border-red-900/30 flex items-center justify-center">
              <span className="text-xs font-black text-red-500 font-mono tracking-widest uppercase">
                SOLD OUT OF DROP POOL
              </span>
            </div>
          )}
        </div>
      </div>

      {/* Footer Actions */}
      <div className="border-t border-zinc-900 p-4">
        {product.status === "live" && (
          <button
            onClick={() => onHold(product.id)}
            disabled={holdDisabled || isHolding || product.currentStock <= 0}
            className={`w-full py-2.5 rounded-lg text-sm font-bold uppercase tracking-wider transition-all duration-200 cursor-pointer ${
              isHolding
                ? "bg-zinc-800 text-zinc-500 cursor-not-allowed"
                : product.currentStock <= 0
                ? "bg-zinc-900 text-zinc-700 cursor-not-allowed"
                : "bg-pink-600 hover:bg-pink-500 active:scale-[0.98] text-white shadow-lg hover:shadow-pink-500/20"
            }`}
          >
            {isHolding ? "Held in Cart" : product.currentStock <= 0 ? "Out of Stock" : "Reserve 60s Hold"}
          </button>
        )}

        {product.status === "upcoming" && (
          <button
            disabled
            className="w-full py-2.5 rounded-lg text-sm font-bold uppercase tracking-wider bg-zinc-950 border border-zinc-900 text-zinc-600 cursor-not-allowed text-center"
          >
            Lock Engaged
          </button>
        )}

        {product.status === "sold_out" && (
          <button
            disabled
            className="w-full py-2.5 rounded-lg text-sm font-bold uppercase tracking-wider bg-zinc-950 border border-zinc-900/20 text-zinc-700 cursor-not-allowed text-center"
          >
            Sold Out
          </button>
        )}
      </div>
    </div>
  );
}
