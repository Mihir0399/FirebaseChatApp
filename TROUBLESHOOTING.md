# Firebase Chat App Troubleshooting

## Common Issues and Solutions

### 1. "Unsupported field value: undefined" Error

**Problem**: When creating a new account, you get this error in Firestore.

**Solution**: Fixed by ensuring we don't pass `undefined` values to Firestore. Only add optional fields if they have valid values.

### 2. "Permission denied" Error

**Problem**: Firestore operations fail with permission denied even though rules allow authenticated users.

**Possible Causes & Solutions**:

1. **Auth State Not Ready**: 
   - Added delays before Firestore operations
   - Added auth state checking

2. **Firestore Rules Issue**:
   - Verify your rules in Firebase Console:
   ```javascript
   rules_version = '2';
   service cloud.firestore {
     match /databases/{database}/documents {
       // Allow read/write access to all documents for authenticated users
       match /{document=**} {
         allow read, write: if request.auth != null;
       }
     }
   }
   ```

3. **Project Configuration**:
   - Ensure `google-services.json` (Android) and `GoogleService-Info.plist` (iOS) are correctly placed
   - Verify project IDs match in Firebase Console

### 3. Debugging Steps

1. **Check Firebase Initialization**:
   - Look for Firebase initialization logs in console
   - Verify app name and options are correct

2. **Check Authentication State**:
   - Look for auth state change logs
   - Verify user object has `uid` property

3. **Test Firestore Connection**:
   - The app includes a test function that tries to connect to Firestore
   - Check console logs for connection test results

4. **Check Metro/React Native Logs**:
   - Run with `yarn start --reset-cache` to clear cache
   - Check for any module resolution errors

### 4. Setup Verification

1. **Firebase Project Setup**:
   - Enable Authentication (Email/Password)
   - Enable Firestore Database
   - Set appropriate security rules

2. **iOS Setup**:
   - `GoogleService-Info.plist` in `ios/` folder
   - Run `cd ios && pod install` after adding Firebase packages

3. **Android Setup**:
   - `google-services.json` in `android/app/` folder
   - Verify build.gradle configurations

### 5. Build Steps After Changes

```bash
# Clear caches
yarn start --reset-cache

# For iOS
cd ios && pod install && cd ..
yarn ios

# For Android
yarn android
```

### 6. "Cannot read property 'createdAt' of undefined" Error

**Problem**: Error when clicking on a user to start a chat.

**Solution**: Fixed by improving the `createOrGetChat` function to:
- Add proper null checking for chat data
- Handle missing createdAt fields gracefully
- Add better error logging and debugging

### 7. "Chat document exists but has no data" Error

**Problem**: Error when trying to access a chat that was partially created or corrupted.

**Root Cause**: Firestore documents can sometimes be created but not properly populated due to:
- Network interruptions during write operations
- Partial failures in document creation
- Race conditions

**Solutions Applied**:
1. **Auto-recovery**: Detect empty documents and recreate them automatically
2. **Document cleanup**: Delete corrupted documents and create fresh ones
3. **Manual cleanup**: Added a "Cleanup" button in the Users screen for manual cleanup
4. **Better error handling**: Graceful fallback to document recreation

**How to Fix Manually**:
1. Tap the "Cleanup" button in the Users screen
2. This will scan and remove any corrupted chat documents
3. Try creating the chat again

### 7. Console Logs to Watch

- "Firebase initialized: ..." - Confirms Firebase setup
- "Auth state changed: ..." - Shows authentication status
- "Testing Firestore connection..." - Tests database access
- "Setting up users listener for user: ..." - Shows user loading
- "Users snapshot received, docs count: ..." - Shows data fetching
- "Creating/getting chat between: ..." - Shows chat creation process
- "Chat ID: ..." - Shows generated chat ID
- "Chat exists, retrieving..." or "Chat does not exist, creating..." - Shows chat flow
- "New chat created successfully" - Confirms chat creation

### 8. Testing the Chat Feature

1. **Create two accounts** (use different email addresses)
2. **Sign in with first account** - should see user list
3. **Tap on another user** - should navigate to chat screen
4. **Send a message** - should appear in real-time
5. **Sign out and sign in with second account** - should see the message

If you still see errors after following these steps, check the console logs for detailed error information and ensure your Firebase project configuration is correct.
