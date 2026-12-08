import { useTimeoutFn } from '@vueuse/core'

import { FetchError } from 'ofetch'

import { http } from '@/api/http'
import { config } from '@/config'

export function safeFileName(name: string, fallback = 'document'): string {
  const cleaned = name
    .split('')
    .map((char) => (char.charCodeAt(0) < 32 || '\\/:*?"<>|'.includes(char) ? ' ' : char))
    .join('')
    .replace(/\s+/g, ' ')
    .trim()
  return cleaned === '' ? fallback : cleaned
}

export function pdfFileName(name: string): string {
  const base = safeFileName(name).replace(/\.pdf$/i, '')
  return `${base}.pdf`
}

export function saveBlob(blob: Blob, fileName: string): void {
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = fileName
  link.style.display = 'none'
  document.body.append(link)
  link.click()
  link.remove()
  useTimeoutFn(() => URL.revokeObjectURL(url), 10_000)
}

export async function blobFromUrl(url: string): Promise<Blob> {
  try {
    return await http(url, {
      responseType: 'blob',
      headers:
        config.apiKey && !url.startsWith('blob:') ? { 'x-api-key': config.apiKey } : undefined,
    })
  } catch (error) {
    if (error instanceof FetchError && error.response) {
      throw new Error(`Download failed (${error.response.status}).`)
    }
    throw error
  }
}

export function printUrl(url: string): void {
  const frame = document.createElement('iframe')
  frame.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0'
  frame.src = url
  frame.onload = () => {
    frame.contentWindow?.focus()
    frame.contentWindow?.print()
    useTimeoutFn(() => frame.remove(), 60_000)
  }
  document.body.append(frame)
}