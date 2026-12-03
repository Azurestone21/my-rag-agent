// chat-history.controller.ts
import {
  Controller,
  Get,
  Param,
  Headers,
  UseGuards,
  ParseUUIDPipe,
  Query,
  Req,
} from '@nestjs/common';
import type { Request } from 'express';
import { ChatHistoryService } from './chat-history.service.js';
import { RequireWorkspace } from '../../decorators/RequireWorkspace.decorator.js';
import { ApiTags, ApiOperation } from '@nestjs/swagger';

@ApiTags('会话历史')
@Controller('chat-history/sessions')
export class ChatHistoryController {
  constructor(private readonly chatHistoryService: ChatHistoryService) {}

  // 获取列表 (你之前做的)
  @ApiOperation({ summary: '获取会话列表' })
  @RequireWorkspace(true)
  @Get('list')
  async getSessionList(
    @Query('pageNum') pageNum: number = 1,
    @Query('pageSize') pageSize: number = 20,
    @Req() req: Request,
  ) {
    return this.chatHistoryService.getSessionList(
      req.workspaceId!,
      Number(pageNum),
      Number(pageSize),
    );
  }

  // 获取单个会话详情
  @ApiOperation({ summary: '获取会话详情' })
  @RequireWorkspace(true) 
  @Get(':sessionId')
  async getSessionMessages(
    @Param('sessionId', ParseUUIDPipe) sessionId: string,
    @Req() req: Request,
  ) {
    return this.chatHistoryService.getSessionMessages(
      sessionId,
      req.workspaceId!,
    );
  }
}
