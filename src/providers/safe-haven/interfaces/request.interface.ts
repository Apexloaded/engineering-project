/**
 * Safe Haven Request types
 */
export interface SafeHavenAuthRequest {
  grant_type: string;
  client_id: string;
  client_assertion: string;
  client_assertion_type: string;
  refresh_token?: string;
}

export interface ISafeHavenRequestHeaders {
  accessToken: string;
  ibsClientId: string;
}

export interface ISafeHavenVASPurchaseRequest {
  bundleCode?: string;
  cardNumber?: string;
  meterNumber?: string;
  vendType?: 'PREPAID' | 'POSTPAID';
  serviceCategoryId: string;
  amount: number;
  channel: 'WEB' | 'POS' | 'ATM';
  debitAccountNumber: string;
  phoneNumber?: string;
  externalReference: string;
}

export interface ISafeHavenVASVerifyCustomerRequest {
  serviceCategoryId: string;
  entityNumber?: string;
}
