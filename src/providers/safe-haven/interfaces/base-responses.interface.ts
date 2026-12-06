/**
 * Safe Haven specific response types
 */
export interface SafeHavenApiResponse<T = any> {
  statusCode: number;
  message: string;
  data?: T;
  configId?: string;
}
