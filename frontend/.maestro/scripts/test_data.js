// Sample account details shared by every flow. Edit here to change them
// everywhere. Flows load this first with:
//   - runScript: ../../scripts/test_data.js

// The flow's file name in camelCase plus today's date, so each account shows
// which test made it and when, e.g. wrongPassword20261004
const testName = (typeof MAESTRO_FILENAME !== 'undefined' ? MAESTRO_FILENAME : 'test')
    .replace(/_([a-z0-9])/g, (_, c) => c.toUpperCase());
const now = new Date();
const date = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}${String(now.getDate()).padStart(2, '0')}`;

output.firstName = `${testName}${date}`;
output.lastName = 'Tester';
output.password = 'Maestro123!';
output.emailPrefix = 'sampleuser';
output.emailDomain = 'gmail.com';

// A fresh address each run so sign up never hits "already registered",
// e.g. sampleuser+1759527000000@gmail.com
output.email = `${output.emailPrefix}+${Date.now()}@${output.emailDomain}`;
