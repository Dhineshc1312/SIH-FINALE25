// lib/api-client.ts

const API_BASE_URL = 
  (typeof window !== 'undefined' && window.location.hostname !== 'localhost') || process.env.NODE_ENV === 'production'
    ? "" // Use relative path on deployed environment
    : "http://localhost:8000"; // Use absolute path only for local development

// 2. Helper to get the token safely from client-side storage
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
    const response = await fetch(`${API_BASE_URL}/api/token`, {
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
    const response = await fetch(`${API_BASE_URL}/api/register`, {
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

export async function validateStage(stage: 'primary' | 'secondary' | 'tertiary', data: any) {
  const token = getAuthToken();
  
  if (!token) {
    throw new Error("Unauthorized: Please log in to run simulations.");
  }

  try {
    const response = await fetch(`${API_BASE_URL}/api/${stage}/validate`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`, // Attach token for protected route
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
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${token}`,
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

export async function extractPdfData(file: File) {
  const formData = new FormData();
  formData.append('file', file);

  try {
    // PDF extraction is public in backend, so no auth token needed (optional)
    const response = await fetch(`${API_BASE_URL}/api/extract-pdf`, {
      method: 'POST',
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