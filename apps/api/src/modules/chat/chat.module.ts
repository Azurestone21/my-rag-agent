import { Module } from '@nestjs/common';
import { SearchModule } from '../search/search.module.js';
import { ChatController } from './chat.controller.js';
import { ChatService } from './chat.service.js';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ChatHistories } from '../../entities/chat-histories.entity.js';

@Module({
  imports: [TypeOrmModule.forFeature([ChatHistories]), SearchModule],
  controllers: [ChatController],
  providers: [ChatService],
  exports: [ChatService],
})
export class ChatModule {}
