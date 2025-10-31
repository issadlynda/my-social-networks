import Joi from 'joi';

export const registerSchema = Joi.object({
  email: Joi.string().email().required(),
  password: Joi.string().min(8).max(128).required(),
  firstname: Joi.string().allow(''),
  lastname: Joi.string().allow(''),
  avatar: Joi.string().uri().allow('')
});

export const loginSchema = Joi.object({
  email: Joi.string().email().required(),
  password: Joi.string().required()
});

// middleware générique
export const validate = (schema) => (req, res, next) => {
  const { error, value } = schema.validate(req.body, { abortEarly: false, stripUnknown: true });
  if (error) {
    return res.status(400).json({
      code: 400,
      message: 'Validation error',
      details: error.details.map(d => ({ message: d.message, path: d.path }))
    });
  }
  req.body = value;
  next();
};