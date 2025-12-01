"use client"

import { Card } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { REUSE_STANDARDS } from "@/lib/water-quality-data"

interface StandardsCheckerProps {
  treatedData: Record<string, number>
}

export function ReuseStandardsChecker({ treatedData }: StandardsCheckerProps) {
  const checkStandard = (standard: Record<string, number>, treated: Record<string, number>) => {
    return Object.entries(standard).every(([key, value]) => (treated[key] || Number.POSITIVE_INFINITY) <= value)
  }

  return (
    <div className="space-y-4">
      <h3 className="text-lg font-semibold text-foreground">Suitable Reuse Applications</h3>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {Object.entries(REUSE_STANDARDS).map(([key, standard]) => {
          const isSuitable = checkStandard(standard.params, treatedData)

          return (
            <Card
              key={key}
              className={`p-4 border-2 transition-all ${
                isSuitable ? "border-green-500/50 bg-green-500/10" : "border-border/50 opacity-60"
              }`}
            >
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-medium text-foreground">{standard.name}</p>
                  <p className="text-xs text-muted-foreground mt-1">
                    {isSuitable ? "Quality Standards Met" : "Does not meet standards"}
                  </p>
                </div>
                <Badge className={isSuitable ? "bg-green-500 text-white" : "bg-gray-500 text-white"}>
                  {isSuitable ? "✓ Suitable" : "✗ Not Suitable"}
                </Badge>
              </div>
            </Card>
          )
        })}
      </div>
    </div>
  )
}
