"use client"

import { useState } from "react"
import Link from "next/link"
import { Header } from "@/components/header"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { DataVisualization } from "@/components/data-visualization"

export default function EnvironmentalImpactPage() {
  const [selectedMetric, setSelectedMetric] = useState("annual")

  const carbonFootprintData = [
    { month: "Jan", treatment: 85, transport: 25, operations: 40 },
    { month: "Feb", treatment: 82, transport: 24, operations: 38 },
    { month: "Mar", treatment: 88, transport: 26, operations: 42 },
    { month: "Apr", treatment: 91, transport: 27, operations: 45 },
    { month: "May", treatment: 94, transport: 28, operations: 47 },
    { month: "Jun", treatment: 97, transport: 29, operations: 49 },
  ]

  const waterRecoveryData = [
    { application: "Agriculture", volume: 45000, value: 18000 },
    { application: "Industrial", volume: 25000, value: 15000 },
    { application: "Potable Reserve", volume: 10000, value: 25000 },
    { application: "Environmental", volume: 15000, value: 5000 },
  ]

  const sustainabilityMetrics = [
    {
      category: "Water Recovery",
      metrics: [
        { label: "Annual Water Recovered", value: "95 million m³", icon: "💧" },
        { label: "Freshwater Resources Saved", value: "125% offset", icon: "🌍" },
        { label: "Groundwater Recharge", value: "42 million m³", icon: "⬇️" },
      ],
    },
    {
      category: "Carbon Mitigation",
      metrics: [
        { label: "Annual CO₂ Reduction", value: "2,150 tons", icon: "⬇️" },
        { label: "Equivalent to Planting", value: "35,800 trees", icon: "🌲" },
        { label: "Energy Efficiency", value: "87% optimized", icon: "⚡" },
      ],
    },
    {
      category: "Economic Value",
      metrics: [
        { label: "Water Cost Savings", value: "$28.5M annually", icon: "💰" },
        { label: "Avoided Treatment", value: "$41.2M annually", icon: "📈" },
        { label: "Revenue Potential", value: "$63M annually", icon: "✓" },
      ],
    },
  ]

  const reuseApplicationsImpact = [
    {
      name: "Agricultural Irrigation",
      volume: 45000,
      waterSaved: 52000,
      impacts: [
        "Reduced groundwater extraction",
        "Lower irrigation costs for farmers",
        "Sustainable crop production",
        "Soil health improvement",
      ],
    },
    {
      name: "Industrial Cooling",
      volume: 25000,
      waterSaved: 28000,
      impacts: [
        "Reduced industrial water demand",
        "Lower operational costs",
        "Reduced thermal pollution",
        "Process optimization",
      ],
    },
    {
      name: "Potable Reuse Reserve",
      volume: 10000,
      waterSaved: 12000,
      impacts: [
        "Drought resilience",
        "Supply diversification",
        "Climate change adaptation",
        "Community water security",
      ],
    },
  ]

  const lifecycleAssessment = [
    {
      stage: "Treatment Infrastructure",
      embodied: 1250,
      operational: 0,
    },
    {
      stage: "Primary Treatment",
      embodied: 85,
      operational: 0,
    },
    {
      stage: "Biological Treatment",
      embodied: 120,
      operational: 65,
    },
    {
      stage: "Tertiary Treatment",
      embodied: 95,
      operational: 45,
    },
  ]

  return (
    <div className="min-h-screen bg-gradient-to-b from-background via-card/20 to-background">
      {/* Header */}
      <Header />

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        {/* Key Sustainability Indicators */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-12">
          <Card className="glass-effect p-6 border-border/50 border-green-500/30 bg-green-500/5">
            <div className="text-sm text-muted-foreground mb-2">Water Recovered Annually</div>
            <div className="text-3xl font-bold text-green-500 mb-2">95M m³</div>
            <div className="text-xs text-muted-foreground">Growing water resilience</div>
          </Card>

          <Card className="glass-effect p-6 border-border/50 border-blue-500/30 bg-blue-500/5">
            <div className="text-sm text-muted-foreground mb-2">CO₂ Reduction Annual</div>
            <div className="text-3xl font-bold text-blue-500 mb-2">2,150 tons</div>
            <div className="text-xs text-muted-foreground">Equivalent to 35,800 trees</div>
          </Card>

          <Card className="glass-effect p-6 border-border/50 border-accent/30 bg-accent/5">
            <div className="text-sm text-muted-foreground mb-2">Economic Value Generated</div>
            <div className="text-3xl font-bold text-accent">{`$63M`}</div>
            <div className="text-xs text-muted-foreground">Annual revenue potential</div>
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

        {/* Carbon Footprint Analysis */}
        <div className="mb-12">
          <h2 className="text-2xl font-bold mb-6">Carbon Footprint Analysis</h2>
          <DataVisualization
            title="Monthly Carbon Emissions by Stage (kg CO₂)"
            type="bar"
            data={carbonFootprintData}
            dataKey="treatment"
            xAxisKey="month"
            color="#ef4444"
          />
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
                    <div className="text-xs text-muted-foreground mb-2">Annual Volume</div>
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

        {/* Economic Impact */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-12">
          <Card className="glass-effect p-8 border-border/50">
            <h3 className="text-lg font-bold mb-4">Annual Cost Savings</h3>
            <div className="space-y-4">
              <div className="flex items-center justify-between p-3 bg-card/50 rounded-lg border border-border/30">
                <span className="text-sm text-muted-foreground">Water Treatment</span>
                <span className="text-accent font-semibold">$15.2M</span>
              </div>
              <div className="flex items-center justify-between p-3 bg-card/50 rounded-lg border border-border/30">
                <span className="text-sm text-muted-foreground">Wastewater Disposal</span>
                <span className="text-accent font-semibold">$8.3M</span>
              </div>
              <div className="flex items-center justify-between p-3 bg-card/50 rounded-lg border border-border/30">
                <span className="text-sm text-muted-foreground">Freshwater Acquisition</span>
                <span className="text-accent font-semibold">$5.0M</span>
              </div>
              <div className="flex items-center justify-between p-3 bg-accent/10 rounded-lg border border-accent/30 font-semibold">
                <span className="text-foreground">Total Annual Savings</span>
                <span className="text-accent">$28.5M</span>
              </div>
            </div>
          </Card>

          <Card className="glass-effect p-8 border-border/50">
            <h3 className="text-lg font-bold mb-4">Revenue Opportunities</h3>
            <div className="space-y-4">
              <div className="flex items-center justify-between p-3 bg-card/50 rounded-lg border border-border/30">
                <span className="text-sm text-muted-foreground">Agricultural Sales</span>
                <span className="text-accent font-semibold">$18M</span>
              </div>
              <div className="flex items-center justify-between p-3 bg-card/50 rounded-lg border border-border/30">
                <span className="text-sm text-muted-foreground">Industrial Water Sales</span>
                <span className="text-accent font-semibold">$15M</span>
              </div>
              <div className="flex items-center justify-between p-3 bg-card/50 rounded-lg border border-border/30">
                <span className="text-sm text-muted-foreground">Carbon Credits</span>
                <span className="text-accent font-semibold">$30M</span>
              </div>
              <div className="flex items-center justify-between p-3 bg-accent/10 rounded-lg border border-accent/30 font-semibold">
                <span className="text-foreground">Total Annual Revenue</span>
                <span className="text-accent">$63M</span>
              </div>
            </div>
          </Card>

          <Card className="glass-effect p-8 border-border/50">
            <h3 className="text-lg font-bold mb-4">Environmental Credits</h3>
            <div className="space-y-4">
              <div className="flex items-center justify-between p-3 bg-card/50 rounded-lg border border-border/30">
                <span className="text-sm text-muted-foreground">Water Saved</span>
                <span className="text-accent font-semibold">95M credits</span>
              </div>
              <div className="flex items-center justify-between p-3 bg-card/50 rounded-lg border border-border/30">
                <span className="text-sm text-muted-foreground">Carbon Offset</span>
                <span className="text-accent font-semibold">2,150 tons</span>
              </div>
              <div className="flex items-center justify-between p-3 bg-card/50 rounded-lg border border-border/30">
                <span className="text-sm text-muted-foreground">Biodiversity Impact</span>
                <span className="text-accent font-semibold">Positive</span>
              </div>
              <div className="flex items-center justify-between p-3 bg-accent/10 rounded-lg border border-accent/30 font-semibold">
                <span className="text-foreground">SDG Alignment</span>
                <span className="text-accent">8/17 Goals</span>
              </div>
            </div>
          </Card>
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

        {/* SDG Alignment */}
        <Card className="glass-effect p-8 border-border/50 border-green-500/30 bg-green-500/5 mb-12">
          <h2 className="text-lg font-bold mb-6 text-green-500">Sustainable Development Goals (SDGs) Alignment</h2>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="space-y-2">
              <div className="text-2xl mb-2">💧</div>
              <h4 className="font-semibold text-foreground">SDG 6: Clean Water</h4>
              <p className="text-xs text-muted-foreground">Ensuring availability and sustainable management of water</p>
            </div>
            <div className="space-y-2">
              <div className="text-2xl mb-2">⚡</div>
              <h4 className="font-semibold text-foreground">SDG 7: Affordable Energy</h4>
              <p className="text-xs text-muted-foreground">87% energy optimization through AI-driven systems</p>
            </div>
            <div className="space-y-2">
              <div className="text-2xl mb-2">🌱</div>
              <h4 className="font-semibold text-foreground">SDG 12: Responsible Consumption</h4>
              <p className="text-xs text-muted-foreground">Circular economy through water reuse and recovery</p>
            </div>
            <div className="space-y-2">
              <div className="text-2xl mb-2">🌍</div>
              <h4 className="font-semibold text-foreground">SDG 13: Climate Action</h4>
              <p className="text-xs text-muted-foreground">2,150 tons CO₂ reduction and carbon offsetting</p>
            </div>
          </div>
        </Card>

        {/* Call to Action */}
        <div className="text-center mb-12">
          <h2 className="text-2xl font-bold mb-4">Ready to Implement?</h2>
          <p className="text-muted-foreground mb-6 max-w-2xl mx-auto">
            AquaSmart Sim provides the complete toolkit for designing, simulating, and optimizing water treatment
            systems. Start your journey to sustainable water management and circular economy implementation today.
          </p>
          <Link href="/">
            <Button className="bg-accent hover:bg-accent/90 px-8 py-6 text-lg">
              Return to Home & Start New Simulation
            </Button>
          </Link>
        </div>

        {/* Navigation */}
        <div className="flex justify-center">
          <Link href="/dashboard">
            <Button variant="outline" className="border-border hover:bg-card bg-transparent">
              ← Back to Digital Twin Dashboard
            </Button>
          </Link>
        </div>
      </main>
    </div>
  )
}
