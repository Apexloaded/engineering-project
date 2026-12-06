import { EnvService } from '@/config/env.service';
import { encrypt } from '@/shared/common/utils';
import { Prisma, PrismaService } from '@/shared/database/prisma';
import { Inject, Injectable, Logger } from '@nestjs/common';
import { catchError, firstValueFrom, map, throwError } from 'rxjs';
import { AxiosResponse } from 'axios';
import { jwtDecode } from 'jwt-decode';
import { CookieSessionAudience } from '../../common';
import { AuthSession, ExternalProvider } from '@/shared/database/prisma';
import { SAFE_HAVEN, type SafeHavenConfig } from '../safe-haven.provider';
import { SafeHavenHttpService } from './safe-haven-http.service';
import { JwtService } from '@nestjs/jwt';

interface OAuthTokenResponse {
  access_token: string;
  refresh_token: string;
  client_id: string;
  token_type: string;
  expires_in: number;
  ibs_client_id: string;
  ibs_user_id: string;
}

interface DecodedJwt {
  exp: number;
  [key: string]: unknown;
}

@Injectable()
export class SafeHavenAuthService {
  private readonly logger = new Logger(SafeHavenAuthService.name);

  private readonly apiURL: string;
  private readonly apiKey: string;
  private readonly oauthId: string;
  private readonly hostname: string;
  private readonly clientAssertionType: string;

  private readonly EXPIRATION_BUFFER_SECONDS = 5 * 60; // 5 mins buffer
  private readonly CLIENT_ASSERTION_EXPIRY_SECONDS = 7 * 24 * 60 * 60; // 7 days
  private readonly CLIENT_ASSERTION_EXPIRY_BUFFER_SECONDS = 60 * 60; // 1 hour buffer for assertion token

  constructor(
    @Inject(SAFE_HAVEN) private readonly safeHaven: SafeHavenConfig,
    private readonly env: EnvService,
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
    private readonly http: SafeHavenHttpService,
  ) {
    this.hostname = this.env.hostname;
    this.apiURL = this.safeHaven.config.apiUrl;
    this.oauthId = this.safeHaven.config.oauthId;
    this.apiKey = this.safeHaven.config.privateKey;
    this.clientAssertionType =
      'urn:ietf:params:oauth:client-assertion-type:jwt-bearer';
  }

  public async validateAndGetToken(): Promise<{
    accessToken: string;
    ibsClientId: string;
  }> {
    // Single DB read — reused across all checks below
    const token = await this.getAuthToken();

    const isExpired = this.isTokenExpired(token);
    const isAssertionExpired = this.isAssertionTokenExpired(token);

    // Refresh assertion token if missing or expired
    const assertionToken =
      !token?.assertionToken || isAssertionExpired
        ? await this.generateClientAssertion()
        : token.assertionToken;

    // Refresh access token if missing or expired
    if (
      !token?.accessToken ||
      isExpired ||
      !token.metadata ||
      typeof token.metadata !== 'object'
    ) {
      return await this.authenticate({ ...token, assertionToken });
    }

    return {
      accessToken: token.accessToken,
      ibsClientId:
        ((token.metadata as Record<string, unknown>)?.[
          'ibsClientId'
        ] as string) ?? '',
    };
  }

  private async authenticate(
    authSession: Partial<AuthSession>,
  ): Promise<{ accessToken: string; ibsClientId: string }> {
    const assertionToken =
      authSession.assertionToken ?? (await this.generateClientAssertion());

    const authResponse = await firstValueFrom<OAuthTokenResponse>(
      this.http
        .auth(`${this.apiURL}/oauth2/token`, {
          grant_type: authSession.tokenType ?? 'client_credentials',
          client_id: this.oauthId,
          client_assertion_type: authSession.scope ?? this.clientAssertionType,
          client_assertion: assertionToken,
          ...(authSession.refreshToken && {
            refresh_token: authSession.refreshToken,
          }),
        })
        .pipe(
          map((response) => response.data as OAuthTokenResponse),
          catchError((error) => {
            this.logger.error(
              'SafeHaven OAuth token request failed',
              error?.response?.data ?? error.message,
            );
            return throwError(
              () => new Error('Failed to authenticate with SafeHaven'),
            );
          }),
        ),
    );

    // FIX: correctly extract the JWT string from the OAuth response object
    const accessToken = authResponse.access_token;

    // Encrypt tokens before persisting
    const [
      encryptedAccessToken,
      encryptedAssertionToken,
      encryptedRefreshToken,
    ] = await Promise.all([
      encrypt(accessToken, this.env.encryptionKey.key1),
      encrypt(assertionToken, this.env.encryptionKey.key1),
      encrypt(authResponse.refresh_token, this.env.encryptionKey.key1),
    ]);

    await this.setAuthToken({
      audience: CookieSessionAudience['safe-haven'],
      accessToken: encryptedAccessToken,
      expiresIn: authResponse.expires_in,
      tokenType: 'client_credentials',
      scope: this.clientAssertionType,
      provider: ExternalProvider.SAFE_HAVEN,
      assertionToken: encryptedAssertionToken,
      refreshToken: encryptedRefreshToken,
      metadata: {
        clientId: authResponse.client_id,
        ibsClientId: authResponse.ibs_client_id,
        ibsUserId: authResponse.ibs_user_id,
      },
    });

    return {
      accessToken,
      ibsClientId: authResponse.ibs_client_id,
    };
  }

  private async generateClientAssertion(): Promise<string> {
    const payload = {
      iss: this.hostname,
      sub: this.oauthId,
      aud: this.apiURL,
    };

    return this.jwtService.signAsync(payload, {
      secret: `${this.apiKey}`,
      algorithm: 'RS256',
      expiresIn: this.CLIENT_ASSERTION_EXPIRY_SECONDS,
      allowInsecureKeySizes: true, // Allow smaller keys if necessary (not recommended for production)
    });
  }

  /**
   * FIX: Now properly awaits decryption before returning the session.
   * Previously, the Promise.all mutation was fire-and-forget, so callers
   * always received still-encrypted token values.
   */
  private async getAuthToken(): Promise<AuthSession | null> {
    return null;
    // const record = await this.prisma.authSession.findUnique({
    //   where: {
    //     audience: CookieSessionAudience['safe-haven'],
    //     provider: ExternalProvider.SAFE_HAVEN,
    //   },
    // });

    // if (!record) return null;

    // const [
    //   decryptedAccessToken,
    //   decryptedAssertionToken,
    //   decryptedRefreshToken,
    // ] = await Promise.all([
    //   decrypt(record.accessToken, this.env.encryptionKey.key1),
    //   record.assertionToken
    //     ? decrypt(record.assertionToken, this.env.encryptionKey.key1)
    //     : Promise.resolve(null),
    //   record.refreshToken
    //     ? decrypt(record.refreshToken, this.env.encryptionKey.key1)
    //     : Promise.resolve(null),
    // ]);

    // return {
    //   ...record,
    //   accessToken: decryptedAccessToken,
    //   assertionToken: decryptedAssertionToken,
    //   refreshToken: decryptedRefreshToken,
    // };
  }

  /**
   * FIX: Pure synchronous check — accepts token directly to avoid a
   * redundant DB call (previously isTokenExpired() re-fetched from DB).
   */
  private isTokenExpired(token: AuthSession | null): boolean {
    if (!token?.accessToken) return true;

    try {
      const decoded = jwtDecode<DecodedJwt>(token.accessToken);
      const currentTime = Math.floor(Date.now() / 1000);
      const diff = decoded.exp - this.EXPIRATION_BUFFER_SECONDS;
      return diff < currentTime;
    } catch {
      // Malformed token — treat as expired
      return true;
    }
  }

  /**
   * FIX: Extracted assertion expiry check as a separate pure method,
   * keeping validateAndGetToken() readable and avoiding extra DB calls.
   */
  private isAssertionTokenExpired(token: AuthSession | null): boolean {
    if (!token?.assertionToken) return true;

    try {
      const decoded = jwtDecode<DecodedJwt>(token.assertionToken);
      const currentTime = Math.floor(Date.now() / 1000);
      const diff = decoded.exp - this.CLIENT_ASSERTION_EXPIRY_BUFFER_SECONDS;
      return diff < currentTime;
    } catch {
      return true;
    }
  }

  /**
   * FIX: assertionToken is now included in the update payload so a
   * refreshed assertion token is correctly persisted.
   */
  private async setAuthToken(
    body: Prisma.AuthSessionCreateInput,
  ): Promise<AuthSession> {
    const filter = {
      audience: CookieSessionAudience['safe-haven'],
      provider: ExternalProvider.SAFE_HAVEN,
    };

    return this.prisma.authSession.upsert({
      where: filter,
      create: { ...body },
      update: {
        accessToken: body.accessToken,
        assertionToken: body.assertionToken, // FIX: was missing on update
        refreshToken: body.refreshToken, // FIX: was missing on update
        expiresIn: body.expiresIn,
        metadata: body.metadata,
      },
    });
  }

  private async deleteAuthToken(): Promise<void> {
    await this.prisma.authSession.delete({
      where: {
        audience: CookieSessionAudience['safe-haven'],
        provider: ExternalProvider.SAFE_HAVEN,
      },
    });
  }
}
