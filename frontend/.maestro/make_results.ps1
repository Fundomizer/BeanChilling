# Adds one row per flow from the latest run to results\test_results.csv:
# the account details the flow tested, the expected outcome, and whether it
# passed. Earlier rows (and anything typed in their Remarks column) are kept.
# run.ps1 calls this after every run; it can also be run on its own.
param([string]$RunDir)

Push-Location $PSScriptRoot
try {
    if (-not $RunDir) {
        $RunDir = Get-ChildItem reports -Directory | Sort-Object Name | Select-Object -Last 1 -ExpandProperty FullName
    }
    if (-not $RunDir -or -not (Test-Path reports\report.xml)) {
        Write-Warning "No test run found in reports\."
        return
    }

    # Pass/fail per flow name, from the JUnit report of the same run
    [xml]$junit = Get-Content reports\report.xml -Raw
    $outcomes = @{}
    foreach ($case in $junit.SelectNodes('//testcase')) {
        $failure = $case.SelectSingleNode('failure')
        $outcomes[$case.name] = @{
            Result = if ($failure) { 'Failed' } else { 'Passed' }
            Reason = if ($failure) { ($failure.message, $failure.InnerText | Where-Object { $_ } | Select-Object -First 1) -replace '\s+', ' ' } else { '' }
            Seconds = $case.time
        }
    }

    $runDate = (Get-Item $RunDir).Name -replace '_(\d{2})(\d{2})(\d{2})$', ' $1:$2:$3'
    $rows = foreach ($flowDir in Get-ChildItem $RunDir -Directory) {
        $commandsFile = Join-Path $flowDir.FullName 'commands.json'
        $fields = @{}
        if (Test-Path $commandsFile) {
            $commands = Get-Content $commandsFile -Raw | ConvertFrom-Json
            foreach ($entry in $commands) {
                $script = $entry.metadata.evaluatedCommand.runScriptCommand
                if ($script -and $script.env.CASE_EMAIL) {
                    foreach ($prop in $script.env.PSObject.Properties) { $fields[$prop.Name] = $prop.Value }
                    break
                }
            }
        }
        $outcome = $outcomes[$flowDir.Name]
        if (-not $outcome) { $outcome = @{ Result = 'Not finished'; Reason = ''; Seconds = '' } }
        [pscustomobject][ordered]@{
            'Run date'       = $runDate
            'Test'           = $flowDir.Name
            'First name'     = $fields['CASE_FIRST']
            'Last name'      = $fields['CASE_LAST']
            'Email'          = $fields['CASE_EMAIL']
            'Password'       = $fields['CASE_PASSWORD']
            'Role'           = $fields['CASE_ROLE']
            'Expected'       = $fields['CASE_EXPECTED']
            'Result'         = $outcome.Result
            'Failure reason' = $outcome.Reason
            'Seconds'        = $outcome.Seconds
            'Remarks'        = ''
        }
    }

    New-Item -ItemType Directory -Force results | Out-Null
    $csv = 'results\test_results.csv'
    $existing = @()
    if (Test-Path $csv) {
        $all = @(Import-Csv $csv)
        # Re-running for the same test run replaces its rows but keeps their remarks
        foreach ($row in $rows) {
            $old = $all | Where-Object { $_.'Run date' -eq $runDate -and $_.Test -eq $row.Test } | Select-Object -First 1
            if ($old) { $row.Remarks = $old.Remarks }
        }
        $existing = @($all | Where-Object { $_.'Run date' -ne $runDate })
    }
    try {
        @($existing) + @($rows) | Export-Csv $csv -NoTypeInformation -Encoding UTF8
        Write-Host "Added $(@($rows).Count) rows to $csv"
    } catch {
        Write-Warning "Could not write $csv (is it open in Excel?). Close it and run .\make_results.ps1"
    }
} finally {
    Pop-Location
}
