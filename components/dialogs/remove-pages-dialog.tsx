"use client"

import { useState } from "react"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Label } from "@/components/ui/label"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Badge } from "@/components/ui/badge"
import { AlertTriangle } from "lucide-react"
import { PDFUtils } from "@/lib/pdf-utils"
import type { PDFFile } from "@/types/pdf"

interface RemovePagesDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  file: PDFFile
  onFileUpdate: (file: PDFFile) => void
}

export function RemovePagesDialog({ open, onOpenChange, file, onFileUpdate }: RemovePagesDialogProps) {
  const [selectedPages, setSelectedPages] = useState<Set<number>>(new Set())
  const [removing, setRemoving] = useState(false)

  const handlePageToggle = (pageNumber: number) => {
    setSelectedPages((prev) => {
      const newSet = new Set(prev)
      if (newSet.has(pageNumber)) {
        newSet.delete(pageNumber)
      } else {
        newSet.add(pageNumber)
      }
      return newSet
    })
  }

  const handleSelectAll = () => {
    if (selectedPages.size === file.pages) {
      setSelectedPages(new Set())
    } else {
      setSelectedPages(new Set(Array.from({ length: file.pages }, (_, i) => i + 1)))
    }
  }

  const handleRemove = async () => {
    if (selectedPages.size === 0 || selectedPages.size === file.pages) return

    setRemoving(true)
    try {
      const pagesToRemove = Array.from(selectedPages)
      const updatedFile = await PDFUtils.removePages(file, pagesToRemove)

      onFileUpdate(updatedFile)
      onOpenChange(false)
      setSelectedPages(new Set())
    } catch (error) {
      console.error("Error removing pages:", error)
    } finally {
      setRemoving(false)
    }
  }

  const handleClose = () => {
    onOpenChange(false)
    setSelectedPages(new Set())
  }

  const remainingPages = file.pages - selectedPages.size

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Remove Pages</DialogTitle>
          <DialogDescription>Select pages to remove from the PDF</DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          {selectedPages.size === file.pages && (
            <div className="flex items-center gap-2 p-3 bg-destructive/10 text-destructive rounded-md">
              <AlertTriangle className="h-4 w-4" />
              <p className="text-sm">You cannot remove all pages from a PDF</p>
            </div>
          )}

          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <Label>Select pages to remove</Label>
              <div className="flex items-center gap-2">
                <Button variant="outline" size="sm" onClick={handleSelectAll}>
                  {selectedPages.size === file.pages ? "Deselect All" : "Select All"}
                </Button>
                <Badge variant="secondary">{selectedPages.size} selected</Badge>
              </div>
            </div>

            <ScrollArea className="h-48 border rounded-md p-3">
              <div className="grid grid-cols-4 gap-2">
                {Array.from({ length: file.pages }, (_, i) => i + 1).map((pageNumber) => (
                  <div key={pageNumber} className="flex items-center space-x-2">
                    <Checkbox
                      id={`remove-page-${pageNumber}`}
                      checked={selectedPages.has(pageNumber)}
                      onCheckedChange={() => handlePageToggle(pageNumber)}
                    />
                    <Label htmlFor={`remove-page-${pageNumber}`} className="text-sm">
                      {pageNumber}
                    </Label>
                  </div>
                ))}
              </div>
            </ScrollArea>

            {selectedPages.size > 0 && (
              <div className="text-sm text-muted-foreground">
                {remainingPages} page{remainingPages !== 1 ? "s" : ""} will remain after removal
              </div>
            )}
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={handleClose}>
            Cancel
          </Button>
          <Button
            onClick={handleRemove}
            disabled={selectedPages.size === 0 || selectedPages.size === file.pages || removing}
            variant="destructive"
          >
            {removing ? "Removing..." : `Remove ${selectedPages.size} Pages`}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
