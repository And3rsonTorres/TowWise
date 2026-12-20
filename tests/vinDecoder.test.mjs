import assert from "node:assert/strict";
import {
  decodeVinLocally,
  decodeVinModelYear,
  verifyVinCheckDigit,
  VALID_VIN_REGEX,
} from "../app/lib/nhtsa/localVpicDatabase.ts";

console.log("🧪 Running TowWise Offline VIN Decoder Safety & Accuracy Tests...\n");

// 1. Strict VIN regex rejects symbols and I/O/Q
assert.equal(VALID_VIN_REGEX.test("1FTFW1E84MFA12345"), true);
assert.equal(VALID_VIN_REGEX.test("1FTFW1E84!@#12345"), false);
assert.equal(VALID_VIN_REGEX.test("1FTFW1E84IFA12345"), false);
assert.equal(decodeVinLocally("1FTFW1E84!@#12345"), null);
assert.equal(decodeVinLocally("SHORTVIN"), null);
console.log("  ✓ Garbage symbols, wrong length, and I/O/Q rejected cleanly");

// 2. No cross-model misidentification (Mustang != F-150, Malibu != Silverado, Tundra != Camry, Cybertruck != Model 3)
{
  const mustang = decodeVinLocally("1FA6P8CF5H5123456");
  assert.ok(mustang);
  assert.equal(mustang.make, "Ford");
  assert.equal(mustang.model, "Mustang");
  assert.equal(mustang.year, 2017);
  assert.equal(mustang.modelMatched, true);

  const malibu = decodeVinLocally("1G1ZD5ST4LF123456");
  assert.ok(malibu);
  assert.equal(malibu.make, "Chevrolet");
  assert.equal(malibu.model, "Malibu");
  assert.equal(malibu.year, 2020);
  assert.equal(malibu.modelMatched, true);

  const tundra = decodeVinLocally("5TFHY5F10MX012345");
  assert.ok(tundra);
  assert.equal(tundra.make, "Toyota");
  assert.equal(tundra.model, "Tundra");
  assert.equal(tundra.year, 2021);
  assert.equal(tundra.modelMatched, true);

  const cybertruck = decodeVinLocally("7G2CEHED3RA000123");
  assert.ok(cybertruck);
  assert.equal(cybertruck.make, "Tesla");
  assert.equal(cybertruck.model, "Cybertruck");
  assert.equal(cybertruck.year, 2024);
  assert.equal(cybertruck.modelMatched, true);
  console.log("  ✓ Mustang, Malibu, Tundra, and Cybertruck decode accurately without false truck/sedan fallbacks");
}

// 3. Rivian 3-char WMI ("7FC") + RAM 1500
{
  const rivian = decodeVinLocally("7FCTGAAA0NN001234");
  assert.ok(rivian);
  assert.equal(rivian.make, "Rivian");
  assert.equal(rivian.model, "R1T");
  assert.equal(rivian.year, 2022);
  assert.equal(rivian.wmiMatched, true);
  assert.equal(rivian.modelMatched, true);

  const ram = decodeVinLocally("1C6SRFJT8RN123456");
  assert.ok(ram);
  assert.equal(ram.make, "RAM");
  assert.equal(ram.model, "1500");
  assert.equal(ram.year, 2024);
  assert.equal(ram.modelMatched, true);
  console.log("  ✓ Rivian R1T (7FC) and RAM 1500 (1C6) decode accurately");
}

// 4. ISO 3779 1980-2009 vs 2010-2039 model year disambiguation (2005 F-150 != 2035)
{
  assert.equal(decodeVinModelYear("1FTPW14555FA12345"), 2005);
  const f150_2005 = decodeVinLocally("1FTPW14555FA12345");
  assert.ok(f150_2005);
  assert.equal(f150_2005.year, 2005);
  assert.equal(f150_2005.make, "Ford");
  assert.equal(f150_2005.model, "F-150");
  console.log("  ✓ ISO 3779 7th-char digit rule decodes 2005 F-150 as 2005 (not 2035)");
}

// 5. All 5 UI Sample VINs decode with exact Year / Make / Model
{
  const samples = [
    ["1FTFW1E84MFA12345", 2021, "Ford", "F-150"],
    ["1GCUYGED5MZ123456", 2021, "Chevrolet", "Silverado 1500"],
    ["5YJ3E1EB8PF123456", 2023, "Tesla", "Model 3"],
    ["2T1BURHE5PC123456", 2023, "Toyota", "Corolla"],
    ["19XFL1H78NE098765", 2022, "Honda", "Civic"],
  ];
  for (const [vin, expYear, expMake, expModel] of samples) {
    const res = decodeVinLocally(vin);
    assert.ok(res, `Expected sample VIN ${vin} to decode`);
    assert.equal(res.year, expYear, `${vin} year mismatch`);
    assert.equal(res.make, expMake, `${vin} make mismatch`);
    assert.equal(res.model, expModel, `${vin} model mismatch`);
    assert.equal(res.wmiMatched, true);
    assert.equal(res.modelMatched, true);
  }
  console.log("  ✓ All 5 UI sample VINs decode with exact year, make, and model");
}

// 6. Unrecognized VDS under a known WMI never falls back to an unrelated truck
{
  const unknownFord = decodeVinLocally("1FAZZZZZZRF123456");
  assert.ok(unknownFord);
  assert.equal(unknownFord.make, "Ford");
  assert.equal(unknownFord.wmiMatched, true);
  assert.equal(unknownFord.modelMatched, false);
  assert.notEqual(unknownFord.model, "F-150");
  console.log("  ✓ Unrecognized VDS sets modelMatched=false instead of guessing F-150");
}

// 7. Position-9 check digit verification
assert.equal(verifyVinCheckDigit("11111111111111111"), true);
assert.equal(verifyVinCheckDigit("11111111211111111"), false);
console.log("  ✓ ISO 3779 position-9 check-digit validator verified");

console.log("\n🎉 All 7 VIN Decoder Safety & Accuracy Test Suites Passed!");
