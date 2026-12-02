import { ApiProperty } from '@nestjs/swagger';
import {
  IsArray,
  IsInt,
  IsIn,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
} from 'class-validator';
import { WORKSPACE_TYPE, type WorkspaceType } from '@my-rag-agent/shared';

export class WorkspaceCreateDto {
  @ApiProperty({ description: '部门名称' })
  @IsNotEmpty({ message: '部门名称不能为空' })
  @IsString()
  @MaxLength(255)
  name: string;

  @ApiProperty({ description: '部门描述', required: false })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiProperty({
    description: '空间类型：1-个人，2-团队',
    enum: WORKSPACE_TYPE,
  })
  @IsNotEmpty()
  @IsInt()
  @IsIn([WORKSPACE_TYPE.PERSONAL, WORKSPACE_TYPE.TEAM])
  type: WorkspaceType;

  @ApiProperty({
    description: '管理员用户 ID 列表（创建者自动成为 Owner）',
    type: [Number],
    required: false,
  })
  @IsOptional()
  @IsArray()
  @IsInt({ each: true })
  adminIds?: number[];
}
