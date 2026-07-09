/**
 * Cẩm Nang VNU — Campus Map Module
 * Leaflet + CRS.Simple + Image Overlay
 */

const MAP_CONFIG = {
  'phan-khu': {
    name: 'Bản đồ phân khu',
    image: '/images/maps/campus-map-1.jpg',
    width: 2048,
    height: 1458
  },
  'quy-hoach': {
    name: 'Bản đồ quy hoạch',
    image: '/images/maps/campus-map-2.jpg',
    width: 2048,
    height: 1547
  }
};

let map = null;
let currentLayer = 'phan-khu';
let imageOverlay = null;
let markersGroup = null;
let currentFilter = 'all';
let coordPickerEnabled = false;
const locations = window.__LOCATIONS__ || [];

// Edit Mode & Label state
let isEditMode = false;
let pendingMarkerPosition = null;
let showMarkerLabels = true;
let editingLocation = null;
let originalMarkerLatLng = null;

// Category icons + colors for markers
const CAT_COLORS = {
  study: '#047857',
  transport: '#2563eb',
  food: '#d97706',
  support: '#0891b2',
  green: '#0d9488'
};

const CAT_LABELS = {
  study: 'Học tập',
  transport: 'Di chuyển',
  food: 'Ăn uống',
  support: 'Hỗ trợ',
  green: 'Sống xanh'
};

// ==================================================
// Coordinate Conversion & Helpers
// ==================================================

/**
 * Convert image x/y to Leaflet LatLng
 * Leaflet CRS.Simple: [lat, lng] = [y_flipped, x]
 */
function imagePointToLatLng(x, y, layerName) {
  var config = MAP_CONFIG[layerName];
  return L.latLng(config.height - y, x);
}

/**
 * Convert Leaflet LatLng back to image x/y
 * Inverse of imagePointToLatLng
 */
function latLngToImagePoint(latlng, layerName) {
  var config = MAP_CONFIG[layerName];
  return {
    x: Math.round(latlng.lng),
    y: Math.round(config.height - latlng.lat)
  };
}

function escapeHtml(text) {
  return String(text)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function getMarkerLabel(location) {
  if (location.shortName) return location.shortName;
  if (!location.name) return "Địa điểm";
  return location.name.length > 18 ? location.name.slice(0, 18) + "..." : location.name;
}

function createMarkerIcon(location, isDragging) {
  var label = getMarkerLabel(location);
  var category = location.category || "default";
  var extraClass = isDragging ? " marker-editing" : "";

  return L.divIcon({
    className: "campus-marker-wrapper",
    html: '<div class="campus-marker campus-marker-' + category + extraClass + '">' +
        '<div class="campus-marker-dot"></div>' +
        '<div class="campus-marker-label">' + escapeHtml(label) + '</div>' +
      '</div>',
    iconSize: [90, 44],
    iconAnchor: [45, 8],
    popupAnchor: [0, -18]
  });
}

// ==================================================
// Map Init & Layer Management
// ==================================================

function initMap() {
  var config = MAP_CONFIG[currentLayer];
  var bounds = [[0, 0], [config.height, config.width]];

  map = L.map('campus-map', {
    crs: L.CRS.Simple,
    minZoom: -2,
    maxZoom: 3,
    zoomSnap: 0.25,
    zoomControl: false,
    attributionControl: false,
    tap: false // Prevents Leaflet from hijacking touch events on mobile, improves marker drag
  });

  markersGroup = L.layerGroup().addTo(map);
  loadMapLayer(currentLayer);
  bindMapEvents();
}

function loadMapLayer(layerName) {
  var config = MAP_CONFIG[layerName];
  if (!config) return;

  currentLayer = layerName;
  var bounds = [[0, 0], [config.height, config.width]];

  // Remove old overlay
  if (imageOverlay) {
    map.removeLayer(imageOverlay);
  }

  imageOverlay = L.imageOverlay(config.image, bounds).addTo(map);
  map.fitBounds(bounds);
  map.setMaxBounds(bounds);

  renderMarkers(layerName, currentFilter);
  updateLayerButtons();
}

// ==================================================
// Marker Rendering (shared between renderMarkers & searchLocations)
// ==================================================

/**
 * Creates a single marker with popup, drag events, and adds to markersGroup.
 */
function createAndAddMarker(loc, latlng, layerName) {
  var color = CAT_COLORS[loc.category] || '#047857';
  var catLabel = CAT_LABELS[loc.category] || loc.category;

  var marker = L.marker(latlng, {
    icon: createMarkerIcon(loc, false),
    draggable: isEditMode
  });

  // --- Drag events for Edit Mode ---
  marker.on('dragstart', function (e) {
    if (!isEditMode) return;
    var m = e.target;
    originalMarkerLatLng = L.latLng(m.getLatLng().lat, m.getLatLng().lng); // clone
    m.setIcon(createMarkerIcon(loc, true));
    m.closePopup();
    // Disable map dragging while dragging a marker on mobile
    if (map.dragging) map.dragging.disable();
  });

  marker.on('drag', function (e) {
    // Keep marker within map bounds
    var m = e.target;
    var config = MAP_CONFIG[currentLayer];
    var pos = m.getLatLng();
    var clampedLat = Math.max(0, Math.min(config.height, pos.lat));
    var clampedLng = Math.max(0, Math.min(config.width, pos.lng));
    if (pos.lat !== clampedLat || pos.lng !== clampedLng) {
      m.setLatLng([clampedLat, clampedLng]);
    }
  });

  marker.on('dragend', function (e) {
    if (!isEditMode) return;
    var m = e.target;
    m.setIcon(createMarkerIcon(loc, false));
    // Re-enable map dragging
    if (map.dragging) map.dragging.enable();

    var newLatLng = m.getLatLng();
    var point = latLngToImagePoint(newLatLng, currentLayer);

    pendingMarkerPosition = {
      locationId: loc.id,
      layerName: currentLayer,
      x: point.x,
      y: point.y,
      markerObj: m
    };

    showMarkerEditPanel(loc, point, currentLayer);
  });

  // --- Popup ---
  var popupHtml = '<div class="marker-popup">' +
    '<div class="marker-popup-cat">' + catLabel + '</div>' +
    '<h4>' + loc.name + (loc.shortName ? ' (' + loc.shortName + ')' : '') + '</h4>' +
    '<p>' + loc.description.substring(0, 80) + '...</p>';

  if (loc.roomPreview && loc.roomPreview.enabled) {
    popupHtml += '<div class="room-preview-badge"><i data-lucide="image"></i> Có Room Preview</div>';
    popupHtml += '<button class="marker-popup-btn marker-popup-btn-primary" onclick="openRoomPreview(' + loc.id + ')">Xem không gian học tập</button>';
    popupHtml += '<a href="/locations/' + loc.id + '" class="marker-popup-btn marker-popup-btn-secondary">Chi tiết địa điểm</a>';
  } else {
    popupHtml += '<a href="/locations/' + loc.id + '" class="marker-popup-btn">Chi tiết địa điểm</a>';
  }

  popupHtml += '</div>';

  marker.bindPopup(popupHtml, {
    maxWidth: 240,
    closeButton: true
  });

  marker.on('popupopen', function () {
    if (typeof lucide !== 'undefined') {
      lucide.createIcons();
    }
  });

  marker.addTo(markersGroup);
}

function renderMarkers(layerName, filter) {
  clearMarkers();

  locations.forEach(function (loc) {
    if (filter !== 'all' && loc.category !== filter) return;
    var pos = loc.positions && loc.positions[layerName];
    if (!pos) return;
    var latlng = imagePointToLatLng(pos.x, pos.y, layerName);
    createAndAddMarker(loc, latlng, layerName);
  });
}

function clearMarkers() {
  if (markersGroup) {
    markersGroup.clearLayers();
  }
}

function resetMapView() {
  var config = MAP_CONFIG[currentLayer];
  var bounds = [[0, 0], [config.height, config.width]];
  map.fitBounds(bounds);
}

function searchLocations(keyword) {
  clearMarkers();
  var kw = keyword.toLowerCase().trim();

  if (!kw) {
    renderMarkers(currentLayer, currentFilter);
    return;
  }

  locations.forEach(function (loc) {
    if (currentFilter !== 'all' && loc.category !== currentFilter) return;

    var match = loc.name.toLowerCase().includes(kw) ||
                loc.description.toLowerCase().includes(kw) ||
                loc.type.toLowerCase().includes(kw);

    if (!match) return;

    var pos = loc.positions && loc.positions[currentLayer];
    if (!pos) return;

    var latlng = imagePointToLatLng(pos.x, pos.y, currentLayer);
    createAndAddMarker(loc, latlng, currentLayer);
  });
}

// ==================================================
// Coordinate Picker
// ==================================================

function enableCoordinatePicker() {
  coordPickerEnabled = !coordPickerEnabled;
  var box = document.getElementById('coordBox');
  var btn = document.getElementById('btnCoord');

  if (coordPickerEnabled) {
    box.classList.add('visible');
    btn.style.background = 'var(--primary-dark)';
    btn.style.color = '#fff';
  } else {
    box.classList.remove('visible');
    btn.style.background = '';
    btn.style.color = '';
  }
}

function updateCoordinateBox(x, y, layerName) {
  document.getElementById('coordLayer').textContent = layerName;
  document.getElementById('coordX').textContent = Math.round(x);
  document.getElementById('coordY').textContent = Math.round(y);
}

function updateLayerButtons() {
  document.querySelectorAll('.layer-btn').forEach(function (btn) {
    btn.classList.toggle('active', btn.dataset.layer === currentLayer);
  });
}

// ==================================================
// Event Bindings
// ==================================================

function bindMapEvents() {
  // Map click for coordinate picker
  map.on('click', function (e) {
    if (!coordPickerEnabled) return;
    var config = MAP_CONFIG[currentLayer];
    var x = Math.round(e.latlng.lng);
    var y = Math.round(config.height - e.latlng.lat);
    updateCoordinateBox(x, y, currentLayer);
  });

  // Layer switch buttons
  document.querySelectorAll('.layer-btn').forEach(function (btn) {
    btn.addEventListener('click', function () {
      loadMapLayer(this.dataset.layer);
    });
  });

  // Category filter chips
  document.querySelectorAll('#mapChips .chip').forEach(function (chip) {
    chip.addEventListener('click', function () {
      document.querySelectorAll('#mapChips .chip').forEach(function (c) {
        c.classList.remove('chip-active');
      });
      this.classList.add('chip-active');
      currentFilter = this.dataset.cat;
      renderMarkers(currentLayer, currentFilter);
    });
  });

  // Reset button
  document.getElementById('btnReset').addEventListener('click', resetMapView);

  // Coordinate picker button
  document.getElementById('btnCoord').addEventListener('click', enableCoordinatePicker);

  // Edit Mode & Toggle Labels
  var btnToggleLabels = document.getElementById('btnToggleLabels');
  if (btnToggleLabels) btnToggleLabels.addEventListener('click', toggleMarkerLabels);

  var btnEditMode = document.getElementById('btnEditMode');
  if (btnEditMode) btnEditMode.addEventListener('click', toggleMarkerEditMode);

  var btnSaveMarker = document.getElementById('btnSaveMarker');
  if (btnSaveMarker) btnSaveMarker.addEventListener('click', saveMarkerPosition);

  var btnCancelMarker = document.getElementById('btnCancelMarker');
  if (btnCancelMarker) btnCancelMarker.addEventListener('click', cancelMarkerPositionEdit);

  // Search
  var searchInput = document.getElementById('mapSearch');
  var searchTimeout;
  searchInput.addEventListener('input', function () {
    clearTimeout(searchTimeout);
    var val = this.value;
    searchTimeout = setTimeout(function () {
      searchLocations(val);
    }, 300);
  });
}

// ==================================================
// Init on DOM ready
// ==================================================

document.addEventListener('DOMContentLoaded', function () {
  if (document.getElementById('campus-map')) {
    if (typeof L !== 'undefined') {
      try {
        initMap();
      } catch (err) {
        console.error('Error during initMap:', err);
      }
    } else {
      console.error('Leaflet (L) is not defined.');
    }
  }
});

// ==================================================
// Room Preview Logic
// ==================================================

let currentRoomPreviewLocation = null;

function openRoomPreview(locationId) {
  const loc = locations.find(l => l.id === locationId);
  if (!loc || !loc.roomPreview || !loc.roomPreview.enabled) return;

  currentRoomPreviewLocation = loc;

  const sheet = document.getElementById('roomPreviewSheet');
  if (!sheet) return;

  document.getElementById('rpTitle').textContent = loc.roomPreview.title;
  document.getElementById('rpNote').textContent = loc.roomPreview.description;
  document.getElementById('rpDetailBtn').href = '/locations/' + loc.id;

  renderRoomPreviewCategories(loc);

  sheet.hidden = false;
  setTimeout(() => {
    sheet.classList.add('visible');
  }, 10);
}

function closeRoomPreview() {
  const sheet = document.getElementById('roomPreviewSheet');
  if (!sheet) return;

  sheet.classList.remove('visible');
  setTimeout(() => {
    sheet.hidden = true;
    currentRoomPreviewLocation = null;
  }, 300);
}

function renderRoomPreviewCategories(loc) {
  const tabsContainer = document.getElementById('rpTabs');
  tabsContainer.innerHTML = '';

  if (!loc.roomPreview.categories || loc.roomPreview.categories.length === 0) return;

  loc.roomPreview.categories.forEach((cat, index) => {
    const btn = document.createElement('button');
    btn.className = 'room-preview-tab' + (index === 0 ? ' active' : '');
    btn.innerHTML = '<i data-lucide="' + cat.icon + '"></i> ' + cat.label;
    btn.onclick = () => setActiveRoomPreviewCategory(cat.id);
    tabsContainer.appendChild(btn);
  });

  if (typeof lucide !== 'undefined') {
    lucide.createIcons({ root: tabsContainer });
  }

  renderRoomPreviewImages(loc.roomPreview.categories[0]);
}

function setActiveRoomPreviewCategory(categoryId) {
  if (!currentRoomPreviewLocation) return;

  document.querySelectorAll('.room-preview-tab').forEach(tab => {
    tab.classList.remove('active');
  });

  const targetCatIndex = currentRoomPreviewLocation.roomPreview.categories.findIndex(c => c.id === categoryId);
  if (targetCatIndex !== -1) {
    const tabsContainer = document.getElementById('rpTabs');
    if (tabsContainer.children[targetCatIndex]) {
      tabsContainer.children[targetCatIndex].classList.add('active');
      tabsContainer.children[targetCatIndex].scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' });
    }

    renderRoomPreviewImages(currentRoomPreviewLocation.roomPreview.categories[targetCatIndex]);
  }
}

function renderRoomPreviewImages(category) {
  const gallery = document.getElementById('rpGallery');
  gallery.innerHTML = '';

  if (!category.images || category.images.length === 0) {
    gallery.innerHTML = '<div class="room-preview-placeholder">Không có ảnh nào trong danh mục này</div>';
    return;
  }

  category.images.forEach(img => {
    const card = document.createElement('div');
    card.className = 'room-preview-card';
    card.innerHTML =
      '<img src="' + img.src + '" alt="' + img.caption + '" class="room-preview-image" onerror="handleRoomPreviewImageError(this)">' +
      '<div class="room-preview-caption">' + img.caption + '</div>';
    gallery.appendChild(card);
  });
}

function handleRoomPreviewImageError(imgElement) {
  const parent = imgElement.parentElement;
  const captionEl = parent.querySelector('.room-preview-caption');
  const captionHtml = captionEl ? captionEl.outerHTML : '';
  parent.innerHTML =
    '<div class="room-preview-placeholder">' +
      '<i data-lucide="image-off"></i>' +
      '<p>Hình ảnh đang được cập nhật</p>' +
    '</div>' + captionHtml;
  if (typeof lucide !== 'undefined') {
    lucide.createIcons({ root: parent });
  }
}

// ==================================================
// Marker Edit Mode & Label Toggle Logic
// ==================================================

function toggleMarkerLabels() {
  showMarkerLabels = !showMarkerLabels;
  updateMarkerLabelVisibility();

  var btn = document.getElementById('btnToggleLabels');
  if (!btn) return;

  if (showMarkerLabels) {
    btn.innerHTML = '<i data-lucide="tags"></i>';
    btn.title = "Ẩn tên";
    btn.style.background = '';
    btn.style.color = '';
  } else {
    btn.innerHTML = '<i data-lucide="tag"></i>';
    btn.title = "Hiện tên";
    btn.style.background = 'var(--primary-dark)';
    btn.style.color = '#fff';
  }
  if (typeof lucide !== 'undefined') lucide.createIcons({ root: btn });
}

function updateMarkerLabelVisibility() {
  var mapEl = document.getElementById("campus-map");
  if (!mapEl) return;

  if (showMarkerLabels) {
    mapEl.classList.remove("hide-marker-labels");
  } else {
    mapEl.classList.add("hide-marker-labels");
  }
}

function toggleMarkerEditMode() {
  isEditMode = !isEditMode;

  var btn = document.getElementById('btnEditMode');
  var banner = document.getElementById('mapEditBanner');

  if (isEditMode) {
    btn.style.background = 'var(--primary-dark)';
    btn.style.color = '#fff';
    btn.innerHTML = '<i data-lucide="x"></i>';
    btn.title = "Tắt chỉnh sửa";
    if (banner) banner.classList.add('visible');
    showToast("Đã bật chế độ chỉnh sửa. Kéo thả marker để đổi vị trí.", "info");
  } else {
    btn.style.background = '';
    btn.style.color = '';
    btn.innerHTML = '<i data-lucide="move"></i>';
    btn.title = "Chỉnh vị trí";
    if (banner) banner.classList.remove('visible');
    hideMarkerEditPanel();
  }
  if (typeof lucide !== 'undefined') lucide.createIcons({ root: btn });

  // Re-render markers to apply/remove draggable
  renderMarkers(currentLayer, currentFilter);
}

function showMarkerEditPanel(location, point, layerName) {
  editingLocation = location;
  document.getElementById('editPanelName').textContent = location.name;
  document.getElementById('editPanelLayer').textContent = MAP_CONFIG[layerName].name;
  document.getElementById('editPanelX').textContent = point.x;
  document.getElementById('editPanelY').textContent = point.y;

  document.getElementById('mapEditPanel').classList.add('visible');
}

function hideMarkerEditPanel() {
  var panel = document.getElementById('mapEditPanel');
  if (panel) panel.classList.remove('visible');
  pendingMarkerPosition = null;
  editingLocation = null;
}

function cancelMarkerPositionEdit() {
  if (pendingMarkerPosition && pendingMarkerPosition.markerObj && originalMarkerLatLng) {
    pendingMarkerPosition.markerObj.setLatLng(originalMarkerLatLng);
  }
  hideMarkerEditPanel();
}

async function saveMarkerPosition() {
  if (!pendingMarkerPosition) return;

  var locationId = pendingMarkerPosition.locationId;
  var layerName = pendingMarkerPosition.layerName;
  var x = pendingMarkerPosition.x;
  var y = pendingMarkerPosition.y;

  var btn = document.getElementById('btnSaveMarker');
  var oldText = btn.textContent;
  btn.textContent = 'Đang lưu...';
  btn.disabled = true;

  try {
    var res = await fetch('/api/locations/' + locationId + '/position', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ layerName: layerName, x: x, y: y })
    });

    var data = await res.json();

    if (data.success) {
      showToast("Đã lưu vị trí marker thành công", "success");

      // Update local locations data
      var locIndex = locations.findIndex(function(l) { return l.id === locationId; });
      if (locIndex !== -1) {
        if (!locations[locIndex].positions) locations[locIndex].positions = {};
        locations[locIndex].positions[layerName] = { x: x, y: y };
      }

      hideMarkerEditPanel();
    } else {
      showToast(data.message || "Không thể lưu vị trí", "error");
    }
  } catch (err) {
    showToast("Lỗi mạng khi lưu vị trí", "error");
    console.error(err);
  } finally {
    btn.textContent = oldText;
    btn.disabled = false;
  }
}

function showToast(msg, type) {
  var toast = document.getElementById('toastMsg');
  if (!toast) return;

  toast.textContent = msg;
  if (type === 'error') {
    toast.classList.add('error');
  } else {
    toast.classList.remove('error');
  }

  toast.classList.add('show');
  setTimeout(function() {
    toast.classList.remove('show');
  }, 3000);
}
