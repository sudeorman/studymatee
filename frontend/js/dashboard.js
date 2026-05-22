const token = localStorage.getItem("token");
const userName = localStorage.getItem("userName") || "öğrenci";

if (!token) {
  alert("Önce giriş yapmalısın");
  window.location.href = "login.html";
}

const courseCount = document.getElementById("courseCount");
const taskCount = document.getElementById("taskCount");
const dashboardCourseList = document.getElementById("dashboardCourseList");
const dashboardTaskList = document.getElementById("dashboardTaskList");
const welcomeText = document.getElementById("welcomeText");

welcomeText.innerText = "Hoş geldin, " + userName;

async function dashboardGetir() {
  const res = await fetch("http://localhost:5005/api/dashboard", {
    headers: {
      Authorization: "Bearer " + token,
    },
  });

  const data = await res.json();

  if (!res.ok) {
    alert(data.message);
    return;
  }

  courseCount.innerText = data.summary.courseCount;
  taskCount.innerText = data.summary.examCount;

  dashboardCourseList.innerHTML = "";
  dashboardTaskList.innerHTML = "";

  data.recentCourses.forEach(function (course) {
    const li = document.createElement("li");
    li.textContent =
      course.name + " - " + course.credit + " kredi - hedef not: " + course.targetGrade;
    dashboardCourseList.appendChild(li);
  });

  data.exams.forEach(function (exam) {
    const li = document.createElement("li");
    li.textContent =
      exam.title + " - " + exam.type + " - not: " + exam.score;
    dashboardTaskList.appendChild(li);
  });
}

dashboardGetir();