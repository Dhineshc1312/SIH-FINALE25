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

interface TertiaryInfluentDialogProps {
  onParamsChange?: (params: any) => void
}

export function TertiaryInfluentDialog({ onParamsChange }: TertiaryInfluentDialogProps) {
  const [open, setOpen] = useState(false)
  const [isUploading, setIsUploading] = useState(false)
  const [selectedFile, setSelectedFile] = useState<File | null>(null)

  // Internal form state
  const [formData, setFormData] = useState({
    Q_ter_mld: "10",
    temp_C: "20",
    pH_bulk: "7.5",
    TSS_after_bio_mgL: "20",
    turbidity_in_NTU: "10",
    BOD_in_ter_mgL: "15",
    COD_in_ter_mgL: "50",
    NH4_in_ter_mgL: "5",
    NO3_in_ter_mgL: "15",
    TP_in_ter_mgL: "3",
    Ecoli_in_CFU_100mL: "1000",
    micropollutant_in_ugL: "0.5",
    UVT_pct: "75",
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
        setFormData(prev => ({
          ...prev,
          // Flow and basics
          Q_ter_mld: data.Q_ter_mld ? String(data.Q_ter_mld) : (data.flow_rate ? String(data.flow_rate) : prev.Q_ter_mld),
          temp_C: data.temp_C ? String(data.temp_C) : (data.temperature ? String(data.temperature) : prev.temp_C),
          pH_bulk: data.pH_bulk ? String(data.pH_bulk) : (data.ph_level ? String(data.ph_level) : prev.pH_bulk),
          
          TSS_after_bio_mgL: data.TSS_after_bio_mgL ? String(data.TSS_after_bio_mgL) : (data.tss_influent ? String(data.tss_influent) : prev.TSS_after_bio_mgL),
          turbidity_in_NTU: data.turbidity_in_NTU ? String(data.turbidity_in_NTU) : (data.turbidity_influent ? String(data.turbidity_influent) : prev.turbidity_in_NTU),
          
          BOD_in_ter_mgL: data.BOD_in_ter_mgL ? String(data.BOD_in_ter_mgL) : (data.bod_influent ? String(data.bod_influent) : prev.BOD_in_ter_mgL),
          COD_in_ter_mgL: data.COD_in_ter_mgL ? String(data.COD_in_ter_mgL) : (data.cod_influent ? String(data.cod_influent) : prev.COD_in_ter_mgL),
          
          NH4_in_ter_mgL: data.NH4_in_ter_mgL ? String(data.NH4_in_ter_mgL) : (data.ammonia_influent ? String(data.ammonia_influent) : prev.NH4_in_ter_mgL),
          NO3_in_ter_mgL: data.NO3_in_ter_mgL ? String(data.NO3_in_ter_mgL) : (data.nitrates_influent ? String(data.nitrates_influent) : prev.NO3_in_ter_mgL),
          TP_in_ter_mgL: data.TP_in_ter_mgL ? String(data.TP_in_ter_mgL) : (data.phosphorus_influent ? String(data.phosphorus_influent) : prev.TP_in_ter_mgL),
          
          Ecoli_in_CFU_100mL: data.Ecoli_in_CFU_100mL ? String(data.Ecoli_in_CFU_100mL) : (data.pathogens_influent ? String(data.pathogens_influent) : prev.Ecoli_in_CFU_100mL),
          
          // Note: Micropollutant & UVT are rarely found via regex in generic reports, keep current values unless specifically extracted
          micropollutant_in_ugL: data.micropollutant_in_ugL ? String(data.micropollutant_in_ugL) : prev.micropollutant_in_ugL,
        }))
        
        alert(`Successfully extracted parameters from ${selectedFile.name}`)
      } else {
          alert("Could not extract meaningful tertiary data from the PDF.")
      }
    } catch (error) {
      console.error("Upload failed", error)
      alert("Failed to parse PDF report. Please ensure it contains readable text.")
    } finally {
      setIsUploading(false)
    }
  }

  const handleRunSimulation = () => {
    // Pass data to parent component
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
          Influent
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-2xl font-bold bg-gradient-to-r from-primary to-secondary bg-clip-text text-transparent">
            Tertiary Influent Parameters
          </DialogTitle>
          <DialogDescription>
            Enter tertiary treatment influent characteristics after biological treatment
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
              Supported formats: Standard Lab Reports (.pdf) containing Turbidity, Phosphorus, Pathogen levels.
            </p>
          </Card>

          {/* Manual Input Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            <div className="space-y-2">
              <Label htmlFor="Q_ter_mld">Flow Rate (MLD)</Label>
              <Input
                id="Q_ter_mld"
                type="number"
                value={formData.Q_ter_mld}
                onChange={(e) => handleInputChange("Q_ter_mld", e.target.value)}
              />
            </div>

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
              <Label htmlFor="pH_bulk">pH Bulk</Label>
              <Input
                id="pH_bulk"
                type="number"
                step="0.1"
                value={formData.pH_bulk}
                onChange={(e) => handleInputChange("pH_bulk", e.target.value)}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="TSS_after_bio_mgL">TSS After Bio (mg/L)</Label>
              <Input
                id="TSS_after_bio_mgL"
                type="number"
                value={formData.TSS_after_bio_mgL}
                onChange={(e) => handleInputChange("TSS_after_bio_mgL", e.target.value)}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="turbidity_in_NTU">Turbidity (NTU)</Label>
              <Input
                id="turbidity_in_NTU"
                type="number"
                value={formData.turbidity_in_NTU}
                onChange={(e) => handleInputChange("turbidity_in_NTU", e.target.value)}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="BOD_in_ter_mgL">BOD in Tertiary (mg/L)</Label>
              <Input
                id="BOD_in_ter_mgL"
                type="number"
                value={formData.BOD_in_ter_mgL}
                onChange={(e) => handleInputChange("BOD_in_ter_mgL", e.target.value)}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="COD_in_ter_mgL">COD in Tertiary (mg/L)</Label>
              <Input
                id="COD_in_ter_mgL"
                type="number"
                value={formData.COD_in_ter_mgL}
                onChange={(e) => handleInputChange("COD_in_ter_mgL", e.target.value)}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="NH4_in_ter_mgL">NH4 in Tertiary (mg/L)</Label>
              <Input
                id="NH4_in_ter_mgL"
                type="number"
                value={formData.NH4_in_ter_mgL}
                onChange={(e) => handleInputChange("NH4_in_ter_mgL", e.target.value)}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="NO3_in_ter_mgL">NO3 in Tertiary (mg/L)</Label>
              <Input
                id="NO3_in_ter_mgL"
                type="number"
                value={formData.NO3_in_ter_mgL}
                onChange={(e) => handleInputChange("NO3_in_ter_mgL", e.target.value)}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="TP_in_ter_mgL">Total Phosphorus (mg/L)</Label>
              <Input
                id="TP_in_ter_mgL"
                type="number"
                value={formData.TP_in_ter_mgL}
                onChange={(e) => handleInputChange("TP_in_ter_mgL", e.target.value)}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="Ecoli_in_CFU_100mL">E. coli (CFU/100mL)</Label>
              <Input
                id="Ecoli_in_CFU_100mL"
                type="number"
                value={formData.Ecoli_in_CFU_100mL}
                onChange={(e) => handleInputChange("Ecoli_in_CFU_100mL", e.target.value)}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="micropollutant_in_ugL">Micropollutant (μg/L)</Label>
              <Input
                id="micropollutant_in_ugL"
                type="number"
                step="0.1"
                value={formData.micropollutant_in_ugL}
                onChange={(e) => handleInputChange("micropollutant_in_ugL", e.target.value)}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="UVT_pct">UV Transmittance (%)</Label>
              <Input
                id="UVT_pct"
                type="number"
                value={formData.UVT_pct}
                onChange={(e) => handleInputChange("UVT_pct", e.target.value)}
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