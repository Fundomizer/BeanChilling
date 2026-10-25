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

After each run, `run.ps1` adds one row per test to `results/test_results.csv` (opens in Excel): the names, email, password and role used, the expected outcome, Passed/Failed, and an empty Remarks column for your own notes. Earlier rows and remarks are kept. Close the file in Excel before a run, or the update can't save; then run `.\make_results.ps1` to add the last run.

The lockout test (5 wrong passwords) is skipped by default because each run adds 6 failed logins from the device, and the server blocks a device after 20 failures in 15 minutes. Run it on its own:

```powershell
.\run.ps1 flows\login_errors\lockout_after_five_failures.yaml
```

## Layout

- `flows/<feature>/` holds the test flows, one file per scenario.
- `subflows/` holds reusable steps such as logging out.
- `scripts/test_data.js` holds the sample account details (name, password, email prefix and domain) every flow uses. Edit it to change them everywhere.
- `config.yaml` picks which flows run; tag a flow `wip` to skip it.

## Gotchas

- The app opens on the login screen. "Sign up" is a link at the end of "Don't have an Account? Sign up", so `subflows/open_signup.yaml` taps 90% of the way along that sentence.
- Ticking "I agree to all Terms and Policies" opens the terms sheet. "I Agree" stays disabled until the terms are scrolled to the end; `subflows/agree_to_terms.yaml` does that.
- The Sign up button label has a leading space, so the flow matches it with `" ?Sign up"`.
- If Gboard's stylus popup blocks typing, run `adb shell settings put secure stylus_handwriting_enabled 0`.
- The first cold launch can hit an ANR; relaunch and rerun.
