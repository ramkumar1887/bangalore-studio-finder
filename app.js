const LIKED_STORAGE_KEY = "zynga_bangalore_liked_studios_v1";
const VISITED_STORAGE_KEY = "zynga_bangalore_visited_studios_v1";
const NO_PHOTOS_STORAGE_KEY = "zynga_bangalore_no_photos_studios_v1";

let allStudios = [];
let likedIds = new Set(loadStoredIds(LIKED_STORAGE_KEY));
let visitedIds = new Set(loadStoredIds(VISITED_STORAGE_KEY));
let noPhotosIds = new Set(loadStoredIds(NO_PHOTOS_STORAGE_KEY));
let viewMode = "grid";
let likedOnly = false;
let sectionMode = "all"; // "all" | "new_built"
let currentModalId = null;

// DOM elements
const els = {
  statTotal: document.getElementById("statTotal"),
  statShowing: document.getElementById("statShowing"),
  statTier1: document.getElementById("statTier1"),
  statMedianRent: document.getElementById("statMedianRent"),
  heroSubtitle: document.getElementById("heroSubtitle"),
  tabAllBtn: document.getElementById("tabAllBtn"),
  tabNewBuiltBtn: document.getElementById("tabNewBuiltBtn"),
  tabAllCount: document.getElementById("tabAllCount"),
  tabNewBuiltCount: document.getElementById("tabNewBuiltCount"),
  newBuiltBanner: document.getElementById("newBuiltBanner"),
  likedBadge: document.getElementById("likedBadge"),
  toggleLikedOnlyBtn: document.getElementById("toggleLikedOnlyBtn"),
  exportLikedBtn: document.getElementById("exportLikedBtn"),
  resetFiltersBtn: document.getElementById("resetFiltersBtn"),
  emptyResetBtn: document.getElementById("emptyResetBtn"),
  searchInput: document.getElementById("searchInput"),
  proximitySelect: document.getElementById("proximitySelect"),
  platformSelect: document.getElementById("platformSelect"),
  furnishingSelect: document.getElementById("furnishingSelect"),
  posterSelect: document.getElementById("posterSelect"),
  maxRentRange: document.getElementById("maxRentRange"),
  maxRentLabel: document.getElementById("maxRentLabel"),
  rentQuickChips: document.getElementById("rentQuickChips"),
  minAreaSelect: document.getElementById("minAreaSelect"),
  noPhotosFilterSelect: document.getElementById("noPhotosFilterSelect"),
  sortSelect: document.getElementById("sortSelect"),
  gridViewBtn: document.getElementById("gridViewBtn"),
  tableViewBtn: document.getElementById("tableViewBtn"),
  resultsCountText: document.getElementById("resultsCountText"),
  cardsContainer: document.getElementById("cardsContainer"),
  tableContainer: document.getElementById("tableContainer"),
  tableBody: document.getElementById("tableBody"),
  emptyState: document.getElementById("emptyState"),
  detailModal: document.getElementById("detailModal"),
  modalBadges: document.getElementById("modalBadges"),
  modalTitle: document.getElementById("modalTitle"),
  modalLocality: document.getElementById("modalLocality"),
  modalBody: document.getElementById("modalBody"),
  modalLikeBtn: document.getElementById("modalLikeBtn"),
  modalLikeText: document.getElementById("modalLikeText"),
  modalNoPhotosBtn: document.getElementById("modalNoPhotosBtn"),
  modalNoPhotosText: document.getElementById("modalNoPhotosText"),
  modalExternalLink: document.getElementById("modalExternalLink"),
  closeModalBtn: document.getElementById("closeModalBtn"),
};

function loadStoredIds(key) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function saveLikedIds() {
  try {
    localStorage.setItem(LIKED_STORAGE_KEY, JSON.stringify([...likedIds]));
  } catch {
    // ignore storage errors
  }
  updateLikedBadge();
}

function markVisited(id) {
  if (!id || visitedIds.has(id)) return;
  visitedIds.add(id);
  try {
    localStorage.setItem(VISITED_STORAGE_KEY, JSON.stringify([...visitedIds]));
  } catch {
    // ignore storage errors
  }
  render();
}

function toggleNoPhotos(id) {
  if (!id) return;
  if (noPhotosIds.has(id)) {
    noPhotosIds.delete(id);
  } else {
    noPhotosIds.add(id);
  }
  try {
    localStorage.setItem(NO_PHOTOS_STORAGE_KEY, JSON.stringify([...noPhotosIds]));
  } catch {
    // ignore storage errors
  }
  render();
  if (currentModalId === id) {
    syncModalNoPhotosButton(id);
  }
}

function updateLikedBadge() {
  els.likedBadge.textContent = String(likedIds.size);
}

function toggleLike(id) {
  if (likedIds.has(id)) {
    likedIds.delete(id);
  } else {
    likedIds.add(id);
  }
  saveLikedIds();
  render();
  if (currentModalId === id) {
    syncModalLikeButton(id);
  }
}

function formatINR(val, fallback) {
  if (typeof val === "number" && !Number.isNaN(val)) {
    return "₹" + val.toLocaleString("en-IN");
  }
  return fallback || "Not specified";
}

function tierRank(tier) {
  if (!tier) return 9;
  if (tier.startsWith("Tier 1")) return 1;
  if (tier.startsWith("Tier 2")) return 2;
  return 3;
}

function tierClass(tier) {
  const r = tierRank(tier);
  if (r === 1) return "tag-tier1";
  if (r === 2) return "tag-tier2";
  return "tag-tier3";
}

function shortTierLabel(tier) {
  const r = tierRank(tier);
  if (r === 1) return "Tier 1 (<2.5 km)";
  if (r === 2) return "Tier 2 (2.5–6 km)";
  return "Tier 3 (>6 km)";
}

function matchesFurnishing(itemFurnishing, filterVal) {
  if (filterVal === "all") return true;
  const f = (itemFurnishing || "").toLowerCase();
  if (filterVal === "fully") return f.includes("fully") || (f.includes("furnished") && !f.includes("semi") && !f.includes("unfurnished"));
  if (filterVal === "semi") return f.includes("semi");
  if (filterVal === "unfurnished") return f.includes("unfurnished");
  return true;
}

function matchesPoster(item, filterVal) {
  if (filterVal === "all") return true;
  const pb = (item.posted_by || "").toLowerCase();
  const plat = (item.platform || "").toLowerCase();
  if (filterVal === "coliving") {
    return ["zolostays", "nestaway", "colive"].includes(plat) || pb.includes("colive");
  }
  if (filterVal === "owner") {
    return pb.includes("owner") || pb.includes("zero brokerage");
  }
  if (filterVal === "broker") {
    return pb.includes("agent") || pb.includes("broker") || pb.includes("dealer");
  }
  return true;
}

function getFilteredAndSorted() {
  const q = els.searchInput.value.trim().toLowerCase();
  const prox = els.proximitySelect.value;
  const plat = els.platformSelect.value;
  const furn = els.furnishingSelect.value;
  const poster = els.posterSelect.value;
  const maxRent = Number(els.maxRentRange.value);
  const minArea = Number(els.minAreaSelect.value);
  const noPhotosFilter = els.noPhotosFilterSelect.value;
  const sortBy = els.sortSelect.value;

  const filtered = allStudios.filter((s) => {
    if (sectionMode === "new_built" && !s.is_newly_built) return false;
    if (likedOnly && !likedIds.has(s.id)) return false;
    if (noPhotosFilter === "hide" && noPhotosIds.has(s.id)) return false;
    if (noPhotosFilter === "only" && !noPhotosIds.has(s.id)) return false;
    if (prox !== "all" && !(s.proximity_tier || "").startsWith(prox)) return false;
    if (plat !== "all" && s.platform !== plat) return false;
    if (!matchesFurnishing(s.furnishing, furn)) return false;
    if (!matchesPoster(s, poster)) return false;
    if (maxRent < 60000 && s.rent_inr != null && s.rent_inr > maxRent) return false;
    if (minArea > 0 && (s.area_sqft == null || s.area_sqft < minArea)) return false;

    if (q) {
      const hay = [
        s.title,
        s.locality,
        s.platform,
        s.amenities_highlights,
        s.posted_by,
        s.furnishing,
        s.section,
      ]
        .join(" ")
        .toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  filtered.sort((a, b) => {
    const rentA = a.rent_inr ?? 999999;
    const rentB = b.rent_inr ?? 999999;
    const areaA = a.area_sqft ?? -1;
    const areaB = b.area_sqft ?? -1;

    switch (sortBy) {
      case "proximity_rent": {
        const tDiff = tierRank(a.proximity_tier) - tierRank(b.proximity_tier);
        return tDiff !== 0 ? tDiff : rentA - rentB;
      }
      case "rent_asc":
        return rentA - rentB;
      case "rent_desc":
        return (b.rent_inr ?? -1) - (a.rent_inr ?? -1);
      case "area_desc":
        return areaB - areaA;
      case "area_asc":
        return (a.area_sqft ?? 999999) - (b.area_sqft ?? 999999);
      case "platform_asc":
        return (a.platform || "").localeCompare(b.platform || "");
      default:
        return 0;
    }
  });

  return filtered;
}

function escapeHtml(str) {
  return String(str ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function updateStats(filtered) {
  els.statTotal.textContent = allStudios.length;
  els.statShowing.textContent = filtered.length;
  const t1Count = filtered.filter((s) => tierRank(s.proximity_tier) === 1).length;
  els.statTier1.textContent = t1Count;

  const rents = filtered
    .map((s) => s.rent_inr)
    .filter((r) => typeof r === "number" && r > 0 && r < 500000)
    .sort((a, b) => a - b);

  if (rents.length === 0) {
    els.statMedianRent.textContent = "—";
  } else {
    const mid = Math.floor(rents.length / 2);
    const med = rents.length % 2 === 0 ? Math.round((rents[mid - 1] + rents[mid]) / 2) : rents[mid];
    els.statMedianRent.textContent = "₹" + med.toLocaleString("en-IN");
  }

  els.resultsCountText.textContent = likedOnly
    ? `Showing ${filtered.length} liked studio${filtered.length === 1 ? "" : "s"}`
    : `Showing ${filtered.length} of ${allStudios.length} studios`;
}

function renderCards(list) {
  els.cardsContainer.innerHTML = list
    .map((s) => {
      const isLiked = likedIds.has(s.id);
      const isVisited = visitedIds.has(s.id);
      const isNoPhotos = noPhotosIds.has(s.id);
      const isNewBuilt = Boolean(s.is_newly_built);
      return `
        <article class="studio-card ${isVisited ? "visited" : ""}" data-id="${s.id}">
          <div class="card-top">
            <div class="card-badges">
              <span class="tag tag-platform">${escapeHtml(s.platform)}</span>
              <span class="tag ${tierClass(s.proximity_tier)}">${escapeHtml(shortTierLabel(s.proximity_tier))}</span>
              ${isNewBuilt ? `<span class="tag tag-newbuilt">0–1 Yr Built</span>` : ""}
              ${isNoPhotos ? `<span class="tag tag-nophotos">No Photos</span>` : ""}
            </div>
            <button class="like-icon-btn ${isLiked ? "liked" : ""}" type="button" data-like-id="${s.id}" title="${isLiked ? "Remove from liked" : "Add to liked"}">
              ${isLiked ? "♥" : "♡"}
            </button>
          </div>
          <div>
            <h3 class="card-title">${escapeHtml(s.title)}</h3>
            <p class="card-locality">${escapeHtml(s.locality)}</p>
          </div>
          <div class="card-metrics">
            <div class="metric-item">
              <div class="m-label">Rent / mo</div>
              <div class="m-val">${escapeHtml(formatINR(s.rent_inr, s.rent_raw))}</div>
            </div>
            <div class="metric-item">
              <div class="m-label">Deposit</div>
              <div class="m-val">${escapeHtml(s.deposit || "—")}</div>
            </div>
            <div class="metric-item">
              <div class="m-label">Area</div>
              <div class="m-val">${s.area_sqft ? s.area_sqft + " sq.ft" : "—"}</div>
            </div>
          </div>
          <div class="card-meta">
            <span><strong>Furnishing:</strong> ${escapeHtml(s.furnishing || "Not specified")}</span>
            ${s.posted_by ? `<span><strong>Posted by:</strong> ${escapeHtml(s.posted_by)}</span>` : ""}
            ${s.availability ? `<span><strong>Availability:</strong> ${escapeHtml(s.availability)}</span>` : ""}
          </div>
          <p class="card-highlights">${escapeHtml(s.amenities_highlights || "")}</p>
          <div class="card-actions">
            <button class="btn btn-sm btn-ghost" type="button" data-detail-id="${s.id}">View Full Info</button>
            <div class="card-actions-right">
              <button class="btn btn-sm btn-nophotos ${isNoPhotos ? "active" : ""}" type="button" data-nophotos-id="${s.id}" title="${isNoPhotos ? "Unmark No Photos" : "Mark as No Photos"}">
                ${isNoPhotos ? "No Photos ✓" : "No Photos"}
              </button>
              ${s.url ? `<a class="btn btn-sm btn-primary" href="${escapeHtml(s.url)}" target="_blank" rel="noopener noreferrer" data-visit-id="${s.id}">Open Listing ↗</a>` : ""}
            </div>
          </div>
        </article>
      `;
    })
    .join("");
}

function renderTable(list) {
  els.tableBody.innerHTML = list
    .map((s) => {
      const isLiked = likedIds.has(s.id);
      const isVisited = visitedIds.has(s.id);
      const isNoPhotos = noPhotosIds.has(s.id);
      const isNewBuilt = Boolean(s.is_newly_built);
      return `
        <tr class="${isVisited ? "visited" : ""}">
          <td>
            <button class="like-icon-btn ${isLiked ? "liked" : ""}" type="button" data-like-id="${s.id}" title="${isLiked ? "Remove from liked" : "Add to liked"}">
              ${isLiked ? "♥" : "♡"}
            </button>
          </td>
          <td>
            <strong>${escapeHtml(s.title)}</strong> ${isNewBuilt ? `<span class="tag tag-newbuilt">0–1 Yr Built</span>` : ""} ${isNoPhotos ? `<span class="tag tag-nophotos">No Photos</span>` : ""}<br />
            <span style="color: var(--text-muted); font-size: 12px;">${escapeHtml(s.locality)}</span><br />
            <button class="btn-link" type="button" data-detail-id="${s.id}">Full details</button>
          </td>
          <td><span class="tag tag-platform">${escapeHtml(s.platform)}</span></td>
          <td><span class="tag ${tierClass(s.proximity_tier)}">${escapeHtml(shortTierLabel(s.proximity_tier))}</span></td>
          <td><strong>${escapeHtml(formatINR(s.rent_inr, s.rent_raw))}</strong></td>
          <td>${escapeHtml(s.deposit || "—")}</td>
          <td>${s.area_sqft ? s.area_sqft + " sq.ft" : "—"}</td>
          <td>${escapeHtml(s.furnishing || "—")}</td>
          <td>${escapeHtml(s.posted_by || "—")}</td>
          <td>
            <div class="card-actions-right">
              <button class="btn btn-sm btn-nophotos ${isNoPhotos ? "active" : ""}" type="button" data-nophotos-id="${s.id}" title="${isNoPhotos ? "Unmark No Photos" : "Mark as No Photos"}">
                ${isNoPhotos ? "No Photos ✓" : "No Photos"}
              </button>
              ${s.url ? `<a class="btn btn-sm btn-primary" href="${escapeHtml(s.url)}" target="_blank" rel="noopener noreferrer" data-visit-id="${s.id}">Open ↗</a>` : "—"}
            </div>
          </td>
        </tr>
      `;
    })
    .join("");
}

function render() {
  const filtered = getFilteredAndSorted();
  updateStats(filtered);

  if (filtered.length === 0) {
    els.cardsContainer.classList.add("hidden");
    els.tableContainer.classList.add("hidden");
    els.emptyState.classList.remove("hidden");
    return;
  }

  els.emptyState.classList.add("hidden");
  if (viewMode === "grid") {
    els.cardsContainer.classList.remove("hidden");
    els.tableContainer.classList.add("hidden");
    renderCards(filtered);
  } else {
    els.cardsContainer.classList.add("hidden");
    els.tableContainer.classList.remove("hidden");
    renderTable(filtered);
  }
}

function syncModalLikeButton(id) {
  const isLiked = likedIds.has(id);
  els.modalLikeBtn.classList.toggle("active", isLiked);
  els.modalLikeBtn.querySelector(".heart-icon").textContent = isLiked ? "♥" : "♡";
  els.modalLikeText.textContent = isLiked ? "Liked (Click to Remove)" : "Add to Liked";
}

function syncModalNoPhotosButton(id) {
  const isNoPhotos = noPhotosIds.has(id);
  els.modalNoPhotosBtn.classList.toggle("active", isNoPhotos);
  els.modalNoPhotosText.textContent = isNoPhotos ? "No Photos ✓ (Click to Unmark)" : "Mark No Photos";
}

function openModal(id) {
  const s = allStudios.find((x) => x.id === id);
  if (!s) return;
  currentModalId = id;

  els.modalBadges.innerHTML = `
    <span class="tag tag-platform">${escapeHtml(s.platform)}</span>
    <span class="tag ${tierClass(s.proximity_tier)}">${escapeHtml(s.proximity_tier || "")}</span>
    ${s.is_newly_built ? `<span class="tag tag-newbuilt">0–1 Yr Built</span>` : ""}
  `;
  els.modalTitle.textContent = s.title;
  els.modalLocality.textContent = s.locality;

  const fields = [
    ["Monthly Rent", s.rent_raw || formatINR(s.rent_inr, "Not specified")],
    ["Security Deposit", s.deposit || "Not specified"],
    ["Area", s.area_sqft ? `${s.area_sqft} sq.ft` : "Not specified"],
    ["Furnishing", s.furnishing || "Not specified"],
    ["Property Age", s.property_age || (s.is_newly_built ? "0–1 Years (Newly Built)" : "Not specified")],
    ["Floor / Building", s.floor_info || "Not specified"],
    ["Availability", s.availability || "Not specified"],
    ["Preferred Tenants", s.preferred_tenants || "Not specified"],
    ["Posted By", s.posted_by || "Not specified"],
    ["Amenities & Highlights", s.amenities_highlights || "Not specified", true],
    ["Search Category", s.section || "—", true],
  ];

  els.modalBody.innerHTML = fields
    .map(
      ([label, val, full]) => `
        <div class="detail-field ${full ? "full" : ""}">
          <div class="d-label">${escapeHtml(label)}</div>
          <div class="d-val">${escapeHtml(val)}</div>
        </div>
      `
    )
    .join("");

  if (s.url) {
    els.modalExternalLink.href = s.url;
    els.modalExternalLink.dataset.visitId = String(s.id);
    els.modalExternalLink.classList.remove("hidden");
  } else {
    delete els.modalExternalLink.dataset.visitId;
    els.modalExternalLink.classList.add("hidden");
  }

  syncModalLikeButton(id);
  syncModalNoPhotosButton(id);
  els.detailModal.classList.remove("hidden");
}

function closeModal() {
  currentModalId = null;
  els.detailModal.classList.add("hidden");
}

function resetFilters() {
  likedOnly = false;
  els.toggleLikedOnlyBtn.setAttribute("aria-pressed", "false");
  els.searchInput.value = "";
  els.proximitySelect.value = "all";
  els.platformSelect.value = "all";
  els.furnishingSelect.value = "all";
  els.posterSelect.value = "all";
  els.maxRentRange.value = "60000";
  els.maxRentLabel.textContent = "Any";
  els.minAreaSelect.value = "0";
  els.noPhotosFilterSelect.value = "all";
  els.sortSelect.value = "proximity_rent";
  updateRentChips(60000);
  render();
}

function updateRentChips(val) {
  document.querySelectorAll("#rentQuickChips .chip").forEach((c) => {
    c.classList.toggle("active", Number(c.dataset.rent) === Number(val));
  });
}

function exportLikedCsv() {
  const liked = allStudios.filter((s) => likedIds.has(s.id));
  if (liked.length === 0) {
    alert("You haven't liked any studios yet! Click the ♥ button on any studio to save it.");
    return;
  }
  const cols = ["id", "platform", "proximity_tier", "title", "locality", "rent_inr", "rent_raw", "deposit", "area_sqft", "furnishing", "posted_by", "availability", "url"];
  const escapeCsv = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;
  const rows = [cols.join(","), ...liked.map((s) => cols.map((c) => escapeCsv(s[c])).join(","))];
  const blob = new Blob(["\uFEFF" + rows.join("\n")], { type: "text/csv;charset=utf-8;" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = "liked_bangalore_studios.csv";
  a.click();
}

function bindEvents() {
  [els.searchInput, els.proximitySelect, els.platformSelect, els.furnishingSelect, els.posterSelect, els.minAreaSelect, els.noPhotosFilterSelect, els.sortSelect].forEach((el) => {
    el.addEventListener("input", render);
    el.addEventListener("change", render);
  });

  els.maxRentRange.addEventListener("input", () => {
    const v = Number(els.maxRentRange.value);
    els.maxRentLabel.textContent = v >= 60000 ? "Any" : "≤ ₹" + v.toLocaleString("en-IN");
    updateRentChips(v);
    render();
  });

  els.rentQuickChips.addEventListener("click", (e) => {
    const btn = e.target.closest(".chip");
    if (!btn) return;
    const v = Number(btn.dataset.rent);
    els.maxRentRange.value = String(v);
    els.maxRentLabel.textContent = v >= 60000 ? "Any" : "≤ ₹" + v.toLocaleString("en-IN");
    updateRentChips(v);
    render();
  });

  els.toggleLikedOnlyBtn.addEventListener("click", () => {
    likedOnly = !likedOnly;
    els.toggleLikedOnlyBtn.setAttribute("aria-pressed", String(likedOnly));
    render();
  });

  els.exportLikedBtn.addEventListener("click", exportLikedCsv);
  els.resetFiltersBtn.addEventListener("click", resetFilters);
  els.emptyResetBtn.addEventListener("click", resetFilters);

  els.tabAllBtn.addEventListener("click", () => {
    sectionMode = "all";
    els.tabAllBtn.classList.add("active");
    els.tabNewBuiltBtn.classList.remove("active");
    els.tabAllBtn.setAttribute("aria-selected", "true");
    els.tabNewBuiltBtn.setAttribute("aria-selected", "false");
    els.newBuiltBanner.classList.add("hidden");
    render();
  });

  els.tabNewBuiltBtn.addEventListener("click", () => {
    sectionMode = "new_built";
    els.tabNewBuiltBtn.classList.add("active");
    els.tabAllBtn.classList.remove("active");
    els.tabNewBuiltBtn.setAttribute("aria-selected", "true");
    els.tabAllBtn.setAttribute("aria-selected", "false");
    els.newBuiltBanner.classList.remove("hidden");
    render();
  });

  els.gridViewBtn.addEventListener("click", () => {
    viewMode = "grid";
    els.gridViewBtn.classList.add("active");
    els.tableViewBtn.classList.remove("active");
    render();
  });

  els.tableViewBtn.addEventListener("click", () => {
    viewMode = "table";
    els.tableViewBtn.classList.add("active");
    els.gridViewBtn.classList.remove("active");
    render();
  });

  document.addEventListener("click", (e) => {
    const visitLink = e.target.closest("[data-visit-id]");
    if (visitLink) {
      markVisited(Number(visitLink.dataset.visitId));
      return;
    }
    const noPhotosBtn = e.target.closest("[data-nophotos-id]");
    if (noPhotosBtn) {
      toggleNoPhotos(Number(noPhotosBtn.dataset.nophotosId));
      return;
    }
    const likeBtn = e.target.closest("[data-like-id]");
    if (likeBtn) {
      toggleLike(Number(likeBtn.dataset.likeId));
      return;
    }
    const detailBtn = e.target.closest("[data-detail-id]");
    if (detailBtn) {
      openModal(Number(detailBtn.dataset.detailId));
    }
  });

  document.addEventListener("auxclick", (e) => {
    if (e.button !== 1) return;
    const visitLink = e.target.closest("[data-visit-id]");
    if (visitLink) {
      markVisited(Number(visitLink.dataset.visitId));
    }
  });

  els.modalLikeBtn.addEventListener("click", () => {
    if (currentModalId != null) toggleLike(currentModalId);
  });

  els.modalNoPhotosBtn.addEventListener("click", () => {
    if (currentModalId != null) toggleNoPhotos(currentModalId);
  });

  els.closeModalBtn.addEventListener("click", closeModal);
  els.detailModal.addEventListener("click", (e) => {
    if (e.target === els.detailModal) closeModal();
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && !els.detailModal.classList.contains("hidden")) {
      closeModal();
    }
  });
}

async function init() {
  updateLikedBadge();
  bindEvents();

  const res = await fetch("studios.json?v=390", { cache: "no-store" });
  allStudios = await res.json();

  els.tabAllCount.textContent = String(allStudios.length);
  els.tabNewBuiltCount.textContent = String(allStudios.filter((s) => s.is_newly_built).length);
  if (els.heroSubtitle) {
    els.heroSubtitle.textContent = `${allStudios.length} live listings aggregated across 99acres, MagicBricks, NoBroker, Housing.com, ZoloStays, NestAway & Colive.`;
  }

  // Populate platform dropdown
  const platforms = [...new Set(allStudios.map((s) => s.platform).filter(Boolean))].sort();
  platforms.forEach((p) => {
    const opt = document.createElement("option");
    opt.value = p;
    opt.textContent = p;
    els.platformSelect.appendChild(opt);
  });

  render();
}

init().catch((err) => {
  console.error(err);
  els.resultsCountText.textContent = "Failed to load studios.json";
});
