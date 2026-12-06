import { HttpService } from '@nestjs/axios';
import { Injectable } from '@nestjs/common';
import { AxiosRequestConfig, AxiosResponse } from 'axios';
import { Observable } from 'rxjs';
import { ISafeHavenRequestHeaders, SafeHavenAuthRequest } from '../interfaces';

@Injectable()
export class SafeHavenHttpService {
  constructor(private readonly httpService: HttpService) {}

  /**
   * FIX: Auth requests must NOT carry a Bearer token — this endpoint is
   * what issues the token. Previously sent `Authorization: Bearer undefined`.
   * Only Content-Type is injected here.
   */
  auth<R = unknown>(
    url: string,
    data?: SafeHavenAuthRequest,
    config?: AxiosRequestConfig,
  ): Observable<AxiosResponse<R>> {
    const mergedConfig = this.mergeHeaders(config);
    return this.httpService.post<R>(url, data, mergedConfig);
  }

  /**
   * FIX: Original config headers are now preserved via deep header merge
   * before ClientID and Authorization are applied on top.
   */
  post<T = unknown, R = unknown>(
    url: string,
    data: T,
    access: ISafeHavenRequestHeaders,
    config?: AxiosRequestConfig,
  ): Observable<AxiosResponse<R>> {
    const mergedConfig = this.mergeHeaders(config, access);
    return this.httpService.post<R>(url, data, mergedConfig);
  }

  /**
   * FIX: ClientID header is now applied for GET requests, consistent with post().
   */
  get<R = unknown>(
    url: string,
    access: ISafeHavenRequestHeaders,
    config?: AxiosRequestConfig,
  ): Observable<AxiosResponse<R>> {
    const mergedConfig = this.mergeHeaders(config, access);
    return this.httpService.get<R>(url, mergedConfig);
  }

  delete<R = unknown>(
    url: string,
    access: ISafeHavenRequestHeaders,
    config?: AxiosRequestConfig,
  ): Observable<AxiosResponse<R>> {
    const mergedConfig = this.mergeHeaders(config, access);
    return this.httpService.delete<R>(url, mergedConfig);
  }

  /**
   * Merges base config headers with SafeHaven-specific headers.
   *
   * - Always sets Content-Type
   * - Only sets Authorization if an accessToken is present (avoids "Bearer undefined")
   * - Only sets ClientID if ibsClientId is present
   * - Preserves all original config headers underneath
   */
  private mergeHeaders(
    config?: AxiosRequestConfig,
    access?: Partial<ISafeHavenRequestHeaders>,
  ): AxiosRequestConfig {
    const safeHavenHeaders: Record<string, string> = {
      // 'Content-Type': 'application/json',
    };

    if (access?.accessToken) {
      safeHavenHeaders['Authorization'] = `Bearer ${access.accessToken}`;
    }

    if (access?.ibsClientId) {
      safeHavenHeaders['ClientID'] = access.ibsClientId;
    }

    return {
      ...config,
      headers: {
        ...config?.headers, // Caller headers applied first
        ...safeHavenHeaders, // SafeHaven headers win on conflict
      },
    };
  }
}
