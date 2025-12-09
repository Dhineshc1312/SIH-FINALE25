"use client"

import { useState, useEffect, useRef } from "react"
// Added DialogClose import
import { Dialog, DialogContent, DialogTrigger, DialogHeader, DialogTitle, DialogClose } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
// Added necessary icons
import { Play, Maximize2, Minimize2, X } from "lucide-react"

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
  const [isFullscreen, setIsFullscreen] = useState(false)
  const iframeRef = useRef<HTMLIFrameElement>(null)

  // --- BIDIRECTIONAL SYNC: Parent → Iframe ---
  useEffect(() => {
    if (open && iframeRef.current && params) {
      console.log("[v0] Sending grit params to iframe:", params)

      const sendParams = () => {
        iframeRef.current?.contentWindow?.postMessage(
          {
            type: "UPDATE_PARAMS",
            params: params,
          },
          "*",
        )
      }

      sendParams()
      setTimeout(sendParams, 100)
      setTimeout(sendParams, 500)
      setTimeout(sendParams, 1000)
    }
  }, [open, params])

  // --- BIDIRECTIONAL SYNC: Iframe → Parent ---
  useEffect(() => {
    const handleMessage = (event: MessageEvent) => {
      if (event.data.type === "PARAMS_CHANGED" && onParamsChange) {
        console.log("[v0] Received grit params from iframe:", event.data.params)

        const updatedParams: GritParams = {
          velocity: event.data.params.velocity,
          time: event.data.params.time,
          depth: event.data.params.depth,
        }

        onParamsChange(updatedParams)
      }
    }

    window.addEventListener("message", handleMessage)

    return () => window.removeEventListener("message", handleMessage)
  }, [onParamsChange])
  
  // Toggle the iframe's fullscreen state
  const toggleFullscreen = () => {
    if (open) {
      setIsFullscreen(!isFullscreen)
    }
  }

  return (
    <Dialog open={open} onOpenChange={(isOpen) => {
      setOpen(isOpen);
      if (!isOpen) {
        setIsFullscreen(false);
      }
    }}>
      <DialogTrigger asChild>
        <Button className="w-full bg-gradient-to-r from-primary to-secondary hover:from-primary/90 hover:to-secondary/90">
          <Play className="mr-2 h-4 w-4" />
          Launch 3D Simulator
        </Button>
      </DialogTrigger>
      
      {/* FINAL DIALOG CONTENT FIX:
          1. Add `flex flex-col` to make it a flex container.
          2. Add `h-full` to the DialogContent to ensure it takes up the full viewport height.
          3. Remove absolute positioning from the header.
          4. Add `flex-grow` to the iframe to fill the remaining space.
      */}
      <DialogContent 
        className={`
          fixed inset-0 
          max-w-none max-h-none 
          data-[state=open]:translate-x-0 data-[state=open]:translate-y-0 
          data-[state=open]:duration-300 
          p-0 rounded-none border-0
          flex flex-col h-full w-full // Crucial for flex layout
          ${isFullscreen ? 'z-[999]' : 'z-50'}
        `}
      >
        <DialogHeader 
          // Header is now a regular item in the flex column flow
          className="p-4 bg-background/80 backdrop-blur-sm z-[1000] flex flex-row justify-between items-center border-b border-border flex-shrink-0"
        >
          <DialogTitle className="text-lg font-bold">Grit Removal Digital Twin Simulator</DialogTitle>
          
          <div className="flex space-x-2">
            {/* Full-Screen Toggle Button */}
            <Button 
              variant="ghost" 
              size="icon" 
              onClick={toggleFullscreen} 
              title={isFullscreen ? "Exit Fullscreen (F11)" : "Enter Fullscreen"}
              className="hover:bg-accent"
            >
              {isFullscreen ? <Minimize2 className="h-5 w-5" /> : <Maximize2 className="h-5 w-5" />}
            </Button>
            
            {/* Explicit Close Button */}
            <DialogClose asChild>
              <Button 
                variant="ghost" 
                size="icon" 
                title="Close Simulator (Esc)"
                className="hover:bg-accent"
              >
                <X className="h-5 w-5" />
              </Button>
            </DialogClose>
          </div>
        </DialogHeader>
        
        {/* Fullscreen iframe displaying the grit removal 3D simulator */}
        <iframe
          ref={iframeRef}
          src="/simulations/grit.html"
          // `flex-grow` ensures the iframe consumes all vertical space not used by the header
          className="w-full border-0 flex-grow" 
          title="Grit Removal Digital Twin Simulator"
        />
      </DialogContent>
    </Dialog>
  )
}