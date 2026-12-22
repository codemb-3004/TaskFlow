import mongoose from 'mongoose';

export async function connectDB(uri) {
  // Give up after 5 seconds instead of the default 30, so problems show up quickly.
  await mongoose.connect(uri, { serverSelectionTimeoutMS: 5000 });
  console.log(`MongoDB connected: ${mongoose.connection.name}`);
}

// Do not queue queries for long while the database is unreachable.
mongoose.set('bufferTimeoutMS', 5000);
