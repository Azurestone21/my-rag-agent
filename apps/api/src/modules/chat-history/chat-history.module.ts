import { Module } from '@nestjs/common';
import { ChatHistoryService } from './chat-history.service.js';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ChatHistories } from '../../entities/chat-histories.entity.js';
import { ChatHistoryController } from './chat-history.controller.js';

@Module({
  imports: [TypeOrmModule.forFeature([ChatHistories])],
  controllers: [ChatHistoryController],
  providers: [ChatHistoryService],
  exports: [ChatHistoryService],
})
export class ChatHistoryModule {}
