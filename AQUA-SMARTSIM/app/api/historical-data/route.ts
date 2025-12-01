export async function GET() {
  const days = 30;
  const historicalData = Array.from({ length: days }, (_, i) => {
    const date = new Date(Date.now() - (days - i) * 86400000);
    return {
      date: date.toISOString().split('T')[0],
      avgBOD: 50 + Math.random() * 30,
      avgCOD: 100 + Math.random() * 60,
      avgFlowRate: 115 + Math.random() * 25,
      efficiency: 85 + Math.random() * 15,
      energyUsage: 35 + Math.random() * 20,
    };
  });

  return Response.json({
    data: historicalData,
    summary: {
      avgEfficiency: 92.5,
      totalVolume: 87000,
      costPerCubicMeter: 0.42,
    },
  });
}
