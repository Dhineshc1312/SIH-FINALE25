"use client"

import { Badge } from "@/components/ui/badge"

type StatusLevel = "safe" | "monitor" | "critical"

interface AlertStatusBadgeProps {
  status: StatusLevel
  label: string
  value?: string | number
}

export function AlertStatusBadge({ status, label, value }: AlertStatusBadgeProps) {
  const statusConfig: Record<StatusLevel, { color: string; icon: string }> = {
    safe: { color: "bg-green-500/20 text-green-700 dark:text-green-400", icon: "✓" },
    monitor: { color: "bg-yellow-500/20 text-yellow-700 dark:text-yellow-400", icon: "⚠" },
    critical: { color: "bg-red-500/20 text-red-700 dark:text-red-400", icon: "!" },
  }

  const config = statusConfig[status]

  return (
    <Badge className={config.color}>
      <span className="mr-1">{config.icon}</span>
      {label} {value && `- ${value}`}
    </Badge>
  )
}
