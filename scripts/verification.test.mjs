import test from "node:test"
import assert from "node:assert/strict"
import { newResetToken, hashResetToken, newOtp, hashOtp } from "../src/lib/verification.mjs"

test("reset tokens have 256 random bits and stable hashes", () => {
  const first = newResetToken()
  const second = newResetToken()
  assert.match(first, /^[a-f0-9]{64}$/)
  assert.notEqual(first, second)
  assert.notEqual(hashResetToken(first), first)
  assert.equal(hashResetToken(first), hashResetToken(first))
})
test("OTP is six digits and hashes are bound to identifier and deployment secret", () => {
  const otp = newOtp()
  assert.match(otp, /^\d{6}$/)
  const hash = hashOtp("a@example.com", otp, "secret-one")
  assert.equal(hash, hashOtp("a@example.com", otp, "secret-one"))
  assert.notEqual(hash, hashOtp("b@example.com", otp, "secret-one"))
  assert.notEqual(hash, hashOtp("a@example.com", otp, "secret-two"))
  assert.notEqual(hash, hashResetToken(otp))
})
