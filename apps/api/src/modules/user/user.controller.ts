import { Controller } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { UserService } from './user.service.js';

@ApiTags('用户管理')
@Controller('users')
export class UserController {
  constructor(private readonly service: UserService) {}
}
