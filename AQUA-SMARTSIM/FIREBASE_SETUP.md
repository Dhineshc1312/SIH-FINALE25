# Firebase Integration Setup Guide

## Overview
AquaSmart Sim uses Firebase for authentication and data storage. All user accounts and simulation data are stored in Firestore.

## Firebase Configuration
The app is connected to your Firebase project: **ai-harvesters**

## Database Structure

### 1. Users Collection
When users sign up, their data is stored in:
\`\`\`
users/{userId}
├── uid: string
├── fullName: string
├── email: string
└── createdAt: number
\`\`\`

### 2. Simulation Collections
Simulations are organized by treatment stage and process type:

**Primary Treatment:**
\`\`\`
primary/screening/simulations/{simulationId}
primary/gritRemoval/simulations/{simulationId}
primary/sedimentation/simulations/{simulationId}
primary/flotation/simulations/{simulationId}
\`\`\`

**Biological Treatment:**
\`\`\`
biological/activatedSludge/simulations/{simulationId}
biological/trickling/simulations/{simulationId}
biological/mbr/simulations/{simulationId}
\`\`\`

**Tertiary Treatment:**
\`\`\`
tertiary/filtration/simulations/{simulationId}
tertiary/nutrientRemoval/simulations/{simulationId}
tertiary/uv/simulations/{simulationId}
tertiary/advancedOxidation/simulations/{simulationId}
\`\`\`

Each simulation document contains:
\`\`\`javascript
{
  userId: string,           // User who ran the simulation
  parameters: {             // Input parameters (varies by process)
    parameterName: number,
    ...
  },
  results: {
    efficiency: number,     // Percentage
    removalRate: number,    // Percentage
    flowRate: number,       // m³/h
    energyUsed: number      // kW
  },
  timestamp: Timestamp      // When simulation was run
}
\`\`\`

## Required Firestore Security Rules

To allow the app to read and write data, you need to set up security rules in Firebase Console:

1. Go to Firebase Console: https://console.firebase.google.com
2. Select your project: **ai-harvesters**
3. Go to Firestore Database > Rules
4. Replace the rules with:

\`\`\`javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    
    // Users can read and write their own user document
    match /users/{userId} {
      allow read: if request.auth != null && request.auth.uid == userId;
      allow write: if request.auth != null && request.auth.uid == userId;
    }
    
    // Primary treatment simulations
    match /primary/{processType}/simulations/{simulationId} {
      allow read: if request.auth != null;
      allow create: if request.auth != null && request.resource.data.userId == request.auth.uid;
      allow update, delete: if request.auth != null && resource.data.userId == request.auth.uid;
    }
    
    // Biological treatment simulations
    match /biological/{processType}/simulations/{simulationId} {
      allow read: if request.auth != null;
      allow create: if request.auth != null && request.resource.data.userId == request.auth.uid;
      allow update, delete: if request.auth != null && resource.data.userId == request.auth.uid;
    }
    
    // Tertiary treatment simulations
    match /tertiary/{processType}/simulations/{simulationId} {
      allow read: if request.auth != null;
      allow create: if request.auth != null && request.resource.data.userId == request.auth.uid;
      allow update, delete: if request.auth != null && resource.data.userId == request.auth.uid;
    }
  }
}
\`\`\`

5. Click "Publish" to apply the rules

## Authentication Setup

Firebase Authentication is already configured with Email/Password sign-in.

To enable it:
1. Go to Firebase Console > Authentication
2. Click "Get Started" if not already enabled
3. Go to "Sign-in method" tab
4. Enable "Email/Password" provider
5. Save

## Testing the Integration

### 1. Sign Up Flow
- Navigate to `/signup`
- Create an account with email and password
- Check Firebase Console > Authentication to see the new user
- Check Firestore > users collection to see user document

### 2. Simulation Flow
- Log in to the app
- Navigate to Primary Treatment (or any treatment stage)
- Adjust parameters and click "Run Simulation"
- Check Firestore to see the simulation document created
- Check browser console for `[v0]` log messages

### 3. Dashboard View
- Navigate to Digital Twin Dashboard
- Should display aggregated data from all your simulations
- Recent simulation history table should show your runs
- If no data appears, check browser console for errors

## Troubleshooting

### Nothing is being stored in Firestore

**Check these:**
1. **Firestore Security Rules** - Most common issue! Make sure rules are set correctly
2. **Authentication Status** - User must be logged in
3. **Browser Console** - Look for `[v0]` log messages showing Firebase operations
4. **Firebase Console** - Check if collections are being created
5. **Network Tab** - Check if requests to Firestore are being made

### User can't sign up

**Check:**
1. Email/Password authentication is enabled in Firebase Console
2. Browser console for specific error messages
3. Email format is valid
4. Password is at least 6 characters (Firebase minimum)

### Simulations not appearing in dashboard

**Check:**
1. User is logged in
2. Simulations were run after login
3. Browser console for errors in data fetching
4. Firestore rules allow reading simulation documents

## Console Log Messages

The app uses `[v0]` prefixed console logs for debugging:
- `[v0] Saving simulation to Firebase:` - When simulation is being saved
- `[v0] Simulation saved successfully with ID:` - Successful save
- `[v0] Error saving simulation:` - Save failed
- `[v0] Fetching simulations for user:` - When dashboard loads data
- `[v0] Fetched simulations:` - Successfully retrieved data

## Demo Account

For testing, you can use:
- Email: `demo@aquasmart.com`
- Password: Any password (demo account works with any password)

## Support

If data is still not being saved:
1. Open browser DevTools (F12)
2. Go to Console tab
3. Look for `[v0]` messages
4. Check for any error messages
5. Verify in Firebase Console > Firestore that collections are being created
