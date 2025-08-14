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
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Checkbox } from "@/components/ui/checkbox"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Badge } from "@/components/ui/badge"
import { PDFUtils } from "@/lib/pdf-utils"
import type { PDFFile } from "@/types/pdf"

interface SplitDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  file: PDFFile
  onFilesAdded: (files: PDFFile[]) => void // Changed from onFileUpdate to onFilesAdded
}

export function SplitDialog({ open, onOpenChange, file, onFilesAdded }: SplitDialogProps) {
  const [selectedPages, setSelectedPages] = useState<Set<number>>(new Set())
  const [outputName, setOutputName] = useState("split_document")
  const [splitting, setSplitting] = useState(false)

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

  const handleSplit = async () => {
    if (selectedPages.size === 0) return

    setSplitting(true)
    try {
      const pagesToSplit = Array.from(selectedPages).sort((a, b) => a - b)
      const splitFiles = await PDFUtils.splitPDF({
        file,
        pages: pagesToSplit,
        outputName,
      })

      onFilesAdded(splitFiles)

      onOpenChange(false)
      setSelectedPages(new Set())
      setOutputName("split_document")
    } catch (error) {
      console.error("Error splitting PDF:", error)
    } finally {
      setSplitting(false)
    }
  }

  const handleClose = () => {
    onOpenChange(false)
    setSelectedPages(new Set())
    setOutputName("split_document")
  }

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Split PDF</DialogTitle>
          <DialogDescription>Select pages to extract into separate files</DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div>
            <Label htmlFor="output-name">Base filename</Label>
            <Input
              id="output-name"
              value={outputName}
              onChange={(e) => setOutputName(e.target.value)}
              placeholder="split_document"
            />
            <p className="text-xs text-muted-foreground mt-1">
              Files will be named: {outputName}_page_1.pdf, {outputName}_page_2.pdf, etc.
            </p>
          </div>

          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <Label>Select pages to extract</Label>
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
                      id={`page-${pageNumber}`}
                      checked={selectedPages.has(pageNumber)}
                      onCheckedChange={() => handlePageToggle(pageNumber)}
                    />
                    <Label htmlFor={`page-${pageNumber}`} className="text-sm">
                      {pageNumber}
                    </Label>
                  </div>
                ))}
              </div>
            </ScrollArea>
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={handleClose}>
            Cancel
          </Button>
          <Button onClick={handleSplit} disabled={selectedPages.size === 0 || splitting}>
            {splitting ? "Splitting..." : `Split ${selectedPages.size} Pages`}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
