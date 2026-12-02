import { useEffect, useState } from 'react'
import { DataTable, type Column } from '@/components/common/DataTable'
import { toast } from 'sonner'
import type { AdminUserVo } from '@my-rag-agent/shared'
import { adminUserApi } from '@/service/admin-user'
import { Button } from '@/components/ui/button'
import { ConfirmDelete } from '@/components/common/ConfirmDelete'
import { AdjustWorkspacesDialog } from './components/AdjustWorkspacesDialog'

export default function UsersManage() {
  const [data, setData] = useState<AdminUserVo[]>([])
  const [loading, setLoading] = useState(false)

  const [dialogOpen, setDialogOpen] = useState(false)
  const [editingUser, setEditingUser] = useState<AdminUserVo | null>(null)

  const fetchUsers = async () => {
    setLoading(true)
    try {
      const res = await adminUserApi.list({ pageNum: 1, pageSize: 10 })
      setData(res.list)
    } catch (e) {
      toast.error(e instanceof Error ? e.message : '获取用户列表失败')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void fetchUsers()
  }, [])

  const handleUpdateStatus = async (user: AdminUserVo) => {
    try {
      await adminUserApi.updateStatus(
        user.id,
        user.status === 1 ? 2 : 1,
      )
      toast.success(
        `用户 ${user.username} 已${user.status === 1 ? '解冻' : '冻结'}`,
      )
      void fetchUsers()
    } catch (e) {
      toast.error(e instanceof Error ? e.message : '更新用户状态失败')
    }
  }

  const openAdjustDialog = (user: AdminUserVo) => {
    setEditingUser(user)
    setDialogOpen(true)
  }

  const columns: Column<AdminUserVo>[] = [
    { key: 'username', title: '用户名' },
    { key: 'email', title: '邮箱' },
    {
      key: 'workspaceNames',
      title: '所属部门',
      render: (row) =>
        row.workspaces.length ? (
          row.workspaces.map((workspace) => workspace.name).join('、')
        ) : (
          <span className="text-muted-foreground">未加入</span>
        ),
    },
    {
      key: 'role',
      title: '角色',
      render: (row) => (
        <span className={row.role === 1 ? 'text-red-500 font-medium' : ''}>
          {row.role === 1 ? '超管' : '普通用户'}
        </span>
      ),
    },
    { key: 'createdAt', title: '创建时间' },
    {
      title: '操作',
      align: 'right',
      render: (row) => (
        <div className="flex items-center justify-end gap-2">
          <Button variant="ghost" size="sm" onClick={() => openAdjustDialog(row)}>
            调整部门
          </Button>

          {row.status === 2 && (
            <Button
              variant="ghost"
              size="icon-sm"
              onClick={() => handleUpdateStatus(row)}
            >
              解冻
            </Button>
          )}

          {row.status === 1 && (
            <ConfirmDelete
              title="冻结确认"
              description="确定要冻结用户吗？"
              triggerLabel={
                <Button
                  variant="ghost"
                  size="icon-sm"
                  className="text-red-600 hover:text-red-600"
                >
                  冻结
                </Button>
              }
              cancelLabel="取消"
              confirmLabel="确认"
              onConfirm={() => {
                handleUpdateStatus(row)
              }}
            />
          )}
        </div>
      ),
    },
  ]

  return (
    <div>
      <DataTable columns={columns} data={data} loading={loading} />

      <AdjustWorkspacesDialog
        open={dialogOpen}
        user={editingUser ? { id: editingUser.id, username: editingUser.username } : null}
        initialWorkspaceIds={
          editingUser?.workspaces?.map((w) => w.id) ?? []
        }
        onOpenChange={setDialogOpen}
        onSubmit={fetchUsers}
      />
    </div>
  )
}
