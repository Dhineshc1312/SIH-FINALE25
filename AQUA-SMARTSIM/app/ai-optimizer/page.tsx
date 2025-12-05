"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { Header } from "@/components/header"
import { Card, CardContent, CardHeader } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { 
  Brain, 
  Activity, 
  ArrowLeft, 
  CheckCircle2, 
  Zap, 
  Droplets, 
  Filter, 
  BarChart3, 
  Trophy,
  AlertCircle,
  ThumbsUp,
  RefreshCw,
  Bug,
  Wind,
  Microscope,
  Sun,
  TestTube,
  Download,
  Info,
  Leaf,
  Factory,
  GlassWater
} from "lucide-react"

// --- Types ---

type Candidate = {
  inputs: Record<string, number>
  outputs: Record<string, number>
  score?: number
  feasible?: boolean
  recommendations?: Record<string, string[]>
  recommended_reuse_category?: string 
  calculatedEnergy?: number
  calculatedEfficiency?: number
  rankingScore?: number
}

// --- Helpers ---

const PERCENT_KEYS = ["pct", "percent", "eff_pct", "efficiency"]

function isPercentKey(key: string) {
  const lower = key.toLowerCase()
  return PERCENT_KEYS.some((p) => lower.includes(p))
}

function formatKeyName(key: string) {
  let formatted = key
    .replace(/_eff_pct/g, " Efficiency")
    .replace(/_pct/g, "") 
    .replace(/_kwh_day/g, " (kWh/d)")
    .replace(/_mgL/g, " (mg/L)")
    .replace(/_ugL/g, " (µg/L)")
    .replace(/_NTU/g, " (NTU)")
    .replace(/_CFU_100mL/g, " (CFU/100mL)")
    .replace(/_mJcm2/g, " (mJ/cm²)")
    .replace(/_m3min/g, " (m³/min)")
    
  return formatted
    .split('_')
    .map(word => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ')
    .trim()
}

function formatValue(key: string, value: unknown) {
  if (value === undefined || value === null || value === "undefined") {
    return "—"
  }
  
  if (typeof value === "number") {
    let displayValue = value
    const lowerKey = key.toLowerCase()
    
    if (
        lowerKey.includes("energy") || 
        lowerKey.includes("dose") || 
        lowerKey.includes("pressure") ||
        lowerKey.includes("cost")
    ) {
        displayValue = Math.abs(value)
    }
    else if (
        lowerKey.includes("ecoli") || 
        lowerKey.includes("turbidity") || 
        lowerKey.includes("bod") || 
        lowerKey.includes("cod") ||
        lowerKey.includes("pollutant") ||
        lowerKey.includes("tss") || 
        lowerKey.includes("nh4") ||
        lowerKey.includes("no3") ||
        lowerKey.includes("tp")
    ) {
        displayValue = Math.max(0, value)
    }

    const formatted = displayValue.toFixed(2)
    return isPercentKey(key) ? `${formatted}%` : formatted
  }
  return String(value)
}

function MetricRow({ label, value, highlight = false }: { label: string; value: React.ReactNode; highlight?: boolean }) {
  return (
    <div className={`flex items-center justify-between py-1.5 ${highlight ? "bg-accent/10 -mx-2 px-2 rounded" : ""}`}>
      <span className="text-xs text-muted-foreground capitalize truncate max-w-[70%]">
        {label}
      </span>
      <span className={`text-sm font-medium ${highlight ? "text-accent" : "text-foreground"}`}>
        {value}
      </span>
    </div>
  )
}

function ReuseBadge({ category }: { category?: string }) {
    if (!category) return null;

    let styles = "bg-gray-100 text-gray-700 border-gray-200";
    let Icon = Droplets;

    if (category === "Agricultural Reuse") {
        styles = "bg-green-100 text-green-800 border-green-200 dark:bg-green-900/30 dark:text-green-300 dark:border-green-800";
        Icon = Leaf;
    } else if (category === "Industrial Reuse") {
        styles = "bg-blue-100 text-blue-800 border-blue-200 dark:bg-blue-900/30 dark:text-blue-300 dark:border-blue-800";
        Icon = Factory;
    } else if (category === "Potable Reuse") {
        styles = "bg-cyan-100 text-cyan-800 border-cyan-200 dark:bg-cyan-900/30 dark:text-cyan-300 dark:border-cyan-800";
        Icon = GlassWater;
    }

    return (
        <div className={`flex items-center gap-1.5 px-2.5 py-1 rounded-md border text-xs font-semibold ${styles}`}>
            <Icon className="w-3.5 h-3.5" />
            {category}
        </div>
    );
}

// --- Helper: Extract Metrics (With Robust Fallbacks) ---
function getCandidateMetrics(outputs: Record<string, number>, stage: string) {
    let energy = 0
    let efficiency = 0

    const findVal = (keys: string[]) => {
        for (const k of keys) {
            if (outputs[k] !== undefined) return outputs[k];
        }
        return 0;
    };

    if (stage === "primary") {
        const e1 = outputs["screen_energy_kwh_day"] || 0
        const e2 = outputs["grit_energy_kwh_day"] || 0
        const e3 = outputs["sed_energy_kwh_day"] || 0
        const e4 = outputs["daf_energy_kwh_day"] || 0
        energy = Math.abs(e1 + e2 + e3 + e4) 
        
        efficiency = findVal(["sed_TSS_removal_eff_pct", "TSS_removal_eff_pct", "TSS_removal_efficiency"]);
    } 
    else if (stage === "secondary") {
        energy = Math.abs(outputs["total_bio_energy_kwh_day"] || 0)
        efficiency = findVal(["BOD_total_eff_pct", "BOD_removal_eff_pct", "COD_total_eff_pct"]);
    } 
    else if (stage === "tertiary") {
        energy = Math.abs(outputs["tertiary_total_energy_kwh_day"] || 0)
        efficiency = findVal(["overall_pathogen_removal_pct", "pathogen_removal_pct", "turbidity_removal_membrane_pct"]);
    }

    return { energy, efficiency }
}

// --- Stage Configuration ---
const STAGE_CONFIG = {
  primary: {
    label: "Primary Treatment",
    inputKeys: [
      { key: "coagulant_dose_mgL", label: "Coagulant Dose" },
      { key: "polymer_dose_mgL", label: "Polymer Dose" },
      { key: "recycle_ratio_pct", label: "Recycle Ratio" }
    ],
    outputKeys: [
      "screen_TSS_removal_eff_pct",
      "sed_TSS_removal_eff_pct",
      "daf_TSS_removal_eff_pct",
      "BOD5_final_mgL",
      "TSS_final_mgL"
    ],
    heroMetrics: [
      { key: "TSS_final_mgL", icon: Filter, label: "Final TSS" },
      { key: "BOD5_final_mgL", icon: Droplets, label: "Final BOD5" },
      { key: "screen_energy_kwh_day", icon: Zap, label: "Screen Energy" },
      { key: "daf_energy_kwh_day", icon: Zap, label: "DAF Energy" },
    ]
  },
  secondary: {
    label: "Secondary Treatment",
    inputKeys: [
      { key: "aeration_rate_m3min", label: "Aeration Rate" },
      { key: "DO_mgL", label: "Dissolved Oxygen" },
      { key: "MLSS_mgL", label: "MLSS" },
      { key: "SRT_days", label: "SRT" }
    ],
    outputKeys: [
      "BOD_total_eff_pct",
      "NH4_total_eff_pct",
      "BOD_eff_AS_pct",
      "NH4_eff_bio_pct",
      "total_bio_energy_kwh_day"
    ],
    heroMetrics: [
      { key: "BOD_total_eff_pct", icon: Droplets, label: "Total BOD Removal" },
      { key: "NH4_total_eff_pct", icon: Microscope, label: "Total NH4 Removal" },
      { key: "total_bio_energy_kwh_day", icon: Zap, label: "Total Energy" },
      { key: "BOD_eff_AS_pct", icon: Wind, label: "Aeration Efficiency" },
    ]
  },
  tertiary: {
    label: "Tertiary Treatment",
    inputKeys: [
      { key: "UV_dose_mJcm2", label: "UV Dose" },
      { key: "ozone_dose_mgL", label: "Ozone Dose" },
      { key: "membrane_pore_size_um", label: "Pore Size" },
      { key: "filtration_pressure_bar", label: "Filtration Pressure" }
    ],
    outputKeys: [
      "turbidity_final_NTU",
      "Ecoli_final_CFU_100mL",
      "micropollutant_final_ugL",
      "tertiary_total_energy_kwh_day"
    ],
    heroMetrics: [
      { key: "turbidity_final_NTU", icon: Filter, label: "Final Turbidity" },
      { key: "Ecoli_final_CFU_100mL", icon: Bug, label: "Final E. Coli" },
      { key: "micropollutant_final_ugL", icon: TestTube, label: "Micropollutants" },
      { key: "tertiary_total_energy_kwh_day", icon: Sun, label: "Advanced Energy" },
    ]
  }
}

export default function AIOptimizerPage() {
  const [candidates, setCandidates] = useState<Candidate[]>([])
  const [meta, setMeta] = useState<{ stage?: string; mode?: string }>({})
  const [loading, setLoading] = useState(true)
  const [debugLog, setDebugLog] = useState<string[]>([])
  const [detectedStage, setDetectedStage] = useState<"primary" | "secondary" | "tertiary">("primary")

  const addLog = (msg: string) => setDebugLog(prev => [...prev, msg])

  useEffect(() => {
    if (typeof window === "undefined") return

    try {
      // 1. Check which system sent us here
      const source = window.localStorage.getItem("optimization_source")
      
      let rawResult = null
      
      if (source === "tertiary") {
          rawResult = window.localStorage.getItem("tertiary_optimize_result")
      } else {
          // Default to primary if not explicitly tertiary (or if source is 'primary')
          rawResult = window.localStorage.getItem("primary_optimize_result")
      }

      addLog(rawResult ? `Loaded data for source: ${source}` : "❌ No data found")

      if (rawResult) {
        let parsed = JSON.parse(rawResult)
        
        if (parsed.data && (Array.isArray(parsed.data) || parsed.data.candidates)) {
             parsed = parsed.data
        }

        let extractedCandidates: Candidate[] = []
        let stageMode = parsed.mode || "balanced"
        let stageType = "primary"

        if (Array.isArray(parsed)) {
          extractedCandidates = parsed
        } else if (parsed.candidates && Array.isArray(parsed.candidates)) {
          extractedCandidates = parsed.candidates
          setMeta({ stage: parsed.stage, mode: parsed.mode })
          stageMode = parsed.mode || "balanced"
        } else {
          const possibleArray = Object.values(parsed).find(val => Array.isArray(val))
          if (possibleArray && (possibleArray as any[]).length > 0) {
             extractedCandidates = possibleArray as Candidate[]
          }
        }

        // Detect Stage
        if (extractedCandidates.length > 0) {
            const firstInputs = extractedCandidates[0].inputs || {}
            const firstOutputs = extractedCandidates[0].outputs || {}
            
            // Explicit detection to prevent mismatch
            if (("UV_dose_mJcm2" in firstInputs || "ozone_dose_mgL" in firstInputs) && source === "tertiary") {
                stageType = "tertiary"
            } else if ("aeration_rate_m3min" in firstInputs || "MLSS_mgL" in firstInputs) {
                stageType = "secondary"
            } else {
                stageType = "primary"
            }
            setDetectedStage(stageType as any)
            addLog(`Detected Stage: ${stageType}`)
        }

        // Ranking Logic
        const processedCandidates = extractedCandidates.map(c => {
            const { energy, efficiency } = getCandidateMetrics(c.outputs, stageType)
            
            let rankingScore = 0
            const mode = stageMode.toLowerCase()
            
            if (mode.includes("energy")) {
                rankingScore = -1 * energy
            } 
            else if (mode.includes("efficiency")) {
                // For Efficiency Mode: Use the raw Score from backend if available
                rankingScore = c.score !== undefined ? c.score : efficiency
            } 
            else {
                // Balanced: Weight efficiency higher
                rankingScore = (efficiency * 2) - (energy * 0.5)
            }

            return {
                ...c,
                calculatedEnergy: energy,
                calculatedEfficiency: efficiency,
                rankingScore: rankingScore
            }
        })

        // Sort descending by score
        processedCandidates.sort((a, b) => (b.rankingScore || 0) - (a.rankingScore || 0))

        setCandidates(processedCandidates)
      }
    } catch (err) {
      console.error("Failed to read optimization data", err)
      addLog(`❌ Critical Error: ${err}`)
    } finally {
      setLoading(false)
    }
  }, [])

  const bestCandidate: Candidate | null = candidates.length > 0 ? candidates[0] : null
  const currentConfig = STAGE_CONFIG[detectedStage]

  // Dynamic Label logic
  const getTopMetricLabel = () => {
    const mode = meta.mode?.toLowerCase() || "balanced"
    if (mode.includes("energy")) return "Total Energy (kWh/d)"
    if (mode.includes("efficiency")) return "Optimization Score"
    return "Balanced Index Score" 
  }

  // Dynamic Value Logic
  const getTopMetricValue = (candidate: Candidate) => {
    const mode = meta.mode?.toLowerCase() || "balanced"
    
    // For Energy mode
    if (mode.includes("energy")) {
        return candidate.calculatedEnergy?.toFixed(2) || "—"
    }
    
    // For Efficiency mode
    if (mode.includes("efficiency")) {
        const score = candidate.rankingScore ?? 0
        return score.toFixed(1) 
    }
    
    // For Balanced score
    if (candidate.rankingScore === undefined) return "—"
    return candidate.rankingScore.toFixed(2)
  }

  const hasRecommendations = 
    bestCandidate?.recommendations && 
    Object.keys(bestCandidate.recommendations).length > 0;

  const handleDownloadReport = () => {
    window.print();
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-background via-muted/20 to-background">
        <Header />
        <main className="flex flex-col items-center justify-center min-h-[60vh] gap-4 text-muted-foreground">
          <Brain className="w-12 h-12 text-primary animate-pulse" />
          <p className="text-lg font-medium">Loading AI Results...</p>
        </main>
      </div>
    )
  }

  if (candidates.length === 0) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-background via-muted/20 to-background">
        <Header />
        <main className="max-w-4xl mx-auto px-6 py-16">
          <Card className="flex flex-col items-center justify-center p-12 text-center border-dashed">
            <div className="rounded-full bg-muted p-4 mb-4">
              <Brain className="w-10 h-10 text-muted-foreground" />
            </div>
            <h2 className="text-2xl font-bold mb-2">No Candidates Found</h2>
            <p className="text-muted-foreground mb-8 max-w-md">
              We couldn't retrieve the optimization candidates.
            </p>
            
            <div className="w-full max-w-md bg-slate-950 text-slate-50 p-4 rounded-md text-left text-xs font-mono overflow-auto max-h-64 mb-6 border border-slate-800">
                <div className="flex items-center gap-2 mb-2 text-slate-400 font-bold border-b border-slate-800 pb-2">
                    <Bug className="w-3 h-3" /> Debug Log
                </div>
                {debugLog.map((log, i) => (
                    <div key={i} className="mb-1">{log}</div>
                ))}
            </div>

            <div className="flex gap-4">
                <Button variant="outline" onClick={() => window.location.reload()}>
                    <RefreshCw className="w-4 h-4 mr-2"/> Retry
                </Button>
                <Button asChild>
                <Link href="/tertiary-systems">
                    <ArrowLeft className="w-4 h-4 mr-2" />
                    Return to Dashboard
                </Link>
                </Button>
            </div>
          </Card>
        </main>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-zinc-950">
      
      {/* PRINT LAYOUT */}
      <div className="hidden print:block p-8 bg-white text-black">
        <div className="mb-8 border-b pb-4">
            <h1 className="text-3xl font-bold mb-2">AI Optimization Report</h1>
            <p className="text-lg text-gray-600">Stage: {currentConfig.label}</p>
            <p className="text-sm text-gray-500">Generated on {new Date().toLocaleDateString()} at {new Date().toLocaleTimeString()}</p>
        </div>

        {bestCandidate && (
            <div className="space-y-8">
                <div className="flex justify-between items-center bg-gray-50 p-4 rounded border">
                    <div>
                        <h2 className="text-xl font-bold">Best Configuration Found</h2>
                        <p className="text-sm text-gray-600">Selected from {candidates.length} candidates based on {meta.mode || "balanced"} mode.</p>
                    </div>
                    <div className="text-right">
                        <span className="text-xs uppercase tracking-wider text-gray-500">{getTopMetricLabel()}</span>
                        <div className="text-4xl font-bold text-blue-600">{getTopMetricValue(bestCandidate)}</div>
                    </div>
                </div>

                {/* Reuse Category for Print - Only if Tertiary */}
                {detectedStage === 'tertiary' && bestCandidate.recommended_reuse_category && (
                    <div className="p-4 border rounded bg-gray-50">
                        <span className="font-bold">Recommended Application: </span>
                        {bestCandidate.recommended_reuse_category}
                    </div>
                )}

                <div className="grid grid-cols-2 gap-8">
                    <div>
                        <h3 className="text-lg font-bold mb-3 border-b pb-1">Input Parameters</h3>
                        <table className="w-full text-sm">
                            <tbody>
                                {Object.entries(bestCandidate.inputs).map(([key, val]) => (
                                    <tr key={key} className="border-b border-gray-100">
                                        <td className="py-1 text-gray-600">{formatKeyName(key)}</td>
                                        <td className="py-1 font-medium text-right">{formatValue(key, val)}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                    <div>
                        <h3 className="text-lg font-bold mb-3 border-b pb-1">Predicted Outputs</h3>
                        <table className="w-full text-sm">
                            <tbody>
                                {Object.entries(bestCandidate.outputs).map(([key, val]) => (
                                    <tr key={key} className="border-b border-gray-100">
                                        <td className="py-1 text-gray-600">{formatKeyName(key)}</td>
                                        <td className="py-1 font-medium text-right">{formatValue(key, val)}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>

                <div>
                    <h3 className="text-lg font-bold mb-3 border-b pb-1">AI Recommendations</h3>
                    {hasRecommendations ? (
                        <div className="grid grid-cols-1 gap-4">
                            {Object.entries(bestCandidate!.recommendations!).map(([stage, msgs]) => (
                                <div key={stage} className="bg-gray-50 p-3 rounded">
                                    <h4 className="font-bold text-sm uppercase mb-1">{stage.replace(/_/g, " ")}</h4>
                                    <ul className="list-disc list-inside text-sm text-gray-700">
                                        {msgs.map((msg, i) => (
                                            <li key={i}>{msg}</li>
                                        ))}
                                    </ul>
                                </div>
                            ))}
                        </div>
                    ) : (
                        <div className="p-4 bg-gray-50 rounded text-sm text-gray-600 italic">
                            No specific recommendations. The system is operating within optimal parameters for this configuration.
                        </div>
                    )}
                </div>
            </div>
        )}
        <div className="mt-12 pt-4 border-t text-center text-xs text-gray-400">
            Generated by AquaSmart AI Engine
        </div>
      </div>

      {/* SCREEN LAYOUT */}
      <div className="print:hidden">
        <Header />

        <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
            <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
            <div>
                <div className="flex items-center gap-2 mb-2">
                <Badge variant="outline" className="bg-primary/10 text-primary border-primary/20">
                    <Brain className="w-3 h-3 mr-1" />
                    AI Analysis Complete
                </Badge>
                <span className="text-xs text-muted-foreground uppercase tracking-wider font-medium">
                    {meta.mode ?? "Optimized"} Mode
                </span>
                </div>
                <h1 className="text-3xl font-bold text-foreground">Optimization Results</h1>
                <p className="text-muted-foreground text-sm mt-1">
                Showing results for <span className="font-semibold text-accent">{currentConfig.label}</span>. Evaluated {candidates.length} configurations.
                </p>
            </div>
            <div className="flex gap-2">
                <Button variant="outline" size="sm" onClick={handleDownloadReport} className="bg-background">
                    <Download className="w-4 h-4 mr-2" />
                    Download Report (PDF)
                </Button>
                <Button asChild variant="ghost" size="sm">
                    <Link href={detectedStage === "primary" ? "/primary-treatment" : detectedStage === "secondary" ? "/biological-process" : "/tertiary-systems"}>
                    <ArrowLeft className="w-4 h-4 mr-2" />
                    Back to {detectedStage === "primary" ? "Primary" : detectedStage === "secondary" ? "Secondary" : "Tertiary"}
                    </Link>
                </Button>
            </div>
            </div>

            {/* --- BEST CANDIDATE HERO SECTION --- */}
            {bestCandidate && (
            <div className="relative group">
                <div className="absolute -inset-0.5 bg-gradient-to-r from-blue-500 to-indigo-500 rounded-2xl blur opacity-30 group-hover:opacity-50 transition duration-500"></div>
                <Card className="relative border-0 shadow-lg overflow-hidden">
                <div className="absolute top-0 right-0 p-6 opacity-10">
                    <Trophy className="w-48 h-48 text-primary" />
                </div>
                
                <CardHeader className="border-b bg-card/50 pb-6 relative z-10">
                    <div className="flex items-center justify-between">
                    <div className="space-y-1">
                        <h2 className="text-2xl font-bold flex items-center gap-2 text-primary">
                        <Trophy className="w-6 h-6 fill-current" />
                        Recommended Configuration
                        </h2>
                        <div className="flex flex-col gap-1">
                            <p className="text-sm text-muted-foreground">
                            This configuration achieved the highest {meta.mode === 'energy' ? 'energy efficiency' : 'combined score'} based on your constraints.
                            </p>
                            {/* Reuse Category Badge (Only for Tertiary) */}
                            {detectedStage === 'tertiary' && bestCandidate.recommended_reuse_category && (
                                <div className="mt-2">
                                    <ReuseBadge category={bestCandidate.recommended_reuse_category} />
                                </div>
                            )}
                        </div>
                    </div>
                    <div className="text-right">
                        <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">{getTopMetricLabel()}</p>
                        <div className="text-4xl font-bold text-foreground tracking-tight">
                        {getTopMetricValue(bestCandidate)}
                        </div>
                    </div>
                    </div>
                </CardHeader>

                <CardContent className="p-6 md:p-8 grid gap-8 md:grid-cols-2 relative z-10 bg-card">
                    {/* Left Col: Key Metrics */}
                    <div className="space-y-6">
                    <h3 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-2">
                        <BarChart3 className="w-4 h-4" /> Projected Performance
                    </h3>
                    
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        {currentConfig.heroMetrics.map((metric) => {
                        const val = bestCandidate.outputs?.[metric.key];
                        return (
                            <div key={metric.key} className="bg-muted/30 rounded-lg p-3 border border-border/50">
                            <div className="flex items-center gap-2 mb-1.5">
                                <metric.icon className="w-4 h-4 text-primary/70" />
                                <span className="text-xs font-medium text-muted-foreground">{metric.label}</span>
                            </div>
                            <p className="text-lg font-bold text-foreground">
                                {formatValue(metric.key, val)} <span className="text-xs font-normal text-muted-foreground">{metric.key.includes("energy") ? "kWh/d" : ""}</span>
                            </p>
                            </div>
                        )
                        })}
                    </div>

                    {/* Comprehensive List snippet */}
                    <div className="bg-muted/20 rounded-lg border p-4 space-y-2">
                        <p className="text-xs font-semibold text-muted-foreground mb-3">Removal Efficiencies</p>
                        <div className="grid grid-cols-2 gap-x-8 gap-y-2">
                            {Object.entries(bestCandidate.outputs || {})
                            .filter(([k]) => k.includes("eff_pct"))
                            .slice(0, 6)
                            .map(([k, v]) => (
                                <MetricRow key={k} label={formatKeyName(k)} value={formatValue(k, v)} />
                            ))}
                        </div>
                    </div>
                    </div>

                    {/* Right Col: AI Recommendations */}
                    <div className="space-y-6">
                    <h3 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-2">
                        <CheckCircle2 className="w-4 h-4" /> AI Recommendations
                    </h3>
                    
                    <div className="space-y-4">
                        {hasRecommendations ? (
                        Object.entries(bestCandidate!.recommendations!).map(([stage, msgs]) => (
                            <div key={stage} className="bg-blue-50 dark:bg-blue-950/20 border-l-4 border-blue-500 px-4 py-3 rounded-r-md">
                            <h4 className="text-xs font-bold text-blue-700 dark:text-blue-300 uppercase mb-1">
                                {stage.replace(/_/g, " ")}
                            </h4>
                            <ul className="space-y-1">
                                {msgs.map((msg, i) => (
                                <li key={i} className="text-sm text-foreground/90 leading-relaxed flex items-start gap-2">
                                    <span className="block mt-1.5 w-1 h-1 rounded-full bg-blue-400 shrink-0" />
                                    {msg}
                                </li>
                                ))}
                            </ul>
                            </div>
                        ))
                        ) : (
                        <div className="flex items-start gap-3 bg-muted/40 p-4 rounded-md border border-dashed">
                            <Info className="w-5 h-5 text-muted-foreground mt-0.5" />
                            <div>
                                <p className="text-sm font-medium">System Operating Optimally</p>
                                <p className="text-xs text-muted-foreground mt-1">
                                    The AI analysis found no specific parameters requiring adjustment. 
                                    The current configuration is already performing within optimal bounds.
                                </p>
                            </div>
                        </div>
                        )}
                    </div>
                    </div>
                </CardContent>
                </Card>
            </div>
            )}

            <div className="h-px bg-border my-8" />

            {/* --- COMPARISON GRID --- */}
            <section className="space-y-6">
            <div className="flex items-center gap-3">
                <div className="p-2 bg-muted rounded-lg">
                    <Activity className="w-5 h-5 text-foreground" />
                </div>
                <div>
                    <h2 className="text-xl font-bold text-foreground">Detailed Comparison</h2>
                    <p className="text-sm text-muted-foreground">Comparing all {candidates.length} generated candidates.</p>
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {candidates.map((candidate, idx) => {
                const isBest = candidate === bestCandidate
                return (
                    <Card 
                    key={idx} 
                    className={`flex flex-col h-full transition-all duration-200 ${
                        isBest 
                        ? "border-primary/50 shadow-md ring-1 ring-primary/20" 
                        : "border-border hover:border-primary/30 hover:shadow-sm"
                    }`}
                    >
                    <CardHeader className="pb-3 space-y-3">
                        <div className="flex items-start justify-between">
                        <div className="space-y-1">
                            <div className="flex items-center gap-2">
                                <Badge variant={isBest ? "default" : "secondary"}>
                                Configuration {idx + 1}
                                </Badge>
                                {/* Only show Reuse for Tertiary Stage */}
                                {detectedStage === 'tertiary' && candidate.recommended_reuse_category && (
                                    <ReuseBadge category={candidate.recommended_reuse_category} />
                                )}
                            </div>
                            {isBest && <span className="text-xs ml-2 text-primary font-medium flex-inline items-center gap-1"><ThumbsUp className="w-3 h-3"/> Best Choice</span>}
                        </div>
                        <div className="text-right">
                            <span className="text-2xl font-bold block leading-none">
                            {getTopMetricValue(candidate)}
                            </span>
                            <span className="text-[10px] text-muted-foreground uppercase">{getTopMetricLabel()}</span>
                        </div>
                        </div>
                    </CardHeader>
                    
                    <CardContent className="flex-1 flex flex-col gap-4 text-sm">
                        {/* Key Inputs */}
                        <div className="bg-muted/30 rounded p-3">
                        <p className="text-xs font-semibold text-foreground mb-2 flex items-center gap-1">
                            <Filter className="w-3 h-3" /> Key Parameters
                        </p>
                        <div className="space-y-1">
                            {currentConfig.inputKeys.map(({key, label}) => (
                                <MetricRow key={key} label={label} value={formatValue("", candidate.inputs[key])} />
                            ))}
                        </div>
                        </div>

                        {/* Outputs Scrollable */}
                        <div className="flex-1">
                        <p className="text-xs font-semibold text-foreground mb-2 flex items-center gap-1">
                            <BarChart3 className="w-3 h-3" /> Performance Metrics
                        </p>
                        <div className="space-y-0.5 border-t pt-2">
                            {currentConfig.outputKeys.map(k => (
                                <MetricRow 
                                    key={k} 
                                    label={formatKeyName(k)} 
                                    value={formatValue(k, candidate.outputs?.[k])} 
                                    highlight={isBest}
                                />
                            ))}
                        </div>
                        </div>

                        {/* Footer Feasibility */}
                        <div className="pt-2 border-t mt-auto">
                        <div className="flex items-center gap-2">
                            {candidate.feasible ? (
                            <div className="flex items-center text-xs text-green-600 font-medium">
                                <CheckCircle2 className="w-3.5 h-3.5 mr-1" /> Feasible
                            </div>
                            ) : (
                            <div className="flex items-center text-xs text-red-500 font-medium">
                                <AlertCircle className="w-3.5 h-3.5 mr-1" /> Issues Detected
                            </div>
                            )}
                        </div>
                        </div>
                    </CardContent>
                    </Card>
                )
                })}
            </div>
            </section>
        </main>
      </div>
    </div>
  )
}