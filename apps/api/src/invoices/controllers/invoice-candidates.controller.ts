import { Controller, Get, Query } from '@nestjs/common';
import { QueryBus } from '@nestjs/cqrs';
import { FindInvoiceCandidatesDto } from '@app/contracts';
import { FindInvoiceCandidatesQuery } from '../queries/find-invoice-candidates.query.js';

@Controller('invoice-candidates')
export class InvoiceCandidatesController {
  constructor(private readonly queryBus: QueryBus) {}

  @Get()
  findAll(@Query() query: FindInvoiceCandidatesDto) {
    return this.queryBus.execute(new FindInvoiceCandidatesQuery(query.accountId, query.fromDate, query.toDate));
  }
}
