import { MongoMemoryServer } from 'mongodb-memory-server';
import mongoose from 'mongoose';
import jwt from 'jsonwebtoken';

let mongoServer = null;

export const setupTestDB = async () => {
  mongoServer = await MongoMemoryServer.create();
  await mongoose.connect(mongoServer.getUri());
};

export const teardownTestDB = async () => {
  await mongoose.disconnect();
  if (mongoServer) await mongoServer.stop();
  mongoServer = null;
};

export const clearTestDB = async () => {
  const collections = mongoose.connection.collections;
  for (const key in collections) {
    await collections[key].deleteMany({});
  }
};

export const buildToken = (user) =>
  jwt.sign(
    { id: user._id.toString(), email: user.email },
    process.env.JWT_ACCESS_SECRET,
    { expiresIn: '1h' }
  );

export const createTestUser = async ({ email = 'test@test.com' } = {}) => {
  const { default: User } = await import('../models/User.js');
  const { default: Company } = await import('../models/Company.js');

  const company = await Company.create({
    name: 'Empresa Test SL',
    cif: `B${Date.now()}`.slice(0, 9),
    owner: new mongoose.Types.ObjectId()
  });

  const user = await User.create({
    email,
    password: 'hashed_password_for_tests',
    name: 'Test',
    lastName: 'User',
    role: 'admin',
    status: 'verified',
    company: company._id
  });

  company.owner = user._id;
  await company.save();

  return { user, company, token: buildToken(user) };
};
