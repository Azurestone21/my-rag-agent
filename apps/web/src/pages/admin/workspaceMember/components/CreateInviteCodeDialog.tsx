import { HandleDialog } from '@/components/common/HandleDialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { workspaceApi } from '@/service/workspace'
import { useState } from 'react'
import { toast } from 'sonner'

interface CreateInviteCodeDialogProps {
  open: boolean
  onClose: () => void
  workspaceId: string
}

const getExpiresAt = () => {
  const tomorrow = new Date()
  tomorrow.setDate(tomorrow.getDate() + 7)
  return tomorrow.toISOString().slice(0, 10)
}

export default function CreateInviteCodeDialog({
  open,
  onClose,
  workspaceId,
}: CreateInviteCodeDialogProps) {
  const [inviteDate, setInviteDate] = useState(getExpiresAt())
  const [inviteTime, setInviteTime] = useState('23:59')
  const [inviteLoading, setInviteLoading] = useState(false)
  const [generatedCode, setGeneratedCode] = useState<string | null>(null)
  const [copied, setCopied] = useState(false)

  const handleGenerateInvite = async () => {
    if (!workspaceId) return
    if (!inviteDate || !inviteTime) {
      toast.error('请选择过期时间')
      return
    }
    const expiresAt = new Date(`${inviteDate}T${inviteTime}:00`)
    if (isNaN(expiresAt.getTime()) || expiresAt.getTime() <= Date.now()) {
      toast.error('过期时间必须晚于当前时间')
      return
    }
    setInviteLoading(true)
    try {
      const res = await workspaceApi.createInvitation(workspaceId, {
        expiresAt: expiresAt.toISOString(),
      })
      setGeneratedCode(res.code)
      setCopied(false)
      toast.success('邀请码生成成功')
    } catch (e) {
      toast.error(e instanceof Error ? e.message : '生成邀请码失败')
    } finally {
      setInviteLoading(false)
    }
  }

  const handleCopyCode = async () => {
    if (!generatedCode) return
    try {
      await navigator.clipboard.writeText(generatedCode)
      setCopied(true)
      toast.success('已复制到剪贴板')
      setTimeout(() => setCopied(false), 2000)
    } catch {
      toast.error('复制失败，请手动复制')
    }
  }

  const handleInviteClose = () => {
    onClose()
    setGeneratedCode(null)
    setCopied(false)
  }

  return (
    <div>
      <HandleDialog
        open={open}
        onOpenChange={onClose}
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
      </HandleDialog>
    </div>
  )
}
