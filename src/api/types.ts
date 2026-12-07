export interface TemplateSummary {
  id: string
  label: string
  shortLabel: string
  category: string
  description: string
  sampleUrl: string
  thumbnailUrl: string | null
  pageCount: number
  version: string
  pages: TemplatePage[]
}

export interface TemplatePage {
  url: string
  width: number
  height: number
}

export type TemplateVariables = { [key: string]: string | TemplateVariables }

export type SignerFieldType =
  | 'SIGNATURE'
  | 'INITIALS'
  | 'DATE'
  | 'TEXT'
  | 'NAME'
  | 'EMAIL'
  | 'CHECKBOX'

export interface SignerField {
  id: string
  type: SignerFieldType
  signerOrder: number
  pageIndex?: number | string | number[]
  x: number
  y: number
  width: number
  height: number
  required?: boolean
}

export interface TermOption {
  slug: string
  title: string
  type?: string
  version?: number
  order?: number
}

export interface JsonSchema {
  type?: 'object' | 'array' | 'string' | 'number' | 'integer' | 'boolean' | 'terms'
  title?: string
  description?: string
  properties?: Record<string, JsonSchema>
  required?: string[]
  items?: JsonSchema
  enum?: (string | number)[]
  format?: string
  minimum?: number
  maximum?: number
  default?: unknown
  'x-auto'?: boolean
  minLength?: number
  maxLength?: number
  pattern?: string
  'x-section'?: string
  'x-column'?: number
  'x-order'?: number
  'x-widget'?: 'decor' | 'image'
  'x-decor-slot'?: string
  /** Terms picker descriptor (`type: 'terms'`): `default` and `required` are ordered slugs. */
  multiple?: boolean
  options?: TermOption[]
}

export interface TemplateDetail extends TemplateSummary {
  schema: JsonSchema
  variables: TemplateVariables
  signerFields: SignerField[]
}

export type PreviewVariant = 'sample' | 'branded' | 'filled'

export interface PreviewRequest {
  templateId: string
  variant?: PreviewVariant
  variables: Record<string, unknown>
}

export interface NumberingResponse {
  templateId: string
  prefix: string
  sequence: number
  number: string
}

export interface PreviewWarning {
  field: string
  message: string
  code?: string
}

export interface PreviewResponse {
  pdfBase64: string
  pageCount: number
  variant?: PreviewVariant
  warnings?: PreviewWarning[]
}

export interface CreateDocumentRequest {
  name: string
  template: string
  userId: string
  contactId: string
  organizationId?: string
  projectId?: string
  data: Record<string, unknown>
}

export interface CreateDocumentResponse {
  id: string
  templateId: string
  name: string
  sizeBytes: number
}

export type DocumentStatus =
  | 'Plan'
  | 'Draft'
  | 'Ready'
  | 'Delivered'
  | 'Sent'
  | 'Completed'
  | 'Void'
  | (string & {})

export interface ProjectRef {
  id: string | null
  name: string
  slug: string
  status: string
}

export interface DocumentListItem {
  id: string
  templateId: string | null
  name: string
  mimeType: string
  sizeBytes: number | null
  status: DocumentStatus
  contact?: { index: number; name: string; avatar?: string }
  project?: ProjectRef
  organizationId?: string | null
  previewUrl: string
  /** Public page that shows the PDF without an API key. */
  shareUrl?: string
  createdAt?: string
  updatedAt?: string
}

export interface Pagination {
  total: number
  limit: number
  offset: number
}

export interface DocumentList {
  results: DocumentListItem[]
  pagination: Pagination
}

export interface DocumentDetail {
  id: string
  templateId: string | null
  name: string
  mimeType: string
  sizeBytes: number | null
  status: DocumentStatus
  organizationId?: string | null
  project?: ProjectRef
  contact?: unknown[]
  user?: unknown
  routingType: string | null
  nextSigner: string | null
  routingQueue: unknown[] | null
  categories: unknown[]
  previewUrl: string
  createdAt?: string
  updatedAt?: string
  rawData: Record<string, unknown> | null
  /** Quote it when saving edits; the server answers 409 if the document changed since. */
  revision: string
}

/** The template and owner of a document never change, so neither can be sent. */
export interface EditDocumentRequest {
  revision: string
  name?: string
  data: Record<string, unknown>
  contactId?: string
  projectId?: string | null
}

export interface EditDocumentResponse extends CreateDocumentResponse {
  revision: string
}

export interface UpdateDocumentRequest {
  name?: string
  status?: 'Plan' | 'Draft' | 'Ready' | 'Delivered'
}

export interface UpdateDocumentResponse {
  success: boolean
  message: string
  id?: string
}

export interface VoidDocumentResponse {
  documentStatus: 'Void'
  fileName: string
}

export interface CreateSessionRequest {
  signerEmail: string
  expiresIn?: string
}

export interface CreateSessionResponse {
  signer: string
  expiresAt?: string | null
  sessionToken: string
}

/** What a signer is shown of a document: no form data, contacts or storage links. */
export interface SigningDocument extends Pick<
  DocumentDetail,
  | 'id'
  | 'templateId'
  | 'name'
  | 'mimeType'
  | 'sizeBytes'
  | 'routingType'
  | 'createdAt'
  | 'updatedAt'
> {
  status: DocumentStatus
  routingQueue: SignerQueueEntry[]
  project: { name: string } | null
  user: { name: string } | null
  /** The template's name and this signer's own fields; null when the template is no longer known. */
  template: { label: string; description?: string; signerFields: SignerField[] } | null
}

export interface VerifySessionResponse {
  isValid: true
  /** When the signing link stops working (ISO 8601). */
  expiresAt: string
  signerEmail: string
  role: string
  order: number
  status: string
  document: SigningDocument
}

export interface PrepareSigningRequest {
  sessionToken: string
  fields?: Record<string, string>
  certificateDerHex?: string
  certificateChainDerHex?: string[]
  telemetry?: { ipAddress?: string; userAgent?: string }
}

export interface PrepareSigningResponse {
  sessionId: string
  digestHex?: string | null
  signerEmail: string
  documentStatus: string
}

export interface SignerState {
  order: number
  name: string
  email: string
  role: string
  status: string
  signedAt?: string
}

export interface SignResponse {
  id: string
  documentStatus: string
  currentSigner: SignerState
  nextSigner?: SignerState | null
}

export interface SignatureCheck {
  /** Common name on the signing certificate. */
  signer?: string
  issuer?: string
  valid: boolean
  /** False when bytes were added to the file after this signature. */
  coversToEnd: boolean
  certificateExpired?: boolean
  notAfter?: string
}

export interface VerifySignatureResponse {
  isIntact: boolean
  signer?: string
  signatures?: SignatureCheck[]
  message: string
}

export interface DecorSummary {
  id: string
  label: string
  kind: 'illustration' | 'pattern' | 'frame'
  tintable: boolean
  slots: string[]
  thumbUrl: string
}

export interface DecorUpload {
  id: string
  url: string
}
export interface FontSummary {
  family: string
  name: string
}
export type RoutingType = 'SEQUENTIAL' | 'PARALLEL'

export type SignerStatus = 'PENDING' | 'SIGNED' | 'DECLINED' | 'CANCELLED' | (string & {})

export interface SignerQueueEntry {
  order: number
  name: string
  email: string
  role: string
  status: SignerStatus
  signedAt?: string
}

export interface EnvelopeRequest {
  routingType: RoutingType
  signers: Pick<SignerQueueEntry, 'order' | 'name' | 'email' | 'role'>[]
}

export interface EnvelopeResponse {
  status: string
  nextSigner: string
  queueSize: number
}

export interface DocumentListParams {
  limit?: number
  offset?: number
  status?: string
  templateId?: string
}
export type TermStatus = 'Plan' | 'Draft' | 'Release' | 'Archive'

export interface TermMeta {
  id: string
  slug: string
  title: string
  type?: string
  status: TermStatus
  appliesTo: string[]
  defaultFor: string[]
  requiredFor: string[]
  version: number
  order: number
  updatedAt?: string
  /** Only with `template`: locked on in the picker. */
  required?: boolean
  /** Only with `template`: pre-selected in the picker. */
  selected?: boolean
}

export interface TermDetail extends TermMeta {
  /** Tiptap JSON, limited to the terms nodes. */
  content: unknown
  markdown: string
}

export interface TermListParams {
  template?: string
  status?: TermStatus
}

export interface CreateTermRequest {
  title: string
  slug: string
  type?: string
  appliesTo?: string[]
  defaultFor?: string[]
  requiredFor?: string[]
  order?: number
}

export type UpdateTermRequest = Partial<
  Pick<TermMeta, 'title' | 'type' | 'status' | 'appliesTo' | 'defaultFor' | 'requiredFor' | 'order'>
>

export interface SaveTermResponse {
  success: boolean
  version: number
  updatedAt?: string
}

export interface TemplateDefaults {
  templateId: string
  slugs: string[]
}