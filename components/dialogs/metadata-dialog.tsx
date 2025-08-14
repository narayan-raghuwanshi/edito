"use client"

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
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Settings } from "lucide-react"
import { PDFUtils } from "@/lib/pdf-utils"
import type { PDFFile } from "@/types/pdf"

interface MetadataDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  file: PDFFile
  onFileUpdate: (file: PDFFile) => void
}

interface PDFMetadata {
  title: string
  author: string
  subject: string
  keywords: string
  creator: string
  producer: string
  creationDate: string
  modificationDate: string
}

export function MetadataDialog({ open, onOpenChange, file, onFileUpdate }: MetadataDialogProps) {
  const [metadata, setMetadata] = useState<PDFMetadata>({
    title: "",
    author: "",
    subject: "",
    keywords: "",
    creator: "",
    producer: "",
    creationDate: "",
    modificationDate: "",
  })
  const [loading, setLoading] = useState(false)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (open) {
      loadMetadata()
    }
  }, [open])

  const loadMetadata = async () => {
    setLoading(true)
    try {
      const info = await PDFUtils.getMetadata(file)

      setMetadata({
        title: info.title || "",
        author: info.author || "",
        subject: info.subject || "",
        keywords: info.keywords || "",
        creator: info.creator || "",
        producer: info.producer || "",
        creationDate: info.creationDate ? info.creationDate.toISOString().split("T")[0] : "",
        modificationDate: info.modificationDate ? info.modificationDate.toISOString().split("T")[0] : "",
      })
    } catch (error) {
      console.error("Error loading metadata:", error)
    } finally {
      setLoading(false)
    }
  }

  const handleSave = async () => {
    setSaving(true)
    try {
      const updatedFile = await PDFUtils.updateMetadata(file, {
        title: metadata.title,
        author: metadata.author,
        subject: metadata.subject,
        keywords: metadata.keywords,
        creator: metadata.creator,
        producer: metadata.producer,
        creationDate: metadata.creationDate ? new Date(metadata.creationDate) : undefined,
        modificationDate: metadata.modificationDate ? new Date(metadata.modificationDate) : undefined,
      })

      onFileUpdate(updatedFile)
      onOpenChange(false)
    } catch (error) {
      console.error("Error updating metadata:", error)
    } finally {
      setSaving(false)
    }
  }

  const handleClose = () => {
    onOpenChange(false)
  }

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Edit PDF Metadata</DialogTitle>
          <DialogDescription>Modify the document properties and information</DialogDescription>
        </DialogHeader>

        {loading ? (
          <div className="flex items-center justify-center py-8">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
          </div>
        ) : (
          <div className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Document Information</CardTitle>
                <CardDescription>Basic document properties</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="title">Title</Label>
                    <Input
                      id="title"
                      value={metadata.title}
                      onChange={(e) => setMetadata({ ...metadata, title: e.target.value })}
                      placeholder="Document title"
                    />
                  </div>
                  <div>
                    <Label htmlFor="author">Author</Label>
                    <Input
                      id="author"
                      value={metadata.author}
                      onChange={(e) => setMetadata({ ...metadata, author: e.target.value })}
                      placeholder="Document author"
                    />
                  </div>
                </div>

                <div>
                  <Label htmlFor="subject">Subject</Label>
                  <Input
                    id="subject"
                    value={metadata.subject}
                    onChange={(e) => setMetadata({ ...metadata, subject: e.target.value })}
                    placeholder="Document subject"
                  />
                </div>

                <div>
                  <Label htmlFor="keywords">Keywords</Label>
                  <Textarea
                    id="keywords"
                    value={metadata.keywords}
                    onChange={(e) => setMetadata({ ...metadata, keywords: e.target.value })}
                    placeholder="Keywords separated by commas"
                    rows={2}
                  />
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Technical Information</CardTitle>
                <CardDescription>Application and creation details</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="creator">Creator</Label>
                    <Input
                      id="creator"
                      value={metadata.creator}
                      onChange={(e) => setMetadata({ ...metadata, creator: e.target.value })}
                      placeholder="Creating application"
                    />
                  </div>
                  <div>
                    <Label htmlFor="producer">Producer</Label>
                    <Input
                      id="producer"
                      value={metadata.producer}
                      onChange={(e) => setMetadata({ ...metadata, producer: e.target.value })}
                      placeholder="PDF producer"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="creation-date">Creation Date</Label>
                    <Input
                      id="creation-date"
                      type="date"
                      value={metadata.creationDate}
                      onChange={(e) => setMetadata({ ...metadata, creationDate: e.target.value })}
                    />
                  </div>
                  <div>
                    <Label htmlFor="modification-date">Modification Date</Label>
                    <Input
                      id="modification-date"
                      type="date"
                      value={metadata.modificationDate}
                      onChange={(e) => setMetadata({ ...metadata, modificationDate: e.target.value })}
                    />
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        )}

        <DialogFooter>
          <Button variant="outline" onClick={handleClose}>
            Cancel
          </Button>
          <Button onClick={handleSave} disabled={loading || saving}>
            <Settings className="h-4 w-4 mr-2" />
            {saving ? "Saving..." : "Save Metadata"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
