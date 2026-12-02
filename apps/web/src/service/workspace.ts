import type {
  WorkspaceVo,
  PageVo,
  WorkspaceMemberVo,
  WorkspaceCreateDto,
  WorkspaceUpdateDto,
  CommonPageDto,
  WorkspacePageDto,
} from '@my-rag-agent/shared'
import { request } from './request'

export const workspaceApi = {
  page: (dto: WorkspacePageDto) =>
    request<PageVo<WorkspaceVo>>('/workspaces/page', {
      method: 'POST',
      body: JSON.stringify(dto),
    }),

  /** 创建工作空间 */
  create: (dto: WorkspaceCreateDto) =>
    request<WorkspaceVo>('/workspaces/create', {
      method: 'POST',
      body: JSON.stringify(dto),
    }),

  /** 更新工作空间 */
  update: (id: WorkspaceVo['id'], dto: WorkspaceUpdateDto) =>
    request<WorkspaceVo>(`/workspaces/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(dto),
    }),

  /** 删除工作空间 */
  delete: (id: WorkspaceVo['id']) =>
    request<void>(`/workspaces/remove/${id}`, { method: 'DELETE' }),

  /** 分页查询部门成员列表 */
  members: (workspaceId: WorkspaceVo['id'], dto: CommonPageDto) =>
    request<PageVo<WorkspaceMemberVo>>(`/workspaces/${workspaceId}/members`, {
      method: 'POST',
      body: JSON.stringify(dto),
    }),

  /** 移除部门成员 */
  removeMember: (
    workspaceId: WorkspaceVo['id'],
    userId: WorkspaceMemberVo['userId'],
  ) =>
    request<void>(`/workspaces/${workspaceId}/members/${userId}`, {
      method: 'DELETE',
    }),

  /** 生成部门邀请码 */
  createInvitation: (
    workspaceId: WorkspaceVo['id'],
    dto: { expiresAt: string },
  ) =>
    request<{ code: string; expiresAt: string }>(
      `/workspaces/${workspaceId}/invitations`,
      {
        method: 'POST',
        body: JSON.stringify(dto),
      },
    ),
}
