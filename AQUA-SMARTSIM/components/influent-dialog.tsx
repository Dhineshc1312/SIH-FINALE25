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

interface InfluentDialogProps {
  onParamsChange?: (params: any) => void
}

export function InfluentDialog({ onParamsChange }: InfluentDialogProps) {
  const [open, setOpen] = useState(false)
  const [isUploading, setIsUploading] = useState(false)
  const [selectedFile, setSelectedFile] = useState<File | null>(null)
  
  // Internal form state with default values
  const [formData, setFormData] = useState({
    temp_C: "20",
    pH: "7.2",
    TSS_in_mgL: "250",
    BOD5_in_mgL: "200",
    COD_in_mgL: "400",
    oil_grease_in_mgL: "30",
    Q_in_mld: "50", // Added Flow Rate
    turbidity: "15",
    nitrates: "25",
    hardness: "180",
    tds: "600"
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
        
        // Map backend keys to form state
        // Note: We check if the extracted data exists before overwriting
        const newState = {
          ...formData,
          temp_C: data.temp_C ? String(data.temp_C) : formData.temp_C,
          pH: data.pH ? String(data.pH) : formData.pH,
          TSS_in_mgL: data.TSS_in_mgL ? String(data.TSS_in_mgL) : formData.TSS_in_mgL,
          BOD5_in_mgL: data.BOD5_in_mgL ? String(data.BOD5_in_mgL) : formData.BOD5_in_mgL,
          COD_in_mgL: data.COD_in_mgL ? String(data.COD_in_mgL) : formData.COD_in_mgL,
          Q_in_mld: data.Q_in_mld ? String(data.Q_in_mld) : formData.Q_in_mld,
          oil_grease_in_mgL: data.oil_grease_in_mgL ? String(data.oil_grease_in_mgL) : formData.oil_grease_in_mgL,
          turbidity: data.turbidity_in_NTU ? String(data.turbidity_in_NTU) : formData.turbidity,
          // Add additional mappings if your backend extracts them (e.g. nitrates)
        }
        
        setFormData(newState)
        alert(`Successfully extracted data from ${selectedFile.name}`)
      } else {
         alert("Could not extract meaningful data from the PDF. Please ensure it follows a standard lab report format.")
      }
    } catch (error) {
      console.error("Upload failed", error)
      alert("Failed to parse PDF. Please check the file format.")
    } finally {
      setIsUploading(false)
    }
  }

  const handleSaveChanges = () => {
    // Send data back to parent component (PrimaryTreatmentPage)
    if (onParamsChange) {
      onParamsChange(formData)
    }
    setOpen(false)
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button className="bg-primary hover:bg-primary/90">
          <Droplet className="w-4 h-4 mr-2" />
          Influent Parameters
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-2xl font-bold bg-gradient-to-r from-primary to-secondary bg-clip-text text-transparent">
            Influent Characteristics
          </DialogTitle>
          <DialogDescription>
            Manually enter influent data or upload a lab report (PDF) to auto-fill.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6 py-4">
          {/* PDF Upload Section with Explicit Button */}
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
              Supported formats: Standard Lab Reports (.pdf) containing parameters like BOD, COD, TSS, pH.
            </p>
          </Card>

          {/* Manual Input Grid */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="space-y-2">
              <Label>Flow Rate (m³/h)</Label>
              <Input
                type="number"
                value={formData.Q_in_mld}
                onChange={(e) => handleInputChange("Q_in_mld", e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label>Temperature (°C)</Label>
              <Input
                type="number"
                value={formData.temp_C}
                onChange={(e) => handleInputChange("temp_C", e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label>pH Level</Label>
              <Input
                type="number" step="0.1"
                value={formData.pH}
                onChange={(e) => handleInputChange("pH", e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label>TSS (mg/L)</Label>
              <Input
                type="number"
                value={formData.TSS_in_mgL}
                onChange={(e) => handleInputChange("TSS_in_mgL", e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label>BOD5 (mg/L)</Label>
              <Input
                type="number"
                value={formData.BOD5_in_mgL}
                onChange={(e) => handleInputChange("BOD5_in_mgL", e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label>COD (mg/L)</Label>
              <Input
                type="number"
                value={formData.COD_in_mgL}
                onChange={(e) => handleInputChange("COD_in_mgL", e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label>Oil & Grease (mg/L)</Label>
              <Input
                type="number"
                value={formData.oil_grease_in_mgL}
                onChange={(e) => handleInputChange("oil_grease_in_mgL", e.target.value)}
              />
            </div>
             <div className="space-y-2">
              <Label>Turbidity (NTU)</Label>
              <Input
                type="number"
                value={formData.turbidity}
                onChange={(e) => handleInputChange("turbidity", e.target.value)}
              />
            </div>
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => setOpen(false)}>
            Cancel
          </Button>
          <Button onClick={handleSaveChanges} className="bg-primary hover:bg-primary/90">
            <Check className="w-4 h-4 mr-2" /> Apply Changes
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}