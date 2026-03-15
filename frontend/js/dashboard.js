requireAuth();

let currentUser = null;

async function loadUser() {
  currentUser = await apiFetch("/auth/me");
  document.getElementById("user-email").textContent = currentUser.email;
  updateCredits(currentUser.credits_remaining, currentUser.tier);
}

function updateCredits(credits, tier) {
  const badge = document.getElementById("credits-badge");
  const warning = document.getElementById("credits-warning");
  if (tier === "pro") {
    badge.textContent = "Pro — Unlimited";
    badge.className = "badge badge-pro";
    warning.classList.add("hidden");
  } else {
    badge.textContent = `${credits} credit${credits !== 1 ? "s" : ""} left`;
    badge.className = credits <= 1 ? "badge badge-low" : "badge badge-free";
    warning.classList.toggle("hidden", credits > 1);
  }
}

document.getElementById("logout-btn").addEventListener("click", () => {
  localStorage.removeItem("jwt_token");
  window.location.href = "/";
});

const form = document.getElementById("generate-form");
const resultSection = document.getElementById("result-section");
const spinner = document.getElementById("spinner");
const generateBtn = document.getElementById("generate-btn");
const errorBox = document.getElementById("generate-error");

form.addEventListener("submit", async (e) => {
  e.preventDefault();
  errorBox.classList.add("hidden");
  resultSection.classList.add("hidden");
  spinner.classList.remove("hidden");
  generateBtn.disabled = true;

  const input_type = document.querySelector('input[name="input_type"]:checked').value;
  const input_value = document.getElementById("input-value").value.trim();

  try {
    const data = await apiFetch("/generate", {
      method: "POST",
      body: JSON.stringify({ input_type, input_value }),
    });

    document.getElementById("out-twitter").textContent = data.twitter_post || "";
    document.getElementById("out-linkedin").textContent = data.linkedin_post || "";
    document.getElementById("out-instagram").textContent = data.instagram_caption || "";
    document.getElementById("out-description").textContent = data.short_description || "";

    if (data.credits_remaining !== null && data.credits_remaining !== undefined) {
      updateCredits(data.credits_remaining, currentUser.tier);
      currentUser.credits_remaining = data.credits_remaining;
    }

    resultSection.classList.remove("hidden");
    resultSection.scrollIntoView({ behavior: "smooth" });
  } catch (err) {
    errorBox.textContent = err.message;
    errorBox.classList.remove("hidden");
  } finally {
    spinner.classList.add("hidden");
    generateBtn.disabled = false;
  }
});

// Copy buttons
document.querySelectorAll(".copy-btn").forEach((btn) => {
  btn.addEventListener("click", () => {
    const targetId = btn.dataset.target;
    const text = document.getElementById(targetId).textContent;
    navigator.clipboard.writeText(text).then(() => {
      const original = btn.textContent;
      btn.textContent = "Copied!";
      setTimeout(() => (btn.textContent = original), 1500);
    });
  });
});

loadUser();
