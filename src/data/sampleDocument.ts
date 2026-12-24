import type { UploadedDocumentRecord } from '../types/learnbridge';

// Note: DC_Circuits.pdf was not attached in the workspace files.
// This built-in curated DC Circuits reference guide gives immediate, honest, page-cited
// document analysis while users can upload any local PDF, note photo, or text file.
export const BUILT_IN_DC_CIRCUITS_DOC: UploadedDocumentRecord = {
  id: 'doc-dc-circuits-curated',
  title: 'DC Circuits Foundation Guide (Built-in Reference)',
  fileName: 'DC_Circuits_Reference_Guide.txt',
  fileType: 'text',
  pageCount: 4,
  source: 'built_in',
  uploadedAt: new Date('2026-01-15T09:00:00Z').toISOString(),
  topics: [
    'Charge & Current',
    'Voltage & Resistance',
    "Ohm's Law",
    'Series Resistance & Current',
    'Parallel Voltage & KCL',
    'Electrical Power & Energy',
  ],
  suggestedPrerequisites: [
    { from: 'Series resistance (R1 + R2)', to: 'Series current (I = V / R_total)', note: 'Suggested from Page 2 worked example' },
    { from: "Ohm's law (I = V / R)", to: 'Branch current in parallel circuits', note: 'Suggested from Page 3' },
    { from: 'Electrical power (P = VI)', to: 'Electrical energy (E = Pt)', note: 'Suggested from Page 4' },
  ],
  pages: [
    {
      pageNumber: 1,
      heading: 'Charge, Current, Voltage, and Resistance',
      formulas: ['I = Q / t', 'V = E / Q', 'R = V / I'],
      content:
        'Electric current measures the rate at which electric charge passes through a conductor: I = Q / t, measured in amperes (A). One milliamp (mA) equals one thousandth of an amp (0.001 A). Potential difference (voltage, V) is energy transferred per coulomb of charge: V = E / Q, measured in volts (V). Resistance (R) opposes current flow and is defined by R = V / I in ohms (Ω), where 1 kΩ = 1000 Ω.',
    },
    {
      pageNumber: 2,
      heading: "Ohm's Law and Series DC Circuits",
      formulas: ['V = I × R', 'I = V / R', 'R_total = R1 + R2', 'I_series = V_source / (R1 + R2)'],
      content:
        "In an ohmic resistor at constant temperature, voltage drop is proportional to current: V = IR. When two resistors R1 and R2 are connected in series, there is only one path for charge to flow, so the same current passes through both components. Total resistance adds directly: R_total = R1 + R2. Example: A 24 V source connected to 4 Ω and 2 Ω in series has R_total = 4 + 2 = 6 Ω, giving current I = 24 / 6 = 4 A. Voltage divides proportionally to resistance: V1 = I × R1 = 16 V and V2 = I × R2 = 8 V, summing to 24 V.",
    },
    {
      pageNumber: 3,
      heading: 'Parallel Circuits and Kirchhoff Laws',
      formulas: ['V_branch = V_source', 'I_branch = V / R_branch', 'R_eq = (R1 × R2) / (R1 + R2)', 'ΣI_in = ΣI_out'],
      content:
        "In a parallel circuit, every branch connects directly across the same two terminals of the voltage source, so every branch receives the full source voltage. Branch current is computed individually with Ohm's law: I_branch = V / R_branch. By Kirchhoff's Current Law (KCL), incoming current at a node equals the sum of outgoing branch currents. For two unequal parallel resistors, R_eq = (R1 × R2) / (R1 + R2), which is always smaller than either resistor alone. By Kirchhoff's Voltage Law (KVL), signed voltage changes around any closed loop sum to zero.",
    },
    {
      pageNumber: 4,
      heading: 'Electrical Power, Resistor Heating, and Energy',
      formulas: ['P = V × I', 'P = I² × R', 'E = P × t'],
      content:
        'Electrical power measures the rate of energy transfer in watts (W): P = V × I. Substituting V = IR gives resistor heating loss P = I²R, showing why doubling current quadruples heat dissipated in a fixed resistor. Electrical energy consumed over time t (in seconds) is E = P × t, measured in joules (J). Always convert minutes to seconds before applying E = Pt in SI units.',
    },
  ],
};
