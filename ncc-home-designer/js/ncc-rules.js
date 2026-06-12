/**
 * NCC 2025 Housing Provisions — key deemed-to-satisfy checks for Class 1a dwellings.
 * Reference: https://ncc.abcb.gov.au/ncc-2025 (Volume Two / ABCB Housing Provisions)
 *
 * DISCLAIMER: This tool provides guidance only. Always verify with a registered
 * building practitioner and your state/territory adoption schedule.
 */

const NCC_REFERENCE = {
  edition: 'NCC 2025',
  volume: 'Volume Two — Housing Provisions',
  url: 'https://ncc.abcb.gov.au/ncc-2025',
};

const SPACE_TYPES = {
  habitable: 'habitable',
  nonHabitable: 'non-habitable',
  wet: 'wet',
  external: 'external',
};

const DEFAULT_SPACES = [
  { id: 'entry-foyer', name: 'Entry Foyer', type: SPACE_TYPES.nonHabitable, defaultLength: 2.0, defaultWidth: 1.8 },
  { id: 'verandah', name: 'Verandah', type: SPACE_TYPES.external, defaultLength: 6.0, defaultWidth: 2.4 },
  { id: 'living-room', name: 'Living Room', type: SPACE_TYPES.habitable, defaultLength: 5.0, defaultWidth: 4.0 },
  { id: 'kitchen', name: 'Kitchen', type: SPACE_TYPES.habitable, defaultLength: 3.6, defaultWidth: 3.0 },
  { id: 'pantry', name: 'Pantry', type: SPACE_TYPES.nonHabitable, defaultLength: 1.8, defaultWidth: 1.2 },
  { id: 'powder-room', name: 'Powder Room', type: SPACE_TYPES.wet, defaultLength: 1.8, defaultWidth: 1.5 },
  { id: 'guest-bedroom', name: 'Guest Bedroom', type: SPACE_TYPES.habitable, defaultLength: 3.2, defaultWidth: 3.0 },
  { id: 'bedroom-1', name: 'Bedroom 1', type: SPACE_TYPES.habitable, defaultLength: 3.6, defaultWidth: 3.2 },
  { id: 'bedroom-2', name: 'Bedroom 2', type: SPACE_TYPES.habitable, defaultLength: 3.2, defaultWidth: 3.0 },
];

const FLOOR_TYPES = [
  'Concrete slab on ground',
  'Suspended concrete slab',
  'Timber floor on stumps/piers',
  'Steel frame floor system',
  'Hybrid (slab + timber)',
];

const ROOF_TYPES = [
  'Gable — tiled',
  'Gable — metal sheeting',
  'Hip — tiled',
  'Hip — metal sheeting',
  'Skillion / flat (low pitch)',
  'Butterfly / dual skillion',
];

const WINDOW_TYPES = [
  'Awning',
  'Sliding',
  'Double-hung',
  'Casement',
  'Fixed glazing',
  'Louvre',
  'Bi-fold',
];

const DOOR_TYPES = [
  'Solid timber',
  'Hollow-core',
  'Glass panel',
  'Sliding (cavity)',
  'Bi-fold',
  'External security',
  'Cavity slider',
];

const WALL_TYPES = [
  'Brick veneer',
  'Double brick',
  'Timber frame — clad',
  'Steel frame — clad',
  'AAC / Hebel block',
  'Reverse brick veneer',
];

const CLADDING_TYPES = [
  'Brick',
  'Weatherboard / fibre cement',
  'Rendered masonry',
  'Metal cladding',
  'Stone veneer',
  'Mixed materials',
];

const INSULATION_LEVELS = [
  'Minimum NCC DTS',
  'Enhanced (NatHERS pathway)',
  'High performance (7+ stars target)',
];

const FOUNDATION_TYPES = [
  'Strip footings',
  'Pad footings',
  'Raft slab',
  'Waffle pod slab',
  'Screw piers',
];

/** Minimum ceiling heights (m) — Housing Provisions Part 10.3 */
const CEILING_HEIGHTS = {
  habitable: 2.4,
  kitchen: 2.1,
  nonHabitable: 2.1,
  attic: 2.2,
  stairway: 2.0,
};

/** Light & ventilation ratios — Part 10.5 & 10.6 */
const LIGHT_VENT = {
  windowLightPercent: 10,
  roofLightPercent: 3,
  ventilationPercent: 5,
  boundarySetbackMm: 900,
};

/** Livable housing — Part H8 (entry & internal doors) */
const LIVABLE_HOUSING = {
  minClearOpeningMm: 820,
  recommendedDoorLeafMm: 870,
};

function initDefaultPlanLayout(spaces) {
  let x = 0;
  let y = 0;
  let rowH = 0;
  const maxRowW = 22;

  spaces.forEach((s, i) => {
    if (s.planX != null && s.planY != null) return;
    const len = s.length || 3;
    const wid = s.width || 3;
    if (i > 0 && x + len > maxRowW) {
      x = 0;
      y += rowH + 0.8;
      rowH = 0;
    }
    s.planX = x;
    s.planY = y;
    x += len + 0.5;
    rowH = Math.max(rowH, wid);
  });
  return spaces;
}

function createDefaultSpaces() {
  const spaces = DEFAULT_SPACES.map((s, i) => ({
    id: s.id,
    name: s.name,
    type: s.type,
    length: s.defaultLength,
    width: s.defaultWidth,
    planX: null,
    planY: null,
    ceilingHeight: s.type === SPACE_TYPES.habitable && s.name !== 'Kitchen' ? 2.7
      : s.type === SPACE_TYPES.habitable ? 2.4
      : 2.4,
    windows: s.type === SPACE_TYPES.external ? [] : [{
      type: 'Awning',
      width: 1.2,
      height: 1.2,
      openableArea: s.type === SPACE_TYPES.habitable ? 0.36 : 0.2,
      facesBoundary: false,
      connectsToSpaceId: '',
    }],
    doors: s.id === 'entry-foyer' ? [{
      type: 'Solid timber',
      width: 870,
      clearOpening: 820,
      isExternal: true,
      isEntry: true,
      connectsToSpaceId: '__external__',
    }] : [],
    order: i,
  }));
  return initDefaultPlanLayout(spaces);
}

function createDefaultProject() {
  return {
    name: 'My Home Design',
    address: '',
    climateZone: '',
    storeys: 1,
    spaces: createDefaultSpaces(),
    construction: {
      floorType: FLOOR_TYPES[0],
      foundationType: FOUNDATION_TYPES[3],
      roofType: ROOF_TYPES[0],
      wallType: WALL_TYPES[0],
      claddingType: CLADDING_TYPES[0],
      insulationLevel: INSULATION_LEVELS[0],
      ceilingHeightDefault: 2.7,
      hasWafflePodSlab: true,
      hasRoofVentilation: true,
      hasWallCavity: true,
      hasVapourBarrier: true,
      bushfireBAL: 'BAL-LOW',
      windRegion: 'A',
      soilClassification: 'M',
    },
    notes: '',
    updatedAt: new Date().toISOString(),
  };
}

function areaOf(space) {
  return (space.length || 0) * (space.width || 0);
}

function totalWindowLight(space) {
  return (space.windows || []).reduce((sum, w) => sum + (w.openableArea || 0), 0);
}

function totalOpenable(space) {
  return (space.windows || []).reduce((sum, w) => sum + (w.ventilationArea ?? w.openableArea ?? 0), 0);
}

function minCeilingFor(space) {
  if (space.type === SPACE_TYPES.external) return null;
  if (space.name === 'Kitchen') return CEILING_HEIGHTS.kitchen;
  if (space.type === SPACE_TYPES.habitable) return CEILING_HEIGHTS.habitable;
  return CEILING_HEIGHTS.nonHabitable;
}

function validateProject(project) {
  const issues = [];
  const warnings = [];
  const passes = [];

  if (!project || !Array.isArray(project.spaces)) {
    issues.push({ code: 'INIT-001', message: 'Invalid project data — use Reset to restore defaults.' });
    return { issues, warnings, passes, summary: { totalSpaces: 0, totalFloorArea: 0, habitableArea: 0, bedroomCount: 0, compliant: false } };
  }

  const { spaces, construction } = project;

  if (!construction) {
    issues.push({ code: 'INIT-002', message: 'Construction details missing — use Reset to restore defaults.' });
    return { issues, warnings, passes, summary: { totalSpaces: spaces.length, totalFloorArea: 0, habitableArea: 0, bedroomCount: 0, compliant: false } };
  }

  // --- Spaces ---
  spaces.forEach((space) => {
    const area = areaOf(space);
    const label = space.name;

    if (!space.length || !space.width || space.length <= 0 || space.width <= 0) {
      issues.push({ code: 'DIM-001', space: label, message: `${label}: length and width must be greater than zero.` });
      return;
    }

    if (space.length < 1.0 || space.width < 1.0) {
      warnings.push({ code: 'DIM-W01', space: label, message: `${label}: very small dimensions (${space.length}m × ${space.width}m) — verify usability.` });
    }

    const minCeil = minCeilingFor(space);
    if (minCeil !== null && (space.ceilingHeight || 0) < minCeil) {
      issues.push({
        code: '10.3.1',
        space: label,
        message: `${label}: ceiling height ${space.ceilingHeight}m is below NCC minimum ${minCeil}m (Part 10.3).`,
        ref: 'Part 10.3 — Room heights',
      });
    } else if (minCeil !== null) {
      passes.push({ code: '10.3.1', space: label, message: `${label}: ceiling height meets Part 10.3.` });
    }

    if (space.type === SPACE_TYPES.habitable) {
      const requiredLight = area * (LIGHT_VENT.windowLightPercent / 100);
      const providedLight = totalWindowLight(space);
      if (providedLight < requiredLight) {
        issues.push({
          code: '10.5.1',
          space: label,
          message: `${label}: natural light ${providedLight.toFixed(2)}m² < required ${requiredLight.toFixed(2)}m² (10% of floor area, Part 10.5).`,
          ref: 'Part 10.5 — Light',
        });
      } else {
        passes.push({ code: '10.5.1', space: label, message: `${label}: natural light provision OK.` });
      }

      const requiredVent = area * (LIGHT_VENT.ventilationPercent / 100);
      const providedVent = totalOpenable(space);
      if (providedVent < requiredVent) {
        issues.push({
          code: '10.6.1',
          space: label,
          message: `${label}: ventilation ${providedVent.toFixed(2)}m² < required ${requiredVent.toFixed(2)}m² (5% of floor area, Part 10.6).`,
          ref: 'Part 10.6 — Ventilation',
        });
      } else {
        passes.push({ code: '10.6.1', space: label, message: `${label}: ventilation provision OK.` });
      }
    }

    (space.windows || []).forEach((w, wi) => {
      if (w.facesBoundary && (w.boundaryDistance || 0) < LIGHT_VENT.boundarySetbackMm) {
        issues.push({
          code: '10.5.1(3)',
          space: label,
          message: `${label} window ${wi + 1}: must be ≥900mm from adjoining allotment boundary (Part 10.5).`,
          ref: 'Part 10.5 — Light',
        });
      }
    });

    (space.doors || []).forEach((d) => {
      if (d.isEntry || (d.connectsHabitable && d.onGroundLevel !== false)) {
        if ((d.clearOpening || d.width || 0) < LIVABLE_HOUSING.minClearOpeningMm) {
          issues.push({
            code: 'H8D2',
            space: label,
            message: `${label} door: clear opening ${d.clearOpening || d.width}mm < 820mm livable housing minimum.`,
            ref: 'Part H8 — Livable housing',
          });
        }
      }
    });
  });

  // --- Wet areas ---
  const wetSpaces = spaces.filter((s) => s.type === SPACE_TYPES.wet);
  if (wetSpaces.length === 0) {
    warnings.push({ code: 'WET-W01', message: 'No sanitary compartment defined — dwellings require at least one toilet/WC.' });
  }

  // --- Bedrooms ---
  const bedrooms = spaces.filter((s) => /bedroom/i.test(s.name) && s.type === SPACE_TYPES.habitable);
  if (bedrooms.length === 0) {
    warnings.push({ code: 'BED-W01', message: 'No bedrooms defined in the design.' });
  }

  // --- Construction basics ---
  if (!construction.floorType) {
    issues.push({ code: 'CON-001', message: 'Floor construction type is required.' });
  }
  if (!construction.roofType) {
    issues.push({ code: 'CON-002', message: 'Roof construction type is required.' });
  }
  if (!construction.wallType) {
    issues.push({ code: 'CON-003', message: 'Wall construction type is required.' });
  }
  if (!construction.foundationType) {
    issues.push({ code: 'CON-004', message: 'Foundation type is required.' });
  }

  if (!construction.hasRoofVentilation) {
    warnings.push({
      code: '10.8',
      message: 'Roof ventilation not specified — NCC 2025 strengthens condensation management (Part 10.8).',
      ref: 'Part 10.8 — Condensation',
    });
  }
  if (!construction.hasWallCavity) {
    warnings.push({
      code: '10.8',
      message: 'External wall cavity not specified — may be required for DTS compliance in NCC 2025.',
      ref: 'Part 10.8 — Condensation',
    });
  }

  const entryDoors = spaces.flatMap((s) => (s.doors || []).filter((d) => d.isEntry));
  if (entryDoors.length === 0) {
    warnings.push({ code: 'H8-W01', message: 'No entry door marked — at least one 820mm clear opening entrance is required (Part H8).' });
  }

  const totalArea = spaces
    .filter((s) => s.type !== SPACE_TYPES.external)
    .reduce((sum, s) => sum + areaOf(s), 0);

  return {
    issues,
    warnings,
    passes,
    summary: {
      totalSpaces: spaces.length,
      totalFloorArea: totalArea,
      habitableArea: spaces.filter((s) => s.type === SPACE_TYPES.habitable).reduce((sum, s) => sum + areaOf(s), 0),
      bedroomCount: bedrooms.length,
      compliant: issues.length === 0,
    },
  };
}

function formatConnection(project, connectsToSpaceId) {
  if (!connectsToSpaceId || connectsToSpaceId === '') return 'same space / wall';
  if (connectsToSpaceId === '__external__') return 'external / boundary';
  const target = (project.spaces || []).find((s) => s.id === connectsToSpaceId);
  return target ? target.name : 'unknown space';
}

function summarizeOpenings(project) {
  const windowCounts = {};
  const doorCounts = {};
  const schedule = [];

  (project.spaces || []).forEach((s) => {
    (s.windows || []).forEach((w, i) => {
      windowCounts[w.type] = (windowCounts[w.type] || 0) + 1;
      schedule.push({
        kind: 'Window',
        type: w.type,
        inSpace: s.name,
        connectsTo: formatConnection(project, w.connectsToSpaceId),
        size: `${w.width}×${w.height}m`,
      });
    });
    (s.doors || []).forEach((d, i) => {
      doorCounts[d.type] = (doorCounts[d.type] || 0) + 1;
      schedule.push({
        kind: 'Door',
        type: d.type,
        inSpace: s.name,
        connectsTo: formatConnection(project, d.connectsToSpaceId),
        size: `${d.width}mm`,
      });
    });
  });

  return { windowCounts, doorCounts, schedule };
}

function exportProjectSummary(project) {
  const validation = validateProject(project);
  const lines = [
    `HOME DESIGN SUMMARY — ${project.name}`,
    `NCC Reference: ${NCC_REFERENCE.edition} ${NCC_REFERENCE.volume}`,
    `Generated: ${new Date().toLocaleString()}`,
    '',
    '=== CONSTRUCTION ===',
    `Floor: ${project.construction.floorType}`,
    `Foundation: ${project.construction.foundationType}`,
    `Roof: ${project.construction.roofType}`,
    `Walls: ${project.construction.wallType} / ${project.construction.claddingType}`,
    `Insulation: ${project.construction.insulationLevel}`,
    `Storeys: ${project.storeys}`,
    '',
    '=== SPACES ===',
  ];

  project.spaces.forEach((s) => {
    const area = areaOf(s).toFixed(1);
    lines.push(`  ${s.name}: ${s.length}m × ${s.width}m = ${area}m² (ceil ${s.ceilingHeight}m)`);
    (s.windows || []).forEach((w, i) => {
      const conn = formatConnection(project, w.connectsToSpaceId);
      lines.push(`    Window ${i + 1}: ${w.type} ${w.width}×${w.height}m, light ${w.openableArea}m² → ${conn}`);
    });
    (s.doors || []).forEach((d, i) => {
      const conn = formatConnection(project, d.connectsToSpaceId);
      lines.push(`    Door ${i + 1}: ${d.type} ${d.width}mm → ${conn}${d.isEntry ? ' [ENTRY]' : ''}`);
    });
  });

  const summary = summarizeOpenings(project);
  lines.push('', '=== OPENINGS SUMMARY ===');
  lines.push('Windows by type:');
  Object.entries(summary.windowCounts).forEach(([t, n]) => lines.push(`  ${t}: ${n}`));
  if (!Object.keys(summary.windowCounts).length) lines.push('  (none)');
  lines.push('Doors by type:');
  Object.entries(summary.doorCounts).forEach(([t, n]) => lines.push(`  ${t}: ${n}`));
  if (!Object.keys(summary.doorCounts).length) lines.push('  (none)');

  lines.push('', '=== NCC COMPLIANCE ===');
  lines.push(`Status: ${validation.summary.compliant ? 'PASS (no critical issues)' : 'ISSUES FOUND'}`);
  validation.issues.forEach((i) => lines.push(`  ✗ [${i.code}] ${i.message}`));
  validation.warnings.forEach((w) => lines.push(`  ⚠ [${w.code}] ${w.message}`));

  lines.push('', '---');
  lines.push('This report is for preliminary design guidance only.');
  lines.push(`Verify against ${NCC_REFERENCE.url} and engage a registered practitioner.`);

  return lines.join('\n');
}

window.NCCRules = {
  NCC_REFERENCE,
  SPACE_TYPES,
  DEFAULT_SPACES,
  FLOOR_TYPES,
  ROOF_TYPES,
  WINDOW_TYPES,
  DOOR_TYPES,
  WALL_TYPES,
  CLADDING_TYPES,
  INSULATION_LEVELS,
  FOUNDATION_TYPES,
  CEILING_HEIGHTS,
  LIGHT_VENT,
  LIVABLE_HOUSING,
  createDefaultSpaces,
  createDefaultProject,
  initDefaultPlanLayout,
  validateProject,
  exportProjectSummary,
  summarizeOpenings,
  formatConnection,
};
