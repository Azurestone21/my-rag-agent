import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import type { Workspace } from './workspace.entity.js';
import { User } from './user.entity.js';
import { WORKSPACE_ROLE } from '@my-rag-agent/shared';
import type { WorkspaceRole } from '@my-rag-agent/shared';
import { Base } from './base.entity.js';

@Entity('workspace_members')
export class WorkspaceMember extends Base {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'uuid', name: 'workspace_id', comment: '工作空间ID' })
  workspaceId: string;

  @Column({ name: 'user_id', comment: '用户ID' })
  userId: number;

  @Column({ type: 'int', default: WORKSPACE_ROLE.MEMBER, comment: '角色：1(拥有者)、2(管理员)、3(普通成员)' })
  role: WorkspaceRole;

  @ManyToOne('Workspace', 'members')
  @JoinColumn({ name: 'workspace_id' })
  workspace: Workspace;

  @ManyToOne('User', { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user: User;
}
