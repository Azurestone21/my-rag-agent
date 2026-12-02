import { useCallback, useEffect, useState } from 'react'
import { DataTable, type Column } from '@/components/common/DataTable'
import { workspaceApi } from '@/service/workspace'
import { toast } from 'sonner'
import type { WorkspaceVo } from '@my-rag-agent/shared'
import { Button } from '@/components/ui/button'
import { ConfirmDelete } from '@/components/common/ConfirmDelete'
import { AddWorkspaceDialog } from './components/AddWorkspaceDialog'

const PAGE_SIZE = 10

export default function WorkspacesManage() {
  const [pageNum, setPageNum] = useState(1)
  const [list, setList] = useState<WorkspaceVo[]>([])
  const [total, setTotal] = useState(0)
  const [havePrev, setHavePrev] = useState(false)
  const [haveNext, setHaveNext] = useState(true)
  const [loading, setLoading] = useState(false)

  const [dialogOpen, setDialogOpen] = useState(false)
  const [editingWorkspace, setEditingWorkspace] = useState<WorkspaceVo | null>(
    null,
  )

  const fetchPage = useCallback(async (pn: number) => {
    setLoading(true)
    try {
      const res = await workspaceApi.page({ pageNum: pn, pageSize: PAGE_SIZE })
      setList(res.list)
      setTotal(res.total)
      setHavePrev(res.havePrev)
      setHaveNext(res.haveNext)
    } catch (e) {
      toast.error(e instanceof Error ? e.message : '获取部门列表失败')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void fetchPage(1)
  }, [fetchPage])

  const handleDelete = useCallback(
    async (id: WorkspaceVo['id']) => {
      try {
        await workspaceApi.delete(id)
        toast.success('删除成功')
        void fetchPage(pageNum)
      } catch (e) {
        toast.error(e instanceof Error ? e.message : '删除部门失败')
      }
    },
    [pageNum],
  )

  const handleEdit = useCallback((row: WorkspaceVo) => {
    setEditingWorkspace(row)
    setDialogOpen(true)
  }, [])

  const handleDialogOpenChange = (open: boolean) => {
    setDialogOpen(open)
    if (!open) setEditingWorkspace(null)
  }

  const columns: Column<WorkspaceVo>[] = [
    { key: 'name', title: '部门名称', align: 'center' },
    {
      key: 'type',
      title: '类型',
      render: (row) => (
        <span className={row.type === 2 ? 'text-emerald-500' : ''}>
          {row.type === 2 ? '团队' : '个人'}
        </span>
      ),
    },
    { key: 'description', title: '部门描述', align: 'center' },
    {
      key: 'admins',
      title: '负责人',
      render: (row) => row.admins.map((a) => a.username).join('、'),
    },
    { key: 'memberNum', title: '成员数量', align: 'center' },
    { key: 'knowledgeNum', title: '知识库数量', align: 'center' },
    { key: 'createdAt', title: '创建时间' },
    { key: 'updatedAt', title: '更新时间' },
    {
      key: 'actions',
      title: '操作',
      align: 'right',
      render: (row) => (
        <div className="flex justify-end gap-2">
          <Button variant="ghost" size="sm" onClick={() => handleEdit(row)}>
            编辑
          </Button>
          <ConfirmDelete
            title="删除确认"
            description="确定要删除部门吗？"
            triggerLabel={
              <Button
                variant="ghost"
                size="icon-sm"
                className="text-red-600 hover:text-red-600"
              >
                删除
              </Button>
            }
            cancelLabel="取消"
            confirmLabel="确认"
            onConfirm={() => {
              handleDelete(row.id)
            }}
          />
        </div>
      ),
    },
  ]

  const handlePageChange = (pn: number) => {
    setPageNum(pn)
    void fetchPage(pn)
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-end">
        <Button onClick={() => setDialogOpen(true)}>+ 添加部门</Button>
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

      <AddWorkspaceDialog
        open={dialogOpen}
        onOpenChange={handleDialogOpenChange}
        editWorkspace={editingWorkspace}
        onSuccess={() => {
          setEditingWorkspace(null)
          void fetchPage(pageNum)
        }}
      />
    </div>
  )
}
