// Redirect logged-in users away from the landing page
if (localStorage.getItem("jwt_token")) {
  window.location.href = "/dashboard";
}

const tabLogin = document.getElementById("tab-login");
const tabRegister = document.getElementById("tab-register");
const formLogin = document.getElementById("form-login");
const formRegister = document.getElementById("form-register");
const errorMsg = document.getElementById("error-msg");

tabLogin.addEventListener("click", () => {
  tabLogin.classList.add("active");
  tabRegister.classList.remove("active");
  formLogin.classList.remove("hidden");
  formRegister.classList.add("hidden");
  errorMsg.textContent = "";
});

tabRegister.addEventListener("click", () => {
  tabRegister.classList.add("active");
  tabLogin.classList.remove("active");
  formRegister.classList.remove("hidden");
  formLogin.classList.add("hidden");
  errorMsg.textContent = "";
});

formLogin.addEventListener("submit", async (e) => {
  e.preventDefault();
  errorMsg.textContent = "";
  const email = document.getElementById("login-email").value;
  const password = document.getElementById("login-password").value;
  try {
    const data = await apiFetch("/auth/login", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    });
    localStorage.setItem("jwt_token", data.access_token);
    window.location.href = "/dashboard";
  } catch (err) {
    errorMsg.textContent = err.message;
  }
});

formRegister.addEventListener("submit", async (e) => {
  e.preventDefault();
  errorMsg.textContent = "";
  const email = document.getElementById("reg-email").value;
  const password = document.getElementById("reg-password").value;
  const first_name = document.getElementById("reg-firstname").value.trim();
  const last_name = document.getElementById("reg-lastname").value.trim();
  const mobile = document.getElementById("reg-mobile").value.trim();
  const address = document.getElementById("reg-address").value.trim();
  const city = document.getElementById("reg-city").value.trim();
  const zip_code = document.getElementById("reg-zip").value.trim();
  if (password.length < 8) {
    errorMsg.textContent = "Password must be at least 8 characters.";
    return;
  }
  try {
    const data = await apiFetch("/auth/register", {
      method: "POST",
      body: JSON.stringify({ email, password, first_name, last_name, mobile, address, city, zip_code }),
    });
    localStorage.setItem("jwt_token", data.access_token);
    window.location.href = "/dashboard";
  } catch (err) {
    errorMsg.textContent = err.message;
  }
});
