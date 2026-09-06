export type RegulationStatus = 'PROCESSING' | 'PUBLISHED' | 'HIDDEN' | 'FAILED'

export interface RegulationCategory {
  id: string
  name: string
  displayOrder: number
  documentCount: number
}

export interface RegulationDocument {
  id: string
  title: string
  categoryId: string
  categoryName: string
  originalFilename: string
  contentType: string
  sizeBytes: number
  checksum: string
  fileUrl: string
  aiDocumentId: string
  aiVersion: number
  chunkCount: number
  aiError: string | null
  status: RegulationStatus
  createdAt: string
  updatedAt: string
}
