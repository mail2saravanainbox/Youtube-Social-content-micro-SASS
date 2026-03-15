requireAuth();

let currentPage = 1;
const limit = 10;

async function loadHistory(page = 1) {
  const container = document.getElementById("history-list");
  const paginationEl = document.getElementById("pagination");
  container.innerHTML = '<p class="loading-text">Loading...</p>';

  try {
    const data = await apiFetch(`/history?page=${page}&limit=${limit}`);
    container.innerHTML = "";

    if (data.items.length === 0) {
      container.innerHTML = '<p class="empty-state">No generations yet. <a href="/dashboard">Create your first one!</a></p>';
      paginationEl.innerHTML = "";
      return;
    }

    data.items.forEach((item) => {
      const card = document.createElement("div");
      card.className = "history-card";
      card.innerHTML = `
        <div class="history-card-header">
          <span class="history-input-type">${item.input_type === "url" ? "YouTube URL" : "Topic"}</span>
          <span class="history-date">${new Date(item.created_at).toLocaleDateString()}</span>
          <button class="btn-delete" data-id="${item.id}">Delete</button>
        </div>
        <p class="history-input-value">${escapeHtml(item.input_value)}</p>
        <div class="history-preview">
          <strong>Twitter:</strong> ${escapeHtml(item.twitter_post || "—")}
        </div>
        <button class="btn-expand" data-id="${item.id}">Show all platforms</button>
        <div class="history-full hidden" id="full-${item.id}">
          <div class="platform-block"><strong>LinkedIn:</strong><p>${escapeHtml(item.linkedin_post || "—")}</p></div>
          <div class="platform-block"><strong>Instagram:</strong><p>${escapeHtml(item.instagram_caption || "—")}</p></div>
          <div class="platform-block"><strong>Short Description:</strong><p>${escapeHtml(item.short_description || "—")}</p></div>
        </div>
      `;
      container.appendChild(card);
    });

    // Expand toggles
    document.querySelectorAll(".btn-expand").forEach((btn) => {
      btn.addEventListener("click", () => {
        const fullEl = document.getElementById(`full-${btn.dataset.id}`);
        fullEl.classList.toggle("hidden");
        btn.textContent = fullEl.classList.contains("hidden") ? "Show all platforms" : "Hide";
      });
    });

    // Delete buttons
    document.querySelectorAll(".btn-delete").forEach((btn) => {
      btn.addEventListener("click", async () => {
        if (!confirm("Delete this generation?")) return;
        try {
          await fetch(`/api/history/${btn.dataset.id}`, {
            method: "DELETE",
            headers: { Authorization: `Bearer ${localStorage.getItem("jwt_token")}` },
          });
          loadHistory(currentPage);
        } catch {
          alert("Failed to delete.");
        }
      });
    });

    // Pagination
    const totalPages = Math.ceil(data.total / limit);
    paginationEl.innerHTML = "";
    if (totalPages > 1) {
      if (page > 1) {
        const prev = document.createElement("button");
        prev.textContent = "← Previous";
        prev.className = "btn-page";
        prev.addEventListener("click", () => { currentPage--; loadHistory(currentPage); });
        paginationEl.appendChild(prev);
      }
      const info = document.createElement("span");
      info.textContent = ` Page ${page} of ${totalPages} `;
      paginationEl.appendChild(info);
      if (page < totalPages) {
        const next = document.createElement("button");
        next.textContent = "Next →";
        next.className = "btn-page";
        next.addEventListener("click", () => { currentPage++; loadHistory(currentPage); });
        paginationEl.appendChild(next);
      }
    }
  } catch (err) {
    container.innerHTML = `<p class="error-text">${err.message}</p>`;
  }
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/\n/g, "<br>");
}

document.getElementById("logout-btn").addEventListener("click", () => {
  localStorage.removeItem("jwt_token");
  window.location.href = "/";
});

loadHistory();
