export interface PDFFile {
  id: string
  name: string
  size: number
  type: string
  data: ArrayBuffer
  pages: number
  createdAt: Date
  modifiedAt: Date
  originalFile?: File // Store original file as backup for recovery
  dataBackup?: Uint8Array // Store a copy as Uint8Array which is more stable
}

export interface PDFPage {
  pageNumber: number
  width: number
  height: number
  rotation: number
}

export interface PDFOperation {
  type: "merge" | "split" | "remove" | "rotate" | "extract" | "rearrange"
  params: Record<string, any>
}

export interface ImageConversionOptions {
  format: "png" | "jpeg" | "webp"
  quality: number
  dpi: number
}

export interface MergeOptions {
  files: PDFFile[]
  outputName: string
}

export interface SplitOptions {
  file: PDFFile
  pages: number[]
  outputName: string
}
