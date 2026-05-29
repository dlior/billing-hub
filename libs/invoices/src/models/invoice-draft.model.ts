export interface InvoiceDraftLine {
  description: string;
  quantity: number;
  unitAmountMinor: number;
  taxCode?: string;
}

export interface InvoiceDraft {
  draftId: string;
  batchId: string;
  itemId: string;
  customerRef: string;
  currency: string;
  invoiceDate: string;
  dueDate: string;
  lines: InvoiceDraftLine[];
  source: {
    candidateId: string;
    customerId: string;
    installmentId: string;
  };
}
