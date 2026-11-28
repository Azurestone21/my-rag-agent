import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
  Post,
  Query,
  Req,
  Res,
  UseGuards,
} from '@nestjs/common';
import type { Request, Response } from 'express';
import { ChatDto } from '../chat/dto/chat.dto.js';
import { ChatService } from '../chat/chat.service.js';
import { CreateServiceCallDto } from './dto/create-service-call.dto.js';
import { StreamMessageDto } from './dto/stream-message.dto.js';
import { ServiceCallService } from './service-call.service.js';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { ServiceCallVo } from './vo/service-call.vo.js';
import { RequireWorkspace } from '../../decorators/RequireWorkspace.decorator.js';
import { ApiKeyGuard } from '../../guards/api-key.guard.js';
import { SkipAuth } from '../../decorators/skipAuth.decorator.js';

interface ApiKeyRequest extends Request {
  knowledgeBaseId: string;
  workspaceId: string;
  serviceCallConfig: ServiceCallVo;
}

@ApiTags('服务调用')
@Controller('service-calls')
export class ServiceCallController {
  constructor(
    private readonly service: ServiceCallService,
    private readonly chat: ChatService,
  ) {}

  @ApiOperation({ summary: '创建服务调用' })
  @RequireWorkspace(true)
  @Post()
  create(
    @Body() dto: CreateServiceCallDto,
    @Req() req: Request,
  ): Promise<ServiceCallVo> {
    return this.service.create(dto, req);
  }

  @ApiOperation({ summary: '获取所有服务调用' })
  @Get()
  findAll(
    @Query('knowledgeBaseId') knowledgeBaseId?: string,
  ): Promise<ServiceCallVo[]> {
    return this.service.findAll(knowledgeBaseId);
  }

  @ApiOperation({ summary: '获取服务调用详情' })
  @Get(':id')
  findOne(@Param('id', ParseUUIDPipe) id: string): Promise<ServiceCallVo> {
    return this.service.findOne(id);
  }

  @ApiOperation({ summary: '删除服务调用' })
  @Delete(':id')
  remove(@Param('id', ParseUUIDPipe) id: string): Promise<boolean> {
    return this.service.remove(id);
  }

  @ApiOperation({ summary: '服务调用流' })
  @SkipAuth(true)
  @UseGuards(ApiKeyGuard)
  @Post(':id/chat/stream')
  async stream(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() body: StreamMessageDto,
    @Res() res: Response,
    @Req() req: ApiKeyRequest,
  ): Promise<void> {
    if (!req.serviceCallConfig || req.serviceCallConfig.id !== id) {
      res.status(401).json({ message: '无效的 API Key' });
      return;
    }

    const dto = new ChatDto();
    dto.sessionId = body.sessionId;
    dto.workspaceId = req.workspaceId;
    dto.knowledgeBaseId = req.knowledgeBaseId;
    dto.query = body.message;
    dto.topK = req.serviceCallConfig.topK;
    await this.chat.stream(dto, res);
  }
}
