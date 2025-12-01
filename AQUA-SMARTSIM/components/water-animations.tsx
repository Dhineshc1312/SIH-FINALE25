"use client"

import { useEffect, useRef } from "react"

export function WaterDroplets() {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return

    const ctx = canvas.getContext("2d")
    if (!ctx) return

    canvas.width = window.innerWidth
    canvas.height = window.innerHeight

    class Droplet {
      x: number
      y: number
      speed: number
      length: number
      opacity: number

      constructor() {
        this.x = Math.random() * canvas!.width
        this.y = Math.random() * -canvas!.height
        this.speed = Math.random() * 3 + 2
        this.length = Math.random() * 20 + 10
        this.opacity = Math.random() * 0.5 + 0.3
      }

      update() {
        this.y += this.speed
        if (this.y > canvas!.height) {
          this.y = -this.length
          this.x = Math.random() * canvas!.width
        }
      }

      draw() {
        if (!ctx) return
        ctx.beginPath()
        ctx.strokeStyle = `rgba(6, 182, 212, ${this.opacity})`
        ctx.lineWidth = 1
        ctx.moveTo(this.x, this.y)
        ctx.lineTo(this.x, this.y + this.length)
        ctx.stroke()
      }
    }

    const droplets: Droplet[] = []
    for (let i = 0; i < 50; i++) {
      droplets.push(new Droplet())
    }

    function animate() {
      if (!ctx || !canvas) return
      ctx.clearRect(0, 0, canvas.width, canvas.height)
      droplets.forEach((droplet) => {
        droplet.update()
        droplet.draw()
      })
      requestAnimationFrame(animate)
    }

    animate()

    const handleResize = () => {
      canvas.width = window.innerWidth
      canvas.height = window.innerHeight
    }

    window.addEventListener("resize", handleResize)
    return () => window.removeEventListener("resize", handleResize)
  }, [])

  return <canvas ref={canvasRef} className="fixed inset-0 pointer-events-none z-0 opacity-40" />
}

export function FloatingBubbles() {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return

    const ctx = canvas.getContext("2d")
    if (!ctx) return

    canvas.width = window.innerWidth
    canvas.height = window.innerHeight

    class Bubble {
      x: number
      y: number
      radius: number
      speed: number
      opacity: number
      wobble: number

      constructor() {
        this.x = Math.random() * canvas!.width
        this.y = canvas!.height + Math.random() * 100
        this.radius = Math.random() * 4 + 2
        this.speed = Math.random() * 1 + 0.5
        this.opacity = Math.random() * 0.5 + 0.3
        this.wobble = Math.random() * Math.PI * 2
      }

      update() {
        this.y -= this.speed
        this.wobble += 0.05
        this.x += Math.sin(this.wobble) * 0.5

        if (this.y < -this.radius) {
          this.y = canvas!.height + this.radius
          this.x = Math.random() * canvas!.width
        }
      }

      draw() {
        if (!ctx) return
        ctx.beginPath()
        ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2)
        ctx.fillStyle = `rgba(20, 184, 166, ${this.opacity})`
        ctx.fill()
        ctx.strokeStyle = `rgba(6, 182, 212, ${this.opacity * 0.8})`
        ctx.lineWidth = 1
        ctx.stroke()
      }
    }

    const bubbles: Bubble[] = []
    for (let i = 0; i < 30; i++) {
      bubbles.push(new Bubble())
    }

    function animate() {
      if (!ctx || !canvas) return
      ctx.clearRect(0, 0, canvas.width, canvas.height)
      bubbles.forEach((bubble) => {
        bubble.update()
        bubble.draw()
      })
      requestAnimationFrame(animate)
    }

    animate()

    const handleResize = () => {
      canvas.width = window.innerWidth
      canvas.height = window.innerHeight
    }

    window.addEventListener("resize", handleResize)
    return () => window.removeEventListener("resize", handleResize)
  }, [])

  return <canvas ref={canvasRef} className="fixed inset-0 pointer-events-none z-0 opacity-30" />
}

export function WaveBackground() {
  return (
    <div className="fixed inset-0 pointer-events-none z-0 overflow-hidden opacity-20">
      <div className="wave-animation absolute bottom-0 left-0 w-full h-32 bg-gradient-to-t from-primary/30 to-transparent" />
      <div className="wave-animation absolute bottom-0 left-0 w-full h-32 bg-gradient-to-t from-secondary/20 to-transparent animation-delay-1000" />
      <div className="wave-animation absolute bottom-0 left-0 w-full h-32 bg-gradient-to-t from-accent/20 to-transparent animation-delay-2000" />
    </div>
  )
}
