'use client';

import { useEffect, useState } from 'react';
import { Card } from '@/components/ui/card';

interface HistoricalEntry {
  date: string;
  avgBOD: number;
  avgCOD: number;
  avgFlowRate: number;
  efficiency: number;
  energyUsage: number;
}

export function HistoricalTrends() {
  const [data, setData] = useState<HistoricalEntry[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchHistoricalData = async () => {
      try {
        const response = await fetch('/api/historical-data');
        const result = await response.json();
        setData(result.data);
      } catch (error) {
        console.error('Failed to fetch historical data:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchHistoricalData();
  }, []);

  if (loading) {
    return (
      <Card className="glass-effect p-6 border-border/50">
        <h3 className="text-lg font-bold mb-4">Historical Trends (30 days)</h3>
        <div className="text-center text-muted-foreground">Loading...</div>
      </Card>
    );
  }

  const latest = data[data.length - 1];
  const previous = data[data.length - 8];

  const efficiencyTrend = latest && previous ? 
    ((latest.efficiency - previous.efficiency) / previous.efficiency * 100).toFixed(1) : '0';
  const energyTrend = latest && previous ?
    ((latest.energyUsage - previous.energyUsage) / previous.energyUsage * 100).toFixed(1) : '0';

  return (
    <Card className="glass-effect p-6 border-border/50">
      <h3 className="text-lg font-bold mb-6">Historical Trends (30 days)</h3>
      
      <div className="space-y-6">
        <div>
          <div className="text-sm text-muted-foreground mb-3">Treatment Efficiency</div>
          <div className="flex items-end justify-between h-32 gap-1 p-3 bg-card/30 rounded-lg">
            {data.map((point, idx) => (
              <div
                key={idx}
                className="flex-1 bg-primary/60 rounded-t hover:bg-primary transition-colors"
                style={{ height: `${(point.efficiency / 100) * 100}%` }}
                title={`${point.date}: ${point.efficiency.toFixed(1)}%`}
              />
            ))}
          </div>
          <div className="flex justify-between text-xs text-muted-foreground mt-2">
            <span>{data[0]?.date}</span>
            <span className={efficiencyTrend > '0' ? 'text-green-500' : 'text-red-500'}>
              {efficiencyTrend > '0' ? '+' : ''}{efficiencyTrend}%
            </span>
            <span>{data[data.length - 1]?.date}</span>
          </div>
        </div>

        <div>
          <div className="text-sm text-muted-foreground mb-3">Energy Usage (kWh)</div>
          <div className="space-y-2">
            {data.slice(-7).map((point, idx) => (
              <div key={idx} className="flex items-center gap-3">
                <span className="text-xs text-muted-foreground w-12">{point.date}</span>
                <div className="flex-1 h-2 bg-muted rounded-full overflow-hidden">
                  <div
                    className="h-full bg-orange-500 rounded-full"
                    style={{ width: `${(point.energyUsage / 60) * 100}%` }}
                  />
                </div>
                <span className="text-xs font-semibold text-foreground w-12 text-right">
                  {point.energyUsage.toFixed(1)}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </Card>
  );
}
