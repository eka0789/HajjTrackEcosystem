import java.util.Properties

val signingProperties = Properties()
val signingPropertiesFile = rootProject.file("key.properties")
if (signingPropertiesFile.exists()) {
    signingPropertiesFile.inputStream().use { signingProperties.load(it) }
}

plugins {
    id("com.android.application")
    id("kotlin-android")
    // The Flutter Gradle Plugin must be applied after the Android and Kotlin Gradle plugins.
    id("dev.flutter.flutter-gradle-plugin")
}

android {
    namespace = "com.hajjtrack.mobile"
    compileSdk = flutter.compileSdkVersion
    ndkVersion = flutter.ndkVersion

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }

    kotlinOptions {
        jvmTarget = JavaVersion.VERSION_17.toString()
    }

    defaultConfig {
        applicationId = "com.hajjtrack.mobile"
        // You can update the following values to match your application needs.
        // For more information, see: https://flutter.dev/to/review-gradle-config.
        minSdk = flutter.minSdkVersion
        targetSdk = flutter.targetSdkVersion
        versionCode = flutter.versionCode
        versionName = flutter.versionName
    }

    signingConfigs {
        create("release") {
            val required = listOf("storeFile", "storePassword", "keyAlias", "keyPassword")
            if (required.all { !signingProperties.getProperty(it).isNullOrBlank() }) {
                storeFile = file(signingProperties.getProperty("storeFile"))
                storePassword = signingProperties.getProperty("storePassword")
                keyAlias = signingProperties.getProperty("keyAlias")
                keyPassword = signingProperties.getProperty("keyPassword")
            }
        }
    }

    buildTypes {
        release {
            val releaseSigning = signingConfigs.getByName("release")
            if (releaseSigning.storeFile != null && releaseSigning.storeFile!!.exists()) {
                signingConfig = releaseSigning
            } else {
                signingConfig = signingConfigs.getByName("debug")
            }
        }
    }
}

flutter {
    source = "../.."
}

tasks.matching { it.name == "assembleRelease" || it.name == "bundleRelease" }.configureEach {
    doFirst {
        val required = listOf("storeFile", "storePassword", "keyAlias", "keyPassword")
        val isConfigured = required.all { !signingProperties.getProperty(it).isNullOrBlank() }
        val strictMode = project.hasProperty("requireReleaseKey") && project.property("requireReleaseKey") == "true"

        if (!isConfigured) {
            if (strictMode) {
                throw GradleException(
                    "Production release requires apps/mobile/android/key.properties " +
                        "with storeFile, storePassword, keyAlias, and keyPassword"
                )
            } else {
                logger.warn(
                    "WARNING: apps/mobile/android/key.properties is missing or incomplete. " +
                        "Falling back to debug signing config for this release build."
                )
            }
        }
    }
}
