export async function GET() {
  const baseTemp = 22;
  const seasonalVariation = Math.sin(Date.now() / (1000 * 60 * 60 * 24 * 365.25)) * 15;
  const dailyVariation = Math.sin(Date.now() / (1000 * 60 * 60 * 12)) * 8;
  const randomVariation = (Math.random() - 0.5) * 4;

  return Response.json({
    timestamp: new Date().toISOString(),
    temperature: parseFloat((baseTemp + seasonalVariation + dailyVariation + randomVariation).toFixed(2)),
    humidity: 60 + Math.random() * 30,
    rainfall: Math.random() > 0.7 ? Math.random() * 25 : 0,
    season: getSeason(),
    forecast: generateForecast(),
  });
}

function getSeason() {
  const month = new Date().getMonth();
  if (month >= 2 && month <= 4) return 'Spring';
  if (month >= 5 && month <= 7) return 'Summer';
  if (month >= 8 && month <= 10) return 'Fall';
  return 'Winter';
}

function generateForecast() {
  return Array.from({ length: 7 }, (_, i) => ({
    day: new Date(Date.now() + i * 86400000).toLocaleDateString('en-US', { weekday: 'short' }),
    temp: 20 + Math.random() * 12,
    rainfall: Math.random() > 0.6 ? Math.random() * 20 : 0,
  }));
}
