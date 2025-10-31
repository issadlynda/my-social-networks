import express from 'express';
import mongoose from 'mongoose';
import GroupSchema from '../models/group.mjs';
import { authRequired } from '../middlewares/auth.mjs';
import { createGroupSchema, updateGroupSchema, idParamSchema, userIdParamSchema, validate } from '../validators/group.mjs';

const router = express.Router();
const Group = mongoose.model('Group', GroupSchema);

// Helper: check admin
const ensureAdmin = async (groupId, userId) => {
  const g = await Group.findById(groupId).select('admins');
  if (!g) return { notFound: true };
  const isAdmin = g.admins.some(a => a.toString() === userId);
  return { group: g, isAdmin };
};

/**
 * POST /groups
 * Création d’un groupe — le créateur devient admin + member
 */
router.post('/', authRequired, validate(createGroupSchema), async (req, res) => {
  try {
    const creatorId = req.user.id;
    const payload = {
      ...req.body,
      admins: [creatorId],
      members: [creatorId]
    };
    const group = await Group.create(payload);
    return res.status(201).json(group.toJSON());
  } catch (err) {
    return res.status(500).json({ code: 500, message: 'Internal Server Error' });
  }
});

/**
 * GET /groups
 * Liste + filtre + pagination simples
 * /groups?q=...&type=public|private|secret&page=1&limit=20
 */
router.get('/', authRequired, async (req, res) => {
  try {
    const { q, type, page = 1, limit = 20 } = req.query;
    const filter = {};
    if (q) filter.name = { $regex: q, $options: 'i' };
    if (type) filter.type = type;

    // Si groupe privé/secret : ne renvoyer que ceux où l’utilisateur est membre
    if (type === 'private' || type === 'secret' || !type) {
      filter.$or = [
        { type: 'public' },
        { members: req.user.id }
      ];
    }

    const docs = await Group.find(filter)
      .sort({ createdAt: -1 })
      .skip((parseInt(page, 10) - 1) * parseInt(limit, 10))
      .limit(parseInt(limit, 10));

    const count = await Group.countDocuments(filter);
    return res.status(200).json({
      items: docs,
      page: Number(page),
      limit: Number(limit),
      total: count
    });
  } catch (err) {
    return res.status(500).json({ code: 500, message: 'Internal Server Error' });
  }
});

/**
 * GET /groups/:id
 */
router.get('/:id', authRequired, validate(idParamSchema, 'params'), async (req, res) => {
  try {
    const group = await Group.findById(req.params.id);
    if (!group) return res.status(404).json({ code: 404, message: 'Group not found' });

    // Accès: public ok, sinon membre requis
    if (group.type !== 'public') {
      const isMember = group.members.some(m => m.toString() === req.user.id);
      if (!isMember) return res.status(403).json({ code: 403, message: 'Forbidden' });
    }
    return res.status(200).json(group.toJSON());
  } catch (err) {
    return res.status(500).json({ code: 500, message: 'Internal Server Error' });
  }
});

/**
 * PATCH /groups/:id  (admin only)
 */
router.patch('/:id', authRequired, validate(idParamSchema, 'params'), validate(updateGroupSchema), async (req, res) => {
  try {
    const { notFound, isAdmin } = await ensureAdmin(req.params.id, req.user.id);
    if (notFound) return res.status(404).json({ code: 404, message: 'Group not found' });
    if (!isAdmin) return res.status(403).json({ code: 403, message: 'Admin only' });

    const updated = await Group.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
    return res.status(200).json(updated.toJSON());
  } catch (err) {
    return res.status(500).json({ code: 500, message: 'Internal Server Error' });
  }
});

/**
 * POST /groups/:id/members/:userId   (admin only)
 * DELETE /groups/:id/members/:userId (admin only)
 */
router.post('/:id/members/:userId', authRequired, validate(userIdParamSchema, 'params'), async (req, res) => {
  try {
    const { id, userId } = req.params;
    const { notFound, isAdmin } = await ensureAdmin(id, req.user.id);
    if (notFound) return res.status(404).json({ code: 404, message: 'Group not found' });
    if (!isAdmin) return res.status(403).json({ code: 403, message: 'Admin only' });

    const doc = await Group.findByIdAndUpdate(id, { $addToSet: { members: userId } }, { new: true });
    return res.status(200).json(doc.toJSON());
  } catch (err) {
    return res.status(500).json({ code: 500, message: 'Internal Server Error' });
  }
});

router.delete('/:id/members/:userId', authRequired, validate(userIdParamSchema, 'params'), async (req, res) => {
  try {
    const { id, userId } = req.params;
    const { notFound, isAdmin } = await ensureAdmin(id, req.user.id);
    if (notFound) return res.status(404).json({ code: 404, message: 'Group not found' });
    if (!isAdmin) return res.status(403).json({ code: 403, message: 'Admin only' });

    const doc = await Group.findByIdAndUpdate(id, { $pull: { members: userId, admins: userId } }, { new: true });
    return res.status(200).json(doc.toJSON());
  } catch (err) {
    return res.status(500).json({ code: 500, message: 'Internal Server Error' });
  }
});

/**
 * POST /groups/:id/admins/:userId   (admin only)
 * DELETE /groups/:id/admins/:userId (admin only)
 */
router.post('/:id/admins/:userId', authRequired, validate(userIdParamSchema, 'params'), async (req, res) => {
  try {
    const { id, userId } = req.params;
    const { notFound, isAdmin } = await ensureAdmin(id, req.user.id);
    if (notFound) return res.status(404).json({ code: 404, message: 'Group not found' });
    if (!isAdmin) return res.status(403).json({ code: 403, message: 'Admin only' });

    const doc = await Group.findByIdAndUpdate(id, { $addToSet: { admins: userId, members: userId } }, { new: true });
    return res.status(200).json(doc.toJSON());
  } catch (err) {
    return res.status(500).json({ code: 500, message: 'Internal Server Error' });
  }
});

router.delete('/:id/admins/:userId', authRequired, validate(userIdParamSchema, 'params'), async (req, res) => {
  try {
    const { id, userId } = req.params;
    const { notFound, isAdmin } = await ensureAdmin(id, req.user.id);
    if (notFound) return res.status(404).json({ code: 404, message: 'Group not found' });
    if (!isAdmin) return res.status(403).json({ code: 403, message: 'Admin only' });

    // On ne peut pas retirer le DERNIER admin
    const g = await Group.findById(id).select('admins');
    if (g.admins.length <= 1 && g.admins[0].toString() === userId) {
      return res.status(400).json({ code: 400, message: 'Cannot remove the last admin' });
    }

    const doc = await Group.findByIdAndUpdate(id, { $pull: { admins: userId } }, { new: true });
    return res.status(200).json(doc.toJSON());
  } catch (err) {
    return res.status(500).json({ code: 500, message: 'Internal Server Error' });
  }
});

export default router;
