export interface InvoiceItemFailedPayload {
  batchId: string;
  itemId: string;
  stage: string;
  reasonCode: string;
  message: string;
  retryable: boolean;
}
