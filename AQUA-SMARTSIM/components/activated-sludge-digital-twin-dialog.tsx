"use client"

import { useState, useRef } from "react" // 💡 Import useRef
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Atom as Cube, Maximize, Minimize } from "lucide-react" // 💡 Import Maximize/Minimize

export function ActivatedSludgeDigitalTwinDialog() {
  const [open, setOpen] = useState(false)
  // 💡 Ref to the iframe element
  const iframeRef = useRef<HTMLIFrameElement>(null)
  const [isNativeFullScreen, setIsNativeFullScreen] = useState(false)

  // 💡 Function to handle native full-screen toggle
  const toggleFullScreen = () => {
    if (iframeRef.current) {
      if (document.fullscreenElement) {
        // Exit full-screen
        document.exitFullscreen().catch(err => {
          console.error(`Error attempting to exit full screen: ${err.message}`);
        });
        setIsNativeFullScreen(false);
      } else {
        // Request full-screen for the iframe
        iframeRef.current.requestFullscreen().then(() => {
          setIsNativeFullScreen(true);
        }).catch(err => {
          console.error(`Error attempting to enter full screen: ${err.message}`);
        });
      }
    }
  }
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button className="w-full bg-gradient-to-r from-primary to-secondary hover:from-primary/90 hover:to-secondary/90">
          <Cube className="w-4 h-4 mr-2" />
          Launch 3D Bio-Simulator
        </Button>
      </DialogTrigger>

      {/* Keep the DialogContent spanning the viewport */}
      <DialogContent className="w-screen h-screen max-w-none max-h-none p-0 m-0 rounded-none border-0">
        <DialogHeader className="sr-only">
          <DialogTitle>Activated Sludge Digital Twin 3D Simulator</DialogTitle>
        </DialogHeader>
        
        {/* 💡 Full-Screen Button positioned absolutely on the top right */}
        <Button
          variant="secondary"
          size="icon"
          onClick={toggleFullScreen}
          className="absolute top-2 right-2 z-50 bg-gray-800 text-white hover:bg-gray-700"
          title={isNativeFullScreen ? "Exit Full Screen" : "Enter Full Screen"}
        >
          {isNativeFullScreen ? <Minimize className="w-5 h-5" /> : <Maximize className="w-5 h-5" />}
        </Button>

        <iframe
          // 💡 Attach the ref to the iframe
          ref={iframeRef}
          // The source file for the Activated Sludge simulation
          src="/simulations/activated_sludge.html"
          title="Activated Sludge Digital Twin Simulator"
          className="w-full h-full border-0"
          sandbox="allow-scripts allow-same-origin allow-pointer-lock allow-fullscreen"
        />
      </DialogContent>
    </Dialog>
  )
}