"use client"

import type React from "react"
import { useState } from "react"
import { Settings, Upload, FlaskConical } from "lucide-react"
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
interface TertiarySettingsProps {
  membraneParams?: Parameter[]
  setMembraneParams?: React.Dispatch<React.SetStateAction<Parameter[]>>
  nutrientRemovalParams?: Parameter[]
  setNutrientRemovalParams?: React.Dispatch<React.SetStateAction<Parameter[]>>
  uvParams?: Parameter[]
  setUvParams?: React.Dispatch<React.SetStateAction<Parameter[]>>
  advancedOxidationParams?: Parameter[]
  setAdvancedOxidationParams?: React.Dispatch<React.SetStateAction<Parameter[]>>
}

export function TertiaryAdvancedSettingsDialog({
  membraneParams = [],
  setMembraneParams,
  nutrientRemovalParams = [],
  setNutrientRemovalParams,
  uvParams = [],
  setUvParams,
  advancedOxidationParams = [],
  setAdvancedOxidationParams,
}: TertiarySettingsProps) {
  const [open, setOpen] = useState(false)

  // Generic handler to update a parameter value in the correct array
  const handleParamChange = (
    category: "membrane" | "nutrient" | "uv" | "aop",
    index: number,
    newValue: string
  ) => {
    const val = parseFloat(newValue)
    if (newValue !== "" && isNaN(val)) return

    let currentParams: Parameter[] = []
    let setParams: React.Dispatch<React.SetStateAction<Parameter[]>> | undefined

    switch (category) {
      case "membrane":
        currentParams = [...membraneParams]
        setParams = setMembraneParams
        break
      case "nutrient":
        currentParams = [...nutrientRemovalParams]
        setParams = setNutrientRemovalParams
        break
      case "uv":
        currentParams = [...uvParams]
        setParams = setUvParams
        break
      case "aop":
        currentParams = [...advancedOxidationParams]
        setParams = setAdvancedOxidationParams
        break
    }

    if (setParams) {
      const updatedParams = currentParams.map((p, i) =>
        i === index ? { ...p, value: isNaN(val) ? 0 : val } : p
      )
      setParams(updatedParams)
    }
  }

  // Helper to render inputs dynamically
  const renderParamInputs = (
    params: Parameter[], 
    category: "membrane" | "nutrient" | "uv" | "aop"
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
              <span className="text-xs text-muted-foreground w-12">{param.unit}</span>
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
            <FlaskConical className="w-6 h-6 text-primary" />
            Tertiary Advanced Settings
          </DialogTitle>
          <DialogDescription>Configure detailed parameters for tertiary treatment processes</DialogDescription>
        </DialogHeader>

        <div className="space-y-6 py-4 flex-1 overflow-hidden flex flex-col">
          {/* PDF Upload Section */}
          <Card className="glass-effect p-4 border-border/50 shrink-0">
            <Label htmlFor="ter-advanced-pdf-upload" className="text-sm font-medium mb-2 block">
              Upload Configuration PDF (Optional)
            </Label>
            <div className="flex items-center gap-3">
              <Input
                id="ter-advanced-pdf-upload"
                type="file"
                accept=".pdf"
                onChange={handleFileUpload}
                className="flex-1"
              />
              <Upload className="w-5 h-5 text-muted-foreground" />
            </div>
          </Card>

          <Tabs defaultValue="membrane" className="flex-1 overflow-hidden flex flex-col">
            <TabsList className="grid w-full grid-cols-4 mb-4">
              <TabsTrigger value="membrane">Membrane</TabsTrigger>
              <TabsTrigger value="nutrient">Nutrient</TabsTrigger>
              <TabsTrigger value="uv">UV</TabsTrigger>
              <TabsTrigger value="aop">AOP</TabsTrigger>
            </TabsList>

            <ScrollArea className="flex-1 pr-4 -mr-4">
              <TabsContent value="membrane" className="mt-0">
                <Card className="glass-effect p-4 border-border/50">
                  <h3 className="text-lg font-semibold mb-4 text-primary">Membrane Filtration</h3>
                  {renderParamInputs(membraneParams, "membrane")}
                </Card>
              </TabsContent>
              <TabsContent value="nutrient" className="mt-0">
                <Card className="glass-effect p-4 border-border/50">
                  <h3 className="text-lg font-semibold mb-4 text-secondary">Nutrient Removal</h3>
                  {renderParamInputs(nutrientRemovalParams, "nutrient")}
                </Card>
              </TabsContent>
              <TabsContent value="uv" className="mt-0">
                <Card className="glass-effect p-4 border-border/50">
                  <h3 className="text-lg font-semibold mb-4 text-accent">UV Disinfection</h3>
                  {renderParamInputs(uvParams, "uv")}
                </Card>
              </TabsContent>
              <TabsContent value="aop" className="mt-0">
                <Card className="glass-effect p-4 border-border/50">
                  <h3 className="text-lg font-semibold mb-4 text-orange-500">Advanced Oxidation</h3>
                  {renderParamInputs(advancedOxidationParams, "aop")}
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