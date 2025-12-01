"use client"

import type React from "react"
import { useState } from "react"
import { Settings, Upload, Sliders } from "lucide-react"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Card } from "@/components/ui/card"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { ScrollArea } from "@/components/ui/scroll-area"

// Define the shape of the parameters managed by the parent page
interface Parameter {
  name: string
  value: number
  min: number
  max: number
  unit: string
}

// Define the props this component now accepts
interface AdvancedSettingsProps {
  screeningParams?: Parameter[]
  setScreeningParams?: React.Dispatch<React.SetStateAction<Parameter[]>>
  gritParams?: Parameter[]
  setGritParams?: React.Dispatch<React.SetStateAction<Parameter[]>>
  sedimentationParams?: Parameter[]
  setSedimentationParams?: React.Dispatch<React.SetStateAction<Parameter[]>>
  flotationParams?: Parameter[]
  setFlotationParams?: React.Dispatch<React.SetStateAction<Parameter[]>>
}

export function AdvancedSettingsDialog({
  screeningParams = [],
  setScreeningParams,
  gritParams = [],
  setGritParams,
  sedimentationParams = [],
  setSedimentationParams,
  flotationParams = [],
  setFlotationParams,
}: AdvancedSettingsProps) {
  const [open, setOpen] = useState(false)

  // Generic handler to update a parameter value in the correct array
  const handleParamChange = (
    category: "screening" | "grit" | "sedimentation" | "flotation",
    index: number,
    newValue: string
  ) => {
    const val = parseFloat(newValue)
    // Allow empty string for typing, but don't update state with NaN unless it's a transient empty input
    if (newValue !== "" && isNaN(val)) return

    let currentParams: Parameter[] = []
    let setParams: React.Dispatch<React.SetStateAction<Parameter[]>> | undefined

    switch (category) {
      case "screening":
        currentParams = [...screeningParams]
        setParams = setScreeningParams
        break
      case "grit":
        currentParams = [...gritParams]
        setParams = setGritParams
        break
      case "sedimentation":
        currentParams = [...sedimentationParams]
        setParams = setSedimentationParams
        break
      case "flotation":
        currentParams = [...flotationParams]
        setParams = setFlotationParams
        break
    }

    if (setParams) {
      const updatedParams = currentParams.map((p, i) =>
        i === index ? { ...p, value: isNaN(val) ? 0 : val } : p
      )
      setParams(updatedParams)
    }
  }

  // Helper to render inputs dynamically for a specific category
  const renderParamInputs = (
    params: Parameter[], 
    category: "screening" | "grit" | "sedimentation" | "flotation"
  ) => {
    if (!params || params.length === 0) return <p className="text-sm text-muted-foreground">No parameters available.</p>

    return (
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {params.map((param, index) => (
          <div key={`${category}-${index}`} className="space-y-2">
            <Label htmlFor={`${category}-${index}`}>{param.name}</Label>
            <div className="flex items-center gap-2">
              <Input
                id={`${category}-${index}`}
                type="number"
                step="0.1"
                min={param.min}
                max={param.max}
                value={param.value}
                onChange={(e) => handleParamChange(category, index, e.target.value)}
              />
              <span className="text-xs text-muted-foreground w-8">{param.unit}</span>
            </div>
            {/* Visual Range Slider */}
            <input
              type="range"
              min={param.min}
              max={param.max}
              step={(param.max - param.min) / 100}
              value={param.value}
              onChange={(e) => handleParamChange(category, index, e.target.value)}
              className="w-full h-1.5 bg-secondary rounded-lg appearance-none cursor-pointer accent-primary"
            />
          </div>
        ))}
      </div>
    )
  }

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) {
      // Note: PDF parsing logic for advanced settings would go here.
      console.log("PDF uploaded for advanced settings:", file.name)
      alert("Advanced configuration import is not yet connected to the new state engine.")
    }
  }

  const handleApplySettings = () => {
    // State is updated automatically via onChange, so we just close the dialog
    setOpen(false)
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" className="border-border hover:bg-card bg-transparent">
          <Settings className="w-4 h-4 mr-2" />
          Advanced Settings
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-4xl max-h-[90vh] flex flex-col">
        <DialogHeader>
          <DialogTitle className="text-2xl font-bold bg-gradient-to-r from-secondary to-accent bg-clip-text text-transparent flex items-center gap-2">
            <Sliders className="w-6 h-6 text-primary" />
            Advanced Treatment Settings
          </DialogTitle>
          <DialogDescription>
            Configure detailed parameters for screening, grit removal, clarification, and flotation processes
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6 py-4 flex-1 overflow-hidden flex flex-col">
          {/* PDF Upload Section */}
          <Card className="glass-effect p-4 border-border/50 shrink-0">
            <Label htmlFor="advanced-pdf-upload" className="text-sm font-medium mb-2 block">
              Upload Configuration PDF (Optional)
            </Label>
            <div className="flex items-center gap-3">
              <Input
                id="advanced-pdf-upload"
                type="file"
                accept=".pdf"
                onChange={handleFileUpload}
                className="flex-1"
              />
              <Upload className="w-5 h-5 text-muted-foreground" />
            </div>
          </Card>

          <Tabs defaultValue="screening" className="flex-1 overflow-hidden flex flex-col">
            <TabsList className="grid w-full grid-cols-4 mb-4">
              <TabsTrigger value="screening">Screening</TabsTrigger>
              <TabsTrigger value="grit">Grit</TabsTrigger>
              <TabsTrigger value="sedimentation">Sediment</TabsTrigger>
              <TabsTrigger value="flotation">DAF</TabsTrigger>
            </TabsList>

            <ScrollArea className="flex-1 pr-4 -mr-4">
              <TabsContent value="screening" className="mt-0">
                <Card className="glass-effect p-4 border-border/50">
                  <h3 className="text-lg font-semibold mb-4 text-primary">Screening Parameters</h3>
                  {renderParamInputs(screeningParams, "screening")}
                </Card>
              </TabsContent>
              <TabsContent value="grit" className="mt-0">
                <Card className="glass-effect p-4 border-border/50">
                  <h3 className="text-lg font-semibold mb-4 text-secondary">Grit Removal Parameters</h3>
                  {renderParamInputs(gritParams, "grit")}
                </Card>
              </TabsContent>
              <TabsContent value="sedimentation" className="mt-0">
                <Card className="glass-effect p-4 border-border/50">
                  <h3 className="text-lg font-semibold mb-4 text-accent">Clarifier Parameters</h3>
                  {renderParamInputs(sedimentationParams, "sedimentation")}
                </Card>
              </TabsContent>
              <TabsContent value="flotation" className="mt-0">
                <Card className="glass-effect p-4 border-border/50">
                  <h3 className="text-lg font-semibold mb-4 text-green-500">Flotation Parameters</h3>
                  {renderParamInputs(flotationParams, "flotation")}
                </Card>
              </TabsContent>
            </ScrollArea>
          </Tabs>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => setOpen(false)}>
            Cancel
          </Button>
          <Button onClick={handleApplySettings} className="bg-secondary hover:bg-secondary/90">
            Apply Settings
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}