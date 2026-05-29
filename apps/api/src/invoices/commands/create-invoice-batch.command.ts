import type { SelectedInvoiceCandidate } from '@app/contracts';

export class CreateInvoiceBatchCommand {
  constructor(
    public readonly idempotencyKey: string,
    public readonly requestedBy: string,
    public readonly candidates: SelectedInvoiceCandidate[],
    public readonly correlationId: string,
  ) {}
}

export interface CreateInvoiceBatchResult {
  batchId: string;
  status: string;
}
