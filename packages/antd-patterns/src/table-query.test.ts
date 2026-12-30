import { describe, expect, it } from "vitest";
import {
  proTableToStandardParams,
  proTableRequestToStandardParams,
  toProTablePagination,
} from "./table-query";
it("maps API page to ProTable current", () => {
  expect(toProTablePagination({ page: 2, size: 20, total: 137, pages: 7 })).toEqual({
    current: 2,
    pageSize: 20,
    total: 137,
  });
});
describe("proTableToStandardParams", () => {
  it("maps pagination with defaults", () => {
    expect(proTableToStandardParams({})).toEqual({ page: 1, size: 20 });
  });

  it("maps current/pageSize to page/size", () => {
    expect(proTableToStandardParams({ current: 3, pageSize: 50 })).toEqual({ page: 3, size: 50 });
  });

  it("maps descend sorter to -field", () => {
    expect(
      proTableToStandardParams(
        { current: 1, pageSize: 20 },
        { field: "created_at", order: "descend" },
      ),
    ).toEqual({ page: 1, size: 20, sort: "-created_at" });
  });

  it("maps ascend sorter to field", () => {
    expect(
      proTableToStandardParams({ current: 1, pageSize: 20 }, { field: "name", order: "ascend" }),
    ).toEqual({
      page: 1,
      size: 20,
      sort: "name",
    });
  });

  it("omits sort when sorter has no order", () => {
    expect(proTableToStandardParams({ current: 1, pageSize: 20 }, { field: "name" })).toEqual({
      page: 1,
      size: 20,
    });
  });

  it("supports array field from sorter", () => {
    expect(
      proTableToStandardParams(
        { current: 1, pageSize: 20 },
        { field: ["user", "name"], order: "descend" },
      ),
    ).toEqual({ page: 1, size: 20, sort: "-user.name" });
  });

  it("converts camelCase dataIndex to snake_case selector", () => {
    expect(
      proTableToStandardParams(
        { current: 1, pageSize: 20 },
        { field: "createdAt", order: "ascend" },
      ),
    ).toEqual({ page: 1, size: 20, sort: "created_at" });
    expect(
      proTableToStandardParams(
        { current: 1, pageSize: 20 },
        { field: "lastTriggeredAt", order: "descend" },
      ),
    ).toEqual({ page: 1, size: 20, sort: "-last_triggered_at" });
  });
});

describe("proTableRequestToStandardParams", () => {
  it("converts request-mode sort record to rsql sort", () => {
    expect(
      proTableRequestToStandardParams({ current: 1, pageSize: 10 }, { createdAt: "descend" }),
    ).toEqual({
      page: 1,
      size: 10,
      sort: "-created_at",
    });
    expect(
      proTableRequestToStandardParams({ current: 2, pageSize: 10 }, { name: "ascend" }),
    ).toEqual({
      page: 2,
      size: 10,
      sort: "name",
    });
  });

  it("returns no sort for empty or non-order records", () => {
    expect(proTableRequestToStandardParams({ current: 1, pageSize: 10 })).toEqual({
      page: 1,
      size: 10,
    });
    expect(proTableRequestToStandardParams({ current: 1, pageSize: 10 }, {})).toEqual({
      page: 1,
      size: 10,
    });
    expect(
      proTableRequestToStandardParams({ current: 1, pageSize: 10 }, { name: undefined }),
    ).toEqual({
      page: 1,
      size: 10,
    });
  });
});
