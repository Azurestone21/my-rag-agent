import { type ChatRole } from '@my-rag-agent/shared';
import { Column, Entity, Index, PrimaryColumn } from 'typeorm';
import { Base } from './base.entity.js';

@Entity('chat_histories')
@Index('idx_chat_session', ['sessionId'])
export class ChatHistories extends Base {
  @PrimaryColumn('uuid', {
    default: () => 'gen_random_uuid()',
    comment: '聊天记录 ID',
  })
  id: string;

  @Column({ type: 'uuid', name: 'session_id', comment: '会话 ID' })
  sessionId: string;

  @Column({ type: 'uuid', name: 'workspace_id', comment: '工作空间 ID' })
  workspaceId: string;

  @Column({ type: 'varchar', length: 20, name: 'role', comment: '角色 (user / assistant)' })
  role: ChatRole;
  
  @Column({ type: 'text', name: 'content', comment: '内容' })
  content: string;
}
