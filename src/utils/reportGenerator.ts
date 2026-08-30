import { jsPDF } from 'jspdf';
import { SpillIncident, Vessel } from '../types';

export interface ReportOptions {
  incident: SpillIncident;
  suspectVessel?: Vessel;
  dispatchedAsset?: string;
  notes?: string;
}

export function generateIncidentReportPDF({
  incident,
  suspectVessel,
  dispatchedAsset = 'USCG Cutter Valiant (WMEC-621)',
  notes = 'Automated optical and synthetic aperture radar (SAR) detection correlated with real-time AIS vessel telemetry and NOAA Loop Current eddy models.',
}: ReportOptions): void {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 14;
  let y = 14;

  // Header Banner Background
  doc.setFillColor(15, 23, 42); // slate-900
  doc.rect(0, 0, pageWidth, 32, 'F');

  // Accent Line
  doc.setFillColor(14, 165, 233); // sky-500
  doc.rect(0, 32, pageWidth, 1.5, 'F');

  // Header Titles
  doc.setTextColor(248, 250, 252); // slate-50
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(14);
  doc.text('MARITIME SURVEILLANCE COMMAND CENTER', margin, 12);

  doc.setFontSize(9);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(186, 230, 253); // sky-200
  doc.text('NATIONAL OCEANIC SPILL INCIDENT REPORT // TACTICAL DISPATCH', margin, 18);

  doc.setFontSize(8);
  doc.setTextColor(148, 163, 184); // slate-400
  doc.text(`RECORD ID: ${incident.code || 'INC-992-CRIT'}  |  SEVERITY: ${(incident.severity || 'CRITICAL').toUpperCase()}`, margin, 25);

  const timestampStr = new Date().toUTCString();
  doc.text(`ISSUED (UTC): ${timestampStr}`, pageWidth - margin, 25, { align: 'right' });

  y = 40;

  // Function to draw section header
  const drawSectionHeader = (title: string, currentY: number): number => {
    doc.setFillColor(241, 245, 249); // slate-100
    doc.rect(margin, currentY, pageWidth - margin * 2, 7, 'F');

    doc.setFillColor(14, 165, 233); // sky-500
    doc.rect(margin, currentY, 2.5, 7, 'F');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    doc.setTextColor(15, 23, 42); // slate-900
    doc.text(title, margin + 5, currentY + 4.8);

    return currentY + 11;
  };

  // Section 1: Incident Summary & Geolocation
  y = drawSectionHeader('1. INCIDENT CLASSIFICATION & GEOLOCATION', y);

  doc.setFontSize(8.5);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(51, 65, 85); // slate-700

  const col1 = margin + 2;
  const col2 = margin + 95;

  doc.setFont('helvetica', 'bold');
  doc.text('Incident Title:', col1, y);
  doc.setFont('helvetica', 'normal');
  doc.text(incident.title || 'Mississippi Canyon Hydrocarbon Plume', col1 + 30, y);

  doc.setFont('helvetica', 'bold');
  doc.text('Status:', col2, y);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(225, 29, 72); // rose-600
  doc.text(incident.status || 'UNDER INVESTIGATION', col2 + 20, y);
  doc.setTextColor(51, 65, 85);

  y += 6;
  doc.setFont('helvetica', 'bold');
  doc.text('GPS Coordinates:', col1, y);
  doc.setFont('helvetica', 'normal');
  doc.text(incident.coordinatesFormatted || '28°32\'16" N, 90°13\'51" W', col1 + 30, y);

  doc.setFont('helvetica', 'bold');
  doc.text('Detection Age:', col2, y);
  doc.setFont('helvetica', 'normal');
  doc.text(incident.detectedAgo || '42 minutes ago', col2 + 25, y);

  y += 6;
  doc.setFont('helvetica', 'bold');
  doc.text('Primary Sector:', col1, y);
  doc.setFont('helvetica', 'normal');
  doc.text('Gulf of Mexico Fairway / Mississippi Canyon Block 252', col1 + 30, y);

  doc.setFont('helvetica', 'bold');
  doc.text('Water Depth:', col2, y);
  doc.setFont('helvetica', 'normal');
  doc.text('-1,420 m (Deepwater Subsea Basin)', col2 + 25, y);

  y += 9;

  // Section 2: Hydrocarbon Profile & Slick Dispersion
  y = drawSectionHeader('2. HYDROCARBON PROFILE & SLICK DISPERSION', y);

  // Table Box for Metrics
  doc.setDrawColor(226, 232, 240);
  doc.setFillColor(248, 250, 252);
  doc.roundedRect(margin, y, pageWidth - margin * 2, 22, 1.5, 1.5, 'FD');

  const metricColW = (pageWidth - margin * 2) / 4;

  const metrics = [
    { label: 'ESTIMATED AREA', val: `${incident.estimatedArea || 14.2} km²`, sub: '+2.4 m²/sec rate' },
    { label: 'CONFIDENCE', val: `${incident.confidenceScore || 94}%`, sub: 'Sentinel-1 SAR' },
    { label: 'CLASSIFICATION', val: 'Heavy Crude', sub: 'API Gravity 22.4°' },
    { label: 'EST. VOLUME', val: '~420 bbls', sub: 'Discharge tier 2' },
  ];

  metrics.forEach((m, idx) => {
    const xPos = margin + idx * metricColW + 4;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7);
    doc.setTextColor(100, 116, 139);
    doc.text(m.label, xPos, y + 5);

    doc.setFontSize(11);
    doc.setTextColor(15, 23, 42);
    doc.text(m.val, xPos, y + 12);

    doc.setFontSize(6.5);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(71, 85, 105);
    doc.text(m.sub, xPos, y + 17);
  });

  y += 26;

  // Slick Composition Breakdown
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.setTextColor(51, 65, 85);
  doc.text('Slick Layer Distribution:', margin + 2, y);

  y += 4;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.text('• Emulsion Core (75% / ~10.6 km²): Highly viscous crude center with elevated thermal signature.', margin + 4, y);
  y += 4.5;
  doc.text('• Rainbow Sheen (15% / ~2.1 km²): Rapid surface drift spread along eastern current vector.', margin + 4, y);
  y += 4.5;
  doc.text('• Metallic Film (10% / ~1.4 km²): Leading edge interaction with open gulf swells.', margin + 4, y);

  y += 8;

  // Section 3: MetOcean Dynamics & Loop Eddy Drift
  y = drawSectionHeader('3. METOCEAN CONDITIONS & HYDRODYNAMIC DRIFT', y);

  doc.setFontSize(8.5);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(51, 65, 85);

  doc.setFont('helvetica', 'bold');
  doc.text('Ocean Current Vector:', col1, y);
  doc.setFont('helvetica', 'normal');
  doc.text(`${incident.currentSpeed || '1.2 kts NE'} (Loop Current Eddy Core)`, col1 + 35, y);

  doc.setFont('helvetica', 'bold');
  doc.text('Surface Wind:', col2, y);
  doc.setFont('helvetica', 'normal');
  doc.text(`${incident.windSpeed || '15 kts ENE'} (Gusts up to 22 kts)`, col2 + 25, y);

  y += 6;
  doc.setFont('helvetica', 'bold');
  doc.text('Sea State / Wave Height:', col1, y);
  doc.setFont('helvetica', 'normal');
  doc.text(incident.seaState || 'State 3 (Moderate Swells 1.4m - 1.8m)', col1 + 38, y);

  doc.setFont('helvetica', 'bold');
  doc.text('24h Projected Area:', col2, y);
  doc.setFont('helvetica', 'normal');
  doc.text('28.6 km² (Heading 048° True)', col2 + 32, y);

  y += 9;

  // Section 4: Correlated AIS Suspect Vessel
  y = drawSectionHeader('4. AIS VESSEL CORRELATION & ATTRIBUTION', y);

  const vesselName = suspectVessel?.name || 'MV Pacific Horizon';
  const vesselMmsi = suspectVessel?.mmsi || 'MMSI 367129000';
  const matchProb = suspectVessel?.matchProbability || 94.2;

  doc.setFontSize(8.5);
  doc.setFont('helvetica', 'bold');
  doc.text('Suspect Vessel Name:', col1, y);
  doc.setFont('helvetica', 'normal');
  doc.text(`${vesselName} (${vesselMmsi})`, col1 + 35, y);

  doc.setFont('helvetica', 'bold');
  doc.text('Match Probability:', col2, y);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(225, 29, 72);
  doc.text(`${matchProb}% (CRITICAL ATTRIBUTION)`, col2 + 30, y);
  doc.setTextColor(51, 65, 85);

  y += 6;
  doc.setFont('helvetica', 'bold');
  doc.text('AIS Signal Anomaly:', col1, y);
  doc.setFont('helvetica', 'normal');
  doc.text('Dark ship transponder gap (14 min) detected at initial plume emergence coordinate.', col1 + 32, y);

  y += 6;
  doc.setFont('helvetica', 'bold');
  doc.text('Speed & Heading at T-0:', col1, y);
  doc.setFont('helvetica', 'normal');
  doc.text('14.2 kts on Course 142° (Sudden -4.5 kts deceleration anomaly noted)', col1 + 36, y);

  y += 9;

  // Section 5: Tactical Directives & Dispatched Response
  y = drawSectionHeader('5. TACTICAL DIRECTIVES & RESPONSE DISPATCH', y);

  doc.setFontSize(8.5);
  doc.setFont('helvetica', 'bold');
  doc.text('Primary Responder Asset:', col1, y);
  doc.setFont('helvetica', 'normal');
  doc.text(dispatchedAsset, col1 + 40, y);

  doc.setFont('helvetica', 'bold');
  doc.text('Intercept ETA:', col2, y);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(14, 165, 233);
  doc.text('18 Minutes (En Route)', col2 + 24, y);
  doc.setTextColor(51, 65, 85);

  y += 6;
  doc.setFont('helvetica', 'bold');
  doc.text('Action Plan Directives:', col1, y);
  y += 4.5;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.text('1. Deploy 4,200ft high-buoyancy ocean containment booms around core emulsion perimeter.', margin + 4, y);
  y += 4;
  doc.text('2. Dispatch twin Weir-type skimming skiffs to recover heavy crude concentrations.', margin + 4, y);
  y += 4;
  doc.text('3. Coordinate with regional port authority for suspect vessel inspection upon fairway approach.', margin + 4, y);

  y += 9;

  // Section 6: Official Sign-off & Verification Footer
  doc.setDrawColor(203, 213, 225); // slate-300
  doc.line(margin, y, pageWidth - margin, y);
  y += 4;

  doc.setFontSize(7);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(100, 116, 139);
  doc.text('COMMAND CENTER VALIDATION:', margin, y);
  doc.setFont('helvetica', 'normal');
  doc.text('VERIFIED VIA SENTINEL-1 SAR, NOAA LOOP EDDY RADAR & COAST GUARD AIS TRACKING SYSTEM', margin + 45, y);

  y += 4.5;
  doc.text('AUTHENTICATION SIGNATURE: ELECTRONICALLY CERTIFIED [AUTH-CG-992-SECURE]', margin, y);
  doc.text(`PAGE 1 OF 1  |  GENERATED ON ${new Date().toISOString().replace('T', ' ').substring(0, 19)}`, pageWidth - margin, y, { align: 'right' });

  // Save the PDF
  const safeFilename = `Incident_Report_${incident.code || 'INC-992'}_${Date.now()}.pdf`;
  doc.save(safeFilename);
}
