import mongoose from 'mongoose';

let cached = globalThis.__careercoachMongoose;
if (!cached) {
  cached = globalThis.__careercoachMongoose = { conn: null, promise: null };
}

export default async function connectDB() {
  if (!process.env.MONGO_URI) {
    throw new Error('MONGO_URI is missing. Configure server/.env or Vercel environment variables.');
  }
  if (cached.conn && mongoose.connection.readyState === 1) {
    return cached.conn;
  }
  if (!cached.promise) {
    cached.promise = mongoose.connect(process.env.MONGO_URI).then(m => {
      console.log('MongoDB connected');
      return m;
    }).catch(err => {
      cached.promise = null;
      throw err;
    });
  }
  cached.conn = await cached.promise;
  return cached.conn;
}
