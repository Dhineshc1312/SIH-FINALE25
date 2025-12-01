"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import Link from "next/link"
import { Header } from "@/components/header"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { TreatmentFlowDiagram } from "@/components/treatment-flow-diagram"
import { CircularTreatmentFlow } from "@/components/circular-treatment-flow"
import { WaterDroplets, FloatingBubbles, WaveBackground } from "@/components/water-animations"
import { useAuth } from "@/components/auth-provider"

export default function HomePage() {
  const router = useRouter()
  const [activeModule, setActiveModule] = useState<string | null>(null)
  
  // FIX: Destructure 'user' from useAuth
  const { user } = useAuth()
  // Derive authentication status
  const isAuthenticated = !!user

  const modules = [
    {
      id: "primary",
      title: "Primary Treatment",
      description: "Screening, sedimentation, and flotation optimization",
      icon: "⚙️",
      color: "from-blue-600 to-cyan-500",
      href: "/primary-treatment",
    },
    {
      id: "biological",
      title: "Biological Process",
      description: "Activated sludge and biofilter simulation",
      icon: "🧬",
      color: "from-cyan-500 to-teal-500",
      href: "/biological-process",
    },
    {
      id: "tertiary",
      title: "Tertiary Systems",
      description: "Membrane filtration and advanced oxidation",
      icon: "🔬",
      color: "from-teal-500 to-green-500",
      href: "/tertiary-systems",
    },
    {
      id: "optimizer",
      title: "AI Optimizer",
      description: "Intelligent parameter recommendations",
      icon: "🤖",
      color: "from-purple-600 to-pink-500",
      href: "/ai-optimizer",
    },
    {
      id: "dashboard",
      title: "Digital Twin Dashboard",
      description: "Real-time monitoring and analytics",
      icon: "📊",
      color: "from-orange-500 to-red-500",
      href: "/dashboard",
    },
    {
      id: "impact",
      title: "Environmental Impact",
      description: "Sustainability and reuse metrics",
      icon: "🌍",
      color: "from-green-600 to-emerald-500",
      href: "/environmental-impact",
    },
  ]

  const treatmentStages = [
    {
      id: "intake",
      name: "Intake",
      icon: "🚰",
      description: "Raw wastewater collection",
      color: "from-destructive/70 to-destructive/50",
    },
    {
      id: "primary",
      name: "Primary",
      icon: "⚙️",
      description: "Screening & settling",
      color: "from-primary to-secondary",
    },
    {
      id: "biological",
      name: "Biological",
      icon: "🧬",
      description: "Organic degradation",
      color: "from-secondary to-accent",
    },
    {
      id: "tertiary",
      name: "Tertiary",
      icon: "🔬",
      description: "Advanced filtration",
      color: "from-accent to-chart-4",
    },
    {
      id: "reuse",
      name: "Reuse",
      icon: "♻️",
      description: "Clean water output",
      color: "from-chart-4 to-chart-5",
    },
  ]

  const handleStartSimulation = () => {
    if (!isAuthenticated) {
      router.push("/login")
    } else {
      router.push("/primary-treatment")
    }
  }

  const handleLaunchSimulator = () => {
    if (!isAuthenticated) {
      router.push("/login")
    } else {
      router.push("/dashboard")
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-background via-card/20 to-background relative">
      <WaterDroplets />
      <FloatingBubbles />
      <WaveBackground />

      <Header />

      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-24 relative z-10">
        <div className="text-center mb-16">
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-primary/10 border border-primary/20 mb-6">
            <span className="text-sm font-medium text-primary">Smart India Hackathon 2025</span>
            <span className="text-sm text-muted-foreground">|</span>
            <span className="text-sm font-medium text-accent">Team AI Harvesters</span>
          </div>
          <h2 className="text-4xl sm:text-5xl font-bold text-balance mb-4">
            Intelligent Water Treatment{" "}
            <span className="water-gradient-animated bg-clip-text text-transparent">Simulation</span>
          </h2>
          <p className="text-lg text-muted-foreground max-w-2xl mx-auto mb-8">
            Design, simulate, and optimize complete water treatment processes with AI-driven recommendations. Achieve
            optimal recovery and reuse of freshwater resources for agriculture, industry, and potable applications.
          </p>
          <div className="flex gap-4 justify-center">
            <Button size="lg" className="bg-primary hover:bg-primary/90" onClick={handleStartSimulation}>
              {isAuthenticated ? "Start Simulation" : "Login to Start"}
            </Button>
            <Button size="lg" variant="outline" className="border-border hover:bg-card bg-transparent">
              Watch Demo
            </Button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-20">
          <Card className="glass-effect p-6 border-border/50 bg-card/30">
            <div className="text-3xl font-bold text-accent mb-2">6</div>
            <p className="text-sm text-muted-foreground">Treatment Modules</p>
          </Card>
          <Card className="glass-effect p-6 border-border/50 bg-card/30">
            <div className="text-3xl font-bold text-primary mb-2">100%</div>
            <p className="text-sm text-muted-foreground">AI Optimized</p>
          </Card>
          <Card className="glass-effect p-6 border-border/50 bg-card/30">
            <div className="text-3xl font-bold text-secondary mb-2">Real-time</div>
            <p className="text-sm text-muted-foreground">Performance Metrics</p>
          </Card>
        </div>

        <div className="mb-20">
          <TreatmentFlowDiagram stages={treatmentStages} />
        </div>

        <div className="mb-12">
          <h3 className="text-2xl font-bold mb-8">Treatment Modules</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {modules.map((module) => (
              <Link key={module.id} href={module.href}>
                <Card
                  className="glass-effect p-6 border-border/50 hover:border-border/80 cursor-pointer transition-all duration-300 hover:shadow-lg hover:shadow-primary/20 group h-full bg-card/30"
                  onMouseEnter={() => setActiveModule(module.id)}
                  onMouseLeave={() => setActiveModule(null)}
                >
                  <div className="text-4xl mb-4 transform group-hover:scale-110 transition-transform duration-300">
                    {module.icon}
                  </div>
                  <h4 className="text-lg font-semibold text-foreground mb-2 group-hover:text-primary transition-colors">
                    {module.title}
                  </h4>
                  <p className="text-sm text-muted-foreground mb-4">{module.description}</p>
                  <div
                    className={`h-1 bg-gradient-to-r ${module.color} rounded-full transform scale-x-0 group-hover:scale-x-100 transition-transform duration-300 origin-left`}
                  />
                </Card>
              </Link>
            ))}
          </div>
        </div>

        <div className="mb-12">
          <CircularTreatmentFlow />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          <Card className="glass-effect p-8 border-border/50 bg-card/30">
            <h4 className="text-xl font-semibold mb-4 flex items-center gap-2">
              <span className="text-accent">✓</span> AI-Driven Optimization
            </h4>
            <p className="text-muted-foreground">
              TensorFlow-powered engine analyzes your input water quality and recommends optimal process parameters
              based on target reuse standards.
            </p>
          </Card>
          <Card className="glass-effect p-8 border-border/50 bg-card/30">
            <h4 className="text-xl font-semibold mb-4 flex items-center gap-2">
              <span className="text-accent">✓</span> Real-time Monitoring
            </h4>
            <p className="text-muted-foreground">
              Live dashboard with comprehensive analytics, performance metrics, and environmental impact tracking
              powered by Firestore listeners.
            </p>
          </Card>
          <Card className="glass-effect p-8 border-border/50 bg-card/30">
            <h4 className="text-xl font-semibold mb-4 flex items-center gap-2">
              <span className="text-accent">✓</span> Complete Lifecycle
            </h4>
            <p className="text-muted-foreground">
              From primary solid removal through advanced tertiary contaminant elimination, model every stage of water
              treatment.
            </p>
          </Card>
          <Card className="glass-effect p-8 border-border/50 bg-card/30">
            <h4 className="text-xl font-semibold mb-4 flex items-center gap-2">
              <span className="text-accent">✓</span> Performance Prediction
            </h4>
            <p className="text-muted-foreground">
              Predict system performance for biological processes with validated data and intelligent recommendations.
            </p>
          </Card>
        </div>
      </section>

      <footer className="border-t border-border/30 mt-24 py-12 bg-card/20 backdrop-blur-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <div className="mb-4">
            <h3 className="text-lg font-semibold mb-2">AquaSmart Sim</h3>
            <p className="text-sm text-muted-foreground">Advanced Water Treatment Simulation Platform</p>
          </div>
          <div className="flex items-center justify-center gap-3 mb-4">
            <div className="px-3 py-1.5 rounded-md bg-primary/10 border border-primary/20">
              <span className="text-xs font-medium text-primary">Team: AI Harvesters</span>
            </div>
            <div className="px-3 py-1.5 rounded-md bg-accent/10 border border-accent/20">
              <span className="text-xs font-medium text-accent">Smart India Hackathon 2025</span>
            </div>
          </div>
          <p className="text-xs text-muted-foreground">
            Optimizing freshwater recovery and reuse for a sustainable future
          </p>
        </div>
      </footer>
    </div>
  )
}