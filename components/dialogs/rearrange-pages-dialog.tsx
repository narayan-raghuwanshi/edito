"use client"

import type React from "react"

import { useState, useEffect } from "react"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Badge } from "@/components/ui/badge"
import { GripVertical, RotateCcw, Move } from "lucide-react"
import { PDFUtils } from "@/lib/pdf-utils"
import type { PDFFile } from "@/types/pdf"
import { cn } from "@/lib/utils"

interface RearrangePagesDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  file: PDFFile
  onFileUpdate: (file: PDFFile) => void
}

interface PageItem {
  id: string
  pageNumber: number
  originalIndex: number
}

export function RearrangePagesDialog({ open, onOpenChange, file, onFileUpdate }: RearrangePagesDialogProps) {
  const [pages, setPages] = useState<PageItem[]>([])
  const [draggedItem, setDraggedItem] = useState<PageItem | null>(null)
  const [dragOverIndex, setDragOverIndex] = useState<number | null>(null)
  const [rearranging, setRearranging] = useState(false)

  // Initialize pages when dialog opens
  useEffect(() => {
    if (open) {
      const initialPages = Array.from({ length: file.pages }, (_, i) => ({
        id: `page-${i + 1}`,
        pageNumber: i + 1,
        originalIndex: i,
      }))
      setPages(initialPages)
    }
  }, [open, file.pages])

  const handleDragStart = (e: React.DragEvent, page: PageItem) => {
    setDraggedItem(page)
    e.dataTransfer.effectAllowed = "move"
  }

  const handleDragOver = (e: React.DragEvent, index: number) => {
    e.preventDefault()
    e.dataTransfer.dropEffect = "move"
    setDragOverIndex(index)
  }

  const handleDragLeave = () => {
    setDragOverIndex(null)
  }

  const handleDrop = (e: React.DragEvent, dropIndex: number) => {
    e.preventDefault()
    if (!draggedItem) return

    const dragIndex = pages.findIndex((p) => p.id === draggedItem.id)
    if (dragIndex === dropIndex) return

    const newPages = [...pages]
    const [removed] = newPages.splice(dragIndex, 1)
    newPages.splice(dropIndex, 0, removed)

    setPages(newPages)
    setDraggedItem(null)
    setDragOverIndex(null)
  }

  const handleDragEnd = () => {
    setDraggedItem(null)
    setDragOverIndex(null)
  }

  const movePageUp = (index: number) => {
    if (index === 0) return
    const newPages = [...pages]
    ;[newPages[index - 1], newPages[index]] = [newPages[index], newPages[index - 1]]
    setPages(newPages)
  }

  const movePageDown = (index: number) => {
    if (index === pages.length - 1) return
    const newPages = [...pages]
    ;[newPages[index], newPages[index + 1]] = [newPages[index + 1], newPages[index]]
    setPages(newPages)
  }

  const resetOrder = () => {
    const originalPages = Array.from({ length: file.pages }, (_, i) => ({
      id: `page-${i + 1}`,
      pageNumber: i + 1,
      originalIndex: i,
    }))
    setPages(originalPages)
  }

  const handleRearrange = async () => {
    const newOrder = pages.map((page) => page.pageNumber)
    const isOrderChanged = newOrder.some((pageNum, index) => pageNum !== index + 1)

    if (!isOrderChanged) {
      onOpenChange(false)
      return
    }

    setRearranging(true)
    try {
      const rearrangedFile = await PDFUtils.rearrangePages(file, newOrder)
      onFileUpdate(rearrangedFile)
      onOpenChange(false)
    } catch (error) {
      console.error("Error rearranging pages:", error)
    } finally {
      setRearranging(false)
    }
  }

  const handleClose = () => {
    onOpenChange(false)
    setPages([])
    setDraggedItem(null)
    setDragOverIndex(null)
  }

  const isOrderChanged = pages.some((page, index) => page.pageNumber !== index + 1)

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Rearrange Pages</DialogTitle>
          <DialogDescription>Drag and drop pages to change their order in the PDF</DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Badge variant="secondary">{file.pages} pages</Badge>
              {isOrderChanged && <Badge variant="outline">Order changed</Badge>}
            </div>
            <Button variant="outline" size="sm" onClick={resetOrder} disabled={!isOrderChanged}>
              <RotateCcw className="h-4 w-4 mr-2" />
              Reset Order
            </Button>
          </div>

          <ScrollArea className="h-96 border rounded-md p-4">
            <div className="space-y-2">
              {pages.map((page, index) => (
                <Card
                  key={page.id}
                  className={cn(
                    "p-3 cursor-move transition-all",
                    draggedItem?.id === page.id && "opacity-50",
                    dragOverIndex === index && "border-primary bg-primary/5",
                  )}
                  draggable
                  onDragStart={(e) => handleDragStart(e, page)}
                  onDragOver={(e) => handleDragOver(e, index)}
                  onDragLeave={handleDragLeave}
                  onDrop={(e) => handleDrop(e, index)}
                  onDragEnd={handleDragEnd}
                >
                  <div className="flex items-center gap-3">
                    <div className="flex items-center gap-2">
                      <GripVertical className="h-4 w-4 text-muted-foreground" />
                      <div className="w-8 h-8 rounded bg-primary/10 flex items-center justify-center text-sm font-medium">
                        {index + 1}
                      </div>
                    </div>

                    <div className="flex-1">
                      <p className="font-medium">Page {page.pageNumber}</p>
                      <p className="text-sm text-muted-foreground">
                        {page.pageNumber !== index + 1 ? `Originally page ${page.pageNumber}` : "Original position"}
                      </p>
                    </div>

                    <div className="flex items-center gap-1">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => movePageUp(index)}
                        disabled={index === 0}
                        className="h-8 w-8 p-0"
                      >
                        ↑
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => movePageDown(index)}
                        disabled={index === pages.length - 1}
                        className="h-8 w-8 p-0"
                      >
                        ↓
                      </Button>
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          </ScrollArea>

          <div className="text-sm text-muted-foreground">
            <p>
              <strong>Tip:</strong> Drag pages to reorder them, or use the arrow buttons. The new order will be applied
              to your PDF.
            </p>
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={handleClose}>
            Cancel
          </Button>
          <Button onClick={handleRearrange} disabled={!isOrderChanged || rearranging}>
            <Move className="h-4 w-4 mr-2" />
            {rearranging ? "Rearranging..." : "Apply New Order"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
