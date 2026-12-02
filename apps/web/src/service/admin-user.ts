import type { AdminUserVo, CommonPageDto, PageVo } from '@my-rag-agent/shared'
import { request } from './request'

export const adminUserApi = {
  /** 获取全平台用户列表 */
  list: (commonPage: CommonPageDto) =>{
    return request<PageVo<AdminUserVo>>(`/admin/users/page`, {
      method: 'POST',
      body: JSON.stringify(commonPage),
    })
  },

  /** 同步调整用户所在部门（全量替换） */
  syncWorkspaces: (userId: number, workspaceIds: string[]) =>
    request<void>(`/admin/users/join/workspaces`, {
      method: 'POST',
      body: JSON.stringify({ userId, workspaceIds }),
    }),

  /** 更新用户状态 */
  updateStatus: (id: number, status: number) =>
    request<void>(`/admin/users/update-status/${id}`, { method: 'PATCH', body: JSON.stringify({ status }) }),
}
