import { describe, expect, it } from 'vite-plus/test'

import { formatDateTime } from '../documents'
import { fieldIconName } from '../fieldIcons'

describe('fieldIconName', () => {
  it('reads the format and the type before the key', () => {
    expect(fieldIconName(['recipient', 'contact'], { format: 'email' })).toBe('mail')
    expect(fieldIconName(['pricingModel'], { enum: ['project', 'day'] })).toBe('tag')
    expect(fieldIconName(['isPercentDiscount'], { type: 'boolean' })).toBe('tag')
  })

  it('falls back to the key', () => {
    expect(fieldIconName(['project', 'invoiceNumber'], {})).toBe('hash')
    expect(fieldIconName(['project', 'quoteDate'], {})).toBe('calendar')
    expect(fieldIconName(['project', 'title'], {})).toBe('folder')
    expect(fieldIconName(['recipient', 'address'], {})).toBe('map-pin')
    expect(fieldIconName(['deliverables', 0, 'unitPrice'], {})).toBe('money')
    expect(fieldIconName(['deliverables', 0, 'description'], {})).toBe('text')
  })
})

describe('formatDateTime', () => {
  it('names the day, the time and the zone', () => {
    expect(formatDateTime(new Date('2026-10-09T10:42:00Z'), 'Asia/Kolkata')).toBe(
      '9 Oct 2026, 4:12 PM IST',
    )
  })
})