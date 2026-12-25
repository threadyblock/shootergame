import { addEntry, type Entry, qualifies } from './leaderboard';

const URL = '/api/scores';
const UNSENT_KEY = 'shootergame.unsentScores';
const NAME_KEY = 'shootergame.playerName';
const TIMEOUT = 8000;

interface Submission extends Entry {
  run: string;
}

function load<T>(key: string, fallback: T): T {
  try {
    return (JSON.parse(localStorage.getItem(key) ?? 'null') as T | null) ?? fallback;
  } catch {
    return fallback; // Storage can be blocked, e.g. in private windows.
  }
}

function save(key: string, value: unknown): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Playing without anything saved is fine.
  }
}

/** A random name for one play-through. */
export function newRun(): string {
  return Array.from(crypto.getRandomValues(new Uint8Array(16)), (byte) => byte.toString(16).padStart(2, '0')).join('');
}

/** The shared top 10. Scores that can't be sent, say with no internet, are kept on the device and sent later. */
export class Scores {
  entries: Entry[] = [];
  state: 'saving' | 'saved' | 'unsent' = 'saved';
  /** Where the score just entered came, or -1. */
  rank = -1;
  private unsent = load<Submission[]>(UNSENT_KEY, []);
  private submitted?: Submission;
  private queue: Promise<void> = Promise.resolve();

  constructor() {
    this.refresh();
  }

  get lastName(): string {
    return load(NAME_KEY, '');
  }

  /** Whether this run has earned a place it hasn't already been given. */
  earned(score: number, run: string): boolean {
    if (this.submitted?.run === run && this.submitted.score >= score) return false;
    return qualifies(this.entries, score);
  }

  /** Fetch the latest board, sending anything left over from before. */
  refresh(): void {
    this.queue = this.queue.then(async () => {
      await this.sendUnsent();
      const reply = await this.request();
      if (reply) this.entries = reply.entries;
    });
  }

  submit(name: string, score: number, run: string): void {
    const entry = { name, score, run };
    const before = this.submitted?.run === run ? this.submitted : undefined;
    this.submitted = entry;
    this.state = 'saving';
    this.rank = -1;
    save(NAME_KEY, name);
    this.setUnsent([...this.unsent.filter((old) => old.run !== run), entry]);
    this.queue = this.queue.then(async () => {
      await this.sendUnsent();
      if (this.submitted !== entry) return;
      if (!this.unsent.includes(entry)) {
        this.state = 'saved';
        return;
      }
      // Show where it will go once it can be sent.
      this.state = 'unsent';
      this.entries = addEntry(this.entries.filter((old) => old.name !== before?.name || old.score !== before.score), entry);
      this.rank = this.entries.indexOf(entry);
    });
  }

  private setUnsent(unsent: Submission[]): void {
    this.unsent = unsent.slice(-10);
    save(UNSENT_KEY, this.unsent);
  }

  private async sendUnsent(): Promise<void> {
    for (const entry of [...this.unsent]) {
      const reply = await this.request(entry);
      if (!reply) return;
      this.entries = reply.entries;
      if (entry === this.submitted) this.rank = reply.rank ?? -1;
      this.setUnsent(this.unsent.filter((other) => other !== entry));
    }
  }

  /** Undefined means try again later. */
  private async request(entry?: Submission): Promise<{ entries: Entry[]; rank?: number } | undefined> {
    try {
      const response = await fetch(URL, {
        signal: AbortSignal.timeout(TIMEOUT),
        ...(entry && { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(entry) }),
      });
      if (response.status === 400) return { entries: this.entries }; // It will never be accepted, so let it go.
      if (!response.ok) return undefined;
      const reply = await response.json();
      return Array.isArray(reply.entries) ? reply : undefined;
    } catch {
      return undefined;
    }
  }
}
