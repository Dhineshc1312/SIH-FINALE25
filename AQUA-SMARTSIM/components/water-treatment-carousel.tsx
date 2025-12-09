"use client"

import { useState, useEffect } from "react"
import { motion, AnimatePresence } from "framer-motion"
import { ChevronLeft, ChevronRight } from "lucide-react"

const treatmentStages = [
  {
    image: "/wastewater-treatment-plant-aerial-view-with-multip.jpg",
    title: "Primary Treatment",
    description: "Initial screening and sedimentation removes large particles and solids",
  },
  {
    image: "/biological-treatment-tanks-with-aeration-system-bu.jpg",
    title: "Biological Treatment",
    description: "Microorganisms break down organic matter and nutrients",
  },
  {
    image: "/membrane-filtration-system-with-clean-water-flowin.jpg",
    title: "Tertiary Treatment",
    description: "Advanced filtration removes remaining contaminants",
  },
  {
    image: "/crystal-clear-treated-water-for-agricultural-irrig.jpg",
    title: "Reuse Application",
    description: "Clean water ready for agriculture, industry, and potable use",
  },
]

export function WaterTreatmentCarousel() {
  const [currentIndex, setCurrentIndex] = useState(0)

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentIndex((prev) => (prev + 1) % treatmentStages.length)
    }, 4000)
    return () => clearInterval(timer)
  }, [])

  const goToPrevious = () => {
    setCurrentIndex((prev) => (prev - 1 + treatmentStages.length) % treatmentStages.length)
  }

  const goToNext = () => {
    setCurrentIndex((prev) => (prev + 1) % treatmentStages.length)
  }

  return (
    <div className="relative w-full h-full group">
      <AnimatePresence mode="wait">
        <motion.div
          key={currentIndex}
          initial={{ opacity: 0, scale: 1.1 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.95 }}
          transition={{ duration: 0.7, ease: "easeInOut" }}
          className="relative w-full h-full rounded-3xl overflow-hidden"
        >
          <img
            // Assuming this path is correctly served from the public directory
            src={treatmentStages[currentIndex].image || "/placeholder.svg"}
            alt={treatmentStages[currentIndex].title}
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/40 to-transparent" />

          <div className="absolute bottom-0 left-0 right-0 p-8 text-white">
            <motion.div initial={{ y: 20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.3 }}>
              <div className="text-sm font-medium text-cyan-400 mb-2">
                Stage {currentIndex + 1} of {treatmentStages.length}
              </div>
              <h3 className="text-3xl font-bold mb-2">{treatmentStages[currentIndex].title}</h3>
              <p className="text-lg text-gray-300">{treatmentStages[currentIndex].description}</p>
            </motion.div>
          </div>
        </motion.div>
      </AnimatePresence>

      <button
        onClick={goToPrevious}
        className="absolute left-4 top-1/2 -translate-y-1/2 bg-white/10 backdrop-blur-md hover:bg-white/20 text-white p-3 rounded-full opacity-0 group-hover:opacity-100 transition-all duration-300 hover:scale-110"
        aria-label="Previous stage"
      >
        <ChevronLeft className="h-6 w-6" />
      </button>
      <button
        onClick={goToNext}
        className="absolute right-4 top-1/2 -translate-y-1/2 bg-white/10 backdrop-blur-md hover:bg-white/20 text-white p-3 rounded-full opacity-0 group-hover:opacity-100 transition-all duration-300 hover:scale-110"
        aria-label="Next stage"
      >
        <ChevronRight className="h-6 w-6" />
      </button>

      <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex gap-2">
        {treatmentStages.map((_, index) => (
          <button
            key={index}
            onClick={() => setCurrentIndex(index)}
            className={`h-2 rounded-full transition-all duration-300 ${
              index === currentIndex ? "w-8 bg-cyan-400" : "w-2 bg-white/40 hover:bg-white/60"
            }`}
            aria-label={`Go to stage ${index + 1}`}
          />
        ))}
      </div>
    </div>
  )
}