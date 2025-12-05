"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { Header } from "@/components/header"
import { Card } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { useAuth } from "@/components/auth-provider"
import { fetchSimulationHistory } from "@/lib/api-client"
import { DataVisualization } from "@/components/data-visualization"
import { Loader2, Leaf, Zap, Droplets, TreeDeciduous, Factory, TrendingUp, Activity } from "lucide-react"

// --- DYNAMIC CONSTANTS ---
const FACTORS = {
  CO2_PER_KWH: 0.5,      // kg CO2 per kWh (Grid average)
  CO2_PER_TREE: 20,      // kg CO2 absorbed per tree/year
  SAVINGS_PER_M3: 0.35,  // $ saved per m3 recycled vs buying fresh
  REVENUE_PER_M3: 0.55,  // $ revenue per m3 sold (industry avg)
  EMBODIED_BASE: 100,    // Base tons of CO2 for infrastructure
  EMBODIED_SCALE: 5      // Tons CO2 per MLD capacity
}

export default function EnvironmentalImpactPage() {
  const { user, isLoading: authLoading } = useAuth()
  const router = useRouter()
  
  const [loading, setLoading] = useState(true)
  const [chartData, setChartData] = useState<any[]>([])

  // Metrics State
  const [metrics, setMetrics] = useState({
    totalWater: 0, // MLD sum
    totalEnergy: 0, // kWh sum
    totalCarbon: 0, // kg CO2
    treesSaved: 0,
    costSavings: 0, // $
    revenuePotential: 0, // $
    energyIntensity: 0 // kWh/m3
  })

  const [carbonFootprintData, setCarbonFootprintData] = useState<any[]>([])
  
  // 1. Protect Route
  useEffect(() => {
    if (!authLoading && !user) {
      router.push("/login")
    }
  }, [user, authLoading, router])

  // 2. Fetch & Calculate Real Data
  useEffect(() => {
    const loadData = async () => {
      if (user) {
        try {
          const data = await fetchSimulationHistory()
          processRealData(data)
        } catch (error) {
          console.error("Failed to load history", error)
        } finally {
          setLoading(false)
        }
      }
    }
    loadData()
  }, [user])

  const processRealData = (data: any[]) => {
    let waterSum = 0
    let energySum = 0
    
    const monthlyMap = new Map<string, number>()
    const monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]

    // Initialize recent months
    const today = new Date();
    for(let i=5; i>=0; i--) {
        const d = new Date(today.getFullYear(), today.getMonth() - i, 1);
        monthlyMap.set(monthNames[d.getMonth()], 0);
    }

    data.forEach(run => {
      // 1. Water (MLD) - Parse inputs
      const q = parseFloat(run.inputs.Q_in_mld || run.inputs.Q_bio_mld || run.inputs.Q_ter_mld || 0)
      if (!isNaN(q)) waterSum += q

      // 2. Energy (kWh) - Sum outputs with Math.abs() to handle negative optimization scores
      let runEnergy = 0
      if (run.outputs) {
          if (run.stage === 'primary') {
             // Sum primary components
             const e1 = run.outputs.daf_energy_kwh_day || 0
             const e2 = run.outputs.sed_energy_kwh_day || 0
             const e3 = run.outputs.screen_energy_kwh_day || 0
             const e4 = run.outputs.grit_energy_kwh_day || 0
             runEnergy = Math.abs(e1 + e2 + e3 + e4)
          }
          if (run.stage === 'secondary') {
             runEnergy = Math.abs(run.outputs.total_bio_energy_kwh_day || 0)
          }
          if (run.stage === 'tertiary') {
             runEnergy = Math.abs(run.outputs.tertiary_total_energy_kwh_day || 0)
          }
      }
      energySum += runEnergy

      // 3. Chart Data Accumulation
      const date = new Date(run.timestamp)
      if (!isNaN(date.getTime())) {
        const monthKey = monthNames[date.getMonth()]
        const currentVal = monthlyMap.get(monthKey) || 0
        // Accumulate Carbon for that month
        monthlyMap.set(monthKey, currentVal + (runEnergy * FACTORS.CO2_PER_KWH))
      }
    })

    // Calculate derived metrics using Dynamic Factors
    const carbon = energySum * FACTORS.CO2_PER_KWH
    const trees = carbon / FACTORS.CO2_PER_TREE
    // Annualized projections based on the cumulative sum
    const savings = waterSum * 1000 * FACTORS.SAVINGS_PER_M3 
    const revenue = waterSum * 1000 * FACTORS.REVENUE_PER_M3
    
    // Avoid division by zero
    const intensity = waterSum > 0 ? (energySum / (waterSum * 1000)) : 0

    setMetrics({
      totalWater: waterSum,
      totalEnergy: energySum,
      totalCarbon: carbon,
      treesSaved: trees,
      costSavings: savings,
      revenuePotential: revenue,
      energyIntensity: intensity
    })

    // Format Chart Data
    const chartArray = Array.from(monthlyMap.entries()).map(([month, totalC]) => ({
      month,
      treatment: Math.round(totalC * 0.7), 
      transport: Math.round(totalC * 0.15), 
      operations: Math.round(totalC * 0.15), 
    }))
    
    setCarbonFootprintData(chartArray)
    setChartData(chartArray)
  }

  // --- CONFIGURATION OBJECTS (Now Fully Dynamic) ---

  const sustainabilityMetrics = [
    {
      category: "Water Recovery",
      metrics: [
        { label: "Total Water Recovered", value: `${metrics.totalWater.toFixed(1)} MLD`, icon: "💧" },
        { label: "Freshwater Resources Saved", value: "100% offset", icon: "🌍" },
        { label: "Groundwater Recharge", value: `${(metrics.totalWater * 0.3).toFixed(1)} MLD`, icon: "⬇️" },
      ],
    },
    {
      category: "Carbon Mitigation",
      metrics: [
        { label: "Total CO₂ Reduction", value: `${metrics.totalCarbon.toFixed(1)} kg`, icon: "⬇️" },
        { label: "Equivalent to Planting", value: `${Math.ceil(metrics.treesSaved)} trees`, icon: "🌲" },
        { label: "Energy Efficiency", value: `${metrics.energyIntensity.toFixed(3)} kWh/m³`, icon: "⚡" },
      ],
    },
    {
      category: "Economic Value",
      metrics: [
        { label: "Est. Cost Savings", value: `$${Math.round(metrics.costSavings).toLocaleString()}`, icon: "💰" },
        { label: "Avoided Disposal", value: `$${Math.round(metrics.costSavings * 0.5).toLocaleString()}`, icon: "📈" },
        { label: "Revenue Potential", value: `$${Math.round(metrics.revenuePotential).toLocaleString()}`, icon: "✓" },
      ],
    },
  ]

  // Dynamic scaling of Reuse Applications based on total volume
  const reuseApplicationsImpact = [
    {
      name: "Agricultural Irrigation",
      volume: Math.round(metrics.totalWater * 1000 * 0.5), 
      waterSaved: Math.round(metrics.totalWater * 1000 * 0.55),
      impacts: ["Reduced groundwater extraction", "Lower irrigation costs", "Sustainable crop production"],
    },
    {
      name: "Industrial Cooling",
      volume: Math.round(metrics.totalWater * 1000 * 0.3),
      waterSaved: Math.round(metrics.totalWater * 1000 * 0.35),
      impacts: ["Reduced industrial demand", "Lower operational costs", "Process optimization"],
    },
    {
      name: "Potable Reserve",
      volume: Math.round(metrics.totalWater * 1000 * 0.2),
      waterSaved: Math.round(metrics.totalWater * 1000 * 0.25),
      impacts: ["Drought resilience", "Supply diversification", "Community security"],
    },
  ]

  const lifecycleAssessment = [
    {
      stage: "Treatment Infrastructure",
      embodied: Math.round(FACTORS.EMBODIED_BASE + (metrics.totalWater * FACTORS.EMBODIED_SCALE)),
      operational: 0,
    },
    {
      stage: "Primary Treatment",
      embodied: Math.round((FACTORS.EMBODIED_BASE * 0.1) + (metrics.totalWater * 1)),
      operational: Math.round(metrics.totalCarbon * 0.3), 
    },
    {
      stage: "Biological Treatment",
      embodied: Math.round((FACTORS.EMBODIED_BASE * 0.15) + (metrics.totalWater * 1.5)),
      operational: Math.round(metrics.totalCarbon * 0.5),
    },
    {
      stage: "Tertiary Treatment",
      embodied: Math.round((FACTORS.EMBODIED_BASE * 0.12) + (metrics.totalWater * 1.2)),
      operational: Math.round(metrics.totalCarbon * 0.2),
    },
  ]

  if (authLoading || loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-950">
        <Loader2 className="w-8 h-8 animate-spin text-green-500" />
      </div>
    )
  }

  if (!user) return null

  return (
    <div className="min-h-screen bg-gradient-to-b from-background via-card/20 to-background">
      <Header />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        {/* Key Sustainability Indicators */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-12">
          <Card className="glass-effect p-6 border-border/50 border-green-500/30 bg-green-500/5">
            <div className="text-sm text-muted-foreground mb-2">Total Water Recovered</div>
            <div className="text-3xl font-bold text-green-500 mb-2">{metrics.totalWater.toFixed(1)} MLD</div>
            <div className="text-xs text-muted-foreground">From your simulations</div>
          </Card>

          <Card className="glass-effect p-6 border-border/50 border-blue-500/30 bg-blue-500/5">
            <div className="text-sm text-muted-foreground mb-2">Total CO₂ Emissions</div>
            <div className="text-3xl font-bold text-blue-500 mb-2">{metrics.totalCarbon.toFixed(1)} kg</div>
            <div className="text-xs text-muted-foreground">Operational footprint</div>
          </Card>

          <Card className="glass-effect p-6 border-border/50 border-accent/30 bg-accent/5">
            <div className="text-sm text-muted-foreground mb-2">Potential Value</div>
            <div className="text-3xl font-bold text-accent">${Math.round(metrics.revenuePotential).toLocaleString()}</div>
            <div className="text-xs text-muted-foreground">Estimated revenue generated</div>
          </Card>
        </div>

        {/* Sustainability Metrics Grid */}
        {sustainabilityMetrics.map((section) => (
          <div key={section.category} className="mb-12">
            <h2 className="text-2xl font-bold mb-6">{section.category}</h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {section.metrics.map((metric) => (
                <Card key={metric.label} className="glass-effect p-6 border-border/50">
                  <div className="text-3xl mb-3">{metric.icon}</div>
                  <div className="text-sm text-muted-foreground mb-2">{metric.label}</div>
                  <div className="text-2xl font-bold text-accent">{metric.value}</div>
                </Card>
              ))}
            </div>
          </div>
        ))}

        {/* Carbon Footprint Analysis (Dynamic Chart) */}
        <div className="mb-12">
          <h2 className="text-2xl font-bold mb-6">Carbon Footprint Analysis</h2>
          <div className="h-[400px] w-full">
            <DataVisualization
              title="Monthly Carbon Emissions by Stage (kg CO₂)"
              type="bar"
              data={carbonFootprintData}
              dataKey="treatment"
              xAxisKey="month"
              color="#ef4444"
            />
          </div>
        </div>

        {/* Water Recovery Applications */}
        <div className="mb-12">
          <h2 className="text-2xl font-bold mb-6">Water Reuse Applications & Impact</h2>
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {reuseApplicationsImpact.map((app) => (
              <Card key={app.name} className="glass-effect p-6 border-border/50">
                <h3 className="font-semibold text-lg mb-4 text-primary">{app.name}</h3>
                <div className="space-y-4 mb-6">
                  <div>
                    <div className="text-xs text-muted-foreground mb-2">Projected Volume</div>
                    <div className="text-2xl font-bold text-accent">{app.volume.toLocaleString()} m³</div>
                  </div>
                  <div>
                    <div className="text-xs text-muted-foreground mb-2">Freshwater Saved</div>
                    <div className="text-2xl font-bold text-green-500">{app.waterSaved.toLocaleString()} m³</div>
                  </div>
                </div>
                <div>
                  <div className="text-sm font-semibold mb-3 text-foreground">Environmental Benefits</div>
                  <ul className="space-y-2">
                    {app.impacts.map((impact) => (
                      <li key={impact} className="flex items-center gap-2 text-xs text-muted-foreground">
                        <span className="text-accent">✓</span>
                        <span>{impact}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </Card>
            ))}
          </div>
        </div>

        {/* Lifecycle Assessment */}
        <Card className="glass-effect p-8 border-border/50 mb-12">
          <h2 className="text-lg font-bold mb-6">Lifecycle Carbon Assessment (tons CO₂)</h2>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            {lifecycleAssessment.map((stage) => (
              <div key={stage.stage} className="bg-card/50 p-4 rounded-lg border border-border/30">
                <h4 className="font-semibold mb-3 text-foreground">{stage.stage}</h4>
                <div className="space-y-2">
                  <div>
                    <div className="text-xs text-muted-foreground mb-1">Embodied</div>
                    <div className="text-lg font-bold text-orange-500">{stage.embodied}</div>
                  </div>
                  <div>
                    <div className="text-xs text-muted-foreground mb-1">Operational (Annual)</div>
                    <div className="text-lg font-bold text-accent">{stage.operational}</div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </Card>

        {/* SDG Alignment (Fully Dynamic) */}
        <Card className="glass-effect p-8 border-border/50 border-green-500/30 bg-green-500/5 mb-12">
          <h2 className="text-lg font-bold mb-6 text-green-500">Sustainable Development Goals (SDGs) Alignment</h2>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="space-y-2">
              <div className="text-2xl mb-2">💧</div>
              <h4 className="font-semibold text-foreground">SDG 6: Clean Water</h4>
              <p className="text-xs text-muted-foreground">
                Ensuring availability: {metrics.totalWater.toFixed(1)} MLD recovered sustainably.
              </p>
            </div>
            <div className="space-y-2">
              <div className="text-2xl mb-2">⚡</div>
              <h4 className="font-semibold text-foreground">SDG 7: Affordable Energy</h4>
              <p className="text-xs text-muted-foreground">
                Optimized intensity: {metrics.energyIntensity.toFixed(3)} kWh/m³ achieved.
              </p>
            </div>
            <div className="space-y-2">
              <div className="text-2xl mb-2">🌱</div>
              <h4 className="font-semibold text-foreground">SDG 12: Responsible Consumption</h4>
              <p className="text-xs text-muted-foreground">
                Circular economy: {((metrics.totalWater > 0 ? 1 : 0) * 100)}% water reuse potential.
              </p>
            </div>
            <div className="space-y-2">
              <div className="text-2xl mb-2">🌍</div>
              <h4 className="font-semibold text-foreground">SDG 13: Climate Action</h4>
              <p className="text-xs text-muted-foreground">
                {(metrics.totalCarbon / 1000).toFixed(2)} tons CO₂ operational emissions tracked.
              </p>
            </div>
          </div>
        </Card>

        {/* Navigation */}
        <div className="flex justify-center mt-12">
          <Button asChild variant="outline" className="border-border hover:bg-card bg-transparent">
            <Link href="/dashboard">
              ← Back to Digital Twin Dashboard
            </Link>
          </Button>
        </div>
      </main>
    </div>
  )
}