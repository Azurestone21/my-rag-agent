// user.service.ts
import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository, In } from 'typeorm';
import { User } from '../../entities/user.entity.js';
import { Workspace } from '../../entities/workspace.entity.js';
import { WorkspaceMember } from '../../entities/workspace-member.entity.js';
import { UpdateStatusDto } from './dto/update-status.js';

@Injectable()
export class UserService {
  constructor(
    @InjectRepository(User) private userRepo: Repository<User>,
    @InjectRepository(WorkspaceMember)
    private memberRepo: Repository<WorkspaceMember>,
    @InjectRepository(Workspace) private workspaceRepo: Repository<Workspace>,
    private dataSource: DataSource, // 用于开启事务
  ) {}

  async syncUserWorkspaces(
    userId: number,
    newWorkspaceIds: string[],
  ): Promise<boolean> {
    // 1. 校验用户是否存在
    const user = await this.userRepo.findOneBy({ id: userId });
    if (!user) throw new NotFoundException('用户不存在');

    // 2. 校验传进来的部门 ID 是否都合法
    if (newWorkspaceIds.length > 0) {
      const validCount = await this.workspaceRepo.count({
        where: { id: In(newWorkspaceIds) },
      });
      if (validCount !== newWorkspaceIds.length) {
        throw new NotFoundException('包含无效的部门 ID');
      }
    }

    // 3. 开启数据库事务
    return await this.dataSource.transaction(async (manager) => {
      // 3.1 查出该用户当前已有的部门记录
      const existingMembers = await manager.find(WorkspaceMember, {
        where: { userId },
      });
      const existingWorkspaceIds = existingMembers.map((m) => m.workspaceId);

      // 3.2 计算出需要“删除”和“新增”的部门
      const toRemove = existingWorkspaceIds.filter(
        (id) => !newWorkspaceIds.includes(id),
      );
      const toAdd = newWorkspaceIds.filter(
        (id) => !existingWorkspaceIds.includes(id),
      );

      // 3.3 执行删除
      if (toRemove.length > 0) {
        await manager.delete(WorkspaceMember, {
          userId,
          workspaceId: In(toRemove),
        });
      }

      // 3.4 执行新增
      if (toAdd.length > 0) {
        const newMembers = toAdd.map((wsId) =>
          manager.create(WorkspaceMember, {
            userId,
            workspaceId: wsId,
            role: 3, // 默认加入都是普通成员
          }),
        );
        await manager.save(newMembers);
      }

      return true;
    });
  }

  async updateStatus(userId: number, dto: UpdateStatusDto): Promise<boolean> {
    // 校验用户是否存在
    const user = await this.userRepo.findOneBy({ id: userId });
    if (!user) throw new NotFoundException('用户不存在');
    if (user.role === 1) {
      throw new ForbiddenException('超级管理员账号不可被冻结');
    }
    if (user.status === dto.status) {
      return true;
    }

    await this.userRepo.update(userId, { status: dto.status });
    return true;
  }
}
