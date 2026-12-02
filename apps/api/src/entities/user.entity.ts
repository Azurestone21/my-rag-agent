import { Column, Entity, OneToMany, PrimaryGeneratedColumn } from 'typeorm';
import { Base } from './base.entity.js';
import { type Role, Roles } from '@my-rag-agent/shared';
import { WorkspaceMember } from './workspace-member.entity.js';

@Entity('users')
export class User extends Base {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({
    type: 'varchar',
    length: 255,
    unique: true,
    name: 'username',
    comment: '用户名',
  })
  username: string;

  @Column({
    type: 'varchar',
    length: 255,
    unique: true,
    nullable: true,
    name: 'email',
    comment: '邮箱',
  })
  email: string | null;

  @Column({ type: 'varchar', length: 255, name: 'password', comment: '密码' })
  password: string;

  @Column({ type: 'int', name: 'role', default: Roles.User, comment: '角色' })
  role: Role;

  @Column({ type: 'int', name: 'status', default: 1, comment: '状态：1-正常，2-冻结' })
  status: number;

  @OneToMany('WorkspaceMember', 'user')
  workspaceMembers: WorkspaceMember[];
}
