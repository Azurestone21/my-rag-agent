import { BadRequestException, Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ChatOpenAI } from '@langchain/openai';
import type { Response, Request } from 'express';
import { SearchService } from '../search/search.service.js';
import { ChatDto, ChatHistoryItem } from './dto/chat.dto.js';
import { SearchVo } from '../search/vo/search.vo.js';
import { InjectRepository } from '@nestjs/typeorm';
import { ChatHistories } from '../../entities/chat-histories.entity.js';
import { Repository } from 'typeorm';
import { CHAT_ROLE, ChatRole } from '@my-rag-agent/shared';

const SYSTEM_PROMPT =
  '你是一个企业 RAG 知识库问答助手。请基于提供的知识片段回答用户问题，' +
  '并在回答中标注引用来源编号；如果知识片段不足以回答问题，请如实说明。请使用中文回答。';

@Injectable()
export class ChatService {
  private readonly logger = new Logger(ChatService.name);
  private readonly model: ChatOpenAI;
  private readonly modelName: string;

  constructor(
    config: ConfigService,
    private readonly search: SearchService,
    @InjectRepository(ChatHistories)
    private readonly historyRepository: Repository<ChatHistories>,
  ) {
    this.modelName = config.get<string>('LLM_CHAT_MODEL', 'qwen3.7-plus');
    this.model = new ChatOpenAI({
      model: this.modelName, // 模型
      apiKey: config.get<string>('LLM_API_KEY'), // API 密钥
      temperature: 0.3, // 温度，控制输出的随机性
      configuration: {
        baseURL: config.get<string>(
          'LLM_BASE_URL',
          'https://dashscope.aliyuncs.com/compatible-mode/v1',
        ),
      }, // 配置
    });
  }

  async stream(dto: ChatDto, res: Response): Promise<void> {
    if (!dto.workspaceId) {
      throw new BadRequestException('工作空间 ID 不能为空');
    }
    res.setHeader('Content-Type', 'text/event-stream; charset=utf-8'); // 事件流
    res.setHeader('Cache-Control', 'no-cache, no-transform'); // 禁用缓存
    res.setHeader('Connection', 'keep-alive'); // 保持连接
    res.setHeader('X-Accel-Buffering', 'no'); // 强制 Nginx 不缓冲，确保消息及时发送
    res.flushHeaders(); // 刷新头信息

    // 写入事件
    const writeEvent = (event: string, data: unknown) => {
      res.write(`event: ${event}\n`);
      res.write(`data: ${JSON.stringify(data)}\n\n`);
      const flush = (res as Response & { flush?: () => void }).flush; // 刷新缓冲区
      if (typeof flush === 'function') {
        flush();
      }
    };

    try {
      // 会话ID
      let sessionId = dto.sessionId;
      if (!sessionId) {
        sessionId = crypto.randomUUID();
        // 通过事件告诉前端：这是本次对话的 ID，请存起来，下次请求带上
        writeEvent('session_created', { sessionId });
      }

      // 保存用户问题到数据库
      await this.historyRepository.save({
        sessionId,
        workspaceId: dto.workspaceId, // 确保你的 DTO 里有 workspaceId
        role: CHAT_ROLE.USER,
        content: dto.query,
      });

      // 查出历史记录（用于重写 Query）
      const history = await this.historyRepository.find({
        where: { sessionId },
        order: { createdAt: 'DESC' },
        take: 10,
      });
      const sortedHistory: ChatHistoryItem[] = history.reverse()?.map((item) => ({
        role: item.role as ChatRole,
        content: item.content,
      })) || [];

      // 重写用户问题
      const standaloneQuery = await this.rewriteQuery(
        dto.query,
        sortedHistory || [],
      );

      // 写入元数据
      writeEvent('metadata', {
        knowledgeBaseId: dto.knowledgeBaseId,
        // query: dto.query,
        model: this.modelName,
        rewrittenQuery: standaloneQuery,
      });

      const sources = await this.search.search({
        ...dto,
        query: standaloneQuery,
      }); // 搜索知识片段
      writeEvent('sources', { sources }); // 写入检索到的知识片段，作为参考来源

      // 构建包含历史记录的 Prompt
      const messages = this.buildMessages(
        standaloneQuery,
        sources,
        sortedHistory || [],
      );
      // 调用模型，传入 prompt 和系统提示，获取流式输出。
      const stream = await this.model.stream(messages); // 流式输出

      let answer = '';
      for await (const chunk of stream) {
        const content = typeof chunk.content === 'string' ? chunk.content : '';
        if (!content) continue;
        answer += content;
        writeEvent('content', { content }); // 每收到一个字，就推给前端
      }

      // 将 AI 的完整回答保存到数据库
      await this.historyRepository.save({
        sessionId,
        workspaceId: dto.workspaceId,
        role: CHAT_ROLE.ASSISTANT,
        content: answer, // 存入完整拼接后的字符串
      });

      writeEvent('done', { answer, sourceCount: sources.length });
      res.end(); // 结束响应
    } catch (error) {
      this.logger.error(error);
      writeEvent('error', {
        message: error instanceof Error ? error.message : '未知错误',
      });
      res.end();
    }
  }

  /**
   * 使用大模型重写问题
   */
  private async rewriteQuery(
    query: string,
    history: ChatHistoryItem[],
  ): Promise<string> {
    // 如果没有历史记录，或者只有一句，直接返回原问题，节省大模型调用
    if (!history || history.length === 0) return query;

    const prompt = `基于以下对话历史，将用户的最新问题重写为一个独立、完整的句子。
不要回答问题，只输出重写后的问题。如果最新问题已经足够独立，请直接原样返回。

【历史对话】
${history.map((h) => `${h.role === 'user' ? '用户' : 'AI'}: ${h.content}`).join('\n')}

【用户最新问题】
${query}

【重写后的独立问题】`;

    try {
      const response = await this.model.invoke([
        { role: 'user', content: prompt },
      ]);
      return response.content?.toString().trim() || query;
    } catch (e) {
      this.logger.error('Query rewrite failed', e);
      return query; // 如果重写失败，兜底使用原问题
    }
  }

  /**
   * 构建包含历史记录和 RAG 上下文的 messages 数组
   */
  private buildMessages(
    query: string,
    sources: SearchVo[],
    history: ChatHistoryItem[],
  ) {
    const context = sources
      .map(
        (source, index) =>
          `[${index + 1}] 来源: ${source.documentName}（相似度 ${source.similarity.toFixed(4)}）\n${source.content}`,
      )
      .join('\n\n');

    const currentPrompt = [
      context ? `检索到的知识片段：\n${context}` : '未检索到相关知识片段。',
      '',
      `用户问题：${query}`,
    ].join('\n');

    return [
      { role: 'system', content: SYSTEM_PROMPT },
      // 插入历史聊天记录
      ...history.map((h) => ({ role: h.role, content: h.content })),
      // 插入当前问题（带检索到的上下文）
      { role: 'user', content: currentPrompt },
    ];
  }

  // private buildPrompt(query: string, sources: SearchVo[]): string {
  //   const context = sources
  //     .map(
  //       (source, index) =>
  //         `[${index + 1}] 来源: ${source.documentName}（相似度 ${source.similarity.toFixed(4)}）\n${source.content}`,
  //     )
  //     .join('\n\n');

  //   return [
  //     context ? `检索到的知识片段：\n${context}` : '未检索到相关知识片段。',
  //     '',
  //     `用户问题：${query}`,
  //   ].join('\n');
  // }
}
