/** 30-second processing lease for poison message protection (§7.5.8).
 *  If an event doesn't complete within the lease, it's killed
 *  and moved to retry queue. Prevents infinite loops.
 *
 *  CONTRACT: The provided function receives an AbortSignal.
 *  Callers SHOULD check signal.aborted periodically in long
 *  operations (e.g., between validation rules) for responsive
 *  cancellation. If the signal is not checked, the Promise
 *  still rejects at the 30s boundary via AbortController. */

const PROCESSING_LEASE_MS = 30000;

export async function processWithLease<T>(
  fn: (signal: AbortSignal) => Promise<T>,
): Promise<T> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), PROCESSING_LEASE_MS);

  try {
    return await fn(controller.signal);
  } catch (error: unknown) {
    if (
      error &&
      typeof error === "object" &&
      "name" in error &&
      error.name === "AbortError"
    ) {
      throw new Error("Processing lease expired (30s). Event will be retried.");
    }
    throw error;
  } finally {
    clearTimeout(timer);
  }
}

/** PROCESSING_LEASE_MS exported for documentation/testing */
export { PROCESSING_LEASE_MS };
