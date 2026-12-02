import { Roles } from '@my-rag-agent/shared';
import {
  Injectable,
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  UnauthorizedException,
} from '@nestjs/common';

@Injectable()
export class SuperAdminGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest();
    const user = request.user;

    // 1. 如果连 user 都没有，说明 AuthGuard 没执行，或者用户没登录
    if (!user) {
      throw new UnauthorizedException('未登录或 Token 无效');
    }

    // 2. 校验全局角色，1 代表超级管理员
    // 注意：这里假设你 JWT 解析出的 user 对象里有 role 字段
    if (user.role !== Roles.Admin) {
      throw new ForbiddenException('权限不足，仅限超级管理员操作');
    }

    return true;
  }
}
