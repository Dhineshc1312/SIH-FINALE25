'use client';

import { Card } from '@/components/ui/card';

export interface StatusIndicatorProps {
  label: string;
  status: 'critical' | 'warning' | 'normal' | 'optimal';
  value: string | number;
  unit?: string;
  trend?: number;
  compact?: boolean;
}

export function StatusIndicator({
  label,
  status,
  value,
  unit,
  trend,
  compact = false,
}: StatusIndicatorProps) {
  const statusConfig = {
    critical: { color: 'bg-red-500', bgColor: 'bg-red-500/10', textColor: 'text-red-500' },
    warning: { color: 'bg-yellow-500', bgColor: 'bg-yellow-500/10', textColor: 'text-yellow-500' },
    normal: { color: 'bg-blue-500', bgColor: 'bg-blue-500/10', textColor: 'text-blue-500' },
    optimal: { color: 'bg-green-500', bgColor: 'bg-green-500/10', textColor: 'text-green-500' },
  };

  const config = statusConfig[status];

  if (compact) {
    return (
      <div className="flex items-center gap-3 p-3 rounded-lg bg-card/50 border border-border/30">
        <div className={`w-3 h-3 rounded-full ${config.color} animate-pulse`} />
        <div className="flex-1 min-w-0">
          <div className="text-xs text-muted-foreground truncate">{label}</div>
          <div className="text-sm font-semibold text-foreground">
            {value} {unit}
          </div>
        </div>
        {trend !== undefined && (
          <div className={`text-xs font-semibold ${trend > 0 ? 'text-green-500' : 'text-red-500'}`}>
            {trend > 0 ? '+' : ''}{trend}%
          </div>
        )}
      </div>
    );
  }

  return (
    <Card className={`p-6 border-l-4 ${config.bgColor} ${config.textColor.replace('text-', 'border-l-')}`}>
      <div className="flex items-start justify-between">
        <div>
          <div className="text-sm text-muted-foreground mb-2">{label}</div>
          <div className="text-3xl font-bold text-foreground mb-1">
            {value} <span className="text-lg">{unit}</span>
          </div>
          <div className={`text-xs font-semibold ${config.textColor}`}>{status.toUpperCase()}</div>
        </div>
        {trend !== undefined && (
          <div className={`text-2xl font-bold ${trend > 0 ? 'text-green-500' : 'text-red-500'}`}>
            {trend > 0 ? '↑' : '↓'} {Math.abs(trend)}%
          </div>
        )}
      </div>
    </Card>
  );
}
