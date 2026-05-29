import { IsDateString, IsOptional, IsString } from 'class-validator';

export class FindInvoiceCandidatesDto {
  @IsOptional()
  @IsString()
  accountId?: string;

  @IsOptional()
  @IsDateString()
  fromDate?: string;

  @IsOptional()
  @IsDateString()
  toDate?: string;
}

export interface InvoiceCandidateResponse {
  candidateId: string;
  customerId: string;
  installmentId: string;
  amountMinor: number;
  currency: string;
  dueDate: string;
  accountId: string;
}
