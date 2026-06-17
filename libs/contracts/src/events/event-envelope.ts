export interface EventEnvelope<TPayload> {
  eventId: string;
  eventType: string;
  schemaVersion: number;
  correlationId: string;
  causationId?: string;
  occurredAt: string;
  payload: TPayload;
}
