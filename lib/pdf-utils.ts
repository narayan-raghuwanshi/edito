import { PDFDocument } from "pdf-lib"
import type { PDFFile, MergeOptions, SplitOptions } from "@/types/pdf"

interface WatermarkOptions {
  type: "text" | "image"
  text?: string
  fontSize?: number
  opacity?: number
  rotation?: number
  position?: string
  color?: string
}

interface CompressionOptions {
  imageQuality: number
  removeUnusedObjects: boolean
  optimizeImages: boolean
  compressStreams: boolean
}

interface PDFMetadata {
  title?: string
  author?: string
  subject?: string
  keywords?: string
  creator?: string
  producer?: string
  creationDate?: Date
  modificationDate?: Date
}

export class PDFUtils {
  private static async validateAndCopyArrayBuffer(
    buffer: ArrayBuffer,
    fileName?: string,
    file?: PDFFile,
  ): Promise<ArrayBuffer> {
    // Try main buffer first
    if (buffer && buffer.byteLength > 0) {
      try {
        // Test if buffer is detached by trying to create a view
        new Uint8Array(buffer)
        const copy = new ArrayBuffer(buffer.byteLength)
        new Uint8Array(copy).set(new Uint8Array(buffer))
        console.log(`Successfully used main ArrayBuffer for ${fileName}`)
        return copy
      } catch (error) {
        console.warn(`Main ArrayBuffer is detached for ${fileName}, trying recovery...`, error)
      }
    } else {
      console.warn(`Main ArrayBuffer is empty or null for ${fileName}`)
    }

    if (file?.dataBackup && file.dataBackup.length > 0) {
      console.log(`Attempting recovery from backup for ${fileName}, backup size: ${file.dataBackup.length}`)
      try {
        // Ensure dataBackup is a valid Uint8Array
        const backupArray = file.dataBackup instanceof Uint8Array ? file.dataBackup : new Uint8Array(file.dataBackup)
        const recoveredBuffer = new ArrayBuffer(backupArray.length)
        new Uint8Array(recoveredBuffer).set(backupArray)

        // Validate the recovered buffer by trying to create a view
        new Uint8Array(recoveredBuffer)
        console.log(`Successfully recovered ArrayBuffer from backup for ${fileName}`)
        return recoveredBuffer
      } catch (error) {
        console.error(`Failed to recover from backup for ${fileName}:`, error)
      }
    } else {
      console.warn(`No backup data available for ${fileName}`)
    }

    // Try recovery from original file
    if (file?.originalFile) {
      console.log(`Attempting recovery from original file for ${fileName}`)
      try {
        const originalBuffer = await file.originalFile.arrayBuffer()
        const copy = new ArrayBuffer(originalBuffer.byteLength)
        new Uint8Array(copy).set(new Uint8Array(originalBuffer))
        console.log(`Successfully recovered ArrayBuffer from original file for ${fileName}`)
        return copy
      } catch (error) {
        console.error(`Failed to recover from original file for ${fileName}:`, error)
      }
    } else {
      console.warn(`No original file available for ${fileName} (this is normal for generated PDFs)`)
    }

    const errorDetails = {
      fileName,
      hasMainBuffer: !!buffer,
      mainBufferSize: buffer?.byteLength || 0,
      hasBackup: !!file?.dataBackup,
      backupSize: file?.dataBackup?.length || 0,
      hasOriginal: !!file?.originalFile,
    }
    console.error("All recovery attempts failed:", errorDetails)

    throw new Error(
      `Invalid PDF data${fileName ? ` for ${fileName}` : ""}: ArrayBuffer is corrupted and cannot be recovered. Details: ${JSON.stringify(errorDetails)}`,
    )
  }

  static async loadPDFFromBuffer(buffer: ArrayBuffer, file?: PDFFile): Promise<PDFDocument> {
    const validBuffer = await this.validateAndCopyArrayBuffer(buffer, file?.name, file)
    return await PDFDocument.load(validBuffer)
  }

  static async createPDFFile(file: File): Promise<PDFFile> {
    const buffer = await file.arrayBuffer()
    // Create a proper copy immediately
    const copiedBuffer = new ArrayBuffer(buffer.byteLength)
    new Uint8Array(copiedBuffer).set(new Uint8Array(buffer))

    const pdfDoc = await this.loadPDFFromBuffer(copiedBuffer)

    return {
      id: crypto.randomUUID(),
      name: file.name,
      size: copiedBuffer.byteLength,
      type: file.type,
      data: copiedBuffer,
      pages: pdfDoc.getPageCount(),
      createdAt: new Date(),
      modifiedAt: new Date(),
      originalFile: file, // Store original file for recovery
      dataBackup: new Uint8Array(copiedBuffer), // Store backup as Uint8Array
    }
  }

  static async mergePDFs(options: MergeOptions): Promise<PDFFile> {
    const mergedPdf = await PDFDocument.create()

    for (const file of options.files) {
      console.log(`Validating file for merge: ${file.name}`, {
        fileSize: file.size,
        dataExists: !!file.data,
        dataLength: file.data?.byteLength || 0,
        hasBackup: !!file.dataBackup,
        hasOriginal: !!file.originalFile,
      })

      const validBuffer = await this.validateAndCopyArrayBuffer(file.data, file.name, file)
      const pdf = await PDFDocument.load(validBuffer)
      const pages = await mergedPdf.copyPages(pdf, pdf.getPageIndices())
      pages.forEach((page) => mergedPdf.addPage(page))
    }

    const pdfBytes = await mergedPdf.save()

    const arrayBuffer = new ArrayBuffer(pdfBytes.length)
    const uint8View = new Uint8Array(arrayBuffer)
    uint8View.set(pdfBytes)

    // Create a separate backup copy to prevent sharing references
    const backupData = new Uint8Array(pdfBytes.length)
    backupData.set(pdfBytes)

    const mergedFile: PDFFile = {
      id: crypto.randomUUID(),
      name: options.outputName,
      size: pdfBytes.length,
      type: "application/pdf",
      data: arrayBuffer,
      pages: mergedPdf.getPageCount(),
      createdAt: new Date(),
      modifiedAt: new Date(),
      dataBackup: backupData, // Store independent backup copy
    }

    console.log(`Created merged PDF: ${mergedFile.name}`, {
      size: mergedFile.size,
      pages: mergedFile.pages,
      hasData: !!mergedFile.data,
      dataSize: mergedFile.data.byteLength,
      hasBackup: !!mergedFile.dataBackup,
      backupSize: mergedFile.dataBackup.length,
    })

    return mergedFile
  }

  static async splitPDF(options: SplitOptions): Promise<PDFFile[]> {
    const sourcePdf = await this.loadPDFFromBuffer(options.file.data, options.file)
    const results: PDFFile[] = []

    for (let i = 0; i < options.pages.length; i++) {
      const newPdf = await PDFDocument.create()
      const [page] = await newPdf.copyPages(sourcePdf, [options.pages[i] - 1])
      newPdf.addPage(page)

      const pdfBytes = await newPdf.save()
      const arrayBuffer = new ArrayBuffer(pdfBytes.length)
      new Uint8Array(arrayBuffer).set(pdfBytes)

      const backupData = new Uint8Array(pdfBytes.length)
      backupData.set(pdfBytes)

      results.push({
        id: crypto.randomUUID(),
        name: `${options.outputName}_page_${options.pages[i]}.pdf`,
        size: pdfBytes.length,
        type: "application/pdf",
        data: arrayBuffer,
        pages: 1,
        createdAt: new Date(),
        modifiedAt: new Date(),
        dataBackup: backupData, // Store independent backup for recovery
      })
    }

    return results
  }

  static async removePages(file: PDFFile, pagesToRemove: number[]): Promise<PDFFile> {
    console.log(`Attempting to remove pages from ${file.name}`, {
      fileSize: file.size,
      dataExists: !!file.data,
      dataLength: file.data?.byteLength || 0,
      hasBackup: !!file.dataBackup,
      hasOriginal: !!file.originalFile,
      pagesToRemove,
    })

    const validBuffer = await this.validateAndCopyArrayBuffer(file.data, file.name, file)
    const pdf = await PDFDocument.load(validBuffer)
    const newPdf = await PDFDocument.create()

    const totalPages = pdf.getPageCount()
    const pagesToKeep = Array.from({ length: totalPages }, (_, i) => i).filter((i) => !pagesToRemove.includes(i + 1))

    console.log(`Remove pages debug:`, {
      totalPages,
      pagesToRemove,
      pagesToKeep,
      pagesToKeepCount: pagesToKeep.length,
    })

    if (pagesToKeep.length > 0) {
      const pages = await newPdf.copyPages(pdf, pagesToKeep)
      pages.forEach((page) => newPdf.addPage(page))
    }

    const pdfBytes = await newPdf.save()
    const arrayBuffer = new ArrayBuffer(pdfBytes.length)
    new Uint8Array(arrayBuffer).set(pdfBytes)

    const backupData = new Uint8Array(pdfBytes.length)
    backupData.set(pdfBytes)

    const result = {
      ...file,
      id: crypto.randomUUID(),
      name: `${file.name.replace(".pdf", "")}_edited.pdf`,
      data: arrayBuffer,
      size: pdfBytes.length,
      pages: newPdf.getPageCount(),
      modifiedAt: new Date(),
      dataBackup: backupData, // Store independent backup for recovery
    }

    console.log(`Remove pages result:`, {
      originalPages: file.pages,
      newPages: result.pages,
      originalSize: file.size,
      newSize: result.size,
      hasData: !!result.data,
      dataSize: result.data.byteLength,
      hasBackup: !!result.dataBackup,
      backupSize: result.dataBackup.length,
    })

    return result
  }

  static async rotatePage(file: PDFFile, pageNumber: number, degrees: number): Promise<PDFFile> {
    const pdf = await this.loadPDFFromBuffer(file.data, file)
    const page = pdf.getPage(pageNumber - 1)

    page.setRotation({ angle: degrees, type: "degrees" })

    const pdfBytes = await pdf.save()
    const arrayBuffer = new ArrayBuffer(pdfBytes.length)
    new Uint8Array(arrayBuffer).set(pdfBytes)

    const backupData = new Uint8Array(pdfBytes.length)
    backupData.set(pdfBytes)

    return {
      ...file,
      id: crypto.randomUUID(),
      name: `${file.name.replace(".pdf", "")}_rotated.pdf`,
      data: arrayBuffer,
      size: pdfBytes.length,
      pages: pdf.getPageCount(),
      modifiedAt: new Date(),
      dataBackup: backupData, // Store independent backup for recovery
    }
  }

  static async rearrangePages(file: PDFFile, newOrder: number[]): Promise<PDFFile> {
    const validBuffer = await this.validateAndCopyArrayBuffer(file.data, file.name, file)
    const sourcePdf = await PDFDocument.load(validBuffer)
    const newPdf = await PDFDocument.create()

    const pages = await newPdf.copyPages(
      sourcePdf,
      newOrder.map((n) => n - 1),
    )
    pages.forEach((page) => newPdf.addPage(page))

    const pdfBytes = await newPdf.save()
    const arrayBuffer = new ArrayBuffer(pdfBytes.length)
    new Uint8Array(arrayBuffer).set(pdfBytes)

    const backupData = new Uint8Array(pdfBytes.length)
    backupData.set(pdfBytes)

    return {
      ...file,
      id: crypto.randomUUID(),
      name: `${file.name.replace(".pdf", "")}_rearranged.pdf`,
      data: arrayBuffer,
      size: pdfBytes.length,
      pages: newPdf.getPageCount(),
      modifiedAt: new Date(),
      dataBackup: backupData, // Store independent backup for recovery
    }
  }

  static async downloadFile(file: PDFFile) {
    try {
      const validBuffer = await this.validateAndCopyArrayBuffer(file.data, file.name, file)

      const blob = new Blob([validBuffer], { type: "application/pdf" })
      const url = URL.createObjectURL(blob)
      const a = document.createElement("a")
      a.href = url
      a.download = file.name
      document.body.appendChild(a)
      a.click()
      document.body.removeChild(a)
      URL.revokeObjectURL(url)
    } catch (error) {
      console.error("Download failed:", error)
      throw new Error(`Download failed: ${error.message}`)
    }
  }

  static async addWatermark(file: PDFFile, options: WatermarkOptions): Promise<PDFFile> {
    console.log(`Applying watermark to ${file.name}`, {
      fileSize: file.size,
      dataExists: !!file.data,
      dataLength: file.data?.byteLength || 0,
      hasBackup: !!file.dataBackup,
      hasOriginal: !!file.originalFile,
      watermarkOptions: options,
    })

    const validBuffer = await this.validateAndCopyArrayBuffer(file.data, file.name, file)
    const pdf = await PDFDocument.load(validBuffer)
    const pages = pdf.getPages()

    // Apply watermark to all pages
    for (const page of pages) {
      const { width, height } = page.getSize()

      if (options.type === "text" && options.text) {
        // Calculate position
        let x = width / 2
        let y = height / 2

        if (options.position === "top-left") {
          x = 50
          y = height - 50
        } else if (options.position === "top-right") {
          x = width - 50
          y = height - 50
        } else if (options.position === "bottom-left") {
          x = 50
          y = 50
        } else if (options.position === "bottom-right") {
          x = width - 50
          y = 50
        }

        // Convert hex color to RGB
        const color = options.color || "#ff0000"
        const r = Number.parseInt(color.slice(1, 3), 16) / 255
        const g = Number.parseInt(color.slice(3, 5), 16) / 255
        const b = Number.parseInt(color.slice(5, 7), 16) / 255

        page.drawText(options.text, {
          x,
          y,
          size: options.fontSize || 24,
          opacity: options.opacity || 0.3,
          rotate: { angle: options.rotation || 45, type: "degrees" },
          color: { type: "RGB", red: r, green: g, blue: b },
        })
      }
    }

    const pdfBytes = await pdf.save()
    const arrayBuffer = new ArrayBuffer(pdfBytes.length)
    new Uint8Array(arrayBuffer).set(pdfBytes)

    const backupData = new Uint8Array(pdfBytes.length)
    backupData.set(pdfBytes)

    const result = {
      ...file,
      id: crypto.randomUUID(),
      name: `${file.name.replace(".pdf", "")}_watermarked.pdf`,
      data: arrayBuffer,
      size: pdfBytes.length,
      modifiedAt: new Date(),
      dataBackup: backupData, // Store independent backup for recovery
    }

    console.log(`Watermark applied successfully:`, {
      originalSize: file.size,
      newSize: result.size,
      hasData: !!result.data,
      dataSize: result.data.byteLength,
      hasBackup: !!result.dataBackup,
      backupSize: result.dataBackup.length,
    })

    return result
  }

  static async compressPDF(file: PDFFile, options: CompressionOptions): Promise<PDFFile> {
    console.log(`Compressing PDF ${file.name}`, {
      fileSize: file.size,
      dataExists: !!file.data,
      dataLength: file.data?.byteLength || 0,
      compressionOptions: options,
    })

    const validBuffer = await this.validateAndCopyArrayBuffer(file.data, file.name, file)
    const pdf = await PDFDocument.load(validBuffer)

    // Basic compression by re-saving the PDF
    // In a real implementation, you would use more sophisticated compression techniques
    const pdfBytes = await pdf.save({
      useObjectStreams: options.compressStreams,
      addDefaultPage: false,
    })

    // Create compressed buffer
    const arrayBuffer = new ArrayBuffer(pdfBytes.length)
    new Uint8Array(arrayBuffer).set(pdfBytes)

    const backupData = new Uint8Array(pdfBytes.length)
    backupData.set(pdfBytes)

    const result = {
      ...file,
      id: crypto.randomUUID(),
      name: `${file.name.replace(".pdf", "")}_compressed.pdf`,
      data: arrayBuffer,
      size: pdfBytes.length,
      modifiedAt: new Date(),
      dataBackup: backupData,
    }

    console.log(`PDF compression complete:`, {
      originalSize: file.size,
      compressedSize: result.size,
      compressionRatio: (((file.size - result.size) / file.size) * 100).toFixed(1) + "%",
      hasData: !!result.data,
      dataSize: result.data.byteLength,
      hasBackup: !!result.dataBackup,
      backupSize: result.dataBackup.length,
    })

    return result
  }

  static async getMetadata(file: PDFFile): Promise<PDFMetadata> {
    console.log(`Loading metadata for ${file.name}`, {
      fileSize: file.size,
      dataExists: !!file.data,
      dataLength: file.data?.byteLength || 0,
      hasBackup: !!file.dataBackup,
      hasOriginal: !!file.originalFile,
    })

    const validBuffer = await this.validateAndCopyArrayBuffer(file.data, file.name, file)
    const pdf = await PDFDocument.load(validBuffer)

    return {
      title: pdf.getTitle() || "",
      author: pdf.getAuthor() || "",
      subject: pdf.getSubject() || "",
      keywords: pdf.getKeywords()?.join(", ") || "",
      creator: pdf.getCreator() || "",
      producer: pdf.getProducer() || "",
      creationDate: pdf.getCreationDate() || undefined,
      modificationDate: pdf.getModificationDate() || undefined,
    }
  }

  static async updateMetadata(file: PDFFile, metadata: PDFMetadata): Promise<PDFFile> {
    console.log(`Updating metadata for ${file.name}`, {
      fileSize: file.size,
      dataExists: !!file.data,
      dataLength: file.data?.byteLength || 0,
      hasBackup: !!file.dataBackup,
      hasOriginal: !!file.originalFile,
      metadata,
    })

    const validBuffer = await this.validateAndCopyArrayBuffer(file.data, file.name, file)
    const pdf = await PDFDocument.load(validBuffer)

    // Set metadata
    if (metadata.title !== undefined) pdf.setTitle(metadata.title)
    if (metadata.author !== undefined) pdf.setAuthor(metadata.author)
    if (metadata.subject !== undefined) pdf.setSubject(metadata.subject)
    if (metadata.keywords !== undefined) pdf.setKeywords([metadata.keywords])
    if (metadata.creator !== undefined) pdf.setCreator(metadata.creator)
    if (metadata.producer !== undefined) pdf.setProducer(metadata.producer)
    if (metadata.creationDate) pdf.setCreationDate(metadata.creationDate)
    if (metadata.modificationDate) pdf.setModificationDate(metadata.modificationDate)

    const pdfBytes = await pdf.save()
    const arrayBuffer = new ArrayBuffer(pdfBytes.length)
    new Uint8Array(arrayBuffer).set(pdfBytes)

    const backupData = new Uint8Array(pdfBytes.length)
    backupData.set(pdfBytes)

    const result = {
      ...file,
      id: crypto.randomUUID(),
      name: `${file.name.replace(".pdf", "")}_metadata_updated.pdf`,
      data: arrayBuffer,
      size: pdfBytes.length,
      modifiedAt: new Date(),
      dataBackup: backupData,
    }

    console.log(`Metadata update complete:`, {
      originalSize: file.size,
      newSize: result.size,
      hasData: !!result.data,
      dataSize: result.data.byteLength,
      hasBackup: !!result.dataBackup,
      backupSize: result.dataBackup.length,
    })

    return result
  }
}
