import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Button } from '../ui/button'
import type { ReactNode } from 'react'

export interface HandleDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: string
  description?: string
  children?: ReactNode
  cancelText?: string
  submitText?: string
  onCancel?: () => void
  onSubmit?: () => void
  width?: string
  height?: string
}
export const HandleDialog = ({
  open,
  onOpenChange,
  title,
  description,
  children,
  cancelText = '取消',
  submitText = '确认',
  onCancel,
  onSubmit,
  width = '600px',
  height = '80vh',
}: HandleDialogProps) => {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className={`overflow-y-auto`}
        style={{ maxWidth: width, maxHeight: height }}
      >
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>

        {children}

        <DialogFooter>
          <Button
            variant="outline"
            onClick={() => {
              onCancel?.()
              onOpenChange(false)
            }}
          >
            {cancelText}
          </Button>
          <Button variant="default" onClick={() => onSubmit?.()}>
            {submitText}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
