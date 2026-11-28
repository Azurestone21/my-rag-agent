import { Injectable, CanActivate, ExecutionContext, UnauthorizedException } from '@nestjs/common';
import { ServiceCallService } from '../modules/service-call/service-call.service.js';

@Injectable()
export class ApiKeyGuard implements CanActivate {
  constructor(private readonly serviceCallService: ServiceCallService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest();
    const authHeader = request.headers['authorization'];

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      throw new UnauthorizedException('缺少 API Key');
    }

    const apiKey = authHeader.split(' ')[1];

    // 1. 用 API Key 去数据库查对应的服务配置
    const serviceCall = await this.serviceCallService.findEntityByApiKey(apiKey);
    if (!serviceCall) {
      throw new UnauthorizedException('无效的 API Key');
    }

    // 2. 将查出来的 workspaceId 和 knowledgeBaseId 挂载到 request 上
    // 这样后续的 Controller 直接拿来用就行了，完全不需要前端传
    request.workspaceId = serviceCall.workspaceId;
    request.knowledgeBaseId = serviceCall.knowledgeBaseId; 
    request.serviceCallConfig = serviceCall; // 包含 topK 等配置

    return true;
  }
}