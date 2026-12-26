import mongoose from 'mongoose';

export const connectDatabase = async () => {
  if (!process.env.MONGODB_URI) {
    throw new Error('MONGODB_URI is required. Configure backend/.env before starting the API.');
  }

  try {
    await mongoose.connect(process.env.MONGODB_URI, { serverSelectionTimeoutMS: 10000 });
  } catch (error) {
    const detail = error instanceof Error
      ? error.message.replace(/(mongodb(?:\+srv)?:\/\/)[^@\s]+@/gi, '$1<credentials-redacted>@')
      : 'Unknown connection error.';
    throw new Error(
      `MongoDB connection failed. Verify the Atlas URI, database credentials, and Network Access allowlist. ${detail}`
    );
  }
  console.log(`MongoDB connected (${mongoose.connection.name})`);
};
