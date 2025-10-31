import mongoose from 'mongoose';

const UserSchema = new mongoose.Schema({
  email: { type: String, required: true, unique: true, index: true, trim: true, lowercase: true },
  passwordHash: { type: String, required: true },
  firstname: { type: String, trim: true, default: '' },
  lastname: { type: String, trim: true, default: '' },
  avatar: { type: String, trim: true, default: '' }
}, {
  timestamps: true,
  collection: 'users',
  versionKey: false
}).set('toJSON', {
  transform: (doc, ret) => {
    // uniformiser l’output
    ret.id = ret._id;
    delete ret._id;
    delete ret.passwordHash; // jamais exposer
    return ret;
  }
});

export default UserSchema;