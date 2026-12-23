import { createHash, createHmac, randomBytes, randomInt } from "node:crypto"
export function newResetToken() { return randomBytes(32).toString("hex") }
/** @param {string} token */
export function hashResetToken(token) { return createHash("sha256").update("reset:" + token).digest("hex") }
export function newOtp() { return String(randomInt(0, 1000000)).padStart(6, "0") }
/** @param {string} identifier @param {string} token @param {string} secret */
export function hashOtp(identifier, token, secret) {
    return createHmac("sha256", secret).update("verify:" + identifier + ":" + token).digest("hex")
}

