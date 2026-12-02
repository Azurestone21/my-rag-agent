import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  Index,
} from 'typeorm';
import { Base } from './base.entity.js';
import type { WorkspaceRole } from '@my-rag-agent/shared';

@Entity('workspace_invitations')
export class WorkspaceInvitation extends Base {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'uuid', name: 'workspace_id', comment: '工作空间 ID' })
  workspaceId: string;

  @Column({ type: 'varchar', length: 50, unique: true, comment: '邀请码' })
  @Index({ unique: true })
  code: string;

  @Column({
    type: 'int',
    default: 3,
    comment: '注册后角色：1-Owner, 2-Admin, 3-Member',
  })
  role: WorkspaceRole;

  @Column({
    type: 'timestamptz',
    name: 'expires_at',
    comment: '过期时间',
  })
  expiresAt: Date;
}
