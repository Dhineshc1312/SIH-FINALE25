"use client"

import { useState } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Waves } from "lucide-react"

export function GritDigitalTwinDialog() {
  const [open, setOpen] = useState(false)

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button className="w-full bg-gradient-to-r from-primary to-secondary hover:from-primary/90 hover:to-secondary/90">
          <Waves className="w-4 h-4 mr-2" />
          Launch 3D Grit Simulator
        </Button>
      </DialogTrigger>

      <DialogContent
        className="max-w-6xl w-full h-[85vh] p-0 overflow-hidden bg-background border border-border/50 rounded-xl"
      >
        <DialogHeader className="sr-only">
          <DialogTitle>AquaSmart Grit Removal Digital Twin 3D Simulator</DialogTitle>
        </DialogHeader>

        <iframe
          src="/simulations/grit.html"
          title="Grit Removal Digital Twin Simulator"
          className="w-full h-full border-0 rounded-xl"
          sandbox="allow-scripts allow-same-origin allow-pointer-lock allow-fullscreen"
          allow="fullscreen"
        />
      </DialogContent>
    </Dialog>
  )
}