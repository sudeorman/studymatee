const manualNoteForm = document.getElementById("manualNoteForm");
const pdfForm = document.getElementById("pdfForm");
const linkForm = document.getElementById("linkForm");

const manualNoteList = document.getElementById("manualNoteList");
const pdfList = document.getElementById("pdfList");
const linkList = document.getElementById("linkList");

let manualNotes = JSON.parse(localStorage.getItem("manualNotes")) || [];
let resourceLinks = JSON.parse(localStorage.getItem("resourceLinks")) || [];

const DB_NAME = "StudyMateDB";
const DB_VERSION = 1;
const STORE_NAME = "pdfFiles";

function openDatabase() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = function(event) {
      const db = event.target.result;

      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: "id", autoIncrement: true });
      }
    };

    request.onsuccess = function(event) {
      resolve(event.target.result);
    };

    request.onerror = function() {
      reject("veritabanı açılırken hata oluştu");
    };
  });
}

async function savePdfToDB(pdfObject) {
  const db = await openDatabase();

  return new Promise((resolve, reject) => {
    const transaction = db.transaction(STORE_NAME, "readwrite");
    const store = transaction.objectStore(STORE_NAME);

    const request = store.add(pdfObject);

    request.onsuccess = function() {
      resolve();
    };

    request.onerror = function() {
      reject("pdf kaydedilirken hata oluştu");
    };
  });
}

async function getAllPdfs() {
  const db = await openDatabase();

  return new Promise((resolve, reject) => {
    const transaction = db.transaction(STORE_NAME, "readonly");
    const store = transaction.objectStore(STORE_NAME);
    const request = store.getAll();

    request.onsuccess = function() {
      resolve(request.result);
    };

    request.onerror = function() {
      reject("pdfler okunurken hata oluştu");
    };
  });
}

async function deletePdfFromDB(id) {
  const db = await openDatabase();

  return new Promise((resolve, reject) => {
    const transaction = db.transaction(STORE_NAME, "readwrite");
    const store = transaction.objectStore(STORE_NAME);
    const request = store.delete(id);

    request.onsuccess = function() {
      resolve();
    };

    request.onerror = function() {
      reject("pdf silinirken hata oluştu");
    };
  });
}

function manuelNotlariYaz() {
  manualNoteList.innerHTML = "";

  if (manualNotes.length === 0) {
    manualNoteList.innerHTML = "<li>henüz manuel not eklenmemiş</li>";
    return;
  }

  manualNotes.slice().reverse().forEach(function(note, reverseIndex) {
    const realIndex = manualNotes.length - 1 - reverseIndex;

    const li = document.createElement("li");
  li.innerHTML = `
  <div>
    <strong>${link.title}</strong><br>
    <small>${link.course} | ${link.type}</small><br>
    <a href="${link.url}" target="_blank">${link.url}</a><br>
    <span>${link.note ? "not: " + link.note : "not eklenmemiş"}</span>
  </div>
  <button onclick="linkSil(${realIndex})">sil</button>
`;

    manualNoteList.appendChild(li);
  });
}

function linkleriYaz() {
  linkList.innerHTML = "";

  if (resourceLinks.length === 0) {
    linkList.innerHTML = "<li>henüz link eklenmemiş</li>";
    return;
  }

  resourceLinks.slice().reverse().forEach(function(link, reverseIndex) {
    const realIndex = resourceLinks.length - 1 - reverseIndex;

    const li = document.createElement("li");
    li.innerHTML = `
      <div>
        <strong>${link.title}</strong><br>
        <small>${link.course} | ${link.type}</small><br>
        <a href="${link.url}" target="_blank">${link.url}</a>
      </div>
      <button onclick="linkSil(${realIndex})">sil</button>
    `;

    linkList.appendChild(li);
  });
}

async function pdfleriYaz() {
  pdfList.innerHTML = "";

  const pdfs = await getAllPdfs();

  if (pdfs.length === 0) {
    pdfList.innerHTML = "<li>henüz pdf yüklenmemiş</li>";
    return;
  }

  pdfs.slice().reverse().forEach(function(pdf) {
    const fileUrl = URL.createObjectURL(pdf.file);

    const li = document.createElement("li");
    li.innerHTML = `
      <div>
        <strong>${pdf.title}</strong><br>
        <small>${pdf.course}</small><br>
        <a href="${fileUrl}" target="_blank">pdf aç</a>
      </div>
      <button onclick="pdfSil(${pdf.id})">sil</button>
    `;

    pdfList.appendChild(li);
  });
}

function manuelNotSil(index) {
  manualNotes.splice(index, 1);
  localStorage.setItem("manualNotes", JSON.stringify(manualNotes));
  manuelNotlariYaz();
}

function linkSil(index) {
  resourceLinks.splice(index, 1);
  localStorage.setItem("resourceLinks", JSON.stringify(resourceLinks));
  linkleriYaz();
}

async function pdfSil(id) {
  await deletePdfFromDB(id);
  pdfleriYaz();
}

manualNoteForm.addEventListener("submit", function(e) {
  e.preventDefault();

  const course = document.getElementById("manualCourse").value.trim();
  const title = document.getElementById("manualTitle").value.trim();
  const content = document.getElementById("manualContent").value.trim();
  const date = document.getElementById("manualDate").value;

  if (course === "" || title === "" || content === "" || date === "") {
    alert("lütfen tüm alanları doldur");
    return;
  }

  const newManualNote = {
    course,
    title,
    content,
    date
  };

  manualNotes.push(newManualNote);
  localStorage.setItem("manualNotes", JSON.stringify(manualNotes));

  manualNoteForm.reset();
  manuelNotlariYaz();
});

pdfForm.addEventListener("submit", async function(e) {
  e.preventDefault();

  const course = document.getElementById("pdfCourse").value.trim();
  const title = document.getElementById("pdfTitle").value.trim();
  const fileInput = document.getElementById("pdfFile");
  const file = fileInput.files[0];

  if (course === "" || title === "" || !file) {
    alert("lütfen tüm alanları doldur");
    return;
  }

  if (file.type !== "application/pdf") {
    alert("lütfen sadece pdf dosyası seç");
    return;
  }

  const pdfObject = {
    course,
    title,
    file
  };

  await savePdfToDB(pdfObject);

  pdfForm.reset();
  pdfleriYaz();
});

linkForm.addEventListener("submit", function(e) {
  e.preventDefault();

  const course = document.getElementById("linkCourse").value.trim();
  const title = document.getElementById("linkTitle").value.trim();
  const url = document.getElementById("linkUrl").value.trim();
  const type = document.getElementById("linkType").value;
  const note = document.getElementById("linkNote").value.trim();

  if (course === "" || title === "" || url === "") {
    alert("lütfen tüm alanları doldur");
    return;
  }
const newLink = {
  course,
  title,
  url,
  type,
  note
};

  resourceLinks.push(newLink);
  localStorage.setItem("resourceLinks", JSON.stringify(resourceLinks));

  linkForm.reset();
  linkleriYaz();
});

manuelNotlariYaz();
linkleriYaz();
pdfleriYaz();