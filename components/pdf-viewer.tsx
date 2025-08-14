"use client"

import { useEffect, useRef, useState, useCallback } from "react"
import { Card } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Separator } from "@/components/ui/separator"
import { ZoomIn, ZoomOut, RotateCw, ChevronLeft, ChevronRight, Maximize2, Grid3X3 } from "lucide-react"
import type { PDFFile } from "@/types/pdf"
import { cn } from "@/lib/utils"

interface PDFViewerProps {
  file: PDFFile
}

interface PDFPageInfo {
  pageNumber: number
  canvas: HTMLCanvasElement
  selected: boolean
}

declare global {
  interface Window {
    pdfjsLib: any
  }
}

export function PDFViewer({ file }: PDFViewerProps) {
  const [pdf, setPdf] = useState<any>(null)
  const [currentPage, setCurrentPage] = useState(1)
  const [scale, setScale] = useState(1.2)
  const [rotation, setRotation] = useState(0)
  const [pages, setPages] = useState<PDFPageInfo[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [viewMode, setViewMode] = useState<"single" | "thumbnails">("single")
  const [selectedPages, setSelectedPages] = useState<Set<number>>(new Set())
  const [pdfjsLoaded, setPdfjsLoaded] = useState(false)
  const [singleViewReady, setSingleViewReady] = useState(false)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const containerRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const loadPDFJS = async () => {
      if (typeof window === "undefined" || window.pdfjsLib) {
        setPdfjsLoaded(true)
        return
      }

      try {
        // Load PDF.js library
        const script = document.createElement("script")
        script.src = "https://unpkg.com/pdfjs-dist@3.11.174/build/pdf.min.js"
        script.onload = () => {
          // Configure worker
          if (window.pdfjsLib) {
            window.pdfjsLib.GlobalWorkerOptions.workerSrc =
              "https://unpkg.com/pdfjs-dist@3.11.174/build/pdf.worker.min.js"
            setPdfjsLoaded(true)
          }
        }
        script.onerror = () => {
          setError("Failed to load PDF.js library")
        }
        document.head.appendChild(script)
      } catch (error) {
        console.error("Error loading PDF.js:", error)
        setError("Failed to load PDF.js library")
      }
    }

    loadPDFJS()
  }, [])

  // Load PDF using PDF.js
  useEffect(() => {
    const loadPDF = async () => {
      if (!pdfjsLoaded || !window.pdfjsLib) {
        return
      }

      setLoading(true)
      setError(null)
      setSingleViewReady(false)
      try {
        if (!file.data || !(file.data instanceof ArrayBuffer)) {
          throw new Error("Invalid PDF data format")
        }

        const uint8Array = new Uint8Array(file.data)

        const pdfDoc = await window.pdfjsLib.getDocument({
          data: uint8Array,
          verbosity: 0,
        }).promise

        setPdf(pdfDoc)

        const pageInfos: PDFPageInfo[] = []
        for (let i = 1; i <= pdfDoc.numPages; i++) {
          const page = await pdfDoc.getPage(i)
          const viewport = page.getViewport({ scale: 0.3 })
          const canvas = document.createElement("canvas")
          const context = canvas.getContext("2d")!

          canvas.height = viewport.height
          canvas.width = viewport.width

          await page.render({
            canvasContext: context,
            viewport: viewport,
          }).promise

          pageInfos.push({
            pageNumber: i,
            canvas,
            selected: false,
          })
        }

        setPages(pageInfos)
        setLoading(false)
        setTimeout(() => setSingleViewReady(true), 100)
      } catch (error) {
        console.error("Error loading PDF:", error)
        setError(error instanceof Error ? error.message : "Failed to load PDF")
        setLoading(false)
      }
    }

    if (file && file.data && pdfjsLoaded) {
      loadPDF()
    }
  }, [file, pdfjsLoaded])

  const renderPage = useCallback(
    async (pageNumber: number) => {
      if (!pdf || !canvasRef.current || !window.pdfjsLib) return

      try {
        const page = await pdf.getPage(pageNumber)
        const viewport = page.getViewport({ scale, rotation })
        const canvas = canvasRef.current
        const context = canvas.getContext("2d")!

        canvas.height = viewport.height
        canvas.width = viewport.width

        await page.render({
          canvasContext: context,
          viewport: viewport,
        }).promise
      } catch (error) {
        console.error("Error rendering page:", error)
      }
    },
    [pdf, scale, rotation],
  )

  useEffect(() => {
    if (pdf && viewMode === "single" && singleViewReady) {
      const timeoutId = setTimeout(() => {
        renderPage(currentPage)
      }, 50)
      return () => clearTimeout(timeoutId)
    }
  }, [pdf, currentPage, scale, rotation, renderPage, viewMode, singleViewReady])

  useEffect(() => {
    if (viewMode === "single" && pdf && !singleViewReady) {
      setTimeout(() => setSingleViewReady(true), 100)
    }
  }, [viewMode, pdf, singleViewReady])

  const handleZoomIn = () => {
    setScale((prev) => Math.min(prev + 0.2, 3))
  }

  const handleZoomOut = () => {
    setScale((prev) => Math.max(prev - 0.2, 0.5))
  }

  const handleRotate = () => {
    setRotation((prev) => (prev + 90) % 360)
  }

  const handlePageChange = (page: number) => {
    if (page >= 1 && page <= file.pages) {
      setCurrentPage(page)
    }
  }

  const handlePageSelect = (pageNumber: number) => {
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

  if (error) {
    return (
      <Card className="p-8 text-center">
        <div className="space-y-4">
          <div className="text-destructive">
            <p className="font-medium">Error loading PDF</p>
            <p className="text-sm text-muted-foreground mt-2">{error}</p>
          </div>
          <Button
            variant="outline"
            onClick={() => {
              setError(null)
              setLoading(true)
              setCurrentPage(1)
            }}
          >
            Try Again
          </Button>
        </div>
      </Card>
    )
  }

  if (loading || !pdfjsLoaded) {
    return (
      <Card className="p-8 text-center">
        <div className="space-y-4">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto"></div>
          <p className="text-muted-foreground">{!pdfjsLoaded ? "Loading PDF.js library..." : "Loading PDF..."}</p>
        </div>
      </Card>
    )
  }

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <Card className="p-4">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <Button
              variant={viewMode === "single" ? "default" : "outline"}
              size="sm"
              onClick={() => setViewMode("single")}
            >
              <Maximize2 className="h-4 w-4 mr-2" />
              Single
            </Button>
            <Button
              variant={viewMode === "thumbnails" ? "default" : "outline"}
              size="sm"
              onClick={() => setViewMode("thumbnails")}
            >
              <Grid3X3 className="h-4 w-4 mr-2" />
              Thumbnails
            </Button>
          </div>

          <div className="flex items-center gap-2">
            {viewMode === "single" && (
              <>
                <Button variant="outline" size="sm" onClick={() => handlePageChange(currentPage - 1)}>
                  <ChevronLeft className="h-4 w-4" />
                </Button>
                <div className="flex items-center gap-2">
                  <Input
                    type="number"
                    min={1}
                    max={file.pages}
                    value={currentPage}
                    onChange={(e) => handlePageChange(Number.parseInt(e.target.value) || 1)}
                    className="w-16 text-center"
                  />
                  <span className="text-sm text-muted-foreground">of {file.pages}</span>
                </div>
                <Button variant="outline" size="sm" onClick={() => handlePageChange(currentPage + 1)}>
                  <ChevronRight className="h-4 w-4" />
                </Button>
                <Separator orientation="vertical" className="h-6" />
              </>
            )}

            <Button variant="outline" size="sm" onClick={handleZoomOut}>
              <ZoomOut className="h-4 w-4" />
            </Button>
            <span className="text-sm text-muted-foreground min-w-0">{Math.round(scale * 100)}%</span>
            <Button variant="outline" size="sm" onClick={handleZoomIn}>
              <ZoomIn className="h-4 w-4" />
            </Button>
            <Button variant="outline" size="sm" onClick={handleRotate}>
              <RotateCw className="h-4 w-4" />
            </Button>
          </div>

          <div className="flex items-center gap-2">
            {viewMode === "thumbnails" && (
              <>
                <Button variant="outline" size="sm" onClick={handleSelectAll}>
                  {selectedPages.size === file.pages ? "Deselect All" : "Select All"}
                </Button>
                {selectedPages.size > 0 && <Badge variant="secondary">{selectedPages.size} selected</Badge>}
              </>
            )}
          </div>
        </div>
      </Card>

      {/* PDF Content */}
      <Card className="overflow-hidden">
        {viewMode === "single" ? (
          <div className="p-4">
            <div
              ref={containerRef}
              className="flex justify-center items-center min-h-[600px] bg-muted/20 rounded-lg overflow-auto"
            >
              {!singleViewReady ? (
                <div className="flex items-center justify-center">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
                  <span className="ml-2 text-muted-foreground">Preparing view...</span>
                </div>
              ) : (
                <canvas
                  ref={canvasRef}
                  className="max-w-full max-h-full shadow-lg"
                  style={{
                    transform: `rotate(${rotation}deg)`,
                  }}
                />
              )}
            </div>
          </div>
        ) : (
          <ScrollArea className="h-[600px]">
            <div className="p-4">
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
                {pages.map((pageInfo) => (
                  <div
                    key={pageInfo.pageNumber}
                    className={cn(
                      "relative group cursor-pointer rounded-lg border-2 transition-all",
                      selectedPages.has(pageInfo.pageNumber)
                        ? "border-primary bg-primary/5"
                        : "border-transparent hover:border-muted-foreground/50",
                    )}
                    onClick={() => handlePageSelect(pageInfo.pageNumber)}
                  >
                    <div className="p-2">
                      <div className="relative bg-white rounded shadow-sm overflow-hidden">
                        <canvas
                          ref={(canvas) => {
                            if (canvas && pageInfo.canvas) {
                              const ctx = canvas.getContext("2d")!
                              canvas.width = pageInfo.canvas.width
                              canvas.height = pageInfo.canvas.height
                              ctx.drawImage(pageInfo.canvas, 0, 0)
                            }
                          }}
                          className="w-full h-auto"
                        />
                        {selectedPages.has(pageInfo.pageNumber) && (
                          <div className="absolute inset-0 bg-primary/20 flex items-center justify-center">
                            <div className="bg-primary text-primary-foreground rounded-full w-6 h-6 flex items-center justify-center text-sm font-medium">
                              ✓
                            </div>
                          </div>
                        )}
                      </div>
                      <p className="text-center text-sm text-muted-foreground mt-2">Page {pageInfo.pageNumber}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </ScrollArea>
        )}
      </Card>
    </div>
  )
}
