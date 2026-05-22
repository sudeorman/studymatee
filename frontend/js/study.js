const studyForm = document.getElementById("studyForm");
const studyList = document.getElementById("studyList");

let studySessions = JSON.parse(localStorage.getItem("studySessions")) || [];

function calismalariYaz() {
  studyList.innerHTML = "";

  if (studySessions.length === 0) {
    studyList.innerHTML = "<li>henüz çalışma kaydı yok</li>";
    return;
  }

  studySessions.forEach(function(session, index) {
    const li = document.createElement("li");

    li.innerHTML = `
      <div>
        <strong>${session.course}</strong> - ${session.topic}<br>
        <small>${session.date} | ${session.duration} dakika</small>
      </div>
      <button onclick="calismaSil(${index})">sil</button>
    `;

    studyList.appendChild(li);
  });
}

function calismaSil(index) {
  studySessions.splice(index, 1);
  localStorage.setItem("studySessions", JSON.stringify(studySessions));
  calismalariYaz();
}

studyForm.addEventListener("submit", function(e) {
  e.preventDefault();

  const studyCourse = document.getElementById("studyCourse").value.trim();
  const studyTopic = document.getElementById("studyTopic").value.trim();
  const studyDuration = document.getElementById("studyDuration").value.trim();
  const studyDate = document.getElementById("studyDate").value;

  if (studyCourse === "" || studyTopic === "" || studyDuration === "" || studyDate === "") {
    alert("lütfen tüm alanları doldur");
    return;
  }

  const newStudy = {
    course: studyCourse,
    topic: studyTopic,
    duration: Number(studyDuration),
    date: studyDate
  };

  studySessions.push(newStudy);
  localStorage.setItem("studySessions", JSON.stringify(studySessions));

  calismalariYaz();
  studyForm.reset();
});

calismalariYaz();