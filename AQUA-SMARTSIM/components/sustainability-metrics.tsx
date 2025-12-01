"use client"

import { Card } from "@/components/ui/card"

interface MetricData {
  label: string
  value: number
  unit: string
  description: string
  icon: string
}

interface SustainabilityMetricsProps {
  title: string
  metrics: MetricData[]
}

export function SustainabilityMetrics({ title, metrics }: SustainabilityMetricsProps) {
  return (
    <div className="space-y-4">
      <h3 className="text-lg font-semibold text-foreground">{title}</h3>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {metrics.map((metric, index) => (
          <Card key={index} className="p-4 border-border/50 hover:border-primary/30 transition-colors">
            <div className="flex items-start justify-between mb-3">
              <span className="text-2xl">{metric.icon}</span>
              <span className="text-xs bg-accent/20 text-accent px-2 py-1 rounded">{metric.unit}</span>
            </div>
            <div className="mb-2">
              <p className="text-xs text-muted-foreground">{metric.label}</p>
              <p className="text-2xl font-bold text-foreground">{metric.value.toLocaleString()}</p>
            </div>
            <p className="text-xs text-muted-foreground">{metric.description}</p>
          </Card>
        ))}
      </div>
    </div>
  )
}
