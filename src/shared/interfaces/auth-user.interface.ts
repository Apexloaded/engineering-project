import { Platform, Role } from '@/generated/prisma/enums';

export interface AuthUser {
  id: string;
  email?: string | null;
  deviceFingerprint: string;
  phoneNumber?: string | null;
  username?: string | null;
  name?: string;
  platformUserId: string;
  platform: Platform;
  role: Role;
}

export interface ChannelAuthUser {
  platform: Platform;
  externalUserId: string;
  externalUsername?: string;
}
