"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { Header } from "@/components/header"
import { Card } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { useAuth } from "@/components/auth-provider"
import { fetchSimulationHistory } from "@/lib/api-client"
import { Loader2, Zap, Droplets, Leaf, History, ArrowLeft, CheckCircle2 } from "lucide-react"

// Define the structure for the history item for type safety
interface SimulationRun {
  id: string;
  timestamp: string;
  stage: 'primary' | 'secondary' | 'tertiary';
  inputs: {
    Q_in_mld?: string;
    Q_bio_mld?: string;
    Q_ter_mld?: string;
  };
  outputs: {
    daf_energy_kwh_day?: number;
    sed_energy_kwh_day?: number;
    total_bio_energy_kwh_day?: number;
    tertiary_total_energy_kwh_day?: number;
    
    // Performance metrics
    sed_TSS_removal_eff_pct?: number;
    grit_removal_eff_pct?: number;
    BOD_total_eff_pct?: number;
    NH4_total_eff_pct?: number;
    overall_pathogen_removal_pct?: number;
    turbidity_final_NTU?: number;
  } | null;
}


export default function SimulationHistoryPage() {
  const { user, isLoading: authLoading } = useAuth()
  const router = useRouter()
  
  const [history, setHistory] = useState<SimulationRun[]>([])
  const [loading, setLoading] = useState(true)

  // 1. Protect Route & Fetch Data
  useEffect(() => {
    if (!authLoading && !user) {
      router.push("/login")
      return;
    }

    const loadData = async () => {
      if (user) {
        try {
          // Fetch and reverse the history to show the latest run first
          const data = await fetchSimulationHistory() as SimulationRun[] 
          setHistory(data.reverse()) 
        } catch (error) {
          console.error("Failed to load history", error)
        } finally {
          setLoading(false)
        }
      }
    }
    loadData()
  }, [user, authLoading, router])


  if (authLoading || loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Loader2 className="w-8 h-8 animate-spin text-green-500" />
      </div>
    )
  }

  if (!user) return null

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <Header />
      
      <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        
        <div className="mb-8 flex items-center justify-between">
            <h1 className="text-3xl font-bold text-foreground flex items-center gap-3">
                <History className="text-muted-foreground w-7 h-7" /> Full Simulation History
            </h1>
            <Button 
                variant="outline" 
                onClick={() => router.push('/dashboard-overview')}
            >
                <ArrowLeft className="w-4 h-4 mr-2" /> Back to Dashboard
            </Button>
        </div>

        {/* --- DETAILED HISTORY LOG --- */}
        <Card className="bg-card border-border overflow-hidden">
          
          <div className="divide-y divide-border/50">
            {history.length === 0 ? (
              <div className="p-16 text-center text-muted-foreground flex flex-col items-center gap-3">
                <History className="w-10 h-10 text-border" />
                <p>No simulation records found.</p>
              </div>
            ) : (
              history.map((item) => {
                // 1. Base Energy Calculation
                let rowEnergy = 0;
                if (item.outputs) {
                    if (item.stage === 'primary') rowEnergy = (item.outputs.daf_energy_kwh_day || 0) + (item.outputs.sed_energy_kwh_day || 0);
                    if (item.stage === 'secondary') rowEnergy = (item.outputs.total_bio_energy_kwh_day || 0);
                    if (item.stage === 'tertiary') rowEnergy = (item.outputs.tertiary_total_energy_kwh_day || 0);
                }
                
                // 2. Determine Stage-Specific Metrics to display
                let specificMetrics: { label: string; value: string; color: string }[] = [];
                
                if (item.stage === 'primary') {
                    specificMetrics = [
                        { label: "TSS Rem", value: `${item.outputs?.sed_TSS_removal_eff_pct?.toFixed(1) || 0}%`, color: "text-blue-400" },
                        { label: "Grit Rem", value: `${item.outputs?.grit_removal_eff_pct?.toFixed(1) || 0}%`, color: "text-blue-400" }
                    ];
                } else if (item.stage === 'secondary') {
                    specificMetrics = [
                        { label: "BOD Rem", value: `${item.outputs?.BOD_total_eff_pct?.toFixed(1) || 0}%`, color: "text-green-400" },
                        { label: "NH4 Rem", value: `${item.outputs?.NH4_total_eff_pct?.toFixed(1) || 0}%`, color: "text-green-400" }
                    ];
                } else if (item.stage === 'tertiary') {
                    specificMetrics = [
                        { label: "Pathogen", value: `${item.outputs?.overall_pathogen_removal_pct?.toFixed(2) || 0}%`, color: "text-purple-400" },
                        { label: "Turbidity", value: `${item.outputs?.turbidity_final_NTU?.toFixed(2) || 0} NTU`, color: "text-purple-400" }
                    ];
                }

                const flow = item.inputs.Q_in_mld || item.inputs.Q_bio_mld || item.inputs.Q_ter_mld || 0;
                
                return (
                    <div key={item.id} className="p-6 hover:bg-muted/50 transition-colors group">
                      <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
                        
                        {/* Stage Badge & Date */}
                        <div className="md:col-span-3">
                            <div className="flex items-center gap-2 mb-1">
                                <span className={`h-2 w-2 rounded-full ${
                                    item.stage === 'primary' ? 'bg-blue-500' : 
                                    item.stage === 'secondary' ? 'bg-green-500' : 'bg-purple-500'
                                }`}></span>
                                <span className="font-mono text-sm font-bold text-foreground uppercase tracking-wide">{item.stage}</span>
                            </div>
                            <div className="text-xs text-muted-foreground font-mono">
                                {new Date(item.timestamp).toLocaleDateString()} <span className="text-border mx-1">|</span> 
                                {new Date(item.timestamp).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit', timeZoneName: 'short'})}
                            </div>
                        </div>

                        {/* Flow */}
                        <div className="md:col-span-2">
                            <span className="text-[10px] uppercase text-muted-foreground font-bold mb-1 block">Volume</span>
                            <div className="text-foreground font-mono text-sm">{flow} MLD</div>
                        </div>

                        {/* Energy & Carbon */}
                        <div className="md:col-span-3 flex gap-6">
                            <div>
                                <span className="text-[10px] uppercase text-muted-foreground font-bold mb-1 block">Energy</span>
                                <div className="flex items-center gap-1.5 text-foreground font-mono text-sm">
                                    <Zap className="w-3 h-3 text-yellow-500" />
                                    {Math.round(rowEnergy)} kWh
                                </div>
                            </div>
                            <div>
                                <span className="text-[10px] uppercase text-muted-foreground font-bold mb-1 block">Carbon</span>
                                <div className="flex items-center gap-1.5 text-foreground font-mono text-sm">
                                    <Leaf className="w-3 h-3 text-green-500" />
                                    {(rowEnergy * 0.5).toFixed(1)} kg
                                </div>
                            </div>
                        </div>

                        {/* Stage Specific Performance Metrics */}
                        <div className="md:col-span-4 grid grid-cols-2 gap-4 border-l border-border pl-6">
                            {specificMetrics.map((metric, idx) => (
                                <div key={idx}>
                                    <span className="text-[10px] uppercase text-muted-foreground font-bold mb-1 block">{metric.label}</span>
                                    <div className="flex items-center gap-2 text-foreground">
                                        <CheckCircle2 className={`w-3 h-3 ${metric.color}`} />
                                        <span className={`font-mono font-bold text-sm ${metric.color}`}>{metric.value}</span>
                                    </div>
                                </div>
                            ))}
                        </div>

                      </div>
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