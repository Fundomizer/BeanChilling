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

- The app opens on "Coffee farms" (browsing without an account). `subflows/open_signup.yaml` and `subflows/login.yaml` first tap "Owner sign in" in its header.
- "Sign up" is a link at the end of "Don't have an account?  Sign up", so `subflows/open_signup.yaml` taps 90% of the way along that sentence.
- Ticking "I agree to the Terms and Privacy Policy" opens the terms sheet. "I agree" stays disabled until the terms are scrolled to the end; `subflows/agree_to_terms.yaml` does that.
- Signing out lands on the "Farm owner sign in" screen. `flows/auth/sign_out.yaml` also relaunches the app to check the session really ended.
- The subflows were updated for the redesign without a run on a phone (Nov 9); if a flow fails on a screen text, check that text in the app first.
