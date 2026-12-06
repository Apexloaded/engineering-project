/**
 * Thrown when we cannot tell whether the provider completed the purchase
 * (timeout, network drop, failed finalization, failed refund).
 * The wallet debit is NOT reversed and the BillPayment stays PROCESSING
 * until reconciliation resolves it.
 */
export class BillPurchaseUncertainError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'BillPurchaseUncertainError';
  }
}