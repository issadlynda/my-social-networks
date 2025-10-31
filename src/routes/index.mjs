import authRoutes from './auth.mjs';
import groupsRoutes from './groups.mjs';

export default function Routes(app) {
  app.get('/__health', (req, res) => res.send('ok'));
  app.get('/', (req, res) => res.json({ ok: true, service: 'My Social Networks API' }));

  app.use('/auth', authRoutes);
  app.use('/groups', groupsRoutes);
}