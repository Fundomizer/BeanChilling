# Dashboard fixtures

Sample API responses used only while `USE_MOCK_API=true` is set in `.env`.

**These files are the contract.** `GET /api/dashboard` and `GET /api/weather`
must return exactly these shapes. Field names are snake_case to match the
Flask/PEP 8 convention used elsewhere in the project; the mobile app converts
them to camelCase in `getDashboard.ts` and `getWeather.ts`.

Values are taken from the Figma frame `501:37` (Home / farmer dashboard), except
the `precipitation` and `wind` series, which are illustrative so all three
weather tabs can be exercised.

To switch to the real backend, set `USE_MOCK_API=false` (or remove it). No
component code changes — the UI never knows where its data came from.
