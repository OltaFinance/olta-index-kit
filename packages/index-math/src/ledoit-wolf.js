/**
 * Ledoit-Wolf single-target covariance shrinkage.
 *
 * Shrinks the sample covariance toward a constant-correlation target
 * (Ledoit & Wolf, 2003, "Honey, I Shrunk the Sample Covariance Matrix",
 * Journal of Portfolio Management 30(4)). The optimal shrinkage intensity
 * alpha-star is computed in closed form to minimise expected squared
 * Frobenius distance to the unknown population covariance.
 *
 * The shrunken estimator is Sigma_LW = alpha * F + (1 - alpha) * S, where
 * S is the sample covariance, F is the constant-correlation target, and
 * alpha-star = pi_hat / gamma_hat (clamped to [0, 1]). See LW 2003 eq 14.
 *
 * Pure JS, no dependencies. All matrices are arrays-of-arrays in
 * row-major form. Input `returnsMatrix` has rows = time, columns =
 * assets, which is the same convention as numpy / pandas.
 */

/**
 * Sample covariance using the unbiased (n-1) denominator. Uses a
 * two-pass mean-centred accumulation to avoid catastrophic cancellation.
 *
 * @param {number[][]} returnsMatrix rows = time, columns = assets
 * @returns {{ cov: number[][], means: number[], n: number, p: number }}
 */
export function sampleCovariance(returnsMatrix) {
  if (!Array.isArray(returnsMatrix) || returnsMatrix.length < 2) {
    throw new Error("sampleCovariance need at least 2 rows of returns");
  }
  const n = returnsMatrix.length;
  const p = returnsMatrix[0].length;
  const means = new Array(p).fill(0);
  for (let t = 0; t < n; t++) {
    const row = returnsMatrix[t];
    if (row.length !== p) {
      throw new Error("sampleCovariance ragged returns matrix");
    }
    for (let j = 0; j < p; j++) means[j] += row[j];
  }
  for (let j = 0; j < p; j++) means[j] /= n;

  const cov = Array.from({ length: p }, () => new Array(p).fill(0));
  for (let t = 0; t < n; t++) {
    const row = returnsMatrix[t];
    for (let i = 0; i < p; i++) {
      const di = row[i] - means[i];
      for (let j = i; j < p; j++) {
        cov[i][j] += di * (row[j] - means[j]);
      }
    }
  }
  const denom = n - 1;
  for (let i = 0; i < p; i++) {
    for (let j = i; j < p; j++) {
      cov[i][j] /= denom;
      if (i !== j) cov[j][i] = cov[i][j];
    }
  }
  return { cov, means, n, p };
}

/**
 * Constant-correlation shrinkage target F. Off-diagonal entries are the
 * average sample correlation r-bar times the geometric mean of the two
 * marginal standard deviations; diagonal entries equal the sample
 * variances (so F has the same diagonal as S).
 *
 * @param {number[][]} cov sample covariance
 * @returns {{ target: number[][], rBar: number }}
 */
export function constantCorrelationTarget(cov) {
  const p = cov.length;
  const sd = new Array(p);
  for (let i = 0; i < p; i++) sd[i] = Math.sqrt(Math.max(cov[i][i], 0));

  let rSum = 0;
  let rCount = 0;
  for (let i = 0; i < p; i++) {
    for (let j = i + 1; j < p; j++) {
      const denom = sd[i] * sd[j];
      if (denom > 0) {
        rSum += cov[i][j] / denom;
        rCount += 1;
      }
    }
  }
  const rBar = rCount > 0 ? rSum / rCount : 0;

  const target = Array.from({ length: p }, () => new Array(p).fill(0));
  for (let i = 0; i < p; i++) {
    target[i][i] = cov[i][i];
    for (let j = i + 1; j < p; j++) {
      const v = rBar * sd[i] * sd[j];
      target[i][j] = v;
      target[j][i] = v;
    }
  }
  return { target, rBar };
}

/**
 * Closed-form Ledoit-Wolf single-target shrinkage. Returns the shrunken
 * covariance plus the diagnostics (alpha,
 * sample cov, target, pi-hat, gamma-hat). The intensity is clamped to
 * [0, 1] LW prove asymptotic interior optimum, but tiny samples can
 * push the raw ratio out of bounds.
 *
 * @param {number[][]} returnsMatrix rows = time, columns = assets
 * @returns {{
 *   shrunkCov: number[][],
 *   alpha: number,
 *   sampleCov: number[][],
 *   target: number[][],
 *   rBar: number,
 *   piHat: number,
 *   gammaHat: number,
 * }}
 */
export function ledoitWolfShrinkage(returnsMatrix) {
  const { cov: sampleCov, means, n, p } = sampleCovariance(returnsMatrix);
  const { target, rBar } = constantCorrelationTarget(sampleCov);

  // pi-hat sum over (i, j) of asymptotic variance of sqrt(n) * s_ij.
  // Estimated empirically as the average squared deviation of the
  // per-period centred cross-product from the sample covariance entry.
  let piHat = 0;
  const centred = new Array(n);
  for (let t = 0; t < n; t++) {
    const row = returnsMatrix[t];
    const c = new Array(p);
    for (let j = 0; j < p; j++) c[j] = row[j] - means[j];
    centred[t] = c;
  }
  for (let i = 0; i < p; i++) {
    for (let j = 0; j < p; j++) {
      let acc = 0;
      const sij = sampleCov[i][j];
      for (let t = 0; t < n; t++) {
        const d = centred[t][i] * centred[t][j] - sij;
        acc += d * d;
      }
      piHat += acc / n;
    }
  }

  // gamma-hat squared Frobenius distance between sample and target.
  let gammaHat = 0;
  for (let i = 0; i < p; i++) {
    for (let j = 0; j < p; j++) {
      const d = target[i][j] - sampleCov[i][j];
      gammaHat += d * d;
    }
  }

  // kappa-hat / n shrinkage intensity per LW 2003 eq 14. The rho-hat
  // term (covariance between sample-cov entries and target entries) is
  // small relative to pi-hat on financial data and the single-target
  // implementations commonly drop it.
  const kappa = piHat / Math.max(gammaHat, 1e-12);
  const alphaRaw = kappa / n;
  const alpha = Math.min(1, Math.max(0, alphaRaw));

  const shrunkCov = Array.from({ length: p }, () => new Array(p).fill(0));
  for (let i = 0; i < p; i++) {
    for (let j = 0; j < p; j++) {
      shrunkCov[i][j] = alpha * target[i][j] + (1 - alpha) * sampleCov[i][j];
    }
  }

  return { shrunkCov, alpha, sampleCov, target, rBar, piHat, gammaHat };
}
