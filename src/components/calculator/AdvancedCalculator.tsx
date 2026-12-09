// src/components/calculator/AdvancedCalculator.tsx
// Advanced calculator with expandable sections: number theory, statistics,
// fractions, programmer (base conversion + bitwise), unit conversion, date
// diff, and random. Each section is a small self-contained form.
//
// ENG-09 fix: number-theory inputs are passed as STRINGS to the BigInt-based
// engine helpers — no more Number() round-trips that silently corrupted
// integers above 2^53.
// UI-14 fix: date-diff and random inputs are validated (no "NaN days",
// no out-of-range random).
// UI-15 fix: unit conversion uses Selects populated per category and resets
// the unit fields when the category changes.

"use client";

import { useState } from "react";
import {
  numberTheory,
  statistics,
  programmer,
  fractions,
  units,
  Decimal,
} from "@/engine";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

function Result({ label, value }: { label: string; value: string | null }) {
  if (value === null) return null;
  return (
    <div className="mt-2 rounded-md border border-[var(--calc-border)] bg-[var(--calc-surface)] p-2 text-sm">
      <span className="opacity-70">{label}: </span>
      <span className="font-mono font-semibold break-all">{value}</span>
    </div>
  );
}

type UnitCategory = "length" | "mass" | "temperature";

const UNIT_OPTIONS: Record<UnitCategory, { value: string; label: string }[]> = {
  length: [
    { value: "mm", label: "mm" }, { value: "cm", label: "cm" }, { value: "m", label: "m" },
    { value: "km", label: "km" }, { value: "in", label: "in" }, { value: "ft", label: "ft" },
    { value: "yd", label: "yd" }, { value: "mi", label: "mi" },
  ],
  mass: [
    { value: "mg", label: "mg" }, { value: "g", label: "g" }, { value: "kg", label: "kg" },
    { value: "t", label: "t" }, { value: "oz", label: "oz" }, { value: "lb", label: "lb" },
  ],
  temperature: [
    { value: "C", label: "°C" }, { value: "F", label: "°F" }, { value: "K", label: "K" },
  ],
};

const UNIT_DEFAULTS: Record<UnitCategory, { from: string; to: string }> = {
  length: { from: "m", to: "ft" },
  mass: { from: "kg", to: "lb" },
  temperature: { from: "C", to: "F" },
};

export function AdvancedCalculator() {
  // Number theory
  const [gcdA, setGcdA] = useState("12");
  const [gcdB, setGcdB] = useState("18");
  const [primeN, setPrimeN] = useState("97");
  const [pfN, setPfN] = useState("360");
  const [permN, setPermN] = useState("5");
  const [permK, setPermK] = useState("2");
  const [ntResult, setNtResult] = useState<Record<string, string | null>>({});

  // Statistics
  const [statsInput, setStatsInput] = useState("1 2 3 4 5");
  const [stats, setStats] = useState<ReturnType<typeof statistics.describeAll> | null>(null);
  const [statsErr, setStatsErr] = useState<string | null>(null);

  // Fractions
  const [fracInput, setFracInput] = useState("0.75");
  const [fracResult, setFracResult] = useState<string | null>(null);

  // Programmer
  const [progValue, setProgValue] = useState("255");
  const [progA, setProgA] = useState("5");
  const [progB, setProgB] = useState("3");
  const [progResult, setProgResult] = useState<Record<string, string | null>>({});

  // Unit conversion (UI-15: Selects per category)
  const [unitVal, setUnitVal] = useState("1");
  const [unitCat, setUnitCat] = useState<UnitCategory>("length");
  const [unitFrom, setUnitFrom] = useState("m");
  const [unitTo, setUnitTo] = useState("ft");
  const [unitResult, setUnitResult] = useState<string | null>(null);

  // Date diff
  const [dateA, setDateA] = useState(new Date().toISOString().slice(0, 10));
  const [dateB, setDateB] = useState(new Date().toISOString().slice(0, 10));
  const [dateResult, setDateResult] = useState<string | null>(null);

  // Random
  const [randMin, setRandMin] = useState("1");
  const [randMax, setRandMax] = useState("100");
  const [randResult, setRandResult] = useState<string | null>(null);

  const runNt = (key: string, fn: () => string) => {
    try {
      setNtResult((p) => ({ ...p, [key]: fn() }));
    } catch (e) {
      setNtResult((p) => ({ ...p, [key]: `Error: ${e instanceof Error ? e.message : e}` }));
    }
  };

  const runStats = () => {
    try {
      const xs = statistics.parseNumberList(statsInput);
      setStats(statistics.describeAll(xs));
      setStatsErr(null);
    } catch (e) {
      setStats(null);
      setStatsErr(e instanceof Error ? e.message : String(e));
    }
  };

  const runFrac = () => {
    try {
      const d = new Decimal(fracInput);
      setFracResult(
        `fraction = ${fractions.toFractionString(d)} | mixed = ${fractions.toMixedNumberString(d)}`,
      );
    } catch (e) {
      setFracResult(`Error: ${e instanceof Error ? e.message : e}`);
    }
  };

  const runProgConvert = () => {
    try {
      const v = programmer.parsePrefixed(progValue);
      setProgResult((p) => ({
        ...p,
        convert: `BIN: ${programmer.toBase(v, 2)}\nOCT: ${programmer.toBase(v, 8)}\nDEC: ${programmer.toBase(v, 10)}\nHEX: ${programmer.toBase(v, 16)}`,
      }));
    } catch (e) {
      setProgResult((p) => ({ ...p, convert: `Error: ${e instanceof Error ? e.message : e}` }));
    }
  };

  const runBitwise = (op: string) => {
    try {
      const a = programmer.parsePrefixed(progA);
      const b = programmer.parsePrefixed(progB);
      let r = 0;
      if (op === "AND") r = programmer.bitwiseAnd(a, b);
      if (op === "OR") r = programmer.bitwiseOr(a, b);
      if (op === "XOR") r = programmer.bitwiseXor(a, b);
      setProgResult((p) => ({ ...p, [op]: `${r} (0x${programmer.toBase(r, 16)}, 0b${programmer.toBase(r, 2)})` }));
    } catch (e) {
      setProgResult((p) => ({ ...p, [op]: `Error: ${e instanceof Error ? e.message : e}` }));
    }
  };

  const runUnit = () => {
    try {
      const v = new Decimal(unitVal);
      if (!v.isFinite()) throw new Error("Not a number");
      const r = units.convert(v.toNumber(), unitFrom, unitTo, unitCat);
      setUnitResult(`${v.toString()} ${unitFrom} = ${r} ${unitTo}`);
    } catch (e) {
      setUnitResult(`Error: ${e instanceof Error ? e.message : e}`);
    }
  };

  const runDate = () => {
    // UI-14 fix: validate both dates before computing.
    const a = new Date(dateA);
    const b = new Date(dateB);
    if (!dateA || !dateB || Number.isNaN(a.getTime()) || Number.isNaN(b.getTime())) {
      setDateResult("Error: please pick two valid dates");
      return;
    }
    const days = Math.round((b.getTime() - a.getTime()) / 86_400_000);
    setDateResult(`${days} days between ${dateA} and ${dateB}`);
  };

  const runRandom = () => {
    // UI-14 fix: validate min ≤ max (previously min>max silently produced
    // values outside the requested range).
    const lo = Number(randMin);
    const hi = Number(randMax);
    if (!Number.isFinite(lo) || !Number.isFinite(hi)) {
      setRandResult("Error: min and max must be numbers");
      return;
    }
    if (lo > hi) {
      setRandResult("Error: min must be ≤ max");
      return;
    }
    const r = Math.floor(Math.random() * (hi - lo + 1)) + lo;
    setRandResult(String(r));
  };

  return (
    // v1.2.0 responsive: single-column accordion on phones/tablets; two
    // columns from lg up (the card widens too — see MODE_CONTAINER), so the
    // eight sections no longer form one very long scroll.
    <Accordion
      type="multiple"
      defaultValue={["number-theory"]}
      className="w-full grid gap-1 lg:grid-cols-2 lg:gap-3 lg:items-start"
    >
      {/* Number theory */}
      <AccordionItem value="number-theory">
        <AccordionTrigger className="text-sm">Number Theory</AccordionTrigger>
        <AccordionContent className="space-y-3">
          <div className="grid grid-cols-2 gap-2">
            <div>
              <Label className="text-xs">a</Label>
              <Input value={gcdA} onChange={(e) => setGcdA(e.target.value)} aria-label="First integer" />
            </div>
            <div>
              <Label className="text-xs">b</Label>
              <Input value={gcdB} onChange={(e) => setGcdB(e.target.value)} aria-label="Second integer" />
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button size="sm" onClick={() => runNt("gcd", () => numberTheory.gcd(gcdA, gcdB))}>GCD</Button>
            <Button size="sm" onClick={() => runNt("lcm", () => numberTheory.lcm(gcdA, gcdB))}>LCM</Button>
          </div>
          <Result label="GCD" value={ntResult.gcd ?? null} />
          <Result label="LCM" value={ntResult.lcm ?? null} />

          <div className="grid grid-cols-2 gap-2">
            <div>
              <Label className="text-xs">n (primality)</Label>
              <Input value={primeN} onChange={(e) => setPrimeN(e.target.value)} aria-label="Integer to test for primality" />
            </div>
            <div className="flex items-end">
              <Button size="sm" onClick={() => runNt("prime", () => (numberTheory.isPrime(primeN) ? "prime" : "composite"))}>isPrime</Button>
            </div>
          </div>
          <Result label="isPrime" value={ntResult.prime ?? null} />

          <div className="grid grid-cols-2 gap-2">
            <div>
              <Label className="text-xs">n (factorisation)</Label>
              <Input value={pfN} onChange={(e) => setPfN(e.target.value)} aria-label="Integer to factorise" />
            </div>
            <div className="flex items-end">
              <Button size="sm" onClick={() => runNt("pf", () => numberTheory.primeFactorizationString(pfN))}>Factorise</Button>
            </div>
          </div>
          <Result label="prime factorisation" value={ntResult.pf ?? null} />

          {/* v1.2.0: n/k + P/C row — the two buttons get an auto-sized cell
              (with wrap fallback on phones) instead of sharing a 1fr cell
              that clipped "C(n,k)" to "C(" in the two-column layout. */}
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto]">
            <div>
              <Label className="text-xs">n</Label>
              <Input value={permN} onChange={(e) => setPermN(e.target.value)} aria-label="n for permutations" />
            </div>
            <div>
              <Label className="text-xs">k</Label>
              <Input value={permK} onChange={(e) => setPermK(e.target.value)} aria-label="k for permutations" />
            </div>
            <div className="col-span-2 sm:col-span-1 flex items-end gap-2">
              <Button size="sm" onClick={() => runNt("perm", () => numberTheory.perm(permN, permK))}>P(n,k)</Button>
              <Button size="sm" onClick={() => runNt("comb", () => numberTheory.comb(permN, permK))}>C(n,k)</Button>
            </div>
          </div>
          <Result label="P(n,k)" value={ntResult.perm ?? null} />
          <Result label="C(n,k)" value={ntResult.comb ?? null} />
        </AccordionContent>
      </AccordionItem>

      {/* Statistics */}
      <AccordionItem value="statistics">
        <AccordionTrigger className="text-sm">Statistics</AccordionTrigger>
        <AccordionContent className="space-y-3">
          <Label className="text-xs" htmlFor="stats-input">Values (comma or space separated)</Label>
          <Input id="stats-input" value={statsInput} onChange={(e) => setStatsInput(e.target.value)} />
          <Button size="sm" onClick={runStats}>Compute</Button>
          {statsErr && <Result label="Error" value={statsErr} />}
          {stats && (
            <div className="grid grid-cols-2 gap-1 text-xs font-mono">
              <div>count: {stats.count}</div>
              <div>sum: {stats.sum}</div>
              <div>mean: {stats.mean}</div>
              <div>median: {stats.median}</div>
              <div>mode: {stats.mode}</div>
              <div>min: {stats.min}</div>
              <div>max: {stats.max}</div>
              <div>range: {stats.range}</div>
              {/* ENG-04b: consistent formatter everywhere (was toFixed(4));
                  ENG-12: single-value sample variance shows "—" not NaN */}
              <div>var (sample): {stats.varianceSample ?? "—"}</div>
              <div>σ (sample): {stats.stddevSample ?? "—"}</div>
              <div>var (pop): {stats.variancePopulation}</div>
              <div>σ (pop): {stats.stddevPopulation}</div>
            </div>
          )}
        </AccordionContent>
      </AccordionItem>

      {/* Fractions */}
      <AccordionItem value="fractions">
        <AccordionTrigger className="text-sm">Fractions</AccordionTrigger>
        <AccordionContent className="space-y-3">
          <Label className="text-xs" htmlFor="frac-input">Decimal value</Label>
          <Input id="frac-input" value={fracInput} onChange={(e) => setFracInput(e.target.value)} />
          <Button size="sm" onClick={runFrac}>Convert</Button>
          <Result label="result" value={fracResult} />
        </AccordionContent>
      </AccordionItem>

      {/* Programmer */}
      <AccordionItem value="programmer">
        <AccordionTrigger className="text-sm">Programmer</AccordionTrigger>
        <AccordionContent className="space-y-3">
          <Label className="text-xs" htmlFor="prog-input">Value (supports 0x/0b/0o prefixes)</Label>
          <Input id="prog-input" value={progValue} onChange={(e) => setProgValue(e.target.value)} />
          <Button size="sm" onClick={runProgConvert}>Convert to all bases</Button>
          <Result label="bases" value={progResult.convert ?? null} />

          <div className="grid grid-cols-2 gap-2">
            <div>
              <Label className="text-xs">a</Label>
              <Input value={progA} onChange={(e) => setProgA(e.target.value)} aria-label="First bitwise operand" />
            </div>
            <div>
              <Label className="text-xs">b</Label>
              <Input value={progB} onChange={(e) => setProgB(e.target.value)} aria-label="Second bitwise operand" />
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button size="sm" onClick={() => runBitwise("AND")}>a AND b</Button>
            <Button size="sm" onClick={() => runBitwise("OR")}>a OR b</Button>
            <Button size="sm" onClick={() => runBitwise("XOR")}>a XOR b</Button>
          </div>
          <Result label="AND" value={progResult.AND ?? null} />
          <Result label="OR" value={progResult.OR ?? null} />
          <Result label="XOR" value={progResult.XOR ?? null} />
        </AccordionContent>
      </AccordionItem>

      {/* Unit conversion — UI-15: Selects per category, reset on switch */}
      <AccordionItem value="units">
        <AccordionTrigger className="text-sm">Unit Conversion</AccordionTrigger>
        <AccordionContent className="space-y-3">
          <div className="grid grid-cols-3 gap-2">
            <div>
              <Label className="text-xs">Value</Label>
              <Input value={unitVal} onChange={(e) => setUnitVal(e.target.value)} aria-label="Value to convert" />
            </div>
            <div>
              <Label className="text-xs">From</Label>
              <Select value={unitFrom} onValueChange={setUnitFrom}>
                <SelectTrigger className="h-9" aria-label="Convert from unit"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {UNIT_OPTIONS[unitCat].map((u) => (
                    <SelectItem key={u.value} value={u.value}>{u.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label className="text-xs">To</Label>
              <Select value={unitTo} onValueChange={setUnitTo}>
                <SelectTrigger className="h-9" aria-label="Convert to unit"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {UNIT_OPTIONS[unitCat].map((u) => (
                    <SelectItem key={u.value} value={u.value}>{u.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <Select
            value={unitCat}
            onValueChange={(v) => {
              const cat = v as UnitCategory;
              setUnitCat(cat);
              setUnitFrom(UNIT_DEFAULTS[cat].from);
              setUnitTo(UNIT_DEFAULTS[cat].to);
            }}
          >
            <SelectTrigger className="h-9" aria-label="Unit category"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="length">length</SelectItem>
              <SelectItem value="mass">mass</SelectItem>
              <SelectItem value="temperature">temperature</SelectItem>
            </SelectContent>
          </Select>
          <Button size="sm" onClick={runUnit}>Convert</Button>
          <Result label="result" value={unitResult} />
        </AccordionContent>
      </AccordionItem>

      {/* Date diff */}
      <AccordionItem value="date">
        <AccordionTrigger className="text-sm">Date Calculation</AccordionTrigger>
        <AccordionContent className="space-y-3">
          <div className="grid grid-cols-2 gap-2">
            <div>
              <Label className="text-xs">From</Label>
              <Input type="date" value={dateA} onChange={(e) => setDateA(e.target.value)} aria-label="Start date" />
            </div>
            <div>
              <Label className="text-xs">To</Label>
              <Input type="date" value={dateB} onChange={(e) => setDateB(e.target.value)} aria-label="End date" />
            </div>
          </div>
          <Button size="sm" onClick={runDate}>Days between</Button>
          <Result label="result" value={dateResult} />
        </AccordionContent>
      </AccordionItem>

      {/* Random */}
      <AccordionItem value="random">
        <AccordionTrigger className="text-sm">Random Number</AccordionTrigger>
        <AccordionContent className="space-y-3">
          <div className="grid grid-cols-2 gap-2">
            <div>
              <Label className="text-xs">Min (inclusive)</Label>
              <Input value={randMin} onChange={(e) => setRandMin(e.target.value)} aria-label="Minimum value" />
            </div>
            <div>
              <Label className="text-xs">Max (inclusive)</Label>
              <Input value={randMax} onChange={(e) => setRandMax(e.target.value)} aria-label="Maximum value" />
            </div>
          </div>
          <Button size="sm" onClick={runRandom}>Generate</Button>
          <Result label="random" value={randResult} />
        </AccordionContent>
      </AccordionItem>
    </Accordion>
  );
}
