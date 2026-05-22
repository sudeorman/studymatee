const form = document.getElementById("registerForm");

form.addEventListener("submit", async function (e) {
  e.preventDefault();

  const name = document.getElementById("name").value;
  const email = document.getElementById("email").value;
  const password = document.getElementById("password").value;
  const password2 = document.getElementById("password2").value;

  if (!name || !email || !password || !password2) {
    alert("Lütfen tüm alanları doldur");
    return;
  }

  if (password !== password2) {
    alert("Şifreler aynı değil");
    return;
  }

  const res = await fetch("http://localhost:5005/api/register", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ name, email, password }),
  });

  const data = await res.json();

  if (!res.ok) {
    alert(data.message);
    return;
  }

  alert("Kayıt başarılı");
  window.location.href = "login.html";
});