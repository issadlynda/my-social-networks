import Joi from 'joi';

export const createGroupSchema = Joi.object({
  name: Joi.string().min(3).required(),
  description: Joi.string().allow(''),
  icon: Joi.string().uri().allow(''),
  cover: Joi.string().uri().allow(''),
  type: Joi.string().valid('public', 'private', 'secret').default('public'),
  allowMemberPosts: Joi.boolean().default(true),
  allowMemberEvents: Joi.boolean().default(true)
});

export const updateGroupSchema = Joi.object({
  name: Joi.string().min(3),
  description: Joi.string().allow(''),
  icon: Joi.string().uri().allow(''),
  cover: Joi.string().uri().allow(''),
  type: Joi.string().valid('public', 'private', 'secret'),
  allowMemberPosts: Joi.boolean(),
  allowMemberEvents: Joi.boolean()
}).min(1);

export const idParamSchema = Joi.object({
  id: Joi.string().hex().length(24).required()
});

export const userIdParamSchema = Joi.object({
  id: Joi.string().hex().length(24).required(),
  userId: Joi.string().hex().length(24).required()
});

// middleware générique
export const validate = (schema, prop = 'body') => (req, res, next) => {
  const { error, value } = schema.validate(req[prop], { abortEarly: false, stripUnknown: true });
  if (error) {
    return res.status(400).json({
      code: 400,
      message: 'Validation error',
      details: error.details.map(d => ({ message: d.message, path: d.path }))
    });
  }
  req[prop] = value;
  next();
};
