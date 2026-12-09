const { rateLimit } = require('express-rate-limit');

const recuperacionLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 5,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    mensaje: 'Demasiados intentos. Inténtalo nuevamente en 15 minutos.',
  },
});

module.exports = recuperacionLimiter;
