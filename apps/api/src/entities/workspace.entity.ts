import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  OneToMany,
  ManyToOne,
  JoinColumn,
  DeleteDateColumn,
} from 'typeorm';
import type { WorkspaceMember } from './workspace-member.entity.js';
import { KnowledgeBase } from './knowledge-base.entity.js';
import { Base } from './base.entity.js';
import { WORKSPACE_TYPE, type WorkspaceType } from '@my-rag-agent/shared';
import { User } from './user.entity.js';

@Entity('workspaces', { comment: '工作空间表（个人或团队）' })
export class Workspace extends Base {
  @PrimaryGeneratedColumn('uuid', { comment: '工作空间ID' })
  id: string;

  @Column({ length: 255, comment: '工作空间名称' })
  name: string;

  @Column({ type: 'text', nullable: true, comment: '部门描述' })
  description: string | null;

  @Column({
    type: 'int',
    default: WORKSPACE_TYPE.PERSONAL,
    comment: '空间类型：1(个人)、2(团队)',
  })
  type: WorkspaceType;

  @Column({ name: 'owner_id', comment: '拥有者ID' })
  ownerId: number;

  @ManyToOne('User')
  @JoinColumn({ name: 'owner_id' })
  owner: User;

  @OneToMany('WorkspaceMember', 'workspace')
  members: WorkspaceMember[];

  @OneToMany('KnowledgeBase', 'workspace')
  knowledgeBases: KnowledgeBase[];

  @DeleteDateColumn({ 
    type: 'timestamptz', 
    comment: '删除时间',
    nullable: true 
  })
  deletedAt: Date | null;
}
