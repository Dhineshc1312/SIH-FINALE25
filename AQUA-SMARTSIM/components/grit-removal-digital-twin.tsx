"use client"

import { useState, useEffect, useRef } from "react"
// Imported DialogHeader and DialogTitle in previous fix
import { Dialog, DialogContent, DialogTrigger, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Play } from "lucide-react"

// Interface for grit removal parameters matching the format expected by the HTML simulator
interface GritParams {
  velocity: number // Channel Velocity in m/s
  time: number // Detention Time in seconds
  depth: number // Chamber Depth in meters
}

interface GritDigitalTwinDialogProps {
  // Parameters passed from parent component (primary treatment page)
  params?: GritParams
  // Callback to notify parent when parameters change in the simulator
  onParamsChange?: (params: GritParams) => void
}

export function GritDigitalTwinDialog({ params, onParamsChange }: GritDigitalTwinDialogProps) {
  const [open, setOpen] = useState(false)
  const iframeRef = useRef<HTMLIFrameElement>(null)

  // --- BIDIRECTIONAL SYNC: Parent → Iframe ---
  // When dialog opens or params change, send updated parameters to the iframe simulator
  useEffect(() => {
    if (open && iframeRef.current && params) {
      console.log("[v0] Sending grit params to iframe:", params)

      // Send message to iframe with updated parameters
      // The iframe's postMessage listener will receive this and update its sliders
      const sendParams = () => {
        iframeRef.current?.contentWindow?.postMessage(
          {
            type: "UPDATE_PARAMS",
            params: params,
          },
          "*",
        )
      }

      // Send params multiple times with delays to ensure iframe is ready
      // This handles cases where iframe may not be fully loaded immediately
      sendParams()
      setTimeout(sendParams, 100)
      setTimeout(sendParams, 500)
      setTimeout(sendParams, 1000)
    }
  }, [open, params])

  // --- BIDIRECTIONAL SYNC: Iframe → Parent ---
  // Listen for parameter changes from the iframe simulator
  useEffect(() => {
    const handleMessage = (event: MessageEvent) => {
      // Only process messages from our iframe
      if (event.data.type === "PARAMS_CHANGED" && onParamsChange) {
        console.log("[v0] Received grit params from iframe:", event.data.params)

        // Convert iframe parameter format to parent component format
        const updatedParams: GritParams = {
          velocity: event.data.params.velocity,
          time: event.data.params.time,
          depth: event.data.params.depth,
        }

        // Notify parent component of parameter changes
        // This updates the ProcessSimulator sliders in the primary treatment page
        onParamsChange(updatedParams)
      }
    }

    // Register the message listener
    window.addEventListener("message", handleMessage)

    // Cleanup listener when component unmounts
    return () => window.removeEventListener("message", handleMessage)
  }, [onParamsChange])

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button className="w-full bg-gradient-to-r from-primary to-secondary hover:from-primary/90 hover:to-secondary/90">
          <Play className="mr-2 h-4 w-4" />
          Launch 3D Simulator
        </Button>
      </DialogTrigger>
      {/* FIX: Updated the DialogContent className. 
        Ensured 'p-0' is present, and added 'fixed inset-0' to force a full viewport span, 
        which often resolves clipping issues with fullscreen modals in Radix/Shadcn.
        Removed 'w-screen h-screen' as 'fixed inset-0' is more robust.
      */}
      <DialogContent className="fixed inset-0 max-w-none max-h-none p-0 rounded-none border-0">
        <DialogHeader>
          <DialogTitle className="sr-only">Grit Removal Digital Twin Simulator</DialogTitle>
        </DialogHeader>
        
        {/* Fullscreen iframe displaying the grit removal 3D simulator */}
        <iframe
          ref={iframeRef}
          src="/simulations/grit.html"
          className="w-full h-full border-0"
          title="Grit Removal Digital Twin Simulator"
        />
      </DialogContent>
    </Dialog>
  )
}