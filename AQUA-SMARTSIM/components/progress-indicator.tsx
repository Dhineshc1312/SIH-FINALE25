"use client"

import { Card } from "@/components/ui/card"

interface Stage {
  id: string
  name: string
  href: string
}

interface ProgressIndicatorProps {
  stages: Stage[]
  currentStageId: string
}

export function ProgressIndicator({ stages, currentStageId }: ProgressIndicatorProps) {
  const currentIndex = stages.findIndex((s) => s.id === currentStageId)
  const progress = ((currentIndex + 1) / stages.length) * 100

  return (
    <Card className="glass-effect p-6 border-border/50 mb-8">
      <div className="flex items-center justify-between mb-4">
        <h3 className="font-semibold text-foreground">Treatment Progression</h3>
        <span className="text-sm text-muted-foreground">{Math.round(progress)}% Complete</span>
      </div>

      {/* Progress bar */}
      <div className="w-full h-2 bg-muted rounded-full overflow-hidden mb-6">
        <div
          className="h-full bg-gradient-to-r from-primary to-accent rounded-full transition-all duration-500"
          style={{ width: `${progress}%` }}
        />
      </div>

      {/* Stage indicators */}
      <div className="flex justify-between items-start gap-2">
        {stages.map((stage, index) => (
          <div key={stage.id} className="flex flex-col items-center flex-1">
            <div
              className={`w-10 h-10 rounded-full flex items-center justify-center font-semibold mb-2 transition-all ${
                index <= currentIndex
                  ? "bg-primary text-white shadow-lg shadow-primary/50"
                  : "bg-muted text-muted-foreground"
              }`}
            >
              {index + 1}
            </div>
            <span className="text-xs text-center text-muted-foreground font-medium">{stage.name}</span>
          </div>
        ))}
      </div>
    </Card>
  )
}
