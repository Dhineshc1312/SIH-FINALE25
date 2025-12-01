"use client"

import type React from "react"

import { useState } from "react"
import { useRouter } from "next/navigation"
import Link from "next/link"
import Image from "next/image"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { WaterDroplets, FloatingBubbles, WaveBackground } from "@/components/water-animations"
import { Eye, EyeOff } from "lucide-react"
import { useAuth } from "@/components/auth-provider" 
import { ThemeToggle } from "@/components/theme-toggle"
import { loginUser } from "@/lib/api-client"

export default function LoginPage() {
  const router = useRouter()
  const { login } = useAuth() 
  const [username, setUsername] = useState("") 
  const [password, setPassword] = useState("")
  const [showPassword, setShowPassword] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState("")

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault()
    setError("")
    setIsLoading(true)

    if (!username || !password) {
      setError("Please enter both username and password")
      setIsLoading(false)
      return
    }

    try {
      const result = await loginUser({ username, password })

      if (result.access_token) {
        login(username, result.access_token)
        // CHANGE: Redirect to Dashboard
        router.push("/dashboard")
      } else {
        setError("Login failed: No access token received")
      }
    } catch (err: any) {
      console.error(err)
      setError(err.message || "Invalid username or password")
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-background via-card/20 to-background relative flex items-center justify-center">
      <WaterDroplets />
      <FloatingBubbles />
      <WaveBackground />

      <div className="absolute top-4 right-4 z-20">
        <ThemeToggle />
      </div>

      <div className="w-full max-w-md px-4 relative z-10">
        {/* Logo and Header */}
        <div className="text-center mb-8 mt-8">
          <Link href="/" className="inline-flex items-center gap-3 mb-3">
            <Image
              src="/images/gemini-generated-image-d0tcrsd0tcrsd0tc-removebg-preview.png"
              alt="AquaSmart Sim Logo"
              width={60}
              height={60}
              className="object-contain"
            />
            <div className="text-left">
              <h1 className="text-2xl font-bold text-foreground">AquaSmart Sim</h1>
              <p className="text-xs text-muted-foreground mt-0.5">Smart India Hackathon 2025</p>
            </div>
          </Link>
          <h2 className="text-3xl font-bold mb-2">Welcome Back</h2>
          <p className="text-muted-foreground">Sign in to access your water treatment simulations</p>
        </div>

        {/* Login Card */}
        <Card className="glass-effect p-8 border-border/50">
          <form onSubmit={handleLogin} className="space-y-6">
            <div className="space-y-2">
              <Label htmlFor="username">Username</Label>
              <Input
                id="username"
                type="text"
                placeholder="Enter your username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className="bg-background/50"
                disabled={isLoading}
                suppressHydrationWarning 
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="password">Password</Label>
              <div className="relative">
                <Input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  placeholder="Enter your password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="bg-background/50 pr-10"
                  disabled={isLoading}
                  suppressHydrationWarning
                />
                 <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
                  disabled={isLoading}
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>

            {error && (
              <div className="text-sm text-destructive bg-destructive/10 border border-destructive/20 rounded-md p-3">
                {error}
              </div>
            )}

            <div className="flex items-center justify-between">
              <label className="flex items-center gap-2 text-sm cursor-pointer">
                <input type="checkbox" className="rounded border-border" />
                <span className="text-muted-foreground">Remember me</span>
              </label>
              <Link href="#" className="text-sm text-primary hover:underline">
                Forgot password?
              </Link>
            </div>

            <Button 
              type="submit" 
              className="w-full bg-primary hover:bg-primary/90" 
              disabled={isLoading}
              suppressHydrationWarning
            >
              {isLoading ? "Signing in..." : "Sign In"}
            </Button>
          </form>

          <div className="mt-6 text-center">
            <p className="text-sm text-muted-foreground">
              Don't have an account?{" "}
              <Link href="/signup" className="text-primary hover:underline font-medium">
                Sign up for free
              </Link>
            </p>
          </div>
        </Card>

        <div className="mt-6">
          <Card className="glass-effect border-border/50 p-4 text-center bg-card/30">
            <Link
              href="/"
              className="text-sm text-muted-foreground hover:text-foreground transition-colors inline-flex items-center gap-2"
            >
              <span>←</span>
              <span>Back to Home</span>
            </Link>
          </Card>
        </div>
      </div>
    </div>
  )
}