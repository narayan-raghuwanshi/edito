"use client"

import { useState, useCallback } from "react"
import { useDropzone } from "react-dropzone"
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
import { ScrollArea } from "@/components/ui/scroll-area"
import { Badge } from "@/components/ui/badge"
import { Upload, X, ArrowUp, ArrowDown, FileText } from "lucide-react"
import { ImageUtils } from "@/lib/image-utils"
import type { PDFFile } from "@/types/pdf"
import { cn } from "@/lib/utils"

interface ImagesToPdfDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  onFileUpdate: (file: PDFFile) => void
}

interface ImageFile {
  id: string
  file: File
  preview: string
}

export function ImagesToPdfDialog({ open, onOpenChange, onFileUpdate }: ImagesToPdfDialogProps) {
  const [imageFiles, setImageFiles] = useState<ImageFile[]>([])
  const [outputName, setOutputName] = useState("images_to_pdf.pdf")
  const [converting, setConverting] = useState(false)

  const onDrop = useCallback((acceptedFiles: File[]) => {
    const newImageFiles = acceptedFiles.map((file) => ({
      id: crypto.randomUUID(),
      file,
      preview: URL.createObjectURL(file),
    }))
    setImageFiles((prev) => [...prev, ...newImageFiles])
  }, [])

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      "image/*": [".png", ".jpg", ".jpeg", ".webp", ".bmp", ".tiff", ".gif"],
    },
    multiple: true,
  })

  const removeImage = (id: string) => {
    setImageFiles((prev) => {
      const updated = prev.filter((img) => img.id !== id)
      // Clean up preview URL
      const removed = prev.find((img) => img.id === id)
      if (removed) {
        URL.revokeObjectURL(removed.preview)
      }
      return updated
    })
  }

  const moveImage = (index: number, direction: "up" | "down") => {
    setImageFiles((prev) => {
      const newFiles = [...prev]
      const targetIndex = direction === "up" ? index - 1 : index + 1
      if (targetIndex >= 0 && targetIndex < newFiles.length) {
        ;[newFiles[index], newFiles[targetIndex]] = [newFiles[targetIndex], newFiles[index]]
      }
      return newFiles
    })
  }

  const handleConvert = async () => {
    if (imageFiles.length === 0) return

    setConverting(true)
    try {
      const files = imageFiles.map((img) => img.file)
      const pdfFile = await ImageUtils.convertImagesToPDF(files)
      pdfFile.name = outputName

      onFileUpdate(pdfFile)
      onOpenChange(false)
      handleClose()
    } catch (error) {
      console.error("Error converting images to PDF:", error)
    } finally {
      setConverting(false)
    }
  }

  const handleClose = () => {
    // Clean up preview URLs
    imageFiles.forEach((img) => URL.revokeObjectURL(img.preview))
    setImageFiles([])
    setOutputName("images_to_pdf.pdf")
    setConverting(false)
  }

  const handleDialogClose = (open: boolean) => {
    if (!open) {
      handleClose()
    }
    onOpenChange(open)
  }

  return (
    <Dialog open={open} onOpenChange={handleDialogClose}>
      <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Convert Images to PDF</DialogTitle>
          <DialogDescription>Upload images and combine them into a single PDF document</DialogDescription>
        </DialogHeader>

        <div className="space-y-6">
          <div>
            <Label htmlFor="pdf-name">PDF filename</Label>
            <Input
              id="pdf-name"
              value={outputName}
              onChange={(e) => setOutputName(e.target.value)}
              placeholder="images_to_pdf.pdf"
            />
          </div>

          <div className="space-y-4">
            <div>
              <Label className="text-base font-medium">Upload Images</Label>
              <div
                {...getRootProps()}
                className={cn(
                  "border-2 border-dashed rounded-lg p-8 text-center cursor-pointer transition-colors mt-2",
                  isDragActive
                    ? "border-primary bg-primary/5"
                    : "border-muted-foreground/25 hover:border-primary/50 hover:bg-muted/50",
                )}
              >
                <input {...getInputProps()} />
                <div className="flex flex-col items-center gap-3">
                  <div className="p-3 rounded-full bg-primary/10">
                    <Upload className="h-6 w-6 text-primary" />
                  </div>
                  <div className="space-y-1">
                    <p className="font-medium">{isDragActive ? "Drop images here" : "Upload image files"}</p>
                    <p className="text-sm text-muted-foreground">Drag and drop or click to browse</p>
                    <p className="text-xs text-muted-foreground">Supports PNG, JPG, JPEG, WebP, BMP, TIFF, GIF</p>
                  </div>
                </div>
              </div>
            </div>

            {imageFiles.length > 0 && (
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <Label className="text-base font-medium">Images ({imageFiles.length})</Label>
                  <Badge variant="secondary">Pages will be in this order</Badge>
                </div>

                <ScrollArea className="h-64 border rounded-md p-3">
                  <div className="space-y-2">
                    {imageFiles.map((imageFile, index) => (
                      <Card key={imageFile.id} className="p-3">
                        <div className="flex items-center gap-3">
                          <div className="w-12 h-12 rounded border overflow-hidden flex-shrink-0">
                            <img
                              src={imageFile.preview || "/placeholder.svg"}
                              alt={imageFile.file.name}
                              className="w-full h-full object-cover"
                            />
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="font-medium truncate">{imageFile.file.name}</p>
                            <p className="text-sm text-muted-foreground">
                              {(imageFile.file.size / 1024 / 1024).toFixed(2)} MB
                            </p>
                          </div>
                          <div className="flex items-center gap-1">
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => moveImage(index, "up")}
                              disabled={index === 0}
                            >
                              <ArrowUp className="h-4 w-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => moveImage(index, "down")}
                              disabled={index === imageFiles.length - 1}
                            >
                              <ArrowDown className="h-4 w-4" />
                            </Button>
                            <Button variant="ghost" size="sm" onClick={() => removeImage(imageFile.id)}>
                              <X className="h-4 w-4" />
                            </Button>
                          </div>
                        </div>
                      </Card>
                    ))}
                  </div>
                </ScrollArea>
              </div>
            )}
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => handleDialogClose(false)}>
            Cancel
          </Button>
          <Button onClick={handleConvert} disabled={imageFiles.length === 0 || converting}>
            <FileText className="h-4 w-4 mr-2" />
            {converting ? "Converting..." : `Create PDF from ${imageFiles.length} Images`}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
