export interface QueuedMutation {
  id: string;
  submissionToken: string; // Idempotency — generated once at form submit time, persisted across retries
  procedurePath: string; // e.g. "capture.submitTaskCompleted"
  input: unknown; // JSON-serializable tRPC input
  attemptCount: number;
  firstAttemptAt: string; // ISO-8601
  lastAttemptAt: string; // ISO-8601
  status: "pending" | "retrying" | "failed";
  lastError?: string; // Last error message for display
}

const QUEUE_KEY = "bis_retry_queue";
const MAX_RETRIES = 5;
const MAX_QUEUE_SIZE = 50;
const BASE_DELAY_MS = 1_000;
const MAX_DELAY_MS = 16_000;

export function getQueue(): QueuedMutation[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = sessionStorage.getItem(QUEUE_KEY);
    return raw ? (JSON.parse(raw) as QueuedMutation[]) : [];
  } catch {
    return [];
  }
}

function saveQueue(queue: QueuedMutation[]): void {
  try {
    sessionStorage.setItem(QUEUE_KEY, JSON.stringify(queue));
  } catch {
    // sessionStorage full — unlikely but handle gracefully
  }
}

export function enqueue(
  procedurePath: string,
  input: unknown,
  submissionToken: string,
): QueuedMutation | null {
  const queue = getQueue();
  if (queue.length >= MAX_QUEUE_SIZE) {
    return null;
  }
  const now = new Date().toISOString();
  const entry: QueuedMutation = {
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
  };
  queue.push(entry);
  saveQueue(queue);
  return entry;
}

export function removeFromQueue(id: string): void {
  saveQueue(getQueue().filter((e) => e.id !== id));
}

export function updateQueueEntry(id: string, updates: Partial<QueuedMutation>): void {
  saveQueue(getQueue().map((e) => (e.id === id ? { ...e, ...updates } : e)));
}

export function clearFailedEntries(): void {
  saveQueue(getQueue().filter((e) => e.status !== "failed"));
}

export function getRetryDelay(attemptCount: number): number {
  const delay = BASE_DELAY_MS * Math.pow(2, attemptCount);
  const jitter = Math.random() * 1_000;
  return Math.min(delay, MAX_DELAY_MS) + jitter;
}

export function hasExceededRetries(entry: QueuedMutation): boolean {
  return entry.attemptCount >= MAX_RETRIES;
}

export function getPendingCount(): number {
  return getQueue().filter((e) => e.status !== "failed").length;
}

export function getFailedCount(): number {
  return getQueue().filter((e) => e.status === "failed").length;
}

export function isQueueFull(): boolean {
  return getQueue().length >= MAX_QUEUE_SIZE;
}

export { MAX_RETRIES, MAX_QUEUE_SIZE };
