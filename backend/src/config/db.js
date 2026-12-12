import mongoose from 'mongoose';

export async function connectDatabase() {
  const uri = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/lwd_database';
  mongoose.set('strictQuery', true);
  await mongoose.connect(uri, {
    dbName: 'lwd_database',
  });
  console.log(`[LWD DB] Connected to MongoDB database: ${mongoose.connection.name}`);
}
