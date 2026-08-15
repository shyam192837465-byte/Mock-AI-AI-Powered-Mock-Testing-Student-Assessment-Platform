import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import dotenv from "dotenv";
import User from "./models/User.js";

dotenv.config();

await mongoose.connect(process.env.MONGO_URI);

const exists = await User.findOne({ registerNumber: "admin" });
if (exists) {
  console.log("Admin already exists");
  process.exit();
}

const hashed = await bcrypt.hash("admin123", 10);

await User.create({
  name: "Admin",
  registerNumber: "admin",
  password: hashed,
  role: "admin"
});

console.log("✅ Admin created");
process.exit();
