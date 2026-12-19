const validate = (schema) => (req, res, next) => {
  const result = schema.safeParse(req.body);

  if (!result.success) {
    return res.status(400).json({
      success: false,
      message: 'Validation failed',
      errors: result.error.issues.map(({ path, message }) => ({ path, message })),
    });
  }

  req.body = result.data;
  return next();
};

module.exports = validate;