import { Injectable } from '@nestjs/common';
import { randomUUID } from 'crypto';
import type {
  ErpInvoiceClient,
  ErpCreateInvoiceInput,
  ErpCreateInvoiceResult,
} from './erp-invoice-client.interface.js';

@Injectable()
export class FakeErpInvoiceClient implements ErpInvoiceClient {
  async createInvoice(input: ErpCreateInvoiceInput): Promise<ErpCreateInvoiceResult> {
    return {
      externalInvoiceId: `fake-erp-${randomUUID()}`,
      externalInvoiceNumber: `INV-${Date.now()}`,
    };
  }
}
