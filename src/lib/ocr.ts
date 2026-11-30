// In-browser OCR using Tesseract.js (WASM). No server, no API keys.
// The library (~several MB incl. WASM + traineddata) is loaded lazily the
// first time the user scans an image, so it never blocks first paint.

import type { Worker } from 'tesseract.js'

let workerPromise: Promise<Worker> | null = null

export type OcrProgress = (status: string, progress: number) => void

async function getWorker(onProgress?: OcrProgress): Promise<Worker> {
  if (!workerPromise) {
    workerPromise = (async () => {
      const { createWorker } = await import('tesseract.js')
      // 'eng' is enough for ingredient panels; keep it single-language for size/speed.
      const worker = await createWorker('eng', 1, {
        logger: (m: { status: string; progress: number }) => {
          onProgress?.(m.status, m.progress)
        },
      })
      return worker
    })()
  }
  return workerPromise
}

/** Run OCR on an image File/Blob and return the recognised text. */
export async function imageToText(
  image: File | Blob | string,
  onProgress?: OcrProgress,
): Promise<string> {
  const worker = await getWorker(onProgress)
  const {
    data: { text },
  } = await worker.recognize(image)
  return text
}

/** Free the worker (and its memory) when the user is done scanning. */
export async function terminateOcr(): Promise<void> {
  if (workerPromise) {
    const worker = await workerPromise
    await worker.terminate()
    workerPromise = null
  }
}
