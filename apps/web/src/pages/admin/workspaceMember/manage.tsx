import { useCallback, useEffect, useState } from 'react'
import { DataTable, type Column } from '@/components/common/DataTable'
import { toast } from 'sonner'
import { workspaceApi } from '@/service/workspace'
import { Button } from '@/components/ui/button'
import { ConfirmDelete } from '@/components/common/ConfirmDelete'
import { WORKSPACE_ROLE } from '@my-rag-agent/shared'
import { useAuthStore } from '@/store/auth'
import CreateInviteCodeDialog from './components/CreateInviteCodeDialog'

interface MemberItem {
  id: string
  userId: number
  username: string
  email: string
  role: number
  createdAt: string
}

const PAGE_SIZE = 10

const ROLE_LABEL: Record<number, { text: string; className: string }> = {
  [WORKSPACE_ROLE.OWNER]: {
    text: 'Owner',
    className: 'bg-amber-100 text-amber-700',
  },
  [WORKSPACE_ROLE.ADMIN]: {
    text: 'Admin',
    className: 'bg-blue-100 text-blue-700',
  },
  [WORKSPACE_ROLE.MEMBER]: {
    text: 'Member',
    className: 'bg-gray-100 text-gray-600',
  },
}

export default function WorkspaceMemberManage() {
  const [pageNum, setPageNum] = useState(1)
  const [list, setList] = useState<MemberItem[]>([])
  const [total, setTotal] = useState(0)
  const [havePrev, setHavePrev] = useState(false)
  const [haveNext, setHaveNext] = useState(true)
  const [loading, setLoading] = useState(false)
  const workspaces = useAuthStore((state) => state.workspaces)
  const workspaceId =
    workspaces?.find((w) => w.role === WORKSPACE_ROLE.ADMIN)?.id || ''
  const [inviteOpen, setInviteOpen] = useState(false)

  const fetchMembers = useCallback(
    async (pn: number) => {
      if (!workspaceId) return
      setLoading(true)
      try {
        const res = await workspaceApi.members(workspaceId, {
          pageNum: pn,
          pageSize: PAGE_SIZE,
        })
        setList(res.list as MemberItem[])
        setTotal(res.total)
        setHavePrev(res.havePrev)
        setHaveNext(res.haveNext)
      } catch (e) {
        toast.error(e instanceof Error ? e.message : '获取成员列表失败')
      } finally {
        setLoading(false)
      }
    },
    [workspaceId],
  )

  useEffect(() => {
    void fetchMembers(1)
  }, [fetchMembers])

  const handleRemove = useCallback(
    async (member: MemberItem) => {
      if (!workspaceId) return
      try {
        await workspaceApi.removeMember(workspaceId, member.userId)
        toast.success(`已移除 ${member.username}`)
        void fetchMembers(pageNum)
      } catch (e) {
        toast.error(e instanceof Error ? e.message : '移除成员失败')
      }
    },
    [workspaceId, pageNum, fetchMembers],
  )

  const handleOpenInvite = () => {
    setInviteOpen(true)
  }

  const columns: Column<MemberItem>[] = [
    { key: 'username', title: '用户名' },
    { key: 'email', title: '邮箱' },
    {
      key: 'role',
      title: '角色',
      render: (row) => {
        const info = ROLE_LABEL[row.role] ?? {
          text: String(row.role),
          className: '',
        }
        return (
          <span
            className={`inline-block rounded px-2 py-0.5 text-xs font-medium ${info.className}`}
          >
            {info.text}
          </span>
        )
      },
    },
    { key: 'createdAt', title: '加入时间' },
    {
      key: 'actions',
      title: '操作',
      align: 'right',
      render: (row) => {
        const isOwner = row.role === WORKSPACE_ROLE.OWNER
        const isAdmin = row.role === WORKSPACE_ROLE.ADMIN
        if (isAdmin || isOwner) {
          return ''
        }
        return (
          <div className="flex justify-end gap-2">
            <ConfirmDelete
              title="移除确认"
              description={`确定要将 ${row.username} 从部门中移除吗？`}
              triggerLabel={
                <Button
                  variant="ghost"
                  size="sm"
                  className="text-red-600 hover:text-red-600"
                >
                  移除
                </Button>
              }
              cancelLabel="取消"
              confirmLabel="确认移除"
              onConfirm={() => handleRemove(row)}
            />
          </div>
        )
      },
    },
  ]

  const handlePageChange = (pn: number) => {
    setPageNum(pn)
    void fetchMembers(pn)
  }

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-xl font-semibold text-text-main">部门成员</h1>
      </div>

      <div className="flex items-center justify-end">
        <Button onClick={handleOpenInvite}>+ 邀请成员</Button>
      </div>

      <DataTable
        columns={columns}
        data={list}
        loading={loading}
        pageSize={PAGE_SIZE}
        pageNum={pageNum}
        total={total}
        havePrev={havePrev}
        haveNext={haveNext}
        onPageChange={handlePageChange}
      />

      <CreateInviteCodeDialog
        open={inviteOpen}
        onClose={() => setInviteOpen(false)}
        workspaceId={workspaceId}
      />

      {/* <HandleDialog
        open={inviteOpen}
        onOpenChange={setInviteOpen}
        title="邀请成员"
        description="生成邀请码，新用户注册后将自动加入此部门"
        width="480px"
        height="auto"
        cancelText={generatedCode ? '关闭' : '取消'}
        submitText={generatedCode ? '复制邀请码' : '生成邀请码'}
        onCancel={handleInviteClose}
        onSubmit={generatedCode ? handleCopyCode : handleGenerateInvite}
      >
        {!generatedCode ? (
          <div className="grid gap-4 py-2">
            <div className="grid gap-2">
              <Label>过期日期</Label>
              <Input
                type="date"
                value={inviteDate}
                onChange={(e) => setInviteDate(e.target.value)}
              />
            </div>
            <div className="grid gap-2">
              <Label>过期时间</Label>
              <Input
                type="time"
                value={inviteTime}
                onChange={(e) => setInviteTime(e.target.value)}
              />
            </div>
            <p className="text-xs text-muted-foreground">
              邀请码默认有效期 7 天，注册后用户角色为普通成员
            </p>
            {inviteLoading && (
              <p className="text-sm text-muted-foreground">生成中...</p>
            )}
          </div>
        ) : (
          <div className="grid gap-4 py-2">
            <div className="grid gap-2">
              <Label>邀请码</Label>
              <div className="flex items-center gap-2">
                <code className="flex-1 rounded bg-muted px-3 py-2 text-lg font-mono font-semibold tracking-wider">
                  {generatedCode}
                </code>
              </div>
            </div>
            <p className="text-xs text-muted-foreground">
              复制邀请码分享给新用户，注册时填写即可自动加入」
            </p>
            <Button variant="outline" onClick={handleCopyCode} type="button">
              {copied ? '✓ 已复制' : '点击复制邀请码'}
            </Button>
          </div>
        )}
      </HandleDialog> */}
    </div>
  )
}
