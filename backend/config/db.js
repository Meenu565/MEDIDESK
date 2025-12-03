const mongoose = require('mongoose');
require('dotenv').config();

const connectDB = async () => {
  try {
    // We will now use the MONGO_URI from the environment variables
    // The test setup will provide its own in-memory URI
    const db = process.env.MONGO_URI;
    
    await mongoose.connect(db, {
      // These options are deprecated but we can leave them for now
      useNewUrlParser: true,
      useUnifiedTopology: true,
    });

    console.log('MongoDB Connected...');
  } catch (err) {
    console.error(err.message);
    // Exit process with failure
    process.exit(1);
  }
};

module.exports = connectDB;
