
# Aqua Smart Sim Platform (SIH_AQUA)

## Overview

Aqua Smart Sim Platform is a comprehensive web application featuring a Next.js frontend and a Python backend. It includes digital twin components for various water treatment systems like tertiary systems, grit removal, and flotation.

## Prerequisites

Before you begin, ensure you have the following installed on your machine:
- **Node.js** (v18 or higher recommended) and **npm** for the frontend.
- **Python** (v3.8 or higher recommended) for the backend.
- **Git** (optional, for version control).

## Project Structure

- `/` (Root): Contains the Next.js frontend application (React, Tailwind CSS, etc.).
- `/backend`: Contains the Python backend application.

---

## 🚀 How to Run the Project Locally

To run the full application, you need to start both the Python backend and the Next.js frontend concurrently.

### 1. Backend Setup & Execution

The backend is located in the `backend` folder and uses Python.

1. **Navigate to the backend directory:**
   ```bash
   cd backend
   ```

2. **Set up a Virtual Environment (Recommended):**
   ```bash
   # Create a virtual environment named 'venv'
   python -m venv venv
   
   # Activate the virtual environment
   # On Windows:
   .\venv\Scripts\activate
   # On macOS/Linux:
   # source venv/bin/activate
   ```

3. **Install Backend Dependencies:**
   ```bash
   pip install -r requirments.txt
   ```
   *(Note: The file is currently named `requirments.txt`)*

4. **Run the Backend Server:**
   ```bash
   python main.py
   ```
   The backend will start running (typically on port 8000 or the port specified in `main.py`).

### 2. Frontend Setup & Execution

The frontend is a Next.js application located in the root directory.

1. **Open a new terminal window/tab** (so the backend keeps running).

2. **Navigate to the root directory** of the project:
   ```bash
   cd /path/to/SIH_AQUA
   # (or simply stay in the root folder if you just opened the project)
   ```

3. **Install Frontend Dependencies:**
   ```bash
   npm install
   ```

4. **Run the Development Server:**
   ```bash
   npm run dev
   ```

5. **View the Application:**
   Open your browser and navigate to [http://localhost:3000](http://localhost:3000). You should see the application running and able to communicate with the local backend.

---

## Deployment

This repository will stay in sync with your deployed chats on [v0.app](https://v0.app).
Any changes you make to your deployed app will be automatically pushed to this repository from [v0.app](https://v0.app).

- **Live Project:** [https://vercel.com/daddygreiz2005-7244s-projects/v0-aquasmartsimplatform](https://vercel.com/daddygreiz2005-7244s-projects/v0-aquasmartsimplatform)
- **Continue building on v0:** [https://v0.app/chat/hnIVNtqEmL0](https://v0.app/chat/hnIVNtqEmL0)
