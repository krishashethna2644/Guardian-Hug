# Firebase Authentication Integration

## Overview
This document outlines the changes made to integrate Firebase authentication with the GuardianHug React frontend application.

## Changes Made

### 1. Authentication Flow Updates
- **Login Process**: Updated to use Firebase backend API (`/api/users/login`)
- **Registration Process**: Updated to use Firebase backend API (`/api/users/register`)
- **Session Management**: Removed dependency on auth tokens, now uses user ID for API requests

### 2. Session Storage Updates
- Removed `authToken` from session storage
- Added `userEmail` and `userFullName` to session storage
- Updated session validation to not require auth token

### 3. API Configuration Updates
- Updated request interceptor to use `X-User-Id` header instead of `Authorization` header
- Updated response interceptor to clear user session data on 401 errors

### 4. Component Updates
- **LoginPage**: Updated to handle Firebase authentication response format
- **RegisterPage**: Updated to handle Firebase registration response format
- **Navigation**: Added user profile display with name/email and role badge
- **useAuth Hook**: Added user profile data (email, fullName) to authentication state

### 5. Environment Configuration
- Added Firebase configuration variables to `.env` file
- Updated Firebase project ID to match backend configuration

## Firebase Backend Integration

The frontend now communicates with your GuardianHug Web API which handles:
- User registration with Firebase Firestore
- User authentication with password hashing (BCrypt)
- User profile management
- Asset and beneficiary management
- Death proof verification workflow

## Key Features Implemented

### Authentication
- ✅ Login with email/password validation
- ✅ Registration with role selection (Owner/Beneficiary)
- ✅ Session management with user profile data
- ✅ Automatic redirect to appropriate dashboard based on role

### User Session
- ✅ User profile data stored in session (name, email, role)
- ✅ Session persistence across browser refreshes
- ✅ Proper session cleanup on logout

### Dashboard Integration
- ✅ Owner Dashboard with assets and beneficiaries management
- ✅ Beneficiary Dashboard with inheritance verification
- ✅ Admin Dashboard for system management
- ✅ All dashboards fetch data from Firebase via Web API

## Next Steps

1. **Configure Firebase Credentials**: Update the `.env` file with your actual Firebase project credentials
2. **Test Authentication Flow**: Verify login/registration works with your Firebase backend
3. **Test Data Operations**: Ensure CRUD operations work for assets, beneficiaries, etc.
4. **Add Error Handling**: Implement proper error messages for network failures
5. **Add Loading States**: Enhance user experience with loading indicators

## Environment Variables Required

```env
VITE_API_BASE_URL=https://localhost:7171/api
VITE_FIREBASE_API_KEY=your-firebase-api-key
VITE_FIREBASE_AUTH_DOMAIN=guardianhug.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=guardianhug
VITE_FIREBASE_STORAGE_BUCKET=guardianhug.appspot.com
VITE_FIREBASE_MESSAGING_SENDER_ID=123456789
VITE_FIREBASE_APP_ID=your-app-id
```

## API Endpoints Used

- `POST /api/users/login` - User authentication
- `POST /api/users/register` - User registration
- `GET /api/users/{id}/profile` - Get user profile
- `PUT /api/users/{id}/profile` - Update user profile
- `POST /api/users/{id}/2fa` - Toggle 2FA
- `GET /api/assets/owner/{ownerId}` - Get user assets
- `GET /api/beneficiaries/owner/{ownerId}` - Get user beneficiaries
- And more...

The application is now fully integrated with your Firebase backend and ready for testing!