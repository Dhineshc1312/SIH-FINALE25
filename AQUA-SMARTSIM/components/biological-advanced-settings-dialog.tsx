"use client"

import type React from "react"
import { useState } from "react"
import { Settings, Upload, Activity } from "lucide-react"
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

// Define the shape of the parameters managed by the parent page
interface Parameter {
  name: string
  value: number
  min: number
  max: number
  unit: string
}

// Define the props this component now accepts
interface BiologicalSettingsProps {
  activatedSludgeParams?: Parameter[]
  setActivatedSludgeParams?: React.Dispatch<React.SetStateAction<Parameter[]>>
  biofilterParams?: Parameter[]
  setBiofilterParams?: React.Dispatch<React.SetStateAction<Parameter[]>>
}

export function BiologicalAdvancedSettingsDialog({
  activatedSludgeParams = [],
  setActivatedSludgeParams,
  biofilterParams = [],
  setBiofilterParams,
}: BiologicalSettingsProps) {
  const [open, setOpen] = useState(false)

  // Generic handler to update a parameter value in the correct array
  const handleParamChange = (
    category: "activatedSludge" | "biofilter",
    index: number,
    newValue: string
  ) => {
    const val = parseFloat(newValue)
    if (newValue !== "" && isNaN(val)) return

    let currentParams: Parameter[] = []
    let setParams: React.Dispatch<React.SetStateAction<Parameter[]>> | undefined

    switch (category) {
      case "activatedSludge":
        currentParams = [...activatedSludgeParams]
        setParams = setActivatedSludgeParams
        break
      case "biofilter":
        currentParams = [...biofilterParams]
        setParams = setBiofilterParams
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
    category: "activatedSludge" | "biofilter"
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
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-2xl font-bold bg-gradient-to-r from-secondary to-accent bg-clip-text text-transparent">
            Biological Advanced Settings
          </DialogTitle>
          <DialogDescription>Configure detailed parameters for biological treatment processes</DialogDescription>
        </DialogHeader>

        <div className="space-y-6 py-4">
          {/* PDF Upload Section */}
          <Card className="glass-effect p-4 border-border/50">
            <Label htmlFor="bio-advanced-pdf-upload" className="text-sm font-medium mb-2 block">
              Upload Configuration PDF (Optional)
            </Label>
            <div className="flex items-center gap-3">
              <Input
                id="bio-advanced-pdf-upload"
                type="file"
                accept=".pdf"
                onChange={handleFileUpload}
                className="flex-1"
              />
              <Upload className="w-5 h-5 text-muted-foreground" />
            </div>
          </Card>

          {/* Activated Sludge Parameters */}
          <Card className="glass-effect p-4 border-border/50">
            <div className="flex items-center gap-2 mb-4">
                <Activity className="w-5 h-5 text-primary" />
                <h3 className="text-lg font-semibold text-primary">Activated Sludge Parameters</h3>
            </div>
            {renderParamInputs(activatedSludgeParams, "activatedSludge")}
          </Card>

          {/* Biofilter Parameters */}
          <Card className="glass-effect p-4 border-border/50">
            <h3 className="text-lg font-semibold mb-4 text-secondary">Biofilter Parameters</h3>
            {renderParamInputs(biofilterParams, "biofilter")}
          </Card>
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