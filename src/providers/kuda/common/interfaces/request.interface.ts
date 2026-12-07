import { KUDA_SERVICE_TYPE } from '../enums';

export interface KudaRequest {
  serviceType: KUDA_SERVICE_TYPE;
  requestRef: string;
  data?: any;
}

export interface KudaAuthRequest {
  apiKey: string;
  email: string;
}
