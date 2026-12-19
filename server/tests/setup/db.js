const mongoose = require('mongoose');

exports.connect = async () => {
  const uri = process.env.MONGO_URI_TEST;
  if (!uri) throw new Error('MONGO_URI_TEST is not set in server/.env');

  await mongoose.connect(uri);

  // Safety guard: never run destructive test cleanup on a real database
  if (!mongoose.connection.name.includes('test')) {
    await mongoose.connection.close();
    throw new Error(`Refusing to run tests on database "${mongoose.connection.name}"`);
  }
};

exports.clear = async () => {
  const { collections } = mongoose.connection;
  for (const key of Object.keys(collections)) {
    await collections[key].deleteMany({});
  }
};

exports.close = async () => {
  await mongoose.connection.dropDatabase();
  await mongoose.connection.close();
};