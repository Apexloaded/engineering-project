import { Inject, Injectable, UnauthorizedException } from '@nestjs/common';
import { catchError, firstValueFrom, map, throwError } from 'rxjs';
import { AxiosError, AxiosResponse } from 'axios';
import { KudaRequest } from '../common';
import { KudaAuthService } from './kuda-auth.serivce';
import { type Kuda, KUDA } from '../kuda.provider';
import { KudaHttpService } from './kuda-http.service';

@Injectable()
export class KudaClientService {
  private apiURL: string;
  private configId: string;

  constructor(
    @Inject(KUDA) private kuda: Kuda,
    private readonly kudaAuthService: KudaAuthService,
    private readonly http: KudaHttpService,
  ) {
    this.apiURL = this.kuda.config.apiUrl;
    this.configId = this.kuda.config.id;
  }

  async postApi<T>(payload: KudaRequest) {
    const cachedToken = await this.kudaAuthService.ensureValidToken();
    const { data } = await firstValueFrom(
      this.http.post<T>(this.apiURL, payload, cachedToken).pipe(
        map((response: AxiosResponse<T>) => response),
        catchError((error: AxiosError) => {
          console.log(error);
          if (error.response?.status == 401) {
            return throwError(
              () => new UnauthorizedException(error.response?.statusText),
            );
          }
          return throwError(() => error);
        }),
      ),
    );
    return { ...data, configId: this.configId };
  }
}
