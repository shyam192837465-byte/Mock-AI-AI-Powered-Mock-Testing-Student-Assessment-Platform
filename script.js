const API_BASE = "http://127.0.0.1:5000/api";

/* =========================
GLOBAL STATE
========================= */
let currentExam = null;
let currentQuestionIndex = 0;
let selectedAnswers = [];
let tempQuestions = [];
let examStartTime = null;
let examTimerInterval = null;

/* =========================
AUTH
========================= */

function toggleAuth(view){
const login=document.getElementById('login-form-container');
const signup=document.getElementById('signup-form-container');
if(!login||!signup)return;
login.style.display=view==="signup"?"none":"block";
signup.style.display=view==="signup"?"block":"none";
}

async function signupUser(){

const name=document.getElementById("signup-name")?.value.trim();
const registerNumber=document.getElementById("signup-register")?.value.trim();
const password=document.getElementById("signup-password")?.value;

if(!name||!registerNumber||!password){
alert("Fill all fields");
return;
}

const res=await fetch(`${API_BASE}/signup`,{
method:"POST",
headers:{"Content-Type":"application/json"},
body:JSON.stringify({name,registerNumber,password})
});

const data=await res.json();
alert(data.msg);
}

async function loginTransition(){

const registerNumber=document.getElementById("username")?.value.trim();
const password=document.getElementById("password")?.value;

const res=await fetch(`${API_BASE}/login`,{
method:"POST",
headers:{"Content-Type":"application/json"},
body:JSON.stringify({registerNumber,password})
});

const data=await res.json();
if(!res.ok)return alert(data.msg);

localStorage.setItem("token",data.token);
localStorage.setItem("role",data.role);
localStorage.setItem("mockUser",data.name);
localStorage.setItem("registerNumber",data.registerNumber);
localStorage.setItem("department",data.department||"");
localStorage.setItem("year",data.year||"");

window.location.href=data.role==="admin"?"admin.html":"student.html";
}

function logout(){
localStorage.clear();
window.location.href="index.html";
}

function protectPage(role){
if(!localStorage.getItem("token")||
localStorage.getItem("role")!==role){
window.location.href="index.html";
}
}

/* =========================
ADMIN QUESTION CREATION
========================= */

function addQuestion(){

const question=document.getElementById("questionText")?.value.trim();
const optionA=document.getElementById("optionA")?.value.trim();
const optionB=document.getElementById("optionB")?.value.trim();
const optionC=document.getElementById("optionC")?.value.trim();
const optionD=document.getElementById("optionD")?.value.trim();
const correctAnswer=document.getElementById("correctAnswer")?.value;

if(!question||!optionA||!optionB||!optionC||!optionD||!correctAnswer){
alert("Fill all question fields");
return;
}

tempQuestions.push({
question,
options:[optionA,optionB,optionC,optionD],
correctAnswer
});

renderQuestionPreview();

document.getElementById("questionText").value="";
document.getElementById("optionA").value="";
document.getElementById("optionB").value="";
document.getElementById("optionC").value="";
document.getElementById("optionD").value="";
document.getElementById("correctAnswer").value="";
}

/* =========================
PUBLISH EXAM
========================= */

async function publishExam(){

const title=document.getElementById("examTitle")?.value.trim();
const department=document.getElementById("examDept")?.value;
const year=document.getElementById("examYear")?.value;
const duration=document.getElementById("examDuration")?.value;
const maxAttempts=document.getElementById("examAttempts")?.value;

if(!title||!department||!year||!duration||!maxAttempts){
alert("Fill all exam configuration fields");
return;
}

if(tempQuestions.length===0){
alert("Add at least one question");
return;
}

const res=await fetch(`${API_BASE}/create-exam`,{
method:"POST",
headers:{"Content-Type":"application/json"},
body:JSON.stringify({
title,
department,
year,
duration,
maxAttempts,
questions:tempQuestions
})
});

const data=await res.json();
alert(data.msg);

tempQuestions=[];
document.getElementById("questionPreview").innerHTML="";
}

/* =========================
QUESTION PREVIEW
========================= */

function renderQuestionPreview(){

const preview=document.getElementById("questionPreview");
if(!preview)return;

preview.innerHTML="";

tempQuestions.forEach((q,index)=>{

preview.innerHTML+=`

<div class="p-4 border rounded-xl bg-gray-50 relative">

<button onclick="removeQuestion(${index})"
class="absolute top-2 right-2 text-red-500 font-bold">
✖ </button>

<p class="font-semibold mb-2">
${index+1}. ${q.question}
</p>

<ul class="text-sm text-gray-700 space-y-1">
<li>A) ${q.options[0]}</li>
<li>B) ${q.options[1]}</li>
<li>C) ${q.options[2]}</li>
<li>D) ${q.options[3]}</li>
</ul>

<p class="text-xs text-green-600 mt-2 font-semibold">
Correct: ${q.correctAnswer}
</p>

</div>
`;
});
}

function removeQuestion(index){
if(!confirm("Remove this question?"))return;
tempQuestions.splice(index,1);
renderQuestionPreview();
}

/* =========================
ADMIN DATA
========================= */

async function loadAdminData(){
protectPage("admin");
loadStudents();
loadResults();
}

/* =========================
STUDENT DIRECTORY
========================= */

async function loadStudents(){

const res=await fetch(`${API_BASE}/students`);
const students=await res.json();

const container=document.getElementById("studentDirectory");
if(!container)return;

container.innerHTML="";
const departments={};

students.forEach(s=>{
if(!departments[s.department])departments[s.department]={};
if(!departments[s.department][s.year])departments[s.department][s.year]=[];
departments[s.department][s.year].push(s);
});

Object.keys(departments).forEach(dept=>{

container.innerHTML+=`

<div class="border rounded-2xl p-6 bg-gray-50">
<h2 class="text-xl font-bold mb-6 text-violet-700">${dept||"Unassigned Department"}</h2>
<div id="dept-${dept}" class="space-y-6"></div>
</div>
`;

const deptDiv=document.getElementById(`dept-${dept}`);

Object.keys(departments[dept]).forEach(year=>{

let rows="";

departments[dept][year].forEach(stu=>{
rows+=`

<tr class="border-b">
<td class="p-3">${stu.name}</td>
<td class="p-3">${stu.registerNumber}</td>
<td class="p-3">${stu.department}</td>
<td class="p-3">${stu.year}</td>
</tr>`;
});

deptDiv.innerHTML+=`

<div>

<h3 class="font-semibold mb-3">
Year ${year}
</h3>

<table class="w-full border rounded-xl overflow-hidden">

<thead class="bg-gray-200">
<tr>
<th class="p-3 text-left">Name</th>
<th class="p-3 text-left">Register No</th>
<th class="p-3 text-left">Department</th>
<th class="p-3 text-left">Year</th>
</tr>
</thead>

<tbody>
${rows}
</tbody>

</table>

</div>
`;
});
});
}

/* =========================
ADMIN RESULTS
========================= */

async function loadResults(){

try{

const res = await fetch(`${API_BASE}/admin-results`);
const data = await res.json();

const container = document.getElementById("resultsContainer");

if(!container) return;

container.innerHTML = "";

/* GROUP RESULTS BY DEPARTMENT AND YEAR */

const grouped = {};

Object.keys(data).forEach(exam=>{

data[exam].forEach(r=>{

if(!grouped[r.department])
grouped[r.department] = {};

if(!grouped[r.department][r.year])
grouped[r.department][r.year] = [];

grouped[r.department][r.year].push({
exam: exam,
...r
});

});

});

/* DISPLAY RESULTS */

Object.keys(grouped).forEach(dept=>{

container.innerHTML += `

<div class="border rounded-2xl p-6 bg-gray-50 mb-6">

<h2 class="text-2xl font-bold mb-4 text-violet-700">
Department: ${dept}
</h2>

<div id="dept-${dept}"></div>

</div>
`;

const deptDiv = document.getElementById(`dept-${dept}`);

Object.keys(grouped[dept]).forEach(year=>{

let rows = "";

grouped[dept][year].forEach(r=>{

rows += `

<tr class="border-b">

<td class="p-3">${r.exam}</td>
<td class="p-3">${r.studentName}</td>
<td class="p-3">${r.registerNumber}</td>
<td class="p-3">${r.score}/${r.total}</td>
<td class="p-3">${r.percentage}%</td>
<td class="p-3">${r.performance}</td>

</tr>
`;

});

deptDiv.innerHTML += `

<div class="mb-6">

<h3 class="font-semibold text-lg mb-3">
Year ${year}
</h3>

<table class="w-full border rounded-xl overflow-hidden">

<thead class="bg-gray-200">

<tr>
<th class="p-3 text-left">Exam</th>
<th class="p-3 text-left">Student</th>
<th class="p-3 text-left">Register No</th>
<th class="p-3 text-left">Score</th>
<th class="p-3 text-left">Percentage</th>
<th class="p-3 text-left">Performance</th>
</tr>

</thead>

<tbody>
${rows}
</tbody>

</table>

</div>
`;

});

});

}catch(err){

console.error("Result load error:",err);

}

}

/* =========================
ADMIN NAVIGATION
========================= */

function switchAdminTab(sectionId,btn){

document.querySelectorAll('.sidebar .nav-item')
.forEach(item=>item.classList.remove('active'));

if(btn)btn.classList.add('active');

document.querySelectorAll('.admin-section')
.forEach(section=>section.classList.remove('active'));

const target=document.getElementById(sectionId);
if(target)target.classList.add('active');

const titles={
"admin-overview":"College Overview",
"admin-students":"Student Directory",
"admin-exams":"Exam Controller",
"admin-grades":"Results Console"
};

const header=document.getElementById("admin-header-title");

if(header&&titles[sectionId]){
header.innerText=titles[sectionId];
}
}
/* =========================
   STUDENT TAB SWITCH
========================= */
function switchSection(el, id) {

    document.querySelectorAll('#student-nav .nav-item')
        .forEach(i => i.classList.remove('active'));

    if (el) el.classList.add('active');

    document.querySelectorAll('.dashboard-section')
        .forEach(s => s.classList.remove('active'));

    const section = document.getElementById(id);

    if (section) section.classList.add('active');

    /* ===== LOAD MOCK TESTS WHEN TAB OPENS ===== */

    if (id === "mock-section") {
        loadExams();
    }
}
/* =========================
   AI ASSISTANT
========================= */

async function sendMessage(){

    const input=document.getElementById("user-input");
    const chatBox=document.getElementById("chat-box");

    if(!input||!chatBox) return;

    const message=input.value.trim();

    if(message==="") return;

    // show user message
    chatBox.innerHTML+=`
    <div class="message msg-user">${message}</div>
    `;

    input.value="";

    try{

        const res=await fetch("http://127.0.0.1:8000/ai/chat",{
            method:"POST",
            headers:{
                "Content-Type":"application/json"
            },
            body:JSON.stringify({
                message:message
            })
        });

        const data=await res.json();

        chatBox.innerHTML+=`
        <div class="message msg-ai">${data.reply}</div>
        `;

        chatBox.scrollTop=chatBox.scrollHeight;

    }catch(err){

        chatBox.innerHTML+=`
        <div class="message msg-ai">
        AI server not responding.
        </div>
        `;
    }

}


/* =========================
   ENTER KEY SUPPORT
========================= */

function handleEnter(event){

    if(event.key==="Enter"){

        event.preventDefault();

        sendMessage();

    }

}
/* =========================
   LOAD STUDENT EXAMS
========================= */

async function loadExams() {

    try {

        const reg = localStorage.getItem("registerNumber");

        const container = document.getElementById("mockContainer");

        if (!container) return;

        container.innerHTML = "Loading exams...";

        const res = await fetch(`${API_BASE}/student-exams/${reg}`);

        const exams = await res.json();

        container.innerHTML = "";

        if (!exams.length) {

            container.innerHTML = `
            <div class="col-span-3 text-center py-10">
                <p class="text-gray-500 text-lg">
                    No exams available for your department & year.
                </p>
            </div>`;

            return;
        }

        exams.forEach(exam => {

            const attemptsUsed = exam.attemptsUsed || 0;
            const attemptsLeft = exam.maxAttempts - attemptsUsed;

            const disabled = attemptsLeft <= 0;

            container.innerHTML += `
            <div class="bg-white border rounded-2xl p-6 shadow">

                <h3 class="font-bold text-lg mb-2">
                    ${exam.title}
                </h3>

                <p>
                    ${exam.department} - Year ${exam.year}
                </p>

                <p>
                    Duration: ${exam.duration} mins
                </p>

                <p class="text-sm text-gray-500">
                    Attempts Left: ${attemptsLeft} / ${exam.maxAttempts}
                </p>

                <button 
                    ${disabled ? "disabled" : ""}
                    onclick="${disabled ? "" : `startExam('${exam._id}')`}"
                    class="px-4 py-2 mt-3 rounded 
                    ${disabled ? "bg-gray-400 cursor-not-allowed" : "bg-violet-600 text-white"}">

                    ${disabled ? "Attempts Finished" : "Attend Test"}

                </button>

            </div>
            `;
        });

    } catch (err) {

        console.error("Error loading exams:", err);

    }

}
/* =========================
START EXAM
========================= */

async function startExam(examId) {

    const reg = localStorage.getItem("registerNumber");

    const res = await fetch(`${API_BASE}/student-exams/${reg}`);
    const exams = await res.json();

    currentExam = exams.find(e => e._id === examId);

    if (!currentExam) {
        alert("Exam not found.");
        return;
    }

    const attemptsUsed = currentExam.attemptsUsed || 0;

    if (attemptsUsed >= currentExam.maxAttempts) {
        alert("Maximum attempts reached for this exam.");
        return;
    }

    currentQuestionIndex = 0;

    selectedAnswers = new Array(currentExam.questions.length).fill(null);

    examStartTime = new Date();

    startExamTimer();

    renderQuestion();
}
/* =========================
RENDER QUESTION
========================= */

function renderQuestion() {

    const q = currentExam.questions[currentQuestionIndex];

    const section = document.getElementById("mock-section");

    section.innerHTML = `
<div class="bg-white p-8 rounded-2xl shadow-lg max-w-3xl mx-auto">

    <div class="flex justify-between items-center mb-4">

        <h2 class="text-xl font-bold">
            Question ${currentQuestionIndex + 1} of ${currentExam.questions.length}
        </h2>

        <div class="text-red-500 font-bold text-lg">
            ⏱ Time Left: <span id="examTimer">00:00</span>
        </div>

    </div>

    <p class="mb-4 font-semibold">${q.question}</p>
            ${q.options.map(option => `
                <label class="block border p-3 mb-2 rounded-xl">

                    <input type="radio"
                        name="option"
                        value="${option}"
                        onchange="selectedAnswers[${currentQuestionIndex}]='${option}'">

                    ${option}

                </label>
            `).join("")}

            <div class="flex justify-between mt-6">

                <button onclick="prevQuestion()"
                    class="bg-gray-300 px-6 py-2 rounded-xl">
                    Previous
                </button>

                ${currentQuestionIndex === currentExam.questions.length - 1 ?

                `<button onclick="submitExam()"
                    class="bg-green-600 text-white px-6 py-2 rounded-xl">
                    Submit
                </button>`

                :

                `<button onclick="nextQuestion()"
                    class="bg-violet-600 text-white px-6 py-2 rounded-xl">
                    Next
                </button>`
                }

            </div>

        </div>
    `;
}

/* =========================
NEXT / PREVIOUS
========================= */

function nextQuestion() {

    if (currentQuestionIndex < currentExam.questions.length - 1) {

        currentQuestionIndex++;

        renderQuestion();
    }
}

function prevQuestion() {

    if (currentQuestionIndex > 0) {

        currentQuestionIndex--;

        renderQuestion();
    }
}

/* =========================
SUBMIT EXAM
========================= */

async function submitExam() {

    clearInterval(examTimerInterval);

    if (!currentExam) return;

    /* CHECK IF ALL ANSWERS FILLED */

    if (selectedAnswers.includes(null)) {
        alert("Please answer all questions before submitting.");
        return;
    }

    const examEndTime = new Date();
    const timeTaken = Math.floor((examEndTime - examStartTime) / 1000);

    const res = await fetch(`${API_BASE}/submit-exam`, {

        method: "POST",

        headers: {
            "Content-Type": "application/json"
        },

        body: JSON.stringify({
            examId: currentExam._id,
            answers: selectedAnswers,
            registerNumber: localStorage.getItem("registerNumber"),
            timeTaken
        })

    });

    const result = await res.json();

    document.getElementById("mock-section").innerHTML = `

        <div class="bg-white p-8 rounded-2xl text-center shadow-lg">

            <h2 class="text-2xl font-bold mb-4">
                Exam Completed
            </h2>

            <p class="text-lg mb-2">
                Score: ${result.score} / ${result.total}
            </p>

            <p class="text-lg mb-2">
                Percentage: ${result.percentage}%
            </p>

            <p class="text-lg mb-2">
                Time Taken: ${result.timeTaken} seconds
            </p>

            <p class="text-lg font-semibold text-violet-600">
                Performance: ${result.performance}
            </p>

            <button onclick="goBackToTests()"
                class="mt-6 bg-violet-600 text-white px-6 py-2 rounded-xl">

                Back to Mock Tests

            </button>

        </div>
    `;
}
function goBackToTests() {

    currentExam = null;
    currentQuestionIndex = 0;
    selectedAnswers = [];

    document.getElementById("mock-section").innerHTML = `
        <div class="bg-white rounded-2xl p-6 shadow">

            <h3 class="text-xl font-bold mb-4">
                Available Mock Tests
            </h3>

            <div id="mockContainer" class="grid grid-cols-3 gap-6"></div>

        </div>
    `;

    loadExams();
}
function startExamTimer() {

    const totalSeconds = currentExam.duration * 60;

    let remaining = totalSeconds;

    clearInterval(examTimerInterval);

    examTimerInterval = setInterval(() => {

        const minutes = Math.floor(remaining / 60);
        const seconds = remaining % 60;

        const timerElement = document.getElementById("examTimer");

        if (timerElement) {
            timerElement.innerText =
                String(minutes).padStart(2, "0") + ":" +
                String(seconds).padStart(2, "0");
        }

        if (remaining <= 0) {

            clearInterval(examTimerInterval);

            alert("Time is up! Submitting exam.");

            submitExam();

        }

        remaining--;

    }, 1000);
}
/* =========================
AI QUESTION GENERATOR
========================= */

async function generateAIQuestions(){

const topic=document.getElementById("aiTopic").value;
const count=document.getElementById("aiCount").value;
const difficulty=document.getElementById("aiDifficulty").value;

if(!topic || !count){
alert("Enter topic and question count");
return;
}

try{

const res=await fetch(`${API_BASE}/generate-ai-questions`,{

method:"POST",

headers:{
"Content-Type":"application/json"
},

body:JSON.stringify({
topic,
count,
difficulty
})

});

const questions=await res.json();

questions.forEach(q=>{

tempQuestions.push({
question:q.question,
options:q.options,
correctAnswer:q.correctAnswer
});

});

renderQuestionPreview();

alert("AI questions generated successfully");

}catch(err){

console.error(err);

alert("AI generation failed");

}

}