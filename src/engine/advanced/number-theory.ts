// engine/advanced/number-theory.ts
// Single source of truth for integer number-theory computations.
//
// ENG-02/ENG-09 fix: every function operates on BigInt end-to-end so results
// are exact for arbitrarily large integers. The previous implementation
// converted inputs to float64 (`Number(x)`), silently losing precision above
// 2^53 — e.g. isPrime(1000000000000000003) wrongly returned false.
// The engine's expression functions (isprime, pfact, gcd, lcm, p, c) now
// import from this module, so the UI and the expression engine can never
// drift apart.

import { EvaluationError } from "../parser/errors";

/** Largest k for which P(n,k)/C(n,k) products are computed (DoS guard). */
export const PERM_COMB_K_LIMIT = 20000;
/** Trial-division bound for factorization before giving up on hard cofactors. */
const FACTOR_BOUND = 10_000_000n;

/** Parse an exact integer from string|number|bigint. Throws on non-integers. */
export function toBigInt(n: string | number | bigint, what = "input"): bigint {
  const s = typeof n === "bigint" ? n.toString() : String(n).trim();
  if (!/^[+-]?\d+$/.test(s) || /^[+-]?0+\d/.test(s)) {
    throw new EvaluationError("DOMAIN_ERROR", `${what} must be an integer (got '${s}')`);
  }
  return BigInt(s);
}

export function gcdBig(a: bigint, b: bigint): bigint {
  let x = a < 0n ? -a : a;
  let y = b < 0n ? -b : b;
  while (y !== 0n) {
    const t = y;
    y = x % y;
    x = t;
  }
  return x;
}

export function lcmBig(a: bigint, b: bigint): bigint {
  if (a === 0n || b === 0n) return 0n;
  const g = gcdBig(a, b);
  return ((a < 0n ? -a : a) * (b < 0n ? -b : b)) / g;
}

function powMod(base: bigint, exp: bigint, mod: bigint): bigint {
  let result = 1n;
  let b = base % mod;
  let e = exp;
  while (e > 0n) {
    if (e & 1n) result = (result * b) % mod;
    b = (b * b) % mod;
    e >>= 1n;
  }
  return result;
}

/**
 * Deterministic Miller-Rabin for n < 3,317,044,064,679,887,385,961,981 (~3.3e24)
 * using the first 12 primes as witnesses; still reliable (not just probabilistic
 * in practice) for larger inputs. Exact and fast for any 64-bit-range integer.
 */
export function isPrimeBig(n: bigint): boolean {
  if (n < 2n) return false;
  const smallPrimes = [2n, 3n, 5n, 7n, 11n, 13n, 17n, 19n, 23n, 29n, 31n, 37n];
  for (const p of smallPrimes) {
    if (n === p) return true;
    if (n % p === 0n) return false;
  }
  // write n-1 = d * 2^s
  let d = n - 1n;
  let s = 0n;
  while (d % 2n === 0n) {
    d /= 2n;
    s += 1n;
  }
  witnessLoop: for (const a of smallPrimes) {
    let x = powMod(a, d, n);
    if (x === 1n || x === n - 1n) continue;
    for (let i = 1n; i < s; i++) {
      x = (x * x) % n;
      if (x === n - 1n) continue witnessLoop;
    }
    return false;
  }
  return true;
}

/**
 * Prime factorization by trial division. Throws a friendly error when the
 * remaining cofactor has two factors both above FACTOR_BOUND (factoring such
 * semiprimes is computationally infeasible — we refuse instead of hanging).
 */
export function primeFactorizationBig(n: bigint): bigint[] {
  if (n < 2n) return [];
  let k = n;
  const factors: bigint[] = [];
  for (const p of [2n, 3n]) {
    while (k % p === 0n) {
      factors.push(p);
      k /= p;
    }
  }
  let i = 5n;
  let step = 2n;
  while (i * i <= k && i <= FACTOR_BOUND) {
    while (k % i === 0n) {
      factors.push(i);
      k /= i;
    }
    i += step;
    step = 6n - step; // alternate +2/+4 (6k±1 wheel)
  }
  if (k > 1n) {
    if (k <= (FACTOR_BOUND + 1n) * (FACTOR_BOUND + 1n) || isPrimeBig(k)) {
      factors.push(k);
    } else {
      throw new EvaluationError(
        "OVERFLOW",
        "Number has prime factors too large to compute"
      );
    }
  }
  return factors;
}

export function primeFactorizationStringBig(n: bigint): string {
  const factors = primeFactorizationBig(n);
  if (factors.length === 0) return `${n} is not factorable`;
  const counts = new Map<bigint, number>();
  for (const f of factors) counts.set(f, (counts.get(f) ?? 0) + 1);
  return [...counts.entries()]
    .map(([p, e]) => (e === 1 ? p.toString() : `${p}^${e}`))
    .join(" × ");
}

export function permBig(n: bigint, k: bigint): bigint {
  if (k < 0n || k > n) {
    throw new EvaluationError("DOMAIN_ERROR", "Invalid arguments to P(n,k)");
  }
  if (k > BigInt(PERM_COMB_K_LIMIT)) {
    throw new EvaluationError("OVERFLOW", "P(n,k) with k > 20000 is too large to compute");
  }
  let result = 1n;
  for (let i = 0n; i < k; i++) {
    result *= n - i;
  }
  return result;
}

export function combBig(n: bigint, k: bigint): bigint {
  if (k < 0n || k > n) {
    throw new EvaluationError("DOMAIN_ERROR", "Invalid arguments to C(n,k)");
  }
  if (k > BigInt(PERM_COMB_K_LIMIT)) {
    throw new EvaluationError("OVERFLOW", "C(n,k) with k > 20000 is too large to compute");
  }
  const smallK = k < n - k ? k : n - k;
  let result = 1n;
  for (let i = 1n; i <= smallK; i++) {
    // exact at every step: result = C(n - smallK + i, i)
    result = (result * (n - smallK + i)) / i;
  }
  return result;
}

// ---------------------------------------------------------------------------
// Back-compat wrappers used by the Advanced UI. They accept strings (free-text
// inputs) so no float64 conversion ever happens (ENG-09).
// ---------------------------------------------------------------------------

export function gcd(a: string | number | bigint, b: string | number | bigint): string {
  return gcdBig(toBigInt(a, "gcd argument"), toBigInt(b, "gcd argument")).toString();
}

export function lcm(a: string | number | bigint, b: string | number | bigint): string {
  return lcmBig(toBigInt(a, "lcm argument"), toBigInt(b, "lcm argument")).toString();
}

export function isPrime(n: string | number | bigint): boolean {
  return isPrimeBig(toBigInt(n, "isprime argument"));
}

export function primeFactorizationString(n: string | number | bigint): string {
  return primeFactorizationStringBig(toBigInt(n, "factorization argument"));
}

export function perm(n: string | number | bigint, k: string | number | bigint): string {
  return permBig(toBigInt(n, "P(n,k) n"), toBigInt(k, "P(n,k) k")).toString();
}

export function comb(n: string | number | bigint, k: string | number | bigint): string {
  return combBig(toBigInt(n, "C(n,k) n"), toBigInt(k, "C(n,k) k")).toString();
}

export const numberTheory = {
  gcd,
  lcm,
  isPrime,
  primeFactorizationString,
  perm,
  comb,
};
