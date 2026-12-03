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
import { MailService } from '../mail/mail.service.js';

@Injectable()
export class UserService {
  constructor(
    @InjectRepository(User) private userRepo: Repository<User>,
    @InjectRepository(Workspace) private workspaceRepo: Repository<Workspace>,
    private dataSource: DataSource, // 用于开启事务
    private mailService: MailService,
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

    let toAdd: string[] = [];
    let toRemove: string[] = [];

    // 3. 开启数据库事务
    return await this.dataSource.transaction(async (manager) => {
      // 3.1 查出该用户当前已有的部门记录
      const existingMembers = await manager.find(WorkspaceMember, {
        where: { userId },
      });
      const existingWorkspaceIds = existingMembers.map((m) => m.workspaceId);

      // 3.2 计算出需要“删除”和“新增”的部门
      toRemove = existingWorkspaceIds.filter(
        (id) => !newWorkspaceIds.includes(id),
      );
      toAdd = newWorkspaceIds.filter(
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

      // 4. 事务成功后，异步发送通知邮件（不阻塞接口响应）
      // if (user.email && (toAdd.length > 0 || toRemove.length > 0)) {
      //   void this.sendWorkspaceChangeEmail(user, toAdd, toRemove).catch((err) =>
      //     console.error(`发送部门变更通知邮件给 ${user.email} 失败:`, err),
      //   );
      // }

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

  // user.service.ts
  private async sendWorkspaceChangeEmail(
    user: User,
    toAddIds: string[],
    toRemoveIds: string[],
  ) {
    // 1. 查出新增和移除的部门名称
    const allWorkspaceIds = [...toAddIds, ...toRemoveIds];
    const workspaces = await this.workspaceRepo.find({
      where: { id: In(allWorkspaceIds) },
      select: {
        id: true,
        name: true,
      },
    });

    const getWorkspaceNames = (ids: string[]) =>
      ids.map((id) => {
        const ws = workspaces.find((w) => w.id === id);
        return ws ? ws.name : id;
      });

    const addedNames = getWorkspaceNames(toAddIds);
    const removedNames = getWorkspaceNames(toRemoveIds);

    // 2. 构建 HTML 邮件内容
    let changeHtml = '';
    if (addedNames.length > 0) {
      changeHtml += `<p style="color: #16a34a;">✅ <b>加入部门：</b>${addedNames.join('、')}</p>`;
    }
    if (removedNames.length > 0) {
      changeHtml += `<p style="color: #dc2626;">❌ <b>移出部门：</b>${removedNames.join('、')}</p>`;
    }

    const html = `
    <div style="font-family: sans-serif; padding: 20px; color: #333;">
      <h2>部门调整通知</h2>
      <p>您好，<b>${user.username}</b>！系统管理员已对您的部门归属进行了调整：</p>
      <div style="background: #f5f5f5; padding: 15px 20px; border-radius: 6px; margin: 20px 0;">
        ${changeHtml}
      </div>
      <p>请重新登录系统以获取最新的权限视图。</p>
      <p style="color: #999; font-size: 12px; margin-top: 30px;">此邮件为系统自动发送，请勿回复。</p>
    </div>
  `;

    // 3. 发送
    await this.mailService.sendMail(
      user.email || '',
      '【系统通知】您的部门归属已变更',
      html,
    );
  }
}
