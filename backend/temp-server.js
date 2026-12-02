import dotenv from 'dotenv';
import mongoose from 'mongoose';
dotenv.config({ path: './.env' });
if (!process.env.TEMP_MONGODB_URI || !process.env.TEMP_JWT_SECRET) {
  console.error('TEMP_MONGODB_URI and TEMP_JWT_SECRET are required.');
  process.exit(1);
}
const { app } = await import('./src/temporary/app.js');
await mongoose.connect(process.env.TEMP_MONGODB_URI);
const { TemporaryUser, TemporarySheet, TemporaryVersion } = await import('./src/temporary/models.js');
await Promise.all([TemporaryUser.init(), TemporarySheet.init(), TemporaryVersion.init()]);
app.listen(process.env.TEMP_PORT || 8001, () => console.log(`Temporary campaign API listening on port ${process.env.TEMP_PORT || 8001}`));
