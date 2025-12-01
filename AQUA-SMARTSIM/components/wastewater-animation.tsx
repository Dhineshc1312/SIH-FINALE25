"use client"

import { useEffect, useRef } from "react"
import { Card } from "@/components/ui/card"

interface WastewaterAnimationProps {
  type: "screening" | "sedimentation" | "biological" | "filtration"
  title: string
}

export function WastewaterAnimation({ type, title }: WastewaterAnimationProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return

    const ctx = canvas.getContext("2d")
    if (!ctx) return

    canvas.width = canvas.offsetWidth
    canvas.height = canvas.offsetHeight

    let animationFrameId: number

    // Particle system for water treatment visualization
    class Particle {
      x: number
      y: number
      size: number
      speedX: number
      speedY: number
      color: string

      constructor() {
        this.x = Math.random() * canvas.width
        this.y = Math.random() * canvas.height
        this.size = Math.random() * 3 + 1
        this.speedX = Math.random() * 2 - 1
        this.speedY = Math.random() * 2 - 1
        this.color = `rgba(6, 182, 212, ${Math.random() * 0.5 + 0.3})`
      }

      update() {
        this.x += this.speedX
        this.y += this.speedY

        // Wrap around edges
        if (this.x > canvas.width) this.x = 0
        if (this.x < 0) this.x = canvas.width
        if (this.y > canvas.height) this.y = 0
        if (this.y < 0) this.y = canvas.height
      }

      draw() {
        if (!ctx) return
        ctx.fillStyle = this.color
        ctx.beginPath()
        ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2)
        ctx.fill()
      }
    }

    // Create particles based on treatment type
    const particleCount = type === "biological" ? 100 : 50
    const particles: Particle[] = []

    for (let i = 0; i < particleCount; i++) {
      particles.push(new Particle())
    }

    function animate() {
      if (!ctx || !canvas) return

      ctx.clearRect(0, 0, canvas.width, canvas.height)

      // Draw treatment-specific visualization
      if (type === "screening") {
        // Draw vertical bars for screening
        ctx.strokeStyle = "rgba(6, 182, 212, 0.3)"
        ctx.lineWidth = 2
        for (let i = 0; i < 10; i++) {
          const x = (i / 10) * canvas.width
          ctx.beginPath()
          ctx.moveTo(x, 0)
          ctx.lineTo(x, canvas.height)
          ctx.stroke()
        }
      } else if (type === "sedimentation") {
        // Draw settling gradient
        const gradient = ctx.createLinearGradient(0, 0, 0, canvas.height)
        gradient.addColorStop(0, "rgba(6, 182, 212, 0.1)")
        gradient.addColorStop(1, "rgba(6, 182, 212, 0.4)")
        ctx.fillStyle = gradient
        ctx.fillRect(0, 0, canvas.width, canvas.height)
      } else if (type === "biological") {
        // Draw interconnected network for biological process
        ctx.strokeStyle = "rgba(34, 197, 94, 0.2)"
        ctx.lineWidth = 1
        particles.forEach((p1, i) => {
          particles.slice(i + 1).forEach((p2) => {
            const dx = p1.x - p2.x
            const dy = p1.y - p2.y
            const distance = Math.sqrt(dx * dx + dy * dy)
            if (distance < 80) {
              ctx.beginPath()
              ctx.moveTo(p1.x, p1.y)
              ctx.lineTo(p2.x, p2.y)
              ctx.stroke()
            }
          })
        })
      } else if (type === "filtration") {
        // Draw membrane grid pattern
        ctx.strokeStyle = "rgba(6, 182, 212, 0.2)"
        ctx.lineWidth = 1
        const gridSize = 30
        for (let x = 0; x < canvas.width; x += gridSize) {
          for (let y = 0; y < canvas.height; y += gridSize) {
            ctx.strokeRect(x, y, gridSize, gridSize)
          }
        }
      }

      // Update and draw particles
      particles.forEach((particle) => {
        particle.update()
        particle.draw()
      })

      animationFrameId = requestAnimationFrame(animate)
    }

    animate()

    return () => {
      cancelAnimationFrame(animationFrameId)
    }
  }, [type])

  return (
    <Card className="glass-effect border-border/50 overflow-hidden">
      <div className="p-4 border-b border-border/30">
        <h3 className="font-semibold text-foreground">{title}</h3>
      </div>
      <div className="relative" style={{ height: "300px" }}>
        <canvas ref={canvasRef} className="w-full h-full" style={{ background: "transparent" }} />
      </div>
    </Card>
  )
}
