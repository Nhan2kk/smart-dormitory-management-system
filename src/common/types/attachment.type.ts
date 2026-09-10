export type AttachmentRecord = {
  id: string
  name: string
  size: string
  kind: 'document' | 'image'
  url: string
}
