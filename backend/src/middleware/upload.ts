
import multer, {
  type MulterError,
} from 'multer'
import type {
  Request,
  Response,
  NextFunction,
} from 'express'

const multerUpload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 10 * 1024 * 1024,
    files: 1,
    fields: 5,
  },
  fileFilter: (_req, file, callback) => {
    const isPDF =
      file.mimetype === 'application/pdf' &&
      file.originalname.toLowerCase().endsWith('.pdf')

    if (!isPDF) {
      callback(new Error('Only PDF files are allowed.'))
      return
    }

    callback(null, true)
  },
})

const singlePDFUpload = multerUpload.single('file')

export default function upload(
  req: Request,
  res: Response,
  next: NextFunction
): void {
  singlePDFUpload(req, res, (error: unknown) => {
    if (!error) {
      next()
      return
    }

    if (error instanceof multer.MulterError) {
      if (error.code === 'LIMIT_FILE_SIZE') {
        res.status(413).json({
          success: false,
          message: 'The PDF file exceeds the 10 MB limit.',
        })
        return
      }

      res.status(400).json({
        success: false,
        message: 'The uploaded file or form exceeds the allowed limits.',
      })
      return
    }

    if (error instanceof Error && error.message === 'Only PDF files are allowed.') {
      res.status(400).json({
        success: false,
        message: error.message,
      })
      return
    }

    next(error)
  })
}
