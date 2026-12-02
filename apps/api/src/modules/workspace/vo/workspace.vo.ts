import { ApiProperty } from '@nestjs/swagger';
import type { WorkspaceVo as WorkspaceVoShared, AdminBrief } from '@my-rag-agent/shared';

class AdminBriefDto implements AdminBrief {
  @ApiProperty({ description: '用户 ID' })
  userId: number;

  @ApiProperty({ description: '用户名' })
  username: string;
}

export class WorkspaceVo implements WorkspaceVoShared {
  @ApiProperty({ description: '工作空间 ID' })
  id: string;

  @ApiProperty({ description: '部门名称' })
  name: string;

  @ApiProperty({ description: '空间类型：1-个人，2-团队' })
  type: number;

  @ApiProperty({ description: '部门描述' })
  description: string;

  @ApiProperty({ description: '负责人（ADMIN）简要列表', type: [AdminBriefDto] })
  admins: AdminBriefDto[];

  @ApiProperty({ description: '成员数量' })
  memberNum: number;

  @ApiProperty({ description: '知识库数量' })
  knowledgeNum: number;

  @ApiProperty({ description: '创建时间' })
  createdAt: string;

  @ApiProperty({ description: '更新时间' })
  updatedAt: string;
}
