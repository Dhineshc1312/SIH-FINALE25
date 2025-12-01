"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { Header } from "@/components/header"
import { Card } from "@/components/ui/card"
import { useAuth } from "@/components/auth-provider"
import { Loader2, MousePointerClick } from "lucide-react"
// import { fetchSimulationHistory } from "@/lib/api-client" 

export default function DashboardPage() {
  const { user, isLoading: authLoading } = useAuth()
  const router = useRouter()
  const [iframeLoading, setIframeLoading] = useState(true)

  // 1. Protect Route & Initialize Delay
  useEffect(() => {
    // Route Protection
    if (!authLoading && !user) {
      router.push("/login")
      return; // Stop execution if redirecting
    }

    // Visual Delay for smooth transition (1000ms)
    if (!authLoading && user) {
        const timer = setTimeout(() => setIframeLoading(false), 1000)
        return () => clearTimeout(timer)
    }
  }, [user, authLoading, router])


  // Display global loading state while authenticating
  if (authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-950">
        <Loader2 className="w-8 h-8 animate-spin text-sky-500" />
      </div>
    )
  }

  // Prevent rendering if not authenticated
  if (!user) return null

  return (
    // Outer container: Flex column ensures Header and Main stack correctly
    <div className="min-h-screen bg-slate-950 flex flex-col overflow-hidden">
      <Header />
      
      {/* FULL SCREEN MAIN CONTENT */}
      {/* flex-1 is used for responsiveness, but the iframe itself gets the precise height. */}
      <main className="flex-1 relative w-full overflow-hidden">
        
        {/* Loading Spinner for 3D Scene */}
        {iframeLoading && (
          <div className="absolute inset-0 flex items-center justify-center z-10 bg-slate-900 text-sky-400">
             <div className="flex flex-col items-center gap-4">
               <Loader2 className="w-10 h-10 animate-spin" />
               <p className="animate-pulse text-lg font-medium">Loading Digital Twin Environment...</p>
             </div>
          </div>
        )}

        {/* ⭐️ THE 3D IFRAME - FINAL FIX APPLIED ⭐️ */}
        <iframe 
          src="/simulations/main.html" 
          className={`w-full border-none transition-opacity duration-700 pointer-events-auto ${iframeLoading ? 'opacity-0' : 'opacity-100'}`}
          // CRITICAL FIX: Sets the explicit height to fill the screen below the header (assuming 64px header height)
          style={{ height: 'calc(100vh - 64px)' }} 
          title="Digital Twin Hub"
          allowFullScreen
        />

        {/* Overlay Controls / Info (Bottom Center) */}
        <div className="absolute bottom-8 left-1/2 -translate-x-1/2 pointer-events-none z-20 w-full max-w-md px-4">
          <Card className="glass-effect px-6 py-4 bg-slate-900/80 border-sky-500/30 text-sky-100 backdrop-blur-md shadow-2xl shadow-sky-900/20 text-center">
            <div className="flex items-center justify-center gap-3 mb-1">
               <div className="relative flex h-3 w-3">
                 <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75"></span>
                 <span className="relative inline-flex rounded-full h-3 w-3 bg-green-500"></span>
               </div>
               <span className="font-bold text-lg tracking-wide">LIVE SIMULATION ACTIVE</span>
            </div>
            <p className="text-xs text-slate-400 flex items-center justify-center gap-2 mt-2">
              <MousePointerClick className="w-4 h-4" />
              Drag to Rotate • Scroll to Zoom • Right-Click to Pan
            </p>
          </Card>
        </div>

      </main>
    </div>
  )
}