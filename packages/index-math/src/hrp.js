/**
 * Hierarchical Risk Parity portfolio construction.
 *
 * Implements Marcos Lopez de Prado (2016, "Building Diversified
 * Portfolios that Outperform Out of Sample", Journal of Portfolio
 * Management 42(4)). The pipeline is three steps:
 *
 *   Step 1 cluster assets via single-linkage hierarchical clustering
 *            on the correlation-distance metric
 *            d_ij = sqrt(0.5 * (1 - corr_ij)).
 *   Step 2 quasi-diagonalize the cov matrix by reading off the leaves
 *            of the dendrogram in cluster order.
 *   Step 3 recursive bisection split the sorted index in half at
 *            each level, allocate inverse-variance within each side and
 *            equal-weight between the two sides.
 *
 * Pure JS, no ml-hclust dependency. Single-linkage is implemented from
 * scratch using a priority-scan over the active cluster pairs. Inputs
 * are arrays-of-arrays in row-major form.
 */

import { ledoitWolfShrinkage, sampleCovariance } from "./ledoit-wolf.js";

/**
 * Convert a correlation matrix to a distance matrix using de Prado's
 * d_ij = sqrt(0.5 * (1 - corr_ij)). The metric is bounded in [0, 1] for
 * any valid correlation in [-1, 1] and is a proper metric (symmetric,
 * non-negative, triangle inequality holds).
 *
 * @param {number[][]} corrMatrix
 * @returns {number[][]}
 */
export function correlationToDistance(corrMatrix) {
  const n = corrMatrix.length;
  const dist = Array.from({ length: n }, () => new Array(n).fill(0));
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) {
      const r = Math.max(-1, Math.min(1, corrMatrix[i][j]));
      dist[i][j] = Math.sqrt(Math.max(0, 0.5 * (1 - r)));
    }
  }
  return dist;
}

/**
 * Covariance-to-correlation conversion. Safe against zero variances.
 *
 * @param {number[][]} cov
 * @returns {number[][]}
 */
function covToCorr(cov) {
  const n = cov.length;
  const sd = new Array(n);
  for (let i = 0; i < n; i++) sd[i] = Math.sqrt(Math.max(cov[i][i], 0));
  const corr = Array.from({ length: n }, () => new Array(n).fill(0));
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) {
      const denom = sd[i] * sd[j];
      corr[i][j] = denom > 0 ? cov[i][j] / denom : (i === j ? 1 : 0);
    }
  }
  return corr;
}

/**
 * Single-linkage hierarchical clustering. Returns a SciPy-style linkage
 * matrix each row is [leftId, rightId, distance, size]. Cluster ids
 * 0..n-1 are the original leaves; merged clusters receive ids n, n+1,
 * ..., 2n-2 in order of creation.
 *
 * Implementation is O(n^3) using direct minimum-pair scan. Fine for
 * small universes (n <= 50) and avoids the complexity of nearest-neighbour
 * chain or SLINK. Numerical stability is good because single-linkage
 * uses min() rather than sums.
 *
 * @param {number[][]} distMatrix
 * @returns {number[][]} linkage rows
 */
export function singleLinkageCluster(distMatrix) {
  const n = distMatrix.length;
  if (n < 2) return [];
  // Working copy only the upper triangle is read.
  const d = distMatrix.map((row) => row.slice());
  const active = new Array(n).fill(true);
  const id = new Array(n);
  const size = new Array(n).fill(1);
  for (let i = 0; i < n; i++) id[i] = i;
  const linkage = [];

  for (let step = 0; step < n - 1; step++) {
    let bestI = -1;
    let bestJ = -1;
    let bestD = Infinity;
    for (let i = 0; i < d.length; i++) {
      if (!active[i]) continue;
      for (let j = i + 1; j < d.length; j++) {
        if (!active[j]) continue;
        if (d[i][j] < bestD) {
          bestD = d[i][j];
          bestI = i;
          bestJ = j;
        }
      }
    }
    if (bestI < 0) break;

    const newId = n + step;
    const newSize = size[bestI] + size[bestJ];
    linkage.push([id[bestI], id[bestJ], bestD, newSize]);

    // Single-linkage update d(new, k) = min(d(bestI, k), d(bestJ, k)).
    for (let k = 0; k < d.length; k++) {
      if (!active[k] || k === bestI || k === bestJ) continue;
      const dk = Math.min(d[bestI][k], d[bestJ][k]);
      d[bestI][k] = dk;
      d[k][bestI] = dk;
    }
    id[bestI] = newId;
    size[bestI] = newSize;
    active[bestJ] = false;
  }
  return linkage;
}

/**
 * Quasi-diagonalize walk the linkage matrix to produce the leaf order
 * that puts similar assets adjacent. This is the canonical de Prado
 * Snippet 16.2 in JS form.
 *
 * @param {number[][]} linkage rows from singleLinkageCluster
 * @param {number} n number of original leaves
 * @returns {number[]} sortedIndex (length n, permutation of 0..n-1)
 */
export function quasiDiagonalize(linkage, n) {
  if (n <= 1) return [0];
  // Each linkage row at step s creates cluster (n + s).
  let order = [linkage[linkage.length - 1][0], linkage[linkage.length - 1][1]];
  let changed = true;
  while (changed) {
    changed = false;
    const next = [];
    for (const item of order) {
      if (item < n) {
        next.push(item);
      } else {
        const row = linkage[item - n];
        next.push(row[0], row[1]);
        changed = true;
      }
    }
    order = next;
  }
  return order;
}

/**
 * Cluster variance under inverse-variance weighting w_i ~ 1 / var_i,
 * then v_cluster = w' Sigma w. This is the building block for HRP's
 * recursive bisection step.
 *
 * @param {number[][]} cov full covariance
 * @param {number[]} indices subset of asset indices
 * @returns {number} variance scalar
 */
function clusterVariance(cov, indices) {
  const m = indices.length;
  if (m === 0) return 0;
  const invVar = new Array(m);
  let s = 0;
  for (let k = 0; k < m; k++) {
    const v = Math.max(cov[indices[k]][indices[k]], 1e-12);
    invVar[k] = 1 / v;
    s += invVar[k];
  }
  const w = invVar.map((x) => x / s);
  let acc = 0;
  for (let i = 0; i < m; i++) {
    for (let j = 0; j < m; j++) {
      acc += w[i] * w[j] * cov[indices[i]][indices[j]];
    }
  }
  return acc;
}

/**
 * HRP recursive bisection allocation. Walks the sorted index by halving
 * each cluster, computing the inverse-variance scalar on each half, and
 * scaling the running weights by (1 - alpha) on the left and alpha on
 * the right, where alpha = v_left / (v_left + v_right).
 *
 * @param {number[][]} cov full covariance matrix
 * @param {number[]} sortedIndex permutation of 0..n-1
 * @returns {number[]} weights (length n, sums to 1)
 */
export function hrpWeights(cov, sortedIndex) {
  const n = cov.length;
  const w = new Array(n).fill(1);
  let clusters = [sortedIndex.slice()];
  while (clusters.length > 0) {
    const next = [];
    for (const c of clusters) {
      if (c.length <= 1) continue;
      const mid = Math.floor(c.length / 2);
      const left = c.slice(0, mid);
      const right = c.slice(mid);
      const vL = clusterVariance(cov, left);
      const vR = clusterVariance(cov, right);
      const alpha = 1 - vL / Math.max(vL + vR, 1e-12);
      for (const idx of left) w[idx] *= alpha;
      for (const idx of right) w[idx] *= 1 - alpha;
      next.push(left, right);
    }
    clusters = next;
  }
  // Renormalise guards against floating drift across deep trees.
  let total = 0;
  for (let i = 0; i < n; i++) total += w[i];
  if (total > 0) {
    for (let i = 0; i < n; i++) w[i] /= total;
  }
  return w;
}

/**
 * High-level entry returns matrix in, HRP portfolio out. By default
 * applies Ledoit-Wolf single-target shrinkage to the covariance before
 * clustering; pass
 * `useShrinkage = false` to use the raw sample covariance instead.
 *
 * @param {number[][]} returnsMatrix rows = time, columns = assets
 * @param {boolean} [useShrinkage=true]
 * @returns {{
 *   weights: number[],
 *   sortedIndex: number[],
 *   shrinkageAlpha: number,
 *   clusterTree: number[][],
 *   cov: number[][],
 * }}
 */
export function buildHrpPortfolio(returnsMatrix, useShrinkage = true) {
  let cov;
  let shrinkageAlpha = 0;
  if (useShrinkage) {
    const lw = ledoitWolfShrinkage(returnsMatrix);
    cov = lw.shrunkCov;
    shrinkageAlpha = lw.alpha;
  } else {
    cov = sampleCovariance(returnsMatrix).cov;
  }
  const corr = covToCorr(cov);
  const dist = correlationToDistance(corr);
  const clusterTree = singleLinkageCluster(dist);
  const sortedIndex = quasiDiagonalize(clusterTree, cov.length);
  const weights = hrpWeights(cov, sortedIndex);
  return { weights, sortedIndex, shrinkageAlpha, clusterTree, cov };
}
