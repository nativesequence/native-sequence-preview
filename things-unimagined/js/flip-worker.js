// ============================================================================
// Things Unimagined — Off-Main-Thread ES Module Web Worker for 2D PIC/FLIP Fluid
// Runs MAC-grid incompressible fluid + particle collision simulation completely
// off the UI thread, exchanging zero-copy Transferable Float32Array buffers.
// ============================================================================

const FLUID_CELL = 0;
const AIR_CELL = 1;
const SOLID_CELL = 2;

const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);
const mix = (a, b, t) => a + (b - a) * t;

class FlipSimWorkerEngine {
  constructor() {
    this.colliders = [];
    this.isFlushing = false;
    this.flushCursor = 0;
    this.emitterPosA = { x: 0, y: 0 };
    this.emitterPosB = { x: 0, y: 0 };
    this.initialized = false;
  }

  init(density, width, height, spacing, particleRadius, maxParticles) {
    this.density = density;
    this.fNumX = Math.max(4, Math.floor(width / spacing) + 1);
    this.fNumY = Math.max(4, Math.floor(height / spacing) + 1);
    this.h = Math.max(width / this.fNumX, height / this.fNumY);
    this.fInvSpacing = 1 / this.h;
    this.fNumCells = this.fNumX * this.fNumY;
    this.tankInnerWidth = (this.fNumX - 2) * this.h;
    this.tankInnerHeight = (this.fNumY - 2) * this.h;

    this.u = new Float32Array(this.fNumCells);
    this.v = new Float32Array(this.fNumCells);
    this.du = new Float32Array(this.fNumCells);
    this.dv = new Float32Array(this.fNumCells);
    this.prevU = new Float32Array(this.fNumCells);
    this.prevV = new Float32Array(this.fNumCells);
    this.p = new Float32Array(this.fNumCells);
    this.s = new Float32Array(this.fNumCells);
    this.cellType = new Int32Array(this.fNumCells);
    this.particleDensity = new Float32Array(this.fNumCells);
    this.particleRestDensity = 0;

    this.maxParticles = maxParticles;
    this.numParticles = maxParticles;
    this.particleRadius = particleRadius;
    this.pInvSpacing = 1 / (2.2 * particleRadius);
    this.pNumX = Math.max(4, Math.floor(width * this.pInvSpacing) + 1);
    this.pNumY = Math.max(4, Math.floor(height * this.pInvSpacing) + 1);
    this.pNumCells = this.pNumX * this.pNumY;

    this.numCellParticles = new Int32Array(this.pNumCells);
    this.firstCellParticle = new Int32Array(this.pNumCells + 1);
    this.cellParticleIds = new Int32Array(maxParticles);

    this.particlePos = new Float32Array(maxParticles * 2);
    this.particlePrevPos = new Float32Array(maxParticles * 2);
    this.particleVel = new Float32Array(maxParticles * 2);
    this.particleInfo = new Float32Array(maxParticles * 2);
    this.colliders = [];

    const n = this.fNumY;
    for (let i = 0; i < this.fNumX; i++) {
      for (let j = 0; j < this.fNumY; j++) {
        let solid = 1.0;
        if (i === 0 || i === this.fNumX - 1 || j === 0) solid = 0.0;
        this.s[i * n + j] = solid;
      }
    }

    // Fisher-Yates shuffled grid spawn so all 4 geometric shapes mix organically
    const cols = Math.ceil(Math.sqrt(maxParticles * (this.tankInnerWidth / Math.max(0.1, this.tankInnerHeight))));
    const dx = this.tankInnerWidth / Math.max(1, cols);
    const dy = this.particleRadius * 2.25;
    const order = new Int32Array(maxParticles);
    for (let i = 0; i < maxParticles; i++) order[i] = i;
    for (let i = maxParticles - 1; i > 0; i--) {
      const j = (Math.random() * (i + 1)) | 0;
      const tmp = order[i];
      order[i] = order[j];
      order[j] = tmp;
    }

    for (let i = 0; i < maxParticles; i++) {
      const slot = order[i];
      const col = slot % cols;
      const row = Math.floor(slot / cols);
      const px = this.h + this.particleRadius + col * dx + (row % 2) * dx * 0.4 + (Math.random() - 0.5) * 0.01;
      const py = this.h + this.particleRadius + row * dy + 0.04;
      const cx = clamp(px, this.h + this.particleRadius, this.h + this.tankInnerWidth - this.particleRadius);
      const cy = clamp(py, this.h + this.particleRadius, this.h + this.tankInnerHeight - this.particleRadius);
      this.particlePos[i * 2] = cx;
      this.particlePos[i * 2 + 1] = cy;
      this.particlePrevPos[i * 2] = cx;
      this.particlePrevPos[i * 2 + 1] = cy;
      this.particleVel[i * 2] = (Math.random() - 0.5) * 0.3;
      this.particleVel[i * 2 + 1] = (Math.random() - 0.5) * 0.3;
      this.particleInfo[i * 2] = Math.random() * Math.PI * 2;
      this.particleInfo[i * 2 + 1] = (Math.random() - 0.5) * 2.5;
    }
    this.flushCursor = 0;
    this.initialized = true;
  }

  simulate(dt, gravity, flipRatio, numPressureIters, numParticleIters, overRelaxation, obstacleX, obstacleY, obstacleRadius, obsVx, obsVy, outPos, outInfo) {
    if (!this.initialized) return;
    const safeDt = Math.min(dt, 1 / 45);

    if (this.isFlushing) {
      const emitCount = Math.min(10, Math.ceil(this.numParticles * 0.018));
      for (let k = 0; k < emitCount; k++) {
        const idx = this.flushCursor % this.numParticles;
        this.flushCursor++;
        const t = k / Math.max(1, emitCount);
        const ex = mix(this.emitterPosA.x, this.emitterPosB.x, t) + (Math.random() - 0.5) * 0.05;
        const ey = mix(this.emitterPosA.y, this.emitterPosB.y, t) + (Math.random() - 0.5) * 0.05;
        this.particlePos[idx * 2] = clamp(ex, this.h + this.particleRadius, this.h + this.tankInnerWidth - this.particleRadius);
        this.particlePos[idx * 2 + 1] = clamp(ey, this.h + this.particleRadius, this.h + this.tankInnerHeight - this.particleRadius);
        this.particleVel[idx * 2] = (Math.random() - 0.5) * 1.4 + obsVx * 0.25;
        this.particleVel[idx * 2 + 1] = (Math.random() - 0.5) * 1.4 + obsVy * 0.25;
      }
    }

    this.integrateParticles(safeDt, gravity);
    this.pushParticlesApart(numParticleIters);
    this.handleParticleCollisions(obstacleX, obstacleY, obstacleRadius, obsVx, obsVy);
    this.transferVelocities(true, flipRatio);
    this.updateParticleDensity();
    this.solveIncompressibility(numPressureIters, safeDt, overRelaxation);
    this.transferVelocities(false, flipRatio);

    for (let i = 0; i < this.numParticles; i++) {
      const px = this.particlePos[i * 2];
      const py = this.particlePos[i * 2 + 1];
      const vx = this.particleVel[i * 2];
      const vy = this.particleVel[i * 2 + 1];
      outPos[i * 2] = mix(this.particlePrevPos[i * 2], px, 0.72);
      outPos[i * 2 + 1] = mix(this.particlePrevPos[i * 2 + 1], py, 0.72);
      this.particlePrevPos[i * 2] = outPos[i * 2];
      this.particlePrevPos[i * 2 + 1] = outPos[i * 2 + 1];

      const torque = (vx * 0.35 - vy * 0.15) * 1.8;
      this.particleInfo[i * 2 + 1] = clamp(this.particleInfo[i * 2 + 1] * 0.96 + torque * safeDt * 5, -10, 10);
      this.particleInfo[i * 2] += this.particleInfo[i * 2 + 1] * safeDt;
      outInfo[i * 2] = this.particleInfo[i * 2];
      outInfo[i * 2 + 1] = this.particleInfo[i * 2 + 1];
    }
  }

  integrateParticles(dt, gravity) {
    for (let i = 0; i < this.numParticles; i++) {
      this.particleVel[i * 2 + 1] += dt * gravity;
      this.particlePos[i * 2] += this.particleVel[i * 2] * dt;
      this.particlePos[i * 2 + 1] += this.particleVel[i * 2 + 1] * dt;
    }
  }

  pushParticlesApart(numIters) {
    this.numCellParticles.fill(0);
    for (let i = 0; i < this.numParticles; i++) {
      const xi = clamp(Math.floor(this.particlePos[i * 2] * this.pInvSpacing), 0, this.pNumX - 1);
      const yi = clamp(Math.floor(this.particlePos[i * 2 + 1] * this.pInvSpacing), 0, this.pNumY - 1);
      this.numCellParticles[xi * this.pNumY + yi]++;
    }
    let first = 0;
    for (let i = 0; i < this.pNumCells; i++) {
      first += this.numCellParticles[i];
      this.firstCellParticle[i] = first;
    }
    this.firstCellParticle[this.pNumCells] = first;

    for (let i = 0; i < this.numParticles; i++) {
      const xi = clamp(Math.floor(this.particlePos[i * 2] * this.pInvSpacing), 0, this.pNumX - 1);
      const yi = clamp(Math.floor(this.particlePos[i * 2 + 1] * this.pInvSpacing), 0, this.pNumY - 1);
      const cellNr = xi * this.pNumY + yi;
      this.firstCellParticle[cellNr]--;
      this.cellParticleIds[this.firstCellParticle[cellNr]] = i;
    }

    const minDist = 2.05 * this.particleRadius;
    const minDist2 = minDist * minDist;

    for (let iter = 0; iter < numIters; iter++) {
      for (let i = 0; i < this.numParticles; i++) {
        const px = this.particlePos[i * 2];
        const py = this.particlePos[i * 2 + 1];
        const pxi = Math.floor(px * this.pInvSpacing);
        const pyi = Math.floor(py * this.pInvSpacing);
        const x0 = Math.max(pxi - 1, 0);
        const y0 = Math.max(pyi - 1, 0);
        const x1 = Math.min(pxi + 1, this.pNumX - 1);
        const y1 = Math.min(pyi + 1, this.pNumY - 1);

        for (let xi = x0; xi <= x1; xi++) {
          for (let yi = y0; yi <= y1; yi++) {
            const cellNr = xi * this.pNumY + yi;
            const start = this.firstCellParticle[cellNr];
            const end = this.firstCellParticle[cellNr + 1];
            for (let k = start; k < end; k++) {
              const id = this.cellParticleIds[k];
              if (id === i) continue;
              const qx = this.particlePos[id * 2];
              const qy = this.particlePos[id * 2 + 1];
              let dx = qx - px;
              let dy = qy - py;
              const d2 = dx * dx + dy * dy;
              if (d2 > minDist2 || d2 < 1e-8) continue;
              const d = Math.sqrt(d2);
              const s = (0.5 * (minDist - d)) / d;
              dx *= s;
              dy *= s;
              this.particlePos[i * 2] -= dx;
              this.particlePos[i * 2 + 1] -= dy;
              this.particlePos[id * 2] += dx;
              this.particlePos[id * 2 + 1] += dy;
            }
          }
        }
      }
    }
  }

  handleParticleCollisions(obsX, obsY, obsR, obsVx, obsVy) {
    const h = this.h;
    const r = this.particleRadius;
    const minDist = obsR + r;
    const minDist2 = minDist * minDist;
    const minX = h + r;
    const maxX = (this.fNumX - 1) * h - r;
    const minY = h + r;
    const maxY = (this.fNumY - 1) * h - r;

    for (let i = 0; i < this.numParticles; i++) {
      let x = this.particlePos[i * 2];
      let y = this.particlePos[i * 2 + 1];

      if (obsR > 0.001) {
        const dx = x - obsX;
        const dy = y - obsY;
        const d2 = dx * dx + dy * dy;
        if (d2 < minDist2 && d2 > 1e-6) {
          const d = Math.sqrt(d2);
          const nx = dx / d;
          const ny = dy / d;
          x = obsX + nx * minDist;
          y = obsY + ny * minDist;
          this.particleVel[i * 2] = obsVx * 0.55 + nx * 0.45;
          this.particleVel[i * 2 + 1] = obsVy * 0.55 + ny * 0.45;
          this.particleInfo[i * 2 + 1] += (nx * obsVy - ny * obsVx) * 0.5;
        }
      }

      for (let c = 0; c < this.colliders.length; c++) {
        const col = this.colliders[c];
        const cx = clamp(x, col.x, col.x + col.w);
        const cy = clamp(y, col.y, col.y + col.h);
        const dx = x - cx;
        const dy = y - cy;
        const d2 = dx * dx + dy * dy;
        if (d2 < r * r) {
          if (d2 > 1e-6) {
            const d = Math.sqrt(d2);
            x = cx + (dx / d) * r;
            y = cy + (dy / d) * r;
          } else {
            y = col.y + col.h + r;
          }
          if (this.particleVel[i * 2 + 1] < 0) this.particleVel[i * 2 + 1] *= -0.25;
        }
      }

      if (x < minX) { x = minX; this.particleVel[i * 2] = Math.abs(this.particleVel[i * 2]) * 0.3; }
      if (x > maxX) { x = maxX; this.particleVel[i * 2] = -Math.abs(this.particleVel[i * 2]) * 0.3; }
      if (y < minY) { y = minY; this.particleVel[i * 2 + 1] = Math.abs(this.particleVel[i * 2 + 1]) * 0.2; }
      if (y > maxY) { y = maxY; this.particleVel[i * 2 + 1] = -Math.abs(this.particleVel[i * 2 + 1]) * 0.2; }

      this.particlePos[i * 2] = x;
      this.particlePos[i * 2 + 1] = y;
    }
  }

  updateParticleDensity() {
    const n = this.fNumY;
    const h = this.h;
    const h1 = this.fInvSpacing;
    const h2 = 0.5 * h;
    const d = this.particleDensity;
    d.fill(0);

    for (let i = 0; i < this.numParticles; i++) {
      const x = clamp(this.particlePos[i * 2], h, (this.fNumX - 1) * h);
      const y = clamp(this.particlePos[i * 2 + 1], h, (this.fNumY - 1) * h);
      const x0 = Math.min(Math.floor((x - h2) * h1), this.fNumX - 2);
      const tx = (x - h2 - x0 * h) * h1;
      const x1 = Math.min(x0 + 1, this.fNumX - 2);
      const y0 = Math.min(Math.floor((y - h2) * h1), this.fNumY - 2);
      const ty = (y - h2 - y0 * h) * h1;
      const y1 = Math.min(y0 + 1, this.fNumY - 2);
      const sx = 1 - tx;
      const sy = 1 - ty;
      d[x0 * n + y0] += sx * sy;
      d[x1 * n + y0] += tx * sy;
      d[x1 * n + y1] += tx * ty;
      d[x0 * n + y1] += sx * ty;
    }

    if (this.particleRestDensity === 0) {
      let sum = 0;
      let numFluid = 0;
      for (let i = 0; i < this.fNumCells; i++) {
        if (this.cellType[i] === FLUID_CELL) {
          sum += d[i];
          numFluid++;
        }
      }
      if (numFluid > 0) this.particleRestDensity = sum / numFluid;
    }
  }

  transferVelocities(toGrid, flipRatio) {
    const n = this.fNumY;
    const h = this.h;
    const h1 = this.fInvSpacing;
    const h2 = 0.5 * h;

    if (toGrid) {
      this.prevU.set(this.u);
      this.prevV.set(this.v);
      this.du.fill(0);
      this.dv.fill(0);
      this.u.fill(0);
      this.v.fill(0);
      for (let i = 0; i < this.fNumCells; i++) {
        this.cellType[i] = this.s[i] === 0 ? SOLID_CELL : AIR_CELL;
      }
      for (let i = 0; i < this.numParticles; i++) {
        const xi = clamp(Math.floor(this.particlePos[i * 2] * h1), 0, this.fNumX - 1);
        const yi = clamp(Math.floor(this.particlePos[i * 2 + 1] * h1), 0, this.fNumY - 1);
        const cellNr = xi * n + yi;
        if (this.cellType[cellNr] === AIR_CELL) this.cellType[cellNr] = FLUID_CELL;
      }
    }

    for (let comp = 0; comp < 2; comp++) {
      const dx = comp === 0 ? 0 : h2;
      const dy = comp === 0 ? h2 : 0;
      const f = comp === 0 ? this.u : this.v;
      const prevF = comp === 0 ? this.prevU : this.prevV;
      const d = comp === 0 ? this.du : this.dv;

      for (let i = 0; i < this.numParticles; i++) {
        const x = clamp(this.particlePos[i * 2], h, (this.fNumX - 1) * h);
        const y = clamp(this.particlePos[i * 2 + 1], h, (this.fNumY - 1) * h);
        const x0 = Math.min(Math.floor((x - dx) * h1), this.fNumX - 2);
        const tx = (x - dx - x0 * h) * h1;
        const x1 = Math.min(x0 + 1, this.fNumX - 2);
        const y0 = Math.min(Math.floor((y - dy) * h1), this.fNumY - 2);
        const ty = (y - dy - y0 * h) * h1;
        const y1 = Math.min(y0 + 1, this.fNumY - 2);
        const sx = 1 - tx;
        const sy = 1 - ty;
        const d0 = sx * sy, d1 = tx * sy, d2 = tx * ty, d3 = sx * ty;
        const nr0 = x0 * n + y0, nr1 = x1 * n + y0, nr2 = x1 * n + y1, nr3 = x0 * n + y1;

        if (toGrid) {
          const pv = this.particleVel[i * 2 + comp];
          f[nr0] += pv * d0; d[nr0] += d0;
          f[nr1] += pv * d1; d[nr1] += d1;
          f[nr2] += pv * d2; d[nr2] += d2;
          f[nr3] += pv * d3; d[nr3] += d3;
        } else {
          const offset = comp === 0 ? n : 1;
          const v0 = this.cellType[nr0] !== AIR_CELL || this.cellType[nr0 - offset] !== AIR_CELL ? 1 : 0;
          const v1 = this.cellType[nr1] !== AIR_CELL || this.cellType[nr1 - offset] !== AIR_CELL ? 1 : 0;
          const v2 = this.cellType[nr2] !== AIR_CELL || this.cellType[nr2 - offset] !== AIR_CELL ? 1 : 0;
          const v3 = this.cellType[nr3] !== AIR_CELL || this.cellType[nr3 - offset] !== AIR_CELL ? 1 : 0;
          const vSum = v0 * d0 + v1 * d1 + v2 * d2 + v3 * d3;
          if (vSum > 0) {
            const picV = (v0 * d0 * f[nr0] + v1 * d1 * f[nr1] + v2 * d2 * f[nr2] + v3 * d3 * f[nr3]) / vSum;
            const corr =
              (v0 * d0 * (f[nr0] - prevF[nr0]) +
                v1 * d1 * (f[nr1] - prevF[nr1]) +
                v2 * d2 * (f[nr2] - prevF[nr2]) +
                v3 * d3 * (f[nr3] - prevF[nr3])) /
              vSum;
            const flipV = this.particleVel[i * 2 + comp] + corr;
            this.particleVel[i * 2 + comp] = (1 - flipRatio) * picV + flipRatio * flipV;
          }
        }
      }

      if (toGrid) {
        for (let i = 0; i < f.length; i++) {
          if (d[i] > 0) f[i] /= d[i];
        }
        for (let i = 0; i < this.fNumX; i++) {
          for (let j = 0; j < this.fNumY; j++) {
            const solid = this.cellType[i * n + j] === SOLID_CELL;
            if (solid || (i > 0 && this.cellType[(i - 1) * n + j] === SOLID_CELL)) this.u[i * n + j] = this.prevU[i * n + j];
            if (solid || (j > 0 && this.cellType[i * n + j - 1] === SOLID_CELL)) this.v[i * n + j] = this.prevV[i * n + j];
          }
        }
      }
    }
  }

  solveIncompressibility(numIters, dt, overRelaxation) {
    this.p.fill(0);
    this.prevU.set(this.u);
    this.prevV.set(this.v);
    const n = this.fNumY;
    const cp = (this.density * this.h) / dt;

    for (let iter = 0; iter < numIters; iter++) {
      for (let i = 1; i < this.fNumX - 1; i++) {
        for (let j = 1; j < this.fNumY - 1; j++) {
          const center = i * n + j;
          if (this.cellType[center] !== FLUID_CELL) continue;
          const left = (i - 1) * n + j;
          const right = (i + 1) * n + j;
          const bottom = i * n + j - 1;
          const top = i * n + j + 1;
          const sx0 = this.s[left], sx1 = this.s[right], sy0 = this.s[bottom], sy1 = this.s[top];
          const sSum = sx0 + sx1 + sy0 + sy1;
          if (sSum === 0) continue;

          let div = this.u[right] - this.u[center] + this.v[top] - this.v[center];
          if (this.particleRestDensity > 0) {
            const comp = this.particleDensity[center] - this.particleRestDensity;
            if (comp > 0) div -= 1.0 * comp;
          }
          const p = (-div / sSum) * overRelaxation;
          this.p[center] += cp * p;
          this.u[center] -= sx0 * p;
          this.u[right] += sx1 * p;
          this.v[center] -= sy0 * p;
          this.v[top] += sy1 * p;
        }
      }
    }
  }
}

const sim = new FlipSimWorkerEngine();

self.onmessage = (e) => {
  const msg = e.data;
  if (!msg) return;
  if (msg.type === 'init') {
    sim.init(msg.density, msg.width, msg.height, msg.spacing, msg.particleRadius, msg.maxParticles);
    if (msg.colliders) sim.colliders = msg.colliders;
    const outPos = new Float32Array(sim.particlePos);
    const outInfo = new Float32Array(sim.particleInfo);
    self.postMessage(
      {
        type: 'ready',
        h: sim.h,
        tankInnerWidth: sim.tankInnerWidth,
        tankInnerHeight: sim.tankInnerHeight,
        pos: outPos,
        info: outInfo
      },
      [outPos.buffer, outInfo.buffer]
    );
  } else if (msg.type === 'step') {
    sim.isFlushing = msg.isFlushing;
    sim.emitterPosA.x = msg.emitAx;
    sim.emitterPosA.y = msg.emitAy;
    sim.emitterPosB.x = msg.emitBx;
    sim.emitterPosB.y = msg.emitBy;
    const outPos = msg.posBuf;
    const outInfo = msg.infoBuf;
    sim.simulate(
      msg.dt,
      msg.gravity,
      msg.flipRatio,
      msg.pressureIters,
      msg.particleIters,
      msg.overRelax,
      msg.obsX,
      msg.obsY,
      msg.obsR,
      msg.obsVx,
      msg.obsVy,
      outPos,
      outInfo
    );
    self.postMessage({ type: 'frame', pos: outPos, info: outInfo }, [outPos.buffer, outInfo.buffer]);
  }
};
