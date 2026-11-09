package com.frontend

import android.app.Application
import com.facebook.react.PackageList
import com.facebook.react.ReactApplication
import com.facebook.react.ReactHost
import com.facebook.react.ReactNativeApplicationEntryPoint.loadReactNative
import com.facebook.react.common.assets.ReactFontManager
import com.facebook.react.defaults.DefaultReactHost.getDefaultReactHost

class MainApplication : Application(), ReactApplication {

  override val reactHost: ReactHost by lazy {
    getDefaultReactHost(
      context = applicationContext,
      packageList =
        PackageList(this).packages.apply {
          // Packages that cannot be autolinked yet can be added manually here, for example:
          // add(MyReactNativePackage())
        },
    )
  }

  override fun onCreate() {
    super.onCreate()
    // The styles name the family "Outfit" and set a fontWeight. Android only
    // finds a font in assets/fonts by its file name (there is no Outfit.ttf),
    // so without this every Outfit text fell back to Roboto. res/font/outfit.xml
    // maps each weight to its own file.
    ReactFontManager.getInstance().addCustomFont(this, "Outfit", R.font.outfit)
    loadReactNative(this)
  }
}
