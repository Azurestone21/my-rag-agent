import { Type } from 'class-transformer';
import { IsArray, IsOptional, Max, Min } from 'class-validator';
import { SearchDto } from '../../search/dto/search.dto.js';
import { ApiProperty } from '@nestjs/swagger';
import { ChatRole } from '@my-rag-agent/shared';

export class ChatHistoryItem {
  role: ChatRole;
  content: string;
}

export class ChatDto extends SearchDto {
  @ApiProperty({ description: '温度' })
  @IsOptional()
  @Type(() => Number)
  @Min(0)
  @Max(2)
  temperature: number = 0.3;

  @ApiProperty({ description: '会话 ID' })
  @IsOptional()
  sessionId?: string;

  @IsOptional()
  @IsArray()
  history?: ChatHistoryItem[];

  @ApiProperty({ description: '工作空间 ID' })
  @IsOptional()
  workspaceId?: string;
}
