import { Injectable } from '@nestjs/common';
import { randomUUID } from 'crypto';
import { InvoiceDraftEntity } from '@app/database';
import type { CandidateContext } from './candidate-context-loader.service.js';

@Injectable()
export class InvoiceDraftBuilderService {
  build(ctx: CandidateContext): InvoiceDraftEntity {
    const draft = new InvoiceDraftEntity();
    draft.id = randomUUID();
    draft.batchId = ctx.batchId;
    draft.itemId = ctx.itemId;
    draft.customerRef = ctx.customerId;
    draft.currency = ctx.currency;
    draft.invoiceDate = new Date().toISOString().split('T')[0];
    draft.dueDate = ctx.dueDate;
    draft.lines = [
      {
        description: `Invoice for installment ${ctx.installmentId}`,
        quantity: 1,
        unitAmountMinor: ctx.amountMinor,
      },
    ];
    draft.candidateId = ctx.candidateId;
    draft.customerId = ctx.customerId;
    draft.installmentId = ctx.installmentId;
    return draft;
  }
}
