"use client"

import { useState, useEffect } from "react"
import Link from "next/link"
import { Header } from "@/components/header"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { ProcessSimulator } from "@/components/process-simulator"
import { DataVisualization } from "@/components/data-visualization"
import { WaterQualityComparison } from "@/components/water-quality-comparison"
import { InfluentDialog } from "@/components/influent-dialog"
import { AdvancedSettingsDialog } from "@/components/advanced-settings-dialog"
import { SAMPLE_INPUT_DATA, TREATMENT_EFFICIENCY } from "@/lib/water-quality-data"
import { validateStage, runOptimization, autoGeneratePrimary } from "@/lib/api-client"

import { useRouter } from "next/navigation"

// PDF & Excel Generation Libraries
import jsPDF from "jspdf"
import autoTable from "jspdf-autotable"
import * as XLSX from "xlsx"

import {
  Loader2,
  Activity,
  TrendingDown,
  CheckCircle2,
  Leaf,
  Factory,
  Droplets,
  Info,
  ArrowRight,
  Lightbulb,
  FileDown,
  FileSpreadsheet, // Added for Excel Icon
  Wand2,
  SlidersHorizontal,
  RefreshCw,
  X,
  Server,
  Globe,
  Database
} from "lucide-react"

import { ScreeningDigitalTwinDialog } from "@/components/screening-digital-twin-dialog"
import { GritDigitalTwinDialog } from "@/components/grit-removal-digital-twin"
import { SedimentationDigitalTwinDialog } from "@/components/sedimentation-digital-twin-dialog"
import { FlotationDigitalTwinDialog } from "@/components/flotation-digital-twin-dialog"
import { toast } from "sonner"
import { Label } from "@/components/ui/label"
import { Switch } from "@/components/ui/switch"

export default function PrimaryTreatmentPage() {
  const router = useRouter()

  const [isLoading, setIsLoading] = useState(false)
  const [simulationResults, setSimulationResults] = useState<any>(null)

  // --- API Fetching State ---
  // Initialize as empty string. Empty now means "Use Default Backend Sensor"
  const [apiUrl, setApiUrl] = useState("")
  const [isFetching, setIsFetching] = useState(false)

  // --- 1. State for Charts (initially empty or default) ---
  const [screeningData, setScreeningData] = useState([
    { time: "0h", efficiency: 45, debris: 100 },
    { time: "2h", efficiency: 60, debris: 75 },
    { time: "4h", efficiency: 75, debris: 45 },
    { time: "6h", efficiency: 88, debris: 22 },
  ])

  const [sedimentationData, setSedimentationData] = useState([
    { time: "0h", TSS: 800, efficiency: 0 },
    { time: "4h", TSS: 600, efficiency: 25 },
    { time: "8h", TSS: 250, efficiency: 69 },
    { time: "12h", TSS: 100, efficiency: 87 },
  ])

  const [gritRemovalData, setGritRemovalData] = useState([
    { time: "0s", grit: 100, efficiency: 0 },
    { time: "30s", grit: 65, efficiency: 35 },
    { time: "60s", grit: 25, efficiency: 75 },
    { time: "90s", grit: 5, efficiency: 95 },
  ])

  // --- 2. State for Input Parameters ---
  const [gritRemovalParams, setGritRemovalParams] = useState([
    { name: "Channel Velocity (m/s)", value: 0.25, min: 0.15, max: 0.35, unit: "m/s" },
    { name: "Detention Time (s)", value: 60, min: 30, max: 90, unit: "s" },
    { name: "Chamber Depth (m)", value: 1.2, min: 0.9, max: 1.5, unit: "m" },
  ])

  const [screeningParams, setScreeningParams] = useState([
    { name: "Screen Size (mm)", value: 5, min: 1, max: 10, unit: "mm" },
    { name: "Flow Rate (m³/h)", value: 50, min: 10, max: 200, unit: "m³/h" },
    { name: "Screen Angle (°)", value: 30, min: 15, max: 60, unit: "°" },
    {name:"Influent Solids (PPM)",value:400,min:100,max:3000,unit:"PPM"},
  ])

  const [sedimentationParams, setSedimentationParams] = useState([
    { name: "Tank Depth (m)", value: 3.5, min: 2, max: 6, unit: "m" },
    { name: "Residence Time (h)", value: 2.5, min: 1, max: 6, unit: "h" },
    { name: "Clarifier Speed (RPM)", value: 3, min: 0.5, max: 10, unit: "RPM" },
  ])

  const [flotationParams, setFlotationParams] = useState([
    { name: "Air Release Pressure (bar)", value: 5, min: 2, max: 10, unit: "bar" },
    { name: "Recycle Ratio (%)", value: 8, min: 5, max: 15, unit: "%" },
    { name: "Bubble Size (μm)", value: 75, min: 30, max: 150, unit: "μm" },
  ])

  const [inputWaterQuality, setInputWaterQuality] = useState({
  ...SAMPLE_INPUT_DATA,
  temp_C: 20,
  Q_in_mld: 50,       // for Flow Rate field in dialog
  TSS_in_mgL: 250,    // default influent TSS
})


  // --- 3. Auto/Manual Mode State ---
  const [inputMode, setInputMode] = useState<"manual" | "automatic">("manual");
  const [isAutoGenerating, setIsAutoGenerating] = useState(false);

  const [afterPrimaryTreatment, setAfterPrimaryTreatment] = useState({
    turbidity: SAMPLE_INPUT_DATA.turbidity * (1 - TREATMENT_EFFICIENCY.primary.turbidity / 100),
    pH: SAMPLE_INPUT_DATA.pH,
    TDS: SAMPLE_INPUT_DATA.TDS * (1 - TREATMENT_EFFICIENCY.primary.TDS / 100),
    COD: SAMPLE_INPUT_DATA.COD * (1 - TREATMENT_EFFICIENCY.primary.COD / 100),
    BOD: SAMPLE_INPUT_DATA.BOD * (1 - TREATMENT_EFFICIENCY.primary.BOD / 100),
    nitrates: SAMPLE_INPUT_DATA.nitrates,
    hardness: SAMPLE_INPUT_DATA.hardness,
    heavyMetals: SAMPLE_INPUT_DATA.heavyMetals,
  })

  // --- AI Optimizer wiring (Primary) ---
  const [lastPrimaryPayload, setLastPrimaryPayload] = useState<any | null>(null)
  const [optimizationMode, setOptimizationMode] = useState<"balanced" | "energy" | "efficiency">("balanced")
  const [isOptimizing, setIsOptimizing] = useState(false)

  // --- Target Reuse State ---
  const [targetReuse, setTargetReuse] = useState<"agriculture" | "industrial" | "potable" | null>(null)
  const [processRecommendation, setProcessRecommendation] = useState<{
    level: string;
    details: string;
    nextStage: string;
  } | null>(null)

  const applyCandidateToState = (candidate: any) => {
  console.log("applyCandidateToState received candidate:", candidate);

  // Some optimizers nest differently: { inputs: {...}, outputs: {...} }
  // Make sure we always end up with the plain inputs object.
  const inputs =
    candidate.inputs ||
    candidate.input ||
    candidate.config ||
    candidate; // fallback

  console.log("Resolved optimizer inputs:", inputs);

    // Screening
    setScreeningParams(prev => prev.map(p => {
        if (p.name.includes("Screen Size") && inputs.bar_spacing_mm) return { ...p, value: inputs.bar_spacing_mm };
        if (p.name.includes("Screen Angle") && inputs.screen_angle_deg) return { ...p, value: inputs.screen_angle_deg };
        return p;
    }));

    // Grit
    setGritRemovalParams(prev => prev.map(p => {
        if (p.name.includes("Channel Velocity") && inputs.approach_velocity_ms) return { ...p, value: inputs.approach_velocity_ms };
        if (p.name.includes("Detention Time") && inputs.detention_time_s) return { ...p, value: inputs.detention_time_s };
        if (p.name.includes("Chamber Depth") && inputs.water_depth_m) return { ...p, value: inputs.water_depth_m };
        return p;
    }));

    // Sedimentation
    setSedimentationParams(prev => prev.map(p => {
        if (p.name.includes("Tank Depth") && inputs.side_water_depth_m) return { ...p, value: inputs.side_water_depth_m };
        if (p.name.includes("Residence Time") && inputs.HRT_h) return { ...p, value: inputs.HRT_h };
        if (p.name.includes("Clarifier Speed") && inputs.sludge_withdrawal_rate_m3h) return { ...p, value: inputs.sludge_withdrawal_rate_m3h };
        return p;
    }));

    // Flotation
    setFlotationParams(prev => prev.map(p => {
        if (p.name.includes("Air Release") && inputs.air_release_pressure_bar) return { ...p, value: inputs.air_release_pressure_bar };
        if (p.name.includes("Recycle Ratio") && inputs.recycle_ratio_pct) return { ...p, value: inputs.recycle_ratio_pct };
        if (p.name.includes("Bubble Size") && inputs.bubble_diameter_um) return { ...p, value: inputs.bubble_diameter_um };
        return p;
    }));
  };

  // --- NEW: Check for Applied Configuration on Mount ---
  useEffect(() => {
    if (typeof window !== "undefined") {
        const appliedConfig = localStorage.getItem("applied_optimization_candidate");
        if (appliedConfig) {
            try {
                const candidate = JSON.parse(appliedConfig);
                applyCandidateToState(candidate);
               
                // Switch UI to Automatic Mode to show it's optimized
                setInputMode("automatic");
               
                toast.success("Optimization Applied!", {
                    description: "System parameters have been updated from the AI Optimizer."
                });
               
                // Clear it so it doesn't re-apply on reload if user changes things
                localStorage.removeItem("applied_optimization_candidate");
            } catch (e) {
                console.error("Failed to parse applied configuration", e);
            }
        }
    }
  }, []);

  // --- API FETCH HANDLER (FIXED FOR PROXY) ---
    const handleFetchFromAPI = async () => {
    // 1. Determine URL to validate (if user provided one)
    let validatedUrl = "";
   
    // Only validate if user typed something
    if (apiUrl && apiUrl.trim() !== "") {
        if (apiUrl.includes("<your-render-url>")) {
            toast.error("Invalid URL", { description: "Please replace the placeholder with a valid URL or leave empty for default." });
            return;
        }
       
        try {
            const urlObj = new URL(apiUrl);
            validatedUrl = urlObj.toString();
        } catch (e) {
            toast.error("Invalid URL format", { description: "Please enter a valid URL or leave empty to use the default sensor." });
            return;
        }
    }

    setIsFetching(true);

    try {
      // We call OUR backend proxy.
      // If user provided a URL, pass it as 'source_url'.
      // If not, backend defaults to https://api-influent.onrender.com/influent
     
      const backendBaseUrl =
  process.env.NEXT_PUBLIC_API_BASE_URL || "http://127.0.0.1:8000";


      let proxyUrl = `${backendBaseUrl}/api/influent`;
     
      // If user provided a specific sensor URL, append it
      if (validatedUrl) {
          // Remove trailing slash to be clean
          const sanitizedUrl = validatedUrl.replace(/\/$/, "");
          proxyUrl += `?source_url=${encodeURIComponent(sanitizedUrl)}`;
      }

      const response = await fetch(proxyUrl, {
        method: "GET",
      });

      if (!response.ok) {
        throw new Error(`API Error: ${response.status} ${response.statusText}`);
      }

      const data = await response.json();
      console.log("Fetched Influent Data (via proxy):", data);
      // --- UPDATE ONLY FLOW RATE (flow_m3_h) ---
if (data.flow_m3_h !== undefined && data.flow_m3_h !== null) {
  const flow = Number(data.flow_m3_h);

  // Update screening slider
  setScreeningParams(prev =>
    prev.map(p =>
      p.name.includes("Flow Rate")
        ? { ...p, value: flow }
        : p
    )
  );

  // Update influent dialog value
  setInputWaterQuality(prev => ({
    ...prev,
    Q_in_mld: flow,   // (Q_in_mld is used as m³/hr input in dialog)
  }));

  console.log("Flow rate updated (from sensor):", flow);
}


      // Map API Response to inputWaterQuality
      // Note: Backend now normalizes some keys (e.g. pH vs ph), but we check both for safety
      setInputWaterQuality((prev) => ({
  ...prev,
  // core chemistry
  pH: Number(data.ph || data.pH || prev.pH),
  BOD: Number(data.bod || data.BOD || data.BOD5_in_mgL || prev.BOD),
  COD: Number(data.cod || data.COD || data.COD_in_mgL || prev.COD),
  TDS: Number(data.tds || data.TDS || data.TDS_in_mgL || prev.TDS),
  nitrates: Number(data.tn || data.TN || data.nitrates || prev.nitrates),
  turbidity: Number(data.turbidity || data.turbidity_in_NTU || prev.turbidity),
  hardness: Number(data.hardness || data.hardness_in_mgL || prev.hardness),
 

  // NEW: temperature if sensor provides it
  temp_C: Number(
  data.temp_C ??
  data.temperature ??
  data.temp ??
  prev.temp_C ??
  20
),


  // NEW: TSS (mg/L) if sensor provides it
  TSS_in_mgL: Number(
  data.tss ??
  data.TSS ??
  data.TSS_in_mgL ??
  prev.TSS_in_mgL ??
  250
),


  // NEW: Flow Rate for the dialog (we’ll store it in the same field used there)
  Q_in_mld: (() => {
    // use the same flowM3h we compute below for the screening slider
    if (data.Q_in_mld) {
      // if backend normalized MLD, convert to m³/h for UI
      return (Number(data.Q_in_mld) * 1000) / 24;
    }
    if (data.flowRate || data.flow_rate) {
      const flowRaw = Number(data.flowRate || data.flow_rate); // assume m³/day
      return flowRaw / 24; // m³/h
    }
    return prev.Q_in_mld ?? 50;
  })(),
}));


      // Map Flow Rate to Screening Params if available
      if (data.flowRate || data.flow_rate || data.Q_in_mld) {
         // Logic: Sensor usually gives m3/day or MLD.
         // Backend normalization might return Q_in_mld.
         
         let flowM3h = 0;
         if (data.Q_in_mld) {
             // MLD -> m3/h: (MLD * 1,000,000 L/d) / (1000 L/m3) / 24h = MLD * 1000 / 24
             flowM3h = (Number(data.Q_in_mld) * 1000) / 24;
         } else {
             // Raw sensor value usually m3/day
             const flowRaw = Number(data.flowRate || data.flow_rate);
             flowM3h = flowRaw / 24;
         }

        setScreeningParams((prev) =>
          prev.map((p) =>
            p.name.includes("Flow Rate")
              ? { ...p, value: parseFloat(flowM3h.toFixed(1)) }
              : p
          )
        );

        // 🔥 IMPORTANT: also update the influent state used by InfluentDialog
        setInputWaterQuality((prev) => ({
          ...prev,
          Q_in_mld: parseFloat(flowM3h.toFixed(1)), // Flow Rate (m³/h) in dialog
        }));
      }
     
      if (data.tss || data.TSS || data.TSS_in_mgL) {
          const tssVal = Number(data.tss || data.TSS || data.TSS_in_mgL);
          setScreeningParams((prev) =>
            prev.map((p) =>
              p.name.includes("Influent Solids")
                ? { ...p, value: tssVal }
                : p
            )
          );
      }

      toast.success("Data successfully synced", {
        description: validatedUrl ? "Fetched from custom URL." : "Fetched from default sensor source.",
      });
    } catch (error: any) {
      console.error("Fetch error:", error);
      toast.error("Failed to fetch data", {
        description: error.message || "Could not connect to the influent API endpoint.",
      });
    } finally {
      setIsFetching(false);
    }
  };


  // --- Logic to generate Recommendation based on Inputs ---
  const generateRecommendation = (influent: any, target: string) => {
    let level = "";
    let details = "";
    let nextStage = "/biological-process";

    const bod = parseFloat(influent.BOD5_in_mgL) || influent.BOD || 200;

    if (target === "agriculture") {
      if (bod > 30) {
        level = "Biological Treatment Required";
        details = `⚠️ Influent BOD is high (**${bod} mg/L**) for direct Agricultural reuse. You must proceed to **Biological Treatment** to reduce organics below 30 mg/L.`;
      } else {
        level = "Primary Treatment Sufficient";
        details = "✅ Influent quality is relatively good. Primary + basic filtration may be sufficient for restricted irrigation.";
      }
      nextStage = "/biological-process";
    }
    else if (target === "industrial") {
      level = "Tertiary Treatment (Filtration)";
      details = "Industrial applications (cooling towers/boilers) require very low turbidity. After Primary and Biological treatment, you **must apply Tertiary Filtration**.";
      nextStage = "/tertiary-systems";
    }
    else if (target === "potable") {
      level = "Advanced Tertiary (AOP + UV)";
      details = "Potable reuse requires the highest standard. You must complete Primary → Biological → **Tertiary (Membrane + Advanced Oxidation)** to remove all micropollutants.";
      nextStage = "/tertiary-systems";
    }

    setProcessRecommendation({ level, details, nextStage });
  }

  // Trigger recommendation update when influent or reuse changes
  useEffect(() => {
    if (targetReuse) {
      generateRecommendation(inputWaterQuality, targetReuse);
    }
  }, [inputWaterQuality, targetReuse])


  // --- Helper to get value from params array ---
  const getValue = (params: any[], namePart: string) => {
    const param = params.find(p => p.name.includes(namePart))
    return param ? param.value : 0
  }

  // --- 4. Main Simulation Handler ---
  const handleRunSimulation = async () => {
    setIsLoading(true)
    setSimulationResults(null)

    try {
      // 1. Calculate realistic Dimensions based on Flow
      const flowRateMLD = getValue(screeningParams, "Flow Rate"); // Make sure this is interpretted as MLD or m3/h appropriately
     
      const Q_val = getValue(screeningParams, "Flow Rate");
      // If slider is m3/h, we convert to MLD for the backend field Q_in_mld
      const Q_mld = (Q_val * 24) / 1000;

      // 2. Dynamic Tank Sizing
      const calculatedArea = (Q_val) / 1.5;
     
      // Ensure sensible min/max
      const tankArea = Math.max(50, Math.min(calculatedArea, 2000));

      // Construct payload matching PrimaryInput in main.py
      const payload = {
        // Influent Data
        Q_in_mld: Q_mld > 0.1 ? Q_mld : 15.0, // Fallback if conversion fails
        temp_C: 18.5,
        pH: inputWaterQuality.pH,
        TDS_in_mgL: inputWaterQuality.TDS, // Fixed typo lowercase
        TSS_in_mgL: 350.0,
        BOD5_in_mgL: inputWaterQuality.BOD,
        COD_in_mgL: inputWaterQuality.COD,

        // Detailed Influent Params
        tds_influent: inputWaterQuality.TDS,
        turbidity: inputWaterQuality.turbidity,
        nitrates: inputWaterQuality.nitrates,
        hardness: inputWaterQuality.hardness,

        // Process Params
        bar_spacing_mm: getValue(screeningParams, "Screen Size"),
        screen_angle_deg: getValue(screeningParams, "Screen Angle"),

        approach_velocity_ms: getValue(gritRemovalParams, "Channel Velocity"),
        detention_time_s: getValue(gritRemovalParams, "Detention Time"),
        water_depth_m: getValue(gritRemovalParams, "Chamber Depth"),

        // DYNAMIC CALCULATION: Prevent hydraulic overload
        tank_surface_area_m2: tankArea,
       
        side_water_depth_m: getValue(sedimentationParams, "Tank Depth"),
        HRT_h: getValue(sedimentationParams, "Residence Time"),
        sludge_withdrawal_rate_m3h: getValue(sedimentationParams, "Clarifier Speed"),

        air_release_pressure_bar: getValue(flotationParams, "Air Release Pressure"),
        recycle_ratio_pct: getValue(flotationParams, "Recycle Ratio"),
        bubble_diameter_um: getValue(flotationParams, "Bubble Size"),
      }
      setLastPrimaryPayload(payload)

      console.log("Sending payload:", payload)

      const result = await validateStage('primary', payload)

      if (result.status === "success") {
        console.log("Backend Result:", result.data)

        // Merge ML outputs + recommendations
        const outputs = {
          ...(result.data?.outputs || {}),
          recommendations: result.data?.recommendations || null,
        }

        setSimulationResults(outputs)

        // --- Update UI charts ---
        if (outputs.screen_TSS_removal_eff_pct) {
          const eff = outputs.screen_TSS_removal_eff_pct
          setScreeningData([
            { time: "0h", efficiency: 0, debris: 100 },
            { time: "2h", efficiency: eff * 0.6, debris: 100 - (eff * 0.6) },
            { time: "4h", efficiency: eff * 0.9, debris: 100 - (eff * 0.9) },
            { time: "6h", efficiency: eff, debris: 100 - eff },
          ])
        }

        if (outputs.grit_removal_eff_pct) {
          const eff = outputs.grit_removal_eff_pct
          setGritRemovalData([
            { time: "0s", grit: 100, efficiency: 0 },
            { time: "30s", grit: 100 - (eff * 0.6), efficiency: eff * 0.6 },
            { time: "60s", grit: 100 - (eff * 0.9), efficiency: eff * 0.9 },
            { time: "90s", grit: 100 - eff, efficiency: eff },
          ])
        }

        if (outputs.sed_TSS_removal_eff_pct) {
          const eff = outputs.sed_TSS_removal_eff_pct
          const initialTSS = 350
          setSedimentationData([
            { time: "0h", TSS: initialTSS, efficiency: 0 },
            { time: "4h", TSS: initialTSS * (1 - (eff * 0.4 / 100)), efficiency: eff * 0.4 },
            { time: "8h", TSS: initialTSS * (1 - (eff * 0.8 / 100)), efficiency: eff * 0.8 },
            { time: "12h", TSS: initialTSS * (1 - (eff / 100)), efficiency: eff },
          ])
        }

        // Calculate reduction ratio based on TSS
        const tssReductionRatio = outputs.TSS_final_mgL
          ? (outputs.TSS_final_mgL / payload.TSS_in_mgL)
          : (1 - (outputs.sed_TSS_removal_eff_pct / 100) || 0.4);

        setAfterPrimaryTreatment(prev => ({
          ...prev,
          BOD: outputs.BOD5_final_mgL || (inputWaterQuality.BOD * 0.7),
          COD: outputs.COD_final_mgL || (inputWaterQuality.COD * 0.7),
          turbidity: inputWaterQuality.turbidity * tssReductionRatio,
          TDS: inputWaterQuality.TDS * 0.95
        }))

        toast.success("Simulation completed successfully! Data updated.")

      } else {
        alert(`Simulation Error: ${result.message}`);
      }

    } catch (error) {
      console.error("Simulation failed:", error)
      toast.error("Failed to connect to simulation server.")
    } finally {
      setIsLoading(false)
    }
  }

  // --- AUTOMATIC OPTIMIZATION HANDLER ---
const handleAutoGenerate = async () => {
  setIsAutoGenerating(true);
  toast.info("Connecting to AI Engine...", {
    description: "Sending your influent data and retrieving optimized system parameters.",
  });

  try {
    // 1. Prepare influent payload for backend
    const influentPayload = {
      pH: inputWaterQuality.pH,
      TDS: inputWaterQuality.TDS,
      BOD: inputWaterQuality.BOD,
      COD: inputWaterQuality.COD,
      turbidity: inputWaterQuality.turbidity,
      nitrates: inputWaterQuality.nitrates,
      hardness: inputWaterQuality.hardness,
    };

    const optimizeResult = await autoGeneratePrimary(influentPayload);
    console.log("Auto-generate raw response:", optimizeResult);

    if (optimizeResult.status !== "success" || !optimizeResult.data) {
      toast.error(optimizeResult.message || "AI Auto-generation failed. Please try manual mode.");
      return;
    }

    // 2. Normalize candidates from different possible shapes
    let data = optimizeResult.data;
    let candidates: any[] = [];

    if (Array.isArray(data)) {
      candidates = data;
    } else if (Array.isArray(data.candidates)) {
      candidates = data.candidates;
    } else if (data.data && Array.isArray(data.data.candidates)) {
      candidates = data.data.candidates;
    }

    console.log("Normalized candidates list:", candidates);

    if (!candidates.length) {
      toast.error("AI did not return any viable configuration. Try adjusting influent values.");
      return;
    }

    const bestCandidate = candidates[0];
    console.log("Selected best candidate:", bestCandidate);

    // 3. Apply to sliders
    applyCandidateToState(bestCandidate);
    setInputMode("automatic");

    toast.success("System Optimized!", {
      description: "AI has updated screening, grit, sedimentation and flotation parameters.",
    });
  } catch (error) {
    console.error("Auto generation error", error);
    toast.error("Failed to connect to AI engine.");
  } finally {
    setIsAutoGenerating(false);
  }
};


  // Switch handler
  const toggleInputMode = (mode: "manual" | "automatic") => {
      setInputMode(mode);
      if (mode === "automatic") {
          toast.info("Automatic Mode Active", { description: "Please enter/upload your influent data, then click 'Auto-Optimize System'." });
      } else {
          toast.info("Switched to Manual Mode", { description: "You can now adjust all system parameters freely." });
      }
  };


  // --- 5. Optimization Handler (UPDATED: Handle 0 Solutions) ---
  const handleOptimizePrimary = async () => {
    if (!lastPrimaryPayload) {
      toast.error("Run the primary AI simulation first so we can capture the current configuration.")
      return
    }

    setIsOptimizing(true)
    try {
      // Map to the expected current_config structure for primary_optimize
      const current_config = {
        Q_in_mld: lastPrimaryPayload.Q_in_mld,
        temp_C: lastPrimaryPayload.temp_C,
        pH: lastPrimaryPayload.pH,
        TDS_in_mgL: lastPrimaryPayload.TDS_in_mgL,
        TSS_in_mgL: lastPrimaryPayload.TSS_in_mgL,
        BOD5_in_mgL: lastPrimaryPayload.BOD5_in_mgL,
        COD_in_mgL: lastPrimaryPayload.COD_in_mgL,
        oil_grease_in_mgL: 15.0,
        peak_factor: 2.5,
        screen_type: 1,
        bar_spacing_mm: lastPrimaryPayload.bar_spacing_mm,
        approach_velocity_ms: lastPrimaryPayload.approach_velocity_ms,
        screen_angle_deg: lastPrimaryPayload.screen_angle_deg,
        open_area_fraction: 0.65,
        num_screens: 2,
        grit_type: 1,
        chamber_length_m: 12.0,
        chamber_width_m: 3.0,
        water_depth_m: lastPrimaryPayload.water_depth_m,
        inlet_velocity_ms: lastPrimaryPayload.approach_velocity_ms,
        detention_time_s: lastPrimaryPayload.detention_time_s,
        air_flow_m3h_per_m: 10.0,
        clarifier_type: 1,
        tank_surface_area_m2: lastPrimaryPayload.tank_surface_area_m2,
        side_water_depth_m: lastPrimaryPayload.side_water_depth_m,
        weir_length_m: 60.0,
        sludge_withdrawal_rate_m3h: lastPrimaryPayload.sludge_withdrawal_rate_m3h,
        HRT_h: lastPrimaryPayload.HRT_h,
        surface_loading_rate_m3m2h: 1.5,
        weir_loading_m3mh: 10.0,
        recycle_ratio_pct: lastPrimaryPayload.recycle_ratio_pct,
        air_release_pressure_bar: lastPrimaryPayload.air_release_pressure_bar,
        saturator_retention_time_min: 2.0,
        coagulant_dose_mgL: 40.0,
        polymer_dose_mgL: 2.0,
        bubble_diameter_um: lastPrimaryPayload.bubble_diameter_um,
      }

      const optimizePayload = {
        request_json: {
          mode: optimizationMode,
          n_samples: 80,
          top_k: 3,
          current_config,
        },
      };

      const optimizeResult = await runOptimization(
        "primary",
        current_config,
        optimizationMode
      );

      // --- CRITICAL CHECK: Verify Candidates Exist ---
      if (optimizeResult.status === "success" && optimizeResult.data) {
       
        // Handle wrapper vs direct candidates
        let candidates = optimizeResult.data.candidates || optimizeResult.data;
        // In case candidates is wrapped in another 'data' key
        if(optimizeResult.data.data && optimizeResult.data.data.candidates) {
            candidates = optimizeResult.data.data.candidates;
        }

        if (Array.isArray(candidates) && candidates.length > 0) {
            // SUCCESS CASE
            if (typeof window !== "undefined") {
                // 1. SET THE SOURCE FLAG TO PRIMARY (Crucial Fix)
                localStorage.setItem("optimization_source", "primary");

                localStorage.setItem("primary_optimize_result", JSON.stringify(optimizeResult.data));
                localStorage.setItem("primary_optimize_request", JSON.stringify(optimizePayload));
               
                toast.success(`Found ${candidates.length} optimized configurations! Redirecting...`);
               
                setTimeout(() => {
                    router.push("/ai-optimizer")
                }, 500);
            }
        } else {
            // FAILURE CASE: API success, but 0 solutions
            console.warn("Optimizer returned 0 candidates:", optimizeResult.data);
            toast.error(
                "AI could not find feasible configurations. Try adjusting your input parameters (e.g., flow rate, dosing) to be more realistic.",
                { duration: 5000 }
            );
        }
      } else {
        console.error("Optimization result status:", optimizeResult.status);
        toast.error(optimizeResult.message || "Failed to run primary optimization.");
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
        // Prepare Data for Excel
        const wb = XLSX.utils.book_new();

        // Data Arrays for Sheet Construction
        const wsData = [
            ["Primary Treatment Simulation Report"],
            ["Generated on:", new Date().toLocaleString()],
            ["Reuse Target:", targetReuse ? targetReuse.charAt(0).toUpperCase() + targetReuse.slice(1) : "Not Specified"],
            [], // Empty Row for spacing

            // --- Section 1: Influent Inputs ---
            ["1. INFLUENT WATER QUALITY (INPUTS)"],
            ["Parameter", "Value", "Unit"],
            ["pH", inputWaterQuality.pH, "-"],
            ["BOD", inputWaterQuality.BOD, "mg/L"],
            ["COD", inputWaterQuality.COD, "mg/L"],
            ["TSS", "350 (est)", "mg/L"],
            ["Turbidity", inputWaterQuality.turbidity, "NTU"],
            ["TDS", inputWaterQuality.TDS, "mg/L"],
            ["Nitrates", inputWaterQuality.nitrates, "mg/L"],
            ["Hardness", inputWaterQuality.hardness, "mg/L"],
            [],

            // --- Section 2: Configuration ---
            ["2. OPERATIONAL CONFIGURATION"],
            ["Process Stage", "Parameter", "Configured Value"],
            // Screening
            ...screeningParams.map(p => ["Screening", p.name, `${p.value} ${p.unit}`]),
            // Grit
            ...gritRemovalParams.map(p => ["Grit Removal", p.name, `${p.value} ${p.unit}`]),
            // Sedimentation
            ...sedimentationParams.map(p => ["Sedimentation", p.name, `${p.value} ${p.unit}`]),
            // Flotation
            ...flotationParams.map(p => ["Flotation", p.name, `${p.value} ${p.unit}`]),
            [],

            // --- Section 3: Results ---
            ["3. SIMULATION RESULTS (OUTPUTS)"],
            ["Metric", "Value"],
            ["Screening Efficiency (TSS Removal)", `${simulationResults.screen_TSS_removal_eff_pct?.toFixed(2)}%`],
            ["Grit Removal Efficiency", `${simulationResults.grit_removal_eff_pct?.toFixed(2)}%`],
            ["Sedimentation TSS Removal", `${simulationResults.sed_TSS_removal_eff_pct?.toFixed(2)}%`],
            ["DAF Efficiency", `${simulationResults.daf_TSS_removal_eff_pct?.toFixed(2)}%`],
            ["Final BOD", `${simulationResults.BOD5_final_mgL?.toFixed(2)} mg/L`],
            ["Final COD", `${simulationResults.COD_final_mgL?.toFixed(2)} mg/L`],
            ["Final TSS", `${simulationResults.TSS_final_mgL?.toFixed(2)} mg/L`],
            [],

            // --- Section 4: Recommendations ---
            ["4. AI RECOMMENDATIONS"],
            ["Type", "Message"],
        ];

        // Process Recommendations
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

        // Create Sheet and Add to Workbook
        const ws = XLSX.utils.aoa_to_sheet(wsData);

        // Optional: Simple Column Width Adjustments
        ws['!cols'] = [{ wch: 30 }, { wch: 40 }, { wch: 20 }];

        XLSX.utils.book_append_sheet(wb, ws, "Simulation Report");

        // Download File
        XLSX.writeFile(wb, `primary_treatment_report_${Date.now()}.xlsx`);
        toast.success("Excel report downloaded successfully");

    } catch (error) {
        console.error("Excel Generation Error:", error);
        toast.error("Failed to generate Excel file");
    }
  };

  // --- PDF Download Handler ---
  const handleDownloadPDF = () => {
    if (!simulationResults) {
        toast.error("Please run the simulation first.");
        return;
    }

    try {
        const doc = new jsPDF();
        const pageWidth = doc.internal.pageSize.getWidth();
       
        // 1. Title
        doc.setFontSize(22);
        doc.setTextColor(40, 40, 40);
        doc.text("Primary Treatment Simulation Report", 14, 20);
       
        // 2. Metadata
        doc.setFontSize(10);
        doc.setTextColor(100, 100, 100);
        doc.text(`Generated on: ${new Date().toLocaleString()}`, 14, 28);
        doc.text(`Reuse Target: ${targetReuse ? targetReuse.charAt(0).toUpperCase() + targetReuse.slice(1) : "Not Specified"}`, 14, 33);

        // 3. Section: Influent Water Quality
        doc.setFontSize(14);
        doc.setTextColor(0, 50, 150); // Primary Blue
        doc.text("1. Influent Water Quality (Inputs)", 14, 45);

        const influentData = [
            ["pH", inputWaterQuality.pH, "-"],
            ["BOD", inputWaterQuality.BOD, "mg/L"],
            ["COD", inputWaterQuality.COD, "mg/L"],
            ["TSS", "350 (est)", "mg/L"],
            ["Turbidity", inputWaterQuality.turbidity, "NTU"],
            ["TDS", inputWaterQuality.TDS, "mg/L"],
        ];

        autoTable(doc, {
            head: [['Parameter', 'Value', 'Unit']],
            body: influentData,
            startY: 50,
            theme: 'striped',
            headStyles: { fillColor: [66, 133, 244] },
            margin: { left: 14 }
        });

        // 4. Section: Operational Parameters (Config)
        let finalY = (doc as any).lastAutoTable.finalY + 15;
        doc.setFontSize(14);
        doc.setTextColor(0, 50, 150);
        doc.text("2. Operational Configuration", 14, finalY);

        const configRows = [
            // Screening
            ...screeningParams.map(p => ["Screening", p.name, `${p.value} ${p.unit}`]),
            // Grit
            ...gritRemovalParams.map(p => ["Grit Removal", p.name, `${p.value} ${p.unit}`]),
            // Sedimentation
            ...sedimentationParams.map(p => ["Sedimentation", p.name, `${p.value} ${p.unit}`]),
            // Flotation
            ...flotationParams.map(p => ["Flotation", p.name, `${p.value} ${p.unit}`]),
        ];

        autoTable(doc, {
            head: [['Process Stage', 'Parameter', 'Configured Value']],
            body: configRows,
            startY: finalY + 5,
            theme: 'grid',
            headStyles: { fillColor: [40, 40, 40] },
            columnStyles: { 0: { fontStyle: 'bold' } },
        });

        // 5. Section: Simulation Results
        finalY = (doc as any).lastAutoTable.finalY + 15;
       
        // Check for page break
        if (finalY > 250) {
            doc.addPage();
            finalY = 20;
        }

        doc.setFontSize(14);
        doc.setTextColor(0, 150, 50); // Success Green
        doc.text("3. Simulation Results (Outputs)", 14, finalY);

        const resultsData = [
            ["Screening Efficiency (TSS Removal)", `${simulationResults.screen_TSS_removal_eff_pct?.toFixed(2)}%`],
            ["Grit Removal Efficiency", `${simulationResults.grit_removal_eff_pct?.toFixed(2)}%`],
            ["Sedimentation TSS Removal", `${simulationResults.sed_TSS_removal_eff_pct?.toFixed(2)}%`],
            ["DAF Efficiency", `${simulationResults.daf_TSS_removal_eff_pct?.toFixed(2)}%`],
            ["Final BOD", `${simulationResults.BOD5_final_mgL?.toFixed(2)} mg/L`],
            ["Final COD", `${simulationResults.COD_final_mgL?.toFixed(2)} mg/L`],
            ["Final TSS", `${simulationResults.TSS_final_mgL?.toFixed(2)} mg/L`],
        ];

        autoTable(doc, {
            head: [['Metric', 'Result']],
            body: resultsData,
            startY: finalY + 5,
            theme: 'striped',
            headStyles: { fillColor: [34, 197, 94] }, // Green
        });

        // 6. Recommendations
        finalY = (doc as any).lastAutoTable.finalY + 15;
         if (finalY > 230) {
            doc.addPage();
            finalY = 20;
        }

        doc.setFontSize(14);
        doc.setTextColor(200, 100, 0); // Orange
        doc.text("4. AI Recommendations", 14, finalY);

        let recommendationText: any[] = [];
        if (simulationResults.recommendations) {
            Object.entries(simulationResults.recommendations).forEach(([key, msgs]: [string, any]) => {
                if (Array.isArray(msgs)) {
                    msgs.forEach(msg => {
                        recommendationText.push([`${key.replace(/_/g, ' ')}: ${msg}`]);
                    });
                }
            });
        } else {
            recommendationText.push(["No specific recommendations generated."]);
        }

        autoTable(doc, {
            body: recommendationText,
            startY: finalY + 5,
            theme: 'plain',
            styles: { fontSize: 10, cellPadding: 3 },
        });

        // Save
        doc.save('primary_treatment_report.pdf');
        toast.success("Report downloaded successfully");

    } catch (error) {
        console.error("PDF Generation Error:", error);
        toast.error("Failed to generate PDF");
    }
  }


  return (
    <div className="min-h-screen bg-gradient-to-b from-background via-card/20 to-background">
      {/* Header */}
      <Header />

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="mb-12 text-center">
          <h2 className="text-2xl font-bold mb-2">Step 1: Select Reuse Application</h2>
          <p className="text-muted-foreground mb-8">
            Choose your end-goal to get tailored recommendations based on influent quality.
          </p>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 max-w-4xl mx-auto">
            {/* Agriculture */}
            <Card
              className={`p-6 cursor-pointer transition-all hover:shadow-lg border-2 ${targetReuse === 'agriculture'
                  ? 'border-green-500 bg-green-500/10'
                  : 'border-border/50 hover:border-green-500/50'
                }`}
              onClick={() => setTargetReuse('agriculture')}
            >
              <div className="flex flex-col items-center gap-3">
                <div className={`p-3 rounded-full ${targetReuse === 'agriculture' ? 'bg-green-500 text-white' : 'bg-muted text-muted-foreground'
                  }`}>
                  <Leaf className="w-6 h-6" />
                </div>
                <h3 className="font-semibold">Agriculture Reuse</h3>
                <p className="text-xs text-muted-foreground">Irrigation & Farming</p>
              </div>
            </Card>

            {/* Industrial */}
            <Card
              className={`p-6 cursor-pointer transition-all hover:shadow-lg border-2 ${targetReuse === 'industrial'
                  ? 'border-blue-500 bg-blue-500/10'
                  : 'border-border/50 hover:border-blue-500/50'
                }`}
              onClick={() => setTargetReuse('industrial')}
            >
              <div className="flex flex-col items-center gap-3">
                <div className={`p-3 rounded-full ${targetReuse === 'industrial' ? 'bg-blue-500 text-white' : 'bg-muted text-muted-foreground'
                  }`}>
                  <Factory className="w-6 h-6" />
                </div>
                <h3 className="font-semibold">Industrial Reuse</h3>
                <p className="text-xs text-muted-foreground">Cooling & Process Water</p>
              </div>
            </Card>

            {/* Potable */}
            <Card
              className={`p-6 cursor-pointer transition-all hover:shadow-lg border-2 ${targetReuse === 'potable'
                  ? 'border-purple-500 bg-purple-500/10'
                  : 'border-border/50 hover:border-purple-500/50'
                }`}
              onClick={() => setTargetReuse('potable')}
            >
              <div className="flex flex-col items-center gap-3">
                <div className={`p-3 rounded-full ${targetReuse === 'potable' ? 'bg-purple-500 text-white' : 'bg-muted text-muted-foreground'
                  }`}>
                  <Droplets className="w-6 h-6" />
                </div>
                <h3 className="font-semibold">Potable Reuse</h3>
                <p className="text-xs text-muted-foreground">Drinking & Domestic</p>
              </div>
            </Card>
          </div>
        </div>

        {/* --- RECOMMENDATION BANNER --- */}
        {processRecommendation && (
          <Card className="mb-12 p-6 border-l-4 border-l-accent bg-accent/5 animate-in fade-in slide-in-from-top-4 shadow-lg">
            <div className="flex flex-col md:flex-row items-start gap-4">
              <div className="p-3 bg-accent/20 rounded-full text-accent mt-1 hidden md:block">
                <Info className="w-6 h-6" />
              </div>
              <div className="flex-1">
                <h3 className="font-bold text-lg mb-1 text-accent flex items-center gap-2">
                  Target Recommendation: <span className="text-foreground">{processRecommendation.level}</span>
                </h3>
                <p
                  className="text-muted-foreground leading-relaxed"
                  dangerouslySetInnerHTML={{
                    __html: (processRecommendation.details || "").replace(
                      /\*\*(.*?)\*\*/g,
                      '<strong>$1</strong>'
                    )
                  }}
                />
              </div>
              <div className="ml-auto self-center mt-4 md:mt-0">
                <Button asChild size="sm" className="bg-accent hover:bg-accent/90 text-white">
                  <Link href={processRecommendation.nextStage}>
                    Proceed to Next Stage <ArrowRight className="w-3 h-3 ml-2" />
                  </Link>
                </Button>
              </div>
            </div>
          </Card>
        )}
        {/* Hero Section */}
        <Card className="glass-effect p-8 border-border/50 mb-12 overflow-hidden">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-center">
            <div>
              <h1 className="text-4xl font-bold mb-4 bg-gradient-to-r from-primary via-secondary to-accent bg-clip-text text-transparent">
                Primary Treatment
              </h1>
              <p className="text-lg text-muted-foreground mb-6">
                The first stage of wastewater treatment focuses on removing large solids, debris, grit, and settleable
                organic matter through physical processes like screening, sedimentation, and flotation.
              </p>
              <div className="flex gap-4">
                <div className="text-center">
                  <div className="text-3xl font-bold text-accent">
                    {
                      simulationResults?.sed_TSS_removal_eff_pct
                        ? `${simulationResults.sed_TSS_removal_eff_pct.toFixed(1)}%`
                        : "50-60%"
                    }

                  </div>
                  <div className="text-xs text-muted-foreground">TSS Removal</div>
                </div>
                <div className="text-center">
                  <div className="text-3xl font-bold text-accent">
                    {
                      simulationResults?.BOD5_final_mgL
                        ? `${((1 - (simulationResults.BOD5_final_mgL / inputWaterQuality.BOD)) * 100).toFixed(1)}%`
                        : "30-40%"
                    }

                  </div>
                  <div className="text-xs text-muted-foreground">BOD Reduction</div>
                </div>
              </div>
            </div>
            <div className="relative h-80 rounded-lg overflow-hidden">
              <img
                src="/primary-wastewater-treatment-sedimentation-tank-cl.jpg"
                alt="Primary Treatment Sedimentation Tank"
                className="w-full h-full object-cover"
              />
            </div>
          </div>
        </Card>

        {/* Overview */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-12">
          <Card className="glass-effect p-6 border-border/50">
            <div className="text-sm text-muted-foreground mb-2">Process Stage 1</div>
            <div className="text-2xl font-bold text-primary mb-1">Screening</div>
            <p className="text-xs text-muted-foreground">Remove coarse debris and solids</p>
          </Card>
          <Card className="glass-effect p-6 border-border/50">
            <div className="text-sm text-muted-foreground mb-2">Process Stage 2</div>
            <div className="text-2xl font-bold text-primary mb-1">Grit Removal</div>
            <p className="text-xs text-muted-foreground">Remove sand, gravel, and grit</p>
          </Card>
          <Card className="glass-effect p-6 border-border/50">
            <div className="text-sm text-muted-foreground mb-2">Process Stage 3</div>
            <div className="text-2xl font-bold text-secondary mb-1">Sedimentation</div>
            <p className="text-xs text-muted-foreground">Settle suspended solids</p>
          </Card>
          <Card className="glass-effect p-6 border-border/50">
            <div className="text-sm text-muted-foreground mb-2">Process Stage 4</div>
            <div className="text-2xl font-bold text-accent mb-1">Flotation</div>
            <p className="text-xs text-muted-foreground">Separate lighter particles</p>
          </Card>
        </div>

        {/* Visual Representation Section */}
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-8 mb-12">
          {/* Screening Image */}
          <Card className="glass-effect p-6 border-border/50">
            <div className="relative h-48 rounded-lg overflow-hidden mb-4">
              <img
                src="/wastewater-bar-screen-mechanical-screening-debris-.jpg"
                alt="Bar Screen for Debris Removal"
                className="w-full h-full object-cover"
              />
            </div>
            <h3 className="text-lg font-semibold mb-2 text-primary">Screening Process</h3>
            <p className="text-sm text-muted-foreground">
              Bar screens and fine screens remove coarse materials like plastics, rags, sticks, and large debris from
              raw wastewater.
            </p>
          </Card>

          <Card className="glass-effect p-6 border-border/50">
            <div className="relative h-48 rounded-lg overflow-hidden mb-4">
              <img
                src="/grit-removal-chamber-wastewater-treatment-vortex-c.jpg"
                alt="Grit Removal Chamber"
                className="w-full h-full object-cover"
              />
            </div>
            <h3 className="text-lg font-semibold mb-2 text-primary">Grit Removal Process</h3>
            <p className="text-sm text-muted-foreground">
              Grit chambers or vortex separators remove heavy inorganic materials like sand, gravel, and grit that can
              damage equipment.
            </p>
          </Card>

          {/* Sedimentation Image */}
          <Card className="glass-effect p-6 border-border/50">
            <div className="relative h-48 rounded-lg overflow-hidden mb-4">
              <img
                src="/circular-clarifier-sedimentation-tank-wastewater-t.jpg"
                alt="Circular Clarifier Tank"
                className="w-full h-full object-cover"
              />
            </div>
            <h3 className="text-lg font-semibold mb-2 text-secondary">Sedimentation Process</h3>
            <p className="text-sm text-muted-foreground">
              Circular or rectangular clarifiers allow heavier particles to settle to the bottom forming primary sludge.
            </p>
          </Card>

          {/* Flotation Image */}
          <Card className="glass-effect p-6 border-border/50">
            <div className="relative h-48 rounded-lg overflow-hidden mb-4">
              <img
                src="/dissolved-air-flotation-daf-wastewater-treatment-o.jpg"
                alt="Dissolved Air Flotation System"
                className="w-full h-full object-cover"
              />
            </div>
            <h3 className="text-lg font-semibold mb-2 text-accent">Flotation Process</h3>
            <p className="text-sm text-muted-foreground">
              DAF systems use micro-bubbles to float lighter particles like oils, greases, and fats to the surface for
              removal.
            </p>
          </Card>
        </div>

        {/* Before/After Comparison */}
        <Card className="glass-effect p-8 border-border/50 mb-8">
          <WaterQualityComparison
            title="Primary Treatment: Before → After Comparison"
            beforeData={inputWaterQuality}
            afterData={afterPrimaryTreatment}
            parameters={["turbidity", "COD", "BOD", "TDS"]}
          />
        </Card>

        {/* === NEW INPUT CONTROL SECTION === */}
        <Card className="glass-effect p-6 border-border/50 mb-12">
            <div className="flex flex-col gap-6">
               
                {/* Header */}
                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                    <div>
                        <h2 className="text-xl font-bold mb-2">Parameter Configuration</h2>
                        <p className="text-sm text-muted-foreground">
                        Configure influent parameters manually or use AI to auto-detect and optimize system settings.
                        </p>
                    </div>

                      {/* AUTO/MANUAL TOGGLE */}
                      <div className="flex items-center space-x-3 bg-card p-3 rounded-lg border border-border">
                        <div className="flex flex-col items-end">
                            <span className="text-sm font-semibold">
                                {inputMode === 'automatic' ? "Automatic Mode" : "Manual Mode"}
                            </span>
                            <span className="text-xs text-muted-foreground">
                                {inputMode === 'automatic' ? "AI Optimized Params" : "User Defined"}
                            </span>
                        </div>
                        <div className="flex items-center space-x-2">
                             <Label htmlFor="mode-toggle" className="sr-only">Mode</Label>
                             <Switch
                                id="mode-toggle"
                                checked={inputMode === 'automatic'}
                                onCheckedChange={(checked: boolean) => toggleInputMode(checked ? 'automatic' : 'manual')}
                             />
                        </div>
                    </div>
                </div>

                {/* --- LIVE DATA CONNECTION SECTION (New) --- */}
                <div className="bg-slate-50 dark:bg-slate-900/50 p-4 rounded-lg border border-slate-200 dark:border-slate-800">
    <div className="flex flex-col md:flex-row gap-4 items-end md:items-center">
        <div className="flex-1 w-full">
            <Label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-1.5 flex items-center gap-2">
                <Globe className="w-3 h-3" /> External Data Source URL
            </Label>
            <div className="flex gap-2">
                <Input
                    value={apiUrl}
                    onChange={(e) => setApiUrl(e.target.value)}
                    placeholder="Leave empty for default sensor or enter custom URL"
                    className="font-mono text-xs"
                />
            </div>
        </div>
        <Button
                            onClick={handleFetchFromAPI}
                            disabled={isFetching}
                            variant="secondary"
                            className="whitespace-nowrap w-full md:w-auto"
                        >
                            {isFetching ? (
                                <>
                                    <RefreshCw className="w-4 h-4 mr-2 animate-spin" />
                                    Fetching...
                                </>
                            ) : (
                                <>
                                    <Server className="w-4 h-4 mr-2" />
                                    Fetch from Sensor
                                </>
                            )}
                        </Button>
                    </div>
                </div>

                {/* CONTROLS */}
                <div className="flex flex-wrap gap-4 items-center">
                   
                    {/* Influent Dialog - ALWAYS ENABLED NOW */}
                    <div className="">
                        <InfluentDialog
  initialValues={inputWaterQuality}
  onUpdate={(newData: any) => {
    setInputWaterQuality((prev) => ({
      ...prev,
      ...newData, // pH, BOD, COD, TDS, nitrates, hardness, turbidity, Q_in_mld
    }));
    toast.success("Influent data updated. Click 'Auto-Optimize' to refresh system parameters.");
  }}
/>


                    </div>

                    {/* NEW: Action Button for Auto Mode */}
                    {inputMode === 'automatic' && (
                        <Button
                            onClick={handleAutoGenerate}
                            disabled={isAutoGenerating}
                            className="gap-2 bg-accent hover:bg-accent/90 text-white animate-in zoom-in"
                        >
                            {isAutoGenerating ? <Loader2 className="w-4 h-4 animate-spin" /> : <Wand2 className="w-4 h-4" />}
                            {isAutoGenerating ? "Optimizing..." : "Auto-Optimize System"}
                        </Button>
                    )}

                    {/* Advanced Settings - Optional to disable in auto, but keeping enabled for transparency/tweaking */}
                    <div className={inputMode === 'automatic' ? "opacity-75" : ""}>
                        <AdvancedSettingsDialog
                            screeningParams={screeningParams}
                            setScreeningParams={setScreeningParams}
                            gritParams={gritRemovalParams}
                            setGritParams={setGritRemovalParams}
                            sedimentationParams={sedimentationParams}
                            setSedimentationParams={setSedimentationParams}
                            flotationParams={flotationParams}
                            setFlotationParams={setFlotationParams}
                        />
                    </div>
                   
                </div>

                {/* Hint Text */}
                {inputMode === 'automatic' ? (
                    <div className="bg-accent/10 p-3 rounded text-xs text-accent border border-accent/20 flex items-center gap-2">
                          <Info className="w-4 h-4 flex-shrink-0" />
                          <span>
                              <strong>Automatic Mode:</strong> Upload or enter your Influent Data above (or fetch from Sensor), then click <strong>"Auto-Optimize System"</strong>. The AI will calculate the ideal machinery settings.
                          </span>
                    </div>
                ) : (
                    <div className="bg-primary/5 p-3 rounded text-xs text-primary border border-primary/20 flex items-center gap-2">
                          <SlidersHorizontal className="w-4 h-4 flex-shrink-0" />
                          <span>
                              <strong>Manual Mode:</strong> You have full control. Adjust both influent characteristics and mechanical system parameters manually using the "Advanced Settings" button.
                          </span>
                    </div>
                )}
            </div>
        </Card>

        {/* === SIMULATION RESULTS VISUALIZATION === */}
        {simulationResults && (
          <div className="mb-12 animate-in fade-in slide-in-from-bottom-4 duration-700">
            <Card className="glass-effect p-6 border-primary/20 bg-primary/5">
             
              {/* --- HEADER WITH DOWNLOAD BUTTONS --- */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-6 gap-4">
                <h3 className="text-xl font-bold flex items-center gap-2 text-primary">
                  <Activity className="w-6 h-6" />
                  Simulation Results Summary
                </h3>
               
                <div className="flex gap-2">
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
                        onClick={handleDownloadPDF}
                        variant="outline"
                        size="sm"
                        className="gap-2 border-primary/30 hover:bg-primary/10"
                    >
                        <FileDown className="w-4 h-4" />
                        Download PDF
                    </Button>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="bg-card/50 p-4 rounded-lg border border-border/50">
                  <div className="text-sm text-muted-foreground mb-1">Screening Efficiency</div>
                  <div className="text-2xl font-bold text-foreground">
                    {simulationResults.screen_TSS_removal_eff_pct?.toFixed(1)}%
                  </div>
                  <div className="text-xs text-muted-foreground mt-1 flex items-center gap-1">
                    <CheckCircle2 className="w-3 h-3 text-green-500" /> Target: &gt;60%
                  </div>
                </div>

                <div className="bg-card/50 p-4 rounded-lg border border-border/50">
                  <div className="text-sm text-muted-foreground mb-1">Grit Removal</div>
                  <div className="text-2xl font-bold text-foreground">
                    {simulationResults.grit_removal_eff_pct?.toFixed(1)}%
                  </div>
                  <div className="text-xs text-muted-foreground mt-1 flex items-center gap-1">
                    <CheckCircle2 className="w-3 h-3 text-green-500" /> Target: &gt;90%
                  </div>
                </div>

                <div className="bg-card/50 p-4 rounded-lg border border-border/50">
                  <div className="text-sm text-muted-foreground mb-1">Sedimentation Eff.</div>
                  <div className="text-2xl font-bold text-foreground">
                    {simulationResults.sed_TSS_removal_eff_pct?.toFixed(1)}%
                  </div>
                  <div className="text-xs text-muted-foreground mt-1">Clarifier Performance</div>
                </div>

                <div className="bg-card/50 p-4 rounded-lg border border-border/50">
                  <div className="text-sm text-muted-foreground mb-1">DAF Efficiency</div>
                  <div className="text-2xl font-bold text-foreground">
                    {simulationResults.daf_TSS_removal_eff_pct?.toFixed(1)}%
                  </div>
                  <div className="text-xs text-muted-foreground mt-1">Flotation Performance</div>
                </div>

                <div className="bg-card/50 p-4 rounded-lg border border-border/50">
                  <div className="text-sm text-muted-foreground mb-1">Final BOD</div>
                  <div className="text-2xl font-bold text-secondary">
                    {simulationResults.BOD5_final_mgL?.toFixed(1)} <span className="text-sm font-normal">mg/L</span>
                  </div>
                  <div className="text-xs text-muted-foreground mt-1 flex items-center gap-1">
                    <TrendingDown className="w-3 h-3" /> Reduced from {inputWaterQuality.BOD}
                  </div>
                </div>

                <div className="bg-card/50 p-4 rounded-lg border border-border/50">
                  <div className="text-sm text-muted-foreground mb-1">Final COD</div>
                  <div className="text-2xl font-bold text-secondary">
                    {simulationResults.COD_final_mgL?.toFixed(1)} <span className="text-sm font-normal">mg/L</span>
                  </div>
                  <div className="text-xs text-muted-foreground mt-1 flex items-center gap-1">
                    <TrendingDown className="w-3 h-3" /> Reduced from {inputWaterQuality.COD}
                  </div>
                </div>
              </div>
            </Card>
          </div>
        )}
        {/* --- AI OPTIMIZER HANDOFF SECTION (Primary) --- */}
        {simulationResults && (
          <Card className="glass-effect p-6 border-dashed border-accent/60 bg-accent/5 mb-12">
            <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
              <div>
                <h3 className="text-lg font-semibold mb-1 flex items-center gap-2">
                  <Lightbulb className="w-5 h-5 text-accent" />
                  Further Optimization with AI Optimizer
                </h3>
                <p className="text-sm text-muted-foreground">
                  Use the current primary treatment configuration as a starting point and let the{" "}
                  <span className="font-medium">AI Optimizer</span> search for{" "}
                  <span className="font-medium">balanced / energy / efficiency</span> optimal settings.
                </p>
              </div>

              <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center">
                <select
                  value={optimizationMode}
                  onChange={(e) =>
                    setOptimizationMode(e.target.value as "balanced" | "energy" | "efficiency")
                  }
                  className="text-sm rounded-md border border-border bg-background px-3 py-2 focus:outline-none focus:ring-2 focus:ring-accent"
                >
                  <option value="balanced">Balanced (default)</option>
                  <option value="energy">Energy Optimized</option>
                  <option value="efficiency">Max Efficiency</option>
                </select>

                <div className="flex gap-2">
                  <Button
                    onClick={handleOptimizePrimary}
                    disabled={isOptimizing || !lastPrimaryPayload}
                    className="whitespace-nowrap"
                  >
                    {isOptimizing ? "Sending..." : "Send to AI Optimizer"}
                  </Button>

                  <Button asChild variant="outline" className="whitespace-nowrap">
                    <Link href="/ai-optimizer">
                      Open AI Optimizer
                    </Link>
                  </Button>
                </div>
              </div>
            </div>
          </Card>
        )}


        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-12">
          {/* Screening */}
          <div className="space-y-6">
            <ProcessSimulator
              title="Screening Process"
              description="Configure and optimize bar screen and fine screen parameters for debris removal"
              parameters={screeningParams}
              stage="primary"
              processType="screening"
            />
          </div>

          {/* Screening Digital Twin */}
          <Card className="glass-effect p-6 border-border/50 bg-gradient-to-br from-primary/5 to-secondary/5">
            <div className="flex items-start justify-between mb-4">
              <div>
                <h3 className="text-lg font-semibold mb-2 text-primary">Screening Digital Twin</h3>
                <p className="text-sm text-muted-foreground">
                  Interactive 3D simulation with real-time physics calculations for fine screening operations
                </p>
              </div>
            </div>

            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div className="bg-background/50 rounded-lg p-3">
                  <div className="text-xs text-muted-foreground mb-1">3D Visualization</div>
                  <div className="font-semibold text-accent">Three.js Engine</div>
                </div>
                <div className="bg-background/50 rounded-lg p-3">
                  <div className="text-xs text-muted-foreground mb-1">Physics Model</div>
                  <div className="font-semibold text-accent">Bernoulli Flow</div>
                </div>
              </div>

              <div className="bg-background/50 rounded-lg p-4 space-y-2">
                <div className="text-xs font-medium text-muted-foreground uppercase tracking-wide">Features</div>
                <ul className="text-sm space-y-1 text-muted-foreground">
                  <li className="flex items-center gap-2">
                    <span className="text-accent">•</span>
                    Real-time particle flow simulation (1500+ particles)
                  </li>
                  <li className="flex items-center gap-2">
                    <span className="text-accent">•</span>
                    Mechanical rake operation with collection hopper
                  </li>
                  <li className="flex items-center gap-2">
                    <span className="text-accent">•</span>
                    Hydraulic headloss calculations & performance charts
                  </li>
                  <li className="flex items-center gap-2">
                    <span className="text-accent">•</span>
                    Interactive controls for bar spacing, flow rate, and angle
                  </li>
                </ul>
              </div>
              <ScreeningDigitalTwinDialog
        params={{
          screenSize: getValue(screeningParams, "Screen Size"),
          flowRate: getValue(screeningParams, "Flow Rate"),
          screenAngle: getValue(screeningParams, "Screen Angle"),
          influentSolids: getValue(screeningParams, "Influent Solids")
        }}
        onParamsChange={(updated) => {
          setScreeningParams(prev => prev.map(p => {
            if (p.name.includes("Screen Size")) return { ...p, value: updated.screenSize };
            if (p.name.includes("Flow Rate")) return { ...p, value: updated.flowRate };
            if (p.name.includes("Screen Angle")) return { ...p, value: updated.screenAngle };
            if (p.name.includes("Influent Solids")) return { ...p, value: updated.influentSolids };
            return p;
          }));
        }}
      />
            </div>
          </Card>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-12">
          {/* Grit Removal Simulator */}
          <div className="space-y-6">
            <ProcessSimulator
              title="Grit Removal Process"
              description="Optimize grit chamber velocity and detention time for effective removal of sand, gravel, and inorganic particles"
              parameters={gritRemovalParams}
              stage="primary"
              processType="grit-removal"
            />
          </div>

          {/* Grit Removal Digital Twin */}
          <Card className="glass-effect p-6 border-border/50 bg-gradient-to-br from-primary/5 to-secondary/5">
            <div className="flex items-start justify-between mb-4">
              <div>
                <h3 className="text-lg font-semibold mb-2 text-primary">Grit Removal Digital Twin</h3>
                <p className="text-sm text-muted-foreground">
                  Real-time simulation of vortex-induced grit separation and hydraulic flow behaviour inside the chamber
                </p>
              </div>
            </div>

            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div className="bg-background/50 rounded-lg p-3">
                  <div className="text-xs text-muted-foreground mb-1">Flow Dynamics</div>
                  <div className="font-semibold text-green-400">Vortex Flow Model</div>
                </div>
                <div className="bg-background/50 rounded-lg p-3">
                  <div className="text-xs text-muted-foreground mb-1">Particle Tracking</div>
                  <div className="font-semibold text-green-400">Lagrangian Solver</div>
                </div>
              </div>

              <div className="bg-background/50 rounded-lg p-4 space-y-2">
                <div className="text-xs font-medium text-muted-foreground uppercase tracking-wide">Features</div>
                <ul className="text-sm space-y-1 text-muted-foreground">
                  <li className="flex items-center gap-2">
                    <span className="text-green-400">•</span>
                    Real-time grit particle sedimentation & trajectory modelling
                  </li>
                  <li className="flex items-center gap-2">
                    <span className="text-green-400">•</span>
                    Adjustable inlet velocity & detention time for performance testing
                  </li>
                  <li className="flex items-center gap-2">
                    <span className="text-green-400">•</span>
                    Chamber shape influence: rectangular vs vortex separator comparison
                  </li>
                  <li className="flex items-center gap-2">
                    <span className="text-green-400">•</span>
                    3D flow streamline visualization with grit accumulation analytics
                  </li>
                </ul>
              </div>

              {/* Connect your 3D Model / Dialog here */}
              <GritDigitalTwinDialog />
            </div>
          </Card>

        </div>

        {/* Sedimentation */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-12">
          {/* Sedimentation Performance */}
          <Card className="glass-effect p-6 border-border/50 bg-gradient-to-br from-primary/5 to-secondary/5">
            <div className="flex items-start justify-between mb-4">
              <div>
                <h3 className="text-lg font-semibold mb-2 text-primary">Sedimentation Digital Twin</h3>
                <p className="text-sm text-muted-foreground">
                  High-fidelity real-time clarifier modelling with sludge settling dynamics and hydraulic retention time (HRT) analytics
                </p>
              </div>
            </div>

            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div className="bg-background/50 rounded-lg p-3">
                  <div className="text-xs text-muted-foreground mb-1">Physics Model</div>
                  <div className="font-semibold text-green-400">Discrete Phase Settling</div>
                </div>
                <div className="bg-background/50 rounded-lg p-3">
                  <div className="text-xs text-muted-foreground mb-1">Flow Regime</div>
                  <div className="font-semibold text-green-400">Laminar Flow + Sludge Blanket</div>
                </div>
              </div>

              <div className="bg-background/50 rounded-lg p-4 space-y-2">
                <div className="text-xs font-medium text-muted-foreground uppercase tracking-wide">Features</div>
                <ul className="text-sm space-y-1 text-muted-foreground">
                  <li className="flex items-center gap-2">
                    <span className="text-purple-400">•</span>
                    Dynamic settling curve simulation with sludge blanket formation
                  </li>
                  <li className="flex items-center gap-2">
                    <span className="text-purple-400">•</span>
                    Control HRT, tank depth & scraper speed for performance optimization
                  </li>
                  <li className="flex items-center gap-2">
                    <span className="text-purple-400">•</span>
                    Real-time TSS concentration stratification heatmap
                  </li>
                  <li className="flex items-center gap-2">
                    <span className="text-purple-400">•</span>
                    Sludge withdrawal analytics with underflow/overflow prediction
                  </li>
                </ul>
              </div>

              {/* Connect 3D Twin Dialog Component */}
              <SedimentationDigitalTwinDialog />
            </div>
          </Card>


          {/* Sedimentation */}
          <div className="space-y-6">
            <ProcessSimulator
              title="Sedimentation Process"
              description="Optimize clarifier design and settling parameters for Total Suspended Solids (TSS) reduction"
              parameters={sedimentationParams}
              stage="primary"
              processType="sedimentation"
            />
          </div>
        </div>

        {/* Flotation */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-12">
          <Card className="glass-effect p-6 border-border/50 bg-gradient-to-br from-cyan-500/5 to-blue-500/5">
            <div className="flex items-start justify-between mb-4">
              <div>
                <h3 className="text-lg font-semibold mb-2 text-cyan-500">Flotation Digital Twin</h3>
                <p className="text-sm text-muted-foreground">
                  Simulation of air-induced flotation, bubble–solid interactions & foam formation dynamics
                </p>
              </div>
            </div>

            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div className="bg-background/50 rounded-lg p-3">
                  <div className="text-xs text-muted-foreground mb-1">Bubble Generation</div>
                  <div className="font-semibold text-cyan-400">Fine Aeration Model</div>
                </div>
                <div className="bg-background/50 rounded-lg p-3">
                  <div className="text-xs text-muted-foreground mb-1">Solid Attachment</div>
                  <div className="font-semibold text-cyan-400">Hydrophobic Capture</div>
                </div>
              </div>

              <div className="bg-background/50 rounded-lg p-4 space-y-2">
                <div className="text-xs font-medium text-muted-foreground uppercase tracking-wide">Features</div>
                <ul className="text-sm space-y-1 text-muted-foreground">
                  <li className="flex items-center gap-2">
                    <span className="text-cyan-400">•</span>
                    Adjustable bubble size distribution & air flow rate
                  </li>
                  <li className="flex items-center gap-2">
                    <span className="text-cyan-400">•</span>
                    Hydrophobic vs hydrophilic particle separation
                  </li>
                  <li className="flex items-center gap-2">
                    <span className="text-cyan-400">•</span>
                    Foam layer formation & sludge skimming
                  </li>
                  <li className="flex items-center gap-2">
                    <span className="text-cyan-400">•</span>
                    Real-time Efficiency — rise velocity, bubble carry-up & mass balance
                  </li>
                </ul>
              </div>

              {/* Floating 3D Digital Twin Modal Component goes here */}
              <FlotationDigitalTwinDialog />
            </div>
          </Card>

          {/* Flotation */}
          <div className="space-y-6">
            <ProcessSimulator
              title="Flotation Process"
              description="Configure dissolved air flotation (DAF) parameters for removing lighter particles and oils"
              parameters={flotationParams}
              stage="primary"
              processType="flotation"
            />
          </div>
        </div>

        {/* RUN SIMULATION BUTTON */}
        <div className="flex justify-center mb-12">
          <Button
            onClick={handleRunSimulation}
            className="bg-primary hover:bg-primary/90 text-lg px-8 py-6 rounded-xl shadow-lg hover:shadow-xl transition-all"
            disabled={isLoading}
          >
            {isLoading ? (
              <>
                <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                Running ML Model...
              </>
            ) : (
              "Run AI Simulation"
            )}
          </Button>
        </div>
        {/* ML Recommendations (Dynamic) */}
        <Card className="glass-effect p-8 border-border/50 border-accent/30 bg-accent/5 mt-12">
          <h3 className="text-lg font-semibold mb-4 text-accent flex items-center gap-2">
            <Lightbulb className="w-5 h-5" />
            AI Optimization Strategies
          </h3>
          {simulationResults?.recommendations ? (
            <div className="grid gap-6 md:grid-cols-2">
              {Object.entries(simulationResults.recommendations).map(([key, messages]: [string, any]) => (
                <div key={key} className="space-y-2">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-2">
                    <div className="h-1.5 w-1.5 rounded-full bg-accent/50"></div>
                    {key.replace(/_/g, ' ')}
                  </h4>
                  <ul className="space-y-2 bg-card/30 p-3 rounded-lg border border-border/50">
                    {Array.isArray(messages) && messages.length > 0 ? (
                      messages.map((msg: string, i: number) => (
                        <li key={i} className="flex gap-3 text-sm">
                          <span className="text-accent mt-0.5 font-bold">→</span>
                          <span className="text-foreground/90 leading-relaxed">{msg}</span>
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

        {/* Process Flow Diagram */}
        <Card className="glass-effect p-8 border-border/50 mt-12">
          <h2 className="text-xl font-bold mb-8">Process Flow Overview</h2>
          <div className="flex items-center justify-between flex-wrap gap-4">
            <div className="flex items-center gap-2">
              <div className="w-12 h-12 rounded-lg bg-gradient-to-br from-primary to-accent flex items-center justify-center text-foreground font-bold">
                1
              </div>
              <span className="text-sm font-medium">Raw Water Intake</span>
            </div>
            <div className="hidden sm:block flex-1 h-1 bg-gradient-to-r from-primary to-secondary mx-2" />
            <div className="flex items-center gap-2">
              <div className="w-12 h-12 rounded-lg bg-gradient-to-br from-primary to-secondary flex items-center justify-center text-foreground font-bold">
                2
              </div>
              <span className="text-sm font-medium">Screening</span>
            </div>
            <div className="hidden sm:block flex-1 h-1 bg-gradient-to-r from-secondary to-accent mx-2" />
            <div className="flex items-center gap-2">
              <div className="w-12 h-12 rounded-lg bg-gradient-to-br from-secondary to-accent flex items-center justify-center text-foreground font-bold">
                3
              </div>
              <span className="text-sm font-medium">Grit Removal</span>
            </div>
            <div className="hidden sm:block flex-1 h-1 bg-gradient-to-r from-accent to-green-500 mx-2" />
            <div className="flex items-center gap-2">
              <div className="w-12 h-12 rounded-lg bg-gradient-to-br from-accent to-green-500 flex items-center justify-center text-foreground font-bold">
                4
              </div>
              <span className="text-sm font-medium">Sedimentation</span>
            </div>
            <div className="hidden sm:block flex-1 h-1 bg-gradient-to-r from-green-500 to-emerald-500 mx-2" />
            <div className="flex items-center gap-2">
              <div className="w-12 h-12 rounded-lg bg-gradient-to-br from-green-500 to-emerald-500 flex items-center justify-center text-foreground font-bold">
                5
              </div>
              <span className="text-sm font-medium">Flotation</span>
            </div>
            <div className="hidden sm:block flex-1 h-1 bg-gradient-to-r from-emerald-500 to-cyan-500 mx-2" />
            <div className="flex items-center gap-2">
              <div className="w-12 h-12 rounded-lg bg-gradient-to-br from-emerald-500 to-cyan-500 flex items-center justify-center text-foreground font-bold">
                6
              </div>
              <span className="text-sm font-medium">Secondary Treatment</span>
            </div>
          </div>
        </Card>

        {/* Navigation */}
        <div className="flex justify-between mt-12">
          {/* FIXED: Use asChild to fix hydration error */}
          <Button asChild variant="outline" className="border-border hover:bg-card bg-transparent">
            <Link href="/">
              ← Back to Home
            </Link>
          </Button>
          <Button asChild className="bg-primary hover:bg-primary/90">
            <Link href="/biological-process">
              Next: Biological Process →
            </Link>
          </Button>
        </div>
      </main>
    </div>
  )
} 