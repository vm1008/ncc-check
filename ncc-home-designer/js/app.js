const {
  createDefaultProject,
  validateProject,
  exportProjectSummary,
  summarizeOpenings,
  initDefaultPlanLayout,
  NCC_REFERENCE,
  FLOOR_TYPES,
  ROOF_TYPES,
  WINDOW_TYPES,
  DOOR_TYPES,
  WALL_TYPES,
  CLADDING_TYPES,
  INSULATION_LEVELS,
  FOUNDATION_TYPES,
  SPACE_TYPES,
  LIGHT_VENT,
  LIVABLE_HOUSING,
} = window.NCCRules;

const STORAGE_KEY = 'ncc-home-designer-project';
const MAX_DIMENSION = 9999;

let project;
let activeTab = 'spaces';
let openingsSubTab = 'room';
let selectedSpaceId = null;

const planState = {
  ppm: 36,
  pad: 40,
  dragging: null,
  dragOffsetX: 0,
  dragOffsetY: 0,
  selectedId: null,
};

function loadProject() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const data = JSON.parse(raw);
      if (data && Array.isArray(data.spaces) && data.spaces.length > 0 && data.construction) {
        return normalizeProject(data);
      }
      localStorage.removeItem(STORAGE_KEY);
    }
  } catch (_) {
    try { localStorage.removeItem(STORAGE_KEY); } catch (e) { /* ignore */ }
  }
  return createDefaultProject();
}

function normalizeProject(data) {
  initDefaultPlanLayout(data.spaces);
  data.spaces.forEach((s) => {
    (s.windows || []).forEach((w) => {
      if (w.connectsToSpaceId === undefined) w.connectsToSpaceId = '';
    });
    (s.doors || []).forEach((d) => {
      if (d.connectsToSpaceId === undefined) d.connectsToSpaceId = '';
      if (d.clearOpening === undefined && d.width) d.clearOpening = d.width;
    });
  });
  return data;
}

function saveProject() {
  project.updatedAt = new Date().toISOString();
  localStorage.setItem(STORAGE_KEY, JSON.stringify(project));
}

function uid() {
  return `space-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

function getSpace(id) {
  return project.spaces.find((s) => s.id === id);
}

function totalArea(space) {
  return (space.length || 0) * (space.width || 0);
}

function requiredLight(area) {
  return (area * LIGHT_VENT.windowLightPercent) / 100;
}

function requiredVent(area) {
  return (area * LIGHT_VENT.ventilationPercent) / 100;
}

function renderLogo() {
  return `
    <div class="logo" aria-hidden="true">
      <svg viewBox="0 0 40 40" fill="none" xmlns="http://www.w3.org/2000/svg">
        <rect width="40" height="40" rx="10" fill="currentColor"/>
        <path d="M20 9L31 18.5V29H24V22H16V29H9V18.5L20 9Z" fill="white"/>
        <rect x="17" y="22" width="6" height="7" rx="1" fill="currentColor" opacity="0.9"/>
      </svg>
    </div>`;
}

function parseDimension(raw) {
  const trimmed = String(raw).trim();
  if (trimmed === '' || trimmed === '.') return null;
  const val = parseFloat(trimmed);
  if (Number.isNaN(val)) return null;
  return Math.min(MAX_DIMENSION, Math.max(0, val));
}

function refreshSpaceListItem(spaceId) {
  const space = getSpace(spaceId);
  if (!space) return;
  const item = document.querySelector(`.space-item[data-space-id="${spaceId}"]`);
  if (!item) return;
  const nameEl = item.querySelector('strong');
  const dimEl = item.querySelector('.muted');
  if (nameEl) nameEl.textContent = space.name;
  if (dimEl) dimEl.textContent = `${space.length}×${space.width}m · ${totalArea(space).toFixed(1)}m²`;
}

function refreshComputedArea(spaceId) {
  const space = getSpace(spaceId);
  const el = document.getElementById('computed-area-val');
  if (space && el) el.textContent = `${totalArea(space).toFixed(2)} m²`;
}

function spaceConnectOptions(currentSpaceId, selectedId) {
  let html = `<option value="" ${!selectedId ? 'selected' : ''}>Same space / wall</option>`;
  project.spaces.filter((s) => s.id !== currentSpaceId).forEach((s) => {
    html += `<option value="${s.id}" ${selectedId === s.id ? 'selected' : ''}>${esc(s.name)}</option>`;
  });
  html += `<option value="__external__" ${selectedId === '__external__' ? 'selected' : ''}>External / boundary</option>`;
  return html;
}

// ─── Render ───────────────────────────────────────────────────────────────────

function render() {
  const app = document.getElementById('app');
  const validation = validateProject(project);

  app.innerHTML = `
    <header class="header">
      <div class="header-brand">
        ${renderLogo()}
        <div>
          <h1>NCC Home Designer</h1>
          <p class="subtitle">${NCC_REFERENCE.edition} · ${NCC_REFERENCE.volume}</p>
        </div>
      </div>
      <div class="header-actions">
        <span class="badge ${validation.summary.compliant ? 'badge-pass' : 'badge-fail'}">
          ${validation.summary.compliant ? '✓ Compliant' : `✗ ${validation.issues.length} issue${validation.issues.length !== 1 ? 's' : ''}`}
        </span>
        <button class="btn btn-ghost" id="btn-export">Export</button>
        <button class="btn btn-ghost" id="btn-reset">Reset</button>
      </div>
    </header>

    <section class="project-bar card">
      <div class="field">
        <label>Project name</label>
        <input type="text" id="project-name" value="${esc(project.name)}" />
      </div>
      <div class="field">
        <label>Address / lot</label>
        <input type="text" id="project-address" value="${esc(project.address)}" placeholder="Optional" />
      </div>
      <div class="field field-sm">
        <label>Storeys</label>
        <select id="project-storeys">
          ${[1, 2, 3].map((n) => `<option value="${n}" ${project.storeys === n ? 'selected' : ''}>${n}</option>`).join('')}
        </select>
      </div>
      <div class="stats">
        <div class="stat"><span class="stat-val">${validation.summary.totalFloorArea.toFixed(0)}</span><span class="stat-lbl">m² total</span></div>
        <div class="stat"><span class="stat-val">${validation.summary.habitableArea.toFixed(0)}</span><span class="stat-lbl">m² habitable</span></div>
        <div class="stat"><span class="stat-val">${validation.summary.bedroomCount}</span><span class="stat-lbl">bedrooms</span></div>
      </div>
    </section>

    <nav class="tabs">
      ${tabBtn('spaces', 'Spaces & Dimensions')}
      ${tabBtn('construction', 'Construction Details')}
      ${tabBtn('openings', 'Windows & Doors')}
      ${tabBtn('plan', 'Floor Plan')}
      ${tabBtn('compliance', 'NCC Compliance')}
    </nav>

    <main class="main">
      ${activeTab === 'spaces' ? renderSpaces() : ''}
      ${activeTab === 'construction' ? renderConstruction() : ''}
      ${activeTab === 'openings' ? renderOpenings() : ''}
      ${activeTab === 'plan' ? renderPlan() : ''}
      ${activeTab === 'compliance' ? renderCompliance(validation) : ''}
    </main>

    <footer class="footer">
      <p>Guidance tool only — not a substitute for certified plans. Reference:
        <a href="${NCC_REFERENCE.url}" target="_blank" rel="noopener">${NCC_REFERENCE.url}</a>
      </p>
    </footer>
  `;

  bindEvents();
  if (activeTab === 'plan') initFloorPlan();
}

function tabBtn(id, label) {
  return `<button class="tab ${activeTab === id ? 'active' : ''}" data-tab="${id}">${label}</button>`;
}

function esc(str) {
  return String(str ?? '').replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
}

function renderSpaces() {
  const space = selectedSpaceId ? getSpace(selectedSpaceId) : project.spaces[0];
  if (!space && project.spaces.length) selectedSpaceId = project.spaces[0].id;

  return `
    <div class="layout-split">
      <aside class="space-list card">
        <div class="card-header">
          <h2>Rooms & Spaces</h2>
          <button class="btn btn-sm btn-primary" id="btn-add-space">+ Add</button>
        </div>
        <ul class="spaces">
          ${project.spaces.map((s) => `
            <li class="space-item ${s.id === selectedSpaceId ? 'selected' : ''}" data-space-id="${s.id}">
              <div class="space-item-info">
                <strong>${esc(s.name)}</strong>
                <span class="muted">${s.length}×${s.width}m · ${totalArea(s).toFixed(1)}m²</span>
              </div>
              <button class="btn-icon btn-delete-space" data-id="${s.id}" title="Delete" ${project.spaces.length <= 1 ? 'disabled' : ''}>×</button>
            </li>
          `).join('')}
        </ul>
      </aside>

      <section class="space-editor card">
        ${space ? renderSpaceEditor(space) : '<p class="muted">Add a space to begin.</p>'}
      </section>
    </div>
  `;
}

function renderSpaceEditor(space) {
  const area = totalArea(space);
  return `
    <h2>Edit: ${esc(space.name)}</h2>
    <div class="form-grid">
      <div class="field">
        <label>Space name</label>
        <input type="text" class="space-field" data-field="name" data-id="${space.id}" value="${esc(space.name)}" />
      </div>
      <div class="field">
        <label>Classification (NCC)</label>
        <select class="space-field" data-field="type" data-id="${space.id}">
          <option value="${SPACE_TYPES.habitable}" ${space.type === SPACE_TYPES.habitable ? 'selected' : ''}>Habitable room</option>
          <option value="${SPACE_TYPES.nonHabitable}" ${space.type === SPACE_TYPES.nonHabitable ? 'selected' : ''}>Non-habitable</option>
          <option value="${SPACE_TYPES.wet}" ${space.type === SPACE_TYPES.wet ? 'selected' : ''}>Wet area (bathroom/WC)</option>
          <option value="${SPACE_TYPES.external}" ${space.type === SPACE_TYPES.external ? 'selected' : ''}>External (verandah, alfresco)</option>
        </select>
      </div>
      <div class="field">
        <label>Length (m)</label>
        <input type="text" inputmode="decimal" class="space-field dim-field" data-field="length" data-id="${space.id}" value="${space.length}" maxlength="7" placeholder="0.0" />
        <span class="hint">Up to ${MAX_DIMENSION} m</span>
      </div>
      <div class="field">
        <label>Width / breadth (m)</label>
        <input type="text" inputmode="decimal" class="space-field dim-field" data-field="width" data-id="${space.id}" value="${space.width}" maxlength="7" placeholder="0.0" />
      </div>
      <div class="field">
        <label>Floor area</label>
        <input type="text" id="computed-area-val" value="${area.toFixed(2)} m²" disabled class="computed" />
      </div>
      <div class="field">
        <label>Ceiling height (m)</label>
        <input type="text" inputmode="decimal" class="space-field dim-field" data-field="ceilingHeight" data-id="${space.id}" value="${space.ceilingHeight}" maxlength="7" />
        <span class="hint">Min: 2.4m habitable, 2.1m kitchen/non-hab (Part 10.3)</span>
      </div>
    </div>
    ${space.type === SPACE_TYPES.habitable ? `
      <div class="ncc-hints">
        <p>Required natural light: <strong>${requiredLight(area).toFixed(2)} m²</strong> (10% floor area)</p>
        <p>Required ventilation: <strong>${requiredVent(area).toFixed(2)} m²</strong> (5% floor area)</p>
      </div>
    ` : ''}
  `;
}

function renderConstruction() {
  const c = project.construction;
  return `
    <div class="card">
      <h2>Building Construction Details</h2>
      <p class="intro">Specify the fundamental construction elements for your residence. These details support NCC compliance checks and your design brief.</p>

      <h3 class="section-title">Structure</h3>
      <div class="form-grid">
        ${selectField('Foundation', 'foundationType', FOUNDATION_TYPES, c.foundationType)}
        ${selectField('Floor system', 'floorType', FLOOR_TYPES, c.floorType)}
        ${selectField('Wall construction', 'wallType', WALL_TYPES, c.wallType)}
        ${selectField('External cladding', 'claddingType', CLADDING_TYPES, c.claddingType)}
        ${selectField('Roof type', 'roofType', ROOF_TYPES, c.roofType)}
        ${selectField('Insulation target', 'insulationLevel', INSULATION_LEVELS, c.insulationLevel)}
      </div>

      <h3 class="section-title">Site & Environment</h3>
      <div class="form-grid">
        <div class="field">
          <label>Bushfire BAL rating</label>
          <select class="construction-field" data-field="bushfireBAL">
            ${['BAL-LOW', 'BAL-12.5', 'BAL-19', 'BAL-29', 'BAL-40', 'BAL-FZ'].map((v) =>
              `<option value="${v}" ${c.bushfireBAL === v ? 'selected' : ''}>${v}</option>`
            ).join('')}
          </select>
        </div>
        <div class="field">
          <label>Wind region</label>
          <select class="construction-field" data-field="windRegion">
            ${['A', 'B', 'C', 'D'].map((v) =>
              `<option value="${v}" ${c.windRegion === v ? 'selected' : ''}>Region ${v}</option>`
            ).join('')}
          </select>
        </div>
        <div class="field">
          <label>Soil classification (AS 2870)</label>
          <select class="construction-field" data-field="soilClassification">
            ${['A', 'S', 'M', 'H1', 'H2', 'E', 'P'].map((v) =>
              `<option value="${v}" ${c.soilClassification === v ? 'selected' : ''}>Class ${v}</option>`
            ).join('')}
          </select>
        </div>
        <div class="field">
          <label>Default ceiling height (m)</label>
          <input type="number" class="construction-field" data-field="ceilingHeightDefault" value="${c.ceilingHeightDefault}" min="2.4" step="0.05" />
        </div>
      </div>

      <h3 class="section-title">NCC 2025 Condensation & Moisture</h3>
      <div class="checkbox-grid">
        ${checkField('Roof ventilation specified', 'hasRoofVentilation', c.hasRoofVentilation, 'Part 10.8 — roof ventilation for condensation control')}
        ${checkField('External wall cavity / drained cavity', 'hasWallCavity', c.hasWallCavity, 'NCC 2025 DTS wall cavity requirements')}
        ${checkField('Vapour permeable membrane / barrier', 'hasVapourBarrier', c.hasVapourBarrier, 'Moisture management layer')}
        ${checkField('Waffle pod / engineered slab', 'hasWafflePodSlab', c.hasWafflePodSlab, 'Common for Class 1a on reactive soils')}
      </div>

      <h3 class="section-title">Notes</h3>
      <textarea id="project-notes" rows="4" placeholder="Additional design notes, site constraints, orientation...">${esc(project.notes)}</textarea>
    </div>
  `;
}

function selectField(label, field, options, value) {
  return `
    <div class="field">
      <label>${label}</label>
      <select class="construction-field" data-field="${field}">
        ${options.map((o) => `<option value="${esc(o)}" ${value === o ? 'selected' : ''}>${esc(o)}</option>`).join('')}
      </select>
    </div>
  `;
}

function checkField(label, field, checked, hint) {
  return `
    <label class="checkbox-label">
      <input type="checkbox" class="construction-field" data-field="${field}" ${checked ? 'checked' : ''} />
      <span><strong>${label}</strong><br><span class="hint">${hint}</span></span>
    </label>
  `;
}

function renderOpenings() {
  if (openingsSubTab === 'summary') {
    return renderOpeningsSummary();
  }

  const space = selectedSpaceId ? getSpace(selectedSpaceId) : project.spaces[0];

  return `
    <div class="openings-layout">
      <nav class="sub-tabs">
        <button class="sub-tab active" data-openings-tab="room">By room</button>
        <button class="sub-tab" data-openings-tab="summary">Summary by type</button>
      </nav>
      <div class="layout-split">
        <aside class="space-list card">
          <h2>Select space</h2>
          <ul class="spaces">
            ${project.spaces.map((s) => `
              <li class="space-item ${s.id === selectedSpaceId ? 'selected' : ''}" data-space-id="${s.id}">
                <div class="space-item-info">
                  <strong>${esc(s.name)}</strong>
                  <span class="muted">${(s.windows?.length || 0)} win · ${(s.doors?.length || 0)} doors</span>
                </div>
              </li>
            `).join('')}
          </ul>
        </aside>

        <section class="card">
          ${space ? renderOpeningsEditor(space) : ''}
        </section>
      </div>
    </div>
  `;
}

function renderOpeningsSummary() {
  const { windowCounts, doorCounts, schedule } = summarizeOpenings(project);

  return `
    <div class="openings-layout">
      <nav class="sub-tabs">
        <button class="sub-tab" data-openings-tab="room">By room</button>
        <button class="sub-tab active" data-openings-tab="summary">Summary by type</button>
      </nav>

      <div class="summary-grid">
        <div class="card">
          <h2>Windows by type</h2>
          ${Object.keys(windowCounts).length ? `
            <table class="summary-table">
              <thead><tr><th>Type</th><th>Count</th></tr></thead>
              <tbody>
                ${Object.entries(windowCounts).map(([type, count]) =>
                  `<tr><td>${esc(type)}</td><td>${count}</td></tr>`
                ).join('')}
              </tbody>
            </table>
          ` : '<p class="muted">No windows defined yet.</p>'}
        </div>

        <div class="card">
          <h2>Doors by type</h2>
          ${Object.keys(doorCounts).length ? `
            <table class="summary-table">
              <thead><tr><th>Type</th><th>Count</th></tr></thead>
              <tbody>
                ${Object.entries(doorCounts).map(([type, count]) =>
                  `<tr><td>${esc(type)}</td><td>${count}</td></tr>`
                ).join('')}
              </tbody>
            </table>
          ` : '<p class="muted">No doors defined yet.</p>'}
        </div>

        <div class="card summary-full">
          <h2>Full schedule</h2>
          ${schedule.length ? `
            <table class="summary-table">
              <thead>
                <tr><th>Kind</th><th>Type</th><th>In space</th><th>Connects to</th><th>Size</th></tr>
              </thead>
              <tbody>
                ${schedule.map((row) => `
                  <tr>
                    <td>${row.kind}</td>
                    <td>${esc(row.type)}</td>
                    <td>${esc(row.inSpace)}</td>
                    <td>${esc(row.connectsTo)}</td>
                    <td>${esc(row.size)}</td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          ` : '<p class="muted">Add windows and doors in the By room tab.</p>'}
        </div>
      </div>
    </div>
  `;
}

function renderOpeningsEditor(space) {
  const area = totalArea(space);
  const lightProvided = (space.windows || []).reduce((s, w) => s + (w.openableArea || 0), 0);
  const ventProvided = (space.windows || []).reduce((s, w) => s + (w.ventilationArea ?? w.openableArea ?? 0), 0);

  return `
    <h2>Windows & Doors — ${esc(space.name)}</h2>

    <div class="openings-section">
      <div class="section-header">
        <h3>Windows</h3>
        <button class="btn btn-sm btn-primary" id="btn-add-window" data-id="${space.id}">+ Add window</button>
      </div>
      ${space.type === SPACE_TYPES.habitable ? `
        <p class="ncc-hints">Light: ${lightProvided.toFixed(2)} / ${requiredLight(area).toFixed(2)} m² · Vent: ${ventProvided.toFixed(2)} / ${requiredVent(area).toFixed(2)} m²</p>
      ` : ''}
      ${(space.windows || []).length === 0 ? '<p class="muted">No windows defined.</p>' : ''}
      ${(space.windows || []).map((w, i) => renderWindowRow(space.id, w, i)).join('')}
    </div>

    <div class="openings-section">
      <div class="section-header">
        <h3>Doors</h3>
        <button class="btn btn-sm btn-primary" id="btn-add-door" data-id="${space.id}">+ Add door</button>
      </div>
      <p class="hint">Entry & ground-floor habitable doors: min ${LIVABLE_HOUSING.minClearOpeningMm}mm clear opening (Part H8). Use ${LIVABLE_HOUSING.recommendedDoorLeafMm}mm leaf for single swing doors.</p>
      ${(space.doors || []).length === 0 ? '<p class="muted">No doors defined.</p>' : ''}
      ${(space.doors || []).map((d, i) => renderDoorRow(space.id, d, i)).join('')}
    </div>
  `;
}

function renderWindowRow(spaceId, w, index) {
  return `
    <div class="opening-row" data-space="${spaceId}" data-index="${index}" data-kind="window">
      <select class="opening-field" data-prop="type">
        ${WINDOW_TYPES.map((t) => `<option ${w.type === t ? 'selected' : ''}>${t}</option>`).join('')}
      </select>
      <label class="connect-label">In: <strong>${esc(getSpace(spaceId).name)}</strong></label>
      <label>Connects to
        <select class="opening-field" data-prop="connectsToSpaceId">${spaceConnectOptions(spaceId, w.connectsToSpaceId || '')}</select>
      </label>
      <label>W <input type="number" class="opening-field" data-prop="width" value="${w.width}" min="0.3" step="0.1" max="9999" />m</label>
      <label>H <input type="number" class="opening-field" data-prop="height" value="${w.height}" min="0.3" step="0.1" max="9999" />m</label>
      <label>Light <input type="number" class="opening-field" data-prop="openableArea" value="${w.openableArea}" min="0" step="0.01" />m²</label>
      <label>Vent <input type="number" class="opening-field" data-prop="ventilationArea" value="${w.ventilationArea ?? w.openableArea ?? 0}" min="0" step="0.01" />m²</label>
      <label class="checkbox-inline"><input type="checkbox" class="opening-field" data-prop="facesBoundary" ${w.facesBoundary ? 'checked' : ''} /> Boundary</label>
      <button class="btn-icon btn-remove-opening" title="Remove">×</button>
    </div>
  `;
}

function renderDoorRow(spaceId, d, index) {
  return `
    <div class="opening-row" data-space="${spaceId}" data-index="${index}" data-kind="door">
      <select class="opening-field" data-prop="type">
        ${DOOR_TYPES.map((t) => `<option ${d.type === t ? 'selected' : ''}>${t}</option>`).join('')}
      </select>
      <label class="connect-label">In: <strong>${esc(getSpace(spaceId).name)}</strong></label>
      <label>Connects to
        <select class="opening-field" data-prop="connectsToSpaceId">${spaceConnectOptions(spaceId, d.connectsToSpaceId || '')}</select>
      </label>
      <label>Leaf <input type="number" class="opening-field" data-prop="width" value="${d.width}" min="600" step="10" max="9999" />mm</label>
      <label>Clear <input type="number" class="opening-field" data-prop="clearOpening" value="${d.clearOpening ?? d.width}" min="600" step="10" max="9999" />mm</label>
      <label class="checkbox-inline"><input type="checkbox" class="opening-field" data-prop="isEntry" ${d.isEntry ? 'checked' : ''} /> Entry</label>
      <label class="checkbox-inline"><input type="checkbox" class="opening-field" data-prop="isExternal" ${d.isExternal ? 'checked' : ''} /> External</label>
      <label class="checkbox-inline"><input type="checkbox" class="opening-field" data-prop="connectsHabitable" ${d.connectsHabitable !== false ? 'checked' : ''} /> Habitable</label>
      <button class="btn-icon btn-remove-opening" title="Remove">×</button>
    </div>
  `;
}

function renderPlan() {
  return `
    <div class="card plan-card">
      <div class="plan-header">
        <div>
          <h2>Floor Plan Layout</h2>
          <p class="muted">Drag rooms to arrange your layout. Room size reflects length × width from the Spaces tab.</p>
        </div>
        <button class="btn btn-sm btn-ghost" id="btn-reset-plan">Reset layout</button>
      </div>
      <canvas id="floor-canvas" class="plan-canvas" width="1100" height="560"></canvas>
      <div class="plan-legend">
        <span class="legend-item habitable">Habitable</span>
        <span class="legend-item non-habitable">Non-habitable</span>
        <span class="legend-item wet">Wet area</span>
        <span class="legend-item external">External</span>
        <span class="legend-hint muted">Tip: click and drag a room to reposition</span>
      </div>
    </div>
  `;
}

function roomPixelRect(space) {
  return {
    x: planState.pad + space.planX * planState.ppm,
    y: planState.pad + space.planY * planState.ppm,
    w: space.length * planState.ppm,
    h: space.width * planState.ppm,
  };
}

function canvasCoords(canvas, e) {
  const r = canvas.getBoundingClientRect();
  const sx = canvas.width / r.width;
  const sy = canvas.height / r.height;
  return { x: (e.clientX - r.left) * sx, y: (e.clientY - r.top) * sy };
}

function hitTestRoom(mx, my) {
  for (let i = project.spaces.length - 1; i >= 0; i--) {
    const s = project.spaces[i];
    const rect = roomPixelRect(s);
    if (mx >= rect.x && mx <= rect.x + rect.w && my >= rect.y && my <= rect.y + rect.h) {
      return s;
    }
  }
  return null;
}

function drawFloorPlanCanvas(canvas) {
  const ctx = canvas.getContext('2d');
  const W = canvas.width;
  const H = canvas.height;

  ctx.fillStyle = '#f1f5f9';
  ctx.fillRect(0, 0, W, H);

  // grid
  ctx.strokeStyle = '#e2e8f0';
  ctx.lineWidth = 1;
  for (let gx = planState.pad; gx < W; gx += planState.ppm) {
    ctx.beginPath();
    ctx.moveTo(gx, planState.pad);
    ctx.lineTo(gx, H - 24);
    ctx.stroke();
  }
  for (let gy = planState.pad; gy < H - 24; gy += planState.ppm) {
    ctx.beginPath();
    ctx.moveTo(planState.pad, gy);
    ctx.lineTo(W - planState.pad, gy);
    ctx.stroke();
  }

  const colors = {
    [SPACE_TYPES.habitable]: { fill: '#dbeafe', stroke: '#2563eb' },
    [SPACE_TYPES.nonHabitable]: { fill: '#f3f4f6', stroke: '#6b7280' },
    [SPACE_TYPES.wet]: { fill: '#cffafe', stroke: '#0891b2' },
    [SPACE_TYPES.external]: { fill: '#dcfce7', stroke: '#16a34a' },
  };

  project.spaces.forEach((s) => {
    const rect = roomPixelRect(s);
    const color = colors[s.type] || colors[SPACE_TYPES.nonHabitable];
    const selected = planState.selectedId === s.id || planState.dragging === s.id;

    ctx.fillStyle = color.fill;
    ctx.strokeStyle = selected ? '#0f172a' : color.stroke;
    ctx.lineWidth = selected ? 3 : 2;
    ctx.fillRect(rect.x, rect.y, rect.w, rect.h);
    ctx.strokeRect(rect.x, rect.y, rect.w, rect.h);

    ctx.fillStyle = '#1e293b';
    ctx.font = 'bold 12px system-ui, sans-serif';
    const name = s.name.length > 16 ? `${s.name.slice(0, 14)}…` : s.name;
    ctx.fillText(name, rect.x + 8, rect.y + 18);

    ctx.font = '10px system-ui, sans-serif';
    ctx.fillStyle = '#475569';
    ctx.fillText(`${s.length}×${s.width}m`, rect.x + 8, rect.y + 32);
    ctx.fillText(`${totalArea(s).toFixed(1)} m²`, rect.x + 8, rect.y + 46);
  });

  ctx.fillStyle = '#64748b';
  ctx.font = '11px system-ui, sans-serif';
  const internal = project.spaces.filter((s) => s.type !== SPACE_TYPES.external);
  ctx.fillText(
    `Grid: 1 m · Internal area ≈ ${internal.reduce((sum, r) => sum + totalArea(r), 0).toFixed(0)} m² · Drag rooms to arrange`,
    planState.pad,
    H - 10
  );
}

function initFloorPlan() {
  const canvas = document.getElementById('floor-canvas');
  if (!canvas) return;

  initDefaultPlanLayout(project.spaces);
  drawFloorPlanCanvas(canvas);

  canvas.onmousedown = (e) => {
    const { x, y } = canvasCoords(canvas, e);
    const room = hitTestRoom(x, y);
    if (!room) {
      planState.selectedId = null;
      drawFloorPlanCanvas(canvas);
      return;
    }
    planState.dragging = room.id;
    planState.selectedId = room.id;
    const rect = roomPixelRect(room);
    planState.dragOffsetX = x - rect.x;
    planState.dragOffsetY = y - rect.y;
    canvas.classList.add('dragging');
  };

  canvas.onmousemove = (e) => {
    if (!planState.dragging) return;
    const space = getSpace(planState.dragging);
    if (!space) return;
    const { x, y } = canvasCoords(canvas, e);
    space.planX = Math.max(0, (x - planState.pad - planState.dragOffsetX) / planState.ppm);
    space.planY = Math.max(0, (y - planState.pad - planState.dragOffsetY) / planState.ppm);
    space.planX = Math.round(space.planX * 2) / 2;
    space.planY = Math.round(space.planY * 2) / 2;
    drawFloorPlanCanvas(canvas);
  };

  const endDrag = () => {
    if (planState.dragging) {
      saveProject();
      planState.dragging = null;
      canvas.classList.remove('dragging');
    }
  };

  canvas.onmouseup = endDrag;
  canvas.onmouseleave = endDrag;
}

function renderCompliance(validation) {
  return `
    <div class="compliance-grid">
      <div class="card">
        <h2>NCC Compliance Report</h2>
        <div class="compliance-status ${validation.summary.compliant ? 'status-pass' : 'status-fail'}">
          ${validation.summary.compliant
            ? '<strong>✓ No critical compliance issues detected</strong><p>Review warnings and engage a certifier before construction.</p>'
            : `<strong>✗ ${validation.issues.length} issue(s) require attention</strong><p>Resolve items below to align with NCC Housing Provisions.</p>`}
        </div>

        ${validation.issues.length ? `
          <h3 class="issue-title">Issues</h3>
          <ul class="issue-list fail-list">
            ${validation.issues.map((i) => issueItem(i)).join('')}
          </ul>
        ` : ''}

        ${validation.warnings.length ? `
          <h3 class="issue-title">Warnings</h3>
          <ul class="issue-list warn-list">
            ${validation.warnings.map((w) => issueItem(w)).join('')}
          </ul>
        ` : ''}

        ${validation.passes.length ? `
          <details class="pass-details">
            <summary>${validation.passes.length} checks passed</summary>
            <ul class="issue-list pass-list">
              ${validation.passes.slice(0, 20).map((p) => `<li>${esc(p.message)}</li>`).join('')}
              ${validation.passes.length > 20 ? `<li class="muted">…and ${validation.passes.length - 20} more</li>` : ''}
            </ul>
          </details>
        ` : ''}
      </div>

      <div class="card ncc-ref-card">
        <h2>NCC 2025 Reference</h2>
        <ul class="ref-list">
          <li><strong>Part 10.3</strong> — Room heights (2.4m habitable, 2.1m non-habitable)</li>
          <li><strong>Part 10.5</strong> — Natural light (10% floor area via windows)</li>
          <li><strong>Part 10.6</strong> — Ventilation (5% openable area)</li>
          <li><strong>Part 10.8</strong> — Condensation management (NCC 2025 updates)</li>
          <li><strong>Part H8</strong> — Livable housing (820mm door clear openings)</li>
          <li><strong>AS 2870</strong> — Residential slabs and footings (soil class)</li>
        </ul>
        <a class="btn btn-primary" href="${NCC_REFERENCE.url}" target="_blank" rel="noopener">Open NCC 2025 →</a>
      </div>
    </div>
  `;
}

function issueItem(item) {
  return `<li><span class="code">${esc(item.code)}</span> ${esc(item.message)}${item.ref ? `<br><span class="hint">${esc(item.ref)}</span>` : ''}</li>`;
}

// ─── Events ───────────────────────────────────────────────────────────────────

function bindEvents() {
  document.querySelectorAll('.tab').forEach((btn) => {
    btn.addEventListener('click', () => {
      activeTab = btn.dataset.tab;
      render();
    });
  });

  document.getElementById('project-name')?.addEventListener('input', (e) => {
    project.name = e.target.value;
    saveProject();
  });
  document.getElementById('project-address')?.addEventListener('input', (e) => {
    project.address = e.target.value;
    saveProject();
  });
  document.getElementById('project-storeys')?.addEventListener('change', (e) => {
    project.storeys = +e.target.value;
    saveProject();
    render();
  });
  document.getElementById('project-notes')?.addEventListener('input', (e) => {
    project.notes = e.target.value;
    saveProject();
  });

  document.getElementById('btn-export')?.addEventListener('click', exportDesign);
  document.getElementById('btn-reset')?.addEventListener('click', () => {
    if (confirm('Reset to default design? This cannot be undone.')) {
      project = createDefaultProject();
      selectedSpaceId = project.spaces[0]?.id;
      saveProject();
      render();
    }
  });

  document.getElementById('btn-add-space')?.addEventListener('click', () => {
    const newSpace = {
      id: uid(),
      name: 'New Space',
      type: SPACE_TYPES.habitable,
      length: 3.0,
      width: 3.0,
      planX: null,
      planY: null,
      ceilingHeight: 2.7,
      windows: [{ type: 'Awning', width: 1.2, height: 1.2, openableArea: 0.36, facesBoundary: false, connectsToSpaceId: '' }],
      doors: [],
      order: project.spaces.length,
    };
    project.spaces.push(newSpace);
    initDefaultPlanLayout(project.spaces);
    selectedSpaceId = newSpace.id;
    saveProject();
    render();
  });

  document.querySelectorAll('.space-item').forEach((el) => {
    el.addEventListener('click', (e) => {
      if (e.target.closest('.btn-delete-space')) return;
      selectedSpaceId = el.dataset.spaceId;
      render();
    });
  });

  document.querySelectorAll('.btn-delete-space').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const id = btn.dataset.id;
      if (project.spaces.length <= 1) return;
      if (!confirm('Delete this space?')) return;
      project.spaces = project.spaces.filter((s) => s.id !== id);
      if (selectedSpaceId === id) selectedSpaceId = project.spaces[0]?.id;
      saveProject();
      render();
    });
  });

  document.querySelectorAll('.space-field').forEach((el) => {
    const field = el.dataset.field;
    const spaceId = el.dataset.id;

    if (field === 'length' || field === 'width' || field === 'ceilingHeight') {
      el.addEventListener('input', () => {
        const space = getSpace(spaceId);
        if (!space) return;
        if (!/^\d*\.?\d*$/.test(el.value.trim())) return;
        const val = parseDimension(el.value);
        if (val !== null) {
          space[field] = val;
          saveProject();
          refreshSpaceListItem(spaceId);
          if (field === 'length' || field === 'width') refreshComputedArea(spaceId);
        }
      });
      el.addEventListener('blur', () => {
        const space = getSpace(spaceId);
        if (!space) return;
        let val = parseDimension(el.value);
        if (val === null || val < 0.1) val = 0.1;
        space[field] = val;
        el.value = val;
        saveProject();
        refreshSpaceListItem(spaceId);
        refreshComputedArea(spaceId);
      });
      return;
    }

    if (field === 'name') {
      el.addEventListener('input', () => {
        const space = getSpace(spaceId);
        if (!space) return;
        space.name = el.value;
        saveProject();
        refreshSpaceListItem(spaceId);
      });
      return;
    }

    if (field === 'type') {
      el.addEventListener('change', () => {
        const space = getSpace(spaceId);
        if (!space) return;
        space.type = el.value;
        saveProject();
        render();
      });
    }
  });

  document.querySelectorAll('[data-openings-tab]').forEach((btn) => {
    btn.addEventListener('click', () => {
      openingsSubTab = btn.dataset.openingsTab;
      render();
    });
  });

  document.getElementById('btn-reset-plan')?.addEventListener('click', () => {
    if (!confirm('Reset all room positions to default layout?')) return;
    project.spaces.forEach((s) => { s.planX = null; s.planY = null; });
    initDefaultPlanLayout(project.spaces);
    saveProject();
    initFloorPlan();
  });

  document.querySelectorAll('.construction-field').forEach((el) => {
    const handler = () => {
      const field = el.dataset.field;
      project.construction[field] = el.type === 'checkbox' ? el.checked : el.value;
      saveProject();
      if (activeTab === 'compliance') render();
    };
    el.addEventListener('change', handler);
    el.addEventListener('input', handler);
  });

  document.getElementById('btn-add-window')?.addEventListener('click', (e) => {
    const space = getSpace(e.target.dataset.id);
    if (!space) return;
    if (!space.windows) space.windows = [];
    space.windows.push({ type: 'Awning', width: 1.2, height: 1.2, openableArea: 0.36, ventilationArea: 0.18, facesBoundary: false, connectsToSpaceId: '' });
    saveProject();
    render();
  });

  document.getElementById('btn-add-door')?.addEventListener('click', (e) => {
    const space = getSpace(e.target.dataset.id);
    if (!space) return;
    if (!space.doors) space.doors = [];
    space.doors.push({ type: 'Solid timber', width: 870, clearOpening: 820, isExternal: false, isEntry: false, connectsHabitable: true, connectsToSpaceId: '' });
    saveProject();
    render();
  });

  document.querySelectorAll('.opening-row').forEach((row) => {
    const { space: spaceId, index, kind } = row.dataset;
    const space = getSpace(spaceId);
    if (!space) return;
    const collection = kind === 'window' ? space.windows : space.doors;
    const item = collection[+index];
    if (!item) return;

    row.querySelectorAll('.opening-field').forEach((el) => {
      const apply = () => {
        const prop = el.dataset.prop;
        if (el.type === 'checkbox') item[prop] = el.checked;
        else if (el.type === 'number') item[prop] = parseFloat(el.value) || 0;
        else item[prop] = el.value;
        saveProject();
        if (prop === 'connectsToSpaceId' || prop === 'type') render();
        else if (activeTab === 'compliance') render();
      };
      el.addEventListener('change', apply);
      if (el.type === 'number') el.addEventListener('input', apply);
    });

    row.querySelector('.btn-remove-opening')?.addEventListener('click', () => {
      collection.splice(+index, 1);
      saveProject();
      render();
    });
  });
}

function exportDesign() {
  const text = exportProjectSummary(project);
  const blob = new Blob([text], { type: 'text/plain' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${project.name.replace(/\s+/g, '-').toLowerCase()}-ncc-design.txt`;
  a.click();
  URL.revokeObjectURL(url);
}

// ─── Init ─────────────────────────────────────────────────────────────────────

function boot() {
  if (!window.NCCRules) {
    throw new Error('Application scripts failed to load. Please open index.html from the ncc-home-designer folder.');
  }
  project = loadProject();
  selectedSpaceId = (project.spaces[0] && project.spaces[0].id) || null;
  render();
}

boot();
