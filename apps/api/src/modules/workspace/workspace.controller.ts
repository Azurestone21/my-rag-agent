import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  Patch,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import type { PageVo } from '@my-rag-agent/shared';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { WorkspaceService } from './workspace.service.js';
import { WorkspacePageDto } from './dto/workspace-page.dto.js';
import { CommonPageDto } from '../../dto/commonPage.dto.js';
import { WorkspaceCreateDto } from './dto/workspace-create.dto.js';
import { WorkspaceUpdateDto } from './dto/workspace-update.dto.js';
import { WorkspaceVo } from './vo/workspace.vo.js';
import { SuperAdminGuard } from '../../guards/super-admin.guard.js';
import { RequireWorkspace } from '../../decorators/RequireWorkspace.decorator.js';

interface AuthedRequest extends Request {
  user: { userId: number; username: string; role: number };
}

@ApiTags('工作空间管理')
@Controller('workspaces')
@RequireWorkspace(false)
export class WorkspaceController {
  constructor(private readonly service: WorkspaceService) {}

  @ApiOperation({ summary: '创建工作空间' })
  @UseGuards(SuperAdminGuard)
  @Post('create')
  @HttpCode(200)
  create(
    @Body() dto: WorkspaceCreateDto,
    @Req() req: AuthedRequest,
  ): Promise<WorkspaceVo> {
    return this.service.create(dto, req.user.userId);
  }

  @ApiOperation({ summary: '分页查询工作空间列表' })
  @Post('page')
  @HttpCode(200)
  page(@Body() dto: WorkspacePageDto): Promise<PageVo<WorkspaceVo>> {
    return this.service.page(dto);
  }

  @ApiOperation({ summary: '更新工作空间' })
  @UseGuards(SuperAdminGuard)
  @Patch(':workspaceId')
  @HttpCode(200)
  update(
    @Param('workspaceId') workspaceId: string,
    @Body() dto: WorkspaceUpdateDto,
  ): Promise<WorkspaceVo> {
    return this.service.update(workspaceId, dto);
  }

  @ApiOperation({ summary: '删除工作空间' })
  @UseGuards(SuperAdminGuard)
  @Delete('remove/:workspaceId')
  @HttpCode(200)
  remove(@Param('workspaceId') workspaceId: string): Promise<boolean> {
    return this.service.remove(workspaceId);
  }

  @ApiOperation({ summary: '分页查询部门成员列表' })
  @Post(':workspaceId/members')
  @HttpCode(200)
  members(
    @Param('workspaceId') workspaceId: string,
    @Body() dto: CommonPageDto,
  ) {
    return this.service.members(workspaceId, dto);
  }

  @ApiOperation({ summary: '移除部门成员' })
  @Delete(':workspaceId/members/:userId')
  @HttpCode(200)
  removeMember(
    @Param('workspaceId') workspaceId: string,
    @Param('userId') userId: string,
  ): Promise<boolean> {
    return this.service.removeMember(workspaceId, Number(userId));
  }

  @ApiOperation({ summary: '生成部门邀请码' })
  @Post(':workspaceId/invitations')
  @HttpCode(200)
  createInvitation(
    @Param('workspaceId') workspaceId: string,
    @Body() dto: { expiresAt: string },
  ) {
    return this.service.createInvitation(workspaceId, dto);
  }
}
