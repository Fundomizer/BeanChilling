// Sample account details shared by every flow. Edit here to change them
// everywhere. Flows load this first with:
//   - runScript: ../../scripts/test_data.js
output.firstName = 'Maestro';
output.lastName = 'Tester';
output.password = 'Maestro123!';
output.emailPrefix = 'sampleuser';
output.emailDomain = 'gmail.com';

// A fresh address each run so sign up never hits "already registered",
// e.g. sampleuser+1759527000000@gmail.com
output.email = `${output.emailPrefix}+${Date.now()}@${output.emailDomain}`;
