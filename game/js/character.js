// Protagonist character (Pip, the lantern-maker's apprentice): movement, stride, and cloak animation.

import { sound } from './audio.js';

export class PipCharacter {
  constructor() {
    this.x = 285;
    this.y = 668;
    this.minX = 95;
    this.maxX = 1140;
    this.speed = 315;
    this.facing = 1; // 1 = right, -1 = left
    this.targetX = null;
    this.onArrive = null;
    this.walkPhase = 0;
    this.idleTime = 0;
    this.stepCooldown = 0;
    this.ripple = null; // { x, y, age }
  }

  walkTo(x, onArrive = null, faceTargetX = null) {
    const clamped = Math.max(this.minX, Math.min(this.maxX, x));
    this.onArrive = () => {
      if (faceTargetX !== null && Math.abs(faceTargetX - this.x) > 4) {
        this.facing = faceTargetX >= this.x ? 1 : -1;
      }
      if (onArrive) onArrive();
    };

    if (Math.abs(clamped - this.x) <= 10) {
      this.targetX = null;
      const cb = this.onArrive;
      this.onArrive = null;
      cb();
      return;
    }

    this.targetX = clamped;
    this.facing = clamped >= this.x ? 1 : -1;
  }

  showWalkRipple(x, y) {
    this.ripple = { x, y, age: 0 };
  }

  isWalking() {
    return this.targetX !== null;
  }

  update(dt) {
    this.idleTime += dt;

    if (this.ripple) {
      this.ripple.age += dt;
      if (this.ripple.age > 0.55) {
        this.ripple = null;
      }
    }

    if (this.targetX === null) {
      this.stepCooldown = 0;
      return;
    }

    const dx = this.targetX - this.x;
    const dist = Math.abs(dx);
    const step = this.speed * dt;

    if (dist <= step) {
      this.x = this.targetX;
      this.targetX = null;
      const cb = this.onArrive;
      this.onArrive = null;
      if (cb) cb();
      return;
    }

    this.x += Math.sign(dx) * step;
    this.walkPhase += dt * 11.5;
    this.stepCooldown -= dt;
    if (this.stepCooldown <= 0) {
      sound.playStep();
      this.stepCooldown = 0.27;
    }
  }
}
