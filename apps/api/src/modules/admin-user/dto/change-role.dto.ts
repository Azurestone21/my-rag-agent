import { IsInt, IsIn, IsNotEmpty } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import { Roles } from '@my-rag-agent/shared';

export class ChangeRoleDto {
  @ApiProperty({ description: '新的全局角色', enum: Roles })
  @IsNotEmpty()
  @IsInt()
  @IsIn([Roles.Admin, Roles.User], { message: '角色值无效' })
  role: number;
}
