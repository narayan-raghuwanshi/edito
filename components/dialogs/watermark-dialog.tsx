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
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { Slider } from "@/components/ui/slider"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Droplets } from "lucide-react"
import { PDFUtils } from "@/lib/pdf-utils"
import type { PDFFile } from "@/types/pdf"

interface WatermarkDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  file: PDFFile
  onFileUpdate: (file: PDFFile) => void
}

export function WatermarkDialog({ open, onOpenChange, file, onFileUpdate }: WatermarkDialogProps) {
  const [watermarkType, setWatermarkType] = useState<"text" | "image">("text")
  const [text, setText] = useState("CONFIDENTIAL")
  const [fontSize, setFontSize] = useState([24])
  const [opacity, setOpacity] = useState([0.3])
  const [rotation, setRotation] = useState([45])
  const [position, setPosition] = useState("center")
  const [color, setColor] = useState("#ff0000")
  const [applying, setApplying] = useState(false)

  const handleApplyWatermark = async () => {
    setApplying(true)
    try {
      const updatedFile = await PDFUtils.addWatermark(file, {
        type: watermarkType,
        text,
        fontSize: fontSize[0],
        opacity: opacity[0],
        rotation: rotation[0],
        position,
        color,
      })

      onFileUpdate(updatedFile)
      onOpenChange(false)
    } catch (error) {
      console.error("Error applying watermark:", error)
    } finally {
      setApplying(false)
    }
  }

  const handleClose = () => {
    onOpenChange(false)
    setText("CONFIDENTIAL")
    setFontSize([24])
    setOpacity([0.3])
    setRotation([45])
    setPosition("center")
    setColor("#ff0000")
  }

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Add Watermark</DialogTitle>
          <DialogDescription>Add a text or image watermark to all pages</DialogDescription>
        </DialogHeader>

        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Watermark Type</CardTitle>
            </CardHeader>
            <CardContent>
              <RadioGroup value={watermarkType} onValueChange={(value) => setWatermarkType(value as "text" | "image")}>
                <div className="flex items-center space-x-2">
                  <RadioGroupItem value="text" id="text" />
                  <Label htmlFor="text">Text Watermark</Label>
                </div>
                <div className="flex items-center space-x-2">
                  <RadioGroupItem value="image" id="image" disabled />
                  <Label htmlFor="image" className="text-muted-foreground">
                    Image Watermark (Coming Soon)
                  </Label>
                </div>
              </RadioGroup>
            </CardContent>
          </Card>

          {watermarkType === "text" && (
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Text Settings</CardTitle>
                <CardDescription>Configure the appearance of your text watermark</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <Label htmlFor="watermark-text">Watermark Text</Label>
                  <Input
                    id="watermark-text"
                    value={text}
                    onChange={(e) => setText(e.target.value)}
                    placeholder="Enter watermark text"
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <Label>Font Size: {fontSize[0]}px</Label>
                    <Slider value={fontSize} onValueChange={setFontSize} max={72} min={8} step={2} className="mt-2" />
                  </div>
                  <div>
                    <Label htmlFor="color">Text Color</Label>
                    <Input
                      id="color"
                      type="color"
                      value={color}
                      onChange={(e) => setColor(e.target.value)}
                      className="h-10"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <Label>Opacity: {Math.round(opacity[0] * 100)}%</Label>
                    <Slider value={opacity} onValueChange={setOpacity} max={1} min={0.1} step={0.1} className="mt-2" />
                  </div>
                  <div>
                    <Label>Rotation: {rotation[0]}°</Label>
                    <Slider
                      value={rotation}
                      onValueChange={setRotation}
                      max={360}
                      min={-360}
                      step={15}
                      className="mt-2"
                    />
                  </div>
                </div>

                <div>
                  <Label>Position</Label>
                  <RadioGroup value={position} onValueChange={setPosition} className="mt-2">
                    <div className="grid grid-cols-3 gap-2">
                      <div className="flex items-center space-x-2">
                        <RadioGroupItem value="top-left" id="top-left" />
                        <Label htmlFor="top-left" className="text-sm">
                          Top Left
                        </Label>
                      </div>
                      <div className="flex items-center space-x-2">
                        <RadioGroupItem value="center" id="center" />
                        <Label htmlFor="center" className="text-sm">
                          Center
                        </Label>
                      </div>
                      <div className="flex items-center space-x-2">
                        <RadioGroupItem value="top-right" id="top-right" />
                        <Label htmlFor="top-right" className="text-sm">
                          Top Right
                        </Label>
                      </div>
                      <div className="flex items-center space-x-2">
                        <RadioGroupItem value="bottom-left" id="bottom-left" />
                        <Label htmlFor="bottom-left" className="text-sm">
                          Bottom Left
                        </Label>
                      </div>
                      <div></div>
                      <div className="flex items-center space-x-2">
                        <RadioGroupItem value="bottom-right" id="bottom-right" />
                        <Label htmlFor="bottom-right" className="text-sm">
                          Bottom Right
                        </Label>
                      </div>
                    </div>
                  </RadioGroup>
                </div>
              </CardContent>
            </Card>
          )}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={handleClose}>
            Cancel
          </Button>
          <Button onClick={handleApplyWatermark} disabled={applying || !text.trim()}>
            <Droplets className="h-4 w-4 mr-2" />
            {applying ? "Applying..." : "Apply Watermark"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
