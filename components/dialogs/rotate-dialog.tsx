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
import { Label } from "@/components/ui/label"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { Checkbox } from "@/components/ui/checkbox"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Badge } from "@/components/ui/badge"
import { RotateCw } from "lucide-react"
import { PDFUtils } from "@/lib/pdf-utils"
import type { PDFFile } from "@/types/pdf"

interface RotateDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  file: PDFFile
  onFileUpdate: (file: PDFFile) => void
}

export function RotateDialog({ open, onOpenChange, file, onFileUpdate }: RotateDialogProps) {
  const [selectedPages, setSelectedPages] = useState<Set<number>>(new Set([1]))
  const [rotation, setRotation] = useState("90")
  const [rotating, setRotating] = useState(false)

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

  const handleRotate = async () => {
    if (selectedPages.size === 0) return

    setRotating(true)
    try {
      let updatedFile = file

      // Rotate each selected page
      for (const pageNumber of Array.from(selectedPages).sort((a, b) => a - b)) {
        updatedFile = await PDFUtils.rotatePage(updatedFile, pageNumber, Number.parseInt(rotation))
      }

      onFileUpdate(updatedFile)
      onOpenChange(false)
      setSelectedPages(new Set([1]))
      setRotation("90")
    } catch (error) {
      console.error("Error rotating pages:", error)
    } finally {
      setRotating(false)
    }
  }

  const handleClose = () => {
    onOpenChange(false)
    setSelectedPages(new Set([1]))
    setRotation("90")
  }

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Rotate Pages</DialogTitle>
          <DialogDescription>Select pages and rotation angle</DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="space-y-3">
            <Label>Rotation angle</Label>
            <RadioGroup value={rotation} onValueChange={setRotation}>
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="90" id="90" />
                <Label htmlFor="90">90° clockwise</Label>
              </div>
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="180" id="180" />
                <Label htmlFor="180">180°</Label>
              </div>
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="270" id="270" />
                <Label htmlFor="270">270° clockwise (90° counter-clockwise)</Label>
              </div>
            </RadioGroup>
          </div>

          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <Label>Select pages to rotate</Label>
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
                      id={`rotate-page-${pageNumber}`}
                      checked={selectedPages.has(pageNumber)}
                      onCheckedChange={() => handlePageToggle(pageNumber)}
                    />
                    <Label htmlFor={`rotate-page-${pageNumber}`} className="text-sm">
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
          <Button onClick={handleRotate} disabled={selectedPages.size === 0 || rotating}>
            <RotateCw className="h-4 w-4 mr-2" />
            {rotating ? "Rotating..." : `Rotate ${selectedPages.size} Pages`}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
