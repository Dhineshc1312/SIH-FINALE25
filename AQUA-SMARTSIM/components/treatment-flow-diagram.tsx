"use client"

import { Card } from "@/components/ui/card"

interface TreatmentStage {
  id: string
  name: string
  icon: string
  description: string
  color: string
}

interface TreatmentFlowDiagramProps {
  stages: TreatmentStage[]
  currentStageId?: string
}

export function TreatmentFlowDiagram({ stages, currentStageId }: TreatmentFlowDiagramProps) {
  return (
    <Card className="glass-effect p-8 border-border/50">
      <h2 className="text-xl font-bold mb-8 text-foreground">Complete Treatment Flow</h2>

      <div className="relative">
        {/* Stages */}
        <div className="flex flex-col md:flex-row items-center justify-between gap-6">
          {stages.map((stage, index) => (
            <div key={stage.id} className="flex flex-col items-center flex-1">
              {/* Stage Circle */}
              <div
                className={`relative w-20 h-20 rounded-full flex items-center justify-center text-2xl transition-all duration-300 ${
                  currentStageId === stage.id
                    ? `bg-gradient-to-br ${stage.color} treatment-pulse shadow-lg`
                    : "bg-gradient-to-br from-muted to-muted/50"
                }`}
              >
                <span className={currentStageId === stage.id ? "animate-bounce" : ""}>{stage.icon}</span>

                {/* Ripple effect for current stage */}
                {currentStageId === stage.id && (
                  <>
                    <div className="absolute inset-0 rounded-full border-2 border-primary ripple-effect" />
                    <div
                      className="absolute inset-0 rounded-full border-2 border-secondary ripple-effect"
                      style={{ animationDelay: "0.5s" }}
                    />
                  </>
                )}
              </div>

              {/* Stage Info */}
              <div className="mt-4 text-center">
                <h3
                  className={`font-semibold text-sm ${currentStageId === stage.id ? "text-primary" : "text-foreground"}`}
                >
                  {stage.name}
                </h3>
                <p className="text-xs text-muted-foreground mt-1 max-w-[120px]">{stage.description}</p>
              </div>

              {/* Flow Arrow */}
              {index < stages.length - 1 && (
                <div
                  className="hidden md:block absolute top-10"
                  style={{ left: `${((index + 1) / stages.length) * 100}%` }}
                >
                  <div className="flex items-center">
                    <div
                      className={`w-12 h-1 bg-gradient-to-r ${currentStageId === stages[index + 1].id ? "from-primary to-secondary flow-animation" : "from-border to-border/50"}`}
                    />
                    <div
                      className={`w-0 h-0 border-t-4 border-t-transparent border-b-4 border-b-transparent border-l-8 ${currentStageId === stages[index + 1].id ? "border-l-secondary" : "border-l-border"}`}
                    />
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>

        {/* Water Flow Indicators */}
        <div className="mt-8 flex items-center justify-center gap-2">
          {[...Array(5)].map((_, i) => (
            <div
              key={i}
              className="w-2 h-2 rounded-full bg-primary/40 water-flow"
              style={{ animationDelay: `${i * 0.3}s` }}
            />
          ))}
        </div>
      </div>
    </Card>
  )
}
