plugins {
    id("com.android.application")
}

android {
    namespace = "io.github.e1caro.llavise"
    compileSdk = 36

    defaultConfig {
        applicationId = "io.github.e1caro.llavise"
        minSdk = 26
        targetSdk = 36
        versionCode = (findProperty("codigo") as String?)?.toInt() ?: 1 // build.py gives both
        versionName = (findProperty("nombre") as String?) ?: "0"
    }

    // the game, copied here by build.py from a commit of ../llavise
    sourceSets["main"].assets.srcDirs("build/juego")
    androidResources {
        ignoreAssetsPattern = "!.git"
        noCompress += listOf("glb", "glbz", "webp", "mp3", "woff2", "efkefc", "efkmodel", "efkmat", "wasm") // packed already: read faster as they are
    }

    buildTypes {
        release {
            isMinifyEnabled = false
            // this computer's debug key: fine for one's own phone, not for a store
            signingConfig = signingConfigs.getByName("debug")
        }
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }
}
