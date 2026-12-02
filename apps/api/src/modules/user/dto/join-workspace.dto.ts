import { IsArray, IsNotEmpty, IsUUID } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class JoinWorkspaceDto {
  @ApiProperty({ description: '用户 ID' })
  @IsNotEmpty()
  userId: number;

  @ApiProperty({ description: '目标工作空间 ID' })
  @IsArray()
  @IsUUID('4', { each: true }) // 校验数组里每个元素都是 UUID
  workspaceIds: string[];
}
