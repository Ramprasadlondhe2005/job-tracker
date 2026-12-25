const validateBody = (schema) => (req, res, next) => {
  const result = schema.safeParse(req.body ?? {});
  if (!result.success) {
    const errors = result.error.issues.map((issue) => ({
      field: issue.path.join('.'),
      message: issue.message,
    }));
    return res.status(400).json({
      message: errors[0]?.message || 'Validation failed',
      errors: errors.map((e) => e.message),
      fieldErrors: errors,
    });
  }
  req.validatedBody = result.data;
  next();
};

module.exports = { validateBody };
