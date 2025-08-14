"use client"

import { useCallback, useState } from "react"
import { useDropzone } from "react-dropzone"
import { Button } from "@/components/ui/button"
import { Progress } from "@/components/ui/progress"
import { Card } from "@/components/ui/card"
import { Upload, FileText, ImageIcon, X } from "lucide-react"
import { PDFUtils } from "@/lib/pdf-utils"
import { ImageUtils } from "@/lib/image-utils"
import type { PDFFile } from "@/types/pdf"
import { cn } from "@/lib/utils"

interface FileUploadProps {
  onFilesUploaded: (files: PDFFile[]) => void
}

interface UploadingFile {
  file: File
  progress: number
  status: "uploading" | "processing" | "complete" | "error"
  error?: string
}

export function FileUpload({ onFilesUploaded }: FileUploadProps) {
  const [uploadingFiles, setUploadingFiles] = useState<UploadingFile[]>([])

  const processFiles = useCallback(
    async (files: File[]) => {
      const initialUploading = files.map((file) => ({
        file,
        progress: 0,
        status: "uploading" as const,
      }))

      setUploadingFiles(initialUploading)

      const processedFiles: PDFFile[] = []

      for (let i = 0; i < files.length; i++) {
        const file = files[i]

        try {
          // Update progress to processing
          setUploadingFiles((prev) =>
            prev.map((f, index) => (index === i ? { ...f, progress: 50, status: "processing" } : f)),
          )

          let pdfFile: PDFFile

          if (file.type === "application/pdf") {
            pdfFile = await PDFUtils.createPDFFile(file)
            pdfFile.originalFile = file
          } else if (file.type.startsWith("image/")) {
            // Convert single image to PDF
            pdfFile = await ImageUtils.convertImagesToPDF([file])
            pdfFile.name = `${file.name.replace(/\.[^/.]+$/, "")}.pdf`
            pdfFile.originalFile = file
          } else {
            throw new Error("Unsupported file type")
          }

          processedFiles.push(pdfFile)

          // Update progress to complete
          setUploadingFiles((prev) =>
            prev.map((f, index) => (index === i ? { ...f, progress: 100, status: "complete" } : f)),
          )
        } catch (error) {
          setUploadingFiles((prev) =>
            prev.map((f, index) =>
              index === i
                ? {
                    ...f,
                    status: "error",
                    error: error instanceof Error ? error.message : "Unknown error",
                  }
                : f,
            ),
          )
        }
      }

      // Call callback with successfully processed files
      if (processedFiles.length > 0) {
        onFilesUploaded(processedFiles)
      }

      // Clear uploading files after a delay
      setTimeout(() => {
        setUploadingFiles([])
      }, 2000)
    },
    [onFilesUploaded],
  )

  const onDrop = useCallback(
    (acceptedFiles: File[]) => {
      processFiles(acceptedFiles)
    },
    [processFiles],
  )

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      "application/pdf": [".pdf"],
      "image/*": [".png", ".jpg", ".jpeg", ".webp", ".bmp", ".tiff"],
    },
    multiple: true,
  })

  const removeUploadingFile = (index: number) => {
    setUploadingFiles((prev) => prev.filter((_, i) => i !== index))
  }

  return (
    <div className="space-y-6">
      <div
        {...getRootProps()}
        className={cn(
          "border-2 border-dashed rounded-lg p-12 text-center cursor-pointer transition-colors",
          isDragActive
            ? "border-primary bg-primary/5"
            : "border-muted-foreground/25 hover:border-primary/50 hover:bg-muted/50",
        )}
      >
        <input {...getInputProps()} />
        <div className="flex flex-col items-center gap-4">
          <div className="p-4 rounded-full bg-primary/10">
            <Upload className="h-8 w-8 text-primary" />
          </div>
          <div className="space-y-2">
            <h3 className="text-xl font-semibold">{isDragActive ? "Drop files here" : "Upload PDF files or images"}</h3>
            <p className="text-muted-foreground">Drag and drop your files here, or click to browse</p>
            <p className="text-sm text-muted-foreground">Supports PDF, PNG, JPG, JPEG, WebP, BMP, TIFF</p>
          </div>
          <Button variant="outline" size="lg">
            Choose Files
          </Button>
        </div>
      </div>

      {uploadingFiles.length > 0 && (
        <div className="space-y-3">
          <h4 className="font-medium">Processing Files</h4>
          {uploadingFiles.map((uploadingFile, index) => (
            <Card key={index} className="p-4">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded bg-muted">
                  {uploadingFile.file.type === "application/pdf" ? (
                    <FileText className="h-4 w-4" />
                  ) : (
                    <ImageIcon className="h-4 w-4" />
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-medium truncate">{uploadingFile.file.name}</p>
                  <p className="text-sm text-muted-foreground">
                    {(uploadingFile.file.size / 1024 / 1024).toFixed(2)} MB
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  {uploadingFile.status === "error" ? (
                    <div className="text-destructive text-sm">{uploadingFile.error}</div>
                  ) : (
                    <div className="flex items-center gap-2 min-w-0">
                      <Progress value={uploadingFile.progress} className="w-20" />
                      <span className="text-sm text-muted-foreground whitespace-nowrap">
                        {uploadingFile.status === "uploading" && "Uploading..."}
                        {uploadingFile.status === "processing" && "Processing..."}
                        {uploadingFile.status === "complete" && "Complete"}
                      </span>
                    </div>
                  )}
                  <Button variant="ghost" size="sm" onClick={() => removeUploadingFile(index)}>
                    <X className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}
