export interface ErpCreateInvoiceInput {
  externalId: string;
  customerRef: string;
  currency: string;
  invoiceDate: string;
  dueDate: string;
  lines: Array<{
    description: string;
    quantity: number;
    unitAmountMinor: number;
    taxCode?: string;
  }>;
}

export interface ErpCreateInvoiceResult {
  externalInvoiceId: string;
  externalInvoiceNumber?: string;
}

export const ERP_INVOICE_CLIENT = 'ERP_INVOICE_CLIENT';

export interface ErpInvoiceClient {
  createInvoice(input: ErpCreateInvoiceInput): Promise<ErpCreateInvoiceResult>;
}
