import { describe, expect, it } from "vitest";
import { withSqliteConnectionDefaults } from "./prisma";

describe("withSqliteConnectionDefaults", () => {
  it("adds pool and lock-wait defaults to a bare sqlite url", () => {
    expect(withSqliteConnectionDefaults("file:/data/app.db")).toBe(
      "file:/data/app.db?connection_limit=1&socket_timeout=10&pool_timeout=30",
    );
  });

  it("keeps values the operator already set", () => {
    expect(
      withSqliteConnectionDefaults("file:/data/app.db?socket_timeout=60&connection_limit=4"),
    ).toBe("file:/data/app.db?socket_timeout=60&connection_limit=4&pool_timeout=30");
  });

  it("leaves non-sqlite urls untouched", () => {
    const url = "postgresql://u:p@db:5432/app";
    expect(withSqliteConnectionDefaults(url)).toBe(url);
  });
});
