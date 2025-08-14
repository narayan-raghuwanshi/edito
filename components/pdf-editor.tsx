"use client"

import { useState } from "react"
import { Card } from "@/components/ui/card"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { FileUpload } from "@/components/file-upload"
import { PDFViewer } from "@/components/pdf-viewer"
import { ToolsPanel } from "@/components/tools-panel"
import { FileManager } from "@/components/file-manager"
import type { PDFFile } from "@/types/pdf"

export function PDFEditor() {
  const [files, setFiles] = useState<PDFFile[]>([])
  const [selectedFile, setSelectedFile] = useState<PDFFile | null>(null)
  const [activeTab, setActiveTab] = useState("upload")

  const handleFilesUploaded = (newFiles: PDFFile[]) => {
    setFiles((prev) => [...prev, ...newFiles])
    if (newFiles.length > 0 && !selectedFile) {
      setSelectedFile(newFiles[0])
      setActiveTab("edit")
    }
  }

  const handleFileSelect = (file: PDFFile) => {
    setSelectedFile(file)
    setActiveTab("edit")
  }

  const handleFileUpdate = (updatedFile: PDFFile) => {
    setFiles((prev) => prev.map((f) => (f.id === updatedFile.id ? updatedFile : f)))
    setSelectedFile(updatedFile)
  }

  const handleFilesAdded = (newFiles: PDFFile[]) => {
    setFiles((prev) => [...prev, ...newFiles])
    // Switch to manage tab to show all the new files
    if (newFiles.length > 0) {
      setActiveTab("manage")
    }
  }

  const handleFileDelete = (fileId: string) => {
    setFiles((prev) => prev.filter((f) => f.id !== fileId))
    if (selectedFile?.id === fileId) {
      setSelectedFile(null)
      setActiveTab("upload")
    }
  }

  return (
    <div className="container mx-auto p-6 max-w-7xl">
      <div className="mb-8">
        <h1 className="text-4xl font-bold text-foreground mb-2">PDF Editor</h1>
        <p className="text-muted-foreground text-lg">Edit, merge, split, and transform your PDF files with ease</p>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
        <TabsList className="grid w-full grid-cols-3 mb-6">
          <TabsTrigger value="upload">Upload Files</TabsTrigger>
          <TabsTrigger value="edit" disabled={!selectedFile}>
            Edit PDF
          </TabsTrigger>
          <TabsTrigger value="manage">Manage Files</TabsTrigger>
        </TabsList>

        <TabsContent value="upload" className="space-y-6">
          <Card className="p-8">
            <FileUpload onFilesUploaded={handleFilesUploaded} />
          </Card>
        </TabsContent>

        <TabsContent value="edit" className="space-y-6">
          {selectedFile ? (
            <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
              <div className="lg:col-span-1">
                <ToolsPanel file={selectedFile} onFileUpdate={handleFileUpdate} onFilesAdded={handleFilesAdded} />
              </div>
              <div className="lg:col-span-3">
                <PDFViewer file={selectedFile} />
              </div>
            </div>
          ) : (
            <Card className="p-8 text-center">
              <p className="text-muted-foreground">No file selected</p>
            </Card>
          )}
        </TabsContent>

        <TabsContent value="manage" className="space-y-6">
          <FileManager
            files={files}
            onFileSelect={handleFileSelect}
            onFileDelete={handleFileDelete}
            onFileUpdate={handleFileUpdate}
          />
        </TabsContent>
      </Tabs>
    </div>
  )
}
