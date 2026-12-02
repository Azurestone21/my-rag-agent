import {
  BadRequestException,
  ConflictException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { User } from '../../entities/user.entity.js';
import { Repository } from 'typeorm';
import { JwtService } from '@nestjs/jwt';
import { RegisterDto } from './dto/register.dto.js';
import { LoginDto } from './dto/login.dto.js';
import * as bcrypt from 'bcrypt';
import { Roles } from '@my-rag-agent/shared';
import { WorkspaceMember } from '../../entities/workspace-member.entity.js';
import { WorkspaceInvitation } from '../../entities/workspace-invitation.entity.js';
import { Workspace } from '../../entities/workspace.entity.js';
import { LoginVo } from './vo/login.vo.js';

@Injectable()
export class AuthService {
  constructor(
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
    @InjectRepository(Workspace)
    private readonly workspaceRepository: Repository<Workspace>,
    @InjectRepository(WorkspaceMember)
    private readonly workspaceMemberRepository: Repository<WorkspaceMember>,
    @InjectRepository(WorkspaceInvitation)
    private readonly invitationRepository: Repository<WorkspaceInvitation>,
    private readonly jwtService: JwtService,
  ) {}

  // 登录
  async login(loginDto: LoginDto): Promise<LoginVo> {
    // 判断用户名是否存在
    const user = await this.userRepository.findOne({
      where: {
        username: loginDto.username,
      },
    });
    if (!user) {
      throw new UnauthorizedException('用户名或密码错误');
    }
    // 验证密码
    const isPasswordValid = await bcrypt.compare(
      loginDto.password,
      user.password,
    );
    if (!isPasswordValid) {
      throw new UnauthorizedException('用户名或密码错误');
    }
    // 判断用户是否被冻结
    if (user.status === 2) {
      throw new UnauthorizedException('您的账号已被冻结，请联系管理员');
    }
    // 查询用户所有工作空间
    const members = await this.workspaceMemberRepository.find({
      where: { userId: user.id },
      relations: {
        workspace: true,
      },
    });
    // 生成 JWT
    const payload = {
      userId: user.id,
      username: user.username,
      role: user.role,
    };
    const accessToken = await this.jwtService.signAsync(payload);
    // 返回 JWT
    return {
      userId: user.id,
      username: user.username,
      role: user.role,
      token: accessToken,
      workspaces: members.map((m) => ({
        id: m.workspace.id,
        name: m.workspace.name,
        type: m.workspace.type,
        role: m.role, // 用户在这个空间里的角色
      })),
    };
  }

  // 注册
  async register(
    registerDto: RegisterDto,
  ): Promise<{ userId: number; username: string }> {
    const { username, email, password, confirmPassword, inviteCode } =
      registerDto;
    // 判断密码是否一致
    if (password !== confirmPassword) {
      throw new BadRequestException('两次密码不一致');
    }

    const existingUsername = await this.userRepository.findOne({
      where: { username },
    });
    if (existingUsername) {
      throw new ConflictException('用户名已存在');
    }

    const existingEmail = await this.userRepository.findOne({
      where: { email },
    });
    if (existingEmail) {
      throw new ConflictException('邮箱已被注册');
    }

    const invitation = await this.invitationRepository.findOne({
      where: { code: inviteCode },
    });
    if (!invitation) {
      throw new BadRequestException('邀请码无效');
    }
    if (invitation.expiresAt.getTime() <= Date.now()) {
      throw new BadRequestException('邀请码已过期');
    }

    const workspace = await this.workspaceRepository.findOne({
      where: { id: invitation.workspaceId },
    });
    if (!workspace) {
      throw new BadRequestException('邀请码对应的工作空间不存在');
    }

    // 生成密码Hash
    const salt = await bcrypt.genSalt();
    const hashedPassword = await bcrypt.hash(password, salt);
    const newUser = await this.userRepository.create({
      username,
      email,
      password: hashedPassword,
      role: Roles.User,
    });
    const savedUser = await this.userRepository.save(newUser);

    // 把他加进成员表
    await this.workspaceMemberRepository.save({
      workspaceId: invitation.workspaceId,
      userId: savedUser.id,
      role: invitation.role,
    });

    return {
      userId: savedUser.id,
      username,
    };
  }
}
