"use client";

import React, { useRef } from "react";
import { Provider } from "react-redux";
import { store } from "@/store";

export default function StoreProvider({ children }: { children: React.ReactNode }) {
  // Use a ref to ensure the store is only initialized once on the client
  return <Provider store={store}>{children}</Provider>;
}
