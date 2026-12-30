// One-time script: hashes any staff passwords still stored as plain text.
require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const Staff = require('./models/Staff');

(async () => {
  await mongoose.connect(process.env.MONGO_URI);
  const list = await Staff.find({ password: { $not: /^\$2[aby]\$/ } });
  for (const s of list) {
    if (s.password) await Staff.updateOne({ _id: s._id }, { password: await bcrypt.hash(s.password, 10) });
  }
  console.log(`Checked ${list.length} unhashed records.`);
  await mongoose.disconnect();
})().catch((err) => { console.error(err); process.exit(1); });
