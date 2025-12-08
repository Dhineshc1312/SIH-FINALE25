"use client"

import Link from "next/link"
import { ThemeToggle } from "@/components/theme-toggle"
import { Button } from "@/components/ui/button"
import { useAuth } from "@/components/auth-provider"
import Image from "next/image"
import { LogOut, User } from "lucide-react"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"

export function Header() {
  const { user, logout } = useAuth()

  return (
    <header className="sticky top-0 z-50 border-b border-border bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <div className="container flex h-16 max-w-screen-2xl items-center justify-between px-4 md:px-6">
        <Link href="/" className="flex items-center gap-2 font-semibold text-lg">
          <Image
            src="/images/gemini-generated-image-d0tcrsd0tcrsd0tc-removebg-preview.png"
            alt="AquaSmart Sim Logo"
            width={40}
            height={40}
            className="object-contain"
          />
          <span className="bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent">AquaSmart Sim</span>
        </Link>

        <nav className="hidden md:flex items-center gap-6">
          <Link href="/" className="text-sm font-medium hover:text-primary transition-colors">
            Home
          </Link>
          <Link href="/dashboard" className="text-sm font-medium hover:text-primary transition-colors">
            Digital Twin
          </Link>
          <Link href="/dashboard-overview" className="text-sm font-medium hover:text-primary transition-colors">
            Dashboard
          </Link>
          <Link href="/primary-treatment" className="text-sm font-medium hover:text-primary transition-colors">
            Primary
          </Link>
          <Link href="/biological-process" className="text-sm font-medium hover:text-primary transition-colors">
            Secondary
          </Link>
          <Link href="/tertiary-systems" className="text-sm font-medium hover:text-primary transition-colors">
            Tertiary
          </Link>
          <Link href="/environmental-impact" className="text-sm font-medium hover:text-primary transition-colors">
            Environment
          </Link>
          <Link href="/ai-optimizer" className="text-sm font-medium hover:text-primary transition-colors">
            AI Optimizer
          </Link>
          <Link href="/sludge" className="text-sm font-medium hover:text-primary transition-colors">
            Sludge
          </Link>
        </nav>

        <div className="flex items-center gap-3">
          {/* Check if user is present to determine auth state */}
          {user ? (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" size="icon" className="rounded-full bg-transparent">
                  <User size={18} />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56">
                <DropdownMenuLabel>My Account</DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem disabled className="cursor-default">
                  <User size={14} className="mr-2" />
                  <span className="text-xs">{user.username}</span>
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={logout} className="text-destructive focus:text-destructive cursor-pointer">
                  <LogOut size={14} className="mr-2" />
                  Logout
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          ) : (
            <Link href="/login">
              <Button variant="outline" size="sm">
                Login
              </Button>
            </Link>
          )}
          <ThemeToggle />
        </div>
      </div>
    </header>
  )
}