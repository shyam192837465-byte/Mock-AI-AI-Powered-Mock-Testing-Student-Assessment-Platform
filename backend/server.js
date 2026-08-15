import express from "express";
import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import cors from "cors";
import dotenv from "dotenv";
import axios from "axios";

import User from "./models/User.js";

dotenv.config({ path: "./.env" });

console.log("HF KEY:", process.env.HF_API_KEY);

const app = express();

app.use(cors());
app.use(express.json());

/* =========================
DATABASE
========================= */

mongoose.connect(process.env.MONGO_URI)
.then(()=>console.log("MongoDB connected"))
.catch(err=>{
console.error("MongoDB connection error:",err);
process.exit(1);
});

/* =========================
EXAM SCHEMA
========================= */

const examSchema = new mongoose.Schema({

title:String,
department:String,
year:String,
duration:Number,

maxAttempts:{
type:Number,
default:1
},

questions:[
{
question:String,
options:[String],
correctAnswer:String
}
],

createdAt:{
type:Date,
default:Date.now
}

});

const Exam = mongoose.model("Exam",examSchema);

/* =========================
ATTEMPT SCHEMA
========================= */

const attemptSchema = new mongoose.Schema({

studentName:String,
registerNumber:String,
department:String,
year:String,
examTitle:String,

score:Number,
total:Number,
percentage:Number,
performance:String,

timeTaken:Number,

date:{
type:Date,
default:Date.now
}

});

const Attempt = mongoose.model("Attempt",attemptSchema);

/* =========================
AI QUESTION GENERATOR
========================= */

app.post("/api/generate-ai-questions", async (req, res) => {

try {

const { topic, count, difficulty } = req.body;

const prompt = `
Generate ${count} multiple choice questions about ${topic}.
Difficulty: ${difficulty}

Return ONLY JSON in this format:

[
{
"question":"Question text",
"options":["Option A","Option B","Option C","Option D"],
"correctAnswer":"Option A"
}
]
`;

const response = await axios.post(

"https://router.huggingface.co/v1/chat/completions",

{
model: "meta-llama/Meta-Llama-3-8B-Instruct",

messages: [
{
role: "user",
content: prompt
}
],

max_tokens: 800,
temperature: 0.7

},

{
headers: {
Authorization: `Bearer ${process.env.HF_API_KEY}`,
"Content-Type": "application/json"
}
}

);

let text = response.data.choices[0].message.content;

/* extract JSON safely */

const jsonStart = text.indexOf("[");
const jsonEnd = text.lastIndexOf("]") + 1;

const jsonString = text.substring(jsonStart, jsonEnd);

const questions = JSON.parse(jsonString);

res.json(questions);

} catch (err) {

console.error("AI generation error:", err.response?.data || err);

res.status(500).json({ msg: "AI question generation failed" });

}

});
/* =========================
SIGNUP
========================= */

app.post("/api/signup",async(req,res)=>{

try{

const {name,registerNumber,password}=req.body;

const exists=await User.findOne({registerNumber});

if(exists)
return res.status(400).json({msg:"User already exists"});

const hashed=await bcrypt.hash(password,10);

await User.create({

name,
registerNumber,
password:hashed,
role:"student",
department:"",
year:""

});

res.status(201).json({msg:"Student registered successfully"});

}catch(err){

res.status(500).json({msg:"Signup failed"});

}

});

/* =========================
LOGIN
========================= */

app.post("/api/login",async(req,res)=>{

try{

const {registerNumber,password}=req.body;

const user=await User.findOne({registerNumber});

if(!user)
return res.status(401).json({msg:"Invalid credentials"});

const match=await bcrypt.compare(password,user.password);

if(!match)
return res.status(401).json({msg:"Invalid credentials"});

const token=jwt.sign(
{id:user._id,role:user.role},
process.env.JWT_SECRET,
{expiresIn:"2h"}
);

res.json({

token,
role:user.role,
name:user.name,
registerNumber:user.registerNumber,
department:user.department,
year:user.year

});

}catch(err){

res.status(500).json({msg:"Login failed"});

}

});

/* =========================
CREATE EXAM
========================= */

app.post("/api/create-exam",async(req,res)=>{

try{

const {
title,
department,
year,
duration,
questions,
maxAttempts
}=req.body;

const exam=new Exam({

title,
department,
year,
duration,
maxAttempts,
questions

});

await exam.save();

res.json({msg:"Exam published successfully"});

}catch(err){

res.status(500).json({msg:"Exam creation failed"});

}

});

/* =========================
GET STUDENT EXAMS
========================= */

app.get("/api/student-exams/:registerNumber",async(req,res)=>{

try{

const user=await User.findOne({
registerNumber:req.params.registerNumber
});

let exams;

if(user.department && user.year){

exams=await Exam.find({
department:user.department,
year:user.year
});

}else{

exams=await Exam.find();

}

res.json(exams);

}catch(err){

res.status(500).json({msg:"Failed to fetch exams"});

}

});

/* =========================
SUBMIT EXAM
========================= */

app.post("/api/submit-exam",async(req,res)=>{

try{

const {examId,answers,registerNumber,timeTaken}=req.body;

const exam=await Exam.findById(examId);

let score=0;

exam.questions.forEach((q,index)=>{

const correctIndex=["Option A","Option B","Option C","Option D"]
.indexOf(q.correctAnswer);

const correctOption=q.options[correctIndex];

if(answers[index]===correctOption){
score++;
}

});

const total=exam.questions.length;

const percentage=((score/total)*100).toFixed(2);

await Attempt.create({

registerNumber,
examTitle:exam.title,
score,
total,
percentage,
timeTaken

});

res.json({

score,
total,
percentage,
timeTaken

});

}catch(err){

res.status(500).json({msg:"Exam submission failed"});

}

});

const PORT = process.env.PORT || 5000;

app.listen(PORT,()=>console.log(`Server running on http://localhost:${PORT}`));