"use client"

import { Card } from "@/components/ui/card"

export function CircularTreatmentFlow() {
  const stages = [
    { name: "Raw Wastewater", angle: 0, color: "text-destructive" },
    { name: "Primary Treatment", angle: 60, color: "text-primary" },
    { name: "Biological Process", angle: 120, color: "text-secondary" },
    { name: "Tertiary Filtration", angle: 180, color: "text-accent" },
    { name: "Disinfection", angle: 240, color: "text-chart-4" },
    { name: "Clean Water Reuse", angle: 300, color: "text-chart-5" },
  ]

  return (
    <Card className="glass-effect p-8 border-border/50">
      <h2 className="text-xl font-bold mb-8 text-center text-foreground">Circular Water Treatment Process</h2>

      <div className="relative w-full max-w-lg mx-auto aspect-square">
        {/* Center Circle */}
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="w-32 h-32 rounded-full bg-gradient-to-br from-primary via-secondary to-accent flex items-center justify-center shadow-2xl circular-flow opacity-20" />
          <div className="absolute w-24 h-24 rounded-full bg-card flex items-center justify-center border-4 border-primary/30">
            <span className="text-2xl">💧</span>
          </div>
        </div>

        {/* Orbital Stages */}
        {stages.map((stage, index) => {
          const radius = 180
          const angleRad = (stage.angle * Math.PI) / 180
          // FIX: Round these values to avoid server/client mismatch (hydration error)
          const x = (50 + Math.cos(angleRad) * (radius / 4))
          const y = (50 + Math.sin(angleRad) * (radius / 4))

          return (
            <div
              key={index}
              className="absolute"
              style={{
                left: `${x.toFixed(4)}%`, // Rounded to 4 decimal places
                top: `${y.toFixed(4)}%`,  // Rounded to 4 decimal places
                transform: "translate(-50%, -50%)",
              }}
            >
              {/* Stage Node */}
              <div className="relative group">
                <div className="w-16 h-16 rounded-full bg-gradient-to-br from-card to-muted flex items-center justify-center border-2 border-primary/50 shadow-lg hover:scale-110 transition-transform duration-300 cursor-pointer">
                  <span className="text-xl font-bold text-primary">{index + 1}</span>
                </div>

                {/* Stage Label */}
                <div className="absolute top-full mt-2 left-1/2 -translate-x-1/2 w-32 text-center">
                  <p className={`text-xs font-semibold ${stage.color}`}>{stage.name}</p>
                </div>

                {/* Connection Line */}
                {index < stages.length - 1 && (
                  <svg
                    className="absolute top-1/2 left-1/2 pointer-events-none"
                    style={{
                      width: "100px",
                      height: "100px",
                      transform: `translate(-50%, -50%) rotate(${stage.angle}deg)`,
                    }}
                  >
                    <line
                      x1="0"
                      y1="50"
                      x2="100"
                      y2="50"
                      stroke="url(#gradient)"
                      strokeWidth="2"
                      strokeDasharray="4 4"
                      className="flow-animation"
                    />
                    <defs>
                      <linearGradient id="gradient" x1="0%" y1="0%" x2="100%" y2="0%">
                        <stop offset="0%" stopColor="rgb(6, 182, 212)" stopOpacity="0.3" />
                        <stop offset="100%" stopColor="rgb(34, 197, 94)" stopOpacity="0.8" />
                      </linearGradient>
                    </defs>
                  </svg>
                )}

                {/* Particle Animation */}
                <div className="absolute inset-0 flex items-center justify-center">
                  <div
                    className="w-2 h-2 rounded-full bg-primary bubble-rise"
                    style={{ animationDelay: `${index * 0.5}s` }}
                  />
                </div>
              </div>
            </div>
          )
        })}

        {/* Circular Flow Path */}
        <svg className="absolute inset-0 w-full h-full pointer-events-none" viewBox="0 0 100 100">
          <circle
            cx="50"
            cy="50"
            r="45"
            fill="none"
            stroke="url(#circularGradient)"
            strokeWidth="0.5"
            strokeDasharray="2 2"
            className="circular-flow opacity-30"
          />
          <defs>
            <linearGradient id="circularGradient">
              <stop offset="0%" stopColor="rgb(6, 182, 212)" />
              <stop offset="50%" stopColor="rgb(20, 184, 166)" />
              <stop offset="100%" stopColor="rgb(34, 197, 94)" />
            </linearGradient>
          </defs>
        </svg>
      </div>
    </Card>
  )
}