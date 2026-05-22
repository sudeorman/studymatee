const form = document.querySelector(".login-form");

form.addEventListener("submit", async function (e) {
  e.preventDefault();

  const email = document.getElementById("email").value;
  const password = document.getElementById("password").value;

  if (!email || !password) {
    alert("Lütfen bilgileri doldur");
    return;
  }

  const res = await fetch("http://localhost:5005/api/login", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ email, password }),
  });

  const data = await res.json();

  if (!res.ok) {
    alert(data.message);
    return;
  }

  localStorage.setItem("token", data.token);
  localStorage.setItem("userName", data.user.name);

  alert("Giriş başarılı");
  window.location.href = "dashboard.html";
});