export function getLocality(address: string): string {
    console.log("Address: ", address)
    const parts = address.split(',').map((part) => part.trim());
    console.log("Parts: ", parts)
    if (parts.length < 2) return address;
    return parts
        .slice(-2)
        .map((part) => part.replace(/\s*\d+$/, ''))
        .join(', ');
}