# Runs the Maestro UI tests against a connected device or emulator.
#   .\run.ps1                                  -> all flows (config.yaml)
#   .\run.ps1 flows\auth\signup_and_login.yaml -> one flow
# Needs maestro, adb and a JDK 17+ on PATH (or JAVA_HOME / ANDROID_HOME set).
param([string]$Target = ".")

if ($env:ANDROID_HOME) { $env:Path = "$env:ANDROID_HOME\platform-tools;$env:Path" }
if ($env:JAVA_HOME) { $env:Path = "$env:JAVA_HOME\bin;$env:Path" }
if ($env:MAESTRO_HOME) { $env:Path = "$env:MAESTRO_HOME\bin;$env:Path" }
$env:MAESTRO_CLI_NO_ANALYTICS = "1"

Push-Location $PSScriptRoot
try {
    maestro test $Target --format junit --output reports\report.xml --test-output-dir reports
    $testExitCode = $LASTEXITCODE
    # Adds this run's accounts and pass/fail to results\test_results.csv
    & "$PSScriptRoot\make_results.ps1"
    exit $testExitCode
} finally {
    Pop-Location
}
