// Creates an account straight through the API so a flow can start from a
// known existing user. Run test_data.js first. Env: API_URL, EMAIL,
// ROLE_VALUE (optional, defaults to farm_owner).
const response = http.post(`${API_URL}/api/auth/register`, {
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
        first_name: output.firstName,
        last_name: output.lastName,
        email: EMAIL,
        password: output.password,
        type: typeof ROLE_VALUE !== 'undefined' ? ROLE_VALUE : 'farm_owner',
    }),
});
if (response.status !== 201) {
    throw new Error(`Could not create ${EMAIL}: ${response.status} ${response.body}`);
}
