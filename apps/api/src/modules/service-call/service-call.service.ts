import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { randomBytes } from 'node:crypto';
import { Repository } from 'typeorm';
import { ServiceCall } from '../../entities/service-call.entity.js';
import { CreateServiceCallDto } from './dto/create-service-call.dto.js';
import { ServiceCallVo } from './vo/service-call.vo.js';
import { Request } from 'express';
import { KnowledgeBase } from '../../entities/knowledge-base.entity.js';

@Injectable()
export class ServiceCallService {
  constructor(
    @InjectRepository(ServiceCall)
    private readonly repository: Repository<ServiceCall>,
    @InjectRepository(KnowledgeBase)
    private readonly kbRepository: Repository<KnowledgeBase>,
  ) {}

  async create(
    dto: CreateServiceCallDto,
    req: Request,
  ): Promise<ServiceCallVo> {
    const kb = await this.kbRepository.findOneBy({
      id: dto.knowledgeBaseId,
      workspaceId: req.workspaceId,
    });

    if (!kb) {
      throw new NotFoundException('知识库不存在或无权访问');
    }

    const entity = this.repository.create({ 
      knowledgeBaseId: dto.knowledgeBaseId,
      workspaceId: req.workspaceId,
      name: dto.name,
      apiKey: `mk-${randomBytes(18).toString('base64url')}`,
      topK: dto.topK,
      similarityThreshold: 0,
      denseWeight: 0.5,
    });
    const saved = await this.repository.save(entity);
    return this.toDto(saved);
  }

  async findAll(knowledgeBaseId?: string): Promise<ServiceCallVo[]> {
    const entities = await this.repository.find({
      where: knowledgeBaseId ? { knowledgeBaseId } : {},
      order: { createdAt: 'DESC' },
    });
    return entities.map((entity) => this.toDto(entity));
  }

  async findOne(id: string): Promise<ServiceCallVo> {
    const entity = await this.repository.findOneBy({ id });
    if (!entity) {
      throw new NotFoundException(`服务调用 ${id} 不存在`);
    }
    return this.toDto(entity);
  }

  async findEntityByApiKey(apiKey: string): Promise<ServiceCall | null> {
    return this.repository.findOneBy({ apiKey });
  }

  async remove(id: string): Promise<boolean> {
    const result = await this.repository.delete({ id });
    if (!result.affected) {
      throw new NotFoundException(`服务调用 ${id} 不存在`);
    }
    return true;
  }

  private toDto(entity: ServiceCall): ServiceCallVo {
    return {
      id: entity.id,
      name: entity.name,
      topK: entity.topK,
      apiKey: entity.apiKey,
      createdAt: entity.createdAt.toISOString(),
    };
  }
}
