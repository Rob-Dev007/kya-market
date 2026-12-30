import { describe, expect, it } from "vitest";
import { assertTestDatabase } from "./guard";

describe("assertTestDatabase", () => {
  it("acepta el MongoDB efímero local", () => {
    const url = "mongodb://127.0.0.1:53211/kya-test?replicaSet=testset";
    expect(assertTestDatabase(url)).toBe(url);
  });

  it.each([
    ["sin URL", undefined],
    ["la cadena 'undefined'", "undefined"],
    ["Atlas", "mongodb+srv://user:pass@cluster0.abcde.mongodb.net/kya-market"],
    ["un host remoto con la base de tests", "mongodb://db.example.com:27017/kya-test"],
    ["la base local de desarrollo", "mongodb://127.0.0.1:27017/kya-market"],
  ])("rechaza %s", (_, url) => {
    expect(() => assertTestDatabase(url)).toThrow(/MongoDB efímero local/);
  });
});
