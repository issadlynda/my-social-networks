import jwt from 'jsonwebtoken';

export const signToken = (payload, expiresIn = '7d') => {
  return jwt.sign(payload, process.env.JWT_SECRET, { expiresIn });
};

export const authRequired = (req, res, next) => {
  try {
    const header = req.headers.authorization || '';
    const [, token] = header.split(' ');
    if (!token) return res.status(401).json({ code: 401, message: 'Missing token' });

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = decoded; // { id, email }
    return next();
  } catch (e) {
    return res.status(401).json({ code: 401, message: 'Invalid token' });
  }
};