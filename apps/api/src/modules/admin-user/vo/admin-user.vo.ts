import {
  AdminUserVo as AdminUserVoShared,
  WorkspaceRole,
  type Role,
} from '@my-rag-agent/shared';
import { ApiProperty } from '@nestjs/swagger';

export class AdminUserVo implements AdminUserVoShared {
  @ApiProperty({ description: '用户ID' })
  id: number;

  @ApiProperty({ description: '用户名' })
  username: string;

  @ApiProperty({ description: '邮箱' })
  email: string;

  @ApiProperty({ description: '全局角色：1-超管，2-普通用户' })
  role: Role;

  @ApiProperty({ description: '用户状态：1-正常，2-冻结' })
  status: number;

  @ApiProperty({ description: '所属部门（工作空间）列表' })
  workspaces: {
    id: string;
    name: string;
    role: WorkspaceRole;
  }[];

  @ApiProperty({ description: '创建时间' })
  createdAt: string;

  // @ApiProperty({ description: '更新时间' })
  // updatedAt: string;
}
