export class FindInvoiceCandidatesQuery {
  constructor(
    public readonly accountId?: string,
    public readonly fromDate?: string,
    public readonly toDate?: string,
  ) {}
}
