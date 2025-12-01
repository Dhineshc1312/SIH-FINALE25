"use client"

import { useState, useRef, useEffect } from "react" // 💡 Import useRef and useEffect
import { 
  Dialog, 
  DialogContent, 
  DialogHeader, 
  DialogTitle, 
  DialogTrigger 
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
// 💡 Import icons for the main button and the full-screen toggle
import { FlaskConical as FlaskIcon, Maximize, Minimize } from "lucide-react" 

export function AOPDigitalTwinDialog() {
  const [open, setOpen] = useState(false)
  // 1. Create a reference to the iframe element
  const iframeRef = useRef<HTMLIFrameElement>(null)
  // 2. State to track the native full-screen status
  const [isNativeFullScreen, setIsNativeFullScreen] = useState(false)

  // 3. Effect to synchronize state when the user exits full-screen using the ESC key
  useEffect(() => {
    const fullscreenChangeHandler = () => {
      // document.fullscreenElement is non-null when in native full-screen
      setIsNativeFullScreen(!!document.fullscreenElement)
    }

    document.addEventListener('fullscreenchange', fullscreenChangeHandler)

    // Cleanup the event listener
    return () => {
      document.removeEventListener('fullscreenchange', fullscreenChangeHandler)
    }
  }, [])

  // 4. Function to toggle the native full-screen mode
  const toggleFullScreen = () => {
    if (iframeRef.current) {
      if (document.fullscreenElement) {
        // Exit full-screen
        document.exitFullscreen().catch(err => {
          console.error(`Error attempting to exit full screen: ${err.message}`)
        })
      } else {
        // Enter full-screen on the iframe element
        iframeRef.current.requestFullscreen().catch(err => {
          console.error(`Error attempting to enter full screen: ${err.message}`)
        })
      }
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button className="w-full bg-gradient-to-r from-tertiary to-accent hover:from-tertiary/90 hover:to-accent/90">
          <FlaskIcon className="w-4 h-4 mr-2" />
          Launch Radical Kinetics Simulator
        </Button>
      </DialogTrigger>

      {/* DialogContent takes up the full viewport */}
      <DialogContent className="w-screen h-screen max-w-none max-h-none p-0 m-0 rounded-none border-0">
        <DialogHeader className="sr-only">
          <DialogTitle>Advanced Oxidation Process (AOP) Digital Twin Simulator</DialogTitle>
        </DialogHeader>

        {/* 💡 Full-Screen Toggle Button */}
        <Button
          variant="secondary"
          size="icon"
          onClick={toggleFullScreen}
          // Position the button absolutely on top of the iframe
          className="absolute top-2 right-2 z-50 bg-gray-800 text-white hover:bg-gray-700 opacity-80 hover:opacity-100 transition-opacity"
          title={isNativeFullScreen ? "Exit Full Screen (ESC)" : "Enter Full Screen"}
        >
          {/* Display Minimize icon when in full-screen, Maximize otherwise */}
          {isNativeFullScreen ? <Minimize className="w-5 h-5" /> : <Maximize className="w-5 h-5" />}
        </Button>

        <iframe
          // 💡 Attach the ref to the iframe
          ref={iframeRef}
          src="/simulations/aop.html"
          title="Advanced Oxidation Process (AOP) Digital Twin Simulator"
          className="w-full h-full border-0"
          // Crucial: The sandbox attribute must include 'allow-fullscreen'
          sandbox="allow-scripts allow-same-origin allow-pointer-lock allow-fullscreen" 
        />
      </DialogContent>
    </Dialog>
  )
}