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
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Progress } from "@/components/ui/progress"
import { Badge } from "@/components/ui/badge"
import { Zap } from "lucide-react"
import { PDFUtils } from "@/lib/pdf-utils"
import type { PDFFile } from "@/types/pdf"

interface CompressPdfDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  file: PDFFile
  onFileUpdate: (file: PDFFile) => void
}

export function CompressPdfDialog({ open, onOpenChange, file, onFileUpdate }: CompressPdfDialogProps) {
  const [compressionLevel, setCompressionLevel] = useState("medium")
  const [imageQuality, setImageQuality] = useState([75])
  const [compressing, setCompressing] = useState(false)
  const [progress, setProgress] = useState(0)
  const [compressedSize, setCompressedSize] = useState<number | null>(null)

  const compressionOptions = {
    low: { label: "Low Compression", description: "Minimal compression, best quality", quality: 90 },
    medium: { label: "Medium Compression", description: "Balanced compression and quality", quality: 75 },
    high: { label: "High Compression", description: "Maximum compression, smaller file", quality: 60 },
    custom: { label: "Custom", description: "Set your own compression level", quality: imageQuality[0] },
  }

  const handleCompress = async () => {
    setCompressing(true)
    setProgress(0)
    setCompressedSize(null)

    try {
      const quality =
        compressionLevel === "custom"
          ? imageQuality[0]
          : compressionOptions[compressionLevel as keyof typeof compressionOptions].quality

      // Simulate progress updates
      const progressInterval = setInterval(() => {
        setProgress((prev) => Math.min(prev + 10, 90))
      }, 200)

      const compressedFile = await PDFUtils.compressPDF(file, {
        imageQuality: quality / 100,
        removeUnusedObjects: true,
        optimizeImages: true,
        compressStreams: true,
      })

      clearInterval(progressInterval)
      setProgress(100)
      setCompressedSize(compressedFile.size)

      // Show results for a moment before updating
      setTimeout(() => {
        onFileUpdate(compressedFile)
        onOpenChange(false)
        handleClose()
      }, 1500)
    } catch (error) {
      console.error("Error compressing PDF:", error)
    } finally {
      setTimeout(() => setCompressing(false), 1500)
    }
  }

  const handleClose = () => {
    setCompressionLevel("medium")
    setImageQuality([75])
    setProgress(0)
    setCompressedSize(null)
    setCompressing(false)
  }

  const handleDialogClose = (open: boolean) => {
    if (!open && !compressing) {
      handleClose()
    }
    onOpenChange(open)
  }

  const originalSizeMB = file.size / 1024 / 1024
  const compressedSizeMB = compressedSize ? compressedSize / 1024 / 1024 : 0
  const compressionRatio = compressedSize ? ((file.size - compressedSize) / file.size) * 100 : 0

  return (
    <Dialog open={open} onOpenChange={handleDialogClose}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>Compress PDF</DialogTitle>
          <DialogDescription>Reduce file size while maintaining quality</DialogDescription>
        </DialogHeader>

        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Current File</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-medium truncate">{file.name}</p>
                  <p className="text-sm text-muted-foreground">{file.pages} pages</p>
                </div>
                <Badge variant="outline">{originalSizeMB.toFixed(2)} MB</Badge>
              </div>
            </CardContent>
          </Card>

          {!compressing && !compressedSize && (
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Compression Settings</CardTitle>
                <CardDescription>Choose your preferred compression level</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <Label className="text-base font-medium">Compression Level</Label>
                  <RadioGroup value={compressionLevel} onValueChange={setCompressionLevel} className="mt-2">
                    {Object.entries(compressionOptions).map(([key, option]) => (
                      <div key={key} className="flex items-center space-x-2">
                        <RadioGroupItem value={key} id={key} />
                        <div className="flex-1">
                          <Label htmlFor={key} className="font-medium">
                            {option.label}
                          </Label>
                          <p className="text-sm text-muted-foreground">{option.description}</p>
                        </div>
                      </div>
                    ))}
                  </RadioGroup>
                </div>

                {compressionLevel === "custom" && (
                  <div>
                    <Label className="text-base font-medium">Image Quality: {imageQuality[0]}%</Label>
                    <Slider
                      value={imageQuality}
                      onValueChange={setImageQuality}
                      max={100}
                      min={10}
                      step={5}
                      className="mt-2"
                    />
                    <p className="text-xs text-muted-foreground mt-1">
                      Lower values = smaller file size but reduced image quality
                    </p>
                  </div>
                )}
              </CardContent>
            </Card>
          )}

          {compressing && (
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Compressing PDF...</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium">Progress</span>
                    <span className="text-sm text-muted-foreground">{progress}%</span>
                  </div>
                  <Progress value={progress} />
                </div>
                <p className="text-sm text-muted-foreground">Optimizing images and removing unused objects...</p>
              </CardContent>
            </Card>
          )}

          {compressedSize && (
            <Card>
              <CardHeader>
                <CardTitle className="text-lg text-green-600">Compression Complete!</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="text-center">
                    <p className="text-sm text-muted-foreground">Original Size</p>
                    <p className="text-lg font-semibold">{originalSizeMB.toFixed(2)} MB</p>
                  </div>
                  <div className="text-center">
                    <p className="text-sm text-muted-foreground">Compressed Size</p>
                    <p className="text-lg font-semibold text-green-600">{compressedSizeMB.toFixed(2)} MB</p>
                  </div>
                </div>
                <div className="text-center">
                  <Badge variant="secondary" className="text-lg px-4 py-2">
                    {compressionRatio.toFixed(1)}% smaller
                  </Badge>
                </div>
                <p className="text-sm text-muted-foreground text-center">
                  Saved {(originalSizeMB - compressedSizeMB).toFixed(2)} MB
                </p>
              </CardContent>
            </Card>
          )}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => handleDialogClose(false)} disabled={compressing}>
            Cancel
          </Button>
          <Button onClick={handleCompress} disabled={compressing || !!compressedSize}>
            <Zap className="h-4 w-4 mr-2" />
            {compressing ? "Compressing..." : "Compress PDF"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
