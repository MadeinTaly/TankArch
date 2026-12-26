#!/usr/bin/env bash
# Builds TankArch.apk without Gradle, after `npm run build`. ANDROID_HOME with platform 34 and build-tools, JDK 17,
# KEYSTORE and KEYSTORE_PASS in the environment.
set -euo pipefail
cd "$(dirname "$0")"
T=$(ls -d "$ANDROID_HOME"/build-tools/* | sort -V | tail -1); JAR=$ANDROID_HOME/platforms/android-34/android.jar
rm -rf build; mkdir -p build/classes build/assets; cp -r ../dist build/assets/www
javac --release 8 -nowarn -Xlint:-options -cp "$JAR" -d build/classes $(find src -name '*.java')
java -cp "$T/lib/d8.jar" com.android.tools.r8.D8 --min-api 26 --lib "$JAR" --output build $(find build/classes -name '*.class')
"$T/aapt" package -f -M AndroidManifest.xml -S res -A build/assets -I "$JAR" -F build/unsigned.apk
(cd build && "$T/aapt" add unsigned.apk classes.dex >/dev/null)
"$T/zipalign" -f 4 build/unsigned.apk build/aligned.apk
java -jar "$T/lib/apksigner.jar" sign --ks "$KEYSTORE" --ks-pass env:KEYSTORE_PASS --out build/TankArch.apk build/aligned.apk
java -jar "$T/lib/apksigner.jar" verify build/TankArch.apk && ls -l build/TankArch.apk
