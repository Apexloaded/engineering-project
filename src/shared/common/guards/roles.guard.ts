import { CanActivate, ExecutionContext, Injectable } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { ROLES_KEY } from '../decorators';
import { Role } from '@/generated/prisma/enums';
import { AuthUser } from '../../interfaces/auth-user.interface';

@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private reflector: Reflector) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const requiredRoles = this.reflector.getAllAndOverride<Role[]>(ROLES_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    console.log(requiredRoles);

    if (!requiredRoles) {
      return true;
    }

    const { user }: { user: AuthUser } = context.switchToHttp().getRequest();
    if (!user || !user.role) {
      return false;
    }

    // if (requiredRoles.includes('VENDOR')) {
    //   // Ensure vendor kyc is verified
    //   const vendor = await this.vendorService.findOne({
    //     userId: user.id,
    //     isActive: true,
    //     user: { suspended: false, isEmailVerified: true },
    //   });

    //   if (!vendor) {
    //     throw new UnauthorizedException('Unauthorized access');
    //   }

    //   const kycStatus = await this.kycService.isVendorKycVerified(vendor.id);
    //   if (!kycStatus.isKycComplete) {
    //     return false;
    //   }
    // }

    // SUPER_ADMIN has all the permissions that ADMIN has
    if (user.role === 'ADMIN' && requiredRoles.includes('ADMIN')) {
      return true;
    }

    return requiredRoles.includes(user.role);
  }
}
