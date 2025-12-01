'use client';

import { useEffect, useState } from 'react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';

interface Alert {
  id: string;
  level: 'critical' | 'warning' | 'info';
  message: string;
  timestamp: string;
  resolved: boolean;
}

export function AlertSystem() {
  const [alerts, setAlerts] = useState<Alert[]>([]);

  useEffect(() => {
    const checkAlerts = () => {
      const newAlerts: Alert[] = [];

      // Simulate alert generation
      if (Math.random() > 0.95) {
        newAlerts.push({
          id: `alert-${Date.now()}`,
          level: 'warning',
          message: 'Membrane pressure approaching cleaning threshold',
          timestamp: new Date().toISOString(),
          resolved: false,
        });
      }

      if (Math.random() > 0.98) {
        newAlerts.push({
          id: `alert-${Date.now() + 1}`,
          level: 'critical',
          message: 'BOD concentration exceeds target limit',
          timestamp: new Date().toISOString(),
          resolved: false,
        });
      }

      if (newAlerts.length > 0) {
        setAlerts(prev => [...newAlerts, ...prev].slice(0, 10));
      }
    };

    const interval = setInterval(checkAlerts, 5000);
    return () => clearInterval(interval);
  }, []);

  const resolveAlert = (id: string) => {
    setAlerts(prev => prev.filter(a => a.id !== id));
  };

  if (alerts.length === 0) return null;

  return (
    <div className="fixed bottom-4 right-4 w-96 space-y-2 z-50">
      {alerts.map(alert => (
        <Card
          key={alert.id}
          className={`p-4 border-l-4 ${
            alert.level === 'critical'
              ? 'border-l-red-500 bg-red-500/10'
              : alert.level === 'warning'
              ? 'border-l-yellow-500 bg-yellow-500/10'
              : 'border-l-blue-500 bg-blue-500/10'
          }`}
        >
          <div className="flex items-start justify-between gap-3">
            <div className="flex-1">
              <div className={`text-sm font-semibold ${
                alert.level === 'critical'
                  ? 'text-red-500'
                  : alert.level === 'warning'
                  ? 'text-yellow-500'
                  : 'text-blue-500'
              }`}>
                {alert.level.toUpperCase()}
              </div>
              <p className="text-sm text-foreground mt-1">{alert.message}</p>
              <p className="text-xs text-muted-foreground mt-2">
                {new Date(alert.timestamp).toLocaleTimeString()}
              </p>
            </div>
            <Button
              size="sm"
              variant="ghost"
              onClick={() => resolveAlert(alert.id)}
              className="text-muted-foreground hover:text-foreground"
            >
              ×
            </Button>
          </div>
        </Card>
      ))}
    </div>
  );
}
