import { HttpService } from '@nestjs/axios';
import { Injectable } from '@nestjs/common';
import { AxiosRequestConfig, AxiosResponse } from 'axios';
import { Observable } from 'rxjs';
import { KudaAuthRequest, KudaRequest } from '../common';

@Injectable()
export class KudaHttpService {
  constructor(private readonly httpService: HttpService) {}

  auth(
    url: string,
    data?: KudaAuthRequest,
    config?: AxiosRequestConfig,
  ): Observable<AxiosResponse<any>> {
    config = this.addAuthorizationHeader(config);
    return this.httpService.post(url, data, config);
  }

  post<T>(
    url: string,
    data: KudaRequest,
    accessToken: string,
    config?: AxiosRequestConfig,
  ): Observable<AxiosResponse<T>> {
    config = this.addAuthorizationHeader(config, accessToken);
    return this.httpService.post<T>(url, data, config);
  }

  get(
    url: string,
    accessToken: string,
    config?: AxiosRequestConfig,
  ): Observable<AxiosResponse<any>> {
    config = this.addAuthorizationHeader(config, accessToken);
    return this.httpService.get(url, config);
  }

  private addAuthorizationHeader(
    config?: AxiosRequestConfig,
    accessToken?: string,
  ): AxiosRequestConfig {
    return {
      ...config,
      headers: {
        ...config?.headers,
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
    };
  }
}
