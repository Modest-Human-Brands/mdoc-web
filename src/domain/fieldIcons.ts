export type FieldIcon =
  | 'calendar'
  | 'clock'
  | 'folder'
  | 'globe'
  | 'hash'
  | 'mail'
  | 'map-pin'
  | 'money'
  | 'phone'
  | 'tag'
  | 'text'
  | 'user'

interface FieldShape {
  type?: unknown
  format?: unknown
  enum?: unknown
}

const BY_KEY: [RegExp, FieldIcon][] = [
  [/e-?mail/i, 'mail'],
  [/phone|whatsapp|mobile/i, 'phone'],
  [/date/i, 'calendar'],
  [/time$/i, 'clock'],
  [/address|location|venue|city/i, 'map-pin'],
  [/number|^nr$|qty|quantity|count/i, 'hash'],
  [/price|rate$|amount|total|fee|advance|discount|payment|salary|stipend|tax/i, 'money'],
  [/website|url/i, 'globe'],
  [/project/i, 'folder'],
  [/name|client|recipient/i, 'user'],
]

/** Which icon a schema field gets in its row. */
export function fieldIconName(path: (string | number)[], schema: FieldShape): FieldIcon {
  const key = String(path[path.length - 1] ?? '')
  if (schema.type === 'boolean' || Array.isArray(schema.enum)) return 'tag'
  if (schema.format === 'email') return 'mail'
  if (schema.format === 'date') return 'calendar'
  if (schema.format === 'time') return 'clock'
  if (key === 'title' && path.includes('project')) return 'folder'
  return BY_KEY.find(([pattern]) => pattern.test(key))?.[1] ?? 'text'
}