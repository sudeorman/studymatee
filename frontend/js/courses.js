const courseForm = document.getElementById("courseForm");
const courseList = document.getElementById("courseList");

const token = localStorage.getItem("token");

if (!token) {
  alert("Önce giriş yapmalısın");
  window.location.href = "login.html";
}

async function dersleriGetir() {
  const res = await fetch("http://localhost:5005/api/courses", {
    headers: {
      Authorization: "Bearer " + token,
    },
  });

  const courses = await res.json();

  courseList.innerHTML = "";

  courses.forEach(function (course) {
    const li = document.createElement("li");

    li.innerHTML = `
      <strong>${course.name}</strong>
      - ${course.credit} kredi
      - hedef not: ${course.targetGrade}
      <button onclick="dersSil('${course._id}')">sil</button>
    `;

    courseList.appendChild(li);
  });
}

async function dersSil(id) {
  const res = await fetch(`http://localhost:5005/api/courses/${id}`, {
    method: "DELETE",
    headers: {
      Authorization: "Bearer " + token,
    },
  });

  const data = await res.json();

  if (!res.ok) {
    alert(data.message);
    return;
  }

  dersleriGetir();
}

courseForm.addEventListener("submit", async function (e) {
  e.preventDefault();

  const courseName = document.getElementById("courseName").value;
  const courseCredit = document.getElementById("courseCredit").value;
  const targetGrade = document.getElementById("targetGrade").value;

  if (!courseName || !courseCredit || !targetGrade) {
    alert("Lütfen bütün alanları doldur");
    return;
  }

  const res = await fetch("http://localhost:5005/api/courses", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: "Bearer " + token,
    },
    body: JSON.stringify({
      name: courseName,
      credit: Number(courseCredit),
      targetGrade: Number(targetGrade),
    }),
  });

  const data = await res.json();

  if (!res.ok) {
    alert(data.message);
    return;
  }

  courseForm.reset();
  dersleriGetir();
});

dersleriGetir();