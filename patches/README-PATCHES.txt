Patch node_modules untuk build AGP 9 / Gradle 9.4.1
====================================================
Setelah npm install, bila build Android gagal, terapkan perubahan ini:

1. node_modules/expo-constants/scripts/get-app-config-android.gradle
   - Ganti project.android.libraryVariants.all { variant -> ...
     menjadi project.androidComponents.onVariants(project.androidComponents.selector().all()) { variant ->
   - Hapus pembungkus afterEvaluate { ... } di sekelilingnya.
   - variant.buildType.name -> variant.buildType
   - variant.preBuildProvider.configure { it.dependsOn(X) } ->
     def preName = "pre${variant.name.capitalize()}Build"; tasks.configureEach { if (name == preName) dependsOn(X) }
   - if (!variant.buildType.debuggable) ->
     if (variant.buildType != "debug" && variant.buildType != "debugOptimized")

2. node_modules/expo/node_modules/expo-modules-core/android/build.gradle
   - PrebuiltNativeLibs.findLlvmStrip(android.ndkDirectory) ->
     PrebuiltNativeLibs.findLlvmStrip(androidComponents.sdkComponents.ndkDirectory.get().asFile)

3. Bila hermesc tidak ditemukan di node_modules/react-native/sdks/hermesc,
   buat symlink ke ../../hermes-compiler/hermesc
