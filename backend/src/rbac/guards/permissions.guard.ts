import { Injectable, CanActivate, ExecutionContext, ForbiddenException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { PERMISSION_KEY, RequiredPermission } from '../decorators/permissions.decorator';
import { RbacService } from '../rbac.service';

@Injectable()
export class PermissionsGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly rbacService: RbacService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const required = this.reflector.getAllAndOverride<RequiredPermission>(PERMISSION_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    if (!required) {
      return true; // No explicit permission required
    }

    const req = context.switchToHttp().getRequest();
    const user = req.user;

    if (!user || !user.id) {
      throw new ForbiddenException('Authentication required for protected resource');
    }

    const check = await this.rbacService.checkPermission({
      userId: user.id,
      module: required.module,
      action: required.action,
    });

    if (!check.allowed) {
      throw new ForbiddenException(
        `Access Denied: You lack required permission '${required.module}:${required.action}' to perform this operation`,
      );
    }

    return true;
  }
}
