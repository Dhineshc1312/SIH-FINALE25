"use client"

import { Card } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"

interface ComparisonData {
  parameter: string
  before: number | string
  after: number | string
  improvement: string
  justification: string
}

interface OptimizationComparisonProps {
  title: string
  data: ComparisonData[]
  confidenceScore?: number
}

export function OptimizationComparison({ title, data, confidenceScore }: OptimizationComparisonProps) {
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-semibold text-foreground">{title}</h3>
        {confidenceScore && (
          <Badge className="bg-green-500/20 text-green-700 dark:text-green-400">Confidence: {confidenceScore}%</Badge>
        )}
      </div>

      <div className="space-y-3">
        {data.map((item, index) => (
          <Card key={index} className="p-4 border-border/50">
            <div className="flex items-center justify-between mb-2">
              <h4 className="font-medium text-foreground">{item.parameter}</h4>
              <Badge className="bg-accent/20 text-accent">{item.improvement}</Badge>
            </div>

            <div className="grid grid-cols-2 gap-4 mb-3">
              <div>
                <p className="text-xs text-muted-foreground">Current</p>
                <p className="text-sm font-semibold text-foreground">{item.before}</p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Optimized</p>
                <p className="text-sm font-semibold text-accent">{item.after}</p>
              </div>
            </div>

            <p className="text-xs text-muted-foreground italic border-l-2 border-accent/30 pl-3">
              {item.justification}
            </p>
          </Card>
        ))}
      </div>
    </div>
  )
}
