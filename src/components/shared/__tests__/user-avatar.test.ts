import { describe, expect, it } from "vitest"

import { initialsOf } from "../user-avatar"

describe("initialsOf", () => {
  it("takes the first letters of the first and last word", () => {
    expect(initialsOf("Dara Pich")).toBe("DP")
    expect(initialsOf("sophea chan kim")).toBe("SK")
  })

  it("splits usernames on dots, dashes and underscores", () => {
    expect(initialsOf("@visal.rides")).toBe("VR")
    expect(initialsOf("webtest_d4")).toBe("WD")
  })

  it("keeps one letter for a single word and handles Khmer", () => {
    expect(initialsOf("Malis")).toBe("M")
    expect(initialsOf("សុខា ចាន់")).toBe("សច")
  })

  it("returns an empty string when there is nothing to show", () => {
    expect(initialsOf("  ")).toBe("")
    expect(initialsOf("@")).toBe("")
  })
})
