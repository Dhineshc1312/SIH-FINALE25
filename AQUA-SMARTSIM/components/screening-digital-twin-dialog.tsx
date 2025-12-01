"use client"

import { useState } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Cable as Cube } from "lucide-react"

export function ScreeningDigitalTwinDialog() {
  const [open, setOpen] = useState(false)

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
          src="/simulations/screening.html"
          title="Screening Digital Twin Simulator"
          className="w-full h-full border-0"
          sandbox="allow-scripts allow-same-origin allow-pointer-lock allow-fullscreen"
        />
      </DialogContent>
    </Dialog>
  )
}