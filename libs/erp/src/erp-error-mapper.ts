export interface MappedErpError {
  reasonCode: string;
  message: string;
  retryable: boolean;
}

export function mapErpError(error: unknown): MappedErpError {
  if (error instanceof Error) {
    const msg = error.message.toLowerCase();
    if (msg.includes('timeout') || msg.includes('unavailable') || msg.includes('rate limit')) {
      return { reasonCode: 'ERP_TEMPORARY_FAILURE', message: error.message, retryable: true };
    }
    return { reasonCode: 'ERP_VALIDATION_ERROR', message: error.message, retryable: false };
  }
  return { reasonCode: 'ERP_UNKNOWN_ERROR', message: String(error), retryable: false };
}
