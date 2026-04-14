"use client";

import { useEffect, useState } from "react";
import { connectivityMonitor, type ConnectivityState } from "@/lib/connectivity";

/** Reactive connectivity state hook (§3.5.3) */
export function useConnectivity(): ConnectivityState {
  const [state, setState] = useState<ConnectivityState>("online");

  useEffect(() => {
    setState(connectivityMonitor.getState());
    return connectivityMonitor.subscribe(setState);
  }, []);

  return state;
}
