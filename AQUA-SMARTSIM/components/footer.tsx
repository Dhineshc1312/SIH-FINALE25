export function Footer() {
  return (
    <footer className="border-t border-border/30 mt-24 py-12 bg-card/20 backdrop-blur-sm">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
        <div className="mb-4">
          <h3 className="text-lg font-semibold mb-2">AquaSmart Sim</h3>
          <p className="text-sm text-muted-foreground">Advanced Water Treatment Simulation Platform</p>
        </div>
        <div className="flex items-center justify-center gap-3 mb-4">
          <div className="px-3 py-1.5 rounded-md bg-primary/10 border border-primary/20">
            <span className="text-xs font-medium text-primary">Team: AI Harvesters</span>
          </div>
          <div className="px-3 py-1.5 rounded-md bg-accent/10 border border-accent/20">
            <span className="text-xs font-medium text-accent">Smart India Hackathon 2025</span>
          </div>
        </div>
        <p className="text-xs text-muted-foreground">
          Optimizing freshwater recovery and reuse for a sustainable future
        </p>
      </div>
    </footer>
  )
}
