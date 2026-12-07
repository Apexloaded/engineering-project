import { EnvService } from '@/config/env.service';
import { decrypt, encrypt } from '@/shared/common/utils';
import { Prisma, PrismaService } from '@/shared/database/prisma';
import { Inject, Injectable } from '@nestjs/common';
import { catchError, firstValueFrom, map, throwError } from 'rxjs';
import { AxiosResponse } from 'axios';
import { jwtDecode } from 'jwt-decode';

import { AuthSession, ExternalProvider } from '@/shared/database/prisma';
import { type Kuda, KUDA } from '../kuda.provider';
import { KudaHttpService } from './kuda-http.service';
import { CookieSessionAudience } from '@/providers/common';

@Injectable()
export class KudaAuthService {
  private apiURL: string;
  private apiKey: string;
  private apiEmail: string;
  private expirationBufferInSeconds = 3 * 60; // 3 mins buffer
  private defaultExpiration = 30 * 60; // 30 mins

  constructor(
    @Inject(KUDA) private kuda: Kuda,
    private readonly env: EnvService,
    private readonly prisma: PrismaService,
    private readonly http: KudaHttpService,
  ) {
    this.apiURL = this.kuda.config.apiUrl;
    this.apiEmail = this.kuda.config.authEmail;
    this.apiKey = this.kuda.config.apiKey;
  }

  public async authenticate(): Promise<string> {
    console.log(this.apiURL);
    console.log(this.apiEmail);
    console.log(this.apiKey);

    const authResponse = await firstValueFrom(
      this.http
        .auth(`${this.apiURL}/Account/GetToken`, {
          email: this.apiEmail,
          apiKey: this.apiKey,
        })
        .pipe(
          map((response: AxiosResponse) => response.data),
          catchError((error) => {
            console.log(error);
            return throwError(() => new Error(error));
          }),
        ),
    );

    const authToken = authResponse;
    const decodedToken = jwtDecode(authResponse) as { exp: number } | null;
    const encryptedToken = await encrypt(
      authToken,
      this.env.encryptionKey.key1,
    );
    const authData = {
      audience: CookieSessionAudience['kuda-aud'],
      accessToken: encryptedToken,
      expiresIn: decodedToken?.exp || this.defaultExpiration,
      tokenType: 'Bearer',
      scope: 'all',
      provider: ExternalProvider.KUDA,
    };

    await this.setAuthToken(authData);
    return authToken;
  }

  public async ensureValidToken(): Promise<string> {
    let { token, isExpired } = await this.verifyToken();
    if (!token || isExpired) {
      // Token not available or expired, authenticate and obtain a new token
      token = await this.authenticate();
    }
    return token;
  }

  private async verifyToken() {
    const [token, isExpired] = await Promise.all([
      this.getAuthToken(),
      this.isTokenExpired(),
    ]);
    return {
      token: token?.accessToken ?? undefined,
      isExpired,
    };
  }

  private async isTokenExpired(): Promise<boolean> {
    const token = await this.getAuthToken();
    if (!token) return true;

    const decodedToken = jwtDecode(token.accessToken) as { exp: number } | null;
    const currentTimeInSeconds = Math.floor(Date.now() / 1000);
    const expTime =
      (decodedToken?.exp ?? this.defaultExpiration) -
      this.expirationBufferInSeconds;
    const isExpired = expTime < currentTimeInSeconds;
    return isExpired;
  }

  private async getAuthToken(): Promise<AuthSession | null> {
    const value = await this.prisma.authSession.findUnique({
      where: {
        audience: CookieSessionAudience['kuda-aud'],
        provider: ExternalProvider.KUDA,
      },
    });

    if (value) {
      const decrytedToken = await decrypt(
        value.accessToken,
        this.env.encryptionKey.key1,
      );
      value.accessToken = decrytedToken;
    }

    return value;
  }

  private async setAuthToken(
    body: Prisma.AuthSessionCreateInput,
  ): Promise<AuthSession> {
    const filter = {
      audience: CookieSessionAudience['kuda-aud'],
      provider: ExternalProvider.KUDA,
    };
    return this.prisma.authSession.upsert({
      where: filter,
      create: {
        ...body,
      },
      update: {
        accessToken: body.accessToken,
        expiresIn: body.expiresIn,
      },
    });
  }

  private async deleteAuthToken(): Promise<void> {
    await this.prisma.authSession.delete({
      where: {
        audience: CookieSessionAudience['kuda-aud'],
        provider: ExternalProvider.KUDA,
      },
    });
  }
}
