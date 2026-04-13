"use client";

export default function PortalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="p-6 text-center">
      <h2 className="mb-2 text-lg font-semibold text-red-600">Une erreur est survenue</h2>
      <p className="mb-4 text-sm text-gray-600">{error.message}</p>
      <button onClick={reset} className="rounded bg-blue-600 px-4 py-2 text-sm text-white hover:bg-blue-700">
        Reessayer
      </button>
    </div>
  );
}
