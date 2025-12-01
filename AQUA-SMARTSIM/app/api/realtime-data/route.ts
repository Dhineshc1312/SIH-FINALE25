export async function GET() {
  const flowRate = 120 + Math.random() * 20;
  const temperature = 20 + Math.random() * 8;
  const pH = 6.8 + Math.random() * 0.8;
  const dissolvedOxygen = 6 + Math.random() * 2;
  
  const BODInfluent = 250 + Math.random() * 60;
  const BODEffluent = Math.max(15, BODInfluent * 0.05 + Math.random() * 10);
  const BODRemovalEfficiency = ((BODInfluent - BODEffluent) / BODInfluent) * 100;

  return Response.json({
    timestamp: new Date().toISOString(),
    flowRate: parseFloat(flowRate.toFixed(2)),
    operational: {
      temperature: parseFloat(temperature.toFixed(2)),
      pH: parseFloat(pH.toFixed(2)),
      dissolvedOxygen: parseFloat(dissolvedOxygen.toFixed(2)),
      power: 40 + Math.random() * 20,
    },
    waterQuality: {
      influent: {
        BOD: parseFloat(BODInfluent.toFixed(2)),
        COD: parseFloat((BODInfluent * 2 + Math.random() * 100).toFixed(2)),
        TSS: parseFloat((BODInfluent * 0.4 + Math.random() * 20).toFixed(2)),
      },
      effluent: {
        BOD: parseFloat(BODEffluent.toFixed(2)),
        COD: parseFloat((BODEffluent * 2 + Math.random() * 10).toFixed(2)),
        TSS: parseFloat((BODEffluent * 0.1 + Math.random() * 2).toFixed(2)),
      },
    },
    efficiency: parseFloat(BODRemovalEfficiency.toFixed(2)),
    alerts: [],
  });
}
