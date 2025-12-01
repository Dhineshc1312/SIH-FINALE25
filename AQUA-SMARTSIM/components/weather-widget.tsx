'use client';

import { useEffect, useState } from 'react';
import { Card } from '@/components/ui/card';

interface WeatherData {
  temperature: number;
  humidity: number;
  rainfall: number;
  season: string;
  forecast: Array<{ day: string; temp: number; rainfall: number }>;
}

export function WeatherWidget() {
  const [weather, setWeather] = useState<WeatherData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchWeather = async () => {
      try {
        const response = await fetch('/api/weather-data');
        const data = await response.json();
        setWeather(data);
      } catch (error) {
        console.error('Failed to fetch weather data:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchWeather();
    const interval = setInterval(fetchWeather, 300000); // Update every 5 minutes
    return () => clearInterval(interval);
  }, []);

  if (loading || !weather) {
    return (
      <Card className="glass-effect p-6 border-border/50">
        <div className="text-center text-muted-foreground">Loading weather...</div>
      </Card>
    );
  }

  return (
    <Card className="glass-effect p-6 border-border/50">
      <h3 className="text-lg font-bold mb-4">Weather & Seasonal Data</h3>
      
      <div className="space-y-6">
        <div className="grid grid-cols-2 gap-4">
          <div className="p-4 bg-card/40 rounded-lg">
            <div className="text-sm text-muted-foreground">Current Temp</div>
            <div className="text-3xl font-bold text-accent">{weather.temperature.toFixed(1)}°C</div>
            <div className="text-xs text-muted-foreground mt-1">{weather.season}</div>
          </div>
          <div className="p-4 bg-card/40 rounded-lg">
            <div className="text-sm text-muted-foreground">Humidity</div>
            <div className="text-3xl font-bold text-primary">{weather.humidity.toFixed(0)}%</div>
            <div className="text-xs text-muted-foreground mt-1">Moisture level</div>
          </div>
        </div>

        <div className="p-4 bg-card/40 rounded-lg">
          <div className="text-sm text-muted-foreground mb-3">Rainfall Impact</div>
          <div className="text-2xl font-bold text-secondary mb-2">
            {weather.rainfall.toFixed(1)} mm
          </div>
          <p className="text-xs text-muted-foreground">
            {weather.rainfall > 10 
              ? 'Significant rainfall - may affect treatment capacity'
              : weather.rainfall > 0
              ? 'Light rainfall - monitor influent levels'
              : 'No rainfall - optimal conditions'}
          </p>
        </div>

        <div>
          <div className="text-sm text-muted-foreground mb-3">7-Day Forecast</div>
          <div className="space-y-2">
            {weather.forecast.slice(0, 5).map((day, idx) => (
              <div key={idx} className="flex items-center justify-between text-sm">
                <span className="text-muted-foreground w-16">{day.day}</span>
                <span className="font-medium text-foreground">{day.temp.toFixed(0)}°C</span>
                {day.rainfall > 0 && (
                  <span className="text-blue-500 text-xs">{day.rainfall.toFixed(0)} mm</span>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>
    </Card>
  );
}
