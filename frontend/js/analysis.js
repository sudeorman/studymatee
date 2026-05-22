const studySessions = JSON.parse(localStorage.getItem("studySessions")) || [];

const totalStudyTime = document.getElementById("totalStudyTime");
const weeklyStudyTime = document.getElementById("weeklyStudyTime");
const mostStudiedCourse = document.getElementById("mostStudiedCourse");
const courseAnalysisList = document.getElementById("courseAnalysisList");
const feedbackList = document.getElementById("feedbackList");

function son7GunIcindemi(dateString) {
  const today = new Date();
  const sessionDate = new Date(dateString);

  const diffTime = today - sessionDate;
  const diffDays = diffTime / (1000 * 60 * 60 * 24);

  return diffDays <= 7 && diffDays >= 0;
}

function analizYap() {
  let totalMinutes = 0;
  let weeklyMinutes = 0;
  const courseTotals = {};

  studySessions.forEach(function(session) {
    totalMinutes += Number(session.duration);

    if (son7GunIcindemi(session.date)) {
      weeklyMinutes += Number(session.duration);
    }

    if (!courseTotals[session.course]) {
      courseTotals[session.course] = 0;
    }

    courseTotals[session.course] += Number(session.duration);
  });

  totalStudyTime.innerText = totalMinutes + " dakika";
  weeklyStudyTime.innerText = weeklyMinutes + " dakika";

  let maxCourse = "veri yok";
  let maxTime = 0;

  for (let course in courseTotals) {
    if (courseTotals[course] > maxTime) {
      maxTime = courseTotals[course];
      maxCourse = course + " (" + courseTotals[course] + " dk)";
    }
  }

  mostStudiedCourse.innerText = maxCourse;

  courseAnalysisList.innerHTML = "";
  feedbackList.innerHTML = "";

  if (studySessions.length === 0) {
    courseAnalysisList.innerHTML = "<li>henüz çalışma kaydı eklenmemiş</li>";
    feedbackList.innerHTML = "<li>analiz için önce çalışma kaydı eklemelisin</li>";
    return;
  }

  for (let course in courseTotals) {
    const li = document.createElement("li");
    li.textContent = course + " dersi toplam " + courseTotals[course] + " dakika çalışıldı.";
    courseAnalysisList.appendChild(li);
  }

  if (weeklyMinutes < 120) {
    const li = document.createElement("li");
    li.textContent = "bu hafta çalışma süren düşük görünüyor. günlük kısa tekrarlar ekleyebilirsin.";
    feedbackList.appendChild(li);
  }

  if (weeklyMinutes >= 120 && weeklyMinutes < 300) {
    const li = document.createElement("li");
    li.textContent = "çalışma düzenin orta seviyede. tekrar sürelerini biraz artırabilirsin.";
    feedbackList.appendChild(li);
  }

  if (weeklyMinutes >= 300) {
    const li = document.createElement("li");
    li.textContent = "bu hafta çalışma tempon iyi görünüyor. aynı düzeni korumaya devam et.";
    feedbackList.appendChild(li);
  }

  if (Object.keys(courseTotals).length === 1) {
    const li = document.createElement("li");
    li.textContent = "çalışmalar tek derste yoğunlaşmış görünüyor. diğer derslere de zaman ayırabilirsin.";
    feedbackList.appendChild(li);
  }

  for (let course in courseTotals) {
    if (courseTotals[course] < 60) {
      const li = document.createElement("li");
      li.textContent = course + " dersi için çalışma süren az. bu ders için ek tekrar yapılabilir.";
      feedbackList.appendChild(li);
    }
  }

  if (feedbackList.innerHTML === "") {
    feedbackList.innerHTML = "<li>genel çalışma düzenin dengeli görünüyor.</li>";
  }
}

analizYap();