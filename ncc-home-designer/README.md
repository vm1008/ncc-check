# NCC Home Designer

A browser-based tool for creating simple Australian residential home designs with **NCC 2025 Housing Provisions** compliance guidance.

Reference: [NCC 2025 — Australian Building Codes Board](https://ncc.abcb.gov.au/ncc-2025)

## Features

- **Default spaces**: Entry foyer, verandah, living room, kitchen, pantry, powder room, guest bedroom, bedroom 1, bedroom 2
- **Add / delete spaces** with custom names and NCC room classifications
- **Dimensions**: Enter length and breadth (width) per space, or view computed floor area
- **Construction details**: Floor, foundation, roof, walls, cladding, insulation, BAL, wind region, soil class
- **Windows & doors**: Type, sizes, light/ventilation areas, entry door marking, livable housing widths
- **Floor plan preview**: Scaled canvas layout
- **NCC compliance report**: Checks against Part 10.3, 10.5, 10.6, 10.8, and H8 provisions
- **Export**: Download a text summary of your design
- **Auto-save**: Project stored in browser localStorage

## Quick start

Double-click **`index.html`** or open it in Chrome or Edge:

```text
C:\Users\lenovo\ncc-home-designer\index.html
```

The app is bundled into a single HTML file (CSS + JS inlined) so it works without a web server.

If you edit files in `css/` or `js/`, rebuild with:

```powershell
powershell -ExecutionPolicy Bypass -File build.ps1
```

## NCC checks included

| Provision | Check |
|-----------|-------|
| Part 10.3 | Minimum ceiling heights (2.4m habitable, 2.1m kitchen/non-hab) |
| Part 10.5 | Natural light — 10% of floor area |
| Part 10.6 | Ventilation — 5% openable area |
| Part 10.5(3) | 900mm boundary setback for windows |
| Part H8 | 820mm clear door openings (livable housing) |
| Part 10.8 | Condensation management warnings (NCC 2025) |

## Disclaimer

This tool provides **preliminary design guidance only**. It is not a substitute for:

- Certified architectural or building design drawings
- Structural engineering
- Energy rating (NatHERS) assessment
- Council/planning approval
- A registered building certifier or surveyor sign-off

Always verify requirements against the official NCC 2025 volumes and your state/territory adoption schedule.

## Project structure

```text
ncc-home-designer/
├── index.html          # Main entry point
├── css/styles.css      # UI styles
├── js/
│   ├── app.js          # Application UI and logic
│   └── ncc-rules.js    # NCC compliance rules and defaults
└── README.md
```
