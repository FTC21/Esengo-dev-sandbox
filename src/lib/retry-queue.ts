"use client";

import {
  BASE_DELAY_MS,
  MAX_DELAY_MS,
  MAX_QUEUE_SIZE,
  MAX_RETRIES,
  QUEUE_STORAGE_KEY,
} from "@/lib/constants";

/** Queued mutation entry (§3.5.4) */
export interface QueuedMutation {
  id: string;
  submissionToken: string;
  procedurePath: string;
  input: unknown;
  attemptCount: number;
  firstAttemptAt: string;
  lastAttemptAt: string;
  status: "pending" | "retrying" | "failed";
  errorMessage?: string;
  lastError?: string;
}

/** Compute retry delay with exponential backoff + jitter (§3.5.4) */
export function getRetryDelay(attemptCount: number): number {
  const delay = BASE_DELAY_MS * Math.pow(2, attemptCount);
  const jitter = Math.random() * 1_000;
  return Math.min(delay, MAX_DELAY_MS) + jitter;
}

/** sessionStorage-backed retry queue (§3.5.4). */
export class RetryQueue {
  private listeners: Array<() => void> = [];

  getAll(): QueuedMutation[] {
    if (typeof window === "undefined") return [];
    try {
      const raw = sessionStorage.getItem(QUEUE_STORAGE_KEY);
      return raw ? (JSON.parse(raw) as QueuedMutation[]) : [];
    } catch {
      return [];
    }
  }

  private save(entries: QueuedMutation[]): void {
    if (typeof window === "undefined") return;
    try {
      sessionStorage.setItem(QUEUE_STORAGE_KEY, JSON.stringify(entries));
    } catch {
      console.error("RetryQueue: sessionStorage write failed");
    }
    this.notifyListeners();
  }

  enqueue(procedurePath: string, input: unknown, submissionToken: string): boolean {
    const entries = this.getAll();
    if (entries.length >= MAX_QUEUE_SIZE) return false;
    if (entries.some((entry) => entry.submissionToken === submissionToken)) return true;

    const now = new Date().toISOString();
    entries.push({
      id:
        typeof crypto !== "undefined" && crypto.randomUUID
          ? crypto.randomUUID()
          : `${Date.now()}-${Math.random().toString(36).slice(2)}`,
      submissionToken,
      procedurePath,
      input,
      attemptCount: 0,
      firstAttemptAt: now,
      lastAttemptAt: now,
      status: "pending",
    });
    this.save(entries);
    return true;
  }

  updateEntry(id: string, update: Partial<QueuedMutation>): void {
    const entries = this.getAll();
    const idx = entries.findIndex((entry) => entry.id === id);
    if (idx === -1) return;
    entries[idx] = { ...entries[idx], ...update };
    if (entries[idx].errorMessage && !entries[idx].lastError) {
      entries[idx].lastError = entries[idx].errorMessage;
    }
    if (entries[idx].lastError && !entries[idx].errorMessage) {
      entries[idx].errorMessage = entries[idx].lastError;
    }
    this.save(entries);
  }

  remove(id: string): void {
    this.save(this.getAll().filter((entry) => entry.id !== id));
  }

  retryEntry(id: string): void {
    const entries = this.getAll();
    const idx = entries.findIndex((entry) => entry.id === id);
    if (idx !== -1 && entries[idx].status === "failed") {
      entries[idx] = {
        ...entries[idx],
        status: "pending",
        attemptCount: 0,
        errorMessage: undefined,
        lastError: undefined,
        lastAttemptAt: new Date().toISOString(),
      };
      this.save(entries);
    }
  }

  clearFailed(): void {
    this.save(this.getAll().filter((entry) => entry.status !== "failed"));
  }

  getPendingCount(): number {
    return this.getAll().filter((entry) => entry.status !== "failed").length;
  }

  getFailedCount(): number {
    return this.getAll().filter((entry) => entry.status === "failed").length;
  }

  isFull(): boolean {
    return this.getAll().length >= MAX_QUEUE_SIZE;
  }

  subscribe(listener: () => void): () => void {
    this.listeners.push(listener);
    return () => {
      this.listeners = this.listeners.filter((item) => item !== listener);
    };
  }

  private notifyListeners(): void {
    this.listeners.forEach((listener) => listener());
  }
}

export const retryQueue = new RetryQueue();

// Backward-compatible function exports used by existing components.
export function getQueue(): QueuedMutation[] {
  return retryQueue.getAll();
}
export function enqueue(procedurePath: string, input: unknown, submissionToken: string) {
  const before = retryQueue.getAll();
  const ok = retryQueue.enqueue(procedurePath, input, submissionToken);
  if (!ok) return null;
  const after = retryQueue.getAll();
  return after.find((entry) => !before.some((prev) => prev.id === entry.id)) ?? null;
}
export function removeFromQueue(id: string): void {
  retryQueue.remove(id);
}
export function updateQueueEntry(id: string, updates: Partial<QueuedMutation>): void {
  retryQueue.updateEntry(id, updates);
}
export function clearFailedEntries(): void {
  retryQueue.clearFailed();
}
export function hasExceededRetries(entry: QueuedMutation): boolean {
  return entry.attemptCount >= MAX_RETRIES;
}
export function getPendingCount(): number {
  return retryQueue.getPendingCount();
}
export function getFailedCount(): number {
  return retryQueue.getFailedCount();
}
export function isQueueFull(): boolean {
  return retryQueue.isFull();
}

export { MAX_RETRIES, MAX_QUEUE_SIZE };
