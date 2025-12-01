"use client"

import { Card } from "@/components/ui/card"

interface ProcessStep {
  number: number
  title: string
  description: string
  efficiency?: string
  icon: string
}

interface ProcessDiagramProps {
  title: string
  steps: ProcessStep[]
}

export function ProcessDiagram({ title, steps }: ProcessDiagramProps) {
  return (
    <Card className="glass-effect p-8 border-border/50">
      <h2 className="text-xl font-bold mb-8 text-foreground">{title}</h2>

      <div className="space-y-6">
        {steps.map((step, index) => (
          <div key={step.number} className="relative">
            {/* Connection Line */}
            {index < steps.length - 1 && (
              <div className="absolute left-6 top-16 w-0.5 h-12 bg-gradient-to-b from-primary via-secondary to-accent animate-pulse" />
            )}

            {/* Step Card */}
            <div className="flex items-start gap-4 p-4 bg-card/50 rounded-lg border border-border/30 hover:border-primary/50 transition-all duration-300 group">
              {/* Step Number with Icon */}
              <div className="relative flex-shrink-0">
                <div className="w-12 h-12 rounded-full bg-gradient-to-br from-primary via-secondary to-accent flex items-center justify-center text-white font-bold text-lg shadow-lg group-hover:scale-110 transition-transform duration-300">
                  {step.number}
                </div>
                <div className="absolute -bottom-2 -right-2 text-2xl">{step.icon}</div>
              </div>

              {/* Step Content */}
              <div className="flex-1 pt-1">
                <h3 className="font-semibold text-foreground mb-2 group-hover:text-primary transition-colors">
                  {step.title}
                </h3>
                <p className="text-sm text-muted-foreground mb-2">{step.description}</p>
                {step.efficiency && (
                  <div className="inline-flex items-center gap-2 px-3 py-1 bg-accent/10 rounded-full">
                    <span className="text-xs font-medium text-accent">Efficiency: {step.efficiency}</span>
                  </div>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Flow Indicators */}
      <div className="mt-6 flex items-center justify-center gap-2">
        {[...Array(8)].map((_, i) => (
          <div
            key={i}
            className="w-2 h-2 rounded-full bg-gradient-to-r from-primary to-secondary bubble-rise"
            style={{ animationDelay: `${i * 0.2}s` }}
          />
        ))}
      </div>
    </Card>
  )
}
