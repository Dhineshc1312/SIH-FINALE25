'use client';

import { useEffect, useRef, useState } from 'react';
import { Card } from '@/components/ui/card';

interface InteractiveChartProps {
  title: string;
  data: Array<{ label: string; value: number; secondary?: number }>;
  type?: 'area' | 'gradient-bar' | 'radial';
  color?: string;
  secondaryColor?: string;
}

export function InteractiveChart({
  title,
  data,
  type = 'gradient-bar',
  color = '#6366f1',
  secondaryColor = '#06b6d4',
}: InteractiveChartProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const width = canvas.width;
    const height = canvas.height;
    const padding = 40;
    const maxValue = Math.max(...data.map(d => Math.max(d.value, d.secondary || 0)));

    // Clear canvas
    ctx.clearRect(0, 0, width, height);

    // Draw grid
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.1)';
    ctx.lineWidth = 1;
    for (let i = 0; i <= 5; i++) {
      const y = padding + (i * (height - padding * 2)) / 5;
      ctx.beginPath();
      ctx.moveTo(padding, y);
      ctx.lineTo(width - padding, y);
      ctx.stroke();
    }

    // Draw bars
    const barWidth = (width - padding * 2) / data.length;
    const spacing = barWidth * 0.1;
    const actualBarWidth = barWidth - spacing;

    data.forEach((point, idx) => {
      const x = padding + idx * barWidth + spacing / 2;
      const isHovered = hoveredIndex === idx;

      // Primary bar
      const barHeight = (point.value / maxValue) * (height - padding * 2);
      const y = height - padding - barHeight;

      // Gradient for primary bar
      const gradient = ctx.createLinearGradient(x, height - padding, x, y);
      gradient.addColorStop(0, color + 'AA');
      gradient.addColorStop(1, color + 'FF');
      ctx.fillStyle = gradient;
      ctx.fillRect(
        x,
        y,
        actualBarWidth / 2 - 2,
        barHeight
      );

      // Secondary bar if exists
      if (point.secondary) {
        const secondaryHeight = (point.secondary / maxValue) * (height - padding * 2);
        const secondaryY = height - padding - secondaryHeight;

        const secondaryGradient = ctx.createLinearGradient(
          x + actualBarWidth / 2,
          height - padding,
          x + actualBarWidth / 2,
          secondaryY
        );
        secondaryGradient.addColorStop(0, secondaryColor + 'AA');
        secondaryGradient.addColorStop(1, secondaryColor + 'FF');
        ctx.fillStyle = secondaryGradient;
        ctx.fillRect(
          x + actualBarWidth / 2 + 2,
          secondaryY,
          actualBarWidth / 2 - 2,
          secondaryHeight
        );
      }

      // Hover effect
      if (isHovered) {
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.5)';
        ctx.lineWidth = 2;
        ctx.strokeRect(x - 4, y - 4, actualBarWidth + 8, barHeight + 8);
      }

      // Labels
      ctx.fillStyle = 'rgba(255, 255, 255, 0.7)';
      ctx.font = '12px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(point.label, x + actualBarWidth / 2, height - padding + 20);
    });
  }, [data, hoveredIndex, color, secondaryColor, type]);

  return (
    <Card className="glass-effect p-6 border-border/50">
      <h3 className="text-lg font-bold mb-6">{title}</h3>
      <div className="relative">
        <canvas
          ref={canvasRef}
          width={500}
          height={280}
          onMouseMove={(e) => {
            const rect = e.currentTarget.getBoundingClientRect();
            const x = e.clientX - rect.left;
            const barWidth = 500 / data.length;
            const padding = 40;
            const index = Math.floor((x - padding) / barWidth);
            setHoveredIndex(index >= 0 && index < data.length ? index : null);
          }}
          onMouseLeave={() => setHoveredIndex(null)}
          className="w-full cursor-pointer"
        />
      </div>
      <div className="mt-4 grid grid-cols-3 gap-4 text-xs">
        <div>
          <div className="text-muted-foreground">Min</div>
          <div className="font-semibold">{Math.min(...data.map(d => d.value)).toFixed(1)}</div>
        </div>
        <div>
          <div className="text-muted-foreground">Avg</div>
          <div className="font-semibold">
            {(data.reduce((acc, d) => acc + d.value, 0) / data.length).toFixed(1)}
          </div>
        </div>
        <div>
          <div className="text-muted-foreground">Max</div>
          <div className="font-semibold">{Math.max(...data.map(d => d.value)).toFixed(1)}</div>
        </div>
      </div>
    </Card>
  );
}
