import { describe, it, expect, beforeAll } from "vitest";
import { makeJWT, validateJWT } from "./auth.js";

describe("JWT", () => {
  const userID = "123e4567-e89b-12d3-a456-426614174000";
  const secret = "supersecretkey";
  const wrongSecret = "wrongsecret";
  let token: string;

  beforeAll(() => {
    token = makeJWT(userID, 3600, secret);
  });

  it("should create and validate a JWT", () => {
    const result = validateJWT(token, secret);
    expect(result).toBe(userID);
  });

  it("should reject a JWT signed with the wrong secret", () => {
    expect(() => validateJWT(token, wrongSecret)).toThrow();
  });

  it("should reject an expired JWT", () => {
    const expiredToken = makeJWT(userID, -10, secret);
    expect(() => validateJWT(expiredToken, secret)).toThrow();
  });
});