import AppError from '../utils/AppError.js';
import { ZodError } from 'zod';
import { logErrorToSlack } from '../services/logger.service.js';

const errorHandler = (err, req, res, next) => {
  if (err instanceof ZodError) {
    return res.status(400).json({
      error: true,
      message: 'Datos invalidos',
      issues: err.errors.map((e) => ({ path: e.path.join('.'), message: e.message }))
    });
  }

  if (err instanceof AppError) {
    return res.status(err.statusCode).json({ error: true, message: err.message });
  }

  if (err?.code === 11000) {
    return res.status(409).json({ error: true, message: 'Recurso duplicado', keys: err.keyValue });
  }

  if (err?.name === 'ValidationError') {
    return res.status(400).json({ error: true, message: err.message });
  }

  if (err?.name === 'CastError') {
    return res.status(400).json({ error: true, message: 'Id invalido' });
  }

  if (err?.name === 'MulterError') {
    return res.status(400).json({ error: true, message: err.message });
  }

  const status = err.statusCode || 500;
  if (process.env.NODE_ENV !== 'test') {
    console.error('[error]', err);
  }

  if (status >= 500) {
    logErrorToSlack({
      method: req.method,
      path: req.originalUrl,
      message: err.message,
      stack: err.stack,
      statusCode: status
    }).catch(() => {});
  }

  res.status(status).json({
    error: true,
    message: status >= 500 ? 'Error interno del servidor' : err.message
  });
};

export default errorHandler;
