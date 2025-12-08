"use client"

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Droplet, Flame, Leaf, Recycle, Zap, Wind, ArrowLeft } from "lucide-react"
import Image from "next/image"
import Link from "next/link"
import { Header } from "@/components/header"

export default function SludgePage() {
  return (
    <div className="min-h-screen bg-background">
      <Header />

      <div className="container max-w-7xl mx-auto px-4 py-8 space-y-8">
        {/* Header */}
        <div className="text-center space-y-4">
          <h1 className="text-4xl font-bold bg-gradient-to-r from-green-600 to-green-600 bg-clip-text text-transparent">
            Sludge Management & Treatment
          </h1>
          <p className="text-muted-foreground max-w-2xl mx-auto">
            Comprehensive solutions for sustainable sludge processing and resource recovery from wastewater treatment
          </p>
        </div>

        {/* Process 1: Anaerobic Digestion */}
        <Card className="overflow-hidden border-green-200 dark:border-green-900">
          <CardHeader className="bg-gradient-to-r from-green-50 to-emerald-50 dark:from-green-950 dark:to-emerald-950">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-amber-600 text-white">
                <Zap className="h-6 w-6" />
              </div>
              <div>
                <CardTitle className="text-2xl">1. Anaerobic Digestion (Biogas Production)</CardTitle>
                <CardDescription>Converts organic matter into renewable biogas energy</CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent className="p-6 space-y-4">
            <div className="grid md:grid-cols-2 gap-6">
              <div className="space-y-4">
                <h3 className="font-semibold text-lg flex items-center gap-2">
                  <Recycle className="h-5 w-5 text-amber-600" />
                  Process Overview
                </h3>
                <p className="text-muted-foreground">
                  Anaerobic digestion breaks down organic matter in the absence of oxygen, producing biogas (methane and
                  CO2) and stabilized digestate. This process reduces sludge volume by 40-60% while generating renewable
                  energy.
                </p>
                <div className="space-y-2">
                  <Badge variant="outline" className="mr-2">
                    Biogas Production: 15-20 m³/ton
                  </Badge>
                  <Badge variant="outline" className="mr-2">
                    Methane Content: 60-70%
                  </Badge>
                  <Badge variant="outline">Retention Time: 15-30 days</Badge>
                </div>
              </div>
              <div className="bg-muted rounded-lg p-4 flex items-center justify-center">
                <Image
                  src="/anaerobic-digestion-biogas-tank-flowchart.jpg"
                  alt="Anaerobic Digestion Process"
                  width={400}
                  height={300}
                  className="rounded-lg"
                />
              </div>
            </div>
            <div className="border-t pt-4">
              <h4 className="font-semibold mb-3">Process Flow</h4>
              <div className="flex items-center gap-2 overflow-x-auto pb-2">
                <Badge className="bg-green-600">Sludge Input</Badge>
                <span>→</span>
                <Badge className="bg-green-600">Pre-treatment</Badge>
                <span>→</span>
                <Badge className="bg-green-600">Digester Tank</Badge>
                <span>→</span>
                <Badge className="bg-green-600">Gas Collection</Badge>
                <span>→</span>
                <Badge className="bg-green-600">Biogas Output</Badge>
                <span>+</span>
                <Badge className="bg-green-600">Digestate</Badge>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Process 2: Composting */}
        <Card className="overflow-hidden border-green-200 dark:border-green-900">
          <CardHeader className="bg-gradient-to-r from-green-50 to-emerald-50 dark:from-green-950 dark:to-emerald-950">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-green-600 text-white">
                <Leaf className="h-6 w-6" />
              </div>
              <div>
                <CardTitle className="text-2xl">2. Composting + Co-composting</CardTitle>
                <CardDescription>Aerobic decomposition for nutrient-rich soil amendment</CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent className="p-6 space-y-4">
            <div className="grid md:grid-cols-2 gap-6">
              <div className="space-y-4">
                <h3 className="font-semibold text-lg flex items-center gap-2">
                  <Wind className="h-5 w-5 text-green-600" />
                  Process Overview
                </h3>
                <p className="text-muted-foreground">
                  Composting uses aerobic microorganisms to decompose organic sludge. Co-composting mixes sludge with
                  bulking agents (sawdust, straw) to optimize C:N ratio and improve aeration. Results in stable,
                  pathogen-free compost.
                </p>
                <div className="space-y-2">
                  <Badge variant="outline" className="mr-2">
                    Temperature: 55-65°C
                  </Badge>
                  <Badge variant="outline" className="mr-2">
                    Duration: 3-6 weeks
                  </Badge>
                  <Badge variant="outline">Volume Reduction: 50-70%</Badge>
                </div>
              </div>
              <div className="bg-muted rounded-lg p-4 flex items-center justify-center">
                <Image
                  src="/composting-windrow-piles-organic-waste.jpg"
                  alt="Composting Process"
                  width={400}
                  height={300}
                  className="rounded-lg"
                />
              </div>
            </div>
            <div className="border-t pt-4">
              <h4 className="font-semibold mb-3">Process Flow</h4>
              <div className="flex items-center gap-2 overflow-x-auto pb-2">
                <Badge className="bg-green-600">Dewatered Sludge</Badge>
                <span>→</span>
                <Badge className="bg-green-600">Mix with Bulking Agent</Badge>
                <span>→</span>
                <Badge className="bg-green-600">Windrow/Aerated Pile</Badge>
                <span>→</span>
                <Badge className="bg-green-600">Turning & Monitoring</Badge>
                <span>→</span>
                <Badge className="bg-green-600">Curing</Badge>
                <span>→</span>
                <Badge className="bg-green-600">Mature Compost</Badge>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Process 3: Vermicomposting */}
        <Card className="overflow-hidden border-lime-200 dark:border-lime-900">
          <CardHeader className="bg-gradient-to-r from-lime-50 to-green-50 dark:from-lime-950 dark:to-green-950">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-lime-600 text-white">
                <Droplet className="h-6 w-6" />
              </div>
              <div>
                <CardTitle className="text-2xl">3. Vermicomposting (Earthworms)</CardTitle>
                <CardDescription>Biological conversion using earthworms for premium vermicompost</CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent className="p-6 space-y-4">
            <div className="grid md:grid-cols-2 gap-6">
              <div className="space-y-4">
                <h3 className="font-semibold text-lg flex items-center gap-2">
                  <Leaf className="h-5 w-5 text-lime-600" />
                  Process Overview
                </h3>
                <p className="text-muted-foreground">
                  Vermicomposting uses earthworms (typically Eisenia fetida) to break down organic sludge into
                  high-quality vermicompost rich in nutrients and beneficial microorganisms. Produces superior soil
                  amendment with enhanced plant growth properties.
                </p>
                <div className="space-y-2">
                  <Badge variant="outline" className="mr-2">
                    Worm Species: Eisenia fetida
                  </Badge>
                  <Badge variant="outline" className="mr-2">
                    Duration: 45-60 days
                  </Badge>
                  <Badge variant="outline">NPK Content: High</Badge>
                </div>
              </div>
              <div className="bg-muted rounded-lg p-4 flex items-center justify-center">
                <Image
                  src="/vermicomposting-earthworms-composting-beds.jpg"
                  alt="Vermicomposting Process"
                  width={400}
                  height={300}
                  className="rounded-lg"
                />
              </div>
            </div>
            <div className="border-t pt-4">
              <h4 className="font-semibold mb-3">Process Flow</h4>
              <div className="flex items-center gap-2 overflow-x-auto pb-2">
                <Badge className="bg-lime-600">Pre-composted Sludge</Badge>
                <span>→</span>
                <Badge className="bg-lime-600">Vermicomposting Beds</Badge>
                <span>→</span>
                <Badge className="bg-lime-600">Earthworm Inoculation</Badge>
                <span>→</span>
                <Badge className="bg-lime-600">Decomposition (45-60d)</Badge>
                <span>→</span>
                <Badge className="bg-lime-600">Worm Separation</Badge>
                <span>→</span>
                <Badge className="bg-lime-600">Vermicompost</Badge>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Process 4: Incineration */}
        <Card className="overflow-hidden border-green-200 dark:border-green-900">
          <CardHeader className="bg-gradient-to-r from-green-50 to-green-50 dark:from-green-950 dark:to-green-950">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-red-600 text-white">
                <Flame className="h-6 w-6" />
              </div>
              <div>
                <CardTitle className="text-2xl">4. Incineration</CardTitle>
                <CardDescription>Thermal treatment for maximum volume reduction and energy recovery</CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent className="p-6 space-y-4">
            <div className="grid md:grid-cols-2 gap-6">
              <div className="space-y-4">
                <h3 className="font-semibold text-lg flex items-center gap-2">
                  <Flame className="h-5 w-5 text-green-600" />
                  Process Overview
                </h3>
                <p className="text-muted-foreground">
                  Incineration combusts dried sludge at high temperatures (850-1000°C), reducing volume by up to 90%.
                  Heat recovery systems can generate electricity or district heating. Ash residue requires proper
                  disposal or can be used in construction materials.
                </p>
                <div className="space-y-2">
                  <Badge variant="outline" className="mr-2">
                    Temperature: 850-1000°C
                  </Badge>
                  <Badge variant="outline" className="mr-2">
                    Volume Reduction: 85-95%
                  </Badge>
                  <Badge variant="outline">Energy Recovery: Possible</Badge>
                </div>
              </div>
              <div className="bg-muted rounded-lg p-4 flex items-center justify-center">
                <Image
                  src="/waste-incineration-furnace-thermal-treatment.jpg"
                  alt="Incineration Process"
                  width={400}
                  height={300}
                  className="rounded-lg"
                />
              </div>
            </div>
            <div className="border-t pt-4">
              <h4 className="font-semibold mb-3">Process Flow</h4>
              <div className="flex items-center gap-2 overflow-x-auto pb-2">
                <Badge className="bg-green-600">Dried Sludge</Badge>
                <span>→</span>
                <Badge className="bg-green-600">Pre-heating</Badge>
                <span>→</span>
                <Badge className="bg-green-600">Combustion Chamber</Badge>
                <span>→</span>
                <Badge className="bg-green-600">Heat Recovery</Badge>
                <span>→</span>
                <Badge className="bg-green-600">Flue Gas Treatment</Badge>
                <span>→</span>
                <Badge className="bg-green-600">Ash Residue</Badge>
              </div>
            </div>
          </CardContent>
          </Card>

        {/* Comparison Table */}
        

        <div className="flex justify-center pt-6 pb-8">
          <Link href="/primary-treatment">
            <Button size="lg" className="gap-2">
              <ArrowLeft className="h-5 w-5" />
              Back to Primary Treatment
            </Button>
          </Link>
        </div>
      </div>
    </div>
  )
}