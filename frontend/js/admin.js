requireAuth();

let currentPage = 1;
let searchTimer = null;
let editingUserId = null;

// Logout
document.getElementById("logout-btn").addEventListener("click", () => {
  localStorage.removeItem("jwt_token");
  window.location.href = "/";
});

// Load stats
async function loadStats() {
  try {
    const data = await apiFetch("/admin/stats");
    document.getElementById("stat-total-users").textContent = data.total_users;
    document.getElementById("stat-pro-users").textContent = data.pro_users;
    document.getElementById("stat-free-users").textContent = data.free_users;
    document.getElementById("stat-generations").textContent = data.total_generations;
  } catch (err) {
    if (err.message.includes("403") || err.message.toLowerCase().includes("admin")) {
      alert("Access denied. You need admin privileges.");
      window.location.href = "/dashboard";
    }
  }
}

// Load users table
async function loadUsers(page = 1, search = "") {
  const tbody = document.getElementById("users-tbody");
  tbody.innerHTML = '<tr><td colspan="10" class="loading-text">Loading...</td></tr>';

  try {
    const data = await apiFetch(`/admin/users?page=${page}&limit=20&search=${encodeURIComponent(search)}`);

    if (data.items.length === 0) {
      tbody.innerHTML = '<tr><td colspan="10" class="loading-text">No users found.</td></tr>';
      document.getElementById("pagination").innerHTML = "";
      return;
    }

    tbody.innerHTML = "";
    data.items.forEach((u) => {
      const tr = document.createElement("tr");
      tr.innerHTML = `
        <td>${u.id}</td>
        <td>${escapeHtml(u.first_name)} ${escapeHtml(u.last_name)}</td>
        <td>
          ${escapeHtml(u.email)}
          ${u.is_admin ? '<span class="admin-badge">Admin</span>' : ""}
        </td>
        <td>${escapeHtml(u.mobile)}</td>
        <td>${escapeHtml(u.city)}</td>
        <td><span class="tier-badge tier-${u.tier}">${u.tier}</span></td>
        <td>${u.tier === "pro" ? "∞" : u.credits_remaining}</td>
        <td>${u.generations_count}</td>
        <td>${new Date(u.created_at).toLocaleDateString()}</td>
        <td class="actions-cell">
          ${
            u.tier === "free"
              ? `<button class="btn-tier btn-upgrade" data-id="${u.id}">→ Pro</button>`
              : `<button class="btn-tier btn-downgrade" data-id="${u.id}">→ Free</button>`
          }
          <button class="btn-tier btn-credits" data-id="${u.id}" data-email="${escapeHtml(u.email)}" data-credits="${u.credits_remaining}">Credits</button>
          ${!u.is_admin ? `<button class="btn-tier btn-del" data-id="${u.id}">Delete</button>` : ""}
        </td>
      `;
      tbody.appendChild(tr);
    });

    // Tier toggle
    tbody.querySelectorAll(".btn-upgrade, .btn-downgrade").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const id = btn.dataset.id;
        const newTier = btn.classList.contains("btn-upgrade") ? "pro" : "free";
        if (!confirm(`Change user #${id} to ${newTier}?`)) return;
        try {
          await apiFetch(`/admin/users/${id}/tier`, {
            method: "PUT",
            body: JSON.stringify({ tier: newTier }),
          });
          loadUsers(currentPage, document.getElementById("search-input").value);
          loadStats();
        } catch (err) {
          alert(err.message);
        }
      });
    });

    // Credits modal
    tbody.querySelectorAll(".btn-credits").forEach((btn) => {
      btn.addEventListener("click", () => {
        editingUserId = btn.dataset.id;
        document.getElementById("modal-user-email").textContent = btn.dataset.email;
        document.getElementById("modal-credits-input").value = btn.dataset.credits;
        document.getElementById("credits-modal").classList.remove("hidden");
      });
    });

    // Delete
    tbody.querySelectorAll(".btn-del").forEach((btn) => {
      btn.addEventListener("click", async () => {
        if (!confirm(`Delete user #${btn.dataset.id}? This cannot be undone.`)) return;
        try {
          await fetch(`/api/admin/users/${btn.dataset.id}`, {
            method: "DELETE",
            headers: { Authorization: `Bearer ${localStorage.getItem("jwt_token")}` },
          });
          loadUsers(currentPage, document.getElementById("search-input").value);
          loadStats();
        } catch (err) {
          alert("Delete failed.");
        }
      });
    });

    // Pagination
    const totalPages = Math.ceil(data.total / data.limit);
    const paginationEl = document.getElementById("pagination");
    paginationEl.innerHTML = "";
    if (totalPages > 1) {
      if (page > 1) {
        const prev = document.createElement("button");
        prev.textContent = "← Prev";
        prev.className = "btn-page";
        prev.addEventListener("click", () => { currentPage--; loadUsers(currentPage, document.getElementById("search-input").value); });
        paginationEl.appendChild(prev);
      }
      const info = document.createElement("span");
      info.textContent = ` Page ${page} of ${totalPages} `;
      paginationEl.appendChild(info);
      if (page < totalPages) {
        const next = document.createElement("button");
        next.textContent = "Next →";
        next.className = "btn-page";
        next.addEventListener("click", () => { currentPage++; loadUsers(currentPage, document.getElementById("search-input").value); });
        paginationEl.appendChild(next);
      }
    }
  } catch (err) {
    tbody.innerHTML = `<tr><td colspan="7" class="error-text">${err.message}</td></tr>`;
  }
}

// Search
document.getElementById("search-input").addEventListener("input", (e) => {
  clearTimeout(searchTimer);
  searchTimer = setTimeout(() => {
    currentPage = 1;
    loadUsers(1, e.target.value);
  }, 400);
});

// Credits modal
document.getElementById("modal-cancel").addEventListener("click", () => {
  document.getElementById("credits-modal").classList.add("hidden");
});

document.getElementById("modal-save").addEventListener("click", async () => {
  const credits = parseInt(document.getElementById("modal-credits-input").value);
  if (isNaN(credits) || credits < 0) return;
  try {
    await apiFetch(`/admin/users/${editingUserId}/credits`, {
      method: "PUT",
      body: JSON.stringify({ credits }),
    });
    document.getElementById("credits-modal").classList.add("hidden");
    loadUsers(currentPage, document.getElementById("search-input").value);
  } catch (err) {
    alert(err.message);
  }
});

function escapeHtml(str) {
  return String(str).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

// Init
loadStats();
loadUsers();
