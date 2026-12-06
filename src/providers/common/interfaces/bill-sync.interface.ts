/**
 * Sync options
 */
export interface SyncOptions {
  providerId: string;
}

/**
 * Sync statistics
 */
export interface SyncStatistics {
  billersScanned: number;
  billersCreated: number;
  billersUpdated: number;
  billsScanned: number;
  billsCreated: number;
  billsUpdated: number;
  duration: number;
}
