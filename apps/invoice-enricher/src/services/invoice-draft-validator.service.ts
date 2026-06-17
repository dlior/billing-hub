import { Injectable } from '@nestjs/common';
import type { CandidateContext } from './candidate-context-loader.service.js';

export interface ValidationResult {
  ok: boolean;
  reasonCode?: string;
  message?: string;
}

const SUPPORTED_CURRENCIES = new Set(['USD', 'EUR', 'GBP', 'ILS']);

@Injectable()
export class InvoiceDraftValidatorService {
  validate(ctx: CandidateContext): ValidationResult {
    if (!ctx.amountMinor || ctx.amountMinor <= 0) {
      return { ok: false, reasonCode: 'INVALID_AMOUNT', message: 'Amount must be greater than zero' };
    }
    if (!SUPPORTED_CURRENCIES.has(ctx.currency)) {
      return { ok: false, reasonCode: 'UNSUPPORTED_CURRENCY', message: `Currency ${ctx.currency} is not supported` };
    }
    if (!ctx.customerId) {
      return { ok: false, reasonCode: 'CUSTOMER_MAPPING_MISSING', message: 'Customer mapping is missing' };
    }
    return { ok: true };
  }
}
