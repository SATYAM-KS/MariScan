# Aquaguard Ops

**Aquaguard Ops** is a tactical maritime surveillance and environmental intelligence command center designed for real-time oil spill monitoring, vessel tracking, and anomaly correlation.

![Monitoring Dashboard](/assets/dashboard.png)

## Features

- **Real-Time Oil Spill Monitoring:** Track anomalous spreads with synthetic aperture radar (SAR) and thermal overlays.
- **Vessel Tracking:** Real-time tracking of vessels in the vicinity of critical incidents.
- **Alert Management:** Keep track of high-priority alerts with both visual and subtle audio cues.
- **Spill Analysis & Investigation:** Detailed insights on environmental anomalies including expansion rates and coordinate plotting.
- **Map Tools:** Toggle tactical grid, thermal overlays, drift prediction, and bathymetry data on an integrated map view.

## Technologies Used

- **React:** Modern UI rendering.
- **Vite:** High-performance local development and optimized build process.
- **Tailwind CSS:** Comprehensive utility-first styling for the entire dashboard.
- **TypeScript:** Strict typing to ensure reliable code quality and self-documenting data structures.
- **Lucide React:** Tactical and clean iconography.

## Getting Started

### Prerequisites

- Node.js (v18+)
- npm or yarn

### Installation

1. Clone the repository:
   ```sh
   git clone <repository_url>
   ```
2. Navigate to the project directory:
   ```sh
   cd aquaguard-ops
   ```
3. Install dependencies:
   ```sh
   npm install
   ```

### Running the App Locally

To start the application in development mode:

```sh
npm run dev
```

This will launch a local server typically running on `http://localhost:3000`. Open this URL in your browser to view the command center.

### Building for Production

To create an optimized production build:

```sh
npm run build
```

This generates all static files in the `dist` directory, ready to be hosted on any static file server.

## Interactive Modals & Tools

The platform contains highly interactive tools directly accessible from the navigation:
- **Report Spill:** Report and track user-identified spills via an integrated modal.
- **Map Settings:** Configure active radar feeds, overlays, and prediction vectors.
- **Archive:** Historical data access for past incident audits.

## Project Structure

- `src/` - Main source code directory.
  - `components/` - React components for top navigation, sidebars, dashboard panels, and modals.
  - `utils/` - Utility scripts including custom sound effects.
  - `types.ts` - Centralized TypeScript types for shared objects like `Vessel` and `SpillIncident`.
  - `data.ts` - Initial stub data structures acting as an active data feed mock.

## License

MIT License. See `LICENSE` for more information.
