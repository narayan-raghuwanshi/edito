"use client"

import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Separator } from "@/components/ui/separator"
import {
  Download,
  Scissors,
  Merge,
  RotateCw,
  Trash2,
  FileText,
  ImageIcon,
  Move,
  Zap,
  Settings,
  Droplets,
  File,
  Calendar,
  HardDrive,
} from "lucide-react"
import { MergeDialog } from "@/components/dialogs/merge-dialog"
import { SplitDialog } from "@/components/dialogs/split-dialog"
import { RemovePagesDialog } from "@/components/dialogs/remove-pages-dialog"
import { RotateDialog } from "@/components/dialogs/rotate-dialog"
import { PdfToImagesDialog } from "@/components/dialogs/pdf-to-images-dialog"
import { ImagesToPdfDialog } from "@/components/dialogs/images-to-pdf-dialog"
import { RearrangePagesDialog } from "@/components/dialogs/rearrange-pages-dialog"
import { CompressPdfDialog } from "@/components/dialogs/compress-pdf-dialog"
import { MetadataDialog } from "@/components/dialogs/metadata-dialog"
import { WatermarkDialog } from "@/components/dialogs/watermark-dialog"
import { PDFUtils } from "@/lib/pdf-utils"
import type { PDFFile } from "@/types/pdf"

interface ToolsPanelProps {
  file: PDFFile
  onFileUpdate: (file: PDFFile) => void
  onFilesAdded?: (files: PDFFile[]) => void
}

export function ToolsPanel({ file, onFileUpdate, onFilesAdded }: ToolsPanelProps) {
  const [mergeDialogOpen, setMergeDialogOpen] = useState(false)
  const [splitDialogOpen, setSplitDialogOpen] = useState(false)
  const [removePagesDialogOpen, setRemovePagesDialogOpen] = useState(false)
  const [rotateDialogOpen, setRotateDialogOpen] = useState(false)
  const [pdfToImagesDialogOpen, setPdfToImagesDialogOpen] = useState(false)
  const [imagesToPdfDialogOpen, setImagesToPdfDialogOpen] = useState(false)
  const [rearrangePagesDialogOpen, setRearrangePagesDialogOpen] = useState(false)
  const [compressPdfDialogOpen, setCompressPdfDialogOpen] = useState(false)
  const [metadataDialogOpen, setMetadataDialogOpen] = useState(false)
  const [watermarkDialogOpen, setWatermarkDialogOpen] = useState(false)

  const handleDownload = () => {
    PDFUtils.downloadFile(file)
  }

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return "0 Bytes"
    const k = 1024
    const sizes = ["Bytes", "KB", "MB", "GB"]
    const i = Math.floor(Math.log(bytes) / Math.log(k))
    return Number.parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + " " + sizes[i]
  }

  const formatDate = (date: Date) => {
    return new Intl.DateTimeFormat("en-US", {
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    }).format(date)
  }

  const toolSections = [
    {
      title: "Quick Actions",
      icon: Zap,
      color: "text-blue-600",
      tools: [
        {
          icon: Download,
          label: "Download",
          description: "Save your PDF file",
          onClick: handleDownload,
          variant: "default" as const,
          color: "bg-blue-50 hover:bg-blue-100 text-blue-700 border-blue-200",
        },
        {
          icon: Zap,
          label: "Compress",
          description: "Reduce file size",
          onClick: () => setCompressPdfDialogOpen(true),
          variant: "outline" as const,
          color: "hover:bg-green-50 hover:text-green-700 hover:border-green-200",
        },
        {
          icon: Merge,
          label: "Merge",
          description: "Combine with other PDFs",
          onClick: () => setMergeDialogOpen(true),
          variant: "outline" as const,
          color: "hover:bg-purple-50 hover:text-purple-700 hover:border-purple-200",
        },
      ],
    },
    {
      title: "Edit Pages",
      icon: FileText,
      color: "text-orange-600",
      tools: [
        {
          icon: Scissors,
          label: "Split",
          description: "Extract pages to separate files",
          onClick: () => setSplitDialogOpen(true),
          variant: "outline" as const,
          color: "hover:bg-orange-50 hover:text-orange-700 hover:border-orange-200",
        },
        {
          icon: Trash2,
          label: "Remove",
          description: "Delete unwanted pages",
          onClick: () => setRemovePagesDialogOpen(true),
          variant: "outline" as const,
          color: "hover:bg-red-50 hover:text-red-700 hover:border-red-200",
        },
        {
          icon: Move,
          label: "Rearrange",
          description: "Change page order",
          onClick: () => setRearrangePagesDialogOpen(true),
          variant: "outline" as const,
          color: "hover:bg-indigo-50 hover:text-indigo-700 hover:border-indigo-200",
        },
        {
          icon: RotateCw,
          label: "Rotate",
          description: "Rotate pages",
          onClick: () => setRotateDialogOpen(true),
          variant: "outline" as const,
          color: "hover:bg-cyan-50 hover:text-cyan-700 hover:border-cyan-200",
        },
      ],
    },
    {
      title: "Convert & Export",
      icon: ImageIcon,
      color: "text-green-600",
      tools: [
        {
          icon: ImageIcon,
          label: "To Images",
          description: "Export pages as images",
          onClick: () => setPdfToImagesDialogOpen(true),
          variant: "outline" as const,
          color: "hover:bg-emerald-50 hover:text-emerald-700 hover:border-emerald-200",
        },
        {
          icon: FileText,
          label: "From Images",
          description: "Create PDF from images",
          onClick: () => setImagesToPdfDialogOpen(true),
          variant: "outline" as const,
          color: "hover:bg-teal-50 hover:text-teal-700 hover:border-teal-200",
        },
      ],
    },
    {
      title: "Advanced Tools",
      icon: Settings,
      color: "text-gray-600",
      tools: [
        {
          icon: Droplets,
          label: "Watermark",
          description: "Add text or image overlay",
          onClick: () => setWatermarkDialogOpen(true),
          variant: "outline" as const,
          color: "hover:bg-violet-50 hover:text-violet-700 hover:border-violet-200",
        },
        {
          icon: Settings,
          label: "Properties",
          description: "Edit document metadata",
          onClick: () => setMetadataDialogOpen(true),
          variant: "outline" as const,
          color: "hover:bg-slate-50 hover:text-slate-700 hover:border-slate-200",
        },
      ],
    },
  ]

  return (
    <div className="h-full overflow-y-auto">
      <div className="space-y-4 p-1">
        <Card className="border-2 border-primary/20 bg-gradient-to-br from-primary/5 to-primary/10">
          <CardHeader className="pb-3">
            <div className="flex items-center gap-2">
              <div className="p-2 rounded-lg bg-primary/10">
                <File className="h-5 w-5 text-primary" />
              </div>
              <div className="flex-1 min-w-0">
                <CardTitle className="text-lg font-semibold">Current File</CardTitle>
              </div>
            </div>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="space-y-2">
              <h3 className="font-semibold text-base truncate" title={file.name}>
                {file.name}
              </h3>
              <div className="grid grid-cols-2 gap-2">
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <FileText className="h-3.5 w-3.5" />
                  <span>{file.pages} pages</span>
                </div>
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <HardDrive className="h-3.5 w-3.5" />
                  <span>{formatFileSize(file.size)}</span>
                </div>
              </div>
              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                <Calendar className="h-3 w-3" />
                <span>Modified {formatDate(file.modifiedAt)}</span>
              </div>
            </div>
          </CardContent>
        </Card>

        {toolSections.map((section, sectionIndex) => (
          <Card key={section.title} className="border border-border/50">
            <CardHeader className="pb-3">
              <div className="flex items-center gap-2">
                <section.icon className={`h-4 w-4 ${section.color}`} />
                <CardTitle className="text-base font-semibold">{section.title}</CardTitle>
              </div>
            </CardHeader>
            <CardContent className="pt-0">
              <div className="space-y-2">
                {section.tools.map((tool, index) => {
                  const Icon = tool.icon
                  return (
                    <Button
                      key={tool.label}
                      variant={tool.variant}
                      onClick={tool.onClick}
                      disabled={tool.disabled}
                      className={`w-full justify-start h-auto p-3 text-left transition-all duration-200 ${
                        tool.variant === "default" ? tool.color : `border hover:shadow-sm ${tool.color}`
                      }`}
                    >
                      <Icon className="h-4 w-4 mr-3 flex-shrink-0" />
                      <div className="min-w-0 flex-1">
                        <div className="font-medium text-sm">{tool.label}</div>
                        <div className="text-xs text-muted-foreground mt-0.5 leading-tight">{tool.description}</div>
                      </div>
                    </Button>
                  )
                })}
              </div>
            </CardContent>
            {sectionIndex < toolSections.length - 1 && (
              <div className="px-6 pb-4">
                <Separator className="bg-border/30" />
              </div>
            )}
          </Card>
        ))}
      </div>

      <MergeDialog
        open={mergeDialogOpen}
        onOpenChange={setMergeDialogOpen}
        currentFile={file}
        onFileUpdate={onFileUpdate}
      />
      <SplitDialog
        open={splitDialogOpen}
        onOpenChange={setSplitDialogOpen}
        file={file}
        onFilesAdded={onFilesAdded || (() => {})}
      />
      <RemovePagesDialog
        open={removePagesDialogOpen}
        onOpenChange={setRemovePagesDialogOpen}
        file={file}
        onFileUpdate={onFileUpdate}
      />
      <RotateDialog
        open={rotateDialogOpen}
        onOpenChange={setRotateDialogOpen}
        file={file}
        onFileUpdate={onFileUpdate}
      />
      <PdfToImagesDialog open={pdfToImagesDialogOpen} onOpenChange={setPdfToImagesDialogOpen} file={file} />
      <ImagesToPdfDialog
        open={imagesToPdfDialogOpen}
        onOpenChange={setImagesToPdfDialogOpen}
        onFileUpdate={onFileUpdate}
      />
      <RearrangePagesDialog
        open={rearrangePagesDialogOpen}
        onOpenChange={setRearrangePagesDialogOpen}
        file={file}
        onFileUpdate={onFileUpdate}
      />
      <CompressPdfDialog
        open={compressPdfDialogOpen}
        onOpenChange={setCompressPdfDialogOpen}
        file={file}
        onFileUpdate={onFileUpdate}
      />
      <MetadataDialog
        open={metadataDialogOpen}
        onOpenChange={setMetadataDialogOpen}
        file={file}
        onFileUpdate={onFileUpdate}
      />
      <WatermarkDialog
        open={watermarkDialogOpen}
        onOpenChange={setWatermarkDialogOpen}
        file={file}
        onFileUpdate={onFileUpdate}
      />
    </div>
  )
}
