import express from 'express';
import bcrypt from 'bcrypt';
import mongoose from 'mongoose';
import UserSchema from '../models/user.mjs';
import { registerSchema, loginSchema, validate } from '../validators/auth.mjs';
import { signToken, authRequired } from '../middlewares/auth.mjs';

const router = express.Router();
const User = mongoose.model('User', UserSchema);

// POST /auth/register
router.post('/register', validate(registerSchema), async (req, res) => {
  try {
    const { email, password, firstname, lastname, avatar } = req.body;

    // email unique
    const exists = await User.findOne({ email });
    if (exists) return res.status(409).json({ code: 409, message: 'Email already in use' });

    const passwordHash = await bcrypt.hash(password, 10);
    const user = await User.create({ email, passwordHash, firstname, lastname, avatar });

    // token direct au register
    const token = signToken({ id: user.id, email: user.email });
    return res.status(201).json({ user: user.toJSON(), token });
  } catch (err) {
    return res.status(500).json({ code: 500, message: 'Internal Server Error' });
  }
});

// POST /auth/login
router.post('/login', validate(loginSchema), async (req, res) => {
  try {
    const { email, password } = req.body;

    const user = await User.findOne({ email }).lean();
    if (!user) return res.status(401).json({ code: 401, message: 'Invalid credentials' });

    const ok = await bcrypt.compare(password, user.passwordHash);
    if (!ok) return res.status(401).json({ code: 401, message: 'Invalid credentials' });

    const token = signToken({ id: user._id.toString(), email: user.email });
    // nettoyer l’output
    const { passwordHash, _id, ...rest } = user;
    return res.status(200).json({ user: { id: _id.toString(), ...rest }, token });
  } catch (err) {
    return res.status(500).json({ code: 500, message: 'Internal Server Error' });
  }
});

// GET /auth/me (exemple de route protégée)
router.get('/me', authRequired, async (req, res) => {
  try {
    const user = await User.findById(req.user.id);
    if (!user) return res.status(404).json({ code: 404, message: 'User not found' });
    return res.status(200).json({ user: user.toJSON() });
  } catch (err) {
    return res.status(500).json({ code: 500, message: 'Internal Server Error' });
  }
});

export default router;