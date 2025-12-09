"use client"

import { useState, useRef, useEffect } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Cable as Cube } from "lucide-react"

interface ScreeningParams {
  screenSize: number // Screen opening size in mm
  flowRate: number // Water flow rate in m³/h
  screenAngle: number // Screen inclination angle in degrees
  influentSolids: number // Influent solids concentration in PPM
}

interface ScreeningDigitalTwinDialogProps {
  params: ScreeningParams // Current parameters from parent component
  onParamsChange: (params: ScreeningParams) => void // Callback when params change in iframe
}

export function ScreeningDigitalTwinDialog({ params, onParamsChange }: ScreeningDigitalTwinDialogProps) {
  const [open, setOpen] = useState(false)
  const iframeRef = useRef<HTMLIFrameElement>(null)

  useEffect(() => {
    if (open && iframeRef.current) {
      const sendParams = () => {
        console.log("[v0] Sending params to iframe:", params)
        // Send parameters to iframe using postMessage API
        iframeRef.current?.contentWindow?.postMessage(
          {
            type: "UPDATE_PARAMS",
            params: {
              opening: params.screenSize, // Map screenSize to opening
              flow: params.flowRate, // Map flowRate to flow
              angle: params.screenAngle, // Map screenAngle to angle
              ppm: params.influentSolids, // Map influentSolids to ppm
            },
          },
          "*", // Allow any origin (since iframe is same origin)
        )
      }

      // Send parameters multiple times to ensure iframe is ready to receive
      // This handles race conditions where iframe might not be fully loaded
      const timer1 = setTimeout(sendParams, 100)
      const timer2 = setTimeout(sendParams, 500)
      const timer3 = setTimeout(sendParams, 1000)

      return () => {
        clearTimeout(timer1)
        clearTimeout(timer2)
        clearTimeout(timer3)
      }
    }
  }, [open, params]) // Re-run when dialog opens or params change

  useEffect(() => {
    const handleMessage = (event: MessageEvent) => {
      // Check if message is a parameter change notification from iframe
      if (event.data.type === "PARAMS_CHANGED") {
        console.log("[v0] Received params from iframe:", event.data.params)
        // Convert iframe parameter format back to parent format and update state
        onParamsChange({
          screenSize: event.data.params.opening, // Map opening to screenSize
          flowRate: event.data.params.flow, // Map flow to flowRate
          screenAngle: event.data.params.angle, // Map angle to screenAngle
          influentSolids: event.data.params.ppm, // Map ppm to influentSolids
        })
      }
    }

    // Register message listener for cross-frame communication
    window.addEventListener("message", handleMessage)
    return () => window.removeEventListener("message", handleMessage)
  }, [onParamsChange])

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button className="w-full bg-gradient-to-r from-primary to-secondary hover:from-primary/90 hover:to-secondary/90">
          <Cube className="w-4 h-4 mr-2" />
          Launch 3D Simulator
        </Button>
      </DialogTrigger>

      <DialogContent className="w-screen h-screen max-w-none max-h-none p-0 m-0 rounded-none border-0">
        <DialogHeader className="sr-only">
          <DialogTitle>Screening Digital Twin 3D Simulator</DialogTitle>
        </DialogHeader>

        <iframe
          ref={iframeRef}
          src="/simulations/screening.html"
          title="Screening Digital Twin Simulator"
          className="w-full h-full border-0"
          sandbox="allow-scripts allow-same-origin allow-pointer-lock allow-fullscreen"
        />
      </DialogContent>
    </Dialog>
  )
}