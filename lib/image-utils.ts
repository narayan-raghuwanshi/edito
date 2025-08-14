import { PDFDocument, type PDFImage } from "pdf-lib"
import type { PDFFile, ImageConversionOptions } from "@/types/pdf"

declare global {
  interface Window {
    pdfjsLib: any
  }
}

export class ImageUtils {
  private static async loadPDFJS() {
    if (typeof window !== "undefined" && !window.pdfjsLib) {
      // Load PDF.js from CDN
      await new Promise<void>((resolve, reject) => {
        const script = document.createElement("script")
        script.src = "https://unpkg.com/pdfjs-dist@3.11.174/build/pdf.min.js"
        script.onload = () => {
          // Configure worker
          window.pdfjsLib.GlobalWorkerOptions.workerSrc =
            "https://unpkg.com/pdfjs-dist@3.11.174/build/pdf.worker.min.js"
          resolve()
        }
        script.onerror = reject
        document.head.appendChild(script)
      })
    }
    return window.pdfjsLib
  }

  private static isArrayBufferDetached(buffer: ArrayBuffer): boolean {
    try {
      // Try to access the byteLength property
      // If the buffer is detached, this will throw an error
      return buffer.byteLength === 0 && buffer.constructor === ArrayBuffer
    } catch {
      return true
    }
  }

  private static createSafeArrayBuffer(buffer: ArrayBuffer): ArrayBuffer {
    try {
      // Test if we can create a view of the buffer
      new Uint8Array(buffer, 0, 1)
      return buffer
    } catch {
      // Buffer is detached, we can't recover it
      throw new Error("ArrayBuffer is detached and cannot be recovered")
    }
  }

  private static async validateAndCopyArrayBuffer(buffer: ArrayBuffer, file: PDFFile): Promise<ArrayBuffer> {
    console.log("ImageUtils: Validating ArrayBuffer for", file.name, {
      hasMainBuffer: !!buffer,
      mainBufferSize: buffer?.byteLength || 0,
      hasBackup: !!(file as any).dataBackup,
      backupSize: (file as any).dataBackup?.length || 0,
      hasOriginal: !!(file as any).originalFile,
    })

    // Try main buffer first
    if (buffer && buffer.byteLength > 0) {
      try {
        // Test if buffer is accessible
        new Uint8Array(buffer, 0, Math.min(1, buffer.byteLength))

        if (buffer.byteLength < 100) {
          console.warn("ImageUtils: Main ArrayBuffer is too small to be a valid PDF")
        } else {
          // Create a safe copy
          const copy = new ArrayBuffer(buffer.byteLength)
          new Uint8Array(copy).set(new Uint8Array(buffer))
          console.log("ImageUtils: Successfully validated and copied main ArrayBuffer")
          return copy
        }
      } catch (error) {
        console.warn("ImageUtils: Main ArrayBuffer is detached, trying backup recovery")
      }
    }

    // Try backup data recovery
    const fileWithBackup = file as any
    if (fileWithBackup.dataBackup && fileWithBackup.dataBackup.length > 0) {
      try {
        console.log("ImageUtils: Attempting backup data recovery")
        const backupArray = new Uint8Array(fileWithBackup.dataBackup)

        if (backupArray.length < 100) {
          console.warn("ImageUtils: Backup data is too small to be a valid PDF")
        } else {
          const recoveredBuffer = new ArrayBuffer(backupArray.length)
          new Uint8Array(recoveredBuffer).set(backupArray)
          console.log("ImageUtils: Successfully recovered from backup data")
          return recoveredBuffer
        }
      } catch (error) {
        console.warn("ImageUtils: Backup data recovery failed:", error)
      }
    }

    // Try original file recovery
    if (fileWithBackup.originalFile) {
      try {
        console.log("ImageUtils: Attempting original file recovery")
        const originalBuffer = await fileWithBackup.originalFile.arrayBuffer()
        if (originalBuffer.byteLength < 100) {
          console.warn("ImageUtils: Original file is too small to be a valid PDF")
        } else {
          console.log("ImageUtils: Successfully recovered from original file")
          return originalBuffer
        }
      } catch (error) {
        console.warn("ImageUtils: Original file recovery failed:", error)
      }
    }

    const errorDetails = {
      hasMainBuffer: !!buffer,
      mainBufferSize: buffer?.byteLength || 0,
      hasBackup: !!fileWithBackup.dataBackup,
      backupSize: fileWithBackup.dataBackup?.length || 0,
      hasOriginal: !!fileWithBackup.originalFile,
    }

    console.error("ImageUtils: All recovery attempts failed:", errorDetails)
    throw new Error(`Invalid PDF data for ${file.name}: PDF file is empty or corrupted`)
  }

  static async convertPDFToImages(
    file: PDFFile,
    options: ImageConversionOptions = { format: "png", quality: 0.9, dpi: 150 },
  ): Promise<Blob[]> {
    const images: Blob[] = []

    try {
      // Load PDF.js
      const pdfjsLib = await this.loadPDFJS()

      if (!file.data) {
        throw new Error("PDF data is null or undefined")
      }

      const arrayBuffer = await this.validateAndCopyArrayBuffer(file.data, file)

      if (arrayBuffer.byteLength === 0) {
        throw new Error("PDF file is empty (0 bytes)")
      }

      if (arrayBuffer.byteLength < 100) {
        throw new Error("PDF file is too small to be valid")
      }

      const uint8Array = new Uint8Array(arrayBuffer)

      const pdfHeader = new TextDecoder().decode(uint8Array.slice(0, 4))
      if (!pdfHeader.startsWith("%PDF")) {
        throw new Error("File does not appear to be a valid PDF (missing PDF header)")
      }

      const pdf = await pdfjsLib.getDocument({ data: uint8Array }).promise

      for (let pageNum = 1; pageNum <= pdf.numPages; pageNum++) {
        const page = await pdf.getPage(pageNum)
        const scale = options.dpi / 72 // Convert DPI to scale
        const viewport = page.getViewport({ scale })

        const canvas = document.createElement("canvas")
        const context = canvas.getContext("2d")!
        canvas.height = viewport.height
        canvas.width = viewport.width

        await page.render({
          canvasContext: context,
          viewport: viewport,
        }).promise

        const blob = await new Promise<Blob>((resolve) => {
          canvas.toBlob(
            (blob) => {
              resolve(blob!)
            },
            `image/${options.format}`,
            options.quality,
          )
        })

        images.push(blob)
      }
    } catch (error) {
      console.error("Error converting PDF to images:", error)
      throw new Error(`Error converting PDF to images: ${error instanceof Error ? error.message : "Unknown error"}`)
    }

    return images
  }

  static async convertImagesToPDF(imageFiles: File[]): Promise<PDFFile> {
    const pdfDoc = await PDFDocument.create()

    for (const imageFile of imageFiles) {
      const imageBytes = await imageFile.arrayBuffer()
      let image: PDFImage

      if (imageFile.type === "image/jpeg" || imageFile.type === "image/jpg") {
        image = await pdfDoc.embedJpg(imageBytes)
      } else if (imageFile.type === "image/png") {
        image = await pdfDoc.embedPng(imageBytes)
      } else {
        // Convert other formats to PNG first
        const canvas = document.createElement("canvas")
        const ctx = canvas.getContext("2d")!
        const img = new Image()

        await new Promise((resolve, reject) => {
          img.onload = resolve
          img.onerror = reject
          img.src = URL.createObjectURL(imageFile)
        })

        canvas.width = img.width
        canvas.height = img.height
        ctx.drawImage(img, 0, 0)

        const pngBlob = await new Promise<Blob>((resolve) => {
          canvas.toBlob((blob) => resolve(blob!), "image/png")
        })

        const pngBytes = await pngBlob.arrayBuffer()
        image = await pdfDoc.embedPng(pngBytes)

        URL.revokeObjectURL(img.src)
      }

      const page = pdfDoc.addPage([image.width, image.height])
      page.drawImage(image, {
        x: 0,
        y: 0,
        width: image.width,
        height: image.height,
      })
    }

    const pdfBytes = await pdfDoc.save()

    const arrayBuffer = new ArrayBuffer(pdfBytes.length)
    new Uint8Array(arrayBuffer).set(pdfBytes)
    const dataBackup = new Uint8Array(pdfBytes.length)
    dataBackup.set(pdfBytes)

    return {
      id: crypto.randomUUID(),
      name: "images_to_pdf.pdf",
      size: pdfBytes.length,
      type: "application/pdf",
      data: arrayBuffer,
      dataBackup: dataBackup,
      pages: pdfDoc.getPageCount(),
      createdAt: new Date(),
      modifiedAt: new Date(),
    }
  }

  static downloadImages(images: Blob[], baseName: string) {
    images.forEach((blob, index) => {
      const url = URL.createObjectURL(blob)
      const a = document.createElement("a")
      a.href = url
      a.download = `${baseName}_page_${index + 1}.png`
      document.body.appendChild(a)
      a.click()
      document.body.removeChild(a)
      URL.revokeObjectURL(url)
    })
  }
}
