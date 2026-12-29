const REFERENCE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'

// Reference number in format WA-YEAR-XXXXXX. The customer uses it to look the order up,
// so it must not be guessable. The 32 letters map evenly onto random bytes.
export function generateReferenceNumber(): string {
    const bytes = crypto.getRandomValues(new Uint8Array(6))
    const code = Array.from(bytes, byte => REFERENCE_ALPHABET[byte % REFERENCE_ALPHABET.length]).join('')
    return `WA-${new Date().getFullYear()}-${code}`
}
