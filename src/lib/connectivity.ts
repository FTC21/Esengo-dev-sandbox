"use client";

import {
  createContext,
  createElement,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";

export type ConnectivityState =
  | "connecting"
  | "online"
  | "degraded"
  | "offline"
  | "reconnecting"
  | "connected";

export const DEGRADED_TIMEOUT_MS = 10_000; // 10s — operational tuning parameter

type ConnectivityContextValue = {
  state: ConnectivityState;
  markDegraded: () => void;
  markOnline: () => void;
};

const ConnectivityContext = createContext<ConnectivityContextValue | null>(null);

function useConnectivityState(): ConnectivityContextValue {
  // SSR and first client paint must match: no `navigator` on the server — stay "connecting"
  // until useEffect reads the real network state (avoids hydration mismatch).
  const [state, setState] = useState<ConnectivityState>("connecting");

  useEffect(() => {
    queueMicrotask(() => {
      setState(navigator.onLine ? "online" : "offline");
    });

    let toConnected: ReturnType<typeof setTimeout> | undefined;
    let toOnline: ReturnType<typeof setTimeout> | undefined;

    const clearReconnectTimers = () => {
      if (toConnected !== undefined) clearTimeout(toConnected);
      if (toOnline !== undefined) clearTimeout(toOnline);
      toConnected = undefined;
      toOnline = undefined;
    };

    const handleOnline = () => {
      clearReconnectTimers();
      setState("reconnecting");
      toConnected = setTimeout(() => {
        setState("connected");
        toOnline = setTimeout(() => setState("online"), 3000);
      }, 1500);
    };

    const handleOffline = () => {
      clearReconnectTimers();
      setState("offline");
    };

    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);

    return () => {
      clearReconnectTimers();
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, []);

  const markDegraded = useCallback(() => {
    setState((prev) => (prev === "online" ? "degraded" : prev));
  }, []);

  const markOnline = useCallback(() => {
    setState("online");
  }, []);

  return { state, markDegraded, markOnline };
}

export function ConnectivityProvider({ children }: { children: ReactNode }) {
  const value = useConnectivityState();
  return createElement(ConnectivityContext.Provider, { value }, children);
}

export function useConnectivityStatus(): ConnectivityContextValue {
  const ctx = useContext(ConnectivityContext);
  if (!ctx) {
    throw new Error("useConnectivityStatus must be used within ConnectivityProvider");
  }
  return ctx;
}
