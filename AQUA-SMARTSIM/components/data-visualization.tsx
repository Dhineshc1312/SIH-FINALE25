'use client';

import { Card } from '@/components/ui/card';

interface DataVisualizationProps {
  title: string;
  type: 'line' | 'bar';
  data: any[];
  dataKey: string;
  xAxisKey: string;
  color?: string;
}

export function DataVisualization({ 
  title, 
  type, 
  data, 
  dataKey, 
  xAxisKey,
  color = '#6366f1'
}: DataVisualizationProps) {
  
  if (!data || data.length === 0) {
    return (
      <Card className="glass-effect p-6 border-border/50">
        <h3 className="text-lg font-semibold mb-6">{title}</h3>
        <div className="text-center text-muted-foreground">No data available</div>
      </Card>
    );
  }

  const maxValue = Math.max(...data.map(d => d[dataKey] || 0));
  const minValue = Math.min(...data.map(d => d[dataKey] || 0));
  const range = maxValue - minValue || 1;

  return (
    <Card className="glass-effect p-6 border-border/50">
      <h3 className="text-lg font-semibold mb-6">{title}</h3>
      
      {type === 'line' ? (
        <div className="w-full h-64 flex items-end justify-between gap-2 p-4 bg-card/30 rounded-lg border border-border/30">
          {data.map((point, idx) => {
            const value = point[dataKey] || 0;
            const height = ((value - minValue) / range) * 100 || 5;
            return (
              <div key={idx} className="flex-1 flex flex-col items-center gap-2 group">
                <div 
                  className="w-full transition-all duration-300 rounded-t-lg hover:opacity-80"
                  style={{
                    height: `${height}%`,
                    backgroundColor: color,
                    minHeight: '4px'
                  }}
                  title={`${point[xAxisKey]}: ${value.toFixed(1)}`}
                />
                <span className="text-xs text-muted-foreground text-center">{point[xAxisKey]}</span>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="w-full space-y-3">
          {data.map((point, idx) => {
            const value = point[dataKey] || 0;
            const percentage = (value / maxValue) * 100;
            return (
              <div key={idx} className="space-y-1">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground">{point[xAxisKey]}</span>
                  <span className="font-semibold text-foreground">{value.toFixed(1)}</span>
                </div>
                <div className="w-full h-2 bg-muted rounded-full overflow-hidden">
                  <div
                    className="h-full transition-all duration-300 rounded-full"
                    style={{
                      width: `${percentage}%`,
                      backgroundColor: color,
                    }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      )}

      <div className="mt-6 pt-4 border-t border-border/30">
        <div className="grid grid-cols-3 gap-4 text-xs">
          <div>
            <div className="text-muted-foreground">Min</div>
            <div className="font-semibold text-foreground">{minValue.toFixed(1)}</div>
          </div>
          <div>
            <div className="text-muted-foreground">Avg</div>
            <div className="font-semibold text-foreground">
              {(data.reduce((acc, d) => acc + (d[dataKey] || 0), 0) / data.length).toFixed(1)}
            </div>
          </div>
          <div>
            <div className="text-muted-foreground">Max</div>
            <div className="font-semibold text-foreground">{maxValue.toFixed(1)}</div>
          </div>
        </div>
      </div>
    </Card>
  );
}
