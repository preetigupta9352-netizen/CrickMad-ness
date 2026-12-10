import { useCallback, useEffect, useRef, useState } from 'react';

export type BallPhase =
  | 'idle'
  | 'dragging'
  | 'bouncing'
  | 'charging'
  | 'nuke'
  | 'reassembling';

interface LogoBallPhysicsProps {
  logoSrc: string;
  anchorEl: HTMLElement | null;
  phase: BallPhase;
  dragPoint: { x: number; y: number } | null;
  launchVelocity: { vx: number; vy: number } | null;
  onFinish: () => void;
  onPhaseChange: (phase: BallPhase) => void;
}

interface ObstacleRect {
  left: number;
  top: number;
  right: number;
  bottom: number;
  width: number;
  height: number;
}

interface Shockwave {
  x: number;
  y: number;
  r: number;
  maxR: number;
  alpha: number;
  color: string;
  lineWidth: number;
}

interface Spark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  color: string;
}

interface HitHighlight {
  left: number;
  top: number;
  width: number;
  height: number;
  alpha: number;
  color: string;
}

interface LogoFragment {
  /** Pixel box inside the circular sprite canvas */
  sx: number;
  sy: number;
  sw: number;
  sh: number;
  /** Offset from final target center (normalized to sprite size) */
  ox: number;
  oy: number;
  /** Current world position */
  x: number;
  y: number;
  vx: number;
  vy: number;
  rot: number;
  vrot: number;
  startX: number;
  startY: number;
  startRot: number;
  delay: number;
  glowColor: string;
}

const BOOM_COLORS = ['#FF2E7E', '#FFB156', '#8A2EFF', '#FF4DC4', '#FFF2A6'];

function playSynthBoom(kind: 'bounce' | 'charge' | 'nuke' | 'snap', intensity = 1) {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(ctx.destination);

    if (kind === 'bounce') {
      const vol = Math.min(0.18, 0.06 + intensity * 0.03);
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(140 + Math.min(260, intensity * 35), now);
      osc.frequency.exponentialRampToValueAtTime(38, now + 0.13);
      gain.gain.setValueAtTime(vol, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
      osc.start(now);
      osc.stop(now + 0.15);
    } else if (kind === 'charge') {
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(90, now);
      osc.frequency.exponentialRampToValueAtTime(640, now + 0.34);
      gain.gain.setValueAtTime(0.06, now);
      gain.gain.linearRampToValueAtTime(0.18, now + 0.32);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.36);
      osc.start(now);
      osc.stop(now + 0.37);
    } else if (kind === 'nuke') {
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(120, now);
      osc.frequency.exponentialRampToValueAtTime(22, now + 0.75);
      gain.gain.setValueAtTime(0.28, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.78);
      osc.start(now);
      osc.stop(now + 0.8);
    } else {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(520, now);
      osc.frequency.exponentialRampToValueAtTime(1040, now + 0.12);
      gain.gain.setValueAtTime(0.09, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
      osc.start(now);
      osc.stop(now + 0.17);
    }

    window.setTimeout(() => {
      void ctx.close().catch(() => {});
    }, 950);
  } catch {
    // Ignore autoplay / restricted audio environments
  }
}

function scanObstacles(excludeEl: HTMLElement | null): ObstacleRect[] {
  const nodes = document.querySelectorAll<HTMLElement>(
    'header button, nav button, main button, main a, [role="tab"]'
  );
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const list: ObstacleRect[] = [];

  for (let i = 0; i < nodes.length; i += 1) {
    const el = nodes[i];
    if (el.dataset.ballIgnore === 'true') continue;
    if (excludeEl && (el === excludeEl || el.contains(excludeEl))) continue;
    const r = el.getBoundingClientRect();
    if (r.width < 22 || r.height < 18) continue;
    if (r.width > vw * 0.72 || r.height > vh * 0.45) continue;
    if (r.right < 0 || r.left > vw || r.bottom < 0 || r.top > vh) continue;
    list.push({
      left: r.left,
      top: r.top,
      right: r.right,
      bottom: r.bottom,
      width: r.width,
      height: r.height,
    });
    if (list.length >= 90) break;
  }
  return list;
}

export default function LogoBallPhysics({
  logoSrc,
  anchorEl,
  phase,
  dragPoint,
  launchVelocity,
  onFinish,
  onPhaseChange,
}: LogoBallPhysicsProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const spriteRef = useRef<HTMLCanvasElement | null>(null);
  const [hudStats, setHudStats] = useState({ bounces: 0, speedMult: 1 });

  // Live physics refs so rAF runs at silky 60fps without React re-render overhead
  const phaseRef = useRef<BallPhase>(phase);
  phaseRef.current = phase;
  const dragRef = useRef(dragPoint);
  dragRef.current = dragPoint;
  const anchorRef = useRef(anchorEl);
  anchorRef.current = anchorEl;

  const ballRef = useRef({
    x: 40,
    y: 32,
    vx: 0,
    vy: 0,
    r: 24,
    rot: 0,
    vrot: 0.08,
    baseSpeed: 540,
    bounces: 0,
    speedMult: 1,
    shake: 0,
    flash: 0,
    flashColor: '#FF2E7E',
    phaseTime: 0,
    trail: [] as { x: number; y: number; r: number }[],
    shockwaves: [] as Shockwave[],
    sparks: [] as Spark[],
    highlights: [] as HitHighlight[],
    fragments: [] as LogoFragment[],
    obstacles: [] as ObstacleRect[],
    lastScanTime: 0,
    lastHitIdx: -1,
    lastHitCooldown: 0,
  });

  // Pre-build a crisp circular 128x128 sprite of the user's logo
  useEffect(() => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.src = logoSrc;
    img.onload = () => {
      const size = 128;
      const off = document.createElement('canvas');
      off.width = size;
      off.height = size;
      const octx = off.getContext('2d');
      if (!octx) return;
      octx.beginPath();
      octx.arc(size / 2, size / 2, size / 2, 0, Math.PI * 2);
      octx.closePath();
      octx.clip();
      octx.drawImage(img, 0, 0, size, size);
      spriteRef.current = off;
    };
  }, [logoSrc]);

  const clearShake = useCallback(() => {
    document.body.style.transform = '';
    document.body.style.willChange = '';
  }, []);

  // Trigger STOP!!!!!!!! -> Nuclear charge -> Nuke detonation -> Fragment reassembly
  const triggerNukeStop = useCallback(() => {
    if (phaseRef.current !== 'bouncing') return;
    const b = ballRef.current;
    b.phaseTime = 0;
    b.vx = 0;
    b.vy = 0;
    b.shake = 10;
    playSynthBoom('charge', 1.4);
    onPhaseChange('charging');
  }, [onPhaseChange]);

  // Seed launch when transitioning into 'bouncing'
  useEffect(() => {
    if (phase === 'bouncing' && launchVelocity) {
      const b = ballRef.current;
      const startPt = dragRef.current ?? {
        x: window.innerWidth * 0.25,
        y: window.innerHeight * 0.25,
      };
      b.x = startPt.x;
      b.y = startPt.y;
      b.r = 25;
      let vx = launchVelocity.vx;
      let vy = launchVelocity.vy;
      let mag = Math.hypot(vx, vy);
      if (mag < 480) {
        const ang = mag > 10 ? Math.atan2(vy, vx) : 0.65;
        mag = 620;
        vx = Math.cos(ang) * mag;
        vy = Math.sin(ang) * mag;
      } else if (mag > 1350) {
        const scale = 1350 / mag;
        vx *= scale;
        vy *= scale;
        mag = 1350;
      }
      b.vx = vx;
      b.vy = vy;
      b.baseSpeed = mag;
      b.bounces = 0;
      b.speedMult = 1;
      b.rot = 0;
      b.vrot = 0.22;
      b.trail = [];
      b.shockwaves = [];
      b.sparks = [];
      b.highlights = [];
      b.fragments = [];
      b.shake = 6;
      b.flash = 0.15;
      b.flashColor = '#FF4DC4';
      b.obstacles = scanObstacles(anchorRef.current);
      b.lastScanTime = performance.now();
      b.lastHitIdx = -1;
      b.lastHitCooldown = 0;
      setHudStats({ bounces: 0, speedMult: 1 });
      playSynthBoom('bounce', 1);
    }
  }, [phase, launchVelocity]);

  // Main animation loop (active whenever phase !== 'idle')
  useEffect(() => {
    if (phase === 'idle') {
      clearShake();
      return;
    }

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(window.innerWidth * dpr);
      canvas.height = Math.floor(window.innerHeight * dpr);
      canvas.style.width = `${window.innerWidth}px`;
      canvas.style.height = `${window.innerHeight}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);

    let rafId = 0;
    let lastTs = performance.now();
    let hudTimer = 0;

    const spawnBoom = (
      x: number,
      y: number,
      color: string,
      power: number,
      sparkCount: number
    ) => {
      const b = ballRef.current;
      b.shockwaves.push({
        x,
        y,
        r: b.r * 0.7,
        maxR: 90 + power * 55,
        alpha: 0.9,
        color,
        lineWidth: 2.5 + power * 1.4,
      });
      for (let i = 0; i < sparkCount; i += 1) {
        const ang = Math.random() * Math.PI * 2;
        const spd = 120 + Math.random() * (320 + power * 160);
        b.sparks.push({
          x,
          y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd,
          life: 0,
          maxLife: 0.25 + Math.random() * 0.35,
          size: 2 + Math.random() * (3.5 + power),
          color: BOOM_COLORS[Math.floor(Math.random() * BOOM_COLORS.length)],
        });
      }
      b.shake = Math.min(28, b.shake + 5 + power * 4.5);
      b.flash = Math.min(0.42, Math.max(b.flash, 0.1 + power * 0.05));
      b.flashColor = color;
    };

    const getAnchorCenter = () => {
      const el = anchorRef.current;
      if (el) {
        const r = el.getBoundingClientRect();
        return {
          x: r.left + r.width / 2,
          y: r.top + r.height / 2,
          size: Math.max(r.width, 36),
        };
      }
      return { x: 40, y: 32, size: 36 };
    };

    const buildLogoFragments = (originX: number, originY: number) => {
      const grid = 13; // ~132 circular logo shards — crisp & silky smooth
      const spriteSize = 128;
      const cell = spriteSize / grid;
      const half = grid / 2;
      const frags: LogoFragment[] = [];

      for (let gy = 0; gy < grid; gy += 1) {
        for (let gx = 0; gx < grid; gx += 1) {
          const dx = gx + 0.5 - half;
          const dy = gy + 0.5 - half;
          if (Math.hypot(dx, dy) > half + 0.15) continue;

          const ang = Math.atan2(dy, dx) + (Math.random() - 0.5) * 0.7;
          const distForce = 420 + Math.random() * 980;
          frags.push({
            sx: gx * cell,
            sy: gy * cell,
            sw: cell,
            sh: cell,
            ox: (gx + 0.5 - half) / grid,
            oy: (gy + 0.5 - half) / grid,
            x: originX + dx * 3,
            y: originY + dy * 3,
            vx: Math.cos(ang) * distForce,
            vy: Math.sin(ang) * distForce,
            rot: (Math.random() - 0.5) * 2,
            vrot: (Math.random() - 0.5) * 18,
            startX: originX,
            startY: originY,
            startRot: 0,
            delay: Math.random() * 0.18,
            glowColor: BOOM_COLORS[Math.floor(Math.random() * BOOM_COLORS.length)],
          });
        }
      }
      return frags;
    };

    const drawBallSprite = (
      x: number,
      y: number,
      radius: number,
      rot: number,
      heat: number
    ) => {
      ctx.save();
      ctx.translate(x, y);

      // Heat aura glow as speed increases
      const glowRadius = radius * (1.55 + Math.min(1.4, heat * 0.35));
      const grad = ctx.createRadialGradient(0, 0, radius * 0.4, 0, 0, glowRadius);
      grad.addColorStop(0, heat > 2 ? 'rgba(255,240,140,0.9)' : 'rgba(255,46,126,0.75)');
      grad.addColorStop(0.55, 'rgba(138,46,255,0.35)');
      grad.addColorStop(1, 'rgba(255,46,126,0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(0, 0, glowRadius, 0, Math.PI * 2);
      ctx.fill();

      ctx.rotate(rot);
      const sprite = spriteRef.current;
      if (sprite) {
        ctx.drawImage(sprite, -radius, -radius, radius * 2, radius * 2);
      } else {
        ctx.fillStyle = '#FF2E7E';
        ctx.beginPath();
        ctx.arc(0, 0, radius, 0, Math.PI * 2);
        ctx.fill();
      }

      // Crisp glowing rim
      ctx.strokeStyle = heat > 2.5 ? '#FFF3B0' : 'rgba(255, 77, 196, 0.85)';
      ctx.lineWidth = heat > 2.5 ? 2.5 : 1.5;
      ctx.beginPath();
      ctx.arc(0, 0, radius, 0, Math.PI * 2);
      ctx.stroke();

      ctx.restore();
    };

    const tick = (now: number) => {
      const dt = Math.min(0.032, Math.max(0.004, (now - lastTs) / 1000));
      lastTs = now;
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const b = ballRef.current;
      const curPhase = phaseRef.current;

      ctx.clearRect(0, 0, vw, vh);

      // Apply screen shake cleanly
      if (b.shake > 0.2) {
        const sx = (Math.random() - 0.5) * b.shake * 2;
        const sy = (Math.random() - 0.5) * b.shake * 2;
        document.body.style.transform = `translate3d(${sx.toFixed(1)}px, ${sy.toFixed(1)}px, 0)`;
        b.shake *= Math.pow(0.04, dt);
      } else if (document.body.style.transform) {
        document.body.style.transform = '';
      }

      // Screen flash boom overlay
      if (b.flash > 0.005) {
        ctx.save();
        ctx.globalAlpha = b.flash;
        ctx.fillStyle = b.flashColor;
        ctx.fillRect(0, 0, vw, vh);
        ctx.restore();
        b.flash *= Math.pow(0.025, dt);
      }

      // Highlighted bounced UI options
      for (let i = b.highlights.length - 1; i >= 0; i -= 1) {
        const h = b.highlights[i];
        ctx.save();
        ctx.globalAlpha = h.alpha;
        ctx.strokeStyle = h.color;
        ctx.lineWidth = 3;
        ctx.shadowColor = h.color;
        ctx.shadowBlur = 16;
        ctx.strokeRect(h.left - 2, h.top - 2, h.width + 4, h.height + 4);
        ctx.fillStyle = h.color;
        ctx.globalAlpha = h.alpha * 0.22;
        ctx.fillRect(h.left, h.top, h.width, h.height);
        ctx.restore();
        h.alpha -= dt * 2.4;
        if (h.alpha <= 0) b.highlights.splice(i, 1);
      }

      if (curPhase === 'dragging') {
        const anchor = getAnchorCenter();
        const pt = dragRef.current ?? anchor;
        // Glowing neon slingshot tether
        ctx.save();
        const stretch = Math.hypot(pt.x - anchor.x, pt.y - anchor.y);
        const lineGrad = ctx.createLinearGradient(anchor.x, anchor.y, pt.x, pt.y);
        lineGrad.addColorStop(0, 'rgba(255, 177, 86, 0.35)');
        lineGrad.addColorStop(0.5, 'rgba(255, 46, 126, 0.85)');
        lineGrad.addColorStop(1, 'rgba(138, 46, 255, 0.95)');
        ctx.strokeStyle = lineGrad;
        ctx.lineWidth = Math.max(2, Math.min(6, 2 + stretch / 80));
        ctx.setLineDash([8, 6]);
        ctx.beginPath();
        ctx.moveTo(anchor.x, anchor.y);
        ctx.lineTo(pt.x, pt.y);
        ctx.stroke();
        ctx.setLineDash([]);

        // Empty pulsing socket at navbar
        ctx.strokeStyle = 'rgba(255, 77, 196, 0.7)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(anchor.x, anchor.y, anchor.size * 0.5, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();

        b.rot += dt * 7;
        drawBallSprite(pt.x, pt.y, 26, b.rot, Math.min(2, stretch / 180));

        // Hint pill near ball
        ctx.save();
        ctx.font = '700 11px "Plus Jakarta Sans", system-ui, sans-serif';
        ctx.fillStyle = '#FFE3F1';
        ctx.textAlign = 'center';
        ctx.fillText('RELEASE TO THROW!', pt.x, pt.y + 44);
        ctx.restore();
      } else if (curPhase === 'bouncing') {
        // Rescan UI options every 1.2s in case user scrolls or layout changes
        if (now - b.lastScanTime > 1200) {
          b.obstacles = scanObstacles(anchorRef.current);
          b.lastScanTime = now;
        }
        if (b.lastHitCooldown > 0) b.lastHitCooldown -= dt;

        // Subtle continuous acceleration + bounce acceleration
        const maxSpeed = 2850;
        const accel = 1 + dt * 0.085;
        b.vx *= accel;
        b.vy *= accel;

        const speedNow = Math.hypot(b.vx, b.vy);
        if (speedNow > maxSpeed) {
          const s = maxSpeed / speedNow;
          b.vx *= s;
          b.vy *= s;
        }

        // Sub-step movement so high-speed ball never tunnels through buttons!
        const steps = Math.max(1, Math.min(8, Math.ceil((Math.hypot(b.vx, b.vy) * dt) / 14)));
        const subDt = dt / steps;
        let didBounce = false;

        for (let s = 0; s < steps; s += 1) {
          b.x += b.vx * subDt;
          b.y += b.vy * subDt;

          // Viewport wall collisions
          if (b.x - b.r < 0) {
            b.x = b.r;
            b.vx = Math.abs(b.vx) * 1.055;
            didBounce = true;
          } else if (b.x + b.r > vw) {
            b.x = vw - b.r;
            b.vx = -Math.abs(b.vx) * 1.055;
            didBounce = true;
          }
          if (b.y - b.r < 0) {
            b.y = b.r;
            b.vy = Math.abs(b.vy) * 1.055;
            didBounce = true;
          } else if (b.y + b.r > vh) {
            b.y = vh - b.r;
            b.vy = -Math.abs(b.vy) * 1.055;
            didBounce = true;
          }

          if (didBounce) {
            b.bounces += 1;
            const c = BOOM_COLORS[b.bounces % BOOM_COLORS.length];
            const mult = Math.hypot(b.vx, b.vy) / Math.max(400, b.baseSpeed);
            spawnBoom(b.x, b.y, c, Math.min(4, mult), 14);
            playSynthBoom('bounce', Math.min(4, mult));
            break;
          }

          // Circle vs UI option/button AABB collisions
          for (let i = 0; i < b.obstacles.length; i += 1) {
            if (i === b.lastHitIdx && b.lastHitCooldown > 0) continue;
            const o = b.obstacles[i];
            const closestX = Math.max(o.left, Math.min(b.x, o.right));
            const closestY = Math.max(o.top, Math.min(b.y, o.bottom));
            const dx = b.x - closestX;
            const dy = b.y - closestY;
            const distSq = dx * dx + dy * dy;

            if (distSq < b.r * b.r) {
              const dist = Math.sqrt(distSq) || 0.001;
              let nx = dx / dist;
              let ny = dy / dist;
              // If center is inside rect, push out along shortest axis
              if (distSq < 0.01) {
                const overlapL = Math.abs(b.x - o.left);
                const overlapR = Math.abs(o.right - b.x);
                const overlapT = Math.abs(b.y - o.top);
                const overlapB = Math.abs(o.bottom - b.y);
                const m = Math.min(overlapL, overlapR, overlapT, overlapB);
                if (m === overlapL) {
                  nx = -1;
                  ny = 0;
                } else if (m === overlapR) {
                  nx = 1;
                  ny = 0;
                } else if (m === overlapT) {
                  nx = 0;
                  ny = -1;
                } else {
                  nx = 0;
                  ny = 1;
                }
              }

              // Reflect velocity and boost speed on bounce!
              const dot = b.vx * nx + b.vy * ny;
              if (dot < 0) {
                b.vx = (b.vx - 2 * dot * nx) * 1.07;
                b.vy = (b.vy - 2 * dot * ny) * 1.07;
              } else {
                b.vx *= -1.05;
                b.vy *= -1.05;
              }
              b.x = closestX + nx * (b.r + 2);
              b.y = closestY + ny * (b.r + 2);
              b.lastHitIdx = i;
              b.lastHitCooldown = 0.08;
              b.bounces += 1;

              const color = BOOM_COLORS[b.bounces % BOOM_COLORS.length];
              const mult = Math.hypot(b.vx, b.vy) / Math.max(400, b.baseSpeed);
              b.highlights.push({
                left: o.left,
                top: o.top,
                width: o.width,
                height: o.height,
                alpha: 1,
                color,
              });
              spawnBoom(closestX, closestY, color, Math.min(4.5, mult + 0.5), 18);
              playSynthBoom('bounce', Math.min(4.5, mult + 0.4));
              didBounce = true;
              break;
            }
          }
          if (didBounce) break;
        }

        const clampedSpeed = Math.hypot(b.vx, b.vy);
        if (clampedSpeed > maxSpeed) {
          const s = maxSpeed / clampedSpeed;
          b.vx *= s;
          b.vy *= s;
        }
        b.speedMult = Number((Math.hypot(b.vx, b.vy) / 520).toFixed(1));
        b.vrot = 0.14 + Math.min(0.95, b.speedMult * 0.12);
        b.rot += b.vrot;

        // Motion trail
        b.trail.push({ x: b.x, y: b.y, r: b.r });
        const maxTrail = Math.min(20, 8 + Math.floor(b.speedMult * 2));
        while (b.trail.length > maxTrail) b.trail.shift();

        for (let i = 0; i < b.trail.length; i += 1) {
          const t = b.trail[i];
          const ratio = (i + 1) / b.trail.length;
          ctx.save();
          ctx.globalAlpha = ratio * 0.34;
          ctx.fillStyle = i % 2 === 0 ? '#FF2E7E' : '#FFB156';
          ctx.beginPath();
          ctx.arc(t.x, t.y, t.r * ratio * 0.92, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }

        drawBallSprite(b.x, b.y, b.r, b.rot, b.speedMult);

        hudTimer += dt;
        if (hudTimer > 0.08) {
          hudTimer = 0;
          setHudStats({ bounces: b.bounces, speedMult: b.speedMult });
        }
      } else if (curPhase === 'charging') {
        b.phaseTime += dt;
        const progress = Math.min(1, b.phaseTime / 0.38);
        const jitter = progress * 10;
        const cx = b.x + (Math.random() - 0.5) * jitter;
        const cy = b.y + (Math.random() - 0.5) * jitter;
        const radius = b.r * (1 + progress * 1.45);
        b.shake = 6 + progress * 18;
        b.rot += dt * (18 + progress * 45);

        // Contracting nuclear energy rings
        ctx.save();
        ctx.strokeStyle = '#FFF5B8';
        ctx.lineWidth = 4;
        ctx.globalAlpha = 0.85;
        ctx.beginPath();
        ctx.arc(cx, cy, Math.max(radius, 180 * (1 - progress)), 0, Math.PI * 2);
        ctx.stroke();

        // Blinding core halo
        const coreGrad = ctx.createRadialGradient(cx, cy, 4, cx, cy, radius * 2.6);
        coreGrad.addColorStop(0, `rgba(255,255,255,${0.35 + progress * 0.65})`);
        coreGrad.addColorStop(0.45, 'rgba(255,177,86,0.75)');
        coreGrad.addColorStop(0.75, 'rgba(255,46,126,0.45)');
        coreGrad.addColorStop(1, 'rgba(138,46,255,0)');
        ctx.fillStyle = coreGrad;
        ctx.beginPath();
        ctx.arc(cx, cy, radius * 2.6, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        drawBallSprite(cx, cy, radius, b.rot, 5);

        if (b.phaseTime >= 0.38) {
          // DETONATE NUKE!
          b.phaseTime = 0;
          b.shake = 42;
          b.flash = 0.95;
          b.flashColor = '#FFF9E6';
          b.fragments = buildLogoFragments(b.x, b.y);
          b.trail = [];
          const maxDim = Math.hypot(vw, vh);
          b.shockwaves.push(
            { x: b.x, y: b.y, r: 24, maxR: maxDim * 0.95, alpha: 1, color: '#FFFFFF', lineWidth: 16 },
            { x: b.x, y: b.y, r: 14, maxR: maxDim * 0.8, alpha: 0.95, color: '#FFB156', lineWidth: 11 },
            { x: b.x, y: b.y, r: 8, maxR: maxDim * 0.65, alpha: 0.9, color: '#FF2E7E', lineWidth: 9 }
          );
          for (let i = 0; i < 95; i += 1) {
            const ang = Math.random() * Math.PI * 2;
            const spd = 220 + Math.random() * 1150;
            b.sparks.push({
              x: b.x,
              y: b.y,
              vx: Math.cos(ang) * spd,
              vy: Math.sin(ang) * spd,
              life: 0,
              maxLife: 0.55 + Math.random() * 0.65,
              size: 3 + Math.random() * 7,
              color: BOOM_COLORS[Math.floor(Math.random() * BOOM_COLORS.length)],
            });
          }
          playSynthBoom('nuke', 3);
          onPhaseChange('nuke');
        }
      } else if (curPhase === 'nuke') {
        b.phaseTime += dt;
        const blastP = Math.min(1, b.phaseTime / 0.85);

        // Expanding glowing nuclear fireball bloom
        if (blastP < 0.85) {
          const fireR = 45 + blastP * 420;
          ctx.save();
          const fg = ctx.createRadialGradient(b.x, b.y, 10, b.x, b.y, fireR);
          fg.addColorStop(0, `rgba(255,255,255,${(1 - blastP) * 0.9})`);
          fg.addColorStop(0.28, `rgba(255,215,100,${(1 - blastP) * 0.85})`);
          fg.addColorStop(0.6, `rgba(255,46,126,${(1 - blastP) * 0.55})`);
          fg.addColorStop(1, 'rgba(138,46,255,0)');
          ctx.fillStyle = fg;
          ctx.beginPath();
          ctx.arc(b.x, b.y, fireR, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }

        // Update & draw flying logo fragments blasting outward
        const sprite = spriteRef.current;
        const fragDrawScale = 0.42;
        for (let i = 0; i < b.fragments.length; i += 1) {
          const f = b.fragments[i];
          f.x += f.vx * dt;
          f.y += f.vy * dt;
          // Air drag slows fragments cleanly before reassembly
          const drag = Math.pow(0.08, dt);
          f.vx *= drag;
          f.vy *= drag;
          f.rot += f.vrot * dt;

          // Keep fragments inside screen margins so user watches them all fly back
          if (f.x < 12) {
            f.x = 12;
            f.vx = Math.abs(f.vx) * 0.6;
          } else if (f.x > vw - 12) {
            f.x = vw - 12;
            f.vx = -Math.abs(f.vx) * 0.6;
          }
          if (f.y < 12) {
            f.y = 12;
            f.vy = Math.abs(f.vy) * 0.6;
          } else if (f.y > vh - 12) {
            f.y = vh - 12;
            f.vy = -Math.abs(f.vy) * 0.6;
          }

          ctx.save();
          ctx.translate(f.x, f.y);
          ctx.rotate(f.rot);
          ctx.shadowColor = f.glowColor;
          ctx.shadowBlur = 8;
          const dw = f.sw * fragDrawScale;
          const dh = f.sh * fragDrawScale;
          if (sprite) {
            ctx.drawImage(sprite, f.sx, f.sy, f.sw, f.sh, -dw / 2, -dh / 2, dw, dh);
          } else {
            ctx.fillStyle = f.glowColor;
            ctx.fillRect(-dw / 2, -dh / 2, dw, dh);
          }
          ctx.restore();
        }

        if (b.phaseTime >= 0.85) {
          // Snapshot each fragment's start pos for smooth magnetic reassembly
          for (let i = 0; i < b.fragments.length; i += 1) {
            const f = b.fragments[i];
            f.startX = f.x;
            f.startY = f.y;
            f.startRot = f.rot;
          }
          b.phaseTime = 0;
          onPhaseChange('reassembling');
        }
      } else if (curPhase === 'reassembling') {
        b.phaseTime += dt;
        const anchor = getAnchorCenter();
        const totalDur = 1.25;
        const sprite = spriteRef.current;

        // Glowing target portal in the navbar logo slot
        const overall = Math.min(1, b.phaseTime / totalDur);
        ctx.save();
        ctx.strokeStyle = `rgba(255, 177, 86, ${0.3 + overall * 0.7})`;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(anchor.x, anchor.y, anchor.size * (0.55 + (1 - overall) * 0.5), 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();

        for (let i = 0; i < b.fragments.length; i += 1) {
          const f = b.fragments[i];
          const localT = Math.max(
            0,
            Math.min(1, (b.phaseTime - f.delay) / (totalDur - 0.18))
          );
          // Smooth quintic ease-in-out with slight swirl arc
          const ease =
            localT < 0.5
              ? 4 * localT * localT * localT
              : 1 - Math.pow(-2 * localT + 2, 3) / 2;

          const targetX = anchor.x + f.ox * anchor.size;
          const targetY = anchor.y + f.oy * anchor.size;
          const swirl = Math.sin(localT * Math.PI) * 42 * (i % 2 === 0 ? 1 : -1);
          const dx = targetX - f.startX;
          const dy = targetY - f.startY;
          const len = Math.hypot(dx, dy) || 1;
          const perpX = -dy / len;
          const perpY = dx / len;

          const curX = f.startX + dx * ease + perpX * swirl;
          const curY = f.startY + dy * ease + perpY * swirl;
          const curRot = f.startRot * (1 - ease);

          // Tiny magnetic spark trail while traveling back
          if (localT > 0.05 && localT < 0.92 && i % 2 === 0) {
            ctx.save();
            ctx.globalAlpha = (1 - ease) * 0.45;
            ctx.strokeStyle = f.glowColor;
            ctx.lineWidth = 1.4;
            ctx.beginPath();
            ctx.moveTo(curX, curY);
            ctx.lineTo(curX - dx * 0.04, curY - dy * 0.04);
            ctx.stroke();
            ctx.restore();
          }

          const cellTarget = (anchor.size / 13) * 1.12;
          const dw = f.sw * 0.42 * (1 - ease) + cellTarget * ease;
          const dh = f.sh * 0.42 * (1 - ease) + cellTarget * ease;

          ctx.save();
          ctx.translate(curX, curY);
          ctx.rotate(curRot);
          if (sprite) {
            ctx.drawImage(sprite, f.sx, f.sy, f.sw, f.sh, -dw / 2, -dh / 2, dw, dh);
          } else {
            ctx.fillStyle = f.glowColor;
            ctx.fillRect(-dw / 2, -dh / 2, dw, dh);
          }
          ctx.restore();
        }

        if (b.phaseTime >= totalDur + 0.08) {
          clearShake();
          playSynthBoom('snap', 1);
          onFinish();
          return;
        }
      }

      // Draw shockwave rings
      for (let i = b.shockwaves.length - 1; i >= 0; i -= 1) {
        const sw = b.shockwaves[i];
        sw.r += (sw.maxR - sw.r) * Math.min(1, dt * 8.5) + dt * 120;
        sw.alpha -= dt * (curPhase === 'nuke' ? 1.35 : 2.8);
        if (sw.alpha <= 0) {
          b.shockwaves.splice(i, 1);
          continue;
        }
        ctx.save();
        ctx.globalAlpha = Math.max(0, sw.alpha);
        ctx.strokeStyle = sw.color;
        ctx.lineWidth = sw.lineWidth * Math.max(0.15, sw.alpha);
        ctx.beginPath();
        ctx.arc(sw.x, sw.y, sw.r, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // Draw sparks
      for (let i = b.sparks.length - 1; i >= 0; i -= 1) {
        const sp = b.sparks[i];
        sp.life += dt;
        if (sp.life >= sp.maxLife) {
          b.sparks.splice(i, 1);
          continue;
        }
        sp.x += sp.vx * dt;
        sp.y += sp.vy * dt;
        sp.vx *= Math.pow(0.18, dt);
        sp.vy *= Math.pow(0.18, dt);
        const alpha = 1 - sp.life / sp.maxLife;
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.fillStyle = sp.color;
        ctx.beginPath();
        ctx.arc(sp.x, sp.y, sp.size * alpha, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      clearShake();
    };
  }, [phase, clearShake, onFinish, onPhaseChange]);

  if (phase === 'idle') return null;

  return (
    <div className="fixed inset-0 z-[900] pointer-events-none select-none overflow-hidden">
      <canvas ref={canvasRef} className="block h-full w-full" />

      {phase === 'bouncing' && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 pointer-events-auto flex flex-col items-center gap-2">
          <div className="rounded-lg border border-white/15 bg-[#0B0810]/85 px-3 py-1 font-mono text-[11px] font-bold tracking-wider text-[#FFB156] backdrop-blur-md">
            BOUNCES: {hudStats.bounces} · SPEED: {hudStats.speedMult.toFixed(1)}x
            {hudStats.speedMult >= 3 ? ' · OVERDRIVE' : ''}
          </div>
          <button
            type="button"
            data-ball-ignore="true"
            onClick={triggerNukeStop}
            className="cursor-pointer rounded-2xl border-2 border-[#FFF3B0] bg-gradient-to-r from-[#FF0055] via-[#FF2E7E] to-[#FF7A00] px-8 py-3.5 font-display text-lg sm:text-xl font-black tracking-wider text-white shadow-[0_0_36px_rgba(255,46,126,0.9)] animate-pulse hover:scale-105 active:scale-95 transition-transform"
          >
            STOP!!!!!!!!
          </button>
        </div>
      )}

      {(phase === 'charging' || phase === 'nuke') && (
        <div className="fixed bottom-8 left-1/2 -translate-x-1/2 rounded-xl border border-[#FFB156]/60 bg-[#0B0810]/85 px-5 py-2 font-display text-sm font-black tracking-[0.2em] uppercase text-[#FFF3B0] shadow-[0_0_30px_rgba(255,177,86,0.7)]">
          {phase === 'charging' ? 'CRITICAL MASS...' : 'NUKE DETONATED!'}
        </div>
      )}

      {phase === 'reassembling' && (
        <div className="fixed bottom-8 left-1/2 -translate-x-1/2 rounded-xl border border-[#FF4DC4]/50 bg-[#0B0810]/85 px-5 py-2 font-display text-xs font-bold tracking-[0.18em] uppercase text-[#FF85C2]">
          Rebuilding CrickMad-ness Logo...
        </div>
      )}
    </div>
  );
}
