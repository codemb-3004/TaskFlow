// Entry point: check settings, connect to the database, then start listening.
import app from './app.js';
import { env, checkEnv } from './config/env.js';
import { connectDB } from './config/db.js';

try {
  checkEnv();
  await connectDB(env.mongoUri);
  app.listen(env.port, (error) => {
    if (error) throw error; // for example: the port is already in use
    console.log(`API running on http://localhost:${env.port}`);
  });
} catch (error) {
  console.error(`Could not start the server: ${error.message}`);
  process.exit(1);
}
