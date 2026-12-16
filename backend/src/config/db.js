import mongoose from 'mongoose';

export async function connectDatabase() {
  const uri = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/lwd_database';
  mongoose.set('strictQuery', true);

  try {
    await mongoose.connect(uri, {
      dbName: 'lwd_database',
      serverSelectionTimeoutMS: 8000,
    });
    console.log(`[LWD DB] Connected to MongoDB database: ${mongoose.connection.name}`);
  } catch (err) {
    if (uri.includes('mongodb+srv://') || uri.includes('mongodb.net')) {
      console.error(
        '[LWD DB] MongoDB Atlas connection failed. Check:\n' +
          '  1. Atlas -> Network Access -> Add your current IP (or 0.0.0.0/0 for dev).\n' +
          '  2. Atlas -> Database -> Ensure the cluster is not Paused.\n' +
          '  3. Firewall/VPN allows outbound TCP port 27017.\n' +
          '  (Or use local MongoDB in backend/.env: MONGODB_URI=mongodb://127.0.0.1:27017/lwd_database)'
      );
    }
    throw err;
  }
}
