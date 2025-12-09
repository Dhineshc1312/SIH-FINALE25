"use client"

import { useState, useEffect } from "react"
import { Card } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Slider } from "@/components/ui/slider"
import { useAuth } from "@/components/auth-provider"
import { saveSimulationData } from "@/lib/simulation-service"

interface ProcessParameter {
  name: string
  value: number
  min: number
  max: number
  unit: string
}

interface ProcessSimulatorProps {
  title: string
  description: string
  parameters: ProcessParameter[]
  onParametersChange?: (params: ProcessParameter[]) => void
  onSimulationComplete?: (results: any) => void
  stage?: "primary" | "biological" | "tertiary"
  processType?: string
}

export function ProcessSimulator({
  title,
  description,
  parameters: initialParameters,
  onParametersChange,
  onSimulationComplete,
  stage,
  processType,
}: ProcessSimulatorProps) {
  const [parameters, setParameters] = useState<ProcessParameter[]>(initialParameters)
  const [isRunning, setIsRunning] = useState(false)
  const [simulationResults, setSimulationResults] = useState<any>(null)
  const { user } = useAuth()

  // 🔁 Sync internal state whenever parent updates `parameters` prop
  useEffect(() => {
    setParameters(initialParameters)
  }, [initialParameters])

  const handleParameterChange = (index: number, newValue: number) => {
    const updated = [...parameters]
    updated[index].value = newValue
    setParameters(updated)
    onParametersChange?.(updated)
  }

  const handleRunSimulation = async () => {
    setIsRunning(true)

    // Simulate processing time
    await new Promise((resolve) => setTimeout(resolve, 2000))

    // Generate results based on parameters
    const results = {
      efficiency: Math.min(95, 40 + Math.random() * 55),
      flowRate: parameters[1]?.value || 50,
      removalRate: Math.min(98, 60 + Math.random() * 35),
      energyConsumption: parameters[0]?.value * 2.5 + Math.random() * 20,
      timestamp: new Date().toLocaleTimeString(),
    }

    setSimulationResults(results)

    if (user && stage && processType) {
      const parameterValues: Record<string, number> = {}
      parameters.forEach((param) => {
        parameterValues[param.name] = param.value
      })

      await saveSimulationData({
        userId: user.username,
        stage,
        processType,
        parameters: parameterValues,
        results: {
          efficiency: results.efficiency,
          removalRate: results.removalRate,
          flowRate: results.flowRate,
          energyUsed: results.energyConsumption,
        },
        timestamp: new Date(),
      })
    }

    setIsRunning(false)
    onSimulationComplete?.(results)
  }

  const handleReset = () => {
    setParameters(initialParameters)
    setSimulationResults(null)
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold mb-2">{title}</h2>
        <p className="text-muted-foreground">{description}</p>
      </div>

      <Card className="glass-effect p-6 border-border/50">
        <h3 className="text-lg font-semibold mb-6">Process Parameters</h3>

        <div className="space-y-6">
          {parameters.map((param, index) => (
            <div key={param.name} className="space-y-3">
              <div className="flex items-center justify-between">
                <label className="text-sm font-medium text-foreground">{param.name}</label>
                <span className="text-sm text-accent font-semibold">
                  {param.value.toFixed(1)} {param.unit}
                </span>
              </div>
              <div className="flex items-center gap-4">
                <Slider
                  min={param.min}
                  max={param.max}
                  step={0.1}
                  value={[param.value]}
                  onValueChange={([value]) => handleParameterChange(index, value)}
                  className="flex-1"
                />
                <span className="text-xs text-muted-foreground min-w-12 text-right">
                  {param.min}-{param.max}
                </span>
              </div>
            </div>
          ))}
        </div>

        <div className="mt-8 flex gap-3">
          <Button
            variant="outline"
            className="border-border bg-transparent"
            onClick={handleReset}
            disabled={isRunning}
          >
            Reset Parameters
          </Button>
        </div>
      </Card>

      {isRunning && (
        <Card className="glass-effect p-6 border-border/50 border-accent/30 bg-accent/5">
          <div className="flex items-center gap-3">
            <div className="w-2 h-2 rounded-full bg-accent animate-pulse" />
            <span className="text-sm text-accent font-medium">
              Simulation running... Real-time processing
            </span>
          </div>
        </Card>
      )}

      {simulationResults && !isRunning && (
        <Card className="glass-effect p-6 border-border/50 border-green-500/30 bg-green-500/5">
          <h4 className="text-lg font-semibold mb-4 text-green-500">Simulation Results</h4>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div>
              <p className="text-xs text-muted-foreground mb-1">Efficiency</p>
              <p className="text-lg font-bold text-green-500">
                {simulationResults.efficiency.toFixed(1)}%
              </p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground mb-1">Removal Rate</p>
              <p className="text-lg font-bold text-green-500">
                {simulationResults.removalRate.toFixed(1)}%
              </p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground mb-1">Flow Rate</p>
              <p className="text-lg font-bold text-green-500">
                {simulationResults.flowRate.toFixed(1)} m³/h
              </p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground mb-1">Energy Used</p>
              <p className="text-lg font-bold text-green-500">
                {simulationResults.energyConsumption.toFixed(1)} kW
              </p>
            </div>
          </div>
          <p className="text-xs text-muted-foreground mt-4">
            Last run: {simulationResults.timestamp}
          </p>
        </Card>
      )}
    </div>
  )
}