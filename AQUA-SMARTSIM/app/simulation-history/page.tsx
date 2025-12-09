"use client"

import React, { useEffect, useState, useRef } from "react"
import { useRouter } from "next/navigation" 
// Assuming Header is a named export. If it's default, change to: import Header from "@/components/header"
import { Header } from "@/components/header" 
import { Card } from "@/components/ui/card" 
import { Button } from "@/components/ui/button" 
import { useAuth } from "@/components/auth-provider" 
import { fetchSimulationHistory } from "@/lib/api-client" 
import { 
  Loader2, Zap, Droplets, Leaf, History, ArrowLeft, 
  CheckCircle2, AlertCircle, Code, Scale, Printer, X,
  ChevronDown, ChevronUp, FileText
} from "lucide-react"

// --- TYPE DEFINITIONS ---
export interface SimulationRun {
  id: string;
  timestamp: string;
  stage: 'primary' | 'secondary' | 'tertiary';
  [key: string]: any; 
}

// --- 🛠️ HELPER: Robust Number Parser ---
const getMetric = (val: any): number | null => {
  if (val === undefined || val === null || val === "") return null;
  if (typeof val === 'number') return isNaN(val) ? null : val;
  const num = parseFloat(String(val).replace(/[^0-9.-]/g, ''));
  return isNaN(num) ? null : num;
};

// --- 🔍 HELPER: Recursive Deep Finder ---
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

  // 2. Check explicitly known container keys
  const priorityContainers = ['outputs', 'inputs', 'data', 'result', 'results', 'input_data', 'output_data'];
  for (const container of priorityContainers) {
    if (obj[container] && typeof obj[container] === 'object') {
      const found = findValue(obj[container], keyFragment, depth + 1);
      if (found !== null) return found;
    }
  }

  return null;
};

// --- 🧹 HELPER: Flatten Object for Detailed View ---
const flattenObject = (obj: any, prefix = '', res: Record<string, any> = {}) => {
    for (const key in obj) {
        if (!obj.hasOwnProperty(key)) continue;
        
        // Skip internal or large JSON blobs if necessary, but keep most for "All Details"
        if (['id', 'timestamp', 'stage', 'user_id', '_id'].includes(key) && prefix === '') continue;

        const propName = prefix ? `${prefix}.${key}` : key;
        
        if (typeof obj[key] === 'object' && obj[key] !== null && !Array.isArray(obj[key])) {
            flattenObject(obj[key], propName, res);
        } else if (Array.isArray(obj[key])) {
             // For arrays, just join them or show length to avoid massive expansion
             res[propName] = `[Array: ${obj[key].length} items]`;
        } else {
            res[propName] = obj[key];
        }
    }
    return res;
};

// --- 🏷️ HELPER: Format Label ---
const formatLabel = (key: string) => {
    // Remove prefixes like "outputs." or "inputs." for cleaner display if desired, 
    // or keep them for context. Here we replace underscores with spaces and capitalize.
    const cleanKey = key.split('.').pop() || key;
    return cleanKey
        .replace(/_/g, ' ')
        .replace(/([A-Z])/g, ' $1') // Add space before caps
        .replace(/\b\w/g, c => c.toUpperCase()) // Capitalize first letter
        .trim();
};

// --- 📂 HELPER: Categorize Keys ---
const categorizeKeys = (keys: string[]) => {
    const categories: Record<string, string[]> = {
        'Energy & Power': [],
        'Performance & Removal': [],
        'Hydraulics & Flow': [],
        'Physical Dimensions': [],
        'Costs & Financial': [],
        'Other Parameters': []
    };

    keys.forEach(key => {
        const lower = key.toLowerCase();
        if (lower.includes('energy') || lower.includes('kwh') || lower.includes('power') || lower.includes('watt')) {
            categories['Energy & Power'].push(key);
        } else if (lower.includes('removal') || lower.includes('eff') || lower.includes('bod') || lower.includes('cod') || lower.includes('tss') || lower.includes('nh4') || lower.includes('nitrogen') || lower.includes('phosphorus') || lower.includes('turbidity')) {
            categories['Performance & Removal'].push(key);
        } else if (lower.includes('flow') || lower.includes('mld') || lower.includes('m3') || lower.includes('hrt') || lower.includes('srt') || lower.includes('qa') || lower.includes('q_')) {
            categories['Hydraulics & Flow'].push(key);
        } else if (lower.includes('volume') || lower.includes('area') || lower.includes('depth') || lower.includes('width') || lower.includes('length') || lower.includes('diameter')) {
            categories['Physical Dimensions'].push(key);
        } else if (lower.includes('cost') || lower.includes('usd') || lower.includes('inr') || lower.includes('price') || lower.includes('capex') || lower.includes('opex')) {
            categories['Costs & Financial'].push(key);
        } else {
            categories['Other Parameters'].push(key);
        }
    });

    // Remove empty categories
    Object.keys(categories).forEach(k => {
        if (categories[k].length === 0) delete categories[k];
    });

    return categories;
};


// --- CALCULATORS ---
const calculateMetrics = (item: SimulationRun) => {
  const flow = findValue(item, 'Q_in_mld') ?? 
               findValue(item, 'Q_bio_mld') ?? 
               findValue(item, 'Q_ter_mld') ?? 
               0;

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

  const carbonEmissionsKg = rowEnergy > 0 ? rowEnergy * 0.5 : 0;

  let specificMetrics: { label: string; value: string; rawValue: number | null }[] = [];
  
  if (item.stage === 'primary') {
      const sedTSS = findValue(item, 'sed_TSS_removal_eff_pct');
      const screenTSS = findValue(item, 'screen_TSS_removal_eff_pct');
      const tssRem = sedTSS !== null && sedTSS > 0 ? sedTSS : screenTSS;
      const gritRem = findValue(item, 'grit_removal_eff_pct');

      specificMetrics = [
          { label: "TSS Removal", value: tssRem !== null ? `${tssRem.toFixed(1)}%` : "N/A", rawValue: tssRem },
          { label: "Grit Removal", value: gritRem !== null ? `${gritRem.toFixed(1)}%` : "N/A", rawValue: gritRem }
      ];
  } else if (item.stage === 'secondary') {
      const bodTotal = findValue(item, 'BOD_total_eff_pct');
      const nh4Total = findValue(item, 'NH4_total_eff_pct');

      specificMetrics = [
          { label: "BOD Removal", value: bodTotal !== null ? `${bodTotal.toFixed(1)}%` : "N/A", rawValue: bodTotal },
          { label: "NH4 Removal", value: nh4Total !== null ? `${nh4Total.toFixed(1)}%` : "N/A", rawValue: nh4Total }
      ];
  } else if (item.stage === 'tertiary') {
      const pathogen = findValue(item, 'overall_pathogen_removal_pct');
      const turbidity = findValue(item, 'turbidity_final_NTU');

      specificMetrics = [
          { label: "Pathogen Rem", value: pathogen !== null ? `${pathogen.toFixed(2)}%` : "N/A", rawValue: pathogen },
          { label: "Turbidity", value: turbidity !== null ? `${turbidity.toFixed(2)} NTU` : "N/A", rawValue: turbidity }
      ];
  }

  return { flow, rowEnergy, carbonEmissionsKg, specificMetrics };
};

// --- COMPONENT: COMPARISON VIEW (PDF READY) ---
const ComparisonView = ({ items, onBack }: { items: SimulationRun[], onBack: () => void }) => {
  const [showDetails, setShowDetails] = useState(false);
  
  const item1 = items[0];
  const item2 = items[1];
  const m1 = calculateMetrics(item1);
  const m2 = calculateMetrics(item2);

  // Prepare Detailed Data
  const flat1 = flattenObject(item1);
  const flat2 = flattenObject(item2);
  const allKeys = Array.from(new Set([...Object.keys(flat1), ...Object.keys(flat2)])).sort();
  const categorizedKeys = categorizeKeys(allKeys);

  const handlePrint = () => {
    // Force open details for print if they want a full report, 
    // or just print what is seen. Let's auto-open for a better "Print" experience.
    const wasClosed = !showDetails;
    if (wasClosed) setShowDetails(true);
    
    // Allow React to render state update before printing
    setTimeout(() => {
        window.print();
        // Optional: Close it back if it was closed, or leave it open.
        // if (wasClosed) setShowDetails(false); 
    }, 100);
  };

  const getDiffColor = (val1: number, val2: number, inverse = false) => {
    if (val1 === val2) return "text-gray-500";
    if (inverse) {
       // Lower is better (e.g. Energy)
       return val1 < val2 ? "text-green-600" : "text-red-500";
    }
    // Higher is better (e.g. Removal %)
    return val1 > val2 ? "text-green-600" : "text-red-500";
  };

  const renderValue = (val: any) => {
      if (typeof val === 'number') return val % 1 !== 0 ? val.toFixed(2) : val;
      if (val === undefined || val === null) return <span className="text-gray-300">-</span>;
      return String(val);
  };

  return (
    <div className="w-full bg-white text-black p-4 md:p-8 rounded-lg shadow-sm animate-in fade-in slide-in-from-bottom-4">
      {/* Print-only styles */}
      <style>{`
        @media print {
          @page { margin: 1cm; size: landscape; }
          body * { visibility: hidden; }
          #comparison-container, #comparison-container * { visibility: visible; }
          #comparison-container { position: absolute; left: 0; top: 0; width: 100%; }
          .no-print { display: none !important; }
          .print-bg-slate { background-color: #f1f5f9 !important; -webkit-print-color-adjust: exact; }
          .print-bg-blue { background-color: #eff6ff !important; -webkit-print-color-adjust: exact; }
          .print-border { border: 1px solid #e2e8f0 !important; }
          .page-break { page-break-before: always; }
          .table-header { background-color: #f8fafc !important; -webkit-print-color-adjust: exact; }
        }
      `}</style>

      {/* Header / Actions */}
      <div className="flex justify-between items-center mb-8 no-print">
        <Button variant="ghost" onClick={onBack}>
          <ArrowLeft className="w-4 h-4 mr-2" /> Back to History
        </Button>
        <div className="flex gap-2">
           <Button variant="outline" onClick={() => setShowDetails(!showDetails)}>
              {showDetails ? <ChevronUp className="w-4 h-4 mr-2"/> : <ChevronDown className="w-4 h-4 mr-2"/>}
              {showDetails ? "Hide Details" : "See More Details"}
           </Button>
           <Button onClick={handlePrint} className="bg-blue-600 hover:bg-blue-700 text-white">
             <Printer className="w-4 h-4 mr-2" /> Print Full Report
           </Button>
        </div>
      </div>

      <div id="comparison-container" className="max-w-5xl mx-auto rounded-lg bg-white">
        
        {/* PDF Header */}
        <div className="bg-slate-50 p-6 border border-gray-200 rounded-t-lg print-bg-slate mb-6">
          <div className="flex justify-between items-start">
            <div>
                <h2 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
                    <Scale className="w-6 h-6 text-blue-600" /> Simulation Comparison Report
                </h2>
                <p className="text-gray-500 text-sm mt-1">Generated on {new Date().toLocaleDateString()}</p>
            </div>
            <div className="text-right">
                <div className="text-xs text-gray-400 font-mono">ID: {item1.id.slice(0,6)} vs {item2.id.slice(0,6)}</div>
            </div>
          </div>
        </div>

        {/* 1. HIGH LEVEL SUMMARY GRID */}
        <div className="mb-8 border border-gray-200 rounded-lg overflow-hidden">
            <div className="bg-gray-100 p-3 border-b border-gray-200 font-bold text-gray-700 text-sm uppercase tracking-wider print-bg-slate">
                Executive Summary
            </div>
            <div className="grid grid-cols-3 divide-x divide-gray-200">
            
            {/* Labels Column */}
            <div className="col-span-1 bg-gray-50/50">
                <div className="p-4 h-24 flex items-center border-b border-gray-200 font-medium text-gray-600">Run Details</div>
                <div className="p-4 h-20 flex items-center border-b border-gray-200 font-medium text-gray-600">Volume (MLD)</div>
                <div className="p-4 h-20 flex items-center border-b border-gray-200 font-medium text-gray-600">Total Energy</div>
                <div className="p-4 h-20 flex items-center border-b border-gray-200 font-medium text-gray-600">Carbon Footprint</div>
                <div className="p-4 h-20 flex items-center border-b border-gray-200 font-medium text-gray-600">Key Efficiency 1</div>
                <div className="p-4 h-20 flex items-center border-gray-200 font-medium text-gray-600">Key Efficiency 2</div>
            </div>

            {/* Item 1 */}
            <div className="col-span-1 bg-white">
                <div className="p-4 h-24 border-b border-gray-200 flex flex-col justify-center">
                    <span className="font-bold text-lg text-gray-900">Simulation A</span>
                    <span className="text-xs text-gray-500 font-mono">{item1.id.slice(0,8)}...</span>
                    <span className="px-2 py-0.5 mt-1 w-fit rounded bg-slate-100 text-slate-800 text-[10px] uppercase font-bold border border-slate-200">{item1.stage}</span>
                </div>
                
                <div className="p-4 h-20 border-b border-gray-200 flex items-center justify-center text-xl font-mono">
                    {m1.flow.toFixed(1)}
                </div>

                <div className={`p-4 h-20 border-b border-gray-200 flex items-center justify-center text-xl font-mono ${getDiffColor(m1.rowEnergy, m2.rowEnergy, true)}`}>
                    {Math.round(m1.rowEnergy)} <span className="text-xs ml-1 text-gray-400">kWh</span>
                </div>

                <div className={`p-4 h-20 border-b border-gray-200 flex items-center justify-center text-xl font-mono ${getDiffColor(m1.carbonEmissionsKg, m2.carbonEmissionsKg, true)}`}>
                    {m1.carbonEmissionsKg.toFixed(1)} <span className="text-xs ml-1 text-gray-400">kg</span>
                </div>

                <div className="p-4 h-20 border-b border-gray-200 flex flex-col items-center justify-center">
                    <span className="text-[10px] text-gray-400 uppercase font-bold mb-0.5">{m1.specificMetrics[0]?.label || '-'}</span>
                    <span className="text-lg font-mono font-bold">{m1.specificMetrics[0]?.value || 'N/A'}</span>
                </div>

                <div className="p-4 h-20 border-gray-200 flex flex-col items-center justify-center">
                    <span className="text-[10px] text-gray-400 uppercase font-bold mb-0.5">{m1.specificMetrics[1]?.label || '-'}</span>
                    <span className="text-lg font-mono font-bold">{m1.specificMetrics[1]?.value || 'N/A'}</span>
                </div>
            </div>

            {/* Item 2 */}
            <div className="col-span-1 bg-blue-50/30 print-bg-blue">
                <div className="p-4 h-24 border-b border-gray-200 flex flex-col justify-center">
                    <span className="font-bold text-lg text-blue-900">Simulation B</span>
                    <span className="text-xs text-blue-500 font-mono">{item2.id.slice(0,8)}...</span>
                    <span className="px-2 py-0.5 mt-1 w-fit rounded bg-blue-100 text-blue-800 text-[10px] uppercase font-bold border border-blue-200">{item2.stage}</span>
                </div>

                <div className="p-4 h-20 border-b border-gray-200 flex items-center justify-center text-xl font-mono">
                    {m2.flow.toFixed(1)}
                </div>

                <div className={`p-4 h-20 border-b border-gray-200 flex items-center justify-center text-xl font-mono ${getDiffColor(m2.rowEnergy, m1.rowEnergy, true)}`}>
                    {Math.round(m2.rowEnergy)} <span className="text-xs ml-1 text-gray-400">kWh</span>
                </div>

                <div className={`p-4 h-20 border-b border-gray-200 flex items-center justify-center text-xl font-mono ${getDiffColor(m2.carbonEmissionsKg, m1.carbonEmissionsKg, true)}`}>
                    {m2.carbonEmissionsKg.toFixed(1)} <span className="text-xs ml-1 text-gray-400">kg</span>
                </div>

                <div className="p-4 h-20 border-b border-gray-200 flex flex-col items-center justify-center">
                    <span className="text-[10px] text-gray-400 uppercase font-bold mb-0.5">{m2.specificMetrics[0]?.label || '-'}</span>
                    <span className="text-lg font-mono font-bold">{m2.specificMetrics[0]?.value || 'N/A'}</span>
                </div>

                <div className="p-4 h-20 border-gray-200 flex flex-col items-center justify-center">
                    <span className="text-[10px] text-gray-400 uppercase font-bold mb-0.5">{m2.specificMetrics[1]?.label || '-'}</span>
                    <span className="text-lg font-mono font-bold">{m2.specificMetrics[1]?.value || 'N/A'}</span>
                </div>
            </div>

            </div>
        </div>

        {/* 2. DETAILED REPORT (Expandable) */}
        {showDetails && (
            <div className="mt-8 animate-in fade-in slide-in-from-top-2">
                <div className="flex items-center gap-2 mb-4">
                    <FileText className="w-5 h-5 text-gray-600"/>
                    <h3 className="text-xl font-bold text-gray-900">Detailed Parameter Report</h3>
                </div>

                {Object.entries(categorizedKeys).map(([category, keys]) => (
                    <div key={category} className="mb-6 break-inside-avoid">
                        <h4 className="text-sm font-bold text-blue-600 uppercase tracking-wider mb-2 border-b border-blue-100 pb-1">
                            {category}
                        </h4>
                        <div className="border border-gray-200 rounded-md overflow-hidden">
                            <table className="w-full text-sm text-left">
                                <thead className="bg-gray-50 text-gray-500 font-medium table-header">
                                    <tr>
                                        <th className="px-4 py-2 w-1/3">Parameter</th>
                                        <th className="px-4 py-2 w-1/3 border-l border-gray-200">Simulation A</th>
                                        <th className="px-4 py-2 w-1/3 border-l border-gray-200">Simulation B</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-gray-100">
                                    {keys.map((key, idx) => {
                                        const v1 = flat1[key];
                                        const v2 = flat2[key];
                                        // Simple diff highlight: bold if different
                                        const isDifferent = v1 !== v2;
                                        
                                        return (
                                            <tr key={key} className={idx % 2 === 0 ? "bg-white" : "bg-gray-50/50"}>
                                                <td className="px-4 py-2 font-medium text-gray-700 break-words">
                                                    {formatLabel(key)}
                                                    <div className="text-[9px] text-gray-400 font-mono">{key}</div>
                                                </td>
                                                <td className={`px-4 py-2 border-l border-gray-200 font-mono ${isDifferent ? 'font-bold text-gray-900' : 'text-gray-600'}`}>
                                                    {renderValue(v1)}
                                                </td>
                                                <td className={`px-4 py-2 border-l border-gray-200 font-mono ${isDifferent ? 'font-bold text-blue-800 bg-blue-50/30' : 'text-gray-600'}`}>
                                                    {renderValue(v2)}
                                                </td>
                                            </tr>
                                        )
                                    })}
                                </tbody>
                            </table>
                        </div>
                    </div>
                ))}
            </div>
        )}

        {!showDetails && (
             <div className="text-center py-8 bg-gray-50 rounded-lg border border-dashed border-gray-300 no-print cursor-pointer hover:bg-gray-100 transition-colors" onClick={() => setShowDetails(true)}>
                <p className="text-gray-500 font-medium">Click to see full detailed parameter list...</p>
             </div>
        )}

      </div>
    </div>
  );
};


// --- MAIN PAGE COMPONENT ---
export default function SimulationHistoryPage() {
  const { user, isLoading: authLoading } = useAuth()
  const router = useRouter()
  
  const [history, setHistory] = useState<SimulationRun[]>([])
  const [loading, setLoading] = useState(true)
  const [showDebug, setShowDebug] = useState(false)
  
  // New States for Comparison
  const [selectedIds, setSelectedIds] = useState<string[]>([])
  const [isComparing, setIsComparing] = useState(false)

  // 1. Load Data
  useEffect(() => {
    if (!authLoading && !user) {
        router.push("/login")
        return;
    }

    const loadData = async () => {
      if (user) {
        try {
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

  // --- HANDLERS ---
  const toggleSelection = (id: string) => {
    if (selectedIds.includes(id)) {
      setSelectedIds(prev => prev.filter(i => i !== id));
    } else {
      if (selectedIds.length < 2) {
        setSelectedIds(prev => [...prev, id]);
      }
    }
  };

  const handleStartComparison = () => {
    if (selectedIds.length === 2) {
      setIsComparing(true);
    }
  };

  const clearSelection = () => {
    setSelectedIds([]);
    setIsComparing(false);
  };

  // --- RENDER ---
  if (authLoading || loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Loader2 className="w-8 h-8 animate-spin text-green-500" />
      </div>
    )
  }

  if (!user) return null

  // If in comparison mode, show the comparison view
  if (isComparing && selectedIds.length === 2) {
    const selectedItems = history.filter(h => selectedIds.includes(h.id));
    return (
      <div className="min-h-screen bg-background flex flex-col font-sans">
        <Header />
        <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
           <ComparisonView items={selectedItems} onBack={() => setIsComparing(false)} />
        </main>
      </div>
    )
  }

  // Default List View
  return (
    <div className="min-h-screen bg-background flex flex-col font-sans">
      <Header />
      
      <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        
        <div className="mb-8 flex items-center justify-between">
            <h1 className="text-3xl font-bold text-foreground flex items-center gap-3">
                <History className="text-muted-foreground w-7 h-7" /> Simulation History
            </h1>
            <div className="flex gap-2 items-center">
                {selectedIds.length > 0 && (
                  <div className="mr-2 flex items-center bg-blue-50 text-blue-700 px-3 py-1 rounded-full text-sm font-medium border border-blue-100">
                    {selectedIds.length} Selected
                    <button onClick={clearSelection} className="ml-2 hover:bg-blue-200 rounded-full p-0.5"><X className="w-3 h-3"/></button>
                  </div>
                )}

                <Button 
                   onClick={handleStartComparison}
                   disabled={selectedIds.length !== 2}
                   className={`${selectedIds.length === 2 ? 'bg-blue-600 hover:bg-blue-700' : ''}`}
                >
                   <Scale className="w-4 h-4 mr-2" /> Compare ({selectedIds.length}/2)
                </Button>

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
                    <ArrowLeft className="w-4 h-4 mr-2" /> Back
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
                const metrics = calculateMetrics(item);
                const isSelected = selectedIds.includes(item.id);
                const isDisabled = !isSelected && selectedIds.length >= 2;

                const dateObj = new Date(item.timestamp);
                const dateStr = dateObj.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
                const timeStr = dateObj.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" });

                return (
                    <div 
                      key={idx} 
                      className={`p-6 transition-all duration-200 border-l-4 
                        ${isSelected ? 'bg-blue-50/50 border-blue-500' : 'hover:bg-muted/50 border-transparent hover:border-blue-400'}
                      `}
                    >
                      <div className="flex gap-4 items-center">
                        {/* CHECKBOX for Selection */}
                        <div className="flex items-center justify-center">
                           <input 
                             type="checkbox" 
                             checked={isSelected}
                             disabled={isDisabled}
                             onChange={() => toggleSelection(item.id)}
                             className={`w-5 h-5 rounded border-gray-300 text-blue-600 focus:ring-blue-500 cursor-pointer ${isDisabled ? 'opacity-30 cursor-not-allowed' : ''}`}
                           />
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center flex-1">
                          
                          {/* 1. Badge & Time */}
                          <div className="md:col-span-3">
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
                                {metrics.flow} MLD
                              </div>
                          </div>

                          {/* 3. Energy & Carbon */}
                          <div className="md:col-span-3 flex gap-6">
                              <div>
                                  <span className="text-[10px] uppercase text-muted-foreground font-bold mb-1 block">Energy</span>
                                  <div className="flex items-center gap-1.5 text-foreground font-mono text-sm">
                                      <Zap className="w-3 h-3 text-amber-500" />
                                      {metrics.rowEnergy > 0 ? `${Math.round(metrics.rowEnergy)} kWh` : <span className="text-muted-foreground">0</span>}
                                  </div>
                              </div>
                              <div>
                                  <span className="text-[10px] uppercase text-muted-foreground font-bold mb-1 block">Carbon</span>
                                  <div className="flex items-center gap-1.5 text-foreground font-mono text-sm">
                                      <Leaf className="w-3 h-3 text-green-500" />
                                      {metrics.carbonEmissionsKg > 0 ? `${metrics.carbonEmissionsKg.toFixed(1)} kg` : <span className="text-muted-foreground">0</span>}
                                  </div>
                              </div>
                          </div>

                          {/* 4. Performance Metrics */}
                          <div className="md:col-span-4 grid grid-cols-2 gap-4 border-l border-border pl-6">
                              {metrics.specificMetrics.map((metric, idx) => (
                                  <div key={idx}>
                                      <span className="text-[10px] uppercase text-muted-foreground font-bold mb-1 block">{metric.label}</span>
                                      <div className="flex items-center gap-2 text-foreground">
                                          {metric.value !== "N/A" ? (
                                              <CheckCircle2 className={`w-3 h-3 text-blue-500`} />
                                          ) : (
                                              <AlertCircle className="w-3 h-3 text-muted-foreground" />
                                          )}
                                          <span className={`font-mono font-bold text-sm ${metric.value !== "N/A" ? 'text-blue-500' : 'text-muted-foreground'}`}>{metric.value}</span>
                                      </div>
                                  </div>
                              ))}
                          </div>

                        </div>
                      </div>
                      
                      {/* DEBUG VIEW */}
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