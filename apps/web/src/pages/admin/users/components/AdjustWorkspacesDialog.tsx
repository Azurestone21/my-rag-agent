import { useCallback, useEffect, useState } from 'react'
import { DataTable, type Column } from '@/components/common/DataTable'
import type { WorkspaceVo } from '@my-rag-agent/shared'
import { api } from '@/service'
import { toast } from 'sonner'
import { HandleDialog } from '@/components/common/HandleDialog'

const PAGE_SIZE = 8

interface Props {
  open: boolean
  user: { id: number; username: string } | null
  initialWorkspaceIds: string[]
  onOpenChange: (open: boolean) => void
  onSubmit?: () => void
}

export function AdjustWorkspacesDialog({
  open,
  user,
  initialWorkspaceIds,
  onOpenChange,
  onSubmit,
}: Props) {
  const [pageNum, setPageNum] = useState(1)
  const [list, setList] = useState<WorkspaceVo[]>([])
  const [total, setTotal] = useState(0)
  const [havePrev, setHavePrev] = useState(false)
  const [haveNext, setHaveNext] = useState(true)
  const [loading, setLoading] = useState(false)

  const [selectedIds, setSelectedIds] = useState<string[]>([])
  const [submitting, setSubmitting] = useState(false)

  const fetchPage = useCallback(async (pn: number) => {
    setLoading(true)
    try {
      const res = await api.workspace.page({ pageNum: pn, pageSize: PAGE_SIZE })
      setList(res.list)
      setTotal(res.total)
      setHavePrev(res.havePrev)
      setHaveNext(res.haveNext)
    } catch (e) {
      toast.error(e instanceof Error ? e.message : '加载部门列表失败')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    if (open) {
      setPageNum(1)
      setSelectedIds([...initialWorkspaceIds])
      void fetchPage(1)
    }
  }, [open, initialWorkspaceIds, fetchPage])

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
      align: 'center',
    },
    { key: 'memberNum', title: '成员数', align: 'center' },
    { key: 'knowledgeNum', title: '知识库数', align: 'center' },
  ]

  const handleSelectionChange = (keys: Array<string | number>) => {
    setSelectedIds(keys.map(String))
  }

  const handleSubmit = async () => {
    if (!user) return
    setSubmitting(true)
    try {
      await api.adminUser.syncWorkspaces(user.id, selectedIds)
      toast.success(`${user.username} 的部门已更新`)
      onOpenChange(false)
      onSubmit?.()
    } catch (e) {
      toast.error(e instanceof Error ? e.message : '调整部门失败')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <HandleDialog
      open={open}
      onOpenChange={onOpenChange}
      title="调整部门"
      onCancel={() => onOpenChange(false)}
      onSubmit={handleSubmit}
      width="800px"
      submitText={submitting ? '提交中 ' : '确认'}
    >
      <div className="max-h-[50vh] overflow-y-auto">
        <DataTable
          columns={columns}
          data={list}
          loading={loading}
          pageSize={PAGE_SIZE}
          pageNum={pageNum}
          total={total}
          havePrev={havePrev}
          haveNext={haveNext}
          onPageChange={(pn) => {
            setPageNum(pn)
            void fetchPage(pn)
          }}
          selectable="multi"
          selectionKey="id"
          selectedKeys={selectedIds}
          onSelectionChange={handleSelectionChange}
        />
      </div>
    </HandleDialog>
  )
}
