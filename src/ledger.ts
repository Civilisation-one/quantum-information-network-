import type { AuditEvent } from "./types.js";
export interface DigestProvider { digest(input: string): Promise<string> }
/** In-memory hash-linked reference ledger; persistence and signed checkpoints are deployment responsibilities. */
export class AuditLedger {
  private readonly events: AuditEvent[] = [];
  constructor(private readonly digests: DigestProvider) {}
  async append(input: Omit<AuditEvent, "digest" | "previousDigest">): Promise<AuditEvent> {
    const previousDigest = this.events.at(-1)?.digest;
    const canonical = JSON.stringify({ id: input.id, type: input.type, actor: input.actor,
      subject: input.subject, timestamp: input.timestamp, previousDigest: previousDigest ?? null, metadata: input.metadata });
    const digest = await this.digests.digest(canonical);
    const event: AuditEvent = { ...input, digest, ...(previousDigest ? { previousDigest } : {}) };
    this.events.push(event); return event;
  }
  snapshot(): readonly AuditEvent[] { return this.events.map(e => ({ ...e, metadata: { ...e.metadata } })); }
}
