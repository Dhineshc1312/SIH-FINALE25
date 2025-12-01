"use client"

import { useEffect, useState, useCallback } from "react"
import { useRouter } from "next/navigation"
import { Header } from "@/components/header"
import { Card } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { useAuth } from "@/components/auth-provider"
import { fetchSimulationHistory } from "@/lib/api-client"
import { DataVisualization } from "@/components/data-visualization" 
import { Loader2, Zap, Droplets, Leaf, TrendingUp, Gauge, Clock, Cloud, Layers, BarChart3, History, ArrowRight, CheckCircle2 } from "lucide-react"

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

// Interface for the calculated dashboard metrics
interface DashboardMetrics {
    // Sustainability KPIs (Aggregated over all history)
    waterSaved: number;
    co2Reduced: number;
    reuseRate: number; 
    treatmentCost: number; 
    
    // System Performance (Based on latest run)
    flowRate: number;
    bodRemoval: number;
    systemUptime: number; 
    
    // Water Quality Comparison (Based on latest run)
    effluentBOD: number;
    bodRemovalEff: number;
    codRemovalEff: number; 
    tssRemovalEff: number;
    
    // Operational Parameters (Placeholders)
    temp: number;
    ph: number;
    do: number;
    power: number;
}


export default function EnvironmentPage() {
    const { user, isLoading: authLoading } = useAuth()
    const router = useRouter()
    
    const [history, setHistory] = useState<SimulationRun[]>([]) 
    const [loading, setLoading] = useState(true)
    const [chartData, setChartData] = useState<any[]>([]) 
    
    const [influentBOD, setInfluentBOD] = useState(300.0); 

    const [dashboardMetrics, setDashboardMetrics] = useState<DashboardMetrics>({
        waterSaved: 0, co2Reduced: 0, reuseRate: 87, treatmentCost: 12.5,
        flowRate: 0, bodRemoval: 0, systemUptime: 99.7,
        effluentBOD: 0,
        bodRemovalEff: 0,
        codRemovalEff: 92.7, 
        tssRemovalEff: 0,
        temp: 26.9, ph: 7.20, do: 6.2, power: 58.9
    })

    const [exportFormat, setExportFormat] = useState<'JSON' | 'CSV'>('JSON');
    const [dateRange, setDateRange] = useState('Last 7 Days');


    // --- 1. SIMULATION FUNCTION: Real-Time Influent BOD ---
    const simulateInfluentBOD = useCallback(() => {
        const now = new Date();
        const hour = now.getHours();
        
        let baseBOD = 300; 
        
        let factor = 1.0;
        if (hour >= 6 && hour < 10) factor = 1.1; 
        else if (hour >= 10 && hour < 18) factor = 1.2; 
        else if (hour >= 0 && hour < 6) factor = 0.8; 

        const noise = (Math.random() - 0.5) * 10; 
        
        const newBOD = Math.max(250, baseBOD * factor + noise); 
        setInfluentBOD(newBOD);
        
    }, []);


    // --- 2. CORE METRICS CALCULATION FUNCTION ---
    const processDashboardMetrics = useCallback((data: SimulationRun[], currentInfluentBOD: number) => {
        let totalEnergy = 0;
        let totalWaterFlowML = 0;
        
        const latestRun = data.length > 0 ? data[data.length - 1] : null;

        data.forEach(run => {
            let runEnergy = 0;
            if (run.outputs) {
                if (run.stage === 'primary') runEnergy = (run.outputs.daf_energy_kwh_day || 0) + (run.outputs.sed_energy_kwh_day || 0);
                if (run.stage === 'secondary') runEnergy = (run.outputs.total_bio_energy_kwh_day || 0);
                if (run.stage === 'tertiary') runEnergy = (run.outputs.tertiary_total_energy_kwh_day || 0);
            }
            totalEnergy += runEnergy;

            const q = parseFloat(run.inputs.Q_in_mld ?? run.inputs.Q_bio_mld ?? run.inputs.Q_ter_mld ?? '0');
            if (!isNaN(q)) {
                totalWaterFlowML += q;
            }
        });

        const co2 = totalEnergy * 0.5; 
        const co2Tons = co2 / 1000; 
        
        const bodRemovalPct = latestRun?.outputs?.BOD_total_eff_pct || 0;
        const effluentBOD = currentInfluentBOD * (1 - (bodRemovalPct / 100));

        const timelineMap = new Map<string, { date: string, totalVolume: number, runCount: number }>();
        data.forEach(run => {
             const q = parseFloat(run.inputs.Q_in_mld ?? run.inputs.Q_bio_mld ?? run.inputs.Q_ter_mld ?? '0');
             const dateKey = new Date(run.timestamp).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
             if (!timelineMap.has(dateKey)) { timelineMap.set(dateKey, { date: dateKey, totalVolume: 0, runCount: 0 }); }
             const dayData = timelineMap.get(dateKey)!;
             dayData.totalVolume += q;
             dayData.runCount += 1;
        });

        const chartArray = Array.from(timelineMap.values())
            .map(day => ({ date: day.date, volume: day.totalVolume / day.runCount }))
            .reverse();
        
        setChartData(chartArray);


        setDashboardMetrics(prev => ({
            ...prev,
            waterSaved: totalWaterFlowML * 1000, 
            co2Reduced: co2Tons,
            flowRate: parseFloat(latestRun?.inputs.Q_in_mld ?? '0') * 41.67, 
            bodRemoval: bodRemovalPct,
            effluentBOD: effluentBOD,
            bodRemovalEff: bodRemovalPct,
            tssRemovalEff: latestRun?.outputs?.sed_TSS_removal_eff_pct || 0,
        }));
    }, [influentBOD]);


    // --- 3. EXPORT LOGIC ---
    const handleExport = useCallback(() => {
        if (history.length === 0) {
            alert("No simulation data to export.");
            return;
        }
        
        const dataToExport = history.map(item => ({
            id: item.id,
            timestamp: new Date(item.timestamp).toLocaleString(),
            stage: item.stage,
            flow_mld: item.inputs.Q_in_mld || item.inputs.Q_bio_mld || item.inputs.Q_ter_mld || '0',
            influent_bod_mgL: influentBOD,
            // ... add other fields
        }));
        
        let content: string;
        let filename: string;

        if (exportFormat === 'JSON') {
            content = JSON.stringify(dataToExport, null, 2);
            filename = `report_${dateRange}.json`;
        } else {
            const headers = Object.keys(dataToExport[0]).join(',');
            const rows = dataToExport.map(row => Object.values(row).map(v => `"${v}"`).join(','));
            content = [headers, ...rows].join('\n');
            filename = `report_${dateRange}.csv`;
        }

        const blob = new Blob([content], { type: exportFormat === 'JSON' ? 'application/json' : 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);

        const link = document.createElement('a');
        link.setAttribute('href', url);
        link.setAttribute('download', filename);
        link.style.visibility = 'hidden';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        alert(`Exported ${history.length} records to ${filename}`);
    }, [history, exportFormat, dateRange, influentBOD]);


    // 4. Data Fetching and Polling Hooks
    
    // Hook 4a: Set up polling for real-time influent BOD simulation
    useEffect(() => {
        simulateInfluentBOD(); 
        const interval = setInterval(simulateInfluentBOD, 10000); 
        return () => clearInterval(interval);
    }, [simulateInfluentBOD]); 


    // Hook 4b: Load simulation history and process metrics
    useEffect(() => {
        if (!authLoading && !user) {
            router.push("/login")
            return;
        }
        
        const loadData = async () => {
            if (user) {
                try {
                    const data = await fetchSimulationHistory() as SimulationRun[] 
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

    return (
        <div className="min-h-screen bg-background flex flex-col"> 
            <Header />
            
            <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
                
                {/* --- 1. SUSTAINABILITY KEY PERFORMANCE INDICATORS --- */}
                <h2 className="text-xl font-semibold text-foreground mb-4">Sustainability Key Performance Indicators</h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
                    <Card className="p-6 border-green-500/50 bg-card hover:border-green-500 transition-colors">
                        <div className="flex items-start justify-between">
                            <h3 className="text-sm text-muted-foreground">Freshwater Saved Daily</h3>
                            <Droplets className="w-5 h-5 text-green-500" />
                        </div>
                        <p className="text-3xl font-bold text-green-500 mt-2">{Math.round(dashboardMetrics.waterSaved).toLocaleString()} <span className="text-lg font-normal text-muted-foreground">m³</span></p>
                    </Card>
                    <Card className="p-6 border-blue-500/50 bg-card hover:border-blue-500 transition-colors">
                        <div className="flex items-start justify-between">
                            <h3 className="text-sm text-muted-foreground">CO₂ Reduced Daily</h3>
                            <Leaf className="w-5 h-5 text-blue-500" />
                        </div>
                        <p className="text-3xl font-bold text-blue-500 mt-2">{dashboardMetrics.co2Reduced.toFixed(1)} <span className="text-lg font-normal text-muted-foreground">tons</span></p>
                    </Card>
                    <Card className="p-6 border-cyan-500/50 bg-card hover:border-cyan-500 transition-colors">
                        <div className="flex items-start justify-between">
                            <h3 className="text-sm text-muted-foreground">Water Reuse Rate</h3>
                            <TrendingUp className="w-5 h-5 text-cyan-500" />
                        </div>
                        <p className="text-3xl font-bold text-cyan-500 mt-2">{dashboardMetrics.reuseRate.toFixed(0)} <span className="text-lg font-normal text-muted-foreground">%</span></p>
                    </Card>
                    <Card className="p-6 border-gray-500/50 bg-card hover:border-gray-500 transition-colors">
                        <div className="flex items-start justify-between">
                            <h3 className="text-sm text-muted-foreground">Treatment Cost</h3>
                            <Zap className="w-5 h-5 text-gray-500" />
                        </div>
                        <p className="text-3xl font-bold text-gray-500 mt-2">{dashboardMetrics.treatmentCost.toFixed(1)} <span className="text-lg font-normal text-muted-foreground">₹/m³</span></p>
                    </Card>
                </div>

                {/* --- 2. MAIN LAYOUT GRID (3 Columns) --- */}
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                    
                    {/* --- COLUMN 1: Operational & System Performance --- */}
                    <div className="space-y-8">
                        
                        {/* Operational Parameters */}
                        <Card className="p-6">
                            <h3 className="text-lg font-semibold text-foreground mb-4">Operational Parameters</h3>
                            <p className="text-sm text-muted-foreground mb-4">Real-time environmental conditions</p>
                            <div className="grid grid-cols-2 gap-4">
                                <div className="space-y-2">
                                    <p className="text-xs text-muted-foreground flex items-center gap-1"><Gauge className="w-4 h-4 text-orange-400" /> Temperature</p>
                                    <p className="text-2xl font-bold text-foreground">{dashboardMetrics.temp} °C</p>
                                </div>
                                <div className="space-y-2">
                                    <p className="text-xs text-muted-foreground flex items-center gap-1"><Layers className="w-4 h-4 text-purple-400" /> pH Level</p>
                                    <p className="text-2xl font-bold text-foreground">{dashboardMetrics.ph.toFixed(2)}</p>
                                </div>
                                <div className="space-y-2">
                                    <p className="text-xs text-muted-foreground flex items-center gap-1"><Droplets className="w-4 h-4 text-blue-400" /> Dissolved Oxygen</p>
                                    <p className="text-2xl font-bold text-foreground">{dashboardMetrics.do.toFixed(1)} mg/L</p>
                                </div>
                                <div className="space-y-2">
                                    <p className="text-xs text-muted-foreground flex items-center gap-1"><Zap className="w-4 h-4 text-yellow-400" /> Power Consumption</p>
                                    <p className="text-2xl font-bold text-foreground">{dashboardMetrics.power.toFixed(1)} kW</p>
                                </div>
                            </div>
                        </Card>

                        {/* System Performance Indicators */}
                        <Card className="p-6">
                            <h3 className="text-lg font-semibold text-foreground mb-4">System Performance Indicators</h3>
                            <p className="text-sm text-muted-foreground mb-4">Core metrics for water treatment efficiency</p>
                            <div className="space-y-6">
                                {/* Flow Rate - DYNAMIC */}
                                <div className="flex justify-between items-center">
                                    <div>
                                        <p className="text-sm text-muted-foreground">Flow Rate</p>
                                        <p className="text-2xl font-bold text-green-500 mt-1">{dashboardMetrics.flowRate.toFixed(1)} <span className="text-lg font-normal text-muted-foreground">m³/h</span></p>
                                    </div>
                                    <span className="text-green-500 text-sm font-medium">+2.5%</span> 
                                </div>
                                {/* BOD Removal - DYNAMIC */}
                                <div className="flex justify-between items-center">
                                    <div>
                                        <p className="text-sm text-muted-foreground">BOD Removal</p>
                                        <p className="text-2xl font-bold text-green-500 mt-1">{dashboardMetrics.bodRemoval.toFixed(1)} <span className="text-lg font-normal text-muted-foreground">%</span></p>
                                    </div>
                                    <span className="text-green-500 text-sm font-medium">+1.2%</span> 
                                </div>
                                {/* System Uptime - DYNAMIC */}
                                <div className="flex justify-between items-center">
                                    <div>
                                        <p className="text-sm text-muted-foreground">System Uptime</p>
                                        <p className="text-2xl font-bold text-green-500 mt-1">{dashboardMetrics.systemUptime.toFixed(1)} <span className="text-lg font-normal text-muted-foreground">%</span></p>
                                    </div>
                                    <span className="text-red-500 text-sm font-medium">-0.1%</span> 
                                </div>
                            </div>
                        </Card>
                        
                        {/* Weather & Seasonal Data (STATIC) */}
                        <Card className="p-6">
                            <h3 className="text-lg font-semibold text-foreground mb-4">Weather & Seasonal Data</h3>
                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <p className="text-xs text-muted-foreground flex items-center gap-1"><Cloud className="w-4 h-4 text-sky-400" /> Current Temp</p>
                                    <p className="text-3xl font-bold text-green-500 mt-1">10.5°C</p>
                                    <span className="text-sm text-muted-foreground">Fall</span>
                                </div>
                                <div>
                                    <p className="text-xs text-muted-foreground flex items-center gap-1"><Droplets className="w-4 h-4 text-blue-400" /> Humidity</p>
                                    <p className="text-3xl font-bold text-foreground mt-1">87%</p>
                                    <span className="text-sm text-muted-foreground">Moisture level</span>
                                </div>
                            </div>
                            
                            <div className="mt-6">
                                <p className="text-xs text-muted-foreground flex items-center gap-1 mb-1"><Droplets className="w-4 h-4 text-blue-400" /> Rainfall Impact</p>
                                <p className="text-2xl font-bold text-green-500 mt-1">0.0 mm</p>
                                <span className="text-sm text-muted-foreground">No rainfall - optimal conditions</span>
                            </div>

                            <h4 className="text-sm font-semibold text-foreground mt-6 mb-3">7-Day Forecast</h4>
                            <div className="grid grid-cols-2 gap-2 text-sm text-muted-foreground">
                                <p>Sun</p><p className="text-right text-foreground">25°C</p>
                                <p>Mon</p><p className="text-right text-foreground">27°C</p>
                                <p>Tue</p><p className="text-right text-foreground">30°C</p>
                                <p>Wed</p><p className="text-right text-foreground">22°C</p>
                                <p>Thu</p><p className="text-right text-foreground">28°C</p>
                            </div>
                        </Card>
                    </div>

                    {/* --- COLUMN 2: Simulation History & Placeholder Charts --- */}
                    <div className="space-y-8">
                        
                        {/* --- NEW CARD: Simulation History Log --- */}
                        <Card className="p-6">
                            <h3 className="text-lg font-semibold text-foreground mb-4 flex items-center gap-2">
                                <History className="w-5 h-5 text-muted-foreground" />
                                Latest Simulation Runs
                            </h3>
                            <div className="divide-y divide-border -mx-6">
                                {history.slice(0, 5).length === 0 ? (
                                    <div className="p-6 text-center text-muted-foreground">
                                        No recent simulation records found.
                                    </div>
                                ) : (
                                    history.slice(0, 5).map((item) => {
                                        let rowEnergy = 0;
                                        if (item.outputs) {
                                            if (item.stage === 'primary') rowEnergy = (item.outputs.daf_energy_kwh_day || 0) + (item.outputs.sed_energy_kwh_day || 0);
                                            if (item.stage === 'secondary') rowEnergy = (item.outputs.total_bio_energy_kwh_day || 0);
                                            if (item.stage === 'tertiary') rowEnergy = (item.outputs.tertiary_total_energy_kwh_day || 0);
                                        }

                                        const bodRemoval = item.outputs?.BOD_total_eff_pct || 0;
                                        const flow = item.inputs.Q_in_mld || item.inputs.Q_bio_mld || item.inputs.Q_ter_mld || '0';
                                        const stageColor = item.stage === 'primary' ? 'text-blue-500' : 
                                                           item.stage === 'secondary' ? 'text-green-500' : 'text-purple-500';

                                        return (
                                            <div key={item.id} className="p-4 px-6 hover:bg-muted/50 transition-colors text-sm"> 
                                                <div className="flex justify-between items-center mb-1">
                                                    <span className={`font-mono font-bold uppercase ${stageColor}`}>{item.stage}</span>
                                                    <span className="text-xs text-muted-foreground">
                                                        {new Date(item.timestamp).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit', timeZoneName: 'short'})}
                                                    </span>
                                                </div>
                                                <div className="grid grid-cols-3 text-xs text-muted-foreground">
                                                    <p>Flow: <span className="text-foreground">{parseFloat(flow).toFixed(1)} MLD</span></p>
                                                    <p>Energy: <span className="text-foreground">{Math.round(rowEnergy)} kWh</span></p>
                                                    <p>BOD Rem: <span className="text-green-500 font-bold">{bodRemoval.toFixed(1)}%</span></p>
                                                </div>
                                            </div>
                                        )
                                    })
                                )}
                            </div>
                            <Button variant="link" className="w-full mt-4 text-sm" onClick={() => router.push('/simulation-history')}>
                                View Full History <ArrowRight className="w-4 h-4 ml-2" />
                            </Button>
                        </Card>
                        
                        {/* Water Quality Profile (24h) (Placeholder) */}
                        <Card className="p-6">
                            <h3 className="text-lg font-semibold text-foreground mb-4">Water Quality Profile (24h)</h3>
                            <div className="h-[200px] flex items-end justify-between">
                                <BarChart3 className="w-full h-full text-blue-500/50" />
                            </div>
                            <div className="flex justify-between text-xs font-mono text-muted-foreground mt-2">
                                <span>Min 91.8</span>
                                <span>Avg 92.6</span>
                                <span>Max 93.4</span>
                            </div>
                        </Card>
                        
                        {/* Energy Consumption by Stage (Placeholder) */}
                        <Card className="p-6">
                            <h3 className="text-lg font-semibold text-foreground mb-4">Energy Consumption by Stage</h3>
                            <div className="space-y-4">
                                {[28.0, 30.0, 28.0, 32.0, 31.0, 29.0].map((energy, index) => (
                                    <div key={index} className="flex items-center gap-4">
                                        <span className="text-sm text-muted-foreground w-6">{index * 4}</span>
                                        <div className="flex-1 h-3 bg-gray-700 rounded overflow-hidden">
                                            <div className="h-full bg-orange-500" style={{ width: `${(energy / 35) * 100}%` }}></div> 
                                        </div>
                                        <span className="text-sm font-mono text-foreground">{ energy.toFixed(1) }</span>
                                    </div>
                                ))}
                            </div>
                            <div className="flex justify-between text-xs font-mono text-muted-foreground mt-4">
                                <span>Min 28.0</span>
                                <span>Avg 29.7</span>
                                <span>Max 32.0</span>
                            </div>
                        </Card>
                    </div>

                    {/* --- COLUMN 3: Historical Trends & Export Report --- */}
                    <div className="space-y-8">
                        
                        {/* Historical Trends (30 days) (Placeholder) */}
                        <Card className="p-6">
                            <h3 className="text-lg font-semibold text-foreground mb-4">Historical Trends (30 days)</h3>
                            
                            {/* Treatment Efficiency Chart Placeholder */}
                            <p className="text-sm text-muted-foreground mb-2">Treatment Efficiency</p>
                            <div className="h-[100px] flex items-end justify-between">
                                <BarChart3 className="w-full h-full text-teal-500/50" />
                            </div>
                            <div className="flex justify-between text-xs text-muted-foreground mt-2">
                                <span>2025-10-31</span>
                                <span className="text-green-500 font-medium">+1.3%</span>
                                <span>2025-11-29</span>
                            </div>

                            {/* Energy Usage (kWh) Bars Placeholder */}
                            <p className="text-sm text-muted-foreground mt-6 mb-2">Energy Usage (kWh)</p>
                            <div className="space-y-2">
                                {[{date: '11-23', energy: 36.4}, {date: '11-25', energy: 40.9}, {date: '11-27', energy: 42.3}, {date: '11-29', energy: 43.0}].map((data, index) => (
                                    <div key={data.date} className="flex items-center gap-4">
                                        <span className="text-sm text-muted-foreground w-12">2025-{data.date}</span>
                                        <div className="flex-1 h-2 bg-gray-700 rounded overflow-hidden">
                                            <div className="h-full bg-orange-500" style={{ width: `${(data.energy / 55) * 100}%` }}></div>
                                        </div>
                                        <span className="text-sm font-mono text-foreground">{ data.energy.toFixed(1) }</span>
                                    </div>
                                ))}
                            </div>
                        </Card>

                        {/* Export Report */}
                        <Card className="p-6">
                            <h3 className="text-lg font-semibold text-foreground mb-4">Export Report</h3>
                            <p className="text-sm text-muted-foreground mb-4">Format</p>
                            <div className="flex gap-2 mb-4">
                                <Button 
                                    variant={exportFormat === 'JSON' ? 'default' : 'secondary'} 
                                    className="flex-1"
                                    onClick={() => setExportFormat('JSON')}
                                >
                                    JSON
                                </Button>
                                <Button 
                                    variant={exportFormat === 'CSV' ? 'default' : 'secondary'} 
                                    className="flex-1"
                                    onClick={() => setExportFormat('CSV')}
                                >
                                    CSV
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
                                <option>Custom Range</option>
                            </select>
                            <Button className="w-full bg-cyan-600 hover:bg-cyan-700" onClick={handleExport}>Download Report</Button>
                        </Card>
                    </div>
                </div>

            </main>
        </div>
    )
}