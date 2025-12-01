'use client';

import { useState } from 'react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';

export function ExportPanel() {
  const [exporting, setExporting] = useState(false);
  const [format, setFormat] = useState<'json' | 'csv'>('json');
  const [dateRange, setDateRange] = useState('week');

  const handleExport = async () => {
    setExporting(true);
    try {
      const response = await fetch('/api/export-report', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          format,
          dateRange,
          dataType: dateRange,
        }),
      });

      const data = await response.blob();
      const url = window.URL.createObjectURL(data);
      const a = document.createElement('a');
      a.href = url;
      a.download = `water-treatment-report.${format === 'csv' ? 'csv' : 'json'}`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
    } catch (error) {
      console.error('Export failed:', error);
    } finally {
      setExporting(false);
    }
  };

  return (
    <Card className="glass-effect p-6 border-border/50">
      <h3 className="text-lg font-bold mb-4">Export Report</h3>
      <div className="space-y-4">
        <div>
          <label className="text-sm font-medium text-foreground mb-2 block">Format</label>
          <div className="flex gap-2">
            {(['json', 'csv'] as const).map(fmt => (
              <Button
                key={fmt}
                variant={format === fmt ? 'default' : 'outline'}
                size="sm"
                onClick={() => setFormat(fmt)}
                className="flex-1"
              >
                {fmt.toUpperCase()}
              </Button>
            ))}
          </div>
        </div>

        <div>
          <label className="text-sm font-medium text-foreground mb-2 block">Date Range</label>
          <select
            value={dateRange}
            onChange={e => setDateRange(e.target.value)}
            className="w-full px-3 py-2 rounded-md bg-input border border-border text-foreground text-sm"
          >
            <option value="day">Last 24 Hours</option>
            <option value="week">Last 7 Days</option>
            <option value="month">Last 30 Days</option>
            <option value="quarter">Last 90 Days</option>
          </select>
        </div>

        <Button
          onClick={handleExport}
          disabled={exporting}
          className="w-full bg-primary hover:bg-primary/90"
        >
          {exporting ? 'Exporting...' : 'Download Report'}
        </Button>
      </div>
    </Card>
  );
}
