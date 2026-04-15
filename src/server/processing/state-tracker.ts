import type { ProcessingState } from "@/shared/types/processing";
import { TERMINAL_STATES } from "@/shared/types/processing";

/** In-memory state tracker for a single event's pipeline execution.
 *  Logs transitions at debug level for observability.
 *  NOT persisted — telemetry only (§7.5.9). */
export class EventStateTracker {
  private state: ProcessingState = "received";
  private readonly eventId: string;
  private readonly transitions: Array<{
    from: ProcessingState;
    to: ProcessingState;
    timestamp: number;
  }> = [];

  constructor(eventId: string) {
    this.eventId = eventId;
  }

  /** Transition to a new state. Logs at debug level. */
  transition(to: ProcessingState): void {
    if (TERMINAL_STATES.includes(this.state)) {
      console.warn(
        `[PROCESSING] Event ${this.eventId}: cannot transition from terminal state ${this.state}`,
      );
      return;
    }

    const from = this.state;
    this.state = to;
    this.transitions.push({ from, to, timestamp: Date.now() });

    console.debug(`[PROCESSING] ${this.eventId}: ${from} -> ${to}`);
  }

  /** Get current state */
  getState(): ProcessingState {
    return this.state;
  }

  /** Get full transition history (for quarantine evidence) */
  getTransitions(): typeof this.transitions {
    return [...this.transitions];
  }

  /** Check if processing reached a terminal state */
  isTerminal(): boolean {
    return TERMINAL_STATES.includes(this.state);
  }

  /** Get total processing time in ms */
  getElapsedMs(): number {
    if (this.transitions.length === 0) {
      return 0;
    }
    return Date.now() - this.transitions[0].timestamp;
  }
}
