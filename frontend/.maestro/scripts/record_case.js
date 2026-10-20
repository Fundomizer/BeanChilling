// Does nothing on the device. Flows call it with the account details they
// test (CASE_* env), so those values land in the run's commands.json, where
// make_results.ps1 picks them up for results/test_results.csv.
console.log(`Test case: ${CASE_EMAIL}`);
