import AppError from '../utils/AppError.js';

const validateQuery = (schema) => (req, res, next) => {
  const result = schema.safeParse(req.query);
  if (!result.success) {
    const messages = result.error.errors.map((e) => `${e.path.join('.')}: ${e.message}`).join(', ');
    return next(AppError.badRequest(messages));
  }
  req.validatedQuery = result.data;
  next();
};

export default validateQuery;
