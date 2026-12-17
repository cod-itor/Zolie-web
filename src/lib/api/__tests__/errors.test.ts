import { describe, expect, it } from "vitest"

import { ApiError, errorMessage } from "../errors"

describe("errorMessage", () => {
  it("gives one generic message for wrong credentials in both languages", () => {
    const e = new ApiError(401, "INVALID_CREDENTIALS", "Wrong username, email or password.")
    expect(errorMessage(e, "en")).toBe("Wrong username, email or password.")
    expect(errorMessage(e, "km")).toContain("មិនត្រឹមត្រូវ")
  })

  it("keeps the tries-left part of INVALID_CODE", () => {
    const e = new ApiError(422, "INVALID_CODE", "This code is not right. You have 2 tries left.")
    expect(errorMessage(e, "en")).toBe("This code is not right. You have 2 tries left.")
    expect(errorMessage(e, "km")).toContain("២")
  })

  it("uses Retry-After for rate limits", () => {
    const e = new ApiError(429, "RATE_LIMITED", "Too many requests.", 30)
    expect(errorMessage(e, "en")).toBe("Too many tries. Wait 30 seconds and try again.")
  })
})
