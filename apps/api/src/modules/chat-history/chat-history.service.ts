// chat-history.service.ts
import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ChatHistories } from '../../entities/chat-histories.entity.js';
import { CHAT_ROLE } from '@my-rag-agent/shared';

@Injectable()
export class ChatHistoryService {
  constructor(
    @InjectRepository(ChatHistories)
    private readonly historyRepo: Repository<ChatHistories>,
  ) {}

  /**
   * 获取会话列表
   * @param workspaceId 工作空间 ID
   * @param pageNum 页码
   * @param pageSize 每页数量
   * @returns 会话列表
   */
  async getSessionList(workspaceId: string, pageNum: number, pageSize: number) {
    // 1. 使用 QueryBuilder 进行分组查询
    const qb = this.historyRepo
      .createQueryBuilder('history')
      // 按 sessionId 分组
      .select('history.sessionId', 'sessionId')
      // 获取会话最后更新时间（作为排序依据）
      .addSelect('MAX(history.createdAt)', 'updatedAt')
      // 获取会话标题：通过子查询找到该 session 下第一条 user 消息
      .addSelect((subQuery) => {
        return subQuery
          .select('title.content')
          .from(ChatHistories, 'title')
          .where('title.sessionId = history.sessionId')
          .andWhere("title.role = :role", { role: CHAT_ROLE.USER })
          .orderBy('title.createdAt', 'ASC')
          .limit(1);
      }, 'title')
      // 数据隔离：只能看当前工作空间的记录
      .where('history.workspaceId = :workspaceId', { workspaceId })
      .groupBy('history.sessionId')
      .orderBy('MAX(history.createdAt)', 'DESC') // 最新的排前面
      .offset((pageNum - 1) * pageSize)
      .limit(pageSize);

    // 2. 获取列表数据
    const list = await qb.getRawMany();

    // 3. 获取总条数（不同 sessionId 的总数量）
    const total = await this.historyRepo
      .createQueryBuilder('history')
      .select('COUNT(DISTINCT history.sessionId)', 'count')
      .where('history.workspaceId = :workspaceId', { workspaceId })
      .getRawOne()
      .then(res => Number(res.count));

    return {
      list: list.map(item => ({
        sessionId: item.sessionId,
        title: item.title || '新对话', // 如果查不到标题，兜底叫“新对话”
        updatedAt: item.updatedAt,
      })),
      total,
      pageNum,
      pageSize,
      havePrev: pageNum > 1,
      haveNext: total > pageNum * pageSize,
    };
  }

  
  /**
   * 获取单个会话的聊天记录
   * @param sessionId 会话 ID
   * @param workspaceId 当前工作空间 ID（用于数据隔离）
   */
  async getSessionMessages(sessionId: string, workspaceId: string) {
    const messages = await this.historyRepo.find({
      where: { 
        sessionId, 
        workspaceId // 必须校验属于当前空间，防止越权
      },
      order: { 
        createdAt: 'ASC' // 按时间正序，保证对话前后逻辑
      },
    });

    if (messages.length === 0) {
      throw new NotFoundException('未找到该会话的聊天记录');
    }

    // 格式化返回给前端（剔除不必要的敏感字段或大对象）
    return messages.map(msg => ({
      id: msg.id,
      role: msg.role,
      content: msg.content,
      createdAt: msg.createdAt,
    }));
  }
}