"use client"

import { useState, useEffect } from "react"
import Link from "next/link"
import { Header } from "@/components/header"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { ProcessSimulator } from "@/components/process-simulator"
import { DataVisualization } from "@/components/data-visualization"
import { AlertStatusBadge } from "@/components/alert-status-badge"
import { TertiaryInfluentDialog } from "@/components/tertiary-influent-dialog"
import { TertiaryAdvancedSettingsDialog } from "@/components/tertiary-advanced-settings-dialog"
import { validateStage, runOptimization } from "@/lib/api-client"
// Excel Library
import * as XLSX from "xlsx"

import {
  Loader2,
  Activity,
  Zap,
  Droplets,
  TrendingDown,
  ShieldCheck,
  Lightbulb,
  CheckCircle2,
  ArrowRight,
  Printer,
  FileSpreadsheet, // Added for Excel Icon
} from "lucide-react"
import { toast } from "sonner"
import { MembraneFiltrationDigitalTwinDialog } from "@/components/membrane-filtration-digital-twin-dialog"
import { NutrientRemovalDigitalTwinDialog } from "@/components/nutrient-removal-digital-twin-dialog"
import { UVDisinfectionDigitalTwinDialog } from "@/components/uv-disinfection-digital-twin-dialog"
import { AOPDigitalTwinDialog } from "@/components/aop-digital-twin-dialog"
import { useRouter } from "next/navigation"

export default function TertiarySystemsPage() {
  const router = useRouter()
  const [isLoading, setIsLoading] = useState(false)
  const [simulationResults, setSimulationResults] = useState<any>(null)

  // --- AI Optimizer State ---
  const [lastTertiaryPayload, setLastTertiaryPayload] = useState<any | null>(null)
  const [optimizationMode, setOptimizationMode] = useState<"balanced" | "energy" | "efficiency">("balanced")
  const [isOptimizing, setIsOptimizing] = useState(false)

  // --- Manual vs Automatic Mode ---
  const [inputMode, setInputMode] = useState<"manual" | "automatic">("manual")
  const [isAutoGenerating, setIsAutoGenerating] = useState(false)

  const [membraneFiltrationData, setMembraneFiltrationData] = useState([
    { hour: "0", turbidity: 15, pathogen: 98 },
    { hour: "6", turbidity: 8, pathogen: 99.5 },
    { hour: "12", turbidity: 3, pathogen: 99.9 },
    { hour: "24", turbidity: 1, pathogen: 99.95 },
  ])

  const [nutrientRemovalData, setNutrientRemovalData] = useState([
    { time: "0", nitrogen: 100, phosphorus: 100 },
    { time: "20", nitrogen: 85, phosphorus: 90 },
    { time: "40", nitrogen: 65, phosphorus: 75 },
    { time: "60", nitrogen: 40, phosphorus: 55 },
    { time: "80", nitrogen: 15, phosphorus: 25 },
  ])

  const [uvTreatmentData, setUvTreatmentData] = useState([
    { dose: "10", bacteria: 92, virus: 88 },
    { dose: "20", bacteria: 96, virus: 93 },
    { dose: "30", bacteria: 98, virus: 96 },
    { dose: "40", bacteria: 99, virus: 98 },
  ])

  const [advancedOxidationData, setAdvancedOxidationData] = useState([
    { time: "0", micropollutants: 100, degradation: 0 },
    { time: "30", micropollutants: 70, degradation: 30 },
    { time: "60", micropollutants: 35, degradation: 65 },
    { time: "120", micropollutants: 10, degradation: 90 },
  ])

  // --- State for Input Parameters (Matches Backend TertiaryInput) ---
  const [membraneParams, setMembraneParams] = useState([
    { name: "Membrane Pore Size (μm)", value: 0.04, min: 0.01, max: 1, unit: "μm" },
    { name: "Filtration Pressure (bar)", value: 0.5, min: 0.1, max: 5, unit: "bar" },
    { name: "Membrane Area (m²)", value: 5000, min: 1000, max: 10000, unit: "m²" },
    { name: "Flux (LMH)", value: 25, min: 10, max: 50, unit: "LMH" },
  ])

  const [nutrientRemovalParams, setNutrientRemovalParams] = useState([
    { name: "Dissolved Oxygen (mg/L)", value: 2.0, min: 1, max: 6, unit: "mg/L" },
    { name: "SRT (days)", value: 15, min: 6, max: 20, unit: "days" },
    { name: "pH", value: 7.0, min: 6.5, max: 8.5, unit: "" },
    { name: "Carbon Dose (mg/L)", value: 20, min: 10, max: 80, unit: "mg/L" },
    { name: "Mixing Speed (rpm)", value: 60, min: 30, max: 120, unit: "rpm" },
    { name: "Anoxic Contact Time (min)", value: 30, min: 20, max: 90, unit: "min" },
    { name: "Coagulant Dose (mg/L)", value: 10, min: 5, max: 40, unit: "mg/L" },
    { name: "Mixing Intensity (s⁻¹)", value: 100, min: 20, max: 200, unit: "s⁻¹" },
  ])

  const [uvParams, setUvParams] = useState([
    { name: "UV Dose (mJ/cm²)", value: 40, min: 5, max: 100, unit: "mJ/cm²" },
    { name: "Lamp Power (W)", value: 200, min: 50, max: 1000, unit: "W" },
    { name: "Contact Time (s)", value: 5, min: 1, max: 60, unit: "s" },
    { name: "UV Transmittance (%)", value: 90, min: 50, max: 100, unit: "%" },
  ])

  const [advancedOxidationParams, setAdvancedOxidationParams] = useState([
    { name: "Ozone Dose (mg/L)", value: 5, min: 1, max: 15, unit: "mg/L" },
    { name: "H2O2 Concentration (mg/L)", value: 10, min: 1, max: 50, unit: "mg/L" },
    { name: "Reaction Temperature (°C)", value: 25, min: 15, max: 40, unit: "°C" },
    { name: "Contact Time (min)", value: 15, min: 5, max: 60, unit: "min" },
  ])

  const treatmentStages = [
    { id: "primary", name: "Primary", href: "/primary-treatment" },
    { id: "biological", name: "Biological", href: "/biological-process" },
    { id: "tertiary", name: "Tertiary", href: "/tertiary-systems" },
    { id: "optimizer", name: "AI Optimizer", href: "/ai-optimizer" },
    { id: "dashboard", name: "Digital Twin Dashboard", href: "/dashboard" },
    { id: "impact", name: "Impact", href: "/environmental-impact" },
  ]

  // --- Helper to get value from params array ---
  const getValue = (params: any[], namePart: string) => {
    const param = params.find((p) => p.name.includes(namePart))
    return param ? param.value : 0
  }

  // --- Helper: Apply Optimizer Candidate to UI Sliders ---
  const applyCandidateToState = (candidate: any) => {
    console.log("Tertiary applyCandidateToState received candidate:", candidate)

    const inputs =
      candidate.inputs ||
      candidate.input ||
      candidate.config ||
      candidate // fallback

    console.log("Tertiary resolved optimizer inputs:", inputs)

    // Membrane params
    setMembraneParams((prev) =>
      prev.map((p) => {
        if (p.name.includes("Pore Size") && inputs.membrane_pore_size_um != null) {
          return { ...p, value: inputs.membrane_pore_size_um }
        }
        if (p.name.includes("Filtration Pressure") && inputs.filtration_pressure_bar != null) {
          return { ...p, value: inputs.filtration_pressure_bar }
        }
        if (p.name.includes("Membrane Area") && inputs.membrane_area_m2 != null) {
          return { ...p, value: inputs.membrane_area_m2 }
        }
        if (p.name.includes("Flux") && inputs.flux_LMH != null) {
          return { ...p, value: inputs.flux_LMH }
        }
        return p
      })
    )

    // Nutrient removal params
    setNutrientRemovalParams((prev) =>
      prev.map((p) => {
        if (p.name.includes("Dissolved Oxygen") && inputs.DO_ter_mgL != null) {
          return { ...p, value: inputs.DO_ter_mgL }
        }
        if (p.name.includes("SRT") && (inputs.SRT_ter_days != null || inputs.nutrient_srt != null)) {
          return { ...p, value: inputs.SRT_ter_days ?? inputs.nutrient_srt }
        }
        if (p.name === "pH" && (inputs.pH_ter != null || inputs.ph_nutrient != null)) {
          return { ...p, value: inputs.pH_ter ?? inputs.ph_nutrient }
        }
        if (p.name.includes("Carbon Dose") && inputs.carbon_dose_mgL != null) {
          return { ...p, value: inputs.carbon_dose_mgL }
        }
        if (p.name.includes("Mixing Speed") && inputs.mixing_speed_rpm != null) {
          return { ...p, value: inputs.mixing_speed_rpm }
        }
        if (p.name.includes("Anoxic Contact Time") && (inputs.anoxic_time_min != null || inputs.anoxic_contact_time != null)) {
          return { ...p, value: inputs.anoxic_time_min ?? inputs.anoxic_contact_time }
        }
        if (p.name.includes("Coagulant Dose") && inputs.coagulant_dose_mgL != null) {
          return { ...p, value: inputs.coagulant_dose_mgL }
        }
        if (p.name.includes("Mixing Intensity") && inputs.mixing_intensity_s_1 != null) {
          return { ...p, value: inputs.mixing_intensity_s_1 }
        }
        return p
      })
    )

    // UV params
    setUvParams((prev) =>
      prev.map((p) => {
        if (p.name.includes("UV Dose") && (inputs.UV_dose_mJcm2 != null || inputs.uv_dose != null)) {
          return { ...p, value: inputs.UV_dose_mJcm2 ?? inputs.uv_dose }
        }
        if (p.name.includes("Lamp Power") && (inputs.lamp_power_W != null || inputs.lamp_power != null)) {
          return { ...p, value: inputs.lamp_power_W ?? inputs.lamp_power }
        }
        if (p.name.includes("Contact Time") && (inputs.UV_contact_time_s != null || inputs.uv_contact_time != null)) {
          return { ...p, value: inputs.UV_contact_time_s ?? inputs.uv_contact_time }
        }
        if (p.name.includes("UV Transmittance") && (inputs.UVT_pct != null || inputs.uvt_pct != null)) {
          return { ...p, value: inputs.UVT_pct ?? inputs.uvt_pct }
        }
        return p
      })
    )

    // AOP params
    setAdvancedOxidationParams((prev) =>
      prev.map((p) => {
        if (p.name.includes("Ozone Dose") && inputs.ozone_dose_mgL != null) {
          return { ...p, value: inputs.ozone_dose_mgL }
        }
        if (p.name.includes("H2O2 Concentration") && (inputs.H2O2_mgL != null || inputs.h2o2_concentration != null)) {
          return { ...p, value: inputs.H2O2_mgL ?? inputs.h2o2_concentration }
        }
        if (p.name.includes("Reaction Temperature") && (inputs.temp_AOP_C != null || inputs.reaction_temperature != null)) {
          return { ...p, value: inputs.temp_AOP_C ?? inputs.reaction_temperature }
        }
        if (p.name === "Contact Time (min)" && inputs.contact_time_AOP_min != null) {
          return { ...p, value: inputs.contact_time_AOP_min }
        }
        return p
      })
    )
  }

  // --- On Mount: Check if AI Optimizer has sent us a configuration ---
  useEffect(() => {
    if (typeof window === "undefined") return

    const appliedConfig = localStorage.getItem("applied_optimization_candidate")
    const source = localStorage.getItem("optimization_source")

    if (appliedConfig && source === "tertiary") {
      try {
        const candidate = JSON.parse(appliedConfig)
        applyCandidateToState(candidate)

        toast.success("Tertiary optimization applied!", {
          description: "Membrane, nutrient removal, UV and AOP parameters updated from AI Optimizer.",
        })
      } catch (e) {
        console.error("Failed to parse applied tertiary configuration", e)
      } finally {
        localStorage.removeItem("applied_optimization_candidate")
        localStorage.removeItem("optimization_source")
      }
    }
  }, [])

  // --- Main Simulation Handler ---
  const handleRunSimulation = async () => {
    setIsLoading(true)
    setSimulationResults(null)
    try {
      const payload = {
        // Influent Data
        Q_ter_mld: 15.0,
        temp_C: 25.0,
        pH_bulk: 7.0,
        TSS_after_bio_mgL: 15.0,
        turbidity_in_NTU: 5.0,
        BOD_in_ter_mgL: 10.0,
        COD_in_ter_mgL: 30.0,
        NH4_in_ter_mgL: 5.0,
        NO3_in_ter_mgL: 10.0,
        TP_in_ter_mgL: 2.0,
        Ecoli_in_CFU_100mL: 1000.0,
        micropollutant_in_ugL: 0.5,

        // Membrane – already matched
        membrane_pore_size_um: getValue(membraneParams, "Pore Size"),
        filtration_pressure_bar: getValue(membraneParams, "Pressure"),
        membrane_area_m2: getValue(membraneParams, "Area"),
        flux_LMH: getValue(membraneParams, "Flux"),

        // Nutrient Removal – use backend names
        DO_ter_mgL: getValue(nutrientRemovalParams, "Dissolved Oxygen"),
        SRT_ter_days: getValue(nutrientRemovalParams, "SRT"),
        pH_ter: getValue(nutrientRemovalParams, "pH"),
        carbon_dose_mgL: getValue(nutrientRemovalParams, "Carbon Dose"),
        mixing_speed_rpm: getValue(nutrientRemovalParams, "Mixing Speed"),
        anoxic_time_min: getValue(nutrientRemovalParams, "Anoxic Contact Time"),
        coagulant_dose_mgL: getValue(nutrientRemovalParams, "Coagulant Dose"),
        mixing_intensity_s_1: getValue(nutrientRemovalParams, "Mixing Intensity"),

        // UV – use backend names
        UV_dose_mJcm2: getValue(uvParams, "UV Dose"),
        lamp_power_W: getValue(uvParams, "Lamp Power"),
        UV_contact_time_s: getValue(uvParams, "Contact Time"),
        UVT_pct: getValue(uvParams, "UV Transmittance"),

        // AOP – use backend names
        ozone_dose_mgL: getValue(advancedOxidationParams, "Ozone Dose"),
        H2O2_mgL: getValue(advancedOxidationParams, "H2O2 Concentration"),
        temp_AOP_C: getValue(advancedOxidationParams, "Reaction Temperature"),
        contact_time_AOP_min: getValue(advancedOxidationParams, "Contact Time"),
      }

      setLastTertiaryPayload(payload)
      console.log("Sending payload:", payload)

      const result = await validateStage("tertiary", payload)

      if (result.status === "success") {
        console.log("Backend Result:", result.data)
        setSimulationResults(result.data)
        toast.success("Tertiary Simulation completed successfully!")
      } else {
        alert(`Simulation Error: ${result.message}`)
      }
    } catch (error) {
      console.error("Simulation failed:", error)
      alert("Failed to connect to simulation server.")
    } finally {
      setIsLoading(false)
    }
  }


  // --- AUTOMATIC OPTIMIZATION HANDLER (TERTIARY) ---
  const handleAutoGenerateTertiary = async () => {
    setIsAutoGenerating(true)
    toast.info("Connecting to AI Engine...", {
      description: "Sending tertiary influent data and retrieving optimized membrane / nutrient / UV / AOP settings.",
    })

    try {
      // Baseline configuration (can be tuned / later wired to real secondary effluent)
      const baselineConfig = {
        Q_ter_mld: 15.0,
        temp_C: 25.0,
        pH_bulk: 7.0,
        TSS_after_bio_mgL: 15.0,
        turbidity_in_NTU: 5.0,
        BOD_in_ter_mgL: 10.0,
        COD_in_ter_mgL: 30.0,
        NH4_in_ter_mgL: 5.0,
        NO3_in_ter_mgL: 10.0,
        TP_in_ter_mgL: 2.0,
        Ecoli_in_CFU_100mL: 1000.0,
        micropollutant_in_ugL: 0.5,

        // Membrane defaults (current UI values)
        membrane_pore_size_um: getValue(membraneParams, "Pore Size"),
        filtration_pressure_bar: getValue(membraneParams, "Filtration Pressure") || getValue(membraneParams, "Pressure"),
        membrane_area_m2: getValue(membraneParams, "Membrane Area") || getValue(membraneParams, "Area"),
        flux_LMH: getValue(membraneParams, "Flux"),

        // Nutrient Removal defaults
        DO_ter_mgL: getValue(nutrientRemovalParams, "Dissolved Oxygen"),
        SRT_ter_days: getValue(nutrientRemovalParams, "SRT"),
        pH_ter: getValue(nutrientRemovalParams, "pH"),
        carbon_dose_mgL: getValue(nutrientRemovalParams, "Carbon Dose"),
        mixing_speed_rpm: getValue(nutrientRemovalParams, "Mixing Speed"),
        anoxic_time_min: getValue(nutrientRemovalParams, "Anoxic Contact Time"),
        coagulant_dose_mgL: getValue(nutrientRemovalParams, "Coagulant Dose"),
        mixing_intensity_s_1: getValue(nutrientRemovalParams, "Mixing Intensity"),

        // UV defaults
        UV_dose_mJcm2: getValue(uvParams, "UV Dose"),
        lamp_power_W: getValue(uvParams, "Lamp Power"),
        UV_contact_time_s: getValue(uvParams, "Contact Time"),
        UVT_pct: getValue(uvParams, "UV Transmittance"),

        // AOP defaults
        ozone_dose_mgL: getValue(advancedOxidationParams, "Ozone Dose"),
        H2O2_mgL: getValue(advancedOxidationParams, "H2O2 Concentration"),
        temp_AOP_C: getValue(advancedOxidationParams, "Reaction Temperature"),
        contact_time_AOP_min: getValue(advancedOxidationParams, "Contact Time"),
      }

      const optimizeResult = await runOptimization("tertiary", baselineConfig, "balanced")

      if (optimizeResult.status === "success" && optimizeResult.data) {
        let candidate: any = optimizeResult.data

        if (optimizeResult.data.candidates && optimizeResult.data.candidates.length > 0) {
          candidate = optimizeResult.data.candidates[0]
        } else if (optimizeResult.data.data && optimizeResult.data.data.candidates) {
          candidate = optimizeResult.data.data.candidates[0]
        }

        if (candidate) {
          applyCandidateToState(candidate)
          toast.success("Tertiary system auto-optimized!", {
            description: "AI has updated membrane, nutrient, UV and AOP parameters.",
          })
        } else {
          toast.error("AI did not return a valid configuration. Try adjusting influent values.")
        }
      } else {
        toast.error(optimizeResult.message || "AI auto-generation failed. Please try manual mode.")
      }
    } catch (error) {
      console.error("Tertiary auto generation error", error)
      toast.error("Failed to connect to AI engine.")
    } finally {
      setIsAutoGenerating(false)
    }
  }

  // --- Optimization Handler (Tertiary) ---
  const handleOptimizeTertiary = async () => {
    if (!lastTertiaryPayload) {
      toast.error("Run the tertiary simulation first so we can capture current settings.")
      return
    }

    setIsOptimizing(true)
    try {
      const current_config = {
        Q_ter_mld: lastTertiaryPayload.Q_ter_mld,
        temp_C: lastTertiaryPayload.temp_C,
        pH_bulk: lastTertiaryPayload.pH_bulk,
        TSS_after_bio_mgL: lastTertiaryPayload.TSS_after_bio_mgL,
        turbidity_in_NTU: lastTertiaryPayload.turbidity_in_NTU,
        BOD_in_ter_mgL: lastTertiaryPayload.BOD_in_ter_mgL,
        COD_in_ter_mgL: lastTertiaryPayload.COD_in_ter_mgL,
        NH4_in_ter_mgL: lastTertiaryPayload.NH4_in_ter_mgL,
        NO3_in_ter_mgL: lastTertiaryPayload.NO3_in_ter_mgL,
        TP_in_ter_mgL: lastTertiaryPayload.TP_in_ter_mgL,
        Ecoli_in_CFU_100mL: lastTertiaryPayload.Ecoli_in_CFU_100mL,
        micropollutant_in_ugL: lastTertiaryPayload.micropollutant_in_ugL,

        membrane_pore_size_um: lastTertiaryPayload.membrane_pore_size_um,
        filtration_pressure_bar: lastTertiaryPayload.filtration_pressure_bar,
        membrane_area_m2: lastTertiaryPayload.membrane_area_m2,
        flux_LMH: lastTertiaryPayload.flux_LMH,

        DO_ter_mgL: lastTertiaryPayload.DO_ter_mgL,
        SRT_ter_days: lastTertiaryPayload.SRT_ter_days,
        pH_ter: lastTertiaryPayload.pH_ter,
        carbon_dose_mgL: lastTertiaryPayload.carbon_dose_mgL,
        mixing_speed_rpm: lastTertiaryPayload.mixing_speed_rpm,
        anoxic_time_min: lastTertiaryPayload.anoxic_time_min,
        coagulant_dose_mgL: lastTertiaryPayload.coagulant_dose_mgL,
        mixing_intensity_s_1: lastTertiaryPayload.mixing_intensity_s_1,

        UV_dose_mJcm2: lastTertiaryPayload.UV_dose_mJcm2,
        lamp_power_W: lastTertiaryPayload.lamp_power_W,
        UV_contact_time_s: lastTertiaryPayload.UV_contact_time_s,
        UVT_pct: lastTertiaryPayload.UVT_pct || 90.0,

        ozone_dose_mgL: lastTertiaryPayload.ozone_dose_mgL,
        H2O2_mgL: lastTertiaryPayload.H2O2_mgL,
        temp_AOP_C: lastTertiaryPayload.temp_AOP_C,
        contact_time_AOP_min: lastTertiaryPayload.contact_time_AOP_min,
      }

      const optimizePayload = {
        request_json: {
          mode: optimizationMode,
          n_samples: 80,
          top_k: 3,
          current_config,
        },
      }

      const optimizeResult = await runOptimization("tertiary", current_config, optimizationMode)

      if (optimizeResult.status === "success" && optimizeResult.data) {
        let candidates = optimizeResult.data.candidates || optimizeResult.data
        if (optimizeResult.data.data && optimizeResult.data.data.candidates) {
          candidates = optimizeResult.data.data.candidates
        }

        if (Array.isArray(candidates) && candidates.length > 0) {
          if (typeof window !== "undefined") {
            localStorage.setItem("optimization_source", "tertiary")
            localStorage.setItem("tertiary_optimize_result", JSON.stringify(optimizeResult.data))
            localStorage.setItem("tertiary_optimize_request", JSON.stringify(optimizePayload))

            toast.success(`Found ${candidates.length} optimized tertiary configurations! Redirecting...`)

            setTimeout(() => {
              router.push("/ai-optimizer")
            }, 500)
          }
        } else {
          console.warn("Optimizer returned 0 candidates:", optimizeResult.data)
          toast.error("AI could not find feasible tertiary configurations. Try adjusting pressures or doses.", {
            duration: 5000,
          })
        }
      } else {
        console.error("Optimization result status:", optimizeResult.status)
        toast.error(optimizeResult.message || "Failed to run tertiary optimization.")
      }
    } catch (error) {
      console.error("Optimization failed:", error)
      toast.error("Failed to connect to AI Optimizer.")
    } finally {
      setIsOptimizing(false)
    }
  }

  // --- Excel Download Handler ---
  const handleDownloadExcel = () => {
    if (!simulationResults) {
        toast.error("Please run the simulation first.");
        return;
    }

    try {
        const wb = XLSX.utils.book_new();

        const wsData = [
            ["Tertiary Treatment Simulation Report"],
            ["Generated on:", new Date().toLocaleString()],
            [], // Spacer

            // 1. Influent
            ["1. INFLUENT WATER QUALITY (INPUTS)"],
            ["Parameter", "Value", "Unit"],
            // Note: These are hardcoded in simulation or passed. Using lastTertiaryPayload if available
            ["Turbidity", lastTertiaryPayload?.turbidity_in_NTU || "5.0", "NTU"],
            ["BOD", lastTertiaryPayload?.BOD_in_ter_mgL || "10.0", "mg/L"],
            ["COD", lastTertiaryPayload?.COD_in_ter_mgL || "30.0", "mg/L"],
            ["Nitrates", lastTertiaryPayload?.NO3_in_ter_mgL || "10.0", "mg/L"],
            ["E.Coli", lastTertiaryPayload?.Ecoli_in_CFU_100mL || "1000", "CFU/100mL"],
            ["Micropollutants", lastTertiaryPayload?.micropollutant_in_ugL || "0.5", "ug/L"],
            [],

            // 2. Operational Config
            ["2. OPERATIONAL CONFIGURATION"],
            ["System", "Parameter", "Value"],
            // Membrane
            ...membraneParams.map(p => ["Membrane Filtration", p.name, `${p.value} ${p.unit}`]),
            // Nutrient
            ...nutrientRemovalParams.map(p => ["Nutrient Removal", p.name, `${p.value} ${p.unit}`]),
            // UV
            ...uvParams.map(p => ["UV Disinfection", p.name, `${p.value} ${p.unit}`]),
            // AOP
            ...advancedOxidationParams.map(p => ["Advanced Oxidation", p.name, `${p.value} ${p.unit}`]),
            [],

            // 3. Results
            ["3. SIMULATION RESULTS (OUTPUTS)"],
            ["Metric", "Value"],
            ["Final Turbidity", `${simulationResults.outputs?.turbidity_final_NTU?.toFixed(2)} NTU`],
            ["Pathogen Removal", `${simulationResults.outputs?.overall_pathogen_removal_pct?.toFixed(2)}%`],
            ["Final COD", `${simulationResults.outputs?.COD_final_ter_mgL?.toFixed(2)} mg/L`],
            ["Final BOD", `${simulationResults.outputs?.BOD_final_ter_mgL?.toFixed(2)} mg/L`],
            ["Total Energy Consumption", `${simulationResults.outputs?.tertiary_total_energy_kwh_day?.toFixed(2)} kWh/day`],
            [],

            // 4. Recommendations
            ["4. AI RECOMMENDATIONS"],
            ["Type", "Message"],
        ];

        // Process recommendations
        if (simulationResults.recommendations) {
            Object.entries(simulationResults.recommendations).forEach(([key, msgs]: [string, any]) => {
                if (Array.isArray(msgs)) {
                    msgs.forEach(msg => {
                        wsData.push([key.replace(/_/g, ' '), msg]);
                    });
                }
            });
        } else {
            wsData.push(["General", "No specific recommendations generated."]);
        }

        const ws = XLSX.utils.aoa_to_sheet(wsData);
        ws['!cols'] = [{ wch: 30 }, { wch: 40 }, { wch: 20 }];

        XLSX.utils.book_append_sheet(wb, ws, "Tertiary Report");
        XLSX.writeFile(wb, `tertiary_treatment_report_${Date.now()}.xlsx`);
        toast.success("Excel report downloaded successfully");

    } catch (error) {
        console.error("Excel Generation Error:", error);
        toast.error("Failed to generate Excel file");
    }
  };

  // --- Print / PDF Handler ---
  const handlePrintReport = () => {
    if (!simulationResults) {
      toast.error("Please run the simulation first.")
      return
    }
    window.print()
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-background via-card/20 to-background print:bg-white print:from-white print:to-white">
      <div className="print:hidden">
        <Header />
      </div>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 print:p-0 print:max-w-none">
        {/* Printable Title Block */}
        <div className="hidden print:block mb-8 border-b pb-4">
          <h1 className="text-3xl font-bold text-gray-900">Tertiary Treatment Simulation Report</h1>
          <p className="text-gray-500 mt-2">Generated on {new Date().toLocaleString()}</p>
        </div>

        

        {/* Hero Section */}
        <Card className="glass-effect p-8 border-border/50 mb-12 overflow-hidden print:border print:shadow-none print:break-inside-avoid">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-center">
            <div>
              <h1 className="text-4xl font-bold mb-4 bg-gradient-to-r from-primary via-secondary to-accent bg-clip-text text-transparent print:text-black print:bg-none">
                Tertiary Treatment
              </h1>
              <p className="text-lg text-muted-foreground mb-6 print:text-gray-700">
                Advanced treatment stage that polishes water to high-quality standards for reuse. Membrane filtration, UV
                disinfection, advanced oxidation, and nutrient removal remove remaining contaminants, pathogens,
                micropollutants, and nutrients.
              </p>
              <div className="flex gap-4">
                <div className="text-center print:border print:p-2 print:rounded">
                  <div className="text-3xl font-bold text-accent print:text-black">
                    {simulationResults?.outputs?.overall_pathogen_removal_pct
                      ? `${simulationResults.outputs.overall_pathogen_removal_pct.toFixed(2)}%`
                      : "99.9%"}
                  </div>
                  <div className="text-xs text-muted-foreground print:text-gray-600">Pathogen Removal</div>
                </div>
                <div className="text-center print:border print:p-2 print:rounded">
                  <div className="text-3xl font-bold text-accent print:text-black">
                    {simulationResults?.outputs?.turbidity_final_NTU
                      ? `${simulationResults.outputs.turbidity_final_NTU.toFixed(2)}`
                      : "0.5"}
                  </div>
                  <div className="text-xs text-muted-foreground print:text-gray-600">Final NTU</div>
                </div>
                <div className="text-center print:border print:p-2 print:rounded">
                  <div className="text-3xl font-bold text-accent print:text-black">
                    {simulationResults?.outputs?.tertiary_total_energy_kwh_day
                      ? `${Math.round(simulationResults.outputs.tertiary_total_energy_kwh_day)}`
                      : "—"}
                  </div>
                  <div className="text-xs text-muted-foreground print:text-gray-600">kWh/day</div>
                </div>
              </div>
            </div>
            <div className="relative h-80 rounded-lg overflow-hidden print:hidden">
              <img
                src="/membrane-filtration-ultrafiltration-wastewater-tre.jpg"
                alt="Tertiary Treatment Membrane System"
                className="w-full h-full object-cover"
              />
            </div>
          </div>
        </Card>

        {/* Overview Cards - Hide on Print */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-12 print:hidden">
          <Card className="glass-effect p-6 border-border/50">
            <div className="text-sm text-muted-foreground mb-2">Tertiary Stage 1</div>
            <div className="text-2xl font-bold text-primary mb-1">Membrane Filtration</div>
            <p className="text-xs text-muted-foreground">Remove particles and pathogens</p>
          </Card>
          <Card className="glass-effect p-6 border-border/50">
            <div className="text-sm text-muted-foreground mb-2">Tertiary Stage 2</div>
            <div className="text-2xl font-bold text-secondary mb-1">Nutrient Removal</div>
            <p className="text-xs text-muted-foreground">Remove nitrogen and phosphorus</p>
          </Card>
          <Card className="glass-effect p-6 border-border/50">
            <div className="text-sm text-muted-foreground mb-2">Tertiary Stage 3</div>
            <div className="text-2xl font-bold text-accent mb-1">UV Treatment</div>
            <p className="text-xs text-muted-foreground">Disinfect remaining bacteria and virus</p>
          </Card>
          <Card className="glass-effect p-6 border-border/50">
            <div className="text-sm text-muted-foreground mb-2">Tertiary Stage 4</div>
            <div className="text-2xl font-bold text-orange-500 mb-1">Advanced Oxidation</div>
            <p className="text-xs text-muted-foreground">Eliminate micropollutants</p>
          </Card>
        </div>

        {/* Visual Representation Section - Hide on Print */}
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-8 mb-12 print:hidden">
          <Card className="glass-effect p-6 border-border/50">
            <div className="relative h-48 rounded-lg overflow-hidden mb-4">
              <img
                src="/ultrafiltration-membrane-modules-wastewater-treatm.jpg"
                alt="Membrane"
                className="w-full h-full object-cover"
              />
            </div>
            <h3 className="text-lg font-semibold mb-2 text-primary">Membrane Filtration</h3>
            <p className="text-sm text-muted-foreground">Ultrafiltration membranes remove suspended solids.</p>
          </Card>
          <Card className="glass-effect p-6 border-border/50">
            <div className="relative h-48 rounded-lg overflow-hidden mb-4">
              <img
                src="/nutrient-removal-anoxic-aerobic-biological-nitrog.jpg"
                alt="Nutrient"
                className="w-full h-full object-cover"
              />
            </div>
            <h3 className="text-lg font-semibold mb-2 text-secondary">Nutrient Removal</h3>
            <p className="text-sm text-muted-foreground">Biological denitrification removes nitrogen.</p>
          </Card>
          <Card className="glass-effect p-6 border-border/50">
            <div className="relative h-48 rounded-lg overflow-hidden mb-4">
              <img
                src="/uv-disinfection-ultraviolet-lamps-wastewater-treat.jpg"
                alt="UV"
                className="w-full h-full object-cover"
              />
            </div>
            <h3 className="text-lg font-semibold mb-2 text-accent">UV Disinfection</h3>
            <p className="text-sm text-muted-foreground">UV-C light destroys pathogen DNA.</p>
          </Card>
          <Card className="glass-effect p-6 border-border/50">
            <div className="relative h-48 rounded-lg overflow-hidden mb-4">
              <img
                src="/ozone-generator-advanced-oxidation-wastewater-trea.jpg"
                alt="AOP"
                className="w-full h-full object-cover"
              />
            </div>
            <h3 className="text-lg font-semibold mb-2 text-orange-500">Advanced Oxidation</h3>
            <p className="text-sm text-muted-foreground">Ozone creates hydroxyl radicals for micropollutants.</p>
          </Card>
        </div>

        {/* Tertiary Treatment Parameters / Mode Switch - Hide on Print */}
        <div className="mb-6 print:hidden">
          <Card className="glass-effect p-6 border-border/50">
            <div className="flex flex-wrap items-center justify-between gap-4 mb-3">
              <div>
                <h2 className="text-xl font-bold">Tertiary Treatment Parameters</h2>
                <p className="text-sm text-muted-foreground">
                  Configure influent water quality and advanced membrane / nutrient / UV / AOP settings.
                </p>
              </div>
              <div className="flex flex-wrap gap-3 items-center">
                <TertiaryInfluentDialog />
                <TertiaryAdvancedSettingsDialog
                  membraneParams={membraneParams}
                  setMembraneParams={setMembraneParams}
                  nutrientRemovalParams={nutrientRemovalParams}
                  setNutrientRemovalParams={setNutrientRemovalParams}
                  uvParams={uvParams}
                  setUvParams={setUvParams}
                  advancedOxidationParams={advancedOxidationParams}
                  setAdvancedOxidationParams={setAdvancedOxidationParams}
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-4 mt-2">
              <div className="flex items-center gap-2 text-sm">
                <span className="font-semibold">Mode:</span>
                <Button
                  size="sm"
                  variant={inputMode === "manual" ? "default" : "outline"}
                  onClick={() => setInputMode("manual")}
                  className="h-8 px-3"
                >
                  Manual
                </Button>
                <Button
                  size="sm"
                  variant={inputMode === "automatic" ? "default" : "outline"}
                  onClick={() => setInputMode("automatic")}
                  className="h-8 px-3"
                >
                  Automatic
                </Button>
              </div>

              {inputMode === "automatic" && (
                <Button
                  size="sm"
                  className="gap-2"
                  onClick={handleAutoGenerateTertiary}
                  disabled={isAutoGenerating}
                >
                  {isAutoGenerating ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      Auto-Optimizing...
                    </>
                  ) : (
                    <>
                      <Lightbulb className="w-4 h-4" />
                      Auto-Optimize System
                    </>
                  )}
                </Button>
              )}
            </div>
          </Card>
        </div>

        {/* Configuration Summary - PRINT ONLY */}
        <div className="hidden print:block mb-8">
          <h3 className="text-xl font-bold mb-4">Operational Configuration</h3>
          <div className="grid grid-cols-2 gap-4 text-sm">
            <div className="border p-4">
              <h4 className="font-bold mb-2">Membrane Filtration</h4>
              {membraneParams.map((p) => (
                <div key={p.name} className="flex justify-between border-b py-1">
                  <span>{p.name}</span>
                  <span>
                    {p.value} {p.unit}
                  </span>
                </div>
              ))}
            </div>
            <div className="border p-4">
              <h4 className="font-bold mb-2">Nutrient Removal</h4>
              {nutrientRemovalParams.map((p) => (
                <div key={p.name} className="flex justify-between border-b py-1">
                  <span>{p.name}</span>
                  <span>
                    {p.value} {p.unit}
                  </span>
                </div>
              ))}
            </div>
            <div className="border p-4">
              <h4 className="font-bold mb-2">UV Disinfection</h4>
              {uvParams.map((p) => (
                <div key={p.name} className="flex justify-between border-b py-1">
                  <span>{p.name}</span>
                  <span>
                    {p.value} {p.unit}
                  </span>
                </div>
              ))}
            </div>
            <div className="border p-4">
              <h4 className="font-bold mb-2">Advanced Oxidation</h4>
              {advancedOxidationParams.map((p) => (
                <div key={p.name} className="flex justify-between border-b py-1">
                  <span>{p.name}</span>
                  <span>
                    {p.value} {p.unit}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* === SIMULATION RESULTS VISUALIZATION === */}
        

        {/* --- AI OPTIMIZER HANDOFF SECTION - Hide on Print --- */}
        

        {/* Membrane Filtration - Hide on Print (Interactive) */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-12 print:hidden">
          <div className="space-y-6">
            <ProcessSimulator
              title="Membrane Filtration"
              description="Configure microfiltration or ultrafiltration membranes for particle and pathogen removal"
              parameters={membraneParams}
              stage="tertiary"
              processType="membraneFiltration"
            />
          </div>

          <Card className="glass-effect p-6 border-border/50 bg-gradient-to-br from-accent/5 to-tertiary/5">
            <div className="flex items-start justify-between mb-4">
              <div>
                <h3 className="text-lg font-semibold mb-2 text-accent">💧 Membrane Filtration Digital Twin</h3>
                <p className="text-sm text-muted-foreground">
                  Simulation of Microfiltration (MF) or Ultrafiltration (UF) for advanced solids and pathogen removal.
                </p>
              </div>
            </div>

            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div className="bg-background/50 rounded-lg p-3">
                  <div className="text-xs text-muted-foreground mb-1">Separation Mechanism</div>
                  <div className="font-semibold text-primary">Physical Sieving</div>
                </div>
                <div className="bg-background/50 rounded-lg p-3">
                  <div className="text-xs text-muted-foreground mb-1">Key Metric</div>
                  <div className="font-semibold text-primary">Transmembrane Pressure (TMP)</div>
                </div>
              </div>

              <div className="bg-background/50 rounded-lg p-4 space-y-2">
                <div className="text-xs font-medium text-muted-foreground uppercase tracking-wide">Key Functions</div>
                <ul className="text-sm space-y-1 text-muted-foreground">
                  <li className="flex items-center gap-2">
                    <span className="text-accent">•</span>
                    Real-time visualization of **Fouling Layer** formation on membrane surface
                  </li>
                  <li className="flex items-center gap-2">
                    <span className="text-accent">•</span>
                    Dynamic calculation of **Flux Decline** and **TMP increase**
                  </li>
                  <li className="flex items-center gap-2">
                    <span className="text-accent">•</span>
                    Optimization modeling for **Chemical Cleaning Frequency**
                  </li>
                  <li className="flex items-center gap-2">
                    <span className="text-accent">•</span>
                    Interactive controls for **Backwash Duration** and **Operating Flow Rate**
                  </li>
                </ul>
              </div>
              <MembraneFiltrationDigitalTwinDialog />
            </div>
          </Card>
        </div>

        {/* Nutrient Removal - Hide on Print (Interactive) */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-12 print:hidden">
          <Card className="glass-effect p-6 border-border/50 bg-gradient-to-br from-primary/5 to-accent/5">
            <div className="flex items-start justify-between mb-4">
              <div>
                <h3 className="text-lg font-semibold mb-2 text-primary">♻️ Nutrient Removal (BNR) Digital Twin</h3>
                <p className="text-sm text-muted-foreground">
                  Simulation of **Biological Nutrient Removal (BNR)** processes, modeling alternating
                  Anaerobic/Anoxic/Aerobic zones.
                </p>
              </div>
            </div>

            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div className="bg-background/50 rounded-lg p-3">
                  <div className="text-xs text-muted-foreground mb-1">Target Compounds</div>
                  <div className="font-semibold text-accent">Nitrogen & Phosphorus</div>
                </div>
                <div className="bg-background/50 rounded-lg p-3">
                  <div className="text-xs text-muted-foreground mb-1">Key Organisms</div>
                  <div className="font-semibold text-accent">PAOs & AOB/NOB</div>
                </div>
              </div>

              <div className="bg-background/50 rounded-lg p-4 space-y-2">
                <div className="text-xs font-medium text-muted-foreground uppercase tracking-wide">Key Functions</div>
                <ul className="text-sm space-y-1 text-muted-foreground">
                  <li className="flex items-center gap-2">
                    <span className="text-accent">•</span>
                    Modeling of **Internal Recycle** rates for Nitrogen control
                  </li>
                  <li className="flex items-center gap-2">
                    <span className="text-accent">•</span>
                    Simulation of **Phosphate Release/Uptake** by PAOs (Phosphorus Accumulating Organisms)
                  </li>
                  <li className="flex items-center gap-2">
                    <span className="text-accent">•</span>
                    Dynamic tracking of concentrations in each zone
                  </li>
                  <li className="flex items-center gap-2">
                    <span className="text-accent">•</span>
                    Interactive controls for **Anaerobic/Anoxic Zone Volume Ratios**
                  </li>
                </ul>
              </div>
              <NutrientRemovalDigitalTwinDialog />
            </div>
          </Card>

          <div className="space-y-6">
            <ProcessSimulator
              title="Nutrient Removal Process"
              description="Biological and chemical processes to remove nitrogen and phosphorus from wastewater"
              parameters={nutrientRemovalParams}
              stage="tertiary"
              processType="nutrientRemoval"
            />
          </div>
        </div>

        {/* UV Treatment - Hide on Print (Interactive) */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-12 print:hidden">
          <Card className="glass-effect p-6 border-border/50 bg-gradient-to-br from-secondary/5 to-accent/5">
            <div className="flex items-start justify-between mb-4">
              <div>
                <h3 className="text-lg font-semibold mb-2 text-secondary">⚡ UV Disinfection Digital Twin</h3>
                <p className="text-sm text-muted-foreground">
                  3D flow simulation and dose modeling to optimize energy efficiency and disinfection efficacy.
                </p>
              </div>
            </div>

            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div className="bg-background/50 rounded-lg p-3">
                  <div className="text-xs text-muted-foreground mb-1">Key Metric</div>
                  <div className="font-semibold text-accent">UV Dose </div>
                </div>
                <div className="bg-background/50 rounded-lg p-3">
                  <div className="text-xs text-muted-foreground mb-1">Physical Parameter</div>
                  <div className="font-semibold text-accent">UV Transmittance (UVT)</div>
                </div>
              </div>

              <div className="bg-background/50 rounded-lg p-4 space-y-2">
                <div className="text-xs font-medium text-muted-foreground uppercase tracking-wide">Key Functions</div>
                <ul className="text-sm space-y-1 text-muted-foreground">
                  <li className="flex items-center gap-2">
                    <span className="text-accent">•</span>
                    Real-time modeling of **Lamp Aging** effects on UV output
                  </li>
                  <li className="flex items-center gap-2">
                    <span className="text-accent">•</span>
                    Prediction of **Quartz Sleeve Fouling** and required cleaning frequency
                  </li>
                  <li className="flex items-center gap-2">
                    <span className="text-accent">•</span>
                    Dynamic calculation of **Pathogen Inactivation** based on flow and
                  </li>
                  <li className="flex items-center gap-2">
                    <span className="text-accent">•</span>
                    Interactive controls for **Lamp Power Output** and **Disinfection Channel Flow Rate**
                  </li>
                </ul>
              </div>
              <UVDisinfectionDigitalTwinDialog />
            </div>
          </Card>

          <div className="space-y-6">
            <ProcessSimulator
              title="UV Treatment Process"
              description="Optimize UV dose and contact time for bacterial and viral disinfection"
              parameters={uvParams}
              stage="tertiary"
              processType="uvTreatment"
            />
          </div>
        </div>

        {/* Advanced Oxidation - Hide on Print (Interactive) */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-12 print:hidden">
          <div className="space-y-6">
            <ProcessSimulator
              title="Advanced Oxidation Process (AOP)"
              description="Configure ozone, hydrogen peroxide, and catalytic oxidation for micropollutant degradation"
              parameters={advancedOxidationParams}
              stage="tertiary"
              processType="advancedOxidation"
            />
          </div>

          <Card className="glass-effect p-6 border-border/50 bg-gradient-to-br from-tertiary/5 to-accent/5">
            <div className="flex items-start justify-between mb-4">
              <div>
                <h3 className="text-lg font-semibold mb-2 text-tertiary">
                  🧪 Advanced Oxidation Process (AOP) Digital Twin
                </h3>
                <p className="text-sm text-muted-foreground">
                  Simulation of advanced chemical reactions to model the generation of **Hydroxyl Radicals.
                </p>
              </div>
            </div>

            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div className="bg-background/50 rounded-lg p-3">
                  <div className="text-xs text-muted-foreground mb-1">Key Oxidant</div>
                  <div className="font-semibold text-accent">Hydroxyl Radical </div>
                </div>
                <div className="bg-background/50 rounded-lg p-3">
                  <div className="text-xs text-muted-foreground mb-1">Target Action</div>
                  <div className="font-semibold text-accent">Mineralization & Degradation</div>
                </div>
              </div>

              <div className="bg-background/50 rounded-lg p-4 space-y-2">
                <div className="text-xs font-medium text-muted-foreground uppercase tracking-wide">Key Functions</div>
                <ul className="text-sm space-y-1 text-muted-foreground">
                  <li className="flex items-center gap-2">
                    <span className="text-accent">•</span>
                    Modeling of **Radical Scavenging** effects by natural organic matter
                  </li>
                  <li className="flex items-center gap-2">
                    <span className="text-accent">•</span>
                    Simulation of **Micropollutant Degradation** kinetics (e.g., pharmaceuticals)
                  </li>
                  <li className="flex items-center gap-2">
                    <span className="text-accent">•</span>
                    Optimization of **Reagent Dosing versus treatment time
                  </li>
                  <li className="flex items-center gap-2">
                    <span className="text-accent">•</span>
                    Interactive controls for **Ozone Contact Time**
                  </li>
                </ul>
              </div>
              <AOPDigitalTwinDialog />
            </div>
          </Card>
        </div>

        {/* RUN SIMULATION BUTTON - Hide on Print */}
        <div className="flex justify-center mb-12 print:hidden">
          <Button
            onClick={handleRunSimulation}
            className="bg-primary hover:bg-primary/90 text-lg px-8 py-6 rounded-xl shadow-lg hover:shadow-xl transition-all"
            disabled={isLoading}
          >
            {isLoading ? (
              <>
                <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                Running Tertiary Simulation...
              </>
            ) : (
              "Run AI Simulation"
            )}
          </Button>
        </div>
        {simulationResults && (
          <div className="mb-12 animate-in fade-in slide-in-from-bottom-4 duration-700">
            <Card className="glass-effect p-6 border-primary/20 bg-primary/5 print:bg-white print:border-gray-200 print:shadow-none print:break-inside-avoid">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-6 gap-4">
                <h3 className="text-xl font-bold flex items-center gap-2 text-primary print:text-black">
                  <Activity className="w-6 h-6 print:hidden" />
                  Tertiary Simulation Results
                </h3>

                <div className="flex gap-2 print:hidden">
                    <Button 
                        onClick={handleDownloadExcel} 
                        variant="outline" 
                        size="sm" 
                        className="gap-2 border-green-500/30 hover:bg-green-500/10 text-green-700 dark:text-green-400"
                    >
                        <FileSpreadsheet className="w-4 h-4" />
                        Export Excel
                    </Button>

                    <Button
                    onClick={handlePrintReport}
                    variant="outline"
                    size="sm"
                    className="gap-2 border-primary/30 hover:bg-primary/10"
                    >
                    <Printer className="w-4 h-4" />
                    Print / Save as PDF
                    </Button>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="bg-card/50 p-4 rounded-lg border border-border/50 print:bg-white print:border-gray-300">
                  <div className="text-sm text-muted-foreground mb-1">Final Turbidity</div>
                  <div className="text-2xl font-bold text-foreground print:text-black">
                    {simulationResults.outputs?.turbidity_final_NTU?.toFixed(2)} NTU
                  </div>
                  <div className="text-xs text-muted-foreground mt-1 flex items-center gap-1">
                    <Droplets className="w-3 h-3 text-blue-400 print:hidden" /> Polished Water
                  </div>
                </div>

                <div className="bg-card/50 p-4 rounded-lg border border-border/50 print:bg-white print:border-gray-300">
                  <div className="text-sm text-muted-foreground mb-1">Pathogen Removal</div>
                  <div className="text-2xl font-bold text-foreground print:text-black">
                    {simulationResults.outputs?.overall_pathogen_removal_pct?.toFixed(2)}%
                  </div>
                  <div className="text-xs text-muted-foreground mt-1 flex items-center gap-1">
                    <ShieldCheck className="w-3 h-3 text-green-500 print:hidden" /> Disinfection
                  </div>
                </div>

                <div className="bg-card/50 p-4 rounded-lg border border-border/50 print:bg-white print:border-gray-300">
                  <div className="text-sm text-muted-foreground mb-1">Total Energy</div>
                  <div className="text-2xl font-bold text-yellow-500 flex items-center gap-1 print:text-black">
                    {simulationResults.outputs?.tertiary_total_energy_kwh_day?.toFixed(1)}{" "}
                    <Zap className="w-4 h-4 print:hidden" />
                  </div>
                  <div className="text-xs text-muted-foreground mt-1">kWh / day</div>
                </div>

                <div className="bg-card/50 p-4 rounded-lg border border-border/50 print:bg-white print:border-gray-300">
                  <div className="text-sm text-muted-foreground mb-1">Final COD</div>
                  <div className="text-2xl font-bold text-secondary print:text-black">
                    {simulationResults.outputs?.COD_final_ter_mgL?.toFixed(1)}{" "}
                    <span className="text-sm font-normal">mg/L</span>
                  </div>
                  <div className="text-xs text-muted-foreground mt-1 flex items-center gap-1">
                    <TrendingDown className="w-3 h-3 print:hidden" /> Reduced
                  </div>
                </div>

                <div className="bg-card/50 p-4 rounded-lg border border-border/50 print:bg-white print:border-gray-300">
                  <div className="text-sm text-muted-foreground mb-1">Final BOD</div>
                  <div className="text-2xl font-bold text-secondary print:text-black">
                    {simulationResults.outputs?.BOD_final_ter_mgL?.toFixed(1)}{" "}
                    <span className="text-sm font-normal">mg/L</span>
                  </div>
                  <div className="text-xs text-muted-foreground mt-1">Effluent Quality</div>
                </div>
              </div>
            </Card>
          </div>
        )}

        {/* --- DYNAMIC RECOMMENDATIONS CARD --- */}
        {simulationResults && (
          <Card className="glass-effect p-8 border-border/50 border-accent/30 bg-accent/5 mb-12 print:border-gray-200 print:shadow-none print:break-inside-avoid">
            <h3 className="text-lg font-semibold mb-4 text-accent flex items-center gap-2 print:text-black">
              <Lightbulb className="w-5 h-5" />
              AI Optimization Recommendations
            </h3>

            {simulationResults?.recommendations ? (
              <div className="grid gap-6 md:grid-cols-2">
                {Object.entries(simulationResults.recommendations).map(([key, messages]: [string, any]) => (
                  <div key={key} className="space-y-2">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-2 print:text-gray-600">
                      <div className="h-1.5 w-1.5 rounded-full bg-accent/50 print:bg-gray-400"></div>
                      {key.replace(/_/g, " ")}
                    </h4>
                    <ul className="space-y-2 bg-card/30 p-3 rounded-lg border border-border/50 print:border-none print:p-0">
                      {Array.isArray(messages) && messages.length > 0 ? (
                        messages.map((msg: string, i: number) => (
                          <li key={i} className="flex gap-3 text-sm">
                            <span className="text-accent mt-0.5 font-bold print:text-black">→</span>
                            <span className="text-foreground/90 leading-relaxed print:text-black">{msg}</span>
                          </li>
                        ))
                      ) : (
                        <li className="text-sm text-muted-foreground italic pl-1">No specific recommendations.</li>
                      )}
                    </ul>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center p-6 text-muted-foreground">
                <p>Run the simulation to see AI-generated optimization strategies.</p>
              </div>
            )}
          </Card>
        )}
        {simulationResults && (
          <Card className="glass-effect p-6 border-dashed border-accent/60 bg-accent/5 mb-12 print:hidden">
            <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
              <div>
                <h3 className="text-lg font-semibold mb-1 flex items-center gap-2">
                  <Lightbulb className="w-5 h-5 text-accent" />
                  Further Optimization with AI Optimizer
                </h3>
                <p className="text-sm text-muted-foreground">
                  Use the current tertiary treatment configuration as a starting point and let the{" "}
                  <span className="font-medium">AI Optimizer</span> search for{" "}
                  <span className="font-medium">balanced / energy / efficiency</span> optimal settings.
                </p>
              </div>

              <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center">
                <select
                  value={optimizationMode}
                  onChange={(e) => setOptimizationMode(e.target.value as "balanced" | "energy" | "efficiency")}
                  className="text-sm rounded-md border border-border bg-background px-3 py-2 focus:outline-none focus:ring-2 focus:ring-accent"
                >
                  <option value="balanced">Balanced (default)</option>
                  <option value="energy">Energy Optimized</option>
                  <option value="efficiency">Max Efficiency</option>
                </select>

                <div className="flex gap-2">
                  <Button
                    onClick={handleOptimizeTertiary}
                    disabled={isOptimizing || !lastTertiaryPayload}
                    className="whitespace-nowrap"
                  >
                    {isOptimizing ? "Sending..." : "Send to AI Optimizer"}
                  </Button>

                  <Button asChild variant="outline" className="whitespace-nowrap">
                    <Link href="/ai-optimizer">Open AI Optimizer</Link>
                  </Button>
                </div>
              </div>
            </div>
          </Card>
        )}  

        {/* Navigation - Hide on Print */}
        <div className="flex justify-between mt-12 print:hidden">
          <Button asChild variant="outline" className="border-border hover:bg-card bg-transparent">
            <Link href="/biological-process">← Back to Biological Process</Link>
          </Button>
          <Button asChild className="bg-primary hover:bg-primary/90">
            <Link href="/ai-optimizer">Next: AI Optimizer →</Link>
          </Button>
        </div>
      </main>
    </div>
  )
}