# Mobile Setup Guide - EZ KDS

Your EZ KDS app is now configured to run on iOS, Android, and Web using Capacitor!

## What Was Done

1. ✅ Installed Capacitor core packages
2. ✅ Added iOS and Android platforms
3. ✅ Updated Vite config for mobile compatibility
4. ✅ Created build and sync scripts
5. ✅ Built and synced the app successfully

## Development Workflow

### For Web Development (Unchanged)
```bash
npm run dev
```
Opens at http://localhost:3000 - works exactly as before

### For Mobile Development

#### Build and Sync to Platforms
```bash
npm run build:mobile
```
This builds your React app and syncs it to iOS and Android

#### Open in Xcode (iOS)
```bash
npm run open:ios
```
**Requirements:**
- macOS only
- Xcode installed (from Mac App Store)
- Then hit the "Play" button in Xcode to run on simulator or device

#### Open in Android Studio (Android)
```bash
npm run open:android
```
**Requirements:**
- Android Studio installed
- Android SDK configured
- Then hit the "Run" button to launch on emulator or device

### Quick Sync (After Code Changes)
```bash
npm run sync
```
Syncs web assets to both platforms without rebuilding

## File Structure

```
ezkds/
├── android/          # Android native project
├── ios/              # iOS native project (requires macOS)
├── dist/             # Built web assets (synced to mobile)
├── capacitor.config.ts  # Capacitor configuration
└── src/              # Your React code (unchanged)
```

## Testing on Devices

### iOS Testing
1. Open in Xcode: `npm run open:ios`
2. Select a simulator or connected device
3. Click "Run" (▶️)
4. App launches with full native capabilities

### Android Testing
1. Open in Android Studio: `npm run open:android`
2. Create/start an emulator or connect device
3. Click "Run" (▶️)
4. App launches on device

## Publishing to App Stores

### iOS App Store
1. Open Xcode: `npm run open:ios`
2. Select "Generic iOS Device" as target
3. Product → Archive
4. Upload to App Store Connect
5. Submit for review

**Requirements:**
- Apple Developer Account ($99/year)
- App Store Connect setup
- App icons and screenshots

### Google Play Store
1. Open Android Studio: `npm run open:android`
2. Build → Generate Signed Bundle/APK
3. Upload to Google Play Console
4. Submit for review

**Requirements:**
- Google Play Developer Account ($25 one-time)
- Signing keystore created
- Privacy policy URL

## Web Deployment (Unchanged)

Your web deployment works exactly as before:
```bash
npm run build
npm run preview  # Test production build
```

Deploy `dist/` folder to:
- Vercel
- Netlify
- GitHub Pages
- Any static hosting

## Important Notes

### Backend Connectivity
- Your Square backend URL (Replit) works from mobile devices
- Ensure backend allows CORS from mobile origins
- The app will use the same `BACKEND_URL` in `squareService.ts`

### Environment Variables
- `.env` file works the same way
- Gemini API key is bundled at build time
- Rebuild and sync after changing `.env`

### Plugins & Native Features

If you want to add native capabilities later:

**Camera Access:**
```bash
npm install @capacitor/camera
```

**Push Notifications:**
```bash
npm install @capacitor/push-notifications
```

**Local Storage:**
Already works! LocalStorage is automatically handled by Capacitor

**Sound Notifications:**
Already works! Your existing soundService.ts will work on mobile

## Troubleshooting

### iOS Won't Open
- Ensure you're on macOS
- Install Xcode from App Store
- Run: `sudo xcode-select --switch /Applications/Xcode.app`

### Android Won't Build
- Install Android Studio
- Open Android Studio → Settings → Android SDK
- Install SDK Platform and Build Tools

### White Screen on Mobile
1. Check browser console in device inspector
2. Ensure `base: './'` is set in vite.config.ts
3. Rebuild: `npm run build:mobile`

### API Calls Failing
- Check backend CORS settings
- Verify `BACKEND_URL` in squareService.ts
- Ensure backend is accessible from public internet (not localhost)

## Next Steps

1. **Test on real devices** - Download to physical phones
2. **Update app icons** - Replace default Capacitor icons
3. **Configure splash screens** - Add branded launch screens
4. **Set up deep linking** - Link to specific orders from URLs
5. **Add push notifications** - Notify kitchen staff of new orders
6. **Optimize performance** - Test with real Square data on mobile

## Development Tips

- Make code changes in `src/`
- Run `npm run dev` for quick web testing
- Run `npm run build:mobile` only when testing mobile-specific features
- Use Chrome DevTools to debug web version
- Use Xcode/Android Studio debuggers for native issues

## Cost Breakdown

- **Development:** Free (Capacitor is open source)
- **iOS Testing:** Free (Xcode Simulator)
- **Android Testing:** Free (Android Emulator)
- **iOS Publishing:** $99/year (Apple Developer)
- **Android Publishing:** $25 one-time (Google Play)
- **Backend:** Still $0-5/month (Replit free tier)

Your app now works on all three platforms with a single codebase!
