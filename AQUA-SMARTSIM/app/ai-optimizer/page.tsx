"use client"

  import { useState } from "react"
  import Link from "next/link"
  import { Header } from "@/components/header"
  import { Button } from "@/components/ui/button"
  import { Card } from "@/components/ui/card"
  import { Slider } from "@/components/ui/slider"
  import { OptimizationComparison } from "@/components/optimization-comparison"

  // Define types for clarity and structure
  type WaterQualityParams = {
    BOD: number
    COD: number
    TSS: number
    ammonia: number
    phosphorus: number
    pathogen: number
  }

  // Define the reuse standards based on the provided table
  const REUSE_STANDARDS = {
    // Unrestricted Use (most stringent)
    unrestricted: {
      label: "Unrestricted Urban/Agricultural Use (e.g., Potable/Edible Crops)",
      priority: 1, // Higher priority/stricter
      BOD: 10,
      COD: 30,
      TSS: 5,
      ammonia: 5, // Using a moderate, strict value
      phosphorus: 1, // Using a moderate, strict value
      pathogen: 1, // log CFU/100mL
    },
    // Restricted Agricultural Use (medium stringency)
    restricted_ag: {
      label: "Restricted Agricultural Irrigation (e.g., Industrial Crops)",
      priority: 2,
      BOD: 30,
      COD: 100,
      TSS: 30,
      ammonia: 50, // Higher is allowed/beneficial
      phosphorus: 50, // Higher is allowed/beneficial
      pathogen: 3, // log CFU/100mL (1000 No./100mL)
    },
    // Industrial/Environmental Use (least stringent, assuming typical industrial cooling needs)
    industrial_env: {
      label: "Industrial Cooling/Boiler Feed (e.g., Industrial Processes)",
      priority: 3, // Lower priority/less strict
      BOD: 20,
      COD: 50,
      TSS: 50, // Higher is sometimes allowed but can cause fouling
      ammonia: 50,
      phosphorus: 50,
      pathogen: 10, // Not a primary concern, setting a high limit
    },
  } as const;

  // Function to determine the best-met reuse standard
  const determineFeasibleReuseTarget = (currentQuality: WaterQualityParams) => {
    // FIX: Explicitly type 'bestMatch' as string to resolve Type 'literal string' is not assignable to type 'literal string' union error.
    let bestMatch: string = REUSE_STANDARDS.industrial_env.label; 
    
    // FIX: Explicitly type 'highestPriority' as number to resolve Type '2 | 1 | 3' is not assignable to type '3' error.
    let highestPriority: number = REUSE_STANDARDS.industrial_env.priority; 
    
    let targetId = 'industrial_env';

    // Helper to check if quality meets a standard
    const meetsStandard = (quality: WaterQualityParams, standard: (typeof REUSE_STANDARDS)[keyof typeof REUSE_STANDARDS]) => {
      // All values must be less than or equal to the standard limit
      return (
        quality.BOD <= standard.BOD &&
        quality.COD <= standard.COD &&
        quality.TSS <= standard.TSS &&
        // For ammonia/phosphorus, we will assume compliance means meeting the limit for now,
        // though agricultural can benefit from higher levels.
        quality.ammonia <= standard.ammonia &&
        quality.phosphorus <= standard.phosphorus &&
        quality.pathogen <= standard.pathogen
      );
    };

    // Check against the standards from most stringent to least stringent
    const standardsToCheck: [keyof typeof REUSE_STANDARDS, (typeof REUSE_STANDARDS)[keyof typeof REUSE_STANDARDS]][] = [
      ['unrestricted', REUSE_STANDARDS.unrestricted],
      ['restricted_ag', REUSE_STANDARDS.restricted_ag],
      ['industrial_env', REUSE_STANDARDS.industrial_env],
    ];

    for (const [id, standard] of standardsToCheck) {
      if (meetsStandard(currentQuality, standard)) {
        // If it meets the standard, and this standard is stricter (lower priority number)
        if (standard.priority < highestPriority) {
          highestPriority = standard.priority;
          bestMatch = standard.label;
          targetId = id;
        }
      }
    }

    return { bestMatch, targetId };
  };


  export default function AIOptimizerPage() {
    const [waterQuality, setWaterQuality] = useState<WaterQualityParams>({
      BOD: 250,
      COD: 500,
      TSS: 150,
      ammonia: 35,
      phosphorus: 8,
      pathogen: 8,
    })

    // NOTE: This state is now the USER's INTENDED target, not the actual achieved one.
    const [reuseApplication, setReuseApplication] = useState("agriculture") 
    const [optimizationRunning, setOptimizationRunning] = useState(false)
    const [recommendations, setRecommendations] = useState<any>(null)
    const [optimizationTarget, setOptimizationTarget] = useState<string>("") // State to store the actual goal

    const treatmentStages = [
      { id: "primary", name: "Primary", href: "/primary-treatment" },
      { id: "biological", name: "Biological", href: "/biological-process" },
      { id: "tertiary", name: "Tertiary", href: "/tertiary-systems" },
      { id: "optimizer", name: "AI Optimizer", href: "/ai-optimizer" },
      { id: "dashboard", name: "Digital Twin Dashboard", href: "/dashboard" },
      { id: "impact", name: "Impact", href: "/environmental-impact" },
    ]

    const waterQualityRanges = [
      { key: "BOD" as const, label: "BOD (mg/L)", min: 50, max: 500, unit: "mg/L" },
      { key: "COD" as const, label: "COD (mg/L)", min: 100, max: 1000, unit: "mg/L" },
      { key: "TSS" as const, label: "TSS (mg/L)", min: 50, max: 400, unit: "mg/L" },
      { key: "ammonia" as const, label: "Ammonia (mg/L)", min: 5, max: 100, unit: "mg/L" },
      { key: "phosphorus" as const, label: "Phosphorus (mg/L)", min: 1, max: 50, unit: "mg/L" },
      { key: "pathogen" as const, label: "Pathogen (log CFU/100mL)", min: 2, max: 10, unit: "log CFU/100mL" },
    ]

    const reuseApplications = [
      { id: "agriculture", name: "Agricultural Irrigation", color: "from-green-600 to-green-400" },
      { id: "industrial", name: "Industrial Processes", color: "from-blue-600 to-blue-400" },
      { id: "potable", name: "Potable Reuse", color: "from-purple-600 to-purple-400" },
    ]

    const handleRunOptimization = () => {
      setOptimizationRunning(true)

      // 1. Determine the highest feasible standard the current water quality can meet.
      const { bestMatch, targetId } = determineFeasibleReuseTarget(waterQuality);
      setOptimizationTarget(bestMatch);


      setTimeout(() => {
        let confidenceScore: number;
        let justificationPrefix = "Based on the current water quality, the system is optimized for **" + bestMatch + "** reuse. ";
        let suggestedOperatingRanges;
        
        // --- START NEW DYNAMIC CALCULATION LOGIC ---
        
        // Calculate dynamic optimal parameters based on input (simulating AI modeling)
        // BOD is linked to Airflow Rate (Optimal Airflow ~ BOD / 15)
        const dynamicAirflowOptimal = Math.round(waterQuality.BOD / 15 * 10) / 10;
        
        // TSS is linked to Coagulant Dosage (Optimal Coagulant ~ TSS / 2)
        const dynamicCoagulantOptimal = Math.round(waterQuality.TSS / 2);

        // Dynamic Confidence Score: Based on the difference between the user's initial BOD and the target BOD.
        const targetBOD = (REUSE_STANDARDS as any)[targetId].BOD;
        const bodDifference = Math.abs(waterQuality.BOD - targetBOD);
        // The further away the current BOD is from the target, the lower the *initial* confidence, 
        // as the optimization is more difficult.
        confidenceScore = 98 - Math.floor(bodDifference / 10);
        confidenceScore = Math.max(90, Math.min(99, confidenceScore)); // Clamp between 90-99

        let energySavingPercentage: number;
        let chemicalSavingPercentage: number;
        let srtOptimal = 9.5; // Base SRT

        if (targetId === 'unrestricted') {
          // Stricter standards require more chemical/energy input, so % savings are lower.
          energySavingPercentage = 15;
          chemicalSavingPercentage = 8;
          srtOptimal = 11; // Longer SRT for maximum nitrification
          
          suggestedOperatingRanges = [
            {
              parameter: "UV Disinfection Dose",
              before: "10 mJ/cm²",
              after: "20 mJ/cm²",
              improvement: "+99% pathogen kill",
              justification: justificationPrefix + "Maximum pathogen removal is required for unrestricted human contact applications.",
            },
            {
              parameter: "Coagulant Dosage",
              before: "50 mg/L",
              after: dynamicCoagulantOptimal > 70 ? `${dynamicCoagulantOptimal} mg/L` : "75 mg/L",
              improvement: "+40% efficiency",
              justification: justificationPrefix + "High-dose coagulation and filtration are necessary for extremely low TSS compliance.",
            },
            {
              parameter: "Aeration Rate",
              before: "12 m³/min",
              after: `${dynamicAirflowOptimal} m³/min`,
              improvement: "+18% BOD removal",
              justification: justificationPrefix + "Enhanced aeration supports high-purity organic matter breakdown.",
            },
            {
              parameter: "Membrane Pressure (RO)",
              before: "5.0 bar",
              after: "6.5 bar",
              improvement: "+5% salt rejection",
              justification: justificationPrefix + "Higher pressure on RO is used to minimize total dissolved solids for potable reuse.",
            },
          ];
        } else if (targetId === 'restricted_ag') {
          // Medium standards, balanced savings
          energySavingPercentage = 18;
          chemicalSavingPercentage = 12;
          srtOptimal = 9.5;

          suggestedOperatingRanges = [
            {
              parameter: "Sludge Retention Time",
              before: "8 days",
              after: `${srtOptimal} days`,
              improvement: "+12% nitrogen retention",
              justification: justificationPrefix + "Extended SRT allows for better nitrification but also retains some nutrients beneficial for agriculture.",
            },
            {
              parameter: "Coagulant Dosage",
              before: "50 mg/L",
              after: `${dynamicCoagulantOptimal} mg/L`,
              improvement: "+30% efficiency",
              justification: justificationPrefix + "Higher turbidity requires increased coagulant dose for optimal floc formation and TSS removal.",
            },
            {
              parameter: "Aeration Rate",
              before: "12 m³/min",
              after: `${dynamicAirflowOptimal} m³/min`,
              improvement: "+15% BOD removal",
              justification: justificationPrefix + "Increased organic load detected; higher aeration supports enhanced microbial metabolism for compliance.",
            },
            {
              parameter: "Chlorine Contact Time",
              before: "20 min",
              after: "30 min",
              improvement: "Meets pathogen limit",
              justification: justificationPrefix + "Increased contact time ensures compliance with restricted agricultural pathogen limits.",
            },
          ];
        } else {
          // Industrial/Environmental standards, focuses on Energy Savings
          energySavingPercentage = 22;
          chemicalSavingPercentage = 10;
          srtOptimal = 8; // Shorter SRT for cost savings

          suggestedOperatingRanges = [
            {
              parameter: "Coagulant Dosage",
              before: "50 mg/L",
              after: `${dynamicCoagulantOptimal} mg/L`,
              improvement: "+10% TSS removal",
              justification: justificationPrefix + "Slight increase in coagulant to prevent fouling in industrial heat exchangers.",
            },
            {
              parameter: "Aeration Rate",
              before: "12 m³/min",
              after: `${dynamicAirflowOptimal > 10 ? 10 : dynamicAirflowOptimal} m³/min`,
              improvement: "-15% energy cost",
              justification: justificationPrefix + "Reduced aeration is sufficient to meet less-strict BOD/COD limits, prioritizing energy savings.",
            },
            {
              parameter: "Filter Backwash Frequency",
              before: "8 hours",
              after: "12 hours",
              improvement: "-33% water use",
              justification: justificationPrefix + "Less frequent backwash is acceptable for the industrial TSS tolerance, conserving water.",
            },
            {
              parameter: "pH Dosing",
              before: "Neutral",
              after: "Slightly Alkaline (pH 8.5)",
              improvement: "Corrosion protection",
              justification: justificationPrefix + "Alkalinity adjustment to protect industrial piping and equipment from corrosion.",
            },
          ];
        }
        
        // Dynamic Cost Savings calculation (simulated fixed annual cost for proportionality)
        const annualBaseCost = 20000000; // Base ₹20M annual cost
        const energySavingsValue = Math.round(annualBaseCost * energySavingPercentage / 100 * 0.5 / 100000) * 100000; // Approx ₹ M
        const chemicalSavingsValue = Math.round(annualBaseCost * chemicalSavingPercentage / 100 * 0.4 / 100000) * 100000; // Approx ₹ M
        const totalSavings = energySavingsValue + chemicalSavingsValue;

        // --- END NEW DYNAMIC CALCULATION LOGIC ---

        const recommendations = {
          confidenceScore: confidenceScore, // NOW DYNAMIC
          targetStandard: bestMatch,
          suggestedOperatingRanges: suggestedOperatingRanges,
          operatingRangesChart: [
            { parameter: "Airflow Rate", min: 10, optimal: dynamicAirflowOptimal, max: 18, unit: "m³/min" }, // NOW DYNAMIC
            { parameter: "SRT", min: 7, optimal: srtOptimal, max: 12, unit: "days" }, // NOW DYNAMIC (Slightly)
            { parameter: "Coagulant", min: 40, optimal: dynamicCoagulantOptimal, max: 90, unit: "mg/L" }, // NOW DYNAMIC
            { parameter: "Membrane Pressure", min: 2, optimal: 3.2, max: 4.5, unit: "bar" },
          ],
          expectedCostSavings: { // NOW DYNAMIC
            energy: `${energySavingPercentage}% reduction (₹${energySavingsValue / 1000000}M annually)`,
            chemicals: `${chemicalSavingPercentage}% reduction (₹${chemicalSavingsValue / 1000000}M annually)`,
            total: `₹${totalSavings / 1000000}M annually`,
          },
        }

        setRecommendations(recommendations)
        setOptimizationRunning(false)
      }, 2000)
    }


    return (
      <div className="min-h-screen bg-gradient-to-b from-background via-card/20 to-background">
        <Header />

        <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">

          {/* AI Engine Overview */}
          <Card className="glass-effect p-8 border-border/50 border-accent/30 bg-accent/5 mb-12">
            <h2 className="text-xl font-bold mb-4 text-accent">AI Optimization Engine</h2>
            <p className="text-sm text-muted-foreground mb-6">
              Powered by advanced machine learning algorithms, this engine analyzes your input water quality parameters
              and system configuration to recommend optimal operating parameters for maximum efficiency, minimal energy
              consumption, and compliance with reuse standards.
            </p>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="bg-card/50 p-4 rounded-lg border border-border/30">
                <h4 className="font-semibold text-foreground mb-2">Input Parameters</h4>
                <ul className="text-xs text-muted-foreground space-y-1">
                  <li>Water quality metrics</li>
                  <li>Treatment stage config</li>
                  <li>Reuse application</li>
                </ul>
              </div>
              <div className="bg-card/50 p-4 rounded-lg border border-border/30">
                <h4 className="font-semibold text-foreground mb-2">Process Variables</h4>
                <ul className="text-xs text-muted-foreground space-y-1">
                  <li>Temperature & pH</li>
                  <li>Retention times</li>
                  <li>Dosages & pressures</li>
                </ul>
              </div>
              <div className="bg-card/50 p-4 rounded-lg border border-border/30">
                <h4 className="font-semibold text-foreground mb-2">Expected Outcome</h4>
                <ul className="text-xs text-muted-foreground space-y-1">
                  <li>Optimal configuration</li>
                  <li>Cost & energy savings</li>
                  <li>Quality compliance</li>
                </ul>
              </div>
            </div>
          </Card>

          {/* Input Water Quality Configuration */}
          <Card className="glass-effect p-8 border-border/50 mb-12">
            <h2 className="text-lg font-bold mb-6">Input Water Quality Parameters (Current Effluent)</h2>
            <div className="space-y-6">
              {waterQualityRanges.map((range) => (
                <div key={range.key}>
                  <div className="flex items-center justify-between mb-2">
                    <label className="text-sm font-medium text-foreground">{range.label}</label>
                    <span className="text-accent font-semibold">
                      {waterQuality[range.key]} {range.unit}
                    </span>
                  </div>
                  <Slider
                    min={range.min}
                    max={range.max}
                    step={1}
                    value={[waterQuality[range.key]]}
                    onValueChange={(value) => setWaterQuality((prev) => ({ ...prev, [range.key]: value[0] }))}
                    className="w-full"
                  />
                </div>
              ))}
            </div>
          </Card>

          {/* Reuse Application Selection (User's Intended Target) */}
          <Card className="glass-effect p-8 border-border/50 mb-12">
            <h2 className="text-lg font-bold mb-6">Target Reuse Application (User Intended)</h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
              {reuseApplications.map((app) => (
                <Card
                  key={app.id}
                  className={`p-6 cursor-pointer border-2 transition-all ${
                    reuseApplication === app.id
                      ? "border-accent/80 bg-accent/10"
                      : "border-border/50 hover:border-border/80"
                  }`}
                  onClick={() => setReuseApplication(app.id)}
                >
                  <h3 className="font-semibold text-foreground">{app.name}</h3>
                </Card>
              ))}
            </div>
            <p className="text-sm text-muted-foreground mt-4">
              Note: The AI will determine the highest **feasible** reuse standard your *current* effluent quality can meet
              before running the optimization.
            </p>
          </Card>

          {/* Run Optimization Button */}
          <div className="text-center mb-12">
            <Button
              size="lg"
              className="bg-accent hover:bg-accent/90 px-12 py-6 text-lg"
              onClick={handleRunOptimization}
              disabled={optimizationRunning}
            >
              {optimizationRunning ? "Running Optimization..." : "Run AI Optimization"}
            </Button>
          </div>

          {/* Recommendations Output */}
          {recommendations && (
            <>
              

              <Card className="glass-effect p-8 border-border/50 mb-12">
                <OptimizationComparison
                  title="AI-Recommended Optimizations"
                  data={recommendations.suggestedOperatingRanges}
                  confidenceScore={recommendations.confidenceScore}
                />
              </Card>

              <Card className="glass-effect p-8 border-border/50 mb-12">
                <h2 className="text-lg font-bold mb-6">Suggested Operating Ranges</h2>
                <div className="space-y-6">
                  {recommendations.operatingRangesChart.map((range: any, idx: number) => (
                    <div key={idx}>
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-sm font-medium text-foreground">{range.parameter}</span>
                        <div className="flex items-center gap-3">
                          <span className="text-xs text-muted-foreground">Min: {range.min}</span>
                          <span className="text-accent font-semibold">Optimal: {range.optimal}</span>
                          <span className="text-xs text-muted-foreground">Max: {range.max}</span>
                        </div>
                      </div>
                      <div className="flex items-center h-3 bg-muted rounded-full overflow-hidden gap-1">
                        <div className="h-full flex-1 bg-orange-500/30" />
                        <div
                          className="h-full w-1 bg-accent shadow-lg shadow-accent/50"
                          style={{
                            position: "relative",
                            left: `calc(${((range.optimal - range.min) / (range.max - range.min)) * 100}% - 2px)`,
                          }}
                        />
                        <div className="h-full flex-1 bg-orange-500/30" />
                      </div>
                    </div>
                  ))}
                </div>
              </Card>

              {/* Cost Savings */}
              <Card className="glass-effect p-8 border-border/50 border-green-500/30 bg-green-500/5 mb-12">
                <h2 className="text-lg font-bold mb-6 text-green-500">Expected Cost Savings</h2>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="bg-card/50 p-4 rounded-lg border border-border/30">
                    <p className="text-xs text-muted-foreground mb-1">Energy Reduction</p>
                    <p className="text-xl font-bold text-green-500">{recommendations.expectedCostSavings.energy}</p>
                  </div>
                  <div className="bg-card/50 p-4 rounded-lg border border-border/30">
                    <p className="text-xs text-muted-foreground mb-1">Chemical Reduction</p>
                    <p className="text-xl font-bold text-green-500">{recommendations.expectedCostSavings.chemicals}</p>
                  </div>
                  <div className="bg-accent/10 p-4 rounded-lg border border-accent/30">
                    <p className="text-xs text-muted-foreground mb-1">Total Annual Savings</p>
                    <p className="text-xl font-bold text-accent">{recommendations.expectedCostSavings.total}</p>
                  </div>
                </div>
              </Card>
            </>
          )}

          {/* Navigation */}
          <div className="flex justify-between gap-4">
            <Link href="/tertiary-systems" className="flex-1">
              <Button variant="outline" className="w-full border-border hover:bg-card bg-transparent">
                ← Back to Tertiary Systems
              </Button>
            </Link>
            <Link href="/dashboard" className="flex-1">
              <Button className="w-full bg-primary hover:bg-primary/90">Next: Digital Twin Dashboard →</Button>
            </Link>
          </div>
        </main>
      </div>
    )
  }