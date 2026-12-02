import { useCallback, useEffect, useState } from 'react'
import { HandleDialog } from '@/components/common/HandleDialog'
import { CustomSelect } from '@/components/common/CustomSelect'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { toast } from 'sonner'
import type { AdminUserVo, WorkspaceType, WorkspaceVo } from '@my-rag-agent/shared'
import { WORKSPACE_TYPE } from '@my-rag-agent/shared'
import { adminUserApi } from '@/service/admin-user'
import { workspaceApi } from '@/service/workspace'

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
  onSuccess?: () => void
  editWorkspace?: WorkspaceVo | null
}

const TYPE_OPTIONS = [
  { value: WORKSPACE_TYPE.PERSONAL, name: '个人空间' },
  { value: WORKSPACE_TYPE.TEAM, name: '团队空间' },
]

export function AddWorkspaceDialog({
  open,
  onOpenChange,
  onSuccess,
  editWorkspace,
}: Props) {
  const isEdit = !!editWorkspace

  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [type, setType] = useState<WorkspaceType>(WORKSPACE_TYPE.TEAM)
  const [selectedAdmins, setSelectedAdmins] = useState<number[]>([])

  const [userOptions, setUserOptions] = useState<
    { value: number; name: string }[]
  >([])
  const [loadingUsers, setLoadingUsers] = useState(false)
  const [submitting, setSubmitting] = useState(false)

  const fetchUsers = useCallback(async () => {
    setLoadingUsers(true)
    try {
      const res = await adminUserApi.list({ pageNum: 1, pageSize: 100 })
      setUserOptions(
        res.list.map((u: AdminUserVo) => ({
          value: u.id,
          name: u.username,
        })),
      )
    } catch (e) {
      toast.error(e instanceof Error ? e.message : '加载用户列表失败')
    } finally {
      setLoadingUsers(false)
    }
  }, [])

  useEffect(() => {
    if (open) {
      if (editWorkspace) {
        setName(editWorkspace.name)
        setDescription(editWorkspace.description ?? '')
        setType(editWorkspace.type as WorkspaceType || WORKSPACE_TYPE.TEAM)
        setSelectedAdmins((editWorkspace.admins ?? []).map((a) => a.userId))
      } else {
        setName('')
        setDescription('')
        setType(WORKSPACE_TYPE.TEAM)
        setSelectedAdmins([])
      }
      void fetchUsers()
    }
  }, [open, editWorkspace, fetchUsers])

  const handleSubmit = async () => {
    if (!name.trim()) {
      toast.error('请填写部门名称')
      return
    }

    setSubmitting(true)
    try {
      if (isEdit && editWorkspace) {
        await workspaceApi.update(editWorkspace.id, {
          name: name.trim(),
          description: description.trim() || undefined,
          type,
          adminIds: selectedAdmins,
        })
        toast.success('更新成功')
      } else {
        await workspaceApi.create({
          name: name.trim(),
          description: description.trim() || undefined,
          type,
          adminIds: selectedAdmins.length
            ? selectedAdmins
            : undefined,
        })
        toast.success('创建成功，您已自动成为该部门 Owner')
      }
      onOpenChange(false)
      onSuccess?.()
    } catch (e) {
      toast.error(
        e instanceof Error
          ? e.message
          : isEdit
            ? '更新部门失败'
            : '创建部门失败',
      )
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <HandleDialog
      open={open}
      onOpenChange={onOpenChange}
      title={isEdit ? '编辑部门' : '添加部门'}
      description={
        isEdit
          ? '修改以下信息以更新部门'
          : '填写以下信息以创建新的部门（工作空间）'
      }
      width="560px"
      height="auto"
      cancelText="取消"
      submitText={
        submitting
          ? isEdit
            ? '保存中...'
            : '创建中...'
          : isEdit
            ? '保存修改'
            : '确认创建'
      }
      onSubmit={handleSubmit}
    >
      <div className="space-y-4 py-2">
        <div className="space-y-2">
          <Label htmlFor="ws-name">
            部门名称 <span className="text-red-500">*</span>
          </Label>
          <Input
            id="ws-name"
            placeholder="请输入部门名称"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="ws-desc">部门描述</Label>
          <Textarea
            id="ws-desc"
            placeholder="选填，描述这个部门的用途"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            rows={3}
          />
        </div>

        <div className="space-y-2">
          <Label>
            空间类型 <span className="text-red-500">*</span>
          </Label>
          <CustomSelect
            mode="single"
            list={TYPE_OPTIONS}
            value={type}
            setValue={setType}
            placeholder="请选择类型"
          />
        </div>

        <div className="space-y-2">
          <Label>
            负责人（ADMIN）
            <span className="ml-2 text-xs text-muted-foreground">
              {isEdit
                ? '全量替换，不影响 Owner'
                : '创建者自动成为 Owner，此项可选'}
            </span>
          </Label>
          <CustomSelect
            mode="multi"
            list={userOptions}
            values={selectedAdmins}
            setValues={setSelectedAdmins}
            placeholder={loadingUsers ? '加载中...' : '请选择负责人'}
            emptyText="暂无可选用户"
          />
        </div>
      </div>
    </HandleDialog>
  )
}
