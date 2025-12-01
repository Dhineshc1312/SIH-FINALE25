import { collection, addDoc, query, where, orderBy, limit, getDocs, Timestamp } from "firebase/firestore"
import { db } from "./firebase"

export interface SimulationData {
  userId: string
  stage: "primary" | "biological" | "tertiary"
  processType: string
  parameters: Record<string, number>
  results: {
    efficiency: number
    removalRate: number
    flowRate: number
    energyUsed: number
  }
  timestamp: Date
}

export async function saveSimulationData(data: SimulationData) {
  try {
    console.log("[v0] Saving simulation to Firebase:", data)

    // Store in stage-specific collection: e.g., primary/screening/simulations
    const collectionPath = `${data.stage}/${data.processType}/simulations`

    const docRef = await addDoc(collection(db, collectionPath), {
      userId: data.userId,
      parameters: data.parameters,
      results: data.results,
      timestamp: Timestamp.fromDate(data.timestamp),
    })

    console.log("[v0] Simulation saved successfully with ID:", docRef.id)
    return { success: true, id: docRef.id }
  } catch (error) {
    console.error("[v0] Error saving simulation:", error)
    return { success: false, error }
  }
}

export async function getUserSimulations(userId: string, stageFilter?: string) {
  try {
    console.log("[v0] Fetching simulations for user:", userId)

    const simulations: any[] = []
    const stages = stageFilter ? [stageFilter] : ["primary", "biological", "tertiary"]

    // Query each stage's process collections
    for (const stage of stages) {
      const processTypes =
        stage === "primary"
          ? ["screening", "grit-removal", "sedimentation", "flotation"]
          : stage === "biological"
            ? ["activatedSludge", "biofilter"]
            : ["membraneFiltration", "nutrientRemoval", "uvTreatment", "advancedOxidation"]

      for (const processType of processTypes) {
        const collectionPath = `${stage}/${processType}/simulations`

        try {
          const q = query(
            collection(db, collectionPath),
            where("userId", "==", userId),
            orderBy("timestamp", "desc"),
            limit(50),
          )

          const querySnapshot = await getDocs(q)

          querySnapshot.forEach((doc) => {
            const data = doc.data()
            simulations.push({
              id: doc.id,
              stage,
              processType,
              ...data,
              timestamp: data.timestamp.toDate(),
            })
          })
        } catch (error) {
          // Collection might not exist yet, skip it
          console.log(`[v0] No simulations found for ${collectionPath}`)
        }
      }
    }

    // Sort all simulations by timestamp
    simulations.sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime())

    console.log("[v0] Fetched simulations:", simulations.length)
    return { success: true, data: simulations }
  } catch (error) {
    console.error("[v0] Error fetching simulations:", error)
    return { success: false, error, data: [] }
  }
}

// Get aggregated efficiency data for dashboard
export async function getAggregatedEfficiency(userId: string) {
  try {
    const simulations = await getUserSimulations(userId)

    if (!simulations.success || simulations.data.length === 0) {
      return {
        success: true,
        data: {
          avgEfficiency: 0,
          avgRemovalRate: 0,
          avgFlowRate: 0,
          totalEnergyUsed: 0,
          simulationCount: 0,
        },
      }
    }

    const data = simulations.data
    const avgEfficiency = data.reduce((sum, sim) => sum + sim.results.efficiency, 0) / data.length
    const avgRemovalRate = data.reduce((sum, sim) => sum + sim.results.removalRate, 0) / data.length
    const avgFlowRate = data.reduce((sum, sim) => sum + sim.results.flowRate, 0) / data.length
    const totalEnergyUsed = data.reduce((sum, sim) => sum + sim.results.energyUsed, 0)

    return {
      success: true,
      data: {
        avgEfficiency,
        avgRemovalRate,
        avgFlowRate,
        totalEnergyUsed,
        simulationCount: data.length,
      },
    }
  } catch (error) {
    console.error("[v0] Error calculating aggregated efficiency:", error)
    return { success: false, error }
  }
}
