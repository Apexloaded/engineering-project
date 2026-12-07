import { Inject, Injectable, UnauthorizedException } from '@nestjs/common';
import { catchError, firstValueFrom, map, throwError } from 'rxjs';
import { AxiosError, AxiosResponse } from 'axios';
import { SafeHavenAuthService } from './safe-haven-auth.serivce';
import { SAFE_HAVEN, type SafeHavenConfig } from '../safe-haven.provider';
import { SafeHavenHttpService } from './safe-haven-http.service';
import { PrismaService } from '@/shared/database/prisma';
import { BankAccountPurpose, BankApiProvider } from '@/generated/prisma/enums';

@Injectable()
export class SafeHavenClientService {
  private apiURL: string;
  private configId: string;

  constructor(
    @Inject(SAFE_HAVEN) private readonly safeHaven: SafeHavenConfig,
    private readonly safeHavenAuthService: SafeHavenAuthService,
    private readonly http: SafeHavenHttpService,
    private readonly prisma: PrismaService,
  ) {
    this.apiURL = this.safeHaven.config.apiUrl;
    this.configId = this.safeHaven.config.id;
  }

  async postApi<T, Res = any>(endpoint: string, payload: T) {
    const access = await this.safeHavenAuthService.validateAndGetToken();
    const { data } = await firstValueFrom(
      this.http.post<T>(`${this.apiURL}/${endpoint}`, payload, access).pipe(
        map((response) => response as AxiosResponse<Res>),
        catchError((error: AxiosError) => {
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

  async getApi<Res = unknown>(endpoint: string) {
    const access = await this.safeHavenAuthService.validateAndGetToken();
    console.log(access);
    const { data } = await firstValueFrom(
      this.http.get<Res>(`${this.apiURL}/${endpoint}`, access).pipe(
        map((response: AxiosResponse<Res>) => response),
        catchError((error: AxiosError) => {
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

  async getDebitBankAccount(purpose: BankAccountPurpose) {
    const bank = await this.prisma.bankAccount.findFirst({
      where: {
        environment: this.safeHaven.config.environment,
        isActive: true,
        provider: { provider: BankApiProvider.SAFE_HAVEN },
        purpose,
        isDefault: true,
      },
    });
    return bank;
  }
}
