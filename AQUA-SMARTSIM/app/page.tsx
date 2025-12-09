  "use client"

  import { useState } from "react"
  import { motion } from "framer-motion"
  import { Button } from "@/components/ui/button"
  import { Card } from "@/components/ui/card"
  import { Header } from "@/components/header"
  import { useAuth } from "@/components/auth-provider"
  import { useRouter } from "next/navigation"
  import {
    Droplets,
    TrendingUp,
    Zap,
    Shield,
    ArrowRight,
    Recycle,
    Users,
    Award,
    CheckCircle,
    Factory,
  } from "lucide-react"
  import { WaterTreatmentCarousel } from "@/components/water-treatment-carousel"

  export default function HomePage() {
    const router = useRouter()
  const [activeModule, setActiveModule] = useState<string | null>(null)
  
  // FIX: Destructure 'user' from useAuth
  const { user } = useAuth()
  // Derive authentication status
  const isAuthenticated = !!user

    const [hoveredStat, setHoveredStat] = useState<string | null>(null)

    const fadeInUp = {
      hidden: { opacity: 0, y: 30 },
      visible: { opacity: 1, y: 0, transition: { duration: 0.6, ease: "easeOut" } },
    }

    const staggerContainer = {
      hidden: { opacity: 0 },
      visible: {
        opacity: 1,
        transition: {
          staggerChildren: 0.1,
        },
      },
    }

    const scaleIn = {
      hidden: { opacity: 0, scale: 0.9 },
      visible: { opacity: 1, scale: 1, transition: { duration: 0.5, ease: "easeOut" } },
    }

    const impactStats = [
      {
        id: "water-recovered",
        value: "2.5M",
        unit: "Liters",
        label: "Water Recovered Daily",
        icon: Droplets,
        color: "from-blue-500 to-cyan-500",
        description: "Fresh water recovered from wastewater treatment",
      },
      {
        id: "reuse-rate",
        value: "85%",
        label: "Reuse Efficiency",
        icon: Recycle,
        color: "from-teal-500 to-green-500",
        description: "Treated water suitable for agricultural and industrial reuse",
      },
      {
        id: "cost-savings",
        value: "40%",
        label: "Cost Reduction",
        icon: TrendingUp,
        color: "from-purple-500 to-pink-500",
        description: "Operational cost savings through AI optimization",
      },
      {
        id: "facilities",
        value: "500+",
        label: "Treatment Plants",
        icon: Factory,
        color: "from-orange-500 to-red-500",
        description: "Simulated configurations and optimizations",
      },
    ]

    const treatmentStages = [
      {
        stage: "Primary",
        title: "Solid Removal",
        description: "Remove 60-70% of suspended solids through screening, grit removal, and sedimentation",
        efficiency: "65%",
        image: "/primary-wastewater-treatment-sedimentation-tank-cl.jpg",
        icon: "⚙️",
        href: "/primary-treatment",
      },
      {
        stage: "Biological",
        title: "Organic Degradation",
        description: "Remove 85-95% of organic matter using activated sludge and biofilters",
        efficiency: "90%",
        image: "/activated-sludge-process-microorganisms-bacteria-w.jpg",
        icon: "🧬",
        href: "/biological-process",
      },
      {
        stage: "Tertiary",
        title: "Advanced Purification",
        description: "Remove remaining contaminants, nutrients, and pathogens for reuse applications",
        efficiency: "99%",
        image: "/membrane-filtration-ultrafiltration-wastewater-tre.jpg",
        icon: "🔬",
        href: "/tertiary-systems",
      },
    ]

    const reuseApplications = [
      {
        title: "Agricultural Irrigation",
        description: "Safe water for crop irrigation and livestock",
        potential: "40% of treated water",
        icon: "🌾",
      },
      {
        title: "Industrial Processing",
        description: "Cooling systems, manufacturing processes",
        potential: "30% of treated water",
        icon: "🏭",
      },
      {
        title: "Urban Green Spaces",
        description: "Parks, golf courses, and landscaping",
        potential: "20% of treated water",
        icon: "🌳",
      },
      {
        title: "Groundwater Recharge",
        description: "Aquifer replenishment and storage",
        potential: "10% of treated water",
        icon: "💧",
      },
    ]

    const features = [
      {
        title: "AI-Driven Optimization",
        description:
          "Machine learning algorithms analyze water quality and recommend optimal process parameters for maximum recovery and reuse efficiency",
        icon: Zap,
        color: "text-yellow-500",
      },
      {
        title: "Real-Time Digital Twin",
        description:
          "Live monitoring dashboard tracking every stage of treatment with predictive analytics and performance insights",
        icon: Shield,
        color: "text-blue-500",
      },
      {
        title: "Sustainability Metrics",
        description:
          "Track environmental impact, carbon footprint, energy consumption, and water recovery rates for compliance reporting",
        icon: CheckCircle,
        color: "text-green-500",
      },
      {
        title: "Multi-Scale Simulation",
        description:
          "Model treatment plants from small community systems to large municipal facilities with accurate performance predictions",
        icon: Users,
        color: "text-purple-500",
      },
    ]

    const handleStartSimulation = () => {
      if (!isAuthenticated) {
        router.push("/login")
      } else {
        router.push("/primary-treatment")
      }
    }

    return (
      <div className="min-h-screen bg-background text-foreground relative overflow-x-hidden">
        {/* Flowing Water Background */}
        <div
          className="fixed inset-0 z-0"
          style={{
            backgroundImage: "url(/images/image.png)",
            backgroundSize: "cover",
            backgroundPosition: "center",
            backgroundAttachment: "fixed",
          }}
        />
        {/* Lighter gradient overlay for better background visibility */}
        <div className="fixed inset-0 z-0 bg-gradient-to-b from-background/80 via-background/70 to-background/85" />

        {/* All content with relative positioning to appear above background */}
        <div className="relative z-10">
          <Header />

          {/* Hero Section */}
          <section className="relative pt-32 pb-20 px-4 overflow-hidden">
            <div className="max-w-7xl mx-auto">
              <motion.div
                initial="hidden"
                animate="visible"
                variants={staggerContainer}
                className="grid lg:grid-cols-2 gap-12 items-center"
              >
                {/* Left Column - Text Content */}
                <motion.div initial="hidden" animate="visible" variants={staggerContainer} className="space-y-8">
                  <motion.div
                    initial={{ opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ duration: 0.5 }}
                    className="inline-flex items-center gap-3 px-5 py-2.5 rounded-full glass-effect border border-primary/20 shadow-lg"
                  >
                    <span className="relative flex h-2.5 w-2.5">
                      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-primary opacity-75"></span>
                      <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-primary"></span>
                    </span>
                    <span className="text-sm font-semibold text-primary">Smart India Hackathon 2025</span>
                    <span className="text-sm text-muted-foreground">|</span>
                    <span className="text-sm font-medium text-foreground/80">Team AI Harvesters</span>
                  </motion.div>

                  <motion.h1
                    variants={fadeInUp}
                    className="text-5xl sm:text-6xl lg:text-7xl font-bold leading-[1.1] tracking-tight"
                  >
                    Recover & Reuse
                    <span className="block mt-3 gradient-text bg-gradient-to-r from-cyan-500 via-blue-500 to-purple-500">
                      Fresh Water Resources
                    </span>
                  </motion.h1>

                  <motion.p variants={fadeInUp} className="text-xl text-muted-foreground leading-relaxed max-w-2xl">
                    Transform wastewater into valuable freshwater for agriculture, industry, and potable applications
                    through AI-powered digital twin simulation.
                  </motion.p>

                  <motion.div variants={fadeInUp} className="flex flex-wrap gap-4 pt-4">
                    <Button
                      size="lg"
                      className="button-glow bg-gradient-to-r from-cyan-500 to-blue-500 hover:from-cyan-600 hover:to-blue-600 text-white shadow-xl shadow-cyan-500/25 hover:shadow-2xl hover:shadow-cyan-500/40 hover:-translate-y-0.5 transition-all duration-300 px-8 h-14 text-base font-semibold"
                      onClick={handleStartSimulation}
                    >
                      {isAuthenticated ? "Launch Simulator" : "Get Started Free"}
                      <ArrowRight className="ml-2 h-5 w-5" />
                    </Button>
                    <Button
                      size="lg"
                      variant="outline"
                      className="glass-effect hover:glass-effect-dark hover:-translate-y-0.5 transition-all duration-300 px-8 h-14 text-base font-semibold border-2 bg-transparent"
                      onClick={() => router.push("/dashboard")}
                    >
                      View Live Demo
                    </Button>
                  </motion.div>

                  <motion.div variants={fadeInUp} className="grid grid-cols-3 gap-4 pt-8">
                    {[
                      { value: "2.5M", label: "Liters/Day", color: "text-cyan-500" },
                      { value: "85%", label: "Reuse Rate", color: "text-teal-500" },
                      { value: "99%", label: "Purity", color: "text-blue-500" },
                    ].map((stat, index) => (
                      <motion.div
                        key={index}
                        whileHover={{ scale: 1.05, y: -4 }}
                        className="glass-effect rounded-2xl p-5 text-center hover-lift cursor-pointer"
                      >
                        <div className={`text-3xl font-bold ${stat.color} mb-1`}>{stat.value}</div>
                        <div className="text-xs text-muted-foreground font-medium">{stat.label}</div>
                      </motion.div>
                    ))}
                  </motion.div>
                </motion.div>

                <motion.div
                  initial={{ opacity: 0, x: 50 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ duration: 0.8, delay: 0.3 }}
                  className="relative h-[500px] lg:h-[600px]"
                >
                  <div className="glass-effect rounded-3xl p-2 h-full">
                    <WaterTreatmentCarousel />
                  </div>
                </motion.div>
              </motion.div>
            </div>
          </section>

          {/* Metrics Section */}
          <section className="py-20 px-4">
            <div className="max-w-7xl mx-auto">
              <motion.div
                initial="hidden"
                whileInView="visible"
                viewport={{ once: true, margin: "-100px" }}
                variants={fadeInUp}
                className="text-center mb-16"
              >
                <h2 className="text-4xl sm:text-5xl font-bold mb-6">Measurable Impact on Water Conservation</h2>
                <p className="text-xl text-muted-foreground max-w-3xl mx-auto leading-relaxed">
                  Our platform enables facilities to maximize freshwater recovery and optimize reuse applications
                </p>
              </motion.div>

              <motion.div
                initial="hidden"
                whileInView="visible"
                viewport={{ once: true, margin: "-100px" }}
                variants={staggerContainer}
                className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8"
              >
                {impactStats.map((stat, index) => {
                  const Icon = stat.icon
                  return (
                    <motion.div key={stat.id} variants={scaleIn} custom={index}>
                      <Card
                        className="glass-effect p-8 hover-lift cursor-pointer group relative overflow-hidden h-full border-2 hover:border-primary/30 transition-all duration-300"
                        onMouseEnter={() => setHoveredStat(stat.id)}
                        onMouseLeave={() => setHoveredStat(null)}
                      >
                        <div
                          className={`absolute inset-0 bg-gradient-to-br ${stat.color} opacity-0 group-hover:opacity-5 transition-opacity duration-300`}
                        />

                        <div className="relative z-10">
                          <div className="flex items-start justify-between mb-6">
                            <div className={`p-3 rounded-xl bg-gradient-to-br ${stat.color} bg-opacity-10`}>
                              <Icon className="h-7 w-7 text-primary" />
                            </div>
                            <div className="text-right">
                              <div className="text-4xl font-bold mb-1">{stat.value}</div>
                              {stat.unit && <div className="text-sm text-muted-foreground font-medium">{stat.unit}</div>}
                            </div>
                          </div>

                          <h3 className="text-lg font-bold mb-3 group-hover:text-primary transition-colors">
                            {stat.label}
                          </h3>
                          <p className="text-sm text-muted-foreground leading-relaxed">{stat.description}</p>
                        </div>

                        {hoveredStat === stat.id && (
                          <motion.div
                            layoutId="activeStatBar"
                            className={`absolute bottom-0 left-0 right-0 h-1 bg-gradient-to-r ${stat.color}`}
                          />
                        )}
                      </Card>
                    </motion.div>
                  )
                })}
              </motion.div>
            </div>
          </section>

          <section className="py-24 px-4 sm:px-6 lg:px-8">
            <div className="max-w-7xl mx-auto">
              <motion.div
                initial="hidden"
                whileInView="visible"
                viewport={{ once: true, margin: "-100px" }}
                variants={fadeInUp}
                className="text-center mb-16"
              >
                <h2 className="text-4xl sm:text-5xl font-bold mb-6">Complete Treatment Journey</h2>
                <p className="text-xl text-muted-foreground max-w-3xl mx-auto leading-relaxed">
                  Simulate every stage from raw wastewater to clean, reusable water
                </p>
              </motion.div>

              <motion.div
                initial="hidden"
                whileInView="visible"
                viewport={{ once: true, margin: "-100px" }}
                variants={staggerContainer}
                className="grid grid-cols-1 md:grid-cols-3 gap-8"
              >
                {treatmentStages.map((stage, index) => (
                  <motion.div key={stage.stage} variants={scaleIn}>
                    <Card className="glass-effect overflow-hidden hover-lift cursor-pointer group h-full border-2 hover:border-primary/30 transition-all duration-300">
                      <div className="relative h-56 overflow-hidden">
                        <div className="absolute inset-0 bg-gradient-to-t from-background/95 via-background/40 to-transparent" />

                        <div className="absolute top-5 left-5 glass-effect rounded-full px-4 py-2 flex items-center gap-2.5 border-2">
                          <span className="text-2xl">{stage.icon}</span>
                          <span className="text-sm font-bold">{stage.stage}</span>
                        </div>

                        <div className="absolute bottom-5 right-5 glass-effect rounded-lg px-4 py-2 border-2 border-primary/30">
                          <span className="text-sm font-bold text-primary">{stage.efficiency} Efficient</span>
                        </div>
                      </div>

                      <div className="p-8">
                        <h3 className="text-2xl font-bold mb-4 group-hover:text-primary transition-colors">
                          {stage.title}
                        </h3>
                        <p className="text-muted-foreground leading-relaxed mb-6">{stage.description}</p>

                        <div className="flex items-center text-primary font-semibold group-hover:translate-x-2 transition-transform duration-300">
                          <span>Simulate Process</span>
                          <ArrowRight className="ml-2 h-5 w-5" />
                        </div>
                      </div>

                      {index < treatmentStages.length - 1 && (
                        <div className="hidden md:block absolute -right-4 top-1/2 -translate-y-1/2 z-20">
                          <div className="w-8 h-8 rounded-full glass-effect flex items-center justify-center border-2">
                            <ArrowRight className="h-5 w-5 text-primary" />
                          </div>
                        </div>
                      )}
                    </Card>
                  </motion.div>
                ))}
              </motion.div>
            </div>
          </section>

          <section className="py-24 px-4 sm:px-6 lg:px-8 bg-gradient-to-b from-muted/30 to-transparent">
            <div className="max-w-7xl mx-auto">
              <motion.div
                initial="hidden"
                whileInView="visible"
                viewport={{ once: true, margin: "-100px" }}
                variants={fadeInUp}
                className="text-center mb-16"
              >
                <h2 className="text-4xl sm:text-5xl font-bold mb-6">Water Reuse Applications</h2>
                <p className="text-xl text-muted-foreground max-w-3xl mx-auto leading-relaxed">
                  Recovered water can be safely utilized across multiple sectors, conserving precious freshwater resources
                </p>
              </motion.div>

              <motion.div
                initial="hidden"
                whileInView="visible"
                viewport={{ once: true, margin: "-100px" }}
                variants={staggerContainer}
                className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8"
              >
                {reuseApplications.map((app, index) => (
                  <motion.div key={app.title} variants={scaleIn}>
                    <Card className="glass-effect p-8 hover-lift group h-full border-2 hover:border-primary/30 transition-all duration-300">
                      <motion.div
                        whileHover={{ scale: 1.1, rotate: 5 }}
                        transition={{ type: "spring", stiffness: 300 }}
                        className="text-5xl mb-6 inline-block"
                      >
                        {app.icon}
                      </motion.div>
                      <h3 className="text-xl font-bold mb-3 group-hover:text-primary transition-colors">{app.title}</h3>
                      <p className="text-muted-foreground mb-4 leading-relaxed">{app.description}</p>
                      <div className="inline-flex items-center gap-2 text-sm font-semibold text-primary px-3 py-1.5 rounded-full glass-effect">
                        <Award className="h-4 w-4" />
                        {app.potential}
                      </div>
                    </Card>
                  </motion.div>
                ))}
              </motion.div>
            </div>
          </section>

          <section className="py-24 px-4 sm:px-6 lg:px-8">
            <div className="max-w-7xl mx-auto">
              <motion.div
                initial="hidden"
                whileInView="visible"
                viewport={{ once: true, margin: "-100px" }}
                variants={fadeInUp}
                className="text-center mb-16"
              >
                <h2 className="text-4xl sm:text-5xl font-bold mb-6">Powered by Advanced Simulation Technology</h2>
                <p className="text-xl text-muted-foreground max-w-3xl mx-auto leading-relaxed">
                  Comprehensive digital twin platform with AI optimization and real-time monitoring
                </p>
              </motion.div>

              <motion.div
                initial="hidden"
                whileInView="visible"
                viewport={{ once: true, margin: "-100px" }}
                variants={staggerContainer}
                className="grid grid-cols-1 md:grid-cols-2 gap-8"
              >
                {features.map((feature, index) => {
                  const Icon = feature.icon
                  return (
                    <motion.div key={feature.title} variants={scaleIn}>
                      <Card className="glass-effect p-10 hover-lift group h-full border-2 hover:border-primary/30 transition-all duration-300">
                        <div className="flex items-start gap-6">
                          <div className="flex-shrink-0">
                            <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-primary/10 to-accent/10 flex items-center justify-center group-hover:scale-110 transition-transform duration-300">
                              <Icon className={`h-7 w-7 ${feature.color}`} />
                            </div>
                          </div>
                          <div className="flex-1">
                            <h3 className="text-2xl font-bold mb-4 group-hover:text-primary transition-colors">
                              {feature.title}
                            </h3>
                            <p className="text-muted-foreground leading-relaxed text-base">{feature.description}</p>
                          </div>
                        </div>
                      </Card>
                    </motion.div>
                  )
                })}
              </motion.div>
            </div>
          </section>

          {/* Footer */}
          <footer className="py-12 px-4 border-t border-border/30 backdrop-blur-sm bg-background/50">
            <div className="max-w-4xl mx-auto">
              <motion.div
                initial="hidden"
                whileInView="visible"
                viewport={{ once: true, margin: "-100px" }}
                variants={scaleIn}
              >
                <Card className="glass-effect p-16 text-center hover-lift border-2 hover:border-primary/30 transition-all duration-300 relative overflow-hidden">
                  <div className="absolute inset-0 bg-gradient-to-br from-cyan-500/5 via-blue-500/5 to-purple-500/5" />

                  <div className="relative z-10">
                    <h2 className="text-4xl sm:text-5xl font-bold mb-6">Start Optimizing Water Recovery Today</h2>
                    <p className="text-xl text-muted-foreground mb-10 max-w-2xl mx-auto leading-relaxed">
                      Join the future of sustainable water management with our AI-powered simulation platform
                    </p>
                    <div className="flex flex-wrap gap-4 justify-center">
                      <Button
                        size="lg"
                        className="button-glow bg-gradient-to-r from-cyan-500 to-blue-500 hover:from-cyan-600 hover:to-blue-600 text-white shadow-xl shadow-cyan-500/25 hover:shadow-2xl hover:shadow-cyan-500/40 hover:-translate-y-0.5 transition-all duration-300 px-10 h-14 text-base font-semibold"
                        onClick={handleStartSimulation}
                      >
                        {isAuthenticated ? "Launch Simulator" : "Sign Up Free"}
                        <ArrowRight className="ml-2 h-5 w-5" />
                      </Button>
                      <Button
                        size="lg"
                        variant="outline"
                        className="glass-effect hover:glass-effect-dark hover:-translate-y-0.5 transition-all duration-300 px-10 h-14 text-base font-semibold border-2 bg-transparent"
                        onClick={() => router.push("/dashboard")}
                      >
                        Explore Features
                      </Button>
                    </div>
                  </div>
                </Card>
              </motion.div>
            </div>
          </footer>
        </div>
      </div>
    )
  }