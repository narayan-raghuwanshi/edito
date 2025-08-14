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
import { Card } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { FileUpload } from "@/components/file-upload"
import { FileText, X, ArrowUp, ArrowDown } from "lucide-react"
import { PDFUtils } from "@/lib/pdf-utils"
import type { PDFFile } from "@/types/pdf"

interface MergeDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  currentFile: PDFFile
  onFileUpdate: (file: PDFFile) => void
}

export function MergeDialog({ open, onOpenChange, currentFile, onFileUpdate }: MergeDialogProps) {
  const [additionalFiles, setAdditionalFiles] = useState<PDFFile[]>([])
  const [outputName, setOutputName] = useState("merged_document.pdf")
  const [merging, setMerging] = useState(false)

  const handleFilesUploaded = (files: PDFFile[]) => {
    setAdditionalFiles((prev) => [...prev, ...files])
  }

  const removeFile = (fileId: string) => {
    setAdditionalFiles((prev) => prev.filter((f) => f.id !== fileId))
  }

  const moveFile = (index: number, direction: "up" | "down") => {
    setAdditionalFiles((prev) => {
      const newFiles = [...prev]
      const targetIndex = direction === "up" ? index - 1 : index + 1
      if (targetIndex >= 0 && targetIndex < newFiles.length) {
        ;[newFiles[index], newFiles[targetIndex]] = [newFiles[targetIndex], newFiles[index]]
      }
      return newFiles
    })
  }

  const handleMerge = async () => {
    if (additionalFiles.length === 0) return

    setMerging(true)
    try {
      const allFiles = [currentFile, ...additionalFiles]
      const mergedFile = await PDFUtils.mergePDFs({
        files: allFiles,
        outputName,
      })

      onFileUpdate(mergedFile)
      onOpenChange(false)
      setAdditionalFiles([])
      setOutputName("merged_document.pdf")
    } catch (error) {
      console.error("Error merging PDFs:", error)
    } finally {
      setMerging(false)
    }
  }

  const handleClose = () => {
    onOpenChange(false)
    setAdditionalFiles([])
    setOutputName("merged_document.pdf")
  }

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Merge PDF Files</DialogTitle>
          <DialogDescription>Combine multiple PDF files into a single document</DialogDescription>
        </DialogHeader>

        <div className="space-y-6">
          <div>
            <Label htmlFor="output-name">Output filename</Label>
            <Input
              id="output-name"
              value={outputName}
              onChange={(e) => setOutputName(e.target.value)}
              placeholder="merged_document.pdf"
            />
          </div>

          <div className="space-y-4">
            <div>
              <h4 className="font-medium mb-2">Files to merge (in order)</h4>
              <div className="space-y-2">
                {/* Current file (always first) */}
                <Card className="p-3">
                  <div className="flex items-center gap-3">
                    <div className="p-2 rounded bg-primary/10">
                      <FileText className="h-4 w-4 text-primary" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-medium truncate">{currentFile.name}</p>
                      <p className="text-sm text-muted-foreground">{currentFile.pages} pages</p>
                    </div>
                    <Badge variant="secondary">Current</Badge>
                  </div>
                </Card>

                {/* Additional files */}
                {additionalFiles.map((file, index) => (
                  <Card key={file.id} className="p-3">
                    <div className="flex items-center gap-3">
                      <div className="p-2 rounded bg-muted">
                        <FileText className="h-4 w-4" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="font-medium truncate">{file.name}</p>
                        <p className="text-sm text-muted-foreground">{file.pages} pages</p>
                      </div>
                      <div className="flex items-center gap-1">
                        <Button variant="ghost" size="sm" onClick={() => moveFile(index, "up")} disabled={index === 0}>
                          <ArrowUp className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => moveFile(index, "down")}
                          disabled={index === additionalFiles.length - 1}
                        >
                          <ArrowDown className="h-4 w-4" />
                        </Button>
                        <Button variant="ghost" size="sm" onClick={() => removeFile(file.id)}>
                          <X className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  </Card>
                ))}
              </div>
            </div>

            <div>
              <h4 className="font-medium mb-2">Add more PDF files</h4>
              <FileUpload onFilesUploaded={handleFilesUploaded} />
            </div>
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={handleClose}>
            Cancel
          </Button>
          <Button onClick={handleMerge} disabled={additionalFiles.length === 0 || merging}>
            {merging ? "Merging..." : `Merge ${additionalFiles.length + 1} Files`}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
