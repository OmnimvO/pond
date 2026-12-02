
import { createRequire } from 'node:module'
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs'
import { createWorker } from 'tesseract.js'

const pdfjsRequire = createRequire(
  `${process.cwd()}/node_modules/pdfjs-dist/legacy/build/pdf.mjs`
)

const { createCanvas } = pdfjsRequire('@napi-rs/canvas') as typeof import('@napi-rs/canvas')

const MAX_TEXT_LENGTH = 500000
const MAX_PAGES = 200
const MIN_PAGE_TEXT_LENGTH = 30
const OCR_SCALE = 2
const PDF_SIGNATURE = Buffer.from('%PDF-')

function normalizeText(text: string): string {
  return text
    .replace(/\0/g, '')
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n')
    .replace(/[ \t]+/g, ' ')
    .replace(/ *\n */g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
}

function validateTextLength(text: string): void {
  if (text.length > MAX_TEXT_LENGTH) {
    throw new Error(
      'This PDF contains too much text. The maximum extracted text is 500,000 characters. Please divide it into smaller PDFs.'
    )
  }
}

export async function extractPDFText(buffer: Buffer): Promise<string> {
  if (
    buffer.length < PDF_SIGNATURE.length ||
    !buffer.subarray(0, PDF_SIGNATURE.length).equals(PDF_SIGNATURE)
  ) {
    throw new Error('The uploaded file is not a valid PDF document.')
  }

  const loadingTask = getDocument({
    data: new Uint8Array(buffer),
    useSystemFonts: true,
  })

  let ocrWorker: Awaited<ReturnType<typeof createWorker>> | null = null

  try {
    const pdf = await loadingTask.promise

    if (pdf.numPages > MAX_PAGES) {
      throw new Error(
        `This PDF has ${pdf.numPages} pages. The maximum supported length is ${MAX_PAGES} pages. Please divide it into smaller PDFs.`
      )
    }

    const extractedPages: string[] = []

    for (let pageNumber = 1; pageNumber <= pdf.numPages; pageNumber++) {
      const page = await pdf.getPage(pageNumber)

      try {
        const textContent = await page.getTextContent()

        const pageText = normalizeText(
          textContent.items
            .map((item) => {
              if ('str' in item) {
                return item.str
              }

              return ''
            })
            .filter(Boolean)
            .join(' ')
        )

        let finalPageText = pageText

        if (pageText.length < MIN_PAGE_TEXT_LENGTH) {
          if (!ocrWorker) {
            ocrWorker = await createWorker('eng')
          }

          const viewport = page.getViewport({
            scale: OCR_SCALE,
          })

          const canvas = createCanvas(
            Math.ceil(viewport.width),
            Math.ceil(viewport.height)
          )

          await page.render({
            canvas: canvas as unknown as HTMLCanvasElement,
            viewport,
          }).promise

          const image = canvas.toBuffer('image/png')
          const recognition = await ocrWorker.recognize(image)

          finalPageText = normalizeText(recognition.data.text)

          canvas.width = 0
          canvas.height = 0
        }

        if (finalPageText) {
          extractedPages.push(finalPageText)
        }

        validateTextLength(extractedPages.join('\n\n'))
      } finally {
        page.cleanup()
      }
    }

    const finalText = normalizeText(extractedPages.join('\n\n'))

    if (!finalText) {
      throw new Error(
        'No readable text could be extracted from this PDF. Please upload a clearer document.'
      )
    }

    validateTextLength(finalText)

    return finalText
  } catch (error) {
    if (error instanceof Error) {
      throw error
    }

    throw new Error('Unable to extract text from this PDF document.')
  } finally {
    if (ocrWorker) {
      await ocrWorker.terminate()
    }

    await loadingTask.destroy()
  }
}
