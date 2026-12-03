import {
  Injectable,
  ForbiddenException,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { WorkspaceMember } from '../../entities/workspace-member.entity.js';
import { WorkspaceInvitation } from '../../entities/workspace-invitation.entity.js';
import { Workspace } from '../../entities/workspace.entity.js';
import { User } from '../../entities/user.entity.js';
import { DataSource, Repository } from 'typeorm';
import type {
  PageVo,
  WorkspaceMemberVo,
  WorkspaceType,
} from '@my-rag-agent/shared';
import { WORKSPACE_ROLE } from '@my-rag-agent/shared';
import { WorkspacePageDto } from './dto/workspace-page.dto.js';
import { WorkspaceCreateDto } from './dto/workspace-create.dto.js';
import { WorkspaceUpdateDto } from './dto/workspace-update.dto.js';
import { WorkspaceVo } from './vo/workspace.vo.js';
import { CommonPageDto } from '../../dto/commonPage.dto.js';

@Injectable()
export class WorkspaceService {
  constructor(
    @InjectRepository(WorkspaceMember)
    private memberRepository: Repository<WorkspaceMember>,
    @InjectRepository(Workspace)
    private workspaceRepository: Repository<Workspace>,
    @InjectRepository(User)
    private userRepository: Repository<User>,
    @InjectRepository(WorkspaceInvitation)
    private invitationRepository: Repository<WorkspaceInvitation>,
    private dataSource: DataSource,
  ) {}

  // 检查用户是否有权访问该工作空间
  async checkAccess(workspaceId: string, userId: number) {
    const member = await this.memberRepository.findOne({
      where: { workspaceId, userId },
    });
    if (!member) {
      throw new ForbiddenException('您不在该工作空间内，无权访问');
    }
    return member;
  }

  /**
   * 分页查询工作空间列表
   * @param dto 分页查询参数
   * @returns 工作空间列表分页结果
   */
  async page(dto: WorkspacePageDto): Promise<PageVo<WorkspaceVo>> {
    const { pageNum, pageSize, name, type } = dto;

    const qb = this.workspaceRepository
      .createQueryBuilder('ws')
      // 关联 Owner
      .leftJoinAndSelect('ws.owner', 'owner')
      // 关联出成员（带成员对应的 User，用于取 admin 用户名）
      .leftJoinAndSelect('ws.members', 'members')
      .leftJoinAndSelect('members.user', 'memberUser')
      .leftJoinAndSelect('ws.knowledgeBases', 'knowledgeBases')
      .orderBy('ws.createdAt', 'DESC')
      .where('ws.deletedAt IS NULL')
      .skip((pageNum - 1) * pageSize)
      .take(pageSize);

    if (name) {
      qb.andWhere('ws.name LIKE :name', { name: `%${name}%` });
    }
    if (type !== undefined && type !== null) {
      qb.andWhere('ws.type = :type', { type });
    }

    const [entities, total] = await qb.getManyAndCount();

    return {
      list: entities.map((entity: any) => this.toVo(entity)),
      total,
      havePrev: pageNum > 1,
      haveNext: total > pageNum * pageSize,
      pageNum,
      pageSize,
    };
  }

  /**
   * 创建工作空间
   * @param dto 创建参数
   * @param ownerUserId 创建者用户 ID，自动成为 Owner
   */
  async create(
    dto: WorkspaceCreateDto,
    ownerUserId: number,
  ): Promise<WorkspaceVo> {
    // 1. 去重处理：防止前端把 Owner 的 ID 也混在 adminIds 里
    const adminIds = [...new Set(dto.adminIds ?? [])].filter(
      (id) => id !== ownerUserId,
    );
    const allMemberIds = [ownerUserId, ...adminIds];

    // 2. 校验用户存在性
    const users = await this.userRepository
      .createQueryBuilder('u')
      .where('u.id IN (:...ids)', { ids: allMemberIds })
      .getMany();

    if (users.length !== allMemberIds.length) {
      throw new BadRequestException('部分管理员或拥有者用户不存在');
    }

    // 3. 开启事务
    return await this.dataSource.transaction(async (manager) => {
      // 3.1 创建并保存 Workspace
      const workspace = manager.create(Workspace, {
        name: dto.name,
        description: dto.description ?? null,
        type: dto.type,
        ownerId: ownerUserId,
      });
      const saved = await manager.save(Workspace, workspace);

      // 3.2 批量组装成员数据并一次性保存（性能优化）
      const membersToSave = [
        manager.create(WorkspaceMember, {
          workspaceId: saved.id,
          userId: ownerUserId,
          role: WORKSPACE_ROLE.OWNER,
        }),
        ...adminIds.map((adminId) =>
          manager.create(WorkspaceMember, {
            workspaceId: saved.id,
            userId: adminId,
            role: WORKSPACE_ROLE.ADMIN,
          }),
        ),
      ];
      await manager.save(WorkspaceMember, membersToSave);

      // 3.3 查回完整数据并处理 null 类型
      const full = await manager.findOne(Workspace, {
        where: { id: saved.id },
        relations: {
          owner: true,
          members: { user: true },
        },
      });

      if (!full) {
        throw new NotFoundException('创建后查询工作空间失败');
      }

      return this.toVo(full);
    });
  }

  /**
   * 删除工作空间
   * @param workspaceId 工作空间 ID
   */
  async remove(workspaceId: string): Promise<boolean> {
    // 删除工作空间
    const result = await this.workspaceRepository.softDelete({
      id: workspaceId,
    });
    if (result.affected === 0) {
      throw new NotFoundException('工作空间不存在');
    }
    return true;
  }

  /**
   * 更新工作空间
   */
  async update(
    workspaceId: string,
    dto: WorkspaceUpdateDto,
  ): Promise<WorkspaceVo> {
    const workspace = await this.workspaceRepository.findOne({
      where: { id: workspaceId },
    });
    if (!workspace) {
      throw new NotFoundException('工作空间不存在');
    }

    const updateData: Partial<Workspace> = {};
    if (dto.name !== undefined) updateData.name = dto.name;
    if (dto.description !== undefined)
      updateData.description = dto.description || null;
    if (dto.type !== undefined) updateData.type = dto.type as WorkspaceType;

    return await this.dataSource.transaction(async (manager) => {
      if (Object.keys(updateData).length > 0) {
        await manager.update(Workspace, workspaceId, updateData);
      }

      if (dto.adminIds !== undefined) {
        const dedupAdminIds = [...new Set(dto.adminIds)].filter(
          (id) => id !== workspace.ownerId,
        );

        if (dedupAdminIds.length > 0) {
          const count = await this.userRepository
            .createQueryBuilder('u')
            .where('u.id IN (:...ids)', { ids: dedupAdminIds })
            .getCount();
          if (count !== dedupAdminIds.length) {
            throw new BadRequestException('部分管理员用户不存在');
          }
        }

        await manager
          .createQueryBuilder()
          .delete()
          .from(WorkspaceMember)
          .where('workspace_id = :workspaceId AND role = :adminRole')
          .setParameters({
            workspaceId,
            adminRole: WORKSPACE_ROLE.ADMIN,
          })
          .execute();

        if (dedupAdminIds.length > 0) {
          await manager.save(
            WorkspaceMember,
            dedupAdminIds.map((uid) =>
              manager.create(WorkspaceMember, {
                workspaceId,
                userId: uid,
                role: WORKSPACE_ROLE.ADMIN,
              }),
            ),
          );
        }
      }

      const full = await manager.findOne(Workspace, {
        where: { id: workspaceId },
        relations: { owner: true, members: { user: true } },
      });
      if (!full) {
        throw new NotFoundException('更新后查询工作空间失败');
      }
      return this.toVo(full);
    });
  }

  /**
   * 获取部门成员
   */
  async members(
    workspaceId: string,
    dto: CommonPageDto,
  ): Promise<PageVo<WorkspaceMemberVo>> {
    const workspace = await this.workspaceRepository.findOne({
      where: { id: workspaceId },
    });
    if (!workspace) {
      throw new NotFoundException('工作空间不存在');
    }

    const { pageNum, pageSize } = dto;

    const [entities, total] = await this.memberRepository
      .createQueryBuilder('m')
      .leftJoinAndSelect('m.user', 'user')
      .where('m.workspace_id = :workspaceId', { workspaceId })
      .orderBy('m.role', 'ASC')
      .addOrderBy('m.createdAt', 'ASC')
      .skip((pageNum - 1) * pageSize)
      .take(pageSize)
      .getManyAndCount();

    return {
      list: entities.map((m) => ({
        id: m.id,
        userId: m.userId,
        username: m.user?.username ?? '',
        email: m.user?.email ?? '',
        role: m.role,
        createdAt: new Date(m.createdAt.toISOString()).toLocaleString('zh-CN'),
      })),
      total,
      havePrev: pageNum > 1,
      haveNext: total > pageNum * pageSize,
      pageNum,
      pageSize,
    };
  }

  /**
   * 移除部门成员
   */
  async removeMember(workspaceId: string, userId: number): Promise<boolean> {
    const workspace = await this.workspaceRepository.findOne({
      where: { id: workspaceId },
    });
    if (!workspace) {
      throw new NotFoundException('工作空间不存在');
    }
    if (workspace.ownerId === userId) {
      throw new BadRequestException('不能移除 Owner');
    }

    const result = await this.memberRepository.delete({
      workspaceId,
      userId,
    });
    if ((result.affected ?? 0) === 0) {
      throw new NotFoundException('该成员不在此部门中');
    }
    return true;
  }

  /**
   * 生成邀请码
   */
  private generateInviteCode(): string {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
    let code = 'INV-';
    for (let i = 0; i < 6; i++) {
      code += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return code;
  }

  /**
   * 创建邀请码
   */
  async createInvitation(
    workspaceId: string,
    dto: { expiresAt: string },
  ): Promise<{ code: string; expiresAt: string; role: number }> {
    const workspace = await this.workspaceRepository.findOne({
      where: { id: workspaceId },
    });
    if (!workspace) {
      throw new NotFoundException('工作空间不存在');
    }

    const expiresAt = new Date(dto.expiresAt);
    if (isNaN(expiresAt.getTime())) {
      throw new BadRequestException('过期时间格式错误');
    }
    if (expiresAt.getTime() <= Date.now()) {
      throw new BadRequestException('过期时间必须晚于当前时间');
    }

    let code: string;
    let retries = 0;
    do {
      code = this.generateInviteCode();
      const existing = await this.invitationRepository.findOne({
        where: { code },
      });
      if (!existing) break;
      retries++;
      if (retries > 5) {
        throw new BadRequestException('生成邀请码失败，请重试');
      }
    } while (true);

    await this.invitationRepository.save({
      workspaceId,
      code,
      role: WORKSPACE_ROLE.MEMBER,
      expiresAt,
    });

    return {
      code,
      expiresAt: expiresAt.toISOString(),
      role: WORKSPACE_ROLE.MEMBER,
    };
  }

  private toVo(entity: any): WorkspaceVo {
    const adminMembers = (entity.members ?? []).filter(
      (m: any) => m.role === WORKSPACE_ROLE.ADMIN,
    );
    const admins = adminMembers.map((m: any) => ({
      userId: m.userId,
      username: m.user?.username ?? '',
    }));

    return {
      id: entity.id,
      name: entity.name,
      type: entity.type,
      description: entity.description ?? '',
      admins,
      memberNum:
        (entity.members ?? []).length > 0
          ? (entity.members ?? []).length - 1
          : 0, // 减去 Owner
      knowledgeNum: (entity.knowledgeBases ?? []).length,
      createdAt: new Date(entity.createdAt.toISOString()).toLocaleString(
        'zh-CN',
      ),
      updatedAt: new Date(entity.updatedAt.toISOString()).toLocaleString(
        'zh-CN',
      ),
    };
  }
}
