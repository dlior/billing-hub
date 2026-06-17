import { IsArray, IsDateString, IsInt, IsString, Min, ValidateNested } from 'class-validator';
import { Type } from 'class-transformer';

export class SelectedInvoiceCandidateDto {
  @IsString()
  candidateId!: string;

  @IsString()
  customerId!: string;

  @IsString()
  installmentId!: string;

  @IsInt()
  @Min(1)
  amountMinor!: number;

  @IsString()
  currency!: string;

  @IsDateString()
  dueDate!: string;
}

export class CreateInvoiceBatchDto {
  @IsString()
  idempotencyKey!: string;

  @IsString()
  requestedBy!: string;

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => SelectedInvoiceCandidateDto)
  candidates!: SelectedInvoiceCandidateDto[];
}

export interface CreateInvoiceBatchResponse {
  batchId: string;
  status: string;
}
