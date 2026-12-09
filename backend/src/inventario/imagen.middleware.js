const multer = require('multer');
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');

const carpetaUploads = path.join(__dirname, '../../uploads');

fs.mkdirSync(carpetaUploads, { recursive: true });

const tiposPermitidos = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
};

const almacenamiento = multer.diskStorage({
  destination: (req, file, callback) => {
    callback(null, carpetaUploads);
  },

  filename: (req, file, callback) => {
    const extension = tiposPermitidos[file.mimetype];

    callback(null, `${crypto.randomUUID()}${extension}`);
  },
});

const upload = multer({
  storage: almacenamiento,
  limits: {
    fileSize: 5 * 1024 * 1024,
  },
  fileFilter: (req, file, callback) => {
    if (!tiposPermitidos[file.mimetype]) {
      return callback(new Error('Solo se permiten imágenes JPG, PNG o WEBP.'));
    }

    callback(null, true);
  },
});

function subirImagen(req, res, next) {
  upload.single('imagen')(req, res, (error) => {
    if (error) {
      return res.status(400).json({
        mensaje:
          error.code === 'LIMIT_FILE_SIZE'
            ? 'La imagen no puede superar los 5 MB.'
            : error.message,
      });
    }

    next();
  });
}

module.exports = subirImagen;
