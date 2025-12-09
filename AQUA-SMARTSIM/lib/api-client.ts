// lib/api-client.ts

const API_BASE_URL = "http://localhost:8000"; // Ensure your backend is running here

// Helper to get the token safely from client-side storage
function getAuthToken(): string | null {
  if (typeof window !== "undefined") {
    return localStorage.getItem("access_token");
  }
  return null;
}

// --- AUTHENTICATION ---

export async function loginUser(credentials: any) {
  // FastAPI OAuth2PasswordRequestForm expects form-data, not JSON
  const formData = new URLSearchParams();
  formData.append("username", credentials.username);
  formData.append("password", credentials.password);

  try {
    const response = await fetch(`${API_BASE_URL}/token`, {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: formData,
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.detail || "Login failed");
    }

    return await response.json();
  } catch (error) {
    console.error("Login Error:", error);
    throw error;
  }
}

export async function registerUser(userData: any) {
  try {
    const response = await fetch(`${API_BASE_URL}/register`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(userData),
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.detail || "Registration failed");
    }

    return await response.json();
  } catch (error) {
    console.error("Registration Error:", error);
    throw error;
  }
}

// --- SIMULATIONS ---

export async function validateStage(stage: "primary" | "secondary" | "tertiary", data: any) {
  const token = getAuthToken();
  
  if (!token) {
    throw new Error("Unauthorized: Please log in to run simulations.");
  }

  try {
    const response = await fetch(`${API_BASE_URL}/api/${stage}/validate`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${token}`, // Attach token for protected route
      },
      body: JSON.stringify(data),
    });

    if (response.status === 401) {
      throw new Error("Session expired. Please login again.");
    }

    if (!response.ok) {
      throw new Error(`API call failed: ${response.statusText}`);
    }

    return await response.json();
  } catch (error) {
    console.error("Validation Error:", error);
    throw error;
  }
}

export async function fetchSimulationHistory() {
  const token = getAuthToken();
  if (!token) return [];

  try {
    const response = await fetch(`${API_BASE_URL}/api/history`, {
      method: "GET",
      headers: {
        "Authorization": `Bearer ${token}`,
      },
    });

    if (response.ok) {
      const result = await response.json();
      return result.data || [];
    }
    return [];
  } catch (error) {
    console.error("History Fetch Error:", error);
    return [];
  }
}

// --- OPTIMIZATION FUNCTION ---

// Optional: helper types
type StageKey = "primary" | "secondary" | "tertiary";
type OptimizationMode = "balanced" | "energy" | "efficiency";

export async function runOptimization(
  stage: StageKey,
  currentConfig: any,
  mode: OptimizationMode = "balanced"
) {
  const token = getAuthToken();
  
  if (!token) {
    throw new Error("Unauthorized: Please log in to run optimization.");
  }

  try {
    const response = await fetch(`${API_BASE_URL}/api/${stage}/optimize`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${token}`,
      },
      body: JSON.stringify({
        // This shape matches OptimizationRequest in main.py
        current_config: currentConfig,
        mode,
        n_samples: 80,
        top_k: 3,
      }),
    });

    if (response.status === 401) {
      throw new Error("Session expired. Please login again.");
    }

    if (!response.ok) {
      throw new Error(`Optimization failed: ${response.statusText}`);
    }

    return await response.json();
  } catch (error) {
    console.error("Optimization Error:", error);
    throw error;
  }
}

// --- AUTO-GENERATE PRIMARY CONFIG (Automatic Mode) ---

type PrimaryInfluentPayload = {
  pH: number;
  TDS: number;
  BOD: number;
  COD: number;
  turbidity: number;
  nitrates: number;
  hardness: number;
};

export async function autoGeneratePrimary(influent: PrimaryInfluentPayload) {
  const token = getAuthToken();

  if (!token) {
    throw new Error("Unauthorized: Please log in to run optimization.");
  }

  try {
    const response = await fetch(`${API_BASE_URL}/api/primary/auto-generate`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${token}`,
      },
      body: JSON.stringify(influent),
    });

    if (response.status === 401) {
      throw new Error("Session expired. Please login again.");
    }

    if (!response.ok) {
      throw new Error(`Auto-generate primary failed: ${response.statusText}`);
    }

    // Backend returns ValidationResponse: { status, data, message }
    return await response.json();
  } catch (error) {
    console.error("Auto-generate Primary Error:", error);
    throw error;
  }
}

export async function extractPdfData(file: File) {
  const formData = new FormData();
  formData.append("file", file);

  try {
    // PDF extraction is public in backend, so no auth token needed (optional)
    const response = await fetch(`${API_BASE_URL}/api/extract-pdf`, {
      method: "POST",
      body: formData,
    });

    if (!response.ok) {
      throw new Error("Failed to parse PDF");
    }

    return await response.json();
  } catch (error) {
    console.error("PDF Extraction Error:", error);
    throw error;
  }
}