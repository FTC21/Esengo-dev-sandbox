"use client";

import {
  createContext,
  createElement,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import { DEGRADED_TIMEOUT_MS } from "@/lib/constants";

export type ConnectivityState = "online" | "degraded" | "offline" | "reconnecting";

type ConnectivityListener = (state: ConnectivityState) => void;

/** Connectivity monitor with 4-state detection (§3.5.3). */
class ConnectivityMonitor {
  private state: ConnectivityState = "online";
  private listeners: ConnectivityListener[] = [];
  private lastSuccessfulCall = Date.now();

  constructor() {
    if (typeof window === "undefined") return;

    window.addEventListener("online", () => {
      this.setState("reconnecting");
      setTimeout(() => this.setState("online"), 2_000);
    });

    window.addEventListener("offline", () => {
      this.setState("offline");
    });

    this.state = navigator.onLine ? "online" : "offline";
  }

  getState(): ConnectivityState {
    return this.state;
  }

  reportSuccess(): void {
    this.lastSuccessfulCall = Date.now();
    if (this.state === "degraded") {
      this.setState("online");
    }
  }

  reportTimeout(): void {
    if (typeof navigator !== "undefined" && !navigator.onLine) {
      this.setState("offline");
      return;
    }
    const timeSinceSuccess = Date.now() - this.lastSuccessfulCall;
    if (timeSinceSuccess > DEGRADED_TIMEOUT_MS) {
      this.setState("degraded");
    }
  }

  subscribe(listener: ConnectivityListener): () => void {
    this.listeners.push(listener);
    return () => {
      this.listeners = this.listeners.filter((item) => item !== listener);
    };
  }

  private setState(newState: ConnectivityState): void {
    if (this.state === newState) return;
    this.state = newState;
    this.listeners.forEach((listener) => listener(newState));
  }
}

export const connectivityMonitor = new ConnectivityMonitor();

type ConnectivityContextValue = {
  state: ConnectivityState;
  markDegraded: () => void;
  markOnline: () => void;
};

const ConnectivityContext = createContext<ConnectivityContextValue | null>(null);

export function ConnectivityProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<ConnectivityState>("online");

  useEffect(() => {
    setState(connectivityMonitor.getState());
    return connectivityMonitor.subscribe(setState);
  }, []);

  return createElement(
    ConnectivityContext.Provider,
    {
      value: {
        state,
        markDegraded: () => connectivityMonitor.reportTimeout(),
        markOnline: () => connectivityMonitor.reportSuccess(),
      },
    },
    children,
  );
}

export function useConnectivityStatus(): ConnectivityContextValue {
  const ctx = useContext(ConnectivityContext);
  if (!ctx) {
    throw new Error("useConnectivityStatus must be used within ConnectivityProvider");
  }
  return ctx;
}
