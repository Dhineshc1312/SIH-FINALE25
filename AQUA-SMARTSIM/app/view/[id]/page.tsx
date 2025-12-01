"use client"

import React from 'react'
import { useParams, useRouter } from 'next/navigation'
import { Button } from "@/components/ui/button"
import { ArrowLeft } from "lucide-react"

export default function SimulationViewer() {
  const params = useParams()
  const router = useRouter()
  
  // Handle potential array or undefined params safely
  const id = Array.isArray(params?.id) ? params.id[0] : params?.id as string

  // Mapping IDs to readable titles
  const titles: Record<string, string> = {
    primary: "Primary Treatment Simulation",
    secondary: "Secondary Treatment & Aeration",
    tertiary: "Tertiary Filtration & Disinfection",
    sludge: "Sludge Management",
    main: "Digital Twin Hub" // Fallback if 'main' is passed
  }

  // Determine which HTML file to load. 
  // If you only have 'main.html' right now, you might want to temporarily force it:
  // const src = "/simulations/main.html" 
  const src = `/simulations/${id}.html`

  return (
    <div className="w-screen h-screen relative overflow-hidden bg-slate-950">
      
      {/* Top Navigation Bar (Floating) */}
      <div className="absolute top-0 left-0 w-full h-16 z-50 pointer-events-none flex items-center justify-between px-6 bg-gradient-to-b from-slate-950/90 to-transparent">
        <div className="flex items-center gap-4 pointer-events-auto">
          <Button 
            onClick={() => router.push('/dashboard')} 
            variant="outline"
            size="sm"
            className="border-sky-500/50 text-sky-400 hover:bg-sky-500/10 hover:text-sky-300 bg-slate-900/50 backdrop-blur-md"
          >
            <ArrowLeft className="w-4 h-4 mr-2" /> Back to Hub
          </Button>
          <h1 className="text-xl font-bold text-slate-100 hidden md:block tracking-wide drop-shadow-md">
            {titles[id] || `Process Simulation: ${id}`}
          </h1>
        </div>
      </div>

      {/* The 3D Simulation Iframe */}
      {id ? (
        <iframe 
          src={src}
          title={`Simulation: ${id}`}
          className="w-full h-full border-none block bg-slate-900"
          allowFullScreen
          // Allow scripts and interactions
          sandbox="allow-scripts allow-same-origin allow-forms allow-pointer-lock"
        />
      ) : (
        <div className="flex items-center justify-center h-full text-slate-400 flex-col gap-2">
           <div className="w-8 h-8 border-4 border-slate-700 border-t-sky-500 rounded-full animate-spin"></div>
           <p>Loading Module...</p>
        </div>
      )}
    </div>
  )
}