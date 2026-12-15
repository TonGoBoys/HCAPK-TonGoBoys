# Heat Control - Android wrapper

Heat Control v1.4.9 (by Strawberries, WTFPL) packaged for Android with Capacitor.
The app itself is unchanged: `www/` is the original `index.html` + `files/` folder.

## Get the APK without installing anything (GitHub Actions)
1. Create a free GitHub account and a new **private** repository.
2. Upload everything in this folder (drag and drop works; make sure the hidden `.github` folder goes up too).
3. Open the repo's **Actions** tab -> "Build APK" -> wait ~5 minutes.
4. Open the finished run, download the **Heat-Control-APK** artifact, unzip it, and copy `app-debug.apk` to your phone.
5. On the phone, allow "Install unknown apps" for your file manager/browser and open the APK.

## Or build locally
Install Android Studio (or JDK 21 + Android SDK), then:
    npm install
    npx cap sync android
    cd android && ./gradlew assembleDebug
APK: `android/app/build/outputs/apk/debug/app-debug.apk`

## Notes
- Toy control: run Intiface Central on the phone (or another device) and use its ws address in the app's connection setting.
- The desktop "local folder" picker is Electron-only and is hidden/skipped on Android.
- This is a debug-signed APK, which is fine for personal sideloading.
