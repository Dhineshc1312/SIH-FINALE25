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
import { Eye, EyeOff, CheckCircle2 } from "lucide-react"
// Removed useAuth to use direct API client
// import { useAuth } from "@/components/auth-provider"
import { ThemeToggle } from "@/components/theme-toggle"
import { registerUser } from "@/lib/api-client"

export default function SignupPage() {
  const router = useRouter()
  // const { signup } = useAuth() // Using registerUser instead
  const [formData, setFormData] = useState({
    username: "", // Changed from fullName to match backend schema
    email: "",
    password: "",
    confirmPassword: "",
  })
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState("")

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    })
  }

  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault()
    setError("")
    setIsLoading(true)

    // Validation
    if (!formData.username || !formData.email || !formData.password || !formData.confirmPassword) {
      setError("Please fill in all fields")
      setIsLoading(false)
      return
    }

    // Email validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    if (!emailRegex.test(formData.email)) {
      setError("Please enter a valid email address")
      setIsLoading(false)
      return
    }

    // Password validation
    if (formData.password.length < 8) {
      setError("Password must be at least 8 characters long")
      setIsLoading(false)
      return
    }

    if (formData.password !== formData.confirmPassword) {
      setError("Passwords do not match")
      setIsLoading(false)
      return
    }

    try {
      // Call backend registration
      await registerUser({
        username: formData.username,
        email: formData.email,
        password: formData.password
      })

      // On success, redirect to login page so they can get a token
      // (Backend returns 200 OK message, but not the token itself usually)
      alert("Account created successfully! Please sign in.")
      router.push("/login")

    } catch (err: any) {
      console.error(err)
      setError(err.message || "Signup failed. Username might be taken.")
    } finally {
      setIsLoading(false)
    }
  }

  const passwordStrength = (password: string) => {
    if (password.length === 0) return { strength: 0, label: "" }
    if (password.length < 8) return { strength: 1, label: "Weak" }
    if (password.length < 12) return { strength: 2, label: "Medium" }
    return { strength: 3, label: "Strong" }
  }

  const strength = passwordStrength(formData.password)

  return (
    <div className="min-h-screen bg-gradient-to-b from-background via-card/20 to-background relative flex items-center justify-center py-12">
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
          <h2 className="text-3xl font-bold mb-2">Create Account</h2>
          <p className="text-muted-foreground">Join us to start your water treatment simulation journey</p>
        </div>

        {/* Signup Card */}
        <Card className="glass-effect p-8 border-border/50">
          <form onSubmit={handleSignup} className="space-y-5">
            {/* Username Field */}
            <div className="space-y-2">
              <Label htmlFor="username">Username</Label>
              <Input
                id="username"
                name="username"
                type="text"
                placeholder="Choose a unique username"
                value={formData.username}
                onChange={handleChange}
                className="bg-background/50"
                disabled={isLoading}
                suppressHydrationWarning
              />
            </div>

            {/* Email Field */}
            <div className="space-y-2">
              <Label htmlFor="email">Email Address</Label>
              <input
                id="email"
                name="email"
                type="email"
                placeholder="your.email@example.com"
                value={formData.email}
                onChange={handleChange}
                className="bg-background/50"
                disabled={isLoading}
                suppressHydrationWarning
              />
            </div>

            {/* Password Field */}
            <div className="space-y-2">
              <Label htmlFor="password">Password</Label>
              <div className="relative">
                <input
                  id="password"
                  name="password"
                  type={showPassword ? "text" : "password"}
                  placeholder="Create a strong password"
                  value={formData.password}
                  onChange={handleChange}
                  className="bg-background/50 pr-10"
                  disabled={isLoading}
                  suppressHydrationWarning
                  autoComplete="new-password"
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
              {/* Password Strength Indicator */}
              {formData.password && (
                <div className="space-y-1">
                  <div className="flex gap-1">
                    {[1, 2, 3].map((level) => (
                      <div
                        key={level}
                        className={`h-1 flex-1 rounded ${
                          level <= strength.strength
                            ? strength.strength === 1
                              ? "bg-red-500"
                              : strength.strength === 2
                                ? "bg-yellow-500"
                                : "bg-green-500"
                            : "bg-muted"
                        }`}
                      />
                    ))}
                  </div>
                  {strength.label && <p className="text-xs text-muted-foreground">{strength.label} password</p>}
                </div>
              )}
            </div>

            {/* Confirm Password Field */}
            <div className="space-y-2">
              <Label htmlFor="confirmPassword">Confirm Password</Label>
              <div className="relative">
                <input
                  id="confirmPassword"
                  name="confirmPassword"
                  type={showConfirmPassword ? "text" : "password"}
                  placeholder="Re-enter your password"
                  value={formData.confirmPassword}
                  onChange={handleChange}
                  className="bg-background/50 pr-10"
                  disabled={isLoading}
                  suppressHydrationWarning
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
                  disabled={isLoading}
                >
                  {showConfirmPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
              {formData.confirmPassword && formData.password === formData.confirmPassword && (
                <div className="flex items-center gap-1 text-green-500 text-xs">
                  <CheckCircle2 size={14} />
                  <span>Passwords match</span>
                </div>
              )}
            </div>

            {/* Error Message */}
            {error && (
              <div className="text-sm text-destructive bg-destructive/10 border border-destructive/20 rounded-md p-3">
                {error}
              </div>
            )}

            {/* Terms and Conditions */}
            <div className="flex items-start gap-2">
              <input type="checkbox" required className="mt-1 rounded border-border" disabled={isLoading} />
              <label className="text-xs text-muted-foreground">
                I agree to the{" "}
                <Link href="#" className="text-primary hover:underline">
                  Terms of Service
                </Link>{" "}
                and{" "}
                <Link href="#" className="text-primary hover:underline">
                  Privacy Policy
                </Link>
              </label>
            </div>

            {/* Submit Button */}
            <Button type="submit" className="w-full bg-primary hover:bg-primary/90" disabled={isLoading}>
              {isLoading ? "Creating account..." : "Create Account"}
            </Button>
          </form>

          {/* Login Link */}
          <div className="mt-6 text-center">
            <p className="text-sm text-muted-foreground">
              Already have an account?{" "}
              <Link href="/login" className="text-primary hover:underline font-medium">
                Sign in
              </Link>
            </p>
          </div>
        </Card>

        {/* Back to Home */}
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