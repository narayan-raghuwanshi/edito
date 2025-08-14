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
import { Slider } from "@/components/ui/slider"
import { Checkbox } from "@/components/ui/checkbox"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Badge } from "@/components/ui/badge"
import { Progress } from "@/components/ui/progress"
import { Download, ImageIcon } from "lucide-react"
import { ImageUtils } from "@/lib/image-utils"
import type { PDFFile, ImageConversionOptions } from "@/types/pdf"

interface PdfToImagesDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  file: PDFFile
}

export function PdfToImagesDialog({ open, onOpenChange, file }: PdfToImagesDialogProps) {
  const [selectedPages, setSelectedPages] = useState<Set<number>>(
    new Set(Array.from({ length: file.pages }, (_, i) => i + 1)),
  )
  const [format, setFormat] = useState<"png" | "jpeg" | "webp">("png")
  const [quality, setQuality] = useState([90])
  const [dpi, setDpi] = useState([150])
  const [converting, setConverting] = useState(false)
  const [progress, setProgress] = useState(0)
  const [convertedImages, setConvertedImages] = useState<Blob[]>([])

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

  const handleConvert = async () => {
    if (selectedPages.size === 0) return

    setConverting(true)
    setProgress(0)
    setConvertedImages([])

    try {
      const options: ImageConversionOptions = {
        format,
        quality: quality[0] / 100,
        dpi: dpi[0],
      }

      // Create a temporary PDF with only selected pages
      const selectedPageNumbers = Array.from(selectedPages).sort((a, b) => a - b)

      // For now, convert all pages and filter later
      // In a real implementation, you'd want to optimize this
      const allImages = await ImageUtils.convertPDFToImages(file, options)

      // Filter to only selected pages
      const filteredImages = allImages.filter((_, index) => selectedPageNumbers.includes(index + 1))

      setConvertedImages(filteredImages)
      setProgress(100)
    } catch (error) {
      console.error("Error converting PDF to images:", error)
    } finally {
      setConverting(false)
    }
  }

  const handleDownloadAll = () => {
    if (convertedImages.length === 0) return

    const baseName = file.name.replace(".pdf", "")
    ImageUtils.downloadImages(convertedImages, baseName)
  }

  const handleClose = () => {
    onOpenChange(false)
    setSelectedPages(new Set(Array.from({ length: file.pages }, (_, i) => i + 1)))
    setFormat("png")
    setQuality([90])
    setDpi([150])
    setConvertedImages([])
    setProgress(0)
  }

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Convert PDF to Images</DialogTitle>
          <DialogDescription>Export PDF pages as image files</DialogDescription>
        </DialogHeader>

        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-4">
              <div>
                <Label className="text-base font-medium">Image Format</Label>
                <RadioGroup value={format} onValueChange={(value) => setFormat(value as "png" | "jpeg" | "webp")}>
                  <div className="flex items-center space-x-2">
                    <RadioGroupItem value="png" id="png" />
                    <Label htmlFor="png">PNG (Lossless, larger files)</Label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <RadioGroupItem value="jpeg" id="jpeg" />
                    <Label htmlFor="jpeg">JPEG (Smaller files)</Label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <RadioGroupItem value="webp" id="webp" />
                    <Label htmlFor="webp">WebP (Modern format)</Label>
                  </div>
                </RadioGroup>
              </div>

              {format !== "png" && (
                <div>
                  <Label className="text-base font-medium">Quality: {quality[0]}%</Label>
                  <Slider value={quality} onValueChange={setQuality} max={100} min={10} step={5} className="mt-2" />
                </div>
              )}

              <div>
                <Label className="text-base font-medium">Resolution: {dpi[0]} DPI</Label>
                <Slider value={dpi} onValueChange={setDpi} max={300} min={72} step={25} className="mt-2" />
                <p className="text-xs text-muted-foreground mt-1">Higher DPI = better quality but larger files</p>
              </div>
            </div>

            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <Label className="text-base font-medium">Select Pages</Label>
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
                        id={`convert-page-${pageNumber}`}
                        checked={selectedPages.has(pageNumber)}
                        onCheckedChange={() => handlePageToggle(pageNumber)}
                      />
                      <Label htmlFor={`convert-page-${pageNumber}`} className="text-sm">
                        {pageNumber}
                      </Label>
                    </div>
                  ))}
                </div>
              </ScrollArea>
            </div>
          </div>

          {converting && (
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label>Converting pages...</Label>
                <span className="text-sm text-muted-foreground">{progress}%</span>
              </div>
              <Progress value={progress} />
            </div>
          )}

          {convertedImages.length > 0 && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <Label className="text-base font-medium">Conversion Complete</Label>
                <Badge variant="secondary">{convertedImages.length} images ready</Badge>
              </div>
              <Button onClick={handleDownloadAll} className="w-full">
                <Download className="h-4 w-4 mr-2" />
                Download All Images
              </Button>
            </div>
          )}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={handleClose}>
            {convertedImages.length > 0 ? "Close" : "Cancel"}
          </Button>
          <Button onClick={handleConvert} disabled={selectedPages.size === 0 || converting}>
            <ImageIcon className="h-4 w-4 mr-2" />
            {converting ? "Converting..." : `Convert ${selectedPages.size} Pages`}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
