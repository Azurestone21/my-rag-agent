import { ApiProperty } from '@nestjs/swagger';
import { IsEmail, IsNotEmpty, IsString, MinLength, MaxLength } from 'class-validator';
import { RegisterDto as RegisterDtoShared } from '@my-rag-agent/shared';
export class RegisterDto implements RegisterDtoShared {
  @ApiProperty({ description: '用户名' })
  @IsNotEmpty()
  @IsString()
  @MinLength(1)
  @MaxLength(20)
  username: string;

  @ApiProperty({ description: '邮箱' })
  @IsNotEmpty()
  @IsEmail({}, { message: '邮箱格式不正确' })
  email: string;

  @ApiProperty({ description: '密码' })
  @IsNotEmpty()
  @IsString()
  @MinLength(6)
  @MaxLength(20)
  password: string;

  @ApiProperty({ description: '确认密码' })
  @IsNotEmpty()
  @IsString()
  @MinLength(6)
  @MaxLength(20)
  confirmPassword: string;

  @ApiProperty({ description: '邀请码' })
  @IsNotEmpty()
  @IsString()
  @MaxLength(50)
  inviteCode: string;
}
