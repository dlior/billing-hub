import { Body, Controller, Get, Headers, Param, Post } from '@nestjs/common';
import { CommandBus, QueryBus } from '@nestjs/cqrs';
import type { Request } from 'express';
import { CreateInvoiceBatchDto } from '@app/contracts';
import { CORRELATION_ID_HEADER } from '@app/observability';
import { CreateInvoiceBatchCommand } from '../commands/create-invoice-batch.command.js';
import { GetInvoiceBatchQuery } from '../queries/get-invoice-batch.query.js';

@Controller('invoice-batches')
export class InvoiceBatchesController {
  constructor(
    private readonly commandBus: CommandBus,
    private readonly queryBus: QueryBus,
  ) {}

  @Post()
  create(@Body() dto: CreateInvoiceBatchDto, @Headers(CORRELATION_ID_HEADER) correlationId: string) {
    return this.commandBus.execute(
      new CreateInvoiceBatchCommand(dto.idempotencyKey, dto.requestedBy, dto.candidates, correlationId),
    );
  }

  @Get(':batchId')
  findOne(@Param('batchId') batchId: string) {
    return this.queryBus.execute(new GetInvoiceBatchQuery(batchId));
  }
}
