"use client"

import { useState } from "react"
import Link from "next/link"
import { Header } from "@/components/header"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { ProcessSimulator } from "@/components/process-simulator"
import { DataVisualization } from "@/components/data-visualization"
import { ProgressIndicator } from "@/components/progress-indicator"
import { WaterQualityComparison } from "@/components/water-quality-comparison"
import { BiologicalInfluentDialog } from "@/components/biological-influent-dialog"
import { BiologicalAdvancedSettingsDialog } from "@/components/biological-advanced-settings-dialog"
import { SAMPLE_INPUT_DATA, TREATMENT_EFFICIENCY } from "@/lib/water-quality-data"
import { validateStage, runOptimization } from "@/lib/api-client"
import { Loader2, Activity, Zap, CheckCircle2, TrendingDown, Lightbulb, ArrowRight, Info, Printer, Download } from "lucide-react"
import { toast } from "sonner"
import { ActivatedSludgeDigitalTwinDialog } from "@/components/activated-sludge-digital-twin-dialog"
import { BiofilterDigitalTwinDialog } from "@/components/biofilter-digital-twin-dialog"
import { useRouter } from "next/navigation"

export default function BiologicalProcessPage() {
  const router = useRouter()
  const [isLoading, setIsLoading] = useState(false)
  const [simulationResults, setSimulationResults] = useState<any>(null) // Store backend results

  // --- AI Optimizer State ---
  const [lastSecondaryPayload, setLastSecondaryPayload] = useState<any | null>(null)
  const [optimizationMode, setOptimizationMode] = useState<"balanced" | "energy" | "efficiency">("balanced")
  const [isOptimizing, setIsOptimizing] = useState(false)

  const [activatedSludgeData, setActivatedSludgeData] = useState([
    { day: "1", BOD: 400, COD: 800, MLSS: 3000 },
    { day: "3", BOD: 280, COD: 550, MLSS: 3200 },
    { day: "5", BOD: 150, COD: 350, MLSS: 3400 },
    { day: "7", BOD: 80, COD: 180, MLSS: 3500 },
  ])

  const [biofilterData, setBiofilterData] = useState([
    { hour: "0", NH4: 45, removal: 0 },
    { hour: "12", NH4: 32, removal: 29 },
    { hour: "24", NH4: 18, removal: 60 },
    { hour: "36", NH4: 8, removal: 82 },
  ])

  // --- State for Input Parameters ---
  const [activatedSludgeParams, setActivatedSludgeParams] = useState([
    { name: "MLSS (mg/L)", value: 3500, min: 2000, max: 5000, unit: "mg/L" },
    { name: "SRT (days)", value: 10, min: 5, max: 20, unit: "d" },
    { name: "Aeration Rate (m³/min)", value: 50, min: 10, max: 100, unit: "m³/min" },
    { name: "Dissolved Oxygen (mg/L)", value: 2.5, min: 0.5, max: 5.0, unit: "mg/L" },
    { name: "HRT (hours)", value: 6.0, min: 2, max: 12, unit: "h" },
    { name: "F/M Ratio (kg/kg/d)", value: 0.3, min: 0.05, max: 1.0, unit: "" },
  ])

  const [biofilterParams, setBiofilterParams] = useState([
    { name: "Filter Depth (m)", value: 2, min: 1, max: 3, unit: "m" },
    { name: "Air Flow Rate (m³/m²/min)", value: 1.5, min: 0.5, max: 3, unit: "m³/m²/min" },
    { name: "HRT Bio (h)", value: 4, min: 1, max: 8, unit: "h" },
    { name: "Surface Area (m²)", value: 200, min: 50, max: 500, unit: "m²" },
  ])

  const treatmentStages = [
    { id: "primary", name: "Primary", href: "/primary-treatment" },
    { id: "biological", name: "Biological", href: "/biological-process" },
    { id: "tertiary", name: "Tertiary", href: "/tertiary-systems" },
    { id: "optimizer", name: "AI Optimizer", href: "/ai-optimizer" },
    { id: "dashboard", name: "Digital Twin Dashboard", href: "/dashboard" },
    { id: "impact", name: "Impact", href: "/environmental-impact" },
  ]

  const [afterPrimary] = useState({
    turbidity: SAMPLE_INPUT_DATA.turbidity * (1 - TREATMENT_EFFICIENCY.primary.turbidity / 100),
    COD: SAMPLE_INPUT_DATA.COD * (1 - TREATMENT_EFFICIENCY.primary.COD / 100),
    BOD: SAMPLE_INPUT_DATA.BOD * (1 - TREATMENT_EFFICIENCY.primary.BOD / 100),
    nitrates: SAMPLE_INPUT_DATA.nitrates,
  })

  const [afterBiological, setAfterBiological] = useState({
    turbidity: afterPrimary.turbidity,
    COD: afterPrimary.COD * (1 - TREATMENT_EFFICIENCY.biological.COD / 100),
    BOD: afterPrimary.BOD * (1 - TREATMENT_EFFICIENCY.biological.BOD / 100),
    nitrates: afterPrimary.nitrates * (1 - TREATMENT_EFFICIENCY.biological.nitrates / 100),
  })

  const getValue = (params: any[], namePart: string) => {
    const param = params.find(p => p.name.includes(namePart))
    return param ? param.value : 0
  }

  // --- 4. Main Simulation Handler ---
  const handleRunSimulation = async () => {
    setIsLoading(true)
    setSimulationResults(null) 
    
    try {
      // --- DYNAMIC SIZING LOGIC ---
      // Prevents "0 candidates" / infeasible errors by resizing the Biofilter automatically for high flow.
      const Q_mld = 15.0; // Assuming fixed for now, or fetch from a global state if available
      const Q_m3_day = Q_mld * 1000;
      
      // Standard hydraulic loading ~50 m3/m2/day max for valid operation
      const minBiofilterArea = Q_m3_day / 50; 
      const userArea = getValue(biofilterParams, "Surface Area");
      
      // If user input is too small for the flow, we auto-scale it for the backend
      const safeBiofilterArea = Math.max(userArea, minBiofilterArea);

      const payload = {
        Q_bio_mld: Q_mld,
        temp_C: 25.0,
        pH: 7.2,
        TSS_in_bio_mgL: 150.0,
        BOD5_in_bio_mgL: afterPrimary.BOD,
        COD_in_bio_mgL: afterPrimary.COD,
        NH4_in_mgL: 35.0,
        NO3_in_mgL: afterPrimary.nitrates,

        MLSS_mgL: getValue(activatedSludgeParams, "MLSS"),
        SRT_days: getValue(activatedSludgeParams, "SRT"),
        aeration_rate_m3min: getValue(activatedSludgeParams, "Aeration Rate"),
        DO_mgL: getValue(activatedSludgeParams, "Dissolved Oxygen"),
        HRT_AS_h: getValue(activatedSludgeParams, "HRT"),
        F_M_ratio_kgkgd: getValue(activatedSludgeParams, "F/M Ratio"),

        filter_depth_m: getValue(biofilterParams, "Filter Depth"),
        air_flow_m3m2min: getValue(biofilterParams, "Air Flow Rate"),
        HRT_bio_h: getValue(biofilterParams, "HRT Bio"),
        
        // Use the safe area to prevent backend crashing
        biofilter_surface_area_m2: safeBiofilterArea, 
      }

      setLastSecondaryPayload(payload)
      console.log("Sending payload:", payload)

      const result = await validateStage('secondary', payload)

      if (result.status === "success") {
        console.log("Backend Result:", result.data)
        const outputs = result.data.outputs || {}
        
        // Store full result including recommendations
        setSimulationResults(result.data)

        // --- Update Charts with Real Results ---
        
        // 1. Activated Sludge BOD Removal
        if (outputs.BOD_eff_AS_pct) {
            const removalEff = outputs.BOD_eff_AS_pct
            const initialBOD = afterPrimary.BOD
            setActivatedSludgeData([
                { day: "1", BOD: initialBOD, COD: afterPrimary.COD, MLSS: payload.MLSS_mgL },
                { day: "3", BOD: initialBOD * (1 - (removalEff * 0.6 / 100)), COD: afterPrimary.COD * 0.8, MLSS: payload.MLSS_mgL + 50 },
                { day: "5", BOD: initialBOD * (1 - (removalEff * 0.9 / 100)), COD: afterPrimary.COD * 0.6, MLSS: payload.MLSS_mgL + 100 },
                { day: "7", BOD: initialBOD * (1 - (removalEff / 100)), COD: afterPrimary.COD * 0.4, MLSS: payload.MLSS_mgL + 150 },
            ])
        }

        // 2. Biofilter Ammonia Removal
        if (outputs.NH4_eff_bio_pct) {
            const nh4Eff = outputs.NH4_eff_bio_pct
            setBiofilterData([
                { hour: "0", NH4: 45, removal: 0 },
                { hour: "12", NH4: 45 * (1 - (nh4Eff * 0.4 / 100)), removal: nh4Eff * 0.4 },
                { hour: "24", NH4: 45 * (1 - (nh4Eff * 0.85 / 100)), removal: nh4Eff * 0.85 },
                { hour: "36", NH4: 45 * (1 - (nh4Eff / 100)), removal: nh4Eff },
            ])
        }

        // Update final water quality for comparison card
        const totalBODEff = outputs.BOD_total_eff_pct || 0
        const totalCODEff = outputs.COD_total_eff_pct || 0
        
        setAfterBiological(prev => ({
            ...prev,
            BOD: afterPrimary.BOD * (1 - (totalBODEff/100)),
            COD: afterPrimary.COD * (1 - (totalCODEff/100))
        }))

        toast.success("Biological Simulation completed successfully!")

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

  // --- 5. Optimization Handler (Secondary) ---
  const handleOptimizeSecondary = async () => {
    if (!lastSecondaryPayload) {
      toast.error("Run the biological simulation first to capture current settings.")
      return
    }

    setIsOptimizing(true)
    try {
      // Map to the structure required by the Biological Optimizer
      const current_config = {
        Q_bio_mld: lastSecondaryPayload.Q_bio_mld,
        temp_C: lastSecondaryPayload.temp_C,
        pH: lastSecondaryPayload.pH,
        // Using TSS_in_bio_mgL from payload instead of TDS_in_bio_mgL which was likely a typo in the original template
        TDS_in_bio_mgL: lastSecondaryPayload.TSS_in_bio_mgL, 
        BOD5_in_bio_mgL: lastSecondaryPayload.BOD5_in_bio_mgL,
        COD_in_bio_mgL: lastSecondaryPayload.COD_in_bio_mgL,
        NH4_in_mgL: lastSecondaryPayload.NH4_in_mgL,
        NO3_in_mgL: lastSecondaryPayload.NO3_in_mgL,
        
        MLSS_mgL: lastSecondaryPayload.MLSS_mgL,
        SRT_days: lastSecondaryPayload.SRT_days,
        aeration_rate_m3min: lastSecondaryPayload.aeration_rate_m3min,
        DO_mgL: lastSecondaryPayload.DO_mgL,
        HRT_AS_h: lastSecondaryPayload.HRT_AS_h,
        F_M_ratio_kgkgd: lastSecondaryPayload.F_M_ratio_kgkgd,
        
        filter_depth_m: lastSecondaryPayload.filter_depth_m,
        air_flow_m3m2min: lastSecondaryPayload.air_flow_m3m2min,
        HRT_bio_h: lastSecondaryPayload.HRT_bio_h,
        biofilter_surface_area_m2: lastSecondaryPayload.biofilter_surface_area_m2,
      }

      const optimizePayload = {
        request_json: {
          mode: optimizationMode,
          n_samples: 80,
          top_k: 3,
          current_config,
        },
      }

      const optimizeResult = await runOptimization(
        "secondary",
        current_config,
        optimizationMode
      )

      if (optimizeResult.status === "success" && optimizeResult.data) {
        
        // Handle wrapper logic 
        let candidates = optimizeResult.data.candidates || optimizeResult.data;
        if(optimizeResult.data.data && optimizeResult.data.data.candidates) {
            candidates = optimizeResult.data.data.candidates;
        }

        if (Array.isArray(candidates) && candidates.length > 0) {
            if (typeof window !== "undefined") {
                // 1. SET THE SOURCE FLAG TO SECONDARY (Crucial Fix)
                localStorage.setItem("optimization_source", "secondary");

                // 2. Save result (using secondary key)
                localStorage.setItem("secondary_optimize_result", JSON.stringify(optimizeResult.data));
                localStorage.setItem("secondary_optimize_request", JSON.stringify(optimizePayload));
                
                toast.success(`Found ${candidates.length} optimized biological configurations! Redirecting...`);
                
                setTimeout(() => {
                    router.push("/ai-optimizer")
                }, 500);
            }
        } else {
            console.warn("Optimizer returned 0 candidates:", optimizeResult.data);
            toast.error(
                "AI could not find feasible biological configurations. Try increasing aeration or tank size.",
                { duration: 5000 }
            );
        }
      } else {
        console.error("Optimization result status:", optimizeResult.status);
        toast.error(optimizeResult.message || "Failed to run biological optimization.");
      }

    } catch (error) {
      console.error("Optimization failed:", error)
      toast.error("Failed to connect to AI Optimizer.")
    } finally {
      setIsOptimizing(false)
    }
  }

  // --- Print / PDF Handler (Dependency Free) ---
  const handlePrintReport = () => {
    if (!simulationResults) {
        toast.error("Please run the simulation first.");
        return;
    }
    // Browser native print will generate the PDF
    window.print();
  }

  // --- New CSV Download Handler ---
  const handleDownloadCSV = () => {
    if (!simulationResults || !simulationResults.outputs) {
        toast.error("No simulation results available to download.");
        return;
    }

    const outputs = simulationResults.outputs;
    
    // Define all parameters to be included in the CSV with their friendly names and units
    const parameters = [
        // Influent Data (Using data stored in state for consistency)
        { key: 'Q_mld', name: 'Flow Rate (Q)', value: lastSecondaryPayload?.Q_bio_mld || 15.0, unit: 'MLD' },
        { key: 'BOD_in', name: 'BOD Initial (Post-Primary)', value: afterPrimary.BOD, unit: 'mg/L' },
        { key: 'COD_in', name: 'COD Initial (Post-Primary)', value: afterPrimary.COD, unit: 'mg/L' },
        { key: 'NH4_in', name: 'NH4 Initial (Post-Primary)', value: lastSecondaryPayload?.NH4_in_mgL || 35.0, unit: 'mg/L' },
        { key: 'NO3_in', name: 'NO3 Initial (Post-Primary)', value: afterPrimary.nitrates, unit: 'mg/L' },
        
        // AS Configuration
        ...activatedSludgeParams.map(p => ({ key: `AS_Config_${p.name.split(' ')[0]}`, name: `AS - ${p.name}`, value: p.value, unit: p.unit })),
        
        // Biofilter Configuration
        ...biofilterParams.map(p => ({ key: `BF_Config_${p.name.split(' ')[0]}`, name: `BF - ${p.name}`, value: p.value, unit: p.unit })),

        // AS Results
        { key: 'BOD_eff_AS_pct', name: 'BOD Removal Efficiency (AS)', value: outputs.BOD_eff_AS_pct, unit: '%' },
        { key: 'COD_eff_AS_pct', name: 'COD Removal Efficiency (AS)', value: outputs.COD_eff_AS_pct, unit: '%' },
        { key: 'NH4_eff_AS_pct', name: 'NH4 Removal Efficiency (AS)', value: outputs.NH4_eff_AS_pct, unit: '%' },
        { key: 'BOD_after_AS_mgL', name: 'BOD Concentration After AS', value: outputs.BOD_after_AS_mgL, unit: 'mg/L' },
        { key: 'COD_after_AS_mgL', name: 'COD Concentration After AS', value: outputs.COD_after_AS_mgL, unit: 'mg/L' },
        { key: 'NH4_after_AS_mgL', name: 'NH4 Concentration After AS', value: outputs.NH4_after_AS_mgL, unit: 'mg/L' },
        { key: 'ASP_energy_kwh_day', name: 'Energy Consumption (AS)', value: outputs.ASP_energy_kwh_day, unit: 'kWh/day' },
        
        // Biofilter Results
        { key: 'NH4_eff_bio_pct', name: 'NH4 Removal Efficiency (Biofilter)', value: outputs.NH4_eff_bio_pct, unit: '%' },
        { key: 'BOD_polish_eff_pct', name: 'BOD Polishing Removal Eff', value: outputs.BOD_polish_eff_pct, unit: '%' },
        { key: 'COD_polish_eff_pct', name: 'COD Polishing Removal Eff', value: outputs.COD_polish_eff_pct, unit: '%' },
        { key: 'NO3_reduction_eff_pct', name: 'NO3 Reduction Efficiency', value: outputs.NO3_reduction_eff_pct, unit: '%' },
        { key: 'biofilter_energy_kwh_day', name: 'Energy Consumption (Biofilter)', value: outputs.biofilter_energy_kwh_day, unit: 'kWh/day' },

        // Final/Total Results
        { key: 'BOD_total_eff_pct', name: 'Total BOD Removal Efficiency', value: outputs.BOD_total_eff_pct, unit: '%' },
        { key: 'COD_total_eff_pct', name: 'Total COD Removal Efficiency', value: outputs.COD_total_eff_pct, unit: '%' },
        { key: 'NH4_total_eff_pct', name: 'Total NH4 Removal Efficiency', value: outputs.NH4_total_eff_pct, unit: '%' },
        { key: 'system_efficiency_pct', name: 'Overall System Efficiency', value: outputs.system_efficiency_pct, unit: '%' },
        { key: 'oxygen_utilization_pct', name: 'Oxygen Utilization Efficiency', value: outputs.oxygen_utilization_pct, unit: '%' },
        { key: 'total_bio_energy_kwh_day', name: 'Total Biological Energy Consumption', value: outputs.total_bio_energy_kwh_day, unit: 'kWh/day' },
        
        // Final Effluent Quality
        { key: 'BOD_final_bio_mgL', name: 'BOD Final Concentration', value: outputs.BOD_final_bio_mgL, unit: 'mg/L' },
        { key: 'COD_final_bio_mgL', name: 'COD Final Concentration', value: outputs.COD_final_bio_mgL, unit: 'mg/L' },
        { key: 'NH4_final_mgL', name: 'NH4 Final Concentration', value: outputs.NH4_final_mgL, unit: 'mg/L' },
        { key: 'NO3_final_mgL', name: 'NO3 Final Concentration', value: outputs.NO3_final_mgL, unit: 'mg/L' },
    ];
    
    // Create CSV content
    const csvHeader = ["Parameter", "Value", "Unit"];
    const csvRows = parameters.map(p => {
        const val = typeof p.value === 'number' ? p.value.toFixed(4) : p.value;
        return [p.name, val, p.unit].join(",");
    });

    const csvContent = "data:text/csv;charset=utf-8," 
        + csvHeader.join(",") + "\n"
        + csvRows.join("\n");

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", "biological_simulation_report.csv");
    document.body.appendChild(link); // Required for Firefox
    link.click();
    document.body.removeChild(link);
    
    toast.info("Simulation data downloaded as CSV.");
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-background via-card/20 to-background print:bg-white print:from-white print:to-white">
      <div className="print:hidden">
        <Header />
      </div>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 print:p-0 print:max-w-none">
        
        {/* Printable Title Block */}
        <div className="hidden print:block mb-8 border-b pb-4">
            <h1 className="text-3xl font-bold text-gray-900">Biological Treatment Simulation Report</h1>
            <p className="text-gray-500 mt-2">Generated on {new Date().toLocaleString()}</p>
        </div>

        {/* Progress Indicator - Hide on Print */}
        <div className="print:hidden">
            <ProgressIndicator stages={treatmentStages} currentStageId="biological" />
        </div>

        {/* Hero Section */}
        <Card className="glass-effect p-8 border-border/50 mb-12 overflow-hidden print:border print:shadow-none print:break-inside-avoid">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-center">
            <div className="relative h-80 rounded-lg overflow-hidden print:hidden">
              <img
                src="/activated-sludge-aeration-tank-biological-wastewat.jpg"
                alt="Biological Treatment Aeration Tank"
                className="w-full h-full object-cover"
              />
            </div>
            <div>
              <h1 className="text-4xl font-bold mb-4 bg-gradient-to-r from-primary via-secondary to-accent bg-clip-text text-transparent print:text-black print:bg-none">
                Secondary Treatment
              </h1>
              <p className="text-lg text-muted-foreground mb-6 print:text-gray-700">
                Secondary treatment uses microorganisms to consume dissolved organic matter and nutrients. Activated
                sludge processes and biofilters remove BOD, COD, and nitrogen compounds biologically.
              </p>
              <div className="flex gap-4">
                <div className="text-center print:border print:p-2 print:rounded">
                  <div className="text-3xl font-bold text-accent print:text-black">
                    {simulationResults?.outputs?.BOD_total_eff_pct 
                      ? `${simulationResults.outputs.BOD_total_eff_pct.toFixed(1)}%` 
                      : "85-95%"}
                  </div>
                  <div className="text-xs text-muted-foreground print:text-gray-600">BOD Removal</div>
                </div>
                <div className="text-center print:border print:p-2 print:rounded">
                  <div className="text-3xl font-bold text-accent print:text-black">
                    {simulationResults?.outputs?.NH4_total_eff_pct 
                      ? `${simulationResults.outputs.NH4_total_eff_pct.toFixed(1)}%` 
                      : "75-90%"}
                  </div>
                  <div className="text-xs text-muted-foreground print:text-gray-600">NH4 Reduction</div>
                </div>
              </div>
            </div>
          </div>
        </Card>

        {/* Overview - Hide on Print */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-12 print:hidden">
          <Card className="glass-effect p-6 border-border/50">
            <div className="text-sm text-muted-foreground mb-2">Secondary Treatment 1</div>
            <div className="text-2xl font-bold text-primary mb-1">Activated Sludge</div>
            <p className="text-xs text-muted-foreground">Organic matter removal via microorganism metabolism</p>
          </Card>
          <Card className="glass-effect p-6 border-border/50">
            <div className="text-sm text-muted-foreground mb-2">Secondary Treatment 2</div>
            <div className="text-2xl font-bold text-secondary mb-1">Biofilter</div>
            <p className="text-xs text-muted-foreground">Nitrification through fixed film biofilms</p>
          </Card>
        </div>

        {/* Visual Representation Section for Biological Processes - Hide on Print */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-12 print:hidden">
          <Card className="glass-effect p-6 border-border/50">
            <div className="relative h-56 rounded-lg overflow-hidden mb-4">
              <img
                src="/activated-sludge-process-microorganisms-bacteria-w.jpg"
                alt="Activated Sludge Microorganisms"
                className="w-full h-full object-cover"
              />
            </div>
            <h3 className="text-lg font-semibold mb-2 text-primary">Activated Sludge Process</h3>
            <p className="text-sm text-muted-foreground mb-3">
              Billions of bacteria and microorganisms consume organic matter in aerated tanks. Mixed liquor is
              continuously aerated to provide oxygen for aerobic digestion.
            </p>
          </Card>

          <Card className="glass-effect p-6 border-border/50">
            <div className="relative h-56 rounded-lg overflow-hidden mb-4">
              <img
                src="/trickling-filter-biofilter-wastewater-nitrificatio.jpg"
                alt="Trickling Biofilter System"
                className="w-full h-full object-cover"
              />
            </div>
            <h3 className="text-lg font-semibold mb-2 text-secondary">Biofilter & Nitrification</h3>
            <p className="text-sm text-muted-foreground mb-3">
              Fixed-film systems where bacteria grow on media surfaces. Trickling filters or moving bed biofilm reactors
              (MBBR) oxidize ammonia to nitrate.
            </p>
          </Card>
        </div>

        {/* Before/After Comparison */}
        <Card className="glass-effect p-8 border-border/50 mb-12 print:shadow-none print:border print:break-inside-avoid">
          <WaterQualityComparison
            title="Secondary Treatment: Before → After Comparison"
            beforeData={afterPrimary}
            afterData={afterBiological}
            parameters={["BOD", "COD", "nitrates"]}
          />
        </Card>

        {/* Configuration Summary - PRINT ONLY */}
        <div className="hidden print:block mb-8">
            <h3 className="text-xl font-bold mb-4">Operational Configuration</h3>
            <div className="grid grid-cols-2 gap-4 text-sm">
                <div className="border p-4">
                    <h4 className="font-bold mb-2">Activated Sludge</h4>
                    {activatedSludgeParams.map(p => <div key={p.name} className="flex justify-between border-b py-1"><span>{p.name}</span><span>{p.value} {p.unit}</span></div>)}
                </div>
                <div className="border p-4">
                    <h4 className="font-bold mb-2">Biofilter</h4>
                    {biofilterParams.map(p => <div key={p.name} className="flex justify-between border-b py-1"><span>{p.name}</span><span>{p.value} {p.unit}</span></div>)}
                </div>
            </div>
        </div>

        {/* Biological Treatment Parameters - Hide on Print */}
        <div className="mb-6 print:hidden">
          <Card className="glass-effect p-6 border-border/50">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-bold">Secondary Treatment Parameters</h2>
              <div className="flex gap-3">
                <BiologicalInfluentDialog />
                <BiologicalAdvancedSettingsDialog 
                  activatedSludgeParams={activatedSludgeParams}
                  setActivatedSludgeParams={setActivatedSludgeParams}
                  biofilterParams={biofilterParams}
                  setBiofilterParams={setBiofilterParams}
                />
              </div>
            </div>
            <p className="text-sm text-muted-foreground">
              Configure influent water quality and advanced process settings for optimized biological treatment
            </p>
          </Card>
        </div>

        {/* === SIMULATION RESULTS VISUALIZATION === */}
        {simulationResults && (
          <div className="mb-12 animate-in fade-in slide-in-from-bottom-4 duration-700">
            <Card className="glass-effect p-6 border-primary/20 bg-primary/5 print:bg-white print:border-gray-200 print:shadow-none print:break-inside-avoid">
              
              {/* --- HEADER WITH DOWNLOAD BUTTONS --- */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-6 gap-4">
                <h3 className="text-xl font-bold flex items-center gap-2 text-primary print:text-black">
                  <Activity className="w-6 h-6 print:hidden" /> 
                  Simulation Results Summary
                </h3>

                {/* Updated Download Buttons Group */}
                <div className="flex gap-3"> 
                    <Button 
                        onClick={handleDownloadCSV} 
                        variant="outline" 
                        size="sm" 
                        className="gap-2 border-primary/30 hover:bg-primary/10 print:hidden"
                    >
                        <Download className="w-4 h-4" />
                        Download CSV
                    </Button>
                    <Button 
                        onClick={handlePrintReport} 
                        variant="outline" 
                        size="sm" 
                        className="gap-2 border-primary/30 hover:bg-primary/10 print:hidden"
                    >
                        <Printer className="w-4 h-4" />
                        Print / Save as PDF
                    </Button>
                </div>
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="bg-card/50 p-4 rounded-lg border border-border/50 print:bg-white print:border-gray-300">
                  <div className="text-sm text-muted-foreground mb-1">ASP BOD Removal</div>
                  <div className="text-2xl font-bold text-foreground print:text-black">
                    {simulationResults.outputs?.BOD_eff_AS_pct?.toFixed(1)}%
                  </div>
                  <div className="text-xs text-muted-foreground mt-1 flex items-center gap-1">
                    <CheckCircle2 className="w-3 h-3 text-green-500 print:hidden"/> Target: &gt;85%
                  </div>
                </div>

                <div className="bg-card/50 p-4 rounded-lg border border-border/50 print:bg-white print:border-gray-300">
                  <div className="text-sm text-muted-foreground mb-1">ASP NH4 Removal</div>
                  <div className="text-2xl font-bold text-foreground print:text-black">
                    {simulationResults.outputs?.NH4_eff_AS_pct?.toFixed(1)}%
                  </div>
                  <div className="text-xs text-muted-foreground mt-1">Aeration Tank</div>
                </div>

                <div className="bg-card/50 p-4 rounded-lg border border-border/50 print:bg-white print:border-gray-300">
                  <div className="text-sm text-muted-foreground mb-1">Biofilter NH4 Rem.</div>
                  <div className="text-2xl font-bold text-foreground print:text-black">
                    {simulationResults.outputs?.NH4_eff_bio_pct?.toFixed(1)}%
                  </div>
                  <div className="text-xs text-muted-foreground mt-1">Nitrification</div>
                </div>

                <div className="bg-card/50 p-4 rounded-lg border border-border/50 print:bg-white print:border-gray-300">
                  <div className="text-sm text-muted-foreground mb-1">Total Energy</div>
                  <div className="text-2xl font-bold text-yellow-500 flex items-center gap-1 print:text-black">
                    {simulationResults.outputs?.total_bio_energy_kwh_day?.toFixed(1)} <Zap className="w-4 h-4 print:hidden"/>
                  </div>
                  <div className="text-xs text-muted-foreground mt-1">kWh / day</div>
                </div>

                <div className="bg-card/50 p-4 rounded-lg border border-border/50 print:bg-white print:border-gray-300">
                  <div className="text-sm text-muted-foreground mb-1">Total BOD Removal</div>
                  <div className="text-2xl font-bold text-secondary print:text-black">
                    {simulationResults.outputs?.BOD_total_eff_pct?.toFixed(1)}%
                  </div>
                  <div className="text-xs text-muted-foreground mt-1">Combined Efficiency</div>
                </div>

                <div className="bg-card/50 p-4 rounded-lg border border-border/50 print:bg-white print:border-gray-300">
                  <div className="text-sm text-muted-foreground mb-1">Total NH4 Removal</div>
                  <div className="text-2xl font-bold text-secondary print:text-black">
                    {simulationResults.outputs?.NH4_total_eff_pct?.toFixed(1)}%
                  </div>
                  <div className="text-xs text-muted-foreground mt-1">Combined Efficiency</div>
                </div>
              </div>
            </Card>
          </div>
        )}

        {/* --- AI OPTIMIZER HANDOFF SECTION (Secondary) - Hide on Print --- */}
        {simulationResults && (
          <Card className="glass-effect p-6 border-dashed border-accent/60 bg-accent/5 mb-12 print:hidden">
            <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
              <div>
                <h3 className="text-lg font-semibold mb-1 flex items-center gap-2">
                  <Lightbulb className="w-5 h-5 text-accent" />
                  Further Optimization with AI Optimizer
                </h3>
                <p className="text-sm text-muted-foreground">
                  Use the current biological treatment configuration as a starting point and let the{" "}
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
                    onClick={handleOptimizeSecondary}
                    disabled={isOptimizing || !lastSecondaryPayload}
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

        {/* Activated Sludge - Hide on Print (Interactive) */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-12 print:hidden">
          <div className="space-y-6">
            <ProcessSimulator
              title="Activated Sludge Process"
              description="Configure mixed liquor suspended solids (MLSS), sludge retention time, and aeration for optimal organic matter removal"
              parameters={activatedSludgeParams}
              stage="biological"
              processType="activatedSludge"
            />
          </div>

          <Card className="glass-effect p-6 border-border/50 bg-gradient-to-br from-primary/5 to-secondary/5">
            <div className="flex items-start justify-between mb-4">
                <div>
                    <h3 className="text-lg font-semibold mb-2 text-primary">🦠 Activated Sludge Digital Twin</h3>
                    <p className="text-sm text-muted-foreground">
                        4D simulation (3D + Time) with biochemical and hydraulic models for the Aeration Basin and Clarifier
                    </p>
                </div>
            </div>

            <div className="space-y-4">
                <div className="grid grid-cols-2 gap-4 text-sm">
                    <div className="bg-background/50 rounded-lg p-3">
                        <div className="text-xs text-muted-foreground mb-1">Biological Model</div>
                        <div className="font-semibold text-accent">ASM1/ASM3 Kinetics</div>
                    </div>
                    <div className="bg-background/50 rounded-lg p-3">
                        <div className="text-xs text-muted-foreground mb-1">Visualization Engine</div>
                        <div className="font-semibold text-accent">Unity/Unreal Engine</div>
                    </div>
                </div>

                <div className="bg-background/50 rounded-lg p-4 space-y-2">
                    <div className="text-xs font-medium text-muted-foreground uppercase tracking-wide">Key Functions</div>
                    <ul className="text-sm space-y-1 text-muted-foreground">
                        <li className="flex items-center gap-2">
                            <span className="text-accent">•</span>
                            Dynamic simulation of **MLSS** and **Sludge Blanket Level**
                        </li>
                        <li className="flex items-center gap-2">
                            <span className="text-accent">•</span>
                            Prediction of concentrations
                        </li>
                        <li className="flex items-center gap-2">
                            <span className="text-accent">•</span>
                            **Energy optimization** via DO setpoint control modeling
                        </li>
                        <li className="flex items-center gap-2">
                            <span className="text-accent">•</span>
                            Interactive controls for **RAS/WAS flow rates** and **Aeration**
                        </li>
                    </ul>
                </div>
                <ActivatedSludgeDigitalTwinDialog />
            </div>
        </Card>
        </div>

        {/* Biofilter - Hide on Print (Interactive) */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-12 print:hidden">
          <Card className="glass-effect p-6 border-border/50 bg-gradient-to-br from-secondary/5 to-accent/5">
            <div className="flex items-start justify-between mb-4">
                <div>
                    <h3 className="text-lg font-semibold mb-2 text-secondary">🦠 Biofilter Digital Twin</h3>
                    <p className="text-sm text-muted-foreground">
                        3D simulation of fixed-film processes (e.g., Trickling Filters, MBBR) for Nitrification performance
                    </p>
                </div>
            </div>

            <div className="space-y-4">
                <div className="grid grid-cols-2 gap-4 text-sm">
                    <div className="bg-background/50 rounded-lg p-3">
                        <div className="text-xs text-muted-foreground mb-1">Kinetic Model</div>
                        <div className="font-semibold text-accent">Fixed-Film Kinetics</div>
                    </div>
                    <div className="bg-background/50 rounded-lg p-3">
                        <div className="text-xs text-muted-foreground mb-1">Key Process</div>
                        <div className="font-semibold text-accent">Nitrification/Denitrification</div>
                    </div>
                </div>

                <div className="bg-background/50 rounded-lg p-4 space-y-2">
                    <div className="text-xs font-medium text-muted-foreground uppercase tracking-wide">Key Functions</div>
                    <ul className="text-sm space-y-1 text-muted-foreground">
                        <li className="flex items-center gap-2">
                            <span className="text-accent">•</span>
                            Visualization of **Biofilm Thickness** and distribution
                        </li>
                        <li className="flex items-center gap-2">
                            <span className="text-accent">•</span>
                            Simulation of **Ammonia removal rate** versus HRT
                        </li>
                        <li className="flex items-center gap-2">
                            <span className="text-accent">•</span>
                            Calculation of **Air Flow Rate** efficiency and cost
                        </li>
                        <li className="flex items-center gap-2">
                            <span className="text-accent">•</span>
                            Interactive controls for **Filter Depth** and **Hydraulic Loading Rate**
                        </li>
                    </ul>
                </div>
                <BiofilterDigitalTwinDialog />
            </div>
        </Card>

          <div className="space-y-6">
            <ProcessSimulator
              title="Biofilter Process"
              description="Optimize biofilter depth, air flow, and hydraulic retention time for nitrification"
              parameters={biofilterParams}
              stage="biological"
              processType="biofilter"
            />
          </div>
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
                        Running Biological Simulation...
                    </>
                ) : (
                    "Run AI Simulation"
                )}
            </Button>
        </div>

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
                            {key.replace(/_/g, ' ')}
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
                    <p>Run the simulation to see AI-generated optimization strategies for Activated Sludge and Biofilters.</p>
                </div>
            )}
            </Card>
        )}

        {/* Navigation - Hide on Print */}
        <div className="flex justify-between mt-12 print:hidden">
          <Button asChild variant="outline" className="border-border hover:bg-card bg-transparent">
            <Link href="/primary-treatment">
              ← Back to Primary Treatment
            </Link>
          </Button>
          <Button asChild className="bg-primary hover:bg-primary/90">
            <Link href="/tertiary-systems">
              Next: Tertiary Systems →
            </Link>
          </Button>
        </div>
      </main>
    </div>
  )
}