"use client"

import { Card } from "@/components/ui/card"

interface KPIData {
  label: string
  value: string | number
  unit?: string
  color: string
  icon?: string
}

interface KPIPanelProps {
  title: string
  kpis: KPIData[]
}

export function KPIPanel({ title, kpis }: KPIPanelProps) {
  return (
    <div>
      <h3 className="text-lg font-semibold text-foreground mb-4">{title}</h3>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {kpis.map((kpi, index) => (
          <Card key={index} className={`p-4 border-l-4 ${kpi.color} glass-effect`}>
            <div className="text-xs text-muted-foreground mb-2">{kpi.label}</div>
            <div className="flex items-baseline gap-2">
              <div className="text-2xl font-bold text-foreground">{kpi.value}</div>
              {kpi.unit && <span className="text-xs text-muted-foreground">{kpi.unit}</span>}
            </div>
          </Card>
        ))}
      </div>
    </div>
  )
}
