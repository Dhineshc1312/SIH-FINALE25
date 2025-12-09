"use client"

import type React from "react"

import { useState } from "react"
import { Upload, Droplet, Loader2, FileText, Check } from "lucide-react"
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
import { extractPdfData } from "@/lib/api-client"

interface BiologicalInfluentDialogProps {
  onParamsChange?: (params: any) => void
  // NEW: used by biological-process/page.tsx to update afterPrimary (BOD, COD, nitrates, turbidity)
  onUpdate?: (data: {
    BOD?: number
    COD?: number
    nitrates?: number
    turbidity?: number
  }) => void
}

export function BiologicalInfluentDialog({ onParamsChange, onUpdate }: BiologicalInfluentDialogProps) {
  const [open, setOpen] = useState(false)
  const [isUploading, setIsUploading] = useState(false)
  const [selectedFile, setSelectedFile] = useState<File | null>(null)

  // Internal form state
  const [formData, setFormData] = useState({
    temp_C: "20",
    pH: "7.2",
    TSS_in_bio_mgL: "150",
    BOD5_in_bio_mgL: "120",
    COD_in_bio_mgL: "250",
    NH4_in_mgL: "40",
    NO3_in_mgL: "5",
  })

  const handleInputChange = (field: string, value: string) => {
    setFormData((prev) => ({ ...prev, [field]: value }))
  }

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files?.[0]) {
      setSelectedFile(e.target.files[0])
    }
  }

  const handleExtract = async () => {
    if (!selectedFile) return

    setIsUploading(true)
    try {
      const result = await extractPdfData(selectedFile)
      
      if (result.status === "success" && result.extracted_data) {
        const data = result.extracted_data
        
        // Map backend extracted keys to local form keys
        // Backend provides specific _bio keys if found, otherwise falls back to generic
        setFormData(prev => ({
          ...prev,
          temp_C: data.temp_C ? String(data.temp_C) : prev.temp_C,
          pH: data.pH ? String(data.pH) : prev.pH,
          
          // Pollutants (prefer bio specific, fallback to generic if mapped in backend)
          TSS_in_bio_mgL: data.TSS_in_bio_mgL ? String(data.TSS_in_bio_mgL) : (data.TSS_in_mgL ? String(data.TSS_in_mgL) : prev.TSS_in_bio_mgL),
          BOD5_in_bio_mgL: data.BOD5_in_bio_mgL ? String(data.BOD5_in_bio_mgL) : (data.BOD5_in_mgL ? String(data.BOD5_in_mgL) : prev.BOD5_in_bio_mgL),
          COD_in_bio_mgL: data.COD_in_bio_mgL ? String(data.COD_in_bio_mgL) : (data.COD_in_mgL ? String(data.COD_in_mgL) : prev.COD_in_bio_mgL),
          
          // Nutrients
          NH4_in_mgL: data.NH4_in_mgL ? String(data.NH4_in_mgL) : prev.NH4_in_mgL,
          NO3_in_mgL: data.NO3_in_mgL ? String(data.NO3_in_mgL) : prev.NO3_in_mgL,
        }))
        
        alert(`Successfully extracted parameters from ${selectedFile.name}`)
      } else {
         alert("Could not extract meaningful biological data from the PDF.")
      }
    } catch (error) {
      console.error("Upload failed", error)
      alert("Failed to parse PDF report.")
    } finally {
      setIsUploading(false)
    }
  }

  const handleRunSimulation = () => {
    // Pass full form data to any existing consumer
    if (onParamsChange) {
      onParamsChange(formData)
    }

    // NEW: also pass simplified data (BOD, COD, nitrates, turbidity) to parent if requested
    if (onUpdate) {
      const bod = parseFloat(formData.BOD5_in_bio_mgL || "0")
      const cod = parseFloat(formData.COD_in_bio_mgL || "0")
      const nitrates = parseFloat(formData.NO3_in_mgL || "0")
      // Turbidity is not in this dialog yet, so we send undefined for now
      onUpdate({
        BOD: isNaN(bod) ? undefined : bod,
        COD: isNaN(cod) ? undefined : cod,
        nitrates: isNaN(nitrates) ? undefined : nitrates,
        turbidity: undefined,
      })
    }

    setOpen(false)
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button className="bg-primary hover:bg-primary/90">
          <Droplet className="w-4 h-4 mr-2" />
          Influent
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-2xl font-bold bg-gradient-to-r from-primary to-secondary bg-clip-text text-transparent">
            Biological Influent Parameters
          </DialogTitle>
          <DialogDescription>
            Enter biological treatment influent characteristics after primary treatment
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6 py-4">
          {/* PDF Upload Section */}
          <Card className="glass-effect p-4 border-border/50 bg-card/50">
            <Label className="text-sm font-medium mb-2 block">
              Auto-fill from Lab Report
            </Label>
            <div className="flex items-center gap-3">
              <div className="relative flex-1">
                <Input 
                  type="file" 
                  accept=".pdf" 
                  onChange={handleFileSelect}
                  className="pr-10 cursor-pointer file:cursor-pointer"
                />
                <FileText className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground pointer-events-none" />
              </div>
              <Button 
                onClick={handleExtract} 
                disabled={!selectedFile || isUploading}
                className="bg-accent hover:bg-accent/90 text-white min-w-[140px]"
              >
                {isUploading ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" /> Processing
                  </>
                ) : (
                  <>
                    <Upload className="w-4 h-4 mr-2" /> Extract Data
                  </>
                )}
              </Button>
            </div>
            <p className="text-xs text-muted-foreground mt-2">
              Supported formats: Standard Lab Reports (.pdf) containing BOD, COD, Ammonia, Nitrate levels.
            </p>
          </Card>

          {/* Manual Input Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="temp_C">Temperature (°C)</Label>
              <Input
                id="temp_C"
                type="number"
                value={formData.temp_C}
                onChange={(e) => handleInputChange("temp_C", e.target.value)}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="pH">pH</Label>
              <Input
                id="pH"
                type="number"
                step="0.1"
                value={formData.pH}
                onChange={(e) => handleInputChange("pH", e.target.value)}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="TSS_in_bio_mgL">TSS in Bio (mg/L)</Label>
              <Input
                id="TSS_in_bio_mgL"
                type="number"
                value={formData.TSS_in_bio_mgL}
                onChange={(e) => handleInputChange("TSS_in_bio_mgL", e.target.value)}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="BOD5_in_bio_mgL">BOD5 in Bio (mg/L)</Label>
              <Input
                id="BOD5_in_bio_mgL"
                type="number"
                value={formData.BOD5_in_bio_mgL}
                onChange={(e) => handleInputChange("BOD5_in_bio_mgL", e.target.value)}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="COD_in_bio_mgL">COD in Bio (mg/L)</Label>
              <Input
                id="COD_in_bio_mgL"
                type="number"
                value={formData.COD_in_bio_mgL}
                onChange={(e) => handleInputChange("COD_in_bio_mgL", e.target.value)}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="NH4_in_mgL">NH4 (mg/L)</Label>
              <Input
                id="NH4_in_mgL"
                type="number"
                value={formData.NH4_in_mgL}
                onChange={(e) => handleInputChange("NH4_in_mgL", e.target.value)}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="NO3_in_mgL">NO3 (mg/L)</Label>
              <Input
                id="NO3_in_mgL"
                type="number"
                value={formData.NO3_in_mgL}
                onChange={(e) => handleInputChange("NO3_in_mgL", e.target.value)}
              />
            </div>
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => setOpen(false)}>
            Cancel
          </Button>
          <Button onClick={handleRunSimulation} className="bg-primary hover:bg-primary/90">
            <Check className="w-4 h-4 mr-2" /> Apply Changes
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}