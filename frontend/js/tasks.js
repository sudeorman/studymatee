const taskForm = document.getElementById("taskForm");
const taskList = document.getElementById("taskList");

let tasks = JSON.parse(localStorage.getItem("tasks")) || [];

function gorevleriYaz() {

taskList.innerHTML = "";

tasks.forEach(function(task,index){

const li = document.createElement("li");

li.innerHTML = `
<strong>${task.name}</strong>
- ${task.course}
- ${task.date}

<button onclick="gorevSil(${index})">sil</button>
`;

taskList.appendChild(li);

});

}

function gorevSil(index){

tasks.splice(index,1);

localStorage.setItem("tasks",JSON.stringify(tasks));

gorevleriYaz();

}

taskForm.addEventListener("submit",function(e){

e.preventDefault();

const taskName = document.getElementById("taskName").value;
const taskCourse = document.getElementById("taskCourse").value;
const taskDate = document.getElementById("taskDate").value;

if(taskName === "" || taskCourse === "" || taskDate === ""){

alert("lütfen tüm alanları doldur");

return;

}

const newTask = {

name:taskName,
course:taskCourse,
date:taskDate

};

tasks.push(newTask);

localStorage.setItem("tasks",JSON.stringify(tasks));

gorevleriYaz();

taskForm.reset();

});

gorevleriYaz();