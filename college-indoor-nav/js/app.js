/**
 * Main Application Controller.
 * Optimized with pre-indexed search, DocumentFragment batching,
 * quick-pick shortcuts, and selective UI updates.
 */

const appState = {
  currentFloor: 1,
  selectedId: null,
  startId: "F1-103", // Default: Administrative Office (Floor 1)
  endId: "F4-403",   // Default: Library (Floor 4)
  mode: "any",
  searchQuery: "",
  activeCategory: "all",
  route: null,
  headingDeg: 0,
  stepsTaken: 0
};

let allLocations = [];
let locationById = {};
let mapViewer = null;
let sensorController = null;

document.addEventListener("DOMContentLoaded", () => {
  allLocations = getAllLocations().map((loc) => ({
    ...loc,
    searchText: `${loc.name} ${loc.number} floor ${loc.floor} f${loc.floor} ${loc.category}`.toLowerCase()
  }));
  allLocations.forEach((loc) => {
    locationById[loc.id] = loc;
  });

  const checkInId = getInitialCheckInLocationId();
  if (checkInId) {
    appState.startId = checkInId;
    appState.selectedId = checkInId;
    appState.currentFloor = COLLEGE_DATA.graph.nodes[checkInId].floor;

    const banner = document.getElementById("checkin-banner");
    banner.textContent = `Checked in at ${COLLEGE_DATA.graph.nodes[checkInId].label}`;
    banner.classList.remove("hidden");
  }

  mapViewer = new FloorMapViewer(
    document.getElementById("map-viewport"),
    handleMapSelect
  );

  sensorController = new SensorController({
    onHeadingChange: handleHeadingUpdate,
    onStepsChange: handleStepsUpdate,
    onStatusChange: (msg) => {
      document.getElementById("sensor-status").textContent = msg;
    }
  });

  populateLocationSelects();
  bindUIEvents();
  computeAndRenderRoute();
  renderSearchResults();
  renderFloorView();
});

function populateLocationSelects() {
  const startSelect = document.getElementById("start-select");
  const endSelect = document.getElementById("end-select");

  const sorted = [...allLocations].sort((a, b) =>
    a.floor !== b.floor ? a.floor - b.floor : a.name.localeCompare(b.name)
  );

  [startSelect, endSelect].forEach((sel) => {
    const frag = document.createDocumentFragment();
    sorted.forEach((loc) => {
      const opt = document.createElement("option");
      opt.value = loc.id;
      opt.textContent = `F${loc.floor} • ${loc.name}`;
      frag.appendChild(opt);
    });
    sel.innerHTML = "";
    sel.appendChild(frag);
  });

  startSelect.value = appState.startId;
  endSelect.value = appState.endId;
}

function bindUIEvents() {
  const searchInput = document.getElementById("search-input");

  searchInput.addEventListener("input", (e) => {
    appState.searchQuery = e.target.value.trim().toLowerCase();
    renderSearchResults();
  });

  // Press Enter in search box to route straight to top matching result
  searchInput.addEventListener("keydown", (e) => {
    if (e.key !== "Enter") return;
    const matches = getFilteredLocations();
    if (matches.length > 0) {
      const top = matches[0];
      setDestinationAndRoute(top.id);
    }
  });

  document.getElementById("category-filters").addEventListener("click", (e) => {
    const btn = e.target.closest(".chip");
    if (!btn) return;
    appState.activeCategory = btn.dataset.cat;
    document.querySelectorAll("#category-filters .chip").forEach((c) => {
      c.classList.toggle("active", c === btn);
    });
    renderSearchResults();
  });

  // Quick-pick destinations and Nearest Washroom / Lift
  document.getElementById("quick-picks").addEventListener("click", (e) => {
    const btn = e.target.closest(".quick-btn");
    if (!btn) return;

    if (btn.dataset.loc) {
      setDestinationAndRoute(btn.dataset.loc);
    } else if (btn.dataset.nearest) {
      const nearestId = findNearestByCategory(appState.startId, btn.dataset.nearest, appState.mode);
      if (nearestId) setDestinationAndRoute(nearestId);
    }
  });

  document.getElementById("start-select").addEventListener("change", (e) => {
    appState.startId = e.target.value;
    appState.currentFloor = COLLEGE_DATA.graph.nodes[appState.startId].floor;
    computeAndRenderRoute();
    renderFloorView();
  });

  document.getElementById("end-select").addEventListener("change", (e) => {
    appState.endId = e.target.value;
    computeAndRenderRoute();
    renderFloorView();
  });

  document.getElementById("mode-select").addEventListener("change", (e) => {
    appState.mode = e.target.value;
    computeAndRenderRoute();
    renderFloorView();
  });

  document.getElementById("swap-btn").addEventListener("click", () => {
    const tmp = appState.startId;
    appState.startId = appState.endId;
    appState.endId = tmp;
    document.getElementById("start-select").value = appState.startId;
    document.getElementById("end-select").value = appState.endId;
    appState.currentFloor = COLLEGE_DATA.graph.nodes[appState.startId].floor;
    computeAndRenderRoute();
    renderFloorView();
  });

  document.getElementById("find-route-btn").addEventListener("click", () => {
    computeAndRenderRoute();
    if (appState.route) {
      appState.currentFloor = COLLEGE_DATA.graph.nodes[appState.startId].floor;
    }
    renderFloorView();
  });

  document.getElementById("clear-route-btn").addEventListener("click", () => {
    appState.route = null;
    document.getElementById("route-output").classList.add("hidden");
    document.getElementById("route-error").classList.add("hidden");
    renderFloorView();
  });

  document.getElementById("zoom-in-btn").addEventListener("click", () => mapViewer.setZoom(mapViewer.scale + 0.25));
  document.getElementById("zoom-out-btn").addEventListener("click", () => mapViewer.setZoom(mapViewer.scale - 0.25));
  document.getElementById("zoom-reset-btn").addEventListener("click", () => mapViewer.resetView());

  document.getElementById("set-start-btn").addEventListener("click", () => {
    if (!appState.selectedId) return;
    appState.startId = appState.selectedId;
    document.getElementById("start-select").value = appState.startId;
    computeAndRenderRoute();
    renderFloorView();
  });

  document.getElementById("set-end-btn").addEventListener("click", () => {
    if (!appState.selectedId) return;
    setDestinationAndRoute(appState.selectedId);
  });

  document.getElementById("copy-qr-btn").addEventListener("click", async () => {
    if (!appState.selectedId) return;
    const link = buildCheckInLink(appState.selectedId);
    try {
      await navigator.clipboard.writeText(link);
      document.getElementById("sensor-status").textContent = `Copied QR check-in link: ${link}`;
    } catch {
      document.getElementById("sensor-status").textContent = `QR check-in link: ${link}`;
    }
  });

  document.getElementById("enable-compass-btn").addEventListener("click", () => sensorController.enableCompass());
  document.getElementById("enable-steps-btn").addEventListener("click", () => sensorController.enableStepCounter());
  document.getElementById("compass-slider").addEventListener("input", (e) => {
    sensorController.setHeading(Number(e.target.value));
  });

  document.getElementById("sim-step-1").addEventListener("click", () => sensorController.addSteps(1));
  document.getElementById("sim-step-5").addEventListener("click", () => sensorController.addSteps(5));
  document.getElementById("sim-step-reset").addEventListener("click", () => sensorController.resetSteps());
}

function setDestinationAndRoute(locationId) {
  appState.endId = locationId;
  appState.selectedId = locationId;
  document.getElementById("end-select").value = locationId;
  computeAndRenderRoute();
  renderFloorView();
}

function handleMapSelect(locationId) {
  appState.selectedId = locationId;
  renderSelectedBar();
  renderMap();
}

function computeAndRenderRoute() {
  const route = findShortestRoute(appState.startId, appState.endId, appState.mode);
  const outputEl = document.getElementById("route-output");
  const errorEl = document.getElementById("route-error");

  if (!route) {
    appState.route = null;
    outputEl.classList.add("hidden");
    errorEl.textContent = "No route found with the selected preference.";
    errorEl.classList.remove("hidden");
    return;
  }

  appState.route = route;
  errorEl.classList.add("hidden");
  outputEl.classList.remove("hidden");

  document.getElementById("stat-distance").textContent = `${route.distanceMeters} m`;
  document.getElementById("stat-steps").textContent = `${route.estimatedSteps}`;
  document.getElementById("stat-time").textContent = formatDuration(route.estimatedSeconds);

  const floorPills = document.getElementById("route-floor-pills");
  const pillFrag = document.createDocumentFragment();
  route.floors.forEach((f) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "btn-small";
    btn.textContent = `View Floor ${f}`;
    btn.addEventListener("click", () => {
      appState.currentFloor = f;
      renderFloorView();
    });
    pillFrag.appendChild(btn);
  });
  floorPills.innerHTML = "";
  floorPills.appendChild(pillFrag);

  const listEl = document.getElementById("directions-list");
  const stepFrag = document.createDocumentFragment();
  route.steps.forEach((step) => {
    const li = document.createElement("li");
    li.textContent = `[F${step.floor}] ${step.text}`;
    li.addEventListener("click", () => {
      appState.currentFloor = step.floor;
      renderFloorView();
    });
    stepFrag.appendChild(li);
  });
  listEl.innerHTML = "";
  listEl.appendChild(stepFrag);

  updateCompassGuidance();
  updateStepProgress();
}

function renderFloorView() {
  renderFloorTabs();
  renderMapHeader();
  renderSelectedBar();
  renderMap();
}

function getFilteredLocations() {
  const query = appState.searchQuery;
  const cat = appState.activeCategory;

  return allLocations.filter((loc) => {
    if (cat === "all") {
      if (loc.category === "connector" && !query) return false;
    } else if (loc.category !== cat) {
      return false;
    }
    return !query || loc.searchText.includes(query);
  });
}

function renderSearchResults() {
  const listEl = document.getElementById("search-results");
  const filtered = getFilteredLocations();

  document.getElementById("search-count").textContent = `${filtered.length} places`;

  if (filtered.length === 0) {
    listEl.innerHTML = '<li class="small-note muted">No matching rooms found.</li>';
    return;
  }

  const frag = document.createDocumentFragment();
  filtered.slice(0, 50).forEach((loc) => {
    const li = document.createElement("li");
    li.className = "result-item";

    const info = document.createElement("div");
    info.className = "result-item-info";
    info.innerHTML = `<strong>${loc.name}</strong><span>Floor ${loc.floor} • ${loc.category}</span>`;
    info.addEventListener("click", () => {
      appState.currentFloor = loc.floor;
      appState.selectedId = loc.id;
      renderFloorView();
    });

    const actions = document.createElement("div");
    actions.className = "result-actions";

    const startBtn = document.createElement("button");
    startBtn.type = "button";
    startBtn.className = "btn-small btn-green";
    startBtn.textContent = "Start";
    startBtn.addEventListener("click", () => {
      appState.startId = loc.id;
      appState.currentFloor = loc.floor;
      appState.selectedId = loc.id;
      document.getElementById("start-select").value = loc.id;
      computeAndRenderRoute();
      renderFloorView();
    });

    const destBtn = document.createElement("button");
    destBtn.type = "button";
    destBtn.className = "btn-small btn-red";
    destBtn.textContent = "Go";
    destBtn.addEventListener("click", () => {
      setDestinationAndRoute(loc.id);
    });

    actions.appendChild(startBtn);
    actions.appendChild(destBtn);
    li.appendChild(info);
    li.appendChild(actions);
    frag.appendChild(li);
  });

  listEl.innerHTML = "";
  listEl.appendChild(frag);
}

function renderFloorTabs() {
  const container = document.getElementById("floor-tabs");
  const routeFloors = appState.route ? appState.route.floors : [];
  const frag = document.createDocumentFragment();

  COLLEGE_DATA.floors.forEach((f) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "floor-tab";
    if (f.number === appState.currentFloor) btn.classList.add("active");
    if (routeFloors.includes(f.number)) btn.classList.add("on-route");
    btn.textContent = f.shortLabel;
    btn.addEventListener("click", () => {
      appState.currentFloor = f.number;
      renderFloorView();
    });
    frag.appendChild(btn);
  });

  container.innerHTML = "";
  container.appendChild(frag);
}

function renderMapHeader() {
  const floor = COLLEGE_DATA.floors.find((f) => f.number === appState.currentFloor);
  if (!floor) return;
  document.getElementById("map-heading").textContent = floor.name;
  document.getElementById("floor-summary").textContent = floor.summary;
}

function renderSelectedBar() {
  const nameEl = document.getElementById("selected-name");
  const metaEl = document.getElementById("selected-meta");
  const actionsEl = document.getElementById("selected-actions");

  if (!appState.selectedId) {
    nameEl.textContent = "Tap any room, lift, or staircase on the map";
    metaEl.textContent = "";
    actionsEl.classList.add("hidden");
    return;
  }

  const loc = locationById[appState.selectedId];
  if (!loc) return;

  nameEl.textContent = loc.name;
  metaEl.textContent = ` (Floor ${loc.floor} • ${loc.category})`;
  actionsEl.classList.remove("hidden");
}

function renderMap() {
  mapViewer.render(appState.currentFloor, {
    startId: appState.startId,
    endId: appState.endId,
    selectedId: appState.selectedId,
    route: appState.route
  });
}

function handleHeadingUpdate(deg, cardinal) {
  appState.headingDeg = deg;
  document.getElementById("compass-heading-pill").textContent = `${deg}° ${cardinal}`;
  document.getElementById("compass-needle").style.transform = `rotate(${deg}deg)`;
  document.getElementById("compass-slider").value = deg;
  document.getElementById("slider-deg").textContent = `${deg}°`;
  updateCompassGuidance();
}

function updateCompassGuidance() {
  const guidanceEl = document.getElementById("compass-guidance");
  if (!appState.route) {
    guidanceEl.textContent = "Start a route to get live direction alignment.";
    return;
  }

  const stepWithHeading = appState.route.steps.find(
    (s) => s.floor === appState.currentFloor && s.headingDeg !== null
  ) || appState.route.steps.find((s) => s.headingDeg !== null);

  if (!stepWithHeading) {
    guidanceEl.textContent = "Use the lift or stairs to change floors.";
    return;
  }

  const target = stepWithHeading.headingDeg;
  const diff = ((target - appState.headingDeg + 540) % 360) - 180;
  if (Math.abs(diff) <= 20) {
    guidanceEl.textContent = `Aligned (${target}°)! Walk straight ahead.`;
  } else if (diff > 0) {
    guidanceEl.textContent = `Turn right ~${Math.round(diff)}° to face ${target}°.`;
  } else {
    guidanceEl.textContent = `Turn left ~${Math.round(Math.abs(diff))}° to face ${target}°.`;
  }
}

function handleStepsUpdate(steps, meters) {
  appState.stepsTaken = steps;
  document.getElementById("walked-steps").textContent = `${steps} steps`;
  document.getElementById("walked-distance").textContent = ` (${meters} m walked)`;
  updateStepProgress();
}

function updateStepProgress() {
  const progressEl = document.getElementById("remaining-progress");
  if (!appState.route || appState.route.estimatedSteps === 0) {
    progressEl.textContent = "";
    return;
  }

  const remainingSteps = Math.max(0, appState.route.estimatedSteps - appState.stepsTaken);
  const remainingMeters = Math.max(
    0,
    appState.route.distanceMeters - Math.round(appState.stepsTaken * MAP_CONFIG.stepLengthMeters)
  );
  progressEl.textContent =
    remainingSteps === 0
      ? "Route distance reached!"
      : `Remaining on route: ~${remainingSteps} steps (~${remainingMeters} m)`;
}

function formatDuration(seconds) {
  if (seconds < 60) return `${seconds}s`;
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${mins}m ${secs}s`;
}
