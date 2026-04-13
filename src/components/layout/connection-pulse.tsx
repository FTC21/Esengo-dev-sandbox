"use client";

import { useEffect, useState } from "react";

export function ConnectionPulse() {
  const [isOnline, setIsOnline] = useState(true);

  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    queueMicrotask(() => {
      setIsOnline(window.navigator.onLine);
    });
    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);

    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, []);

  return (
    <div className="flex items-center gap-2 text-xs">
      {isOnline ? (
        <>
          <span className="h-2 w-2 rounded-full bg-green-500" />
          <span className="text-gray-500">Connecte</span>
        </>
      ) : (
        <>
          <span className="h-2 w-2 rounded-full bg-red-500" />
          <span className="text-red-600">Hors ligne</span>
        </>
      )}
    </div>
  );
}
