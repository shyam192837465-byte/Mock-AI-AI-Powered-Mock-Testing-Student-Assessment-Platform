import mongoose from "mongoose";

const userSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true
  },
  registerNumber: {
    type: String,
    required: true,
    unique: true
  },
  password: {
    type: String,
    required: true
  },
  role: {
    type: String,
    default: "student"
  },
  department: {
    type: String,
    default: ""
  },
  year: {
    type: String,
    default: ""
  }
});

export default mongoose.model("User", userSchema);