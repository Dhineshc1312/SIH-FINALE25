"use client"

import React, { useEffect, useState } from "react"
import { useRouter } from "next/navigation" 
import { Header } from "@/components/header" 
import { Card } from "@/components/ui/card" 
import { Button } from "@/components/ui/button" 
import { useAuth } from "@/components/auth-provider" 
import { fetchSimulationHistory } from "@/lib/api-client" 
import { 
    Loader2, 
    Zap, 
    Droplets, 
    Leaf, 
    History, 
    ArrowLeft, 
    CheckCircle2, 
    AlertCircle, 
    Code, 
    Download, 
    FileText, // For PDF
    FileDown // For CSV
} from "lucide-react"

// --- TYPE DEFINITIONS ---
interface SimulationRun {
  id: string;
  timestamp: string;
  stage: 'primary' | 'secondary' | 'tertiary';
  [key: string]: any; // Allow flexible structure for deep search
}

export default function SimulationHistoryPage() {
  const { user, isLoading: authLoading } = useAuth()
  const router = useRouter()
  
  const [history, setHistory] = useState<SimulationRun[]>([])
  const [loading, setLoading] = useState(true)
  const [showDebug, setShowDebug] = useState(false)

  // 1. Load Data
  useEffect(() => {
    if (!authLoading && !user) {
        router.push("/login")
        return;
    }

    const loadData = async () => {
      if (user) {
        try {
          // Assume fetchSimulationHistory is corrected to return SimulationRun[]
          const data = await fetchSimulationHistory() as SimulationRun[]
          console.log("History Loaded:", data)
          setHistory(data)
        } catch (error) {
          console.error("Failed to load history", error)
        } finally {
          setLoading(false)
        }
      }
    }
    loadData()
  }, [user, authLoading, router])

  // --- DOWNLOAD HANDLERS ---
  const handleDownloadPdf = (runId: string) => {
    console.log(`Attempting to download PDF for simulation run: ${runId}`)
    // In a real application, this would call an API route that generates and serves the PDF
    // Example: window.open(`/api/simulations/${runId}/download/pdf`, '_blank');
    alert(`Downloading PDF for Run ID: ${runId}. (Simulated)`)
  }

  const handleDownloadCsv = (runId: string) => {
    console.log(`Attempting to download CSV for simulation run: ${runId}`)
    // In a real application, this would call an API route that generates and serves the CSV
    // Example: window.open(`/api/simulations/${runId}/download/csv`, '_blank');
    alert(`Downloading CSV for Run ID: ${runId}. (Simulated)`)
  }
  // --------------------------


  if (authLoading || loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Loader2 className="w-8 h-8 animate-spin text-green-500" />
      </div>
    )
  }

  if (!user) return null

  // --- 🛠️ HELPER: Robust Number Parser (Unchanged) ---
  const getMetric = (val: any): number | null => {
    if (val === undefined || val === null || val === "") return null;
    if (typeof val === 'number') return isNaN(val) ? null : val;
    // Strip everything except numbers, decimal points, and minus signs
    const num = parseFloat(String(val).replace(/[^0-9.-]/g, ''));
    return isNaN(num) ? null : num;
  };

  // --- 🔍 HELPER: Recursive Deep Finder (Unchanged) ---
  const findValue = (obj: any, keyFragment: string, depth = 0): number | null => {
    if (!obj || typeof obj !== 'object' || depth > 3) return null;

    const normalize = (k: string) => k.toLowerCase().replace(/_/g, '');
    const target = normalize(keyFragment);

    // 1. Check direct keys of current object
    for (const k of Object.keys(obj)) {
      if (normalize(k) === target) {
        const val = getMetric(obj[k]);
        if (val !== null) return val;
      }
    }

    // 2. Check explicitly known container keys first (optimization)
    const priorityContainers = ['outputs', 'inputs', 'data', 'result', 'results', 'input_data', 'output_data'];
    for (const container of priorityContainers) {
      if (obj[container] && typeof obj[container] === 'object') {
        const found = findValue(obj[container], keyFragment, depth + 1);
        if (found !== null) return found;
      }
    }

    return null;
  };

  return (
    <div className="min-h-screen bg-background flex flex-col font-sans">
      <Header />
      
      <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        
        <div className="mb-8 flex items-center justify-between">
            <h1 className="text-3xl font-bold text-foreground flex items-center gap-3">
                <History className="text-muted-foreground w-7 h-7" /> Full Simulation History
            </h1>
            <div className="flex gap-2">
                <Button 
                    variant="ghost" 
                    onClick={() => setShowDebug(!showDebug)}
                    className="text-xs"
                >
                    <Code className="w-4 h-4 mr-2" /> {showDebug ? "Hide Data" : "Debug Data"}
                </Button>
                <Button 
                    variant="outline" 
                    onClick={() => router.push('/dashboard-overview')}
                >
                    <ArrowLeft className="w-4 h-4 mr-2" /> Back to Dashboard
                </Button>
            </div>
        </div>

        {/* --- DETAILED HISTORY LOG --- */}
        <Card className="bg-card border-border overflow-hidden">
          <div className="divide-y divide-border/50">
            {history.length === 0 ? (
              <div className="p-16 text-center text-muted-foreground flex flex-col items-center gap-3">
                <History className="w-10 h-10 text-muted-foreground/50" />
                <p>No simulation records found.</p>
              </div>
            ) : (
              history.map((item, idx) => {
                
                // --- 1. FLOW DETECTION --- (Unchanged)
                const flow = findValue(item, 'Q_in_mld') ?? 
                                     findValue(item, 'Q_bio_mld') ?? 
                                     findValue(item, 'Q_ter_mld') ?? 
                                     0;

                // --- 2. ENERGY CALCULATION (Recursive Summation) --- (Unchanged)
                let rowEnergy = 0;
                
                if (item.stage === "primary") {
                    const screenE = findValue(item, 'screen_energy_kwh_day') ?? 0;
                    const gritE = findValue(item, 'grit_energy_kwh_day') ?? 0;
                    const sedE = findValue(item, 'sed_energy_kwh_day') ?? 0;
                    const dafE = findValue(item, 'daf_energy_kwh_day') ?? 0;
                    rowEnergy = screenE + gritE + sedE + dafE;
                    
                    if (rowEnergy === 0) rowEnergy = findValue(item, 'primary_total_energy') ?? 0;
                } 
                else if (item.stage === "secondary") {
                    // Try total first
                    const totalBio = findValue(item, 'total_bio_energy_kwh_day');
                    if (totalBio && totalBio > 0) {
                        rowEnergy = totalBio;
                    } else {
                        const aspE = findValue(item, 'ASP_energy_kwh_day') ?? 0;
                        const bioE = findValue(item, 'biofilter_energy_kwh_day') ?? 0;
                        rowEnergy = aspE + bioE;
                    }
                } 
                else if (item.stage === "tertiary") {
                    const totalTer = findValue(item, 'tertiary_total_energy_kwh_day');
                    if (totalTer && totalTer > 0) {
                        rowEnergy = totalTer;
                    } else {
                        const memE = findValue(item, 'membrane_energy_kwh_day') ?? 0;
                        const nutE = findValue(item, 'nutrient_energy_kwh_day') ?? 0;
                        const uvE = findValue(item, 'UV_energy_kwh_day') ?? 0;
                        const aopE = findValue(item, 'AOP_energy_kwh_day') ?? 0;
                        rowEnergy = memE + nutE + uvE + aopE;
                    }
                }

                const hasAnyEnergy = rowEnergy > 0;
                // Assuming a fixed carbon factor for simplicity (0.5 kg CO2/kWh)
                const carbonEmissionsKg = hasAnyEnergy ? rowEnergy * 0.5 : 0;

                // --- 3. STAGE-SPECIFIC METRICS (Recursive Search) --- (Unchanged)
                let specificMetrics: { label: string; value: string; color: string }[] = [];
                
                if (item.stage === 'primary') {
                    const sedTSS = findValue(item, 'sed_TSS_removal_eff_pct');
                    const screenTSS = findValue(item, 'screen_TSS_removal_eff_pct');
                    // Prefer Sed, fall back to Screen
                    const tssRem = sedTSS !== null && sedTSS > 0 ? sedTSS : screenTSS;
                    
                    const gritRem = findValue(item, 'grit_removal_eff_pct');

                    specificMetrics = [
                        { label: "TSS Rem", value: tssRem !== null ? `${tssRem.toFixed(1)}%` : "N/A", color: "text-blue-500" },
                        { label: "Grit Rem", value: gritRem !== null ? `${gritRem.toFixed(1)}%` : "N/A", color: "text-blue-500" }
                    ];
                } else if (item.stage === 'secondary') {
                    const bodTotal = findValue(item, 'BOD_total_eff_pct');
                    const nh4Total = findValue(item, 'NH4_total_eff_pct');

                    specificMetrics = [
                        { label: "BOD Rem", value: bodTotal !== null ? `${bodTotal.toFixed(1)}%` : "N/A", color: "text-green-500" },
                        { label: "NH4 Rem", value: nh4Total !== null ? `${nh4Total.toFixed(1)}%` : "N/A", color: "text-green-500" }
                    ];
                } else if (item.stage === 'tertiary') {
                    const pathogen = findValue(item, 'overall_pathogen_removal_pct');
                    const turbidity = findValue(item, 'turbidity_final_NTU');

                    specificMetrics = [
                        { label: "Pathogen", value: pathogen !== null ? `${pathogen.toFixed(2)}%` : "N/A", color: "text-purple-500" },
                        { label: "Turbidity", value: turbidity !== null ? `${turbidity.toFixed(2)} NTU` : "N/A", color: "text-purple-500" }
                    ];
                }

                // Date Formatting
                const dateObj = new Date(item.timestamp);
                const dateStr = dateObj.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
                const timeStr = dateObj.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" });

                return (
                    <div key={idx} className="p-6 hover:bg-muted/50 transition-colors group border-l-4 border-transparent hover:border-blue-400">
                        <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
                            
                            {/* 1. Badge & Time */}
                            <div className="md:col-span-2">
                                <div className="flex items-center gap-2 mb-1">
                                    <span className={`h-2.5 w-2.5 rounded-full ${
                                        item.stage === 'primary' ? 'bg-blue-500 shadow-[0_0_8px_rgba(59,130,246,0.6)]' : 
                                        item.stage === 'secondary' ? 'bg-green-500 shadow-[0_0_8px_rgba(34,197,94,0.6)]' : 
                                        'bg-purple-500 shadow-[0_0_8px_rgba(168,85,247,0.6)]'
                                    }`}></span>
                                    <span className="font-mono text-sm font-bold text-foreground uppercase tracking-wide">{item.stage}</span>
                                </div>
                                <div className="text-xs text-muted-foreground font-mono pl-4">
                                    {dateStr} <span className="text-border mx-1">|</span> {timeStr}
                                </div>
                            </div>

                            {/* 2. Volume */}
                            <div className="md:col-span-2">
                                <span className="text-[10px] uppercase text-muted-foreground font-bold mb-1 block">Volume</span>
                                <div className="text-foreground font-mono text-sm flex items-center gap-1">
                                  <Droplets className="w-3 h-3 text-cyan-500" />
                                  {flow} MLD
                                </div>
                            </div>

                            {/* 3. Energy & Carbon */}
                            <div className="md:col-span-3 flex gap-6">
                                <div>
                                    <span className="text-[10px] uppercase text-muted-foreground font-bold mb-1 block">Energy</span>
                                    <div className="flex items-center gap-1.5 text-foreground font-mono text-sm">
                                        <Zap className="w-3 h-3 text-amber-500" />
                                        {hasAnyEnergy ? `${Math.round(rowEnergy)} kWh` : <span className="text-muted-foreground">0</span>}
                                    </div>
                                </div>
                                <div>
                                    <span className="text-[10px] uppercase text-muted-foreground font-bold mb-1 block">Carbon</span>
                                    <div className="flex items-center gap-1.5 text-foreground font-mono text-sm">
                                        <Leaf className="w-3 h-3 text-green-500" />
                                        {hasAnyEnergy ? `${carbonEmissionsKg.toFixed(1)} kg` : <span className="text-muted-foreground">0</span>}
                                    </div>
                                </div>
                            </div>

                            {/* 4. Performance Metrics */}
                            <div className="md:col-span-3 grid grid-cols-2 gap-4 border-l border-border pl-6">
                                {specificMetrics.map((metric, idx) => (
                                    <div key={idx}>
                                        <span className="text-[10px] uppercase text-muted-foreground font-bold mb-1 block">{metric.label}</span>
                                        <div className="flex items-center gap-2 text-foreground">
                                            {metric.value !== "N/A" ? (
                                                <CheckCircle2 className={`w-3 h-3 ${metric.color}`} />
                                            ) : (
                                                <AlertCircle className="w-3 h-3 text-muted-foreground" />
                                            )}
                                            <span className={`font-mono font-bold text-sm ${metric.value !== "N/A" ? metric.color : 'text-muted-foreground'}`}>{metric.value}</span>
                                        </div>
                                    </div>
                                ))}
                            </div>

                            {/* 5. Download Buttons (New) */}
                            <div className="md:col-span-2 flex justify-end gap-2 border-l border-border pl-6">
                                <Button 
                                    size="sm" 
                                    variant="outline" 
                                    onClick={() => handleDownloadPdf(item.id)}
                                    className="text-xs group-hover:bg-primary group-hover:text-primary-foreground transition-all"
                                >
                                    <FileText className="w-3 h-3 mr-1.5" /> PDF
                                </Button>
                                <Button 
                                    size="sm" 
                                    variant="outline" 
                                    onClick={() => handleDownloadCsv(item.id)}
                                    className="text-xs group-hover:bg-primary group-hover:text-primary-foreground transition-all"
                                >
                                    <FileDown className="w-3 h-3 mr-1.5" /> CSV
                                </Button>
                            </div>
                        </div>
                        
                        {/* DEBUG VIEW: Toggle this to inspect raw data if needed */}
                        {showDebug && (
                            <div className="mt-4 p-4 bg-muted rounded text-xs font-mono text-green-500 overflow-x-auto">
                                <strong>Raw Data Item:</strong>
                                <pre>{JSON.stringify(item, null, 2)}</pre>
                            </div>
                        )}
                    </div>
                )
              })
            )}
          </div>
        </Card>

      </main>
    </div>
  )
}