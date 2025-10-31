import express from 'express';
import mongoose from 'mongoose';
import cors from 'cors';
import dotenv from 'dotenv';
import Routes from './routes/index.mjs';

dotenv.config();

class Server {
  constructor() {
    this.app = express();
    this.port = process.env.PORT || 3000;
    this.mongodbUri = process.env.MONGODB_URI;

    this.app.use(cors());
    this.app.use(express.json());

    // Route santé
    this.app.get('/__health', (req, res) => res.send('ok'));
  }

  async run() {
    try {
      await mongoose.connect(this.mongodbUri);
      console.log('✅ MongoDB connected');

      // Monter les routes
      Routes(this.app);

      this.app.listen(this.port, '0.0.0.0', () =>
        console.log(`🚀 Server running on port ${this.port}`)
      );
    } catch (err) {
      console.error('❌ Error connecting to MongoDB', err);
      process.exit(1);
    }
  }
}

export default Server;