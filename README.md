# VATCLogAnalyzer

A desktop application for offline telemetry data analysis and visualization. Designed for analyzing train telemetry logs, speed profiles, and fault detection without requiring an internet connection.

![License](https://img.shields.io/badge/license-MIT-blue.svg)
![Platform](https://img.shields.io/badge/platform-Windows%20%7C%20macOS%20%7C%20Linux-lightgrey.svg)

## Features

- **Offline Processing** - No internet connection required. All data stays on your machine.
- **Multi-file Support** - Load and merge multiple CSV/TXT log files automatically based on timestamps.
- **Interactive Charts** - Pan, zoom, and explore data with smooth scroll-based navigation.
- **Signal Normalization** - Toggle between original scale and 0-100% normalized view for comparing different ranges.
- **Filtering** - Apply range filters on any signal or time column.
- **Statistics** - Real-time min/max/average calculation for selected signals.
- **Event Markers** - Click on the chart to add reference markers at specific timestamps.
- **Export** - Save chart as PNG image or export processed data as CSV.
- **Dark/Light Theme** - Customizable background colors with preset options.

## Getting Started

### Prerequisites

- Node.js 18+ 
- npm or yarn

### Installation

```bash
git clone https://github.com/YOUR_USERNAME/VATCLogAnalyzer.git
cd VATCLogAnalyzer
npm install
```

### Development

```bash
npm run dev
```

### Build

```bash
npm run build
```

The installer will be generated in the `release` directory.

## Usage

1. Click **Add Log** to import CSV or TXT telemetry files
2. Select signals from the **Signals** dropdown to display on the chart
3. Use mouse wheel to zoom, or click+drag to pan
4. Apply filters from the **Filters** section to focus on specific data ranges
5. Click on the chart to add event markers
6. Export your analysis as PNG or CSV

## Supported File Formats

- Standard CSV files with headers
- Semicolon-delimited CSV (European format)
- TCMS log files with multi-row headers

## Tech Stack

- **Framework**: Electron + React
- **Language**: TypeScript
- **Build Tool**: Vite
- **Charts**: Recharts
- **Styling**: TailwindCSS

## License

MIT License - see [LICENSE](LICENSE) for details.
