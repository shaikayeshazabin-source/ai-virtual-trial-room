export const validateBody = (schema) => (req, _res, next) => {
  try {
    req.body = schema.parse(req.body);
    next();
  } catch (err) {
    next(err);
  }
};

export const validateParams = (schema) => (req, _res, next) => {
  try {
    req.params = schema.parse(req.params);
    next();
  } catch (err) {
    next(err);
  }
};
