import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ServiceCall } from '../../entities/service-call.entity.js';
import { ChatModule } from '../chat/chat.module.js';
import { ServiceCallController } from './service-call.controller.js';
import { ServiceCallService } from './service-call.service.js';
import { KnowledgeBase } from '../../entities/knowledge-base.entity.js';

@Module({
  imports: [TypeOrmModule.forFeature([ServiceCall, KnowledgeBase]), ChatModule],
  controllers: [ServiceCallController],
  providers: [ServiceCallService],
})
export class ServiceCallModule {}
