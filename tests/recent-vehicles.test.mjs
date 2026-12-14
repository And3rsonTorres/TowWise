import assert from "node:assert/strict";
import { toRecentVehicleEntry, upsertRecentVehicle } from "../app/lib/utils/RecentVehicles.ts";

console.log("Running RecentVehicles Unit Tests...\n");

// 1. toRecentVehicleEntry picks the maximum towing rating across trims
const f150 = toRecentVehicleEntry({
  Year: 2024,
  Make: "Ford",
  Model: "F-150",
  Trim: [
    { TrimName: "XL 2WD", "Max Towing Capacity": 8200 },
    { TrimName: "Max Tow 3.5L", "Max Towing Capacity": 13500 },
  ],
});
assert.deepEqual(f150, { Year: 2024, Make: "Ford", Model: "F-150", maxTowLbs: 13500 });
console.log("  ✓ Extracts max towing capacity across multiple trims");

// 2. upsertRecentVehicle deduplicates case-insensitively and promotes to front
let list = [];
list = upsertRecentVehicle(list, { Year: 2024, Make: "Ford", Model: "F-150", maxTowLbs: 13500 });
list = upsertRecentVehicle(list, { Year: 2023, Make: "Chevrolet", Model: "Tahoe", maxTowLbs: 8400 });
list = upsertRecentVehicle(list, { Year: 2024, Make: "ford", Model: "f-150", maxTowLbs: 13500 });
assert.equal(list.length, 2);
assert.equal(list[0].Model, "f-150");
assert.equal(list[1].Model, "Tahoe");
console.log("  ✓ Deduplicates case-insensitively and promotes most recent to index 0");

// 3. Respects max limit (default 4)
list = upsertRecentVehicle(list, { Year: 2024, Make: "Ram", Model: "1500", maxTowLbs: 12750 });
list = upsertRecentVehicle(list, { Year: 2024, Make: "Toyota", Model: "Tundra", maxTowLbs: 12000 });
list = upsertRecentVehicle(list, { Year: 2024, Make: "Tesla", Model: "Model Y", maxTowLbs: 3500 });
assert.equal(list.length, 4);
assert.equal(list[0].Model, "Model Y");
assert.equal(list.some((v) => v.Model === "Tahoe"), false);
console.log("  ✓ Enforces 4-item cap and evicts oldest entry");

console.log("\nAll RecentVehicles unit tests passed!");
