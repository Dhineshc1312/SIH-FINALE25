'use client';

import { Card } from '@/components/ui/card';
import { StatusIndicator, StatusIndicatorProps } from './status-indicator';

interface MetricsGridProps {
  title: string;
  description?: string;
  metrics: StatusIndicatorProps[];
  columns?: number;
}

export function MetricsGrid({
  title,
  description,
  metrics,
  columns = 3,
}: MetricsGridProps) {
  return (
    <Card className="glass-effect p-6 border-border/50">
      <div className="mb-6">
        <h3 className="text-lg font-bold text-foreground">{title}</h3>
        {description && <p className="text-sm text-muted-foreground mt-1">{description}</p>}
      </div>
      <div
        className={`grid gap-4`}
        style={{
          gridTemplateColumns: `repeat(auto-fit, minmax(${Math.floor(100 / columns)}%, 1fr))`,
        }}
      >
        {metrics.map((metric, idx) => (
          <StatusIndicator key={idx} {...metric} compact={columns > 2} />
        ))}
      </div>
    </Card>
  );
}
