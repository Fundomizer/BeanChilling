# Maestro UI tests

End-to-end UI tests for the mobile app, written for [Maestro](https://maestro.dev).

## Setup

1. Install the Maestro CLI and a JDK 17+.
2. Start MySQL, the backend, Metro, and an emulator (or phone) with the debug app installed.
3. If `maestro`, `adb` or `java` are not on your PATH, set `MAESTRO_HOME`, `ANDROID_HOME` and `JAVA_HOME`.

## Running

```powershell
cd frontend\.maestro
.\run.ps1                                  # all flows in config.yaml
.\run.ps1 flows\auth\signup_and_login.yaml # one flow
```

Reports and screenshots go to `reports/` (ignored by git).

## Layout

- `flows/<feature>/` holds the test flows, one file per scenario.
- `subflows/` holds reusable steps such as logging out.
- `config.yaml` picks which flows run; tag a flow `wip` to skip it.

## Gotchas

- The app opens on a "Welcome to BeanChilling" screen with Login and Signup buttons.
- The Sign up button label has a leading space, so the flow matches it with `" ?Sign up"`.
- If Gboard's stylus popup blocks typing, run `adb shell settings put secure stylus_handwriting_enabled 0`.
- The first cold launch can hit an ANR; relaunch and rerun.
