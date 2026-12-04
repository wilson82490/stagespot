import mongoose from 'mongoose';

/**
 * Open the single MongoDB connection used by the whole API.
 * Pool size stays on the driver default: this is one long-running Express
 * process, not a serverless function, so extra pool tuning would be a guess.
 */
const connectDB = async () => {
  const uri = process.env.MONGO_URI;

  if (!uri) {
    throw new Error(
      'MONGO_URI is missing. Copy server/.env.example to server/.env and add your Atlas connection string.'
    );
  }

  const connection = await mongoose.connect(uri);
  console.log(`MongoDB connected: ${connection.connection.host}`);
  return connection;
};

export default connectDB;
