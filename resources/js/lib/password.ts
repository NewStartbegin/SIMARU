const PASSWORD_ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
const PASSWORD_LENGTH = 20;
const RANDOM_BYTE_LIMIT = Math.floor(256 / PASSWORD_ALPHABET.length) * PASSWORD_ALPHABET.length;

export function generateRandomPassword(): string {
    const cryptoApi = globalThis.crypto;
    if (!cryptoApi?.getRandomValues) {
        throw new Error('Secure password generation is not available in this browser.');
    }

    while (true) {
        let password = '';

        while (password.length < PASSWORD_LENGTH) {
            const randomBytes = cryptoApi.getRandomValues(new Uint8Array(PASSWORD_LENGTH));
            for (const byte of randomBytes) {
                if (byte < RANDOM_BYTE_LIMIT) {
                    password += PASSWORD_ALPHABET[byte % PASSWORD_ALPHABET.length];
                    if (password.length === PASSWORD_LENGTH) break;
                }
            }
        }

        if (/[A-Z]/.test(password) && /[a-z]/.test(password) && /\d/.test(password)) {
            return password;
        }
    }
}
