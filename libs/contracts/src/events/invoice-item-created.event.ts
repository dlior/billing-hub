export interface InvoiceItemCreatedPayload {
  batchId: string;
  itemId: string;
  draftId: string;
  externalSystem: string;
  externalInvoiceId: string;
  externalInvoiceNumber?: string;
}
