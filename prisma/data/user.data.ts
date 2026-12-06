import { UserCreateManyInput } from '../../src/generated/prisma/models';
import * as bcrypt from 'bcrypt';
import * as crypto from 'crypto';

const defaultPassword = '!Password123@';

/**
 * Seed data for users
 * Includes 2 admins and 2 regular users for testing and development
 */
export const users = async (): Promise<UserCreateManyInput[]> => {
  const password = await hashPassword(defaultPassword);

  return [
    // ✅ Admin users
    {
      email: 'admin1@example.com',
      phoneNumber: '+2349012345677',
      role: 'ADMIN',
      firstName: 'Admin',
      lastName: 'One',
      status: 'ACTIVE',
      isEmailVerified: true,
      isPhoneVerified: true,
      countryCode: 'NG',
      password,
    },
    {
      email: 'admin2@example.com',
      phoneNumber: '+2349023456781',
      role: 'ADMIN',
      firstName: 'Admin',
      lastName: 'Two',
      status: 'ACTIVE',
      isEmailVerified: true,
      isPhoneVerified: true,
      countryCode: 'NG',
      password,
    },

    // 👤 Regular users
    {
      email: 'user1@example.com',
      phoneNumber: '+2348034567892',
      role: 'USER',
      firstName: 'John',
      lastName: 'Doe',
      status: 'ACTIVE',
      isEmailVerified: true,
      isPhoneVerified: true,
      countryCode: 'NG',
      password,
    },
    {
      email: 'user2@example.com',
      phoneNumber: '+2348045678902',
      role: 'USER',
      firstName: 'Jane',
      lastName: 'Smith',
      status: 'ACTIVE',
      isEmailVerified: false,
      isPhoneVerified: true,
      countryCode: 'NG',
      password,
    },
  ];
};

function hashTokenInput(token: string): string {
  return crypto.createHash('sha256').update(token).digest('hex');
}

async function hashPassword(password: string): Promise<string> {
  const digest = hashTokenInput(password);
  return bcrypt.hash(digest, 12);
}
