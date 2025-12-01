export const WATER_QUALITY_PARAMETERS = {
  turbidity: { label: "Turbidity", unit: "NTU", min: 0, max: 200 },
  pH: { label: "pH", unit: "", min: 0, max: 14 },
  TDS: { label: "Total Dissolved Solids", unit: "mg/L", min: 0, max: 3000 },
  COD: { label: "Chemical Oxygen Demand", unit: "mg/L", min: 0, max: 500 },
  BOD: { label: "Biological Oxygen Demand", unit: "mg/L", min: 0, max: 300 },
  nitrates: { label: "Nitrates", unit: "mg/L", min: 0, max: 100 },
  hardness: { label: "Hardness", unit: "mg/L", min: 0, max: 500 },
  heavyMetals: { label: "Heavy Metals", unit: "ppb", min: 0, max: 1000 },
}

export const REUSE_STANDARDS = {
  cooling: {
    name: "Cooling Tower Water",
    params: { turbidity: 5, TDS: 1500, COD: 50, BOD: 10 },
    color: "bg-blue-500",
  },
  boiler: {
    name: "Boiler Feed Water",
    params: { turbidity: 1, TDS: 500, COD: 10, BOD: 5 },
    color: "bg-purple-500",
  },
  agriculture: {
    name: "Agricultural Use",
    params: { turbidity: 5, TDS: 2000, COD: 100, BOD: 20 },
    color: "bg-green-500",
  },
  nonpotable: {
    name: "Non-Potable Domestic",
    params: { turbidity: 2, TDS: 1000, COD: 30, BOD: 10 },
    color: "bg-cyan-500",
  },
  potable: {
    name: "Potable Water",
    params: { turbidity: 0.5, TDS: 500, COD: 5, BOD: 3 },
    color: "bg-emerald-500",
  },
}

export const SAMPLE_INPUT_DATA = {
  turbidity: 85,
  pH: 6.5,
  TDS: 2500,
  COD: 380,
  BOD: 220,
  nitrates: 45,
  hardness: 320,
  heavyMetals: 150,
}

export const TREATMENT_EFFICIENCY = {
  primary: { turbidity: 60, TDS: 15, COD: 25, BOD: 15 },
  biological: { COD: 85, BOD: 90, nitrates: 60 },
  tertiary: { turbidity: 95, TDS: 40, COD: 95, BOD: 95, heavyMetals: 85 },
}
