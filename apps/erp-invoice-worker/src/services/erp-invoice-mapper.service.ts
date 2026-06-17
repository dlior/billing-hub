import { Injectable } from '@nestjs/common';
import { InvoiceDraftEntity } from '@app/database';
import type { ErpCreateInvoiceInput } from '@app/erp';

@Injectable()
export class ErpInvoiceMapperService {
  toCreateInvoiceInput(draft: InvoiceDraftEntity, opts: { externalId: string }): ErpCreateInvoiceInput {
    return {
      externalId: opts.externalId,
      customerRef: draft.customerRef,
      currency: draft.currency,
      invoiceDate: draft.invoiceDate,
      dueDate: draft.dueDate,
      lines: draft.lines.map((line) => ({
        description: line.description,
        quantity: line.quantity,
        unitAmountMinor: line.unitAmountMinor,
        taxCode: line.taxCode,
      })),
    };
  }
}
