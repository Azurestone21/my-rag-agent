import { ApiProperty } from '@nestjs/swagger';
import { CommonPageDto } from '../../../dto/commonPage.dto.js';

export class WorkspacePageDto extends CommonPageDto {
  @ApiProperty({ description: '部门名称（模糊搜索）', required: false })
  name?: string;

  @ApiProperty({ description: '空间类型：1-个人，2-团队', required: false })
  type?: number;
}
