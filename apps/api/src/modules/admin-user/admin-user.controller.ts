import {
  Body,
  Controller,
  HttpCode,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { AdminUserService } from './admin-user.service.js';
import { AdminUserVo } from './vo/admin-user.vo.js';
import { CommonPageDto } from '../../dto/commonPage.dto.js';
import { PageVo } from '../../vo/page.vo.js';
import { UserService } from '../user/user.service.js';
import { JoinWorkspaceDto } from '../user/dto/join-workspace.dto.js';
import { SuperAdminGuard } from '../../guards/super-admin.guard.js';
import { UpdateStatusDto } from '../user/dto/update-status.js';
import { RequireWorkspace } from '../../decorators/RequireWorkspace.decorator.js';

interface AuthedRequest extends Request {
  user: {
    userId: number;
    username: string;
    role: number;
  };
}

@ApiTags('管理员-用户管理')
@Controller('admin/users')
@RequireWorkspace(false)
export class AdminUserController {
  constructor(
    private readonly service: AdminUserService,
    private readonly userService: UserService,
  ) {}

  @ApiOperation({ summary: '获取全平台用户列表' })
  @Post('page')
  @HttpCode(200)
  page(@Body() commonPage: CommonPageDto): Promise<PageVo<AdminUserVo>> {
    return this.service.page(commonPage);
  }

  @ApiOperation({ summary: '调整用户加入的部门' })
  @Post('join/workspaces')
  @HttpCode(200)
  addToWorkspace(@Body() dto: JoinWorkspaceDto): Promise<boolean> {
    return this.userService.syncUserWorkspaces(dto.userId, dto.workspaceIds);
  }

  @ApiOperation({ summary: '冻结用户' })
  @UseGuards(SuperAdminGuard)
  @Patch('update-status/:id')
  @HttpCode(200)
  updateStatus(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateStatusDto,
  ): Promise<boolean> {
    return this.userService.updateStatus(id, dto);
  }
}
