"use client"

import { useState, useRef } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Maximize2, Minimize2, Waves } from "lucide-react"

export function SedimentationDigitalTwinDialog() {
  const [open, setOpen] = useState(false)
  const [isFullscreen, setIsFullscreen] = useState(false)
  const iframeRef = useRef<HTMLIFrameElement | null>(null)

  const toggleFullscreen = () => {
    if (!iframeRef.current) return

    if (!document.fullscreenElement) {
      iframeRef.current.requestFullscreen()
      setIsFullscreen(true)
    } else {
      document.exitFullscreen()
      setIsFullscreen(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button className="w-full bg-gradient-to-r from-primary to-secondary hover:from-primary/90 hover:to-secondary/90">
          <Waves className="w-4 h-4 mr-2" />
          Launch 3D Simulator
        </Button>
      </DialogTrigger>

      <DialogContent
        className="fixed p-0 m-0 border-0 shadow-none w-screen h-screen max-w-none max-h-none rounded-none"
      >
        <DialogHeader className="sr-only">
          <DialogTitle>Sedimentation Digital Twin 3D Simulator</DialogTitle>
        </DialogHeader>

        {/* Fullscreen button overlay */}
        <button
          onClick={toggleFullscreen}
          className="absolute top-4 right-4 z-50 bg-black/60 text-white px-3 py-2 rounded-md hover:bg-black/80 flex items-center gap-2"
        >
          {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
          {isFullscreen ? "Exit Fullscreen" : "Fullscreen"}
        </button>

        {/* The simulation */}
        <iframe
          ref={iframeRef}
          src="/simulations/sedimentation.html"
          title="Sedimentation Digital Twin Simulator"
          className="w-full h-full border-0"
          allow="fullscreen"
          sandbox="allow-same-origin allow-scripts allow-pointer-lock allow-popups allowfullscreen"
        />
      </DialogContent>
    </Dialog>
  )
}