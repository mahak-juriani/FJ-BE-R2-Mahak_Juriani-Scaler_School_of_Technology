const multer = require('multer')
const path = require('path')
const fs = require('fs')

// Use diskStorage for receipts (file persistence)
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const dir = path.join(__dirname, '..', 'uploads')
    fs.mkdirSync(dir, { recursive: true })
    cb(null, dir)
  },
  filename: (req, file, cb) => {
    cb(null, Date.now() + '-' + file.originalname)
  }
})

// Use memoryStorage for CSV imports (quick processing)
const csvStorage = multer.memoryStorage()

const uploadDisk = multer({
  storage,
  limits: {
    fileSize: 5 * 1024 * 1024
  }
})

const uploadMemory = multer({
  storage: csvStorage,
  limits: {
    fileSize: 5 * 1024 * 1024
  }
})

module.exports = {
  single: (fieldName) => {
    if (fieldName === 'csvFile') {
      return uploadMemory.single(fieldName)
    }
    return uploadDisk.single(fieldName)
  }
}