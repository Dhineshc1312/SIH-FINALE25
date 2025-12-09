"use client"

import { Card } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"

interface ComparisonProps {
  title: string
  beforeData: Record<string, any> // Changed to any to accept strings safely before parsing
  afterData: Record<string, any>
  parameters: string[]
}

export function WaterQualityComparison({ title, beforeData, afterData, parameters }: ComparisonProps) {
  
  // Helper: Safely parse to number
  const safeNumber = (val: any) => {
    const n = parseFloat(val)
    return isNaN(n) ? 0 : n
  }

  const calculateReduction = (before: number, after: number) => {
    if (before === 0) return 0
    return Math.round(((before - after) / before) * 100)
  }

  return (
    <div className="space-y-4">
      <h3 className="text-lg font-semibold text-foreground">{title}</h3>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {parameters.map((param) => {
          // Parse values safely to prevent .toFixed crashes
          const before = safeNumber(beforeData[param])
          const after = safeNumber(afterData[param])
          const reduction = calculateReduction(before, after)

          return (
            <Card key={param} className="p-4 border-border/50">
              <div className="mb-3">
                <p className="font-medium text-foreground capitalize">{param}</p>
                <div className="flex items-center justify-between text-sm mt-2">
                  <span className="text-muted-foreground">Before: {before.toFixed(1)}</span>
                  <span className="text-muted-foreground">After: {after.toFixed(1)}</span>
                </div>
              </div>

              {/* Progress bar */}
              <div className="w-full h-2 bg-muted rounded-full overflow-hidden mb-3">
                <div
                  className="h-full bg-gradient-to-r from-primary to-accent rounded-full transition-all duration-500"
                  style={{ width: `${Math.max(0, Math.min(reduction, 100))}%` }}
                />
              </div>

              {/* Efficiency badge */}
              <Badge
                className={`${
                  reduction >= 80
                    ? "bg-green-500/20 text-green-700 dark:text-green-400 hover:bg-green-500/30"
                    : reduction >= 50
                      ? "bg-yellow-500/20 text-yellow-700 dark:text-yellow-400 hover:bg-yellow-500/30"
                      : "bg-orange-500/20 text-orange-700 dark:text-orange-400 hover:bg-orange-500/30"
                } border-0`}
              >
                {reduction}% Reduction
              </Badge>
            </Card>
          )
        })}
      </div>
    </div>
  )
}