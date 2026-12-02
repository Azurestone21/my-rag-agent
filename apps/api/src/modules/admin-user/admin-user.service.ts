import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User } from '../../entities/user.entity.js';
import { AdminUserVo } from './vo/admin-user.vo.js';
import { CommonPageDto } from '../../dto/commonPage.dto.js';
import { PageVo } from '../../vo/page.vo.js';
import { Roles } from '@my-rag-agent/shared';

@Injectable()
export class AdminUserService {
  constructor(
    @InjectRepository(User) private userRepository: Repository<User>,
  ) {}

  /** 获取全平台用户列表（含所属部门名称） */
  async page(dto: CommonPageDto): Promise<PageVo<AdminUserVo>> {
    const { pageNum, pageSize } = dto;
    const qb = await this.userRepository
      .createQueryBuilder('user')
      .leftJoinAndSelect('user.workspaceMembers', 'member')
      .leftJoinAndSelect('member.workspace', 'workspace')
      .where('user.role = :role', { role: Roles.User })
      .orderBy('user.createdAt', 'DESC')
      .skip((pageNum - 1) * pageSize)
      .take(pageSize);

    // if (keyword) {
    //   qb.andWhere('user.username LIKE :keyword', { keyword: `%${keyword}%` });
    // }

    const [users, total] = await qb.getManyAndCount();

    const list = users.map((user) => ({
      id: user.id,
      username: user.username,
      email: user.email ?? '',
      role: user.role, // 全局角色 (1: 超管, 2: 普通)
      status: user.status, // 用户状态 (1: 正常, 2: 冻结)
      createdAt: new Date(user.createdAt.toISOString()).toLocaleString('zh-CN'),
      workspaces: user.workspaceMembers
        .filter(
          (member) =>
            member.workspace !== null && member.workspace !== undefined,
        )
        .map((m) => ({
          id: m.workspace.id,
          name: m.workspace.name,
          role: m.role, // 在部门里的角色
        })),
    }));

    return {
      list,
      total,
      pageNum,
      pageSize,
      havePrev: pageNum > 1,
      haveNext: total > pageNum * pageSize,
    };
  }
}
