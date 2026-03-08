export async function getLocation() {
    const response = await fetch("http://localhost:5000/location", { // You may want to change the IP address when you want to test this out in your phone
        method: "GET"
    })
        .then(res => res.json())
    return response
}