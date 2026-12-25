const LIKED_STORAGE_KEY = "zynga_bangalore_liked_studios_v1";
const STARRED_STORAGE_KEY = "zynga_bangalore_starred_studios_v1";
const VISITED_STORAGE_KEY = "zynga_bangalore_visited_studios_v1";
const NO_PHOTOS_STORAGE_KEY = "zynga_bangalore_no_photos_studios_v1";
const MERGED_GROUPS_STORAGE_KEY = "zynga_bangalore_merged_groups_v1";
const CUSTOM_PHONES_STORAGE_KEY = "zynga_bangalore_custom_phones_v1";
const DELETED_STORAGE_KEY = "zynga_bangalore_deleted_studios_v1";
const OWNER_NOTES_STORAGE_KEY = "zynga_bangalore_owner_notes_v1";

let allStudios = [];
let likedIds = new Set(loadStoredIds(LIKED_STORAGE_KEY));
let starredIds = new Set(loadStoredIds(STARRED_STORAGE_KEY));
let visitedIds = new Set(loadStoredIds(VISITED_STORAGE_KEY));
let noPhotosIds = new Set(loadStoredIds(NO_PHOTOS_STORAGE_KEY));
let deletedIds = new Set(loadStoredIds(DELETED_STORAGE_KEY));
let mergedGroups = loadMergedGroups();
let customPhones = loadCustomPhones();
let ownerNotes = loadOwnerNotes();
let editingPhoneId = null;
let selectedForMerge = new Set();
let viewMode = "grid";
let likedOnly = false;
let starredOnly = false;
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
  starredBadge: document.getElementById("starredBadge"),
  toggleStarredOnlyBtn: document.getElementById("toggleStarredOnlyBtn"),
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
  modalStarBtn: document.getElementById("modalStarBtn"),
  modalStarText: document.getElementById("modalStarText"),
  modalNoPhotosBtn: document.getElementById("modalNoPhotosBtn"),
  modalNoPhotosText: document.getElementById("modalNoPhotosText"),
  modalUnmergeBtn: document.getElementById("modalUnmergeBtn"),
  modalDeleteBtn: document.getElementById("modalDeleteBtn"),
  modalExternalLink: document.getElementById("modalExternalLink"),
  deletedRestoreWrap: document.getElementById("deletedRestoreWrap"),
  deletedCount: document.getElementById("deletedCount"),
  restoreDeletedBtn: document.getElementById("restoreDeletedBtn"),
  closeModalBtn: document.getElementById("closeModalBtn"),
  mergeBar: document.getElementById("mergeBar"),
  mergeBarText: document.getElementById("mergeBarText"),
  clearSelectionBtn: document.getElementById("clearSelectionBtn"),
  mergeSelectedBtn: document.getElementById("mergeSelectedBtn"),
};

function loadStoredIds(key) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function loadMergedGroups() {
  try {
    const raw = localStorage.getItem(MERGED_GROUPS_STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.filter((g) => Array.isArray(g) && g.length > 1) : [];
  } catch {
    return [];
  }
}

function loadCustomPhones() {
  try {
    const raw = localStorage.getItem(CUSTOM_PHONES_STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : {};
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
}

function loadOwnerNotes() {
  try {
    const raw = localStorage.getItem(OWNER_NOTES_STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : {};
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
}

function saveOwnerNotes(id, noteObj) {
  ownerNotes[String(id)] = noteObj;
  try {
    localStorage.setItem(OWNER_NOTES_STORAGE_KEY, JSON.stringify(ownerNotes));
  } catch {
    // ignore storage errors
  }
  if (noteObj.phone !== undefined) {
    const cleaned = String(noteObj.phone || "").trim();
    if (cleaned) {
      customPhones[String(id)] = cleaned;
    } else {
      delete customPhones[String(id)];
    }
    try {
      localStorage.setItem(CUSTOM_PHONES_STORAGE_KEY, JSON.stringify(customPhones));
    } catch {
      // ignore
    }
  }
  render();
}

function saveCustomPhone(id, phone) {
  const cleaned = String(phone || "").trim();
  if (cleaned) {
    customPhones[String(id)] = cleaned;
  } else {
    delete customPhones[String(id)];
  }
  try {
    localStorage.setItem(CUSTOM_PHONES_STORAGE_KEY, JSON.stringify(customPhones));
  } catch {
    // ignore storage errors
  }
  editingPhoneId = null;
  render();
  if (currentModalId === id) {
    openModal(id);
  }
}

function saveMergedGroups() {
  try {
    localStorage.setItem(MERGED_GROUPS_STORAGE_KEY, JSON.stringify(mergedGroups));
  } catch {
    // ignore storage errors
  }
}

function deleteCard(itemOrId) {
  const displayList = getDisplayStudios();
  const item = typeof itemOrId === "object" ? itemOrId : displayList.find((x) => x.id === itemOrId);
  const ids = item ? getMemberIds(item) : [itemOrId];
  ids.forEach((id) => {
    deletedIds.add(id);
    selectedForMerge.delete(id);
  });
  try {
    localStorage.setItem(DELETED_STORAGE_KEY, JSON.stringify([...deletedIds]));
  } catch {
    // ignore storage errors
  }
  updateMergeBar();
  updateDeletedUI();
  if (currentModalId != null && ids.includes(currentModalId)) {
    closeModal();
  }
  render();
}

function restoreDeletedCards() {
  deletedIds.clear();
  try {
    localStorage.removeItem(DELETED_STORAGE_KEY);
  } catch {
    // ignore storage errors
  }
  updateDeletedUI();
  render();
}

function updateDeletedUI() {
  const count = deletedIds.size;
  if (els.deletedCount) els.deletedCount.textContent = String(count);
  if (els.deletedRestoreWrap) els.deletedRestoreWrap.classList.toggle("hidden", count === 0);
  const activeCount = allStudios.filter((s) => !deletedIds.has(s.id)).length;
  const activeNewBuilt = allStudios.filter((s) => !deletedIds.has(s.id) && s.is_newly_built).length;
  if (els.tabAllCount) els.tabAllCount.textContent = String(activeCount);
  if (els.tabNewBuiltCount) els.tabNewBuiltCount.textContent = String(activeNewBuilt);
}

function getDisplayStudios() {
  const byId = new Map(allStudios.filter((s) => !deletedIds.has(s.id)).map((s) => [s.id, s]));
  const consumed = new Set();
  const result = [];

  for (const groupIds of mergedGroups) {
    const members = groupIds.map((id) => byId.get(id)).filter(Boolean);
    if (members.length <= 1) continue;
    members.forEach((m) => consumed.add(m.id));
    const primary = members[0];
    const uniquePlatforms = [...new Set(members.map((m) => m.platform).filter(Boolean))];
    const combinedPosters = [...new Set(members.map((m) => m.posted_by).filter(Boolean))].join(" • ");
    const combinedHighlights = members
      .map((m) => `[${m.platform}${m.posted_by ? " - " + m.posted_by.split("|")[0].trim() : ""}] ${m.amenities_highlights || ""}`)
      .join(" | ");

    result.push({
      ...primary,
      is_newly_built: members.some((m) => m.is_newly_built),
      platform: uniquePlatforms.join(" + "),
      posted_by: combinedPosters || primary.posted_by,
      amenities_highlights: combinedHighlights,
      merged_members: members,
    });
  }

  for (const s of allStudios) {
    if (!deletedIds.has(s.id) && !consumed.has(s.id)) {
      result.push(s);
    }
  }
  return result;
}

function getMemberIds(item) {
  return item && item.merged_members ? item.merged_members.map((m) => m.id) : [item.id];
}

function isGroupLiked(item) {
  return getMemberIds(item).some((id) => likedIds.has(id));
}

function isGroupStarred(item) {
  return getMemberIds(item).some((id) => starredIds.has(id));
}

function isGroupVisited(item) {
  return getMemberIds(item).some((id) => visitedIds.has(id));
}

function isGroupNoPhotos(item) {
  return getMemberIds(item).some((id) => noPhotosIds.has(id));
}

function updateMergeBar() {
  const count = selectedForMerge.size;
  if (count === 0) {
    els.mergeBar.classList.add("hidden");
  } else {
    els.mergeBar.classList.remove("hidden");
    els.mergeBarText.textContent = `${count} propert${count === 1 ? "y" : "ies"} selected to merge`;
    els.mergeSelectedBtn.disabled = count < 2;
  }
}

function toggleSelectForMerge(id) {
  if (selectedForMerge.has(id)) {
    selectedForMerge.delete(id);
  } else {
    selectedForMerge.add(id);
  }
  updateMergeBar();
  render();
}

function mergeSelectedStudios() {
  if (selectedForMerge.size < 2) return;
  const displayList = getDisplayStudios();
  const newGroupIds = [];
  const seen = new Set();

  for (const selId of selectedForMerge) {
    const item = displayList.find((x) => x.id === selId);
    const ids = item ? getMemberIds(item) : [selId];
    for (const mid of ids) {
      if (!seen.has(mid)) {
        seen.add(mid);
        newGroupIds.push(mid);
      }
    }
  }

  // Remove any old groups that overlap with newGroupIds
  mergedGroups = mergedGroups.filter((g) => !g.some((id) => seen.has(id)));
  if (newGroupIds.length > 1) {
    mergedGroups.push(newGroupIds);
  }
  saveMergedGroups();
  selectedForMerge.clear();
  updateMergeBar();
  render();
}

function unmergeGroup(primaryId) {
  mergedGroups = mergedGroups.filter((g) => !g.includes(primaryId));
  saveMergedGroups();
  closeModal();
  render();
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

function updateStarredBadge() {
  if (els.starredBadge) els.starredBadge.textContent = String(starredIds.size);
}

function toggleStar(id) {
  if (starredIds.has(id)) {
    starredIds.delete(id);
  } else {
    starredIds.add(id);
  }
  try {
    localStorage.setItem(STARRED_STORAGE_KEY, JSON.stringify([...starredIds]));
  } catch {
    // ignore storage errors
  }
  updateStarredBadge();
  render();
  if (currentModalId === id) {
    syncModalStarButton(id);
  }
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

function extractPhones(item) {
  const memberIds = getMemberIds(item);
  const customList = memberIds.map((id) => customPhones[String(id)]).filter(Boolean);
  const text = [item.posted_by, item.amenities_highlights, item.floor_info].filter(Boolean).join(" ");
  const matches = text.match(/(?:\+?91[\s-]?)?[6-9]\d{4}[\s-]?\d{5}/g) || [];
  const cleaned = [...new Set([...customList, ...matches.map((m) => m.replace(/\s+/g, " ").trim())])];
  return cleaned;
}

function getContactHint(item) {
  const p = (item.platform || "").toLowerCase();
  if (p === "nobroker") return "OTP login on NoBroker to reveal Owner #";
  if (p === "99acres") return "OTP verify on 99acres to reveal #";
  if (p === "magicbricks") return "OTP verify on MagicBricks to reveal #";
  if (p === "housing.com") return "OTP login on Housing.com to reveal #";
  if (p === "nestaway") return "OTP login on NestAway to schedule/call";
  if (p === "zolostays" || p === "colive") return "Book / Callback on platform site";
  if (p === "instagram") {
    if ((item.posted_by || "").toLowerCase().includes("lets rentz")) {
      return "LetsRentz App / OTP login (or DM on IG)";
    }
    return "DM / Comment on Instagram post";
  }
  return "Open listing to view contact";
}

function renderPhoneBox(item) {
  if (editingPhoneId === item.id) {
    const existingCustom = customPhones[String(item.id)] || "";
    return `
      <div class="card-phone-box no-phone">
        <form class="phone-edit-form" data-phone-form="${item.id}">
          <input class="phone-edit-input" type="tel" value="${escapeHtml(existingCustom)}" placeholder="Type phone # (e.g. 9876543210)" autofocus />
          <button class="btn btn-sm btn-primary" type="submit">Save</button>
          <button class="phone-edit-btn" type="button" data-phone-cancel="1">✕</button>
        </form>
      </div>
    `;
  }

  const phones = extractPhones(item);
  const hasCustom = Boolean(customPhones[String(item.id)]);
  if (phones.length > 0) {
    const links = phones
      .map((ph) => `<a href="tel:${escapeHtml(ph.replace(/[^\d+]/g, ""))}">${escapeHtml(ph)}</a>`)
      .join(" / ");
    return `
      <div class="card-phone-box has-phone">
        <span>📞 ${links}</span>
        <button class="phone-edit-btn" type="button" data-phone-edit="${item.id}" title="Edit / add phone number">${hasCustom ? "✏️" : "+ #"}</button>
      </div>
    `;
  }
  return `
    <div class="card-phone-box no-phone">
      <span>🔒 ${escapeHtml(getContactHint(item))}</span>
      <button class="phone-edit-btn" type="button" data-phone-edit="${item.id}" title="Log phone number once retrieved">+ Log #</button>
    </div>
  `;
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

  const displayStudios = getDisplayStudios();
  const filtered = displayStudios.filter((s) => {
    if (sectionMode === "new_built" && !s.is_newly_built) return false;
    if (likedOnly && !isGroupLiked(s)) return false;
    if (starredOnly && !isGroupStarred(s)) return false;
    if (noPhotosFilter === "hide" && isGroupNoPhotos(s)) return false;
    if (noPhotosFilter === "only" && !isGroupNoPhotos(s)) return false;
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
  const activeTotal = allStudios.filter((s) => !deletedIds.has(s.id)).length;
  els.statTotal.textContent = activeTotal;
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

  els.resultsCountText.textContent = starredOnly && likedOnly
    ? `Showing ${filtered.length} favorited & liked studio${filtered.length === 1 ? "" : "s"}`
    : starredOnly
      ? `Showing ${filtered.length} favorite studio${filtered.length === 1 ? "" : "s"}`
      : likedOnly
        ? `Showing ${filtered.length} liked studio${filtered.length === 1 ? "" : "s"}`
        : `Showing ${filtered.length} of ${activeTotal} studios`;
}

function renderCards(list) {
  els.cardsContainer.innerHTML = list
    .map((s) => {
      const isLiked = isGroupLiked(s);
      const isStarred = isGroupStarred(s);
      const isVisited = isGroupVisited(s);
      const isNoPhotos = isGroupNoPhotos(s);
      const isNewBuilt = Boolean(s.is_newly_built);
      const isSelected = selectedForMerge.has(s.id);
      const mergeCount = s.merged_members ? s.merged_members.length : 0;
      return `
        <article class="studio-card ${isVisited ? "visited" : ""} ${isSelected ? "selected-for-merge" : ""}" data-id="${s.id}">
          <div class="card-top">
            <div class="card-badges">
              <span class="tag tag-platform">${escapeHtml(s.platform)}</span>
              <span class="tag ${tierClass(s.proximity_tier)}">${escapeHtml(shortTierLabel(s.proximity_tier))}</span>
              ${mergeCount > 1 ? `<span class="tag tag-merged">Merged (${mergeCount})</span>` : ""}
              ${isNewBuilt ? `<span class="tag tag-newbuilt">0–1 Yr Built</span>` : ""}
              ${isNoPhotos ? `<span class="tag tag-nophotos">No Photos</span>` : ""}
            </div>
            <div class="card-top-right">
              <label class="select-merge-label" title="Select to merge duplicates">
                <input type="checkbox" data-merge-select="${s.id}" ${isSelected ? "checked" : ""} />
                <span>Merge</span>
              </label>
              <button class="star-icon-btn ${isStarred ? "starred" : ""}" type="button" data-star-id="${s.id}" title="${isStarred ? "Remove from favorites" : "Add to favorites"}">
                ${isStarred ? "★" : "☆"}
              </button>
              <button class="like-icon-btn ${isLiked ? "liked" : ""}" type="button" data-like-id="${s.id}" title="${isLiked ? "Remove from liked" : "Add to liked"}">
                ${isLiked ? "♥" : "♡"}
              </button>
              <button class="delete-icon-btn" type="button" data-delete-id="${s.id}" title="Delete listing (e.g. rented out)">
                🗑️
              </button>
            </div>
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
          ${renderPhoneBox(s)}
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
      const isLiked = isGroupLiked(s);
      const isStarred = isGroupStarred(s);
      const isVisited = isGroupVisited(s);
      const isNoPhotos = isGroupNoPhotos(s);
      const isNewBuilt = Boolean(s.is_newly_built);
      const isSelected = selectedForMerge.has(s.id);
      const mergeCount = s.merged_members ? s.merged_members.length : 0;
      return `
        <tr class="${isVisited ? "visited" : ""}">
          <td>
            <div class="card-actions-right">
              <input type="checkbox" data-merge-select="${s.id}" ${isSelected ? "checked" : ""} title="Select to merge duplicates" />
              <button class="star-icon-btn ${isStarred ? "starred" : ""}" type="button" data-star-id="${s.id}" title="${isStarred ? "Remove from favorites" : "Add to favorites"}">
                ${isStarred ? "★" : "☆"}
              </button>
              <button class="star-icon-btn ${isStarred ? "starred" : ""}" type="button" data-star-id="${s.id}" title="${isStarred ? "Remove from favorites" : "Add to favorites"}">
                ${isStarred ? "★" : "☆"}
              </button>
              <button class="like-icon-btn ${isLiked ? "liked" : ""}" type="button" data-like-id="${s.id}" title="${isLiked ? "Remove from liked" : "Add to liked"}">
                ${isLiked ? "♥" : "♡"}
              </button>
              <button class="delete-icon-btn" type="button" data-delete-id="${s.id}" title="Delete listing (e.g. rented out)">
                🗑️
              </button>
            </div>
          </td>
          <td>
            <strong>${escapeHtml(s.title)}</strong> ${mergeCount > 1 ? `<span class="tag tag-merged">Merged (${mergeCount})</span>` : ""} ${isNewBuilt ? `<span class="tag tag-newbuilt">0–1 Yr Built</span>` : ""} ${isNoPhotos ? `<span class="tag tag-nophotos">No Photos</span>` : ""}<br />
            <span style="color: var(--text-muted); font-size: 12px;">${escapeHtml(s.locality)}</span><br />
            <button class="btn-link" type="button" data-detail-id="${s.id}">Full details</button>
          </td>
          <td><span class="tag tag-platform">${escapeHtml(s.platform)}</span></td>
          <td><span class="tag ${tierClass(s.proximity_tier)}">${escapeHtml(shortTierLabel(s.proximity_tier))}</span></td>
          <td><strong>${escapeHtml(formatINR(s.rent_inr, s.rent_raw))}</strong></td>
          <td>${escapeHtml(s.deposit || "—")}</td>
          <td>${s.area_sqft ? s.area_sqft + " sq.ft" : "—"}</td>
          <td>${escapeHtml(s.furnishing || "—")}</td>
          <td>${renderPhoneBox(s)}${s.posted_by ? `<div style="font-size:11.5px;color:var(--text-muted);margin-top:4px;">${escapeHtml(s.posted_by)}</div>` : ""}</td>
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

function isMissingVal(v) {
  if (v === null || v === undefined) return true;
  const t = String(v).trim().toLowerCase();
  return !t || t === "not specified" || t === "not specified on card" || t === "not expanded" || t === "not stated" || t === "—" || t === "-";
}

function renderOwnerChecklistHtml(s, phones) {
  const note = ownerNotes[String(s.id)] || {};
  const missing = [];
  if (phones.length === 0 && isMissingVal(note.phone)) missing.push("Phone #");
  if (isMissingVal(s.deposit) && isMissingVal(note.deposit_deduction)) missing.push("Deposit & Move-out Deduction");
  else if (isMissingVal(note.deposit_deduction)) missing.push("Deposit Deduction on Leaving");
  if (isMissingVal(s.furnishing) && isMissingVal(note.provided)) missing.push("Furnishing / What's Provided");
  else if (isMissingVal(note.provided)) missing.push("Exact Items Provided");
  if (isMissingVal(note.not_provided)) missing.push("What's NOT Provided / Restrictions");
  if (isMissingVal(note.utilities)) missing.push("Electricity / Water / Maint.");
  if (isMissingVal(note.lockin_notice)) missing.push("Lock-in & Notice Period");
  if (isMissingVal(note.guest_policy)) missing.push("Weekend Guest / Girlfriend Policy");
  if (isMissingVal(s.availability)) missing.push("Exact Move-in Date");

  const missingPillsHtml = missing.length
    ? `<div class="missing-pills">${missing.map((m) => `<span class="missing-pill">Ask: ${escapeHtml(m)}</span>`).join("")}</div>`
    : `<div class="missing-pills"><span class="tag tag-newbuilt">All basic questions answered ✓</span></div>`;

  return `
    <div class="checklist-card">
      <div class="checklist-header">
        <span class="checklist-title">📋 Missing Info &amp; Owner Call Checklist (Update &amp; Save)</span>
      </div>
      ${missingPillsHtml}
      <form id="ownerChecklistForm" data-checklist-id="${s.id}">
        <div class="checklist-grid">
          <div class="checklist-field">
            <label>Owner / Contact Phone #</label>
            <input name="phone" type="tel" value="${escapeHtml(note.phone ?? customPhones[String(s.id)] ?? (phones[0] || ""))}" placeholder="e.g. 9876543210" />
          </div>
          <div class="checklist-field">
            <label>Deposit Deduction When Leaving</label>
            <input name="deposit_deduction" type="text" value="${escapeHtml(note.deposit_deduction || "")}" placeholder="e.g. 1 mo painting, or actuals only" />
          </div>
          <div class="checklist-field full">
            <label>What IS Provided (Bed, Fridge, Washing Machine, Kitchen, WiFi, etc.)</label>
            <input name="provided" type="text" value="${escapeHtml(note.provided || "")}" placeholder="e.g. Cot, mattress, cupboard, geyser, WiFi, gas stove" />
          </div>
          <div class="checklist-field full">
            <label>What is NOT Provided / Restrictions</label>
            <input name="not_provided" type="text" value="${escapeHtml(note.not_provided || "")}" placeholder="e.g. No washing machine, no fridge, no car parking" />
          </div>
          <div class="checklist-field">
            <label>Electricity / Water / Maintenance</label>
            <input name="utilities" type="text" value="${escapeHtml(note.utilities || "")}" placeholder="e.g. Water incl., elec ₹8/unit" />
          </div>
          <div class="checklist-field">
            <label>Lock-in &amp; Notice Period</label>
            <input name="lockin_notice" type="text" value="${escapeHtml(note.lockin_notice || "")}" placeholder="e.g. 3 mo lock-in, 1 mo notice" />
          </div>
          <div class="checklist-field full">
            <label>Weekend Guest / Girlfriend Stay Policy</label>
            <input name="guest_policy" type="text" value="${escapeHtml(note.guest_policy || "")}" placeholder="e.g. Allowed on weekends, no owner interference" />
          </div>
          <div class="checklist-field full">
            <label>Other Call Notes</label>
            <textarea name="notes" rows="2" placeholder="Visit time, rent negotiation, exact address...">${escapeHtml(note.notes || "")}</textarea>
          </div>
        </div>
        <div class="checklist-actions">
          <span id="checklistSaveMsg" class="save-status-msg"></span>
          <button class="btn btn-sm btn-primary" type="submit">Save Call Details</button>
        </div>
      </form>
    </div>
  `;
}

function syncModalLikeButton(id) {
  const isLiked = likedIds.has(id);
  els.modalLikeBtn.classList.toggle("active", isLiked);
  els.modalLikeBtn.querySelector(".heart-icon").textContent = isLiked ? "♥" : "♡";
  els.modalLikeText.textContent = isLiked ? "Liked (Click to Remove)" : "Add to Liked";
}

function syncModalStarButton(id) {
  const isStarred = starredIds.has(id);
  els.modalStarBtn.classList.toggle("active", isStarred);
  els.modalStarBtn.querySelector(".star-icon").textContent = isStarred ? "★" : "☆";
  els.modalStarText.textContent = isStarred ? "Favorited (Click to Remove)" : "Add to Favorites";
}

function syncModalNoPhotosButton(id) {
  const isNoPhotos = noPhotosIds.has(id);
  els.modalNoPhotosBtn.classList.toggle("active", isNoPhotos);
  els.modalNoPhotosText.textContent = isNoPhotos ? "No Photos ✓ (Click to Unmark)" : "Mark No Photos";
}

function openModal(id) {
  const s = getDisplayStudios().find((x) => x.id === id);
  if (!s) return;
  currentModalId = id;

  const mergeCount = s.merged_members ? s.merged_members.length : 0;
  els.modalBadges.innerHTML = `
    <span class="tag tag-platform">${escapeHtml(s.platform)}</span>
    <span class="tag ${tierClass(s.proximity_tier)}">${escapeHtml(s.proximity_tier || "")}</span>
    ${mergeCount > 1 ? `<span class="tag tag-merged">Merged (${mergeCount} sources)</span>` : ""}
    ${s.is_newly_built ? `<span class="tag tag-newbuilt">0–1 Yr Built</span>` : ""}
  `;
  els.modalTitle.textContent = s.title;
  els.modalLocality.textContent = s.locality;

  const phones = extractPhones(s);
  const fields = [
    ["Phone / Contact", phones.length ? phones.join(" / ") : getContactHint(s), true],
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

  let mergedHtml = "";
  if (s.merged_members && s.merged_members.length > 1) {
    mergedHtml = `
      <div class="detail-field full">
        <div class="d-label">Merged Sources (${s.merged_members.length} listings preserved)</div>
        <div class="merged-sources-list">
          ${s.merged_members
            .map(
              (m) => `
                <div class="merged-source-item">
                  <div>
                    <strong>${escapeHtml(m.platform)}</strong> — ${escapeHtml(m.title)}<br />
                    <span style="color: var(--text-muted);">${escapeHtml(m.posted_by || m.locality)}</span>
                  </div>
                  ${m.url ? `<a class="btn btn-sm btn-primary" href="${escapeHtml(m.url)}" target="_blank" rel="noopener noreferrer" data-visit-id="${m.id}">Open ↗</a>` : ""}
                </div>
              `
            )
            .join("")}
        </div>
      </div>
    `;
  }

  els.modalBody.innerHTML =
    fields
      .map(
        ([label, val, full]) => `
        <div class="detail-field ${full ? "full" : ""}">
          <div class="d-label">${escapeHtml(label)}</div>
          <div class="d-val">${escapeHtml(val)}</div>
        </div>
      `
      )
      .join("") +
    mergedHtml +
    renderOwnerChecklistHtml(s, phones);

  els.modalUnmergeBtn.classList.toggle("hidden", !(s.merged_members && s.merged_members.length > 1));

  if (s.url) {
    els.modalExternalLink.href = s.url;
    els.modalExternalLink.dataset.visitId = String(s.id);
    els.modalExternalLink.classList.remove("hidden");
  } else {
    delete els.modalExternalLink.dataset.visitId;
    els.modalExternalLink.classList.add("hidden");
  }

  syncModalLikeButton(id);
  syncModalStarButton(id);
  syncModalNoPhotosButton(id);
  els.detailModal.classList.remove("hidden");
}

function closeModal() {
  currentModalId = null;
  els.detailModal.classList.add("hidden");
}

function resetFilters() {
  likedOnly = false;
  starredOnly = false;
  els.toggleLikedOnlyBtn.setAttribute("aria-pressed", "false");
  if (els.toggleStarredOnlyBtn) els.toggleStarredOnlyBtn.setAttribute("aria-pressed", "false");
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
  const cols = ["id", "platform", "proximity_tier", "title", "locality", "rent_inr", "rent_raw", "deposit", "area_sqft", "furnishing", "phone", "posted_by", "availability", "url"];
  const escapeCsv = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;
  const rows = [
    cols.join(","),
    ...liked.map((s) =>
      cols
        .map((c) => (c === "phone" ? escapeCsv(extractPhones(s).join(" / ")) : escapeCsv(s[c])))
        .join(",")
    ),
  ];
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

  els.toggleStarredOnlyBtn.addEventListener("click", () => {
    starredOnly = !starredOnly;
    els.toggleStarredOnlyBtn.setAttribute("aria-pressed", String(starredOnly));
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

  document.addEventListener("change", (e) => {
    const mergeChk = e.target.closest("[data-merge-select]");
    if (mergeChk) {
      toggleSelectForMerge(Number(mergeChk.dataset.mergeSelect));
    }
  });

  els.clearSelectionBtn.addEventListener("click", () => {
    selectedForMerge.clear();
    updateMergeBar();
    render();
  });

  els.mergeSelectedBtn.addEventListener("click", mergeSelectedStudios);

  els.modalUnmergeBtn.addEventListener("click", () => {
    if (currentModalId != null) unmergeGroup(currentModalId);
  });

  els.modalDeleteBtn.addEventListener("click", () => {
    if (currentModalId != null) deleteCard(currentModalId);
  });

  els.restoreDeletedBtn.addEventListener("click", restoreDeletedCards);

  document.addEventListener("submit", (e) => {
    const checklistForm = e.target.closest("#ownerChecklistForm");
    if (checklistForm) {
      e.preventDefault();
      const id = Number(checklistForm.dataset.checklistId);
      const fd = new FormData(checklistForm);
      saveOwnerNotes(id, {
        phone: fd.get("phone"),
        deposit_deduction: fd.get("deposit_deduction"),
        provided: fd.get("provided"),
        not_provided: fd.get("not_provided"),
        utilities: fd.get("utilities"),
        lockin_notice: fd.get("lockin_notice"),
        guest_policy: fd.get("guest_policy"),
        notes: fd.get("notes"),
      });
      openModal(id);
      const msgEl = document.getElementById("checklistSaveMsg");
      if (msgEl) msgEl.textContent = "Saved ✓";
      return;
    }
    const phoneForm = e.target.closest("[data-phone-form]");
    if (phoneForm) {
      e.preventDefault();
      const id = Number(phoneForm.dataset.phoneForm);
      const val = phoneForm.querySelector(".phone-edit-input").value;
      saveCustomPhone(id, val);
    }
  });

  document.addEventListener("click", (e) => {
    const editPhoneBtn = e.target.closest("[data-phone-edit]");
    if (editPhoneBtn) {
      editingPhoneId = Number(editPhoneBtn.dataset.phoneEdit);
      render();
      const inp = document.querySelector(`[data-phone-form="${editingPhoneId}"] .phone-edit-input`);
      if (inp) inp.focus();
      return;
    }
    if (e.target.closest("[data-phone-cancel]")) {
      editingPhoneId = null;
      render();
      return;
    }
    const deleteBtn = e.target.closest("[data-delete-id]");
    if (deleteBtn) {
      deleteCard(Number(deleteBtn.dataset.deleteId));
      return;
    }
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
    const starBtn = e.target.closest("[data-star-id]");
    if (starBtn) {
      toggleStar(Number(starBtn.dataset.starId));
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
    const deleteBtn = e.target.closest("[data-delete-id]");
    if (deleteBtn) {
      deleteCard(Number(deleteBtn.dataset.deleteId));
      return;
    }
    const visitLink = e.target.closest("[data-visit-id]");
    if (visitLink) {
      markVisited(Number(visitLink.dataset.visitId));
    }
  });

  els.modalLikeBtn.addEventListener("click", () => {
    if (currentModalId != null) toggleLike(currentModalId);
  });

  els.modalStarBtn.addEventListener("click", () => {
    if (currentModalId != null) toggleStar(currentModalId);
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
  updateStarredBadge();
  bindEvents();

  const res = await fetch("studios.json?v=390", { cache: "no-store" });
  allStudios = await res.json();

  els.tabAllCount.textContent = String(allStudios.length);
  els.tabNewBuiltCount.textContent = String(allStudios.filter((s) => s.is_newly_built).length);
  updateDeletedUI();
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
