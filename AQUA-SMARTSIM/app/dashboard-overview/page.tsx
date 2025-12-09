"use client"

import { useEffect, useState, useCallback } from "react"
import { useRouter } from "next/navigation"
import { Header } from "@/components/header"
import { Card } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { useAuth } from "@/components/auth-provider"
import { fetchSimulationHistory } from "@/lib/api-client"
import jsPDF from "jspdf"
import autoTable from "jspdf-autotable"
import {
  Loader2,
  Zap,
  Droplets,
  Leaf,
  TrendingUp,
  Gauge,
  Layers,
  History,
  ArrowRight,
  Activity,
  FileText,
  Table as TableIcon
} from "lucide-react"
import {
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  AreaChart,
  Area,
  Legend,
  ComposedChart,
  Bar,
  ReferenceLine
} from "recharts"

// --- TYPES ---

interface SimulationRun {
  id: string
  timestamp: string
  stage: "primary" | "secondary" | "tertiary"
  inputs: {
    Q_in_mld?: string
    Q_bio_mld?: string
    Q_ter_mld?: string
    [key: string]: any
  }
  outputs:
    | {
        daf_energy_kwh_day?: number
        sed_energy_kwh_day?: number
        total_bio_energy_kwh_day?: number
        tertiary_total_energy_kwh_day?: number

        // Performance metrics
        sed_TSS_removal_eff_pct?: number
        grit_removal_eff_pct?: number
        BOD_total_eff_pct?: number
        NH4_total_eff_pct?: number
        overall_pathogen_removal_pct?: number
        turbidity_final_NTU?: number
        [key: string]: any
      }
    | null
  data?: any
  [key: string]: any
}

interface DashboardMetrics {
  waterSaved: number
  co2Reduced: number
  reuseRate: number
  treatmentCost: number
  flowRate: number
  bodRemoval: number
  systemUptime: number
  effluentBOD: number
  bodRemovalEff: number
  codRemovalEff: number
  tssRemovalEff: number
  temp: number
  ph: number
  do: number
  power: number
}

interface EnergyProfileItem {
  stage: string
  value: number // kWh
  color: string
}

export default function EnvironmentPage() {
  const { user, isLoading: authLoading } = useAuth()
  const router = useRouter()

  const [history, setHistory] = useState<SimulationRun[]>([])
  const [loading, setLoading] = useState(true)
  
  // Real-time Chart Data State
  const [chartData, setChartData] = useState<any[]>([])
  const [chartView, setChartView] = useState<"efficiency" | "energy" | "flow" | "combined">("combined")

  const [influentBOD, setInfluentBOD] = useState(300.0)

  const [dashboardMetrics, setDashboardMetrics] = useState<DashboardMetrics>({
    waterSaved: 0,
    co2Reduced: 0,
    reuseRate: 87,
    treatmentCost: 12.5,
    flowRate: 0,
    bodRemoval: 0,
    systemUptime: 99.7,
    effluentBOD: 0,
    bodRemovalEff: 0,
    codRemovalEff: 92.7,
    tssRemovalEff: 0,
    temp: 26.9,
    ph: 7.2,
    do: 6.2,
    power: 58.9,
  })

  // State for Dynamic Energy Profiling
  const [energyProfile, setEnergyProfile] = useState<EnergyProfileItem[]>([
    { stage: "Primary Treatment", value: 0, color: "bg-blue-500" },
    { stage: "Secondary Treatment", value: 0, color: "bg-green-500" },
    { stage: "Tertiary Treatment", value: 0, color: "bg-purple-500" },
  ])
  const [maxEnergyVal, setMaxEnergyVal] = useState(100)

  // UPDATED: Changed JSON to PDF
  const [exportFormat, setExportFormat] = useState<"PDF" | "CSV">("PDF")
  const [dateRange, setDateRange] = useState("Last 7 Days")

  // --- HELPERS ---

  const getMetric = useCallback((val: any): number | null => {
    if (val === undefined || val === null || val === "") return null
    if (typeof val === "number") return isNaN(val) ? null : val
    const num = parseFloat(String(val).replace(/[^0-9.-]/g, ""))
    return isNaN(num) ? null : num
  }, [])

  // Recursive deep finder
  const findValue = useCallback(
    (item: SimulationRun, keyFragment: string): number | null => {
      const normalize = (k: string) => k.toLowerCase().replace(/_/g, "")
      const target = normalize(keyFragment)

      const searchObj = (obj: any, depth = 0): number | null => {
        if (!obj || typeof obj !== "object" || depth > 3) return null

        for (const k of Object.keys(obj)) {
          const v = obj[k]
          if (normalize(k) === target) {
            const parsed = getMetric(v)
            if (parsed !== null) return parsed
          }
          if (v && typeof v === "object") {
            const nested = searchObj(v, depth + 1)
            if (nested !== null) return nested
          }
        }
        return null
      }
      return searchObj(item)
    },
    [getMetric]
  )

  // --- 1. DATA PROCESSING FOR CHART ---
  useEffect(() => {
    if (history.length === 0) return

    // Take the last 25 runs, reverse to show oldest to newest left-to-right
    const recentHistory = [...history].slice(0, 25).reverse()

    const processedData = recentHistory.map((run) => {
        const dateObj = new Date(run.timestamp)
        const timeLabel = dateObj.toLocaleTimeString("en-IN", {
            hour: "2-digit",
            minute: "2-digit",
        })
        const fullDate = dateObj.toLocaleDateString("en-IN", { month: 'short', day: 'numeric' })

        // 1. Calculate Energy
        let energy = 0
        if (run.stage === "primary") {
             energy = (findValue(run, "daf_energy_kwh_day") || 0) + (findValue(run, "sed_energy_kwh_day") || 0)
        } else if (run.stage === "secondary") {
             energy = findValue(run, "total_bio_energy_kwh_day") || 0
        } else {
             energy = findValue(run, "tertiary_total_energy_kwh_day") || 0
        }

        // 2. Get Flow
        const flow = findValue(run, "Q_in_mld") ?? findValue(run, "Q_bio_mld") ?? findValue(run, "Q_ter_mld") ?? 0

        // 3. Get Efficiency (Contextual based on stage)
        let efficiency = 0
        if(run.stage === 'primary') efficiency = findValue(run, 'sed_TSS_removal_eff_pct') || findValue(run, 'grit_removal_eff_pct') || 0
        if(run.stage === 'secondary') efficiency = findValue(run, 'BOD_total_eff_pct') || 0
        if(run.stage === 'tertiary') efficiency = findValue(run, 'overall_pathogen_removal_pct') || 0

        return {
            fullDate,
            time: timeLabel,
            stage: run.stage,
            energy: parseFloat(energy.toFixed(2)),
            flow: flow,
            efficiency: parseFloat(efficiency.toFixed(2))
        }
    })

    setChartData(processedData)
  }, [history, findValue])


  // --- 2. SIMULATION FUNCTION: Real-Time Influent BOD ---
  const simulateInfluentBOD = useCallback(() => {
    const now = new Date()
    const hour = now.getHours()
    let baseBOD = 300
    let factor = 1.0
    if (hour >= 6 && hour < 10) factor = 1.1
    else if (hour >= 10 && hour < 18) factor = 1.2
    else if (hour >= 0 && hour < 6) factor = 0.8
    const noise = (Math.random() - 0.5) * 10
    const newBOD = Math.max(250, baseBOD * factor + noise)
    setInfluentBOD(newBOD)
  }, [])

  // --- 3. METRICS CALCULATION ---
  const processDashboardMetrics = useCallback(
    (data: SimulationRun[], currentInfluentBOD: number) => {
      let totalEnergy = 0
      let totalWaterFlowML = 0

      // Energy Aggregation
      let primSum = 0, primCount = 0
      let secSum = 0, secCount = 0
      let terSum = 0, terCount = 0

      const latestRun = data.length > 0 ? data[data.length - 1] : null

      data.forEach((run) => {
        let runEnergy = 0
        const outputs = run.outputs || {}
        const stage = run.stage?.toLowerCase()

        if (run.outputs) {
          if (stage === "primary")
            runEnergy = (outputs.daf_energy_kwh_day || 0) + (outputs.sed_energy_kwh_day || 0)
          if (stage === "secondary") runEnergy = outputs.total_bio_energy_kwh_day || 0
          if (stage === "tertiary") runEnergy = outputs.tertiary_total_energy_kwh_day || 0

          const primRun = (outputs.daf_energy_kwh_day || 0) + (outputs.sed_energy_kwh_day || 0)
          if (primRun > 0) { primSum += primRun; primCount++ }

          const secRun = outputs.total_bio_energy_kwh_day || 0
          if (secRun > 0) { secSum += secRun; secCount++ }

          const terRun = outputs.tertiary_total_energy_kwh_day || 0
          if (terRun > 0) { terSum += terRun; terCount++ }
        }
        totalEnergy += runEnergy

        const q = parseFloat(
          run.inputs.Q_in_mld ?? run.inputs.Q_bio_mld ?? run.inputs.Q_ter_mld ?? "0"
        )
        if (!isNaN(q)) {
          totalWaterFlowML += q
        }
      })

      const avgPrim = primCount > 0 ? primSum / primCount : 0
      const avgSec = secCount > 0 ? secSum / secCount : 0
      const avgTer = terCount > 0 ? terSum / terCount : 0

      setEnergyProfile([
        { stage: "Primary (DAF+Sed)", value: avgPrim, color: "bg-blue-500" },
        { stage: "Secondary (Bio)", value: avgSec, color: "bg-green-500" },
        { stage: "Tertiary (Filter)", value: avgTer, color: "bg-purple-500" },
      ])

      const maxVal = Math.max(avgPrim, avgSec, avgTer, 10)
      setMaxEnergyVal(maxVal * 1.2)

      const co2 = totalEnergy * 0.5
      const co2Tons = co2 / 1000

      const latestOutputs = latestRun?.outputs || {}
      const bodRemovalPct = latestOutputs.BOD_total_eff_pct || 0
      const effluentBOD = currentInfluentBOD * (1 - bodRemovalPct / 100)

      const latestPower = latestRun?.outputs
        ? (latestRun.outputs.daf_energy_kwh_day || 0) +
          (latestRun.outputs.sed_energy_kwh_day || 0) +
          (latestRun.outputs.total_bio_energy_kwh_day || 0) +
          (latestRun.outputs.tertiary_total_energy_kwh_day || 0)
        : 0

      setDashboardMetrics((prev) => ({
        ...prev,
        waterSaved: totalWaterFlowML * 1000,
        co2Reduced: co2Tons,
        flowRate: parseFloat(
          latestRun?.inputs.Q_in_mld ??
            latestRun?.inputs.Q_bio_mld ??
            latestRun?.inputs.Q_ter_mld ??
            "0"
        ) * 41.67,
        bodRemoval: bodRemovalPct,
        effluentBOD,
        bodRemovalEff: bodRemovalPct,
        tssRemovalEff: latestOutputs.sed_TSS_removal_eff_pct || 0,
        power: latestPower,
      }))
    },
    []
  )

  // --- 4. FLATTEN HELPER FOR CSV ---
  // Recursively flattens an object to get all data keys
  const flattenObject = (obj: any, prefix = '', res: any = {}) => {
    for (const key in obj) {
        if (!Object.prototype.hasOwnProperty.call(obj, key)) continue;
        const val = obj[key];
        const newKey = prefix ? `${prefix}_${key}` : key;
        
        if (typeof val === 'object' && val !== null && !Array.isArray(val)) {
            flattenObject(val, newKey, res);
        } else {
            res[newKey] = val;
        }
    }
    return res;
  };

  // --- 5. EXPORT LOGIC (CSV & PDF) ---
  const handleExport = useCallback(() => {
    if (history.length === 0) {
      alert("No simulation data to export.")
      return
    }

    if (exportFormat === "CSV") {
        // --- CSV GENERATION (FULL DATA DUMP) ---
        // 1. Flatten all rows
        const flatData = history.map(item => flattenObject(item));
        
        // 2. Get all unique keys to ensure every column is present even if some rows are missing data
        const allKeys = Array.from(new Set(flatData.flatMap(Object.keys)));
        
        // 3. Create CSV content
        const csvRows = [
            allKeys.join(','), // Header row
            ...flatData.map(row => 
                allKeys.map(key => {
                    let val = row[key];
                    // Handle commas or quotes in string values
                    if (typeof val === 'string') {
                        val = `"${val.replace(/"/g, '""')}"`; 
                    }
                    return val !== undefined ? val : ''; // Empty string if value missing
                }).join(',')
            )
        ];

        const csvContent = csvRows.join('\n');
        const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.setAttribute("href", url);
        link.setAttribute("download", `full_simulation_dump_${new Date().toISOString().split('T')[0]}.csv`);
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);

    } else {
        // --- PDF GENERATION (SUMMARY REPORT) ---
        const doc = new jsPDF();

        // Title
        doc.setFontSize(18);
        doc.setTextColor(0, 102, 204);
        doc.text("Water Treatment Simulation Report", 14, 22);

        // Metadata
        doc.setFontSize(10);
        doc.setTextColor(100);
        doc.text(`Generated: ${new Date().toLocaleString()}`, 14, 30);
        doc.text(`Total Runs Logged: ${history.length}`, 14, 35);
        doc.text(`Date Range: ${dateRange}`, 14, 40);

        // Prepare table data (Selecting key readable metrics)
        const tableRows = history.map(item => {
            const dateStr = new Date(item.timestamp).toLocaleString("en-IN", { 
                dateStyle: 'short', timeStyle: 'short' 
            });
            
            // Extract common critical values regardless of stage
            const flow = item.inputs.Q_in_mld || item.inputs.Q_bio_mld || item.inputs.Q_ter_mld || "-";
            
            let energy = "0";
            let efficiency = "-";
            let comments = "";

            if (item.outputs) {
                if (item.stage === "primary") {
                    energy = ((item.outputs.daf_energy_kwh_day || 0) + (item.outputs.sed_energy_kwh_day || 0)).toFixed(2);
                    efficiency = `${item.outputs.sed_TSS_removal_eff_pct?.toFixed(1) || '-'}% TSS`;
                    comments = `Grit: ${item.outputs.grit_removal_eff_pct?.toFixed(1)}%`;
                } else if (item.stage === "secondary") {
                    energy = (item.outputs.total_bio_energy_kwh_day || 0).toFixed(2);
                    efficiency = `${item.outputs.BOD_total_eff_pct?.toFixed(1) || '-'}% BOD`;
                    comments = `NH4: ${item.outputs.NH4_total_eff_pct?.toFixed(1)}%`;
                } else {
                    energy = (item.outputs.tertiary_total_energy_kwh_day || 0).toFixed(2);
                    efficiency = `${item.outputs.overall_pathogen_removal_pct?.toFixed(1) || '-'}% Path`;
                    comments = `NTU: ${item.outputs.turbidity_final_NTU?.toFixed(2)}`;
                }
            }

            return [
                dateStr,
                item.stage.toUpperCase(),
                flow,
                energy,
                efficiency,
                comments
            ];
        });

        autoTable(doc, {
            head: [['Timestamp', 'Stage', 'Flow (MLD)', 'Energy (kWh)', 'Key Eff %', 'Notes']],
            body: tableRows,
            startY: 50,
            headStyles: { fillColor: [22, 163, 74] }, // Green color
            styles: { fontSize: 8 },
            alternateRowStyles: { fillColor: [240, 253, 244] }
        });

        // Add Footer Stats
        const finalY = (doc as any).lastAutoTable.finalY || 50;
        doc.setFontSize(10);
        doc.setTextColor(0);
        doc.text("End of Report", 14, finalY + 10);

        doc.save(`simulation_report_${new Date().toISOString().split('T')[0]}.pdf`);
    }
  }, [history, exportFormat, dateRange])

  // --- 6. EFFECTS ---
  useEffect(() => {
    simulateInfluentBOD()
    const interval = setInterval(simulateInfluentBOD, 10000)
    return () => clearInterval(interval)
  }, [simulateInfluentBOD])

  useEffect(() => {
    if (!authLoading && !user) {
      router.push("/login")
      return
    }

    const loadData = async () => {
      if (user) {
        try {
          const data = (await fetchSimulationHistory()) as SimulationRun[]
          setHistory(data)
          processDashboardMetrics(data, influentBOD)
        } catch (error) {
          console.error("Failed to load dashboard data", error)
        } finally {
          setLoading(false)
        }
      }
    }
    loadData()
  }, [user, authLoading, router, influentBOD, processDashboardMetrics])

  if (authLoading || loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Loader2 className="w-8 h-8 animate-spin text-green-500" />
      </div>
    )
  }

  if (!user) return null

  // --- CUSTOM COMPONENTS ---
  
  const CustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      const data = payload[0].payload
      return (
        <div className="bg-popover/95 backdrop-blur-sm border border-border p-3 rounded-lg shadow-xl text-sm min-w-[180px]">
          <div className="flex justify-between items-center mb-2 border-b border-border pb-1">
             <span className="font-semibold">{label}</span>
             <span className="text-[10px] text-muted-foreground">{data.fullDate}</span>
          </div>
          <div className="space-y-1.5">
              <div className="flex justify-between items-center">
                 <span className="text-muted-foreground text-xs capitalize">Stage:</span>
                 <span className="font-medium capitalize">{data.stage}</span>
              </div>
              {payload.map((entry: any, index: number) => (
                <div key={index} className="flex justify-between items-center gap-4">
                   <div className="flex items-center gap-2">
                       <span className="w-2 h-2 rounded-full" style={{backgroundColor: entry.color}}></span>
                       <span className="text-xs text-muted-foreground">{entry.name}</span>
                   </div>
                   <span className="font-mono font-bold" style={{color: entry.color}}>
                       {entry.value} {entry.unit}
                   </span>
                </div>
              ))}
          </div>
        </div>
      )
    }
    return null
  }

  // --- RENDER ---

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <Header />

      <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* --- 1. SUSTAINABILITY KEY PERFORMANCE INDICATORS --- */}
        <h2 className="text-xl font-semibold text-foreground mb-4">
          Sustainability Key Performance Indicators
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <Card className="p-6 border-green-500/50 bg-card hover:border-green-500 transition-colors">
            <div className="flex items-start justify-between">
              <h3 className="text-sm text-muted-foreground">Freshwater Saved</h3>
              <Droplets className="w-5 h-5 text-green-500" />
            </div>
            <p className="text-3xl font-bold text-green-500 mt-2">
              {Math.round(dashboardMetrics.waterSaved).toLocaleString()}{" "}
              <span className="text-lg font-normal text-muted-foreground">m³</span>
            </p>
          </Card>
          <Card className="p-6 border-blue-500/50 bg-card hover:border-blue-500 transition-colors">
            <div className="flex items-start justify-between">
              <h3 className="text-sm text-muted-foreground">CO₂ Reduced</h3>
              <Leaf className="w-5 h-5 text-blue-500" />
            </div>
            <p className="text-3xl font-bold text-blue-500 mt-2">
              {dashboardMetrics.co2Reduced.toFixed(1)}{" "}
              <span className="text-lg font-normal text-muted-foreground">tons</span>
            </p>
          </Card>
          <Card className="p-6 border-cyan-500/50 bg-card hover:border-cyan-500 transition-colors">
            <div className="flex items-start justify-between">
              <h3 className="text-sm text-muted-foreground">Water Reuse Rate</h3>
              <TrendingUp className="w-5 h-5 text-cyan-500" />
            </div>
            <p className="text-3xl font-bold text-cyan-500 mt-2">
              {dashboardMetrics.reuseRate.toFixed(0)}{" "}
              <span className="text-lg font-normal text-muted-foreground">%</span>
            </p>
          </Card>
          <Card className="p-6 border-gray-500/50 bg-card hover:border-gray-500 transition-colors">
            <div className="flex items-start justify-between">
              <h3 className="text-sm text-muted-foreground">Treatment Cost</h3>
              <Zap className="w-5 h-5 text-gray-500" />
            </div>
            <p className="text-3xl font-bold text-gray-500 mt-2">
              {dashboardMetrics.treatmentCost.toFixed(1)}{" "}
              <span className="text-lg font-normal text-muted-foreground">₹/m³</span>
            </p>
          </Card>
        </div>

        {/* --- 2. MAIN LAYOUT GRID --- */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          
          {/* --- COLUMN 1: Operational --- */}
          <div className="space-y-8">
            <Card className="p-6">
              <h3 className="text-lg font-semibold text-foreground mb-4">
                Operational Parameters
              </h3>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <p className="text-xs text-muted-foreground flex items-center gap-1">
                    <Gauge className="w-4 h-4 text-orange-400" /> Temperature
                  </p>
                  <p className="text-2xl font-bold text-foreground">
                    {dashboardMetrics.temp} °C
                  </p>
                </div>
                <div className="space-y-2">
                  <p className="text-xs text-muted-foreground flex items-center gap-1">
                    <Layers className="w-4 h-4 text-purple-400" /> pH Level
                  </p>
                  <p className="text-2xl font-bold text-foreground">
                    {dashboardMetrics.ph.toFixed(2)}
                  </p>
                </div>
                <div className="space-y-2">
                  <p className="text-xs text-muted-foreground flex items-center gap-1">
                    <Droplets className="w-4 h-4 text-blue-400" /> D.O.
                  </p>
                  <p className="text-2xl font-bold text-foreground">
                    {dashboardMetrics.do.toFixed(1)} mg/L
                  </p>
                </div>
                <div className="space-y-2">
                  <p className="text-xs text-muted-foreground flex items-center gap-1">
                    <Zap className="w-4 h-4 text-yellow-400" /> Power
                  </p>
                  <p className="text-2xl font-bold text-foreground">
                    {dashboardMetrics.power.toFixed(1)} kW
                  </p>
                </div>
              </div>
            </Card>

            <Card className="p-6">
              <h3 className="text-lg font-semibold text-foreground mb-4">
                System Indicators
              </h3>
              <div className="space-y-6">
                <div className="flex justify-between items-center">
                  <div>
                    <p className="text-sm text-muted-foreground">Flow Rate</p>
                    <p className="text-2xl font-bold text-green-500 mt-1">
                      {dashboardMetrics.flowRate.toFixed(1)}{" "}
                      <span className="text-lg font-normal text-muted-foreground">m³/h</span>
                    </p>
                  </div>
                  <span className="text-green-500 text-sm font-medium">+2.5%</span>
                </div>
                <div className="flex justify-between items-center">
                  <div>
                    <p className="text-sm text-muted-foreground">BOD Removal</p>
                    <p className="text-2xl font-bold text-green-500 mt-1">
                      {dashboardMetrics.bodRemoval.toFixed(1)}{" "}
                      <span className="text-lg font-normal text-muted-foreground">%</span>
                    </p>
                  </div>
                  <span className="text-green-500 text-sm font-medium">+1.2%</span>
                </div>
              </div>
            </Card>
          </div>

          {/* --- COLUMN 2: IMPROVED CHARTS & HISTORY --- */}
          <div className="space-y-8">
            
            {/* --- REAL-TIME CHART --- */}
            <Card className="p-6 flex flex-col h-[450px] shadow-lg border-border/60">
              <div className="flex items-center justify-between mb-6">
                <div className="flex items-center gap-2">
                    <div className="p-1.5 bg-cyan-500/10 rounded-md">
                        <Activity className="w-4 h-4 text-cyan-500" />
                    </div>
                    <h3 className="text-lg font-semibold text-foreground">Real-Time Analysis</h3>
                </div>
                <Tabs defaultValue="combined" onValueChange={(v) => setChartView(v as any)} className="w-auto">
                    <TabsList className="grid w-full grid-cols-4 h-8 bg-muted/50">
                        <TabsTrigger value="combined" className="text-xs data-[state=active]:bg-background">Combined</TabsTrigger>
                        <TabsTrigger value="efficiency" className="text-xs data-[state=active]:bg-background">Eff</TabsTrigger>
                        <TabsTrigger value="energy" className="text-xs data-[state=active]:bg-background">Energy</TabsTrigger>
                        <TabsTrigger value="flow" className="text-xs data-[state=active]:bg-background">Flow</TabsTrigger>
                    </TabsList>
                </Tabs>
              </div>

              <div className="flex-1 w-full min-h-0">
                {chartData.length > 0 ? (
                    <ResponsiveContainer width="100%" height="100%">
                        {chartView === 'combined' ? (
                            // DUAL AXIS COMPOSED CHART
                            <ComposedChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                                <defs>
                                    <linearGradient id="colorEffCombined" x1="0" y1="0" x2="0" y2="1">
                                        <stop offset="5%" stopColor="#22c55e" stopOpacity={0.3}/>
                                        <stop offset="95%" stopColor="#22c55e" stopOpacity={0}/>
                                    </linearGradient>
                                </defs>
                                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} opacity={0.4} />
                                <XAxis 
                                    dataKey="time" 
                                    tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 10 }} 
                                    tickLine={false} axisLine={false}
                                />
                                <YAxis 
                                    yAxisId="left"
                                    orientation="left"
                                    tick={{ fill: '#22c55e', fontSize: 10 }} 
                                    tickLine={false} axisLine={false}
                                    label={{ value: 'Eff %', angle: -90, position: 'insideLeft', fill: '#22c55e', fontSize: 10 }}
                                />
                                <YAxis 
                                    yAxisId="right"
                                    orientation="right"
                                    tick={{ fill: '#f59e0b', fontSize: 10 }} 
                                    tickLine={false} axisLine={false}
                                    label={{ value: 'kWh', angle: 90, position: 'insideRight', fill: '#f59e0b', fontSize: 10 }}
                                />
                                <Tooltip content={<CustomTooltip />} cursor={{ stroke: 'hsl(var(--muted-foreground))', strokeWidth: 1, strokeDasharray: '4 4' }} />
                                <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '10px' }} />
                                
                                <Bar 
                                    yAxisId="right"
                                    dataKey="energy" 
                                    name="Energy (kWh)" 
                                    fill="#f59e0b" 
                                    radius={[4, 4, 0, 0]} 
                                    barSize={20}
                                    opacity={0.8}
                                />
                                <Area 
                                    yAxisId="left"
                                    type="monotone" 
                                    dataKey="efficiency" 
                                    name="Efficiency (%)" 
                                    stroke="#22c55e" 
                                    fill="url(#colorEffCombined)" 
                                    strokeWidth={3}
                                />
                            </ComposedChart>
                        ) : (
                            // SINGLE METRIC AREA CHART
                            <AreaChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                                <defs>
                                    <linearGradient id="colorVal" x1="0" y1="0" x2="0" y2="1">
                                        <stop offset="5%" stopColor={
                                            chartView === 'energy' ? '#f59e0b' : 
                                            chartView === 'flow' ? '#06b6d4' : '#22c55e'
                                        } stopOpacity={0.4}/>
                                        <stop offset="95%" stopColor={
                                            chartView === 'energy' ? '#f59e0b' : 
                                            chartView === 'flow' ? '#06b6d4' : '#22c55e'
                                        } stopOpacity={0}/>
                                    </linearGradient>
                                </defs>
                                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} opacity={0.4} />
                                <XAxis 
                                    dataKey="time" 
                                    tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 10 }} 
                                    tickLine={false}
                                    axisLine={false}
                                />
                                <YAxis 
                                    tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 10 }} 
                                    tickLine={false}
                                    axisLine={false}
                                    domain={['auto', 'auto']}
                                />
                                <Tooltip content={<CustomTooltip />} cursor={{ stroke: 'hsl(var(--foreground))', strokeWidth: 1 }} />
                                
                                {chartView === 'efficiency' && <ReferenceLine y={90} label="Target" stroke="hsl(var(--muted-foreground))" strokeDasharray="3 3" />}

                                <Area 
                                    type="monotone" 
                                    dataKey={chartView} 
                                    name={chartView === 'efficiency' ? 'Removal Eff' : chartView === 'energy' ? 'Energy' : 'Flow Rate'}
                                    unit={chartView === 'efficiency' ? '%' : chartView === 'energy' ? ' kWh' : ' MLD'}
                                    stroke={
                                        chartView === 'energy' ? '#f59e0b' : 
                                        chartView === 'flow' ? '#06b6d4' : '#22c55e'
                                    } 
                                    fillOpacity={1} 
                                    fill="url(#colorVal)" 
                                    strokeWidth={3}
                                    animationDuration={1500}
                                />
                            </AreaChart>
                        )}
                    </ResponsiveContainer>
                ) : (
                    <div className="flex h-full items-center justify-center text-muted-foreground text-sm flex-col gap-2">
                        <Loader2 className="w-5 h-5 animate-spin" />
                        <span>Gathering real-time telemetry...</span>
                    </div>
                )}
              </div>
            </Card>

            {/* Latest Simulation Runs */}
            <Card className="p-6 bg-card border border-border">
              <h3 className="text-lg font-semibold text-foreground mb-4 flex items-center gap-2">
                <History className="w-5 h-5 text-muted-foreground" />
                Latest Simulation Runs
              </h3>

              <div className="divide-y divide-border -mx-4">
                {history.length === 0 ? (
                  <div className="p-6 text-center text-muted-foreground">
                    No recent simulation records found.
                  </div>
                ) : (
                  history.slice(0, 4).map((item, idx) => {
                    const flow = findValue(item, "Q_in_mld") ?? findValue(item, "Q_bio_mld") ?? findValue(item, "Q_ter_mld") ?? 0
                    
                    let rowEnergy = 0
                    if (item.stage === "primary") {
                      rowEnergy = (findValue(item, "daf_energy_kwh_day") || 0) + (findValue(item, "sed_energy_kwh_day") || 0)
                    } else if (item.stage === "secondary") {
                      rowEnergy = findValue(item, "total_bio_energy_kwh_day") || 0
                    } else if (item.stage === "tertiary") {
                      rowEnergy = findValue(item, "tertiary_total_energy_kwh_day") || 0
                    }

                    const timeStr = new Date(item.timestamp).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" })
                    const dotColor = item.stage === 'primary' ? 'bg-blue-500' : item.stage === 'secondary' ? 'bg-green-500' : 'bg-purple-500'

                    return (
                      <div key={item.id ?? idx} className="p-4 hover:bg-muted/50 transition-colors">
                        <div className="flex justify-between items-center mb-2">
                            <div className="flex items-center gap-2">
                                <span className={`w-2 h-2 rounded-full ${dotColor}`}></span>
                                <span className="text-sm font-semibold capitalize">{item.stage}</span>
                            </div>
                            <span className="text-xs text-muted-foreground font-mono">{timeStr}</span>
                        </div>
                        <div className="grid grid-cols-2 gap-4 text-sm">
                            <div>
                                <span className="text-xs text-muted-foreground block">Flow</span>
                                <span className="font-mono">{flow} MLD</span>
                            </div>
                            <div className="text-right">
                                <span className="text-xs text-muted-foreground block">Energy</span>
                                <span className="font-mono">{rowEnergy.toFixed(1)} kWh</span>
                            </div>
                        </div>
                      </div>
                    )
                  })
                )}
              </div>
              <Button variant="link" className="w-full mt-2 text-sm" onClick={() => router.push("/simulation-history")}>
                View Full History <ArrowRight className="w-4 h-4 ml-2" />
              </Button>
            </Card>
          </div>

          {/* --- COLUMN 3: EXPORT & PROFILE --- */}
          <div className="space-y-8">
             <Card className="p-6">
              <h3 className="text-lg font-semibold text-foreground mb-4">
                Energy Consumption
              </h3>
              <p className="text-sm text-muted-foreground mb-4">
                Average Daily Consumption (kWh)
              </p>
              <div className="space-y-4">
                {energyProfile.map((data, index) => (
                  <div key={index} className="space-y-1">
                    <div className="flex justify-between text-xs">
                      <span>{data.stage}</span>
                      <span className="font-mono text-foreground">
                        {data.value.toFixed(1)} kWh
                      </span>
                    </div>
                    <div className="flex-1 h-3 bg-secondary rounded overflow-hidden">
                      <div
                        className={`h-full ${data.color} transition-all duration-500 ease-out`}
                        style={{
                          width: `${maxEnergyVal > 0 ? (data.value / maxEnergyVal) * 100 : 0}%`,
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </Card>

            <Card className="p-6">
              <h3 className="text-lg font-semibold text-foreground mb-4">
                Export Report
              </h3>
              <div className="flex gap-2 mb-4">
                <Button variant={exportFormat === "PDF" ? "default" : "secondary"} className="flex-1" onClick={() => setExportFormat("PDF")}>
                   <FileText className="w-4 h-4 mr-2" /> PDF
                </Button>
                <Button variant={exportFormat === "CSV" ? "default" : "secondary"} className="flex-1" onClick={() => setExportFormat("CSV")}>
                   <TableIcon className="w-4 h-4 mr-2" /> CSV
                </Button>
              </div>
              <p className="text-sm text-muted-foreground mb-2">Date Range</p>
              <select
                className="w-full p-2 border border-border bg-background rounded-md text-foreground mb-4"
                value={dateRange}
                onChange={(e) => setDateRange(e.target.value)}
              >
                <option>Last 7 Days</option>
                <option>Last 30 Days</option>
              </select>
              <Button className="w-full bg-cyan-600 hover:bg-cyan-700" onClick={handleExport}>
                {exportFormat === "CSV" ? "Download Full Data (CSV)" : "Download Report (PDF)"}
              </Button>
            </Card>
          </div>
        </div>
      </main>
    </div>
  )
}