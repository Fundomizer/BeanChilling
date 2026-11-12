# Frontend Setup

## Installing dependencies

Using a command line, go to the frontend directory and install the dependencies:

```bash
cd .\frontend\
npm install
npm audit fix # Run this when necessary
```

## Setting up your environment

Copy `.env.example` to `.env` in `/frontend` (`copy .env.example .env` on Windows, `cp .env.example .env` elsewhere). `.env` is gitignored, so a fresh clone doesn't have one. The settings are:

- `MAPTILER_KEY` - The API key needed to render maps in MapLibre.
- `API_BASE_URL` - Base URL of the backend, tried first. It must match the IP address and port of your server and start with the protocol. The Android emulator reaches your computer at `http://10.0.2.2:5000`.
- `API_BASE_URL_LOCAL` - Optional second address, used when `API_BASE_URL` can't be reached. Leave blank to disable.
- `TUNNEL_DISCOVERY_URL` - Optional raw URL of the team Gist where the home server publishes its current tunnel address. Tried last, so the app can find the server after the tunnel address changes. Leave blank to disable.
- `USE_MOCK_API` - Set to `true` to show the sample data in each service's `__fixtures__` folder instead of calling the backend. Every screen has a real endpoint now, so leave it `false` unless you're working on UI without a backend.

e.g.:

```
MAPTILER_KEY=S@mp3_@P1_K3Y
API_BASE_URL=http://192.168.0.2:5000
```

The values are built into the app when Metro bundles it, so restart Metro with `npm run start-rc` after changing `.env`.

### Installing Android SDK

Install the Android SDK, it will be downloaded along with [Android studio](https://developer.android.com/studio). Afterwards configure your environment variables:

- Create a new variable in your system variables named `ANDROID_HOME`, its value will be the path to the android SDK directory, usually located in `C:\Users\USER1\AppData\Local\Android\`.
- Add a new value in the 'path' variable, `%ANDROID_HOME%\platform-tools`.

To confirm installation, try running `adb --version`. If the command `adb` runs then you're all set.

## Mobile device setup

Before running the app you'll need an android device to run the app in:

1. In your android phone enter developer mode. (Search it up for more details)
   - Can be done by going to settings > about phone and tapping on "build number" multiple times
2. Go to the settings > developer options and turn on "USB debugging"
3. Connect your device to your PC. Then run:
   ```bash
   adb devices
   ```
   If your device is listed down and has "device" as status then its all good. If there are multiple make sure there's only one android device connected.

**NOTE**: You can use Android studio to emulate android devices. You can do this by:

1. Go to android studio > projects > more actions > virtual device manager and create virtual device
2. Create and Run the virtual device. Then you can check if your pc recognizes it by using `adb devices`

### Running the app

Make sure that your mobile device is on or connected.

Run the Metro bundler

```bash
npm run start
# or
npm start
```

Compile the android app and install it in the device by running:

```bash
npm run android
```

The installation process may take a while.

If it asks you use a different port for the metro bundler and you have metro already running in a different terminal choose no.

If you want to run the bundler with a cleared cache, just run the custom script `start-rc`. This starts the metro bundler with a reseted cache. Useful for reinjecting environment variables.

```
npm run start-rc
```
