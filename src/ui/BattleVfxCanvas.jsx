import React, { useEffect, useImperativeHandle, useRef, forwardRef } from 'react';
import { subscribeAppLifecycle } from '../platform/lifecycle';

// ============================================================================
// 高性能 2D 战斗特效 Canvas 引擎（对象池 / 循环缓冲 / 按需唤醒 RAF）
// ============================================================================
const MAX_PARTICLES = 80;
const MAX_FLOATERS = 18;
const MAX_EFFECTS = 24;

const createParticleSlot = () => ({
  active: false,
  kind: 'circle', // 'triangle' | 'yolk' | 'circle' | 'steam' | 'spark' | 'hitSpark' | 'bubble' | 'foam' | 'dust' | 'scallion' | 'lifesteal' | 'poisonBubble'
  x: 0,
  y: 0,
  vx: 0,
  vy: 0,
  g: 0,
  size: 4,
  endSize: 4,
  angle: 0,
  vAngle: 0,
  age: 0,
  life: 0.5,
  color: '#ffffff',
  strokeColor: null,
  alpha: 1,
  // 曲线飞行参数（吸血光点 / 葱花抛物线）
  curved: false,
  sx: 0,
  sy: 0,
  cx: 0,
  cy: 0,
  tx: 0,
  ty: 0,
  onArrive: null, // 'gold_ring' | null
});

const createFloaterSlot = () => ({
  active: false,
  text: '',
  type: 'normal', // 'normal' | 'crit' | 'poison' | 'dot' | 'heal' | 'ult' | 'box'
  x: 0,
  y: 0,
  vx: 0,
  age: 0,
  life: 0.78,
});

const createEffectSlot = () => ({
  active: false,
  kind: 'slash', // 'slash' | 'dual_claw' | 'strike_trail' | 'oil_wave' | 'tear_ripple' | 'cola_beam' | 'poison_orb' | 'ring'
  x: 0,
  y: 0,
  tx: 0,
  ty: 0,
  age: 0,
  life: 0.35,
  color: '#7dd3fc',
  secondaryColor: '#e0f2fe',
  goldOutline: false,
  scale: 1,
  angle: 0,
  radius: 0,
  maxRadius: 60,
  delay: 0,
  triggeredImpact: false,
});

const clamp = (v, min, max) => (v < min ? min : v > max ? max : v);

const BattleVfxCanvas = forwardRef(function BattleVfxCanvas(_, ref) {
  const canvasRef = useRef(null);

  // 所有运行时状态保存在 ref 中，严禁通过 useState 逐帧驱动
  const runtimeRef = useRef({
    ctx: null,
    width: 360,
    height: 300,
    dpr: 1,
    rafId: 0,
    running: false,
    lastTime: 0,
    hitStopRemaining: 0,
    ambientClock: 0,
    ambientTimers: {
      burn: 0,
      berserk: 0,
      cola: 0,
      microwave: 0,
    },
    ambient: {
      stunActive: false,
      burnActive: false,
      microwaveActive: false,
      enemyPos: null,
      enemyHeadPos: null,
      stunHeadPositions: [],
      burnPositions: [],
      berserkPos: null,
      colaPos: null,
    },
    particles: Array.from({ length: MAX_PARTICLES }, createParticleSlot),
    particleCursor: 0,
    floaters: Array.from({ length: MAX_FLOATERS }, createFloaterSlot),
    floaterCursor: 0,
    effects: Array.from({ length: MAX_EFFECTS }, createEffectSlot),
    effectCursor: 0,
  });

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rt = runtimeRef.current;
    rt.ctx = canvas.getContext('2d', { alpha: true });

    const resize = () => {
      const parent = canvas.parentElement;
      if (!parent) return;
      const rect = parent.getBoundingClientRect();
      const w = Math.max(1, Math.round(rect.width));
      const h = Math.max(1, Math.round(rect.height));
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      rt.width = w;
      rt.height = h;
      rt.dpr = dpr;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      if (rt.ctx) {
        rt.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      }
    };

    resize();
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(resize) : null;
    if (ro && canvas.parentElement) ro.observe(canvas.parentElement);
    window.addEventListener('resize', resize);

    // 切后台/切回前台立即清空积压特效与时间差，防止炸屏
    const unsubscribeLifecycle = subscribeAppLifecycle({
      onBackground: () => {
        clearBuffers(rt);
        rt.lastTime = 0;
        rt.hitStopRemaining = 0;
        if (rt.running) {
          cancelAnimationFrame(rt.rafId);
          rt.rafId = 0;
          rt.running = false;
        }
      },
      onForeground: () => {
        clearBuffers(rt);
        rt.lastTime = 0;
        rt.hitStopRemaining = 0;
        if (hasAmbientWork(rt)) {
          startLoop(rt);
        }
      },
    });

    return () => {
      if (ro) ro.disconnect();
      window.removeEventListener('resize', resize);
      unsubscribeLifecycle();
      if (rt.rafId) cancelAnimationFrame(rt.rafId);
      rt.running = false;
      rt.rafId = 0;
    };
  }, []);

  // ---------- 对象池写入辅助 ----------
  const allocParticle = (rt) => {
    const slot = rt.particles[rt.particleCursor];
    rt.particleCursor = (rt.particleCursor + 1) % MAX_PARTICLES;
    slot.active = true;
    slot.age = 0;
    slot.curved = false;
    slot.strokeColor = null;
    slot.onArrive = null;
    slot.g = 0;
    slot.angle = 0;
    slot.vAngle = 0;
    slot.alpha = 1;
    return slot;
  };

  const allocEffect = (rt) => {
    const slot = rt.effects[rt.effectCursor];
    rt.effectCursor = (rt.effectCursor + 1) % MAX_EFFECTS;
    slot.active = true;
    slot.age = 0;
    slot.delay = 0;
    slot.triggeredImpact = false;
    slot.goldOutline = false;
    slot.scale = 1;
    return slot;
  };

  const allocFloater = (rt) => {
    const slot = rt.floaters[rt.floaterCursor];
    rt.floaterCursor = (rt.floaterCursor + 1) % MAX_FLOATERS;
    slot.active = true;
    slot.age = 0;
    return slot;
  };

  const clearBuffers = (rt) => {
    for (let i = 0; i < MAX_PARTICLES; i++) rt.particles[i].active = false;
    for (let i = 0; i < MAX_FLOATERS; i++) rt.floaters[i].active = false;
    for (let i = 0; i < MAX_EFFECTS; i++) rt.effects[i].active = false;
    if (rt.ctx) {
      rt.ctx.setTransform(rt.dpr, 0, 0, rt.dpr, 0, 0);
      rt.ctx.clearRect(0, 0, rt.width, rt.height);
    }
  };

  const hasAmbientWork = (rt) => {
    const a = rt.ambient;
    return Boolean(
      a.stunActive ||
      a.burnActive ||
      (a.stunHeadPositions && a.stunHeadPositions.length > 0) ||
      (a.burnPositions && a.burnPositions.length > 0) ||
      a.microwaveActive ||
      a.berserkPos ||
      a.colaPos
    );
  };

  const hasAnyActive = (rt) => {
    if (hasAmbientWork(rt)) return true;
    for (let i = 0; i < MAX_PARTICLES; i++) if (rt.particles[i].active) return true;
    for (let i = 0; i < MAX_FLOATERS; i++) if (rt.floaters[i].active) return true;
    for (let i = 0; i < MAX_EFFECTS; i++) if (rt.effects[i].active) return true;
    return false;
  };

  // ---------- 辅助特效生成 ----------
  const spawnGoldBuffRing = (rt, x, y) => {
    for (let i = 0; i < 2; i++) {
      const ef = allocEffect(rt);
      ef.kind = 'ring';
      ef.x = x;
      ef.y = y;
      ef.delay = i * 0.07;
      ef.life = 0.45;
      ef.color = i === 0 ? '#fbbf24' : '#fef08a';
      ef.secondaryColor = '#fef08a';
      ef.radius = 8;
      ef.maxRadius = 36 + i * 8;
    }
  };

  const spawnHitSparks = (rt, x, y, color, count = 4) => {
    for (let i = 0; i < count; i++) {
      const p = allocParticle(rt);
      const a = Math.random() * Math.PI * 2;
      const spd = 85 + Math.random() * 115;
      p.kind = 'hitSpark';
      p.x = x + (Math.random() - 0.5) * 12;
      p.y = y + (Math.random() - 0.5) * 12;
      p.vx = Math.cos(a) * spd;
      p.vy = Math.sin(a) * spd;
      p.g = 90;
      p.size = 6 + Math.random() * 5;
      p.life = 0.24 + Math.random() * 0.12;
      p.color = i % 2 === 0 ? '#ffffff' : color;
    }
  };

  const spawnStrikeTrail = (rt, fx, fy, tx, ty, color, goldOutline) => {
    const tr = allocEffect(rt);
    tr.kind = 'strike_trail';
    tr.x = fx;
    tr.y = fy - 12;
    tr.tx = tx;
    tr.ty = ty;
    tr.life = 0.2;
    tr.color = color;
    tr.goldOutline = goldOutline;
  };

  const spawnPoisonBurst = (rt, x, y) => {
    const count = 3 + (Math.random() < 0.5 ? 1 : 0);
    for (let i = 0; i < count; i++) {
      const p = allocParticle(rt);
      p.kind = 'poisonBubble';
      p.x = x + (Math.random() - 0.5) * 42;
      p.y = y + (Math.random() - 0.5) * 26;
      p.vx = (Math.random() - 0.5) * 18;
      p.vy = -(28 + Math.random() * 32);
      p.size = 5 + Math.random() * 2.5;
      p.endSize = 15 + Math.random() * 6;
      p.life = 0.55 + Math.random() * 0.22;
      p.color = i % 2 === 0 ? '#a855f7' : '#d946ef';
      p.strokeColor = '#f3e8ff';
    }
  };

  // ---------- RAF 渲染主循环（空闲自动休眠） ----------
  const startLoop = (rt) => {
    if (rt.running || document.hidden) return;
    rt.running = true;
    rt.lastTime = 0;

    const frame = (now) => {
      if (!rt.running) return;
      const rawDt = rt.lastTime ? (now - rt.lastTime) / 1000 : 0.016;
      rt.lastTime = now;
      // 钳制 dt <= 50ms，杜绝切屏回前台暴走
      const dt = Math.min(Math.max(rawDt, 0), 0.05);

      const ctx = rt.ctx;
      if (!ctx) {
        rt.running = false;
        rt.rafId = 0;
        return;
      }

      // 顿帧处理（可乐满层爆发 50ms 瞬时顿帧）
      let simDt = dt;
      if (rt.hitStopRemaining > 0) {
        rt.hitStopRemaining = Math.max(0, rt.hitStopRemaining - dt);
        simDt = 0;
      }

      rt.ambientClock += simDt;
      updateAmbientSpawners(rt, simDt);
      updateEffects(rt, simDt);
      updateParticles(rt, simDt);
      updateFloaters(rt, simDt);

      // 绘制
      ctx.setTransform(rt.dpr, 0, 0, rt.dpr, 0, 0);
      ctx.clearRect(0, 0, rt.width, rt.height);
      drawMicrowaveEdgeGlow(rt, ctx);
      drawEffects(rt, ctx);
      drawParticles(rt, ctx);
      drawStunStars(rt, ctx);
      drawFloaters(rt, ctx);

      if (hasAnyActive(rt)) {
        rt.rafId = requestAnimationFrame(frame);
      } else {
        ctx.clearRect(0, 0, rt.width, rt.height);
        rt.running = false;
        rt.rafId = 0;
        rt.lastTime = 0;
      }
    };

    rt.rafId = requestAnimationFrame(frame);
  };

  // ---------- 持续环境粒子发射器 ----------
  const updateAmbientSpawners = (rt, dt) => {
    if (dt <= 0) return;
    const a = rt.ambient;
    const t = rt.ambientTimers;

    // 灼烧火星（支持多只怪物同时灼烧）
    const burnTargets = (a.burnPositions && a.burnPositions.length > 0)
      ? a.burnPositions
      : (a.burnActive && a.enemyPos ? [a.enemyPos] : []);
    if (burnTargets.length > 0) {
      t.burn += dt;
      if (t.burn >= 0.14) {
        t.burn = 0;
        const pick = burnTargets[Math.floor(Math.random() * burnTargets.length)];
        const p = allocParticle(rt);
        p.kind = 'spark';
        p.x = pick.x + (Math.random() - 0.5) * 34;
        p.y = pick.y + 8 + (Math.random() - 0.5) * 14;
        p.vx = (Math.random() - 0.5) * 24;
        p.vy = -(52 + Math.random() * 44);
        p.size = 3.0 + Math.random() * 2.2;
        p.life = 0.5 + Math.random() * 0.22;
        p.color = Math.random() < 0.5 ? '#fb923c' : '#ef4444';
      }
    }

    // 僵尸肉狂暴：周围冒血红蒸汽粒子
    if (a.berserkPos) {
      t.berserk += dt;
      if (t.berserk >= 0.15) {
        t.berserk = 0;
        const p = allocParticle(rt);
        p.kind = 'steam';
        p.x = a.berserkPos.x + (Math.random() - 0.5) * 28;
        p.y = a.berserkPos.y + (Math.random() - 0.5) * 14;
        p.vx = (Math.random() - 0.5) * 16;
        p.vy = -(28 + Math.random() * 26);
        p.size = 5.5;
        p.endSize = 14;
        p.life = 0.6 + Math.random() * 0.2;
        p.color = Math.random() < 0.5 ? '#dc2626' : '#f87171';
      }
    }

    // 摇晃过的冰可乐：叠气压阶段偶尔冒棕色小气泡
    if (a.colaPos) {
      t.cola += dt;
      if (t.cola >= 0.26) {
        t.cola = 0;
        const p = allocParticle(rt);
        p.kind = 'bubble';
        p.x = a.colaPos.x + (Math.random() - 0.5) * 24;
        p.y = a.colaPos.y - 8;
        p.vx = (Math.random() - 0.5) * 14;
        p.vy = -(28 + Math.random() * 22);
        p.size = 3.6 + Math.random() * 2.8;
        p.life = 0.6 + Math.random() * 0.2;
        p.color = '#b45309';
        p.strokeColor = '#fde68a';
      }
    }

    // 微波炉暴走：温热光尘粒子缓慢飘动
    if (a.microwaveActive) {
      t.microwave += dt;
      if (t.microwave >= 0.13) {
        t.microwave = 0;
        const p = allocParticle(rt);
        p.kind = 'dust';
        p.x = Math.random() * rt.width;
        p.y = rt.height - Math.random() * 48;
        p.vx = (Math.random() - 0.5) * 22;
        p.vy = -(22 + Math.random() * 28);
        p.size = 2.6 + Math.random() * 2.6;
        p.life = 1.25 + Math.random() * 0.7;
        p.color = Math.random() < 0.5 ? '#fef08a' : '#fb923c';
      }
    }
  };

  // ---------- 更新逻辑 ----------
  const updateEffects = (rt, dt) => {
    if (dt <= 0) return;
    for (let i = 0; i < MAX_EFFECTS; i++) {
      const ef = rt.effects[i];
      if (!ef.active) continue;
      if (ef.delay > 0) {
        ef.delay -= dt;
        continue;
      }
      ef.age += dt;
      if (ef.kind === 'poison_orb' && !ef.triggeredImpact && ef.age >= ef.life * 0.9) {
        ef.triggeredImpact = true;
        spawnPoisonBurst(rt, ef.tx, ef.ty);
      }
      if (ef.age >= ef.life) {
        ef.active = false;
      }
    }
  };

  const updateParticles = (rt, dt) => {
    if (dt <= 0) return;
    for (let i = 0; i < MAX_PARTICLES; i++) {
      const p = rt.particles[i];
      if (!p.active) continue;
      p.age += dt;
      if (p.age >= p.life) {
        if (p.onArrive === 'gold_ring') {
          spawnGoldBuffRing(rt, p.tx, p.ty);
        }
        p.active = false;
        continue;
      }
      if (p.curved) {
        const u = clamp(p.age / p.life, 0, 1);
        const inv = 1 - u;
        p.x = inv * inv * p.sx + 2 * inv * u * p.cx + u * u * p.tx;
        p.y = inv * inv * p.sy + 2 * inv * u * p.cy + u * u * p.ty;
        p.angle += p.vAngle * dt;
      } else {
        p.vy += p.g * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.angle += p.vAngle * dt;
      }
    }
  };

  const updateFloaters = (rt, dt) => {
    if (dt <= 0) return;
    for (let i = 0; i < MAX_FLOATERS; i++) {
      const f = rt.floaters[i];
      if (!f.active) continue;
      f.age += dt;
      if (f.age >= f.life) {
        f.active = false;
      }
    }
  };

  // ---------- 绘制函数 ----------
  const drawMicrowaveEdgeGlow = (rt, ctx) => {
    if (!rt.ambient.microwaveActive) return;
    const pulse = 0.55 + 0.45 * Math.sin(rt.ambientClock * 6.5);
    const w = rt.width;
    const h = rt.height;
    const edge = 42;

    ctx.save();
    const alpha = 0.48 * pulse;
    const gTop = ctx.createLinearGradient(0, 0, 0, edge);
    gTop.addColorStop(0, `rgba(234, 88, 12, ${alpha})`);
    gTop.addColorStop(1, 'rgba(234, 88, 12, 0)');
    ctx.fillStyle = gTop;
    ctx.fillRect(0, 0, w, edge);

    const gBot = ctx.createLinearGradient(0, h, 0, h - edge);
    gBot.addColorStop(0, `rgba(234, 88, 12, ${alpha})`);
    gBot.addColorStop(1, 'rgba(234, 88, 12, 0)');
    ctx.fillStyle = gBot;
    ctx.fillRect(0, h - edge, w, edge);

    const gLeft = ctx.createLinearGradient(0, 0, edge, 0);
    gLeft.addColorStop(0, `rgba(249, 115, 22, ${alpha})`);
    gLeft.addColorStop(1, 'rgba(249, 115, 22, 0)');
    ctx.fillStyle = gLeft;
    ctx.fillRect(0, 0, edge, h);

    const gRight = ctx.createLinearGradient(w, 0, w - edge, 0);
    gRight.addColorStop(0, `rgba(249, 115, 22, ${alpha})`);
    gRight.addColorStop(1, 'rgba(249, 115, 22, 0)');
    ctx.fillStyle = gRight;
    ctx.fillRect(w - edge, 0, edge, h);
    ctx.restore();
  };

  const drawCrescentSlash = (ctx, x, y, angle, scale, progress, color, secondaryColor, goldOutline) => {
    const alpha = progress < 0.16 ? 0.55 + (progress / 0.16) * 0.45 : 1 - (progress - 0.16) / 0.84;
    const sweep = clamp(0.28 + progress * 1.65, 0, 1);
    const radius = 48 * scale;

    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.globalAlpha = clamp(alpha, 0, 1);

    const startA = -Math.PI * 0.72;
    const endA = startA + Math.PI * 1.32 * sweep;

    // 饱满弯月刀光主体路径
    ctx.beginPath();
    ctx.arc(0, 0, radius, startA, endA);
    ctx.arc(7 * scale, 5 * scale, radius * 0.64, endA, startA, true);
    ctx.closePath();

    // 刀光外层柔和辉光
    ctx.lineWidth = goldOutline ? 5.2 : 3.0;
    ctx.strokeStyle = goldOutline ? '#fbbf24' : color;
    ctx.stroke();

    const grad = ctx.createLinearGradient(-radius, -radius, radius, radius);
    grad.addColorStop(0, secondaryColor);
    grad.addColorStop(0.55, color);
    grad.addColorStop(1, secondaryColor);
    ctx.fillStyle = grad;
    ctx.fill();

    // 内侧锐利高光刃线
    ctx.beginPath();
    ctx.arc(0, 0, radius * 0.94, startA + 0.08, endA - 0.04);
    ctx.lineWidth = goldOutline ? 2.6 : 2.2;
    ctx.strokeStyle = goldOutline ? '#fef08a' : '#ffffff';
    ctx.lineCap = 'round';
    ctx.stroke();

    ctx.restore();
  };

  const drawEffects = (rt, ctx) => {
    for (let i = 0; i < MAX_EFFECTS; i++) {
      const ef = rt.effects[i];
      if (!ef.active || ef.delay > 0) continue;
      const u = clamp(ef.age / ef.life, 0, 1);

      if (ef.kind === 'strike_trail') {
        // 从出击英雄飞向敌人的高亮轨迹线
        const headU = clamp(u * 2.2, 0, 1);
        const tailU = clamp(u * 2.2 - 0.65, 0, 1);
        const hx = ef.x + (ef.tx - ef.x) * headU;
        const hy = ef.y + (ef.ty - ef.y) * headU;
        const tx = ef.x + (ef.tx - ef.x) * tailU;
        const ty = ef.y + (ef.ty - ef.y) * tailU;
        const alpha = (1 - u) * 0.85;

        ctx.save();
        ctx.globalAlpha = clamp(alpha, 0, 1);
        ctx.lineCap = 'round';
        if (ef.goldOutline) {
          ctx.beginPath();
          ctx.moveTo(tx, ty);
          ctx.lineTo(hx, hy);
          ctx.lineWidth = 7;
          ctx.strokeStyle = 'rgba(251, 191, 36, 0.75)';
          ctx.stroke();
        }
        ctx.beginPath();
        ctx.moveTo(tx, ty);
        ctx.lineTo(hx, hy);
        ctx.lineWidth = 3.5;
        ctx.strokeStyle = ef.color;
        ctx.stroke();
        ctx.restore();
      } else if (ef.kind === 'slash') {
        drawCrescentSlash(ctx, ef.x, ef.y, ef.angle, ef.scale, u, ef.color, ef.secondaryColor, ef.goldOutline);
      } else if (ef.kind === 'dual_claw') {
        // 僵尸肉狂暴：双道暗红爪痕
        drawCrescentSlash(ctx, ef.x - 13, ef.y - 9, ef.angle, ef.scale * 1.08, u, '#b91c1c', '#fca5a5', ef.goldOutline);
        drawCrescentSlash(ctx, ef.x + 13, ef.y + 9, ef.angle + 0.16, ef.scale * 1.02, clamp(u * 1.08, 0, 1), '#dc2626', '#fecaca', ef.goldOutline);
      } else if (ef.kind === 'oil_wave') {
        // 老干妈女帝：底部向上翻涌半透明红油波浪
        const w = rt.width;
        const h = rt.height;
        const rise = 1 - Math.pow(1 - Math.min(1, u * 1.35), 2);
        const crestY = h - rise * (h * 0.78);
        const alpha = u < 0.7 ? 0.6 : 0.6 * (1 - (u - 0.7) / 0.3);

        ctx.save();
        ctx.globalAlpha = clamp(alpha, 0, 1);
        ctx.beginPath();
        ctx.moveTo(0, h);
        const steps = 16;
        for (let s = 0; s <= steps; s++) {
          const px = (s / steps) * w;
          const wave = Math.sin(s * 0.9 + u * 11) * 11 + Math.cos(s * 1.5 - u * 8) * 5;
          ctx.lineTo(px, crestY + wave);
        }
        ctx.lineTo(w, h);
        ctx.closePath();

        const grad = ctx.createLinearGradient(0, crestY - 14, 0, h);
        grad.addColorStop(0, '#fb923c');
        grad.addColorStop(0.22, '#ef4444');
        grad.addColorStop(0.65, '#b91c1c');
        grad.addColorStop(1, '#7f1d1d');
        ctx.fillStyle = grad;
        ctx.fill();

        // 波峰油光高光线
        ctx.lineWidth = 3.5;
        ctx.strokeStyle = 'rgba(254, 215, 170, 0.95)';
        ctx.stroke();
        ctx.restore();
      } else if (ef.kind === 'tear_ripple') {
        // 半颗洋葱：淡紫/黄绿半透明同心圆催泪波纹
        const curX = ef.x + (ef.tx - ef.x) * u;
        const curY = ef.y + (ef.ty - ef.y) * u;
        const r = ef.radius + (ef.maxRadius - ef.radius) * (1 - Math.pow(1 - u, 2));
        const alpha = (1 - u) * 0.88;

        ctx.save();
        ctx.globalAlpha = clamp(alpha, 0, 1);
        ctx.beginPath();
        ctx.arc(curX, curY, r, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(192, 132, 252, 0.14)';
        ctx.fill();
        ctx.strokeStyle = ef.color;
        ctx.lineWidth = 5 * (1 - u * 0.45);
        ctx.stroke();

        ctx.beginPath();
        ctx.arc(curX, curY, r * 0.72, 0, Math.PI * 2);
        ctx.strokeStyle = ef.secondaryColor;
        ctx.lineWidth = 3;
        ctx.stroke();
        ctx.restore();
      } else if (ef.kind === 'cola_beam') {
        // 摇晃过的冰可乐：高压棕色碳酸气柱光束
        const alpha = u < 0.18 ? 0.6 + (u / 0.18) * 0.4 : 1 - (u - 0.18) / 0.82;
        const width = (1 - u * 0.4) * 26;
        const dx = ef.tx - ef.x;
        const dy = ef.ty - ef.y;
        const len = Math.hypot(dx, dy) || 1;
        const angle = Math.atan2(dy, dx);

        ctx.save();
        ctx.translate(ef.x, ef.y);
        ctx.rotate(angle);
        ctx.globalAlpha = clamp(alpha, 0, 1);

        const grad = ctx.createLinearGradient(0, -width * 0.6, 0, width * 0.6);
        grad.addColorStop(0, 'rgba(120, 53, 15, 0.15)');
        grad.addColorStop(0.22, '#92400e');
        grad.addColorStop(0.5, '#fbbf24');
        grad.addColorStop(0.78, '#92400e');
        grad.addColorStop(1, 'rgba(120, 53, 15, 0.15)');
        ctx.fillStyle = grad;
        ctx.fillRect(0, -width * 0.5, len, width);

        // 中央高压碳酸白芯
        ctx.fillStyle = 'rgba(255, 251, 235, 0.95)';
        ctx.fillRect(0, -width * 0.18, len, width * 0.36);
        ctx.restore();
      } else if (ef.kind === 'poison_orb') {
        // 发芽土豆：抛物线飞行荧光绿毒球
        const inv = 1 - u;
        const cx = (ef.x + ef.tx) * 0.5 + (ef.x < ef.tx ? -28 : 28);
        const cy = Math.min(ef.y, ef.ty) - 58;
        const px = inv * inv * ef.x + 2 * inv * u * cx + u * u * ef.tx;
        const py = inv * inv * ef.y + 2 * inv * u * cy + u * u * ef.ty;
        const r = 8.5 * ef.scale;

        ctx.save();
        // 荧光尾迹
        const prevU = Math.max(0, u - 0.18);
        const pinv = 1 - prevU;
        const tx = pinv * pinv * ef.x + 2 * pinv * prevU * cx + prevU * prevU * ef.tx;
        const ty = pinv * pinv * ef.y + 2 * pinv * prevU * cy + prevU * prevU * ef.ty;
        ctx.beginPath();
        ctx.moveTo(tx, ty);
        ctx.lineTo(px, py);
        ctx.strokeStyle = 'rgba(163, 230, 53, 0.72)';
        ctx.lineWidth = r * 1.25;
        ctx.lineCap = 'round';
        ctx.stroke();

        // 毒球外发光
        ctx.beginPath();
        ctx.arc(px, py, r * 1.45, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(163, 230, 53, 0.32)';
        ctx.fill();

        // 毒球本体
        ctx.beginPath();
        ctx.arc(px, py, r, 0, Math.PI * 2);
        ctx.fillStyle = '#a3e635';
        ctx.fill();
        ctx.lineWidth = 2;
        ctx.strokeStyle = '#365314';
        ctx.stroke();

        ctx.beginPath();
        ctx.arc(px - r * 0.28, py - r * 0.28, r * 0.36, 0, Math.PI * 2);
        ctx.fillStyle = '#f7fee7';
        ctx.fill();
        ctx.restore();
      } else if (ef.kind === 'ring') {
        const r = ef.radius + (ef.maxRadius - ef.radius) * (1 - Math.pow(1 - u, 2));
        ctx.save();
        ctx.globalAlpha = clamp(1 - u, 0, 1);
        ctx.beginPath();
        ctx.arc(ef.x, ef.y, r, 0, Math.PI * 2);
        ctx.strokeStyle = ef.color;
        ctx.lineWidth = 4 * (1 - u * 0.5);
        ctx.stroke();
        ctx.restore();
      }
    }
  };

  const drawParticles = (rt, ctx) => {
    for (let i = 0; i < MAX_PARTICLES; i++) {
      const p = rt.particles[i];
      if (!p.active) continue;
      const u = clamp(p.age / p.life, 0, 1);
      const alpha = (1 - u) * p.alpha;

      ctx.save();
      ctx.globalAlpha = clamp(alpha, 0, 1);

      if (p.kind === 'triangle') {
        // 临期鸡蛋：白色三角形碎蛋壳
        ctx.translate(p.x, p.y);
        ctx.rotate(p.angle);
        const s = p.size;
        ctx.beginPath();
        ctx.moveTo(0, -s);
        ctx.lineTo(s * 0.95, s * 0.8);
        ctx.lineTo(-s * 0.88, s * 0.58);
        ctx.closePath();
        ctx.fillStyle = p.color;
        ctx.fill();
        ctx.lineWidth = 1.4;
        ctx.strokeStyle = '#92400e';
        ctx.stroke();
      } else if (p.kind === 'yolk') {
        // 临期鸡蛋：金黄蛋液飞溅
        ctx.translate(p.x, p.y);
        ctx.rotate(Math.atan2(p.vy, p.vx));
        ctx.beginPath();
        ctx.ellipse(0, 0, p.size * 1.4, p.size * 0.95, 0, 0, Math.PI * 2);
        ctx.fillStyle = '#facc15';
        ctx.fill();
        ctx.lineWidth = 1.6;
        ctx.strokeStyle = '#b45309';
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(-p.size * 0.35, -p.size * 0.25, p.size * 0.32, 0, Math.PI * 2);
        ctx.fillStyle = '#fef9c3';
        ctx.fill();
      } else if (p.kind === 'hitSpark') {
        // 命中高光飞溅星芒短线
        ctx.translate(p.x, p.y);
        ctx.rotate(Math.atan2(p.vy, p.vx));
        const len = p.size * (1 - u * 0.4);
        ctx.beginPath();
        ctx.moveTo(-len, 0);
        ctx.lineTo(len, 0);
        ctx.lineWidth = 2.6 * (1 - u * 0.5);
        ctx.lineCap = 'round';
        ctx.strokeStyle = p.color;
        ctx.stroke();
      } else if (p.kind === 'steam') {
        // 血红蒸汽粒子
        const r = p.size + (p.endSize - p.size) * u;
        ctx.globalAlpha = clamp((1 - u) * 0.58, 0, 1);
        ctx.beginPath();
        ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
        ctx.fillStyle = p.color;
        ctx.fill();
      } else if (p.kind === 'spark' || p.kind === 'dust') {
        const r = p.size * (1 - u * 0.3);
        ctx.beginPath();
        ctx.arc(p.x, p.y, r * 1.7, 0, Math.PI * 2);
        ctx.fillStyle = p.kind === 'dust' ? 'rgba(253, 224, 71, 0.28)' : 'rgba(251, 146, 60, 0.32)';
        ctx.fill();
        ctx.beginPath();
        ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
        ctx.fillStyle = p.color;
        ctx.fill();
      } else if (p.kind === 'lifesteal') {
        // 翠绿吸血光点
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * 1.9, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(52, 211, 153, 0.38)';
        ctx.fill();
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fillStyle = '#6ee7b7';
        ctx.fill();
      } else if (p.kind === 'bubble' || p.kind === 'foam') {
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * (p.kind === 'foam' ? 1 - u * 0.2 : 1), 0, Math.PI * 2);
        ctx.fillStyle = p.color;
        ctx.fill();
        if (p.strokeColor) {
          ctx.lineWidth = 1.5;
          ctx.strokeStyle = p.strokeColor;
          ctx.stroke();
        }
      } else if (p.kind === 'poisonBubble') {
        // 膨胀破裂的紫色毒气泡
        const r = p.size + (p.endSize - p.size) * u;
        if (u > 0.8) {
          ctx.strokeStyle = p.strokeColor || '#f3e8ff';
          ctx.lineWidth = 2;
          for (let k = 0; k < 6; k++) {
            const a = (k / 6) * Math.PI * 2;
            ctx.beginPath();
            ctx.moveTo(p.x + Math.cos(a) * r * 0.65, p.y + Math.sin(a) * r * 0.65);
            ctx.lineTo(p.x + Math.cos(a) * r * 1.35, p.y + Math.sin(a) * r * 1.35);
            ctx.stroke();
          }
        } else {
          ctx.beginPath();
          ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
          ctx.fillStyle = 'rgba(168, 85, 247, 0.45)';
          ctx.fill();
          ctx.lineWidth = 2.2;
          ctx.strokeStyle = p.color;
          ctx.stroke();
        }
      } else if (p.kind === 'scallion') {
        // 干瘪小葱：绿色葱花段
        ctx.translate(p.x, p.y);
        ctx.rotate(p.angle);
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.size, -p.size * 0.46, p.size * 2, p.size * 0.92);
        ctx.strokeStyle = '#dcfce7';
        ctx.lineWidth = 1.3;
        ctx.strokeRect(-p.size, -p.size * 0.46, p.size * 2, p.size * 0.92);
      } else {
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fillStyle = p.color;
        ctx.fill();
      }
      ctx.restore();
    }
  };

  // 眩晕时敌方头顶旋转黄色小星（支持多怪同时眩晕）
  const drawStunStars = (rt, ctx) => {
    const heads = (rt.ambient.stunHeadPositions && rt.ambient.stunHeadPositions.length > 0)
      ? rt.ambient.stunHeadPositions
      : (rt.ambient.stunActive && rt.ambient.enemyHeadPos ? [rt.ambient.enemyHeadPos] : []);
    if (heads.length === 0) return;
    const t = rt.ambientClock * 4.4;

    ctx.save();
    heads.forEach(({ x, y }) => {
      for (let i = 0; i < 3; i++) {
        const a = t + (i * Math.PI * 2) / 3;
        const sx = x + Math.cos(a) * 22;
        const sy = y + Math.sin(a) * 6;
        const r = 4.6 + Math.sin(a) * 1.1;

        ctx.save();
        ctx.translate(sx, sy);
        ctx.rotate(t * 1.5);
        ctx.beginPath();
        for (let k = 0; k < 5; k++) {
          const oa = (k * 2 * Math.PI) / 5 - Math.PI / 2;
          const ia = oa + Math.PI / 5;
          if (k === 0) ctx.moveTo(Math.cos(oa) * r, Math.sin(oa) * r);
          else ctx.lineTo(Math.cos(oa) * r, Math.sin(oa) * r);
          ctx.lineTo(Math.cos(ia) * r * 0.45, Math.sin(ia) * r * 0.45);
        }
        ctx.closePath();
        ctx.fillStyle = '#fde047';
        ctx.fill();
        ctx.lineWidth = 1.1;
        ctx.strokeStyle = '#b45309';
        ctx.stroke();
        ctx.restore();
      }
    });
    ctx.restore();
  };

  // 分级伤害飘字（循环缓冲 <= 18）
  const drawFloaters = (rt, ctx) => {
    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    for (let i = 0; i < MAX_FLOATERS; i++) {
      const f = rt.floaters[i];
      if (!f.active) continue;
      const u = clamp(f.age / f.life, 0, 1);
      const lift = f.type === 'ult' ? 40 : 48;
      const curY = f.y - lift * (1 - Math.pow(1 - u, 2));
      const curX = f.x + f.vx * u;
      const alpha = u < 0.7 ? 1 : 1 - (u - 0.7) / 0.3;

      ctx.save();
      ctx.globalAlpha = clamp(alpha, 0, 1);
      ctx.translate(curX, curY);

      if (f.type === 'crit') {
        // 暴击：放大 1.45 倍、金红渐变、先弹大后回缩曲线
        const popScale = u < 0.16
          ? 0.75 + (u / 0.16) * 0.78
          : u < 0.34
          ? 1.53 - ((u - 0.16) / 0.18) * 0.53
          : 1.0;
        ctx.scale(popScale, popScale);
        const fontSize = Math.round(13 * 1.45);
        ctx.font = `900 ${fontSize}px system-ui, -apple-system, sans-serif`;
        ctx.lineWidth = 3.6;
        ctx.strokeStyle = 'rgba(15, 23, 42, 0.94)';
        ctx.strokeText(f.text, 0, 0);

        const grad = ctx.createLinearGradient(0, -fontSize * 0.5, 0, fontSize * 0.5);
        grad.addColorStop(0, '#fef08a');
        grad.addColorStop(0.5, '#f97316');
        grad.addColorStop(1, '#ef4444');
        ctx.fillStyle = grad;
        ctx.fillText(f.text, 0, 0);
      } else if (f.type === 'ult') {
        const popScale = u < 0.18 ? 0.85 + (u / 0.18) * 0.2 : 1.02;
        ctx.scale(popScale, popScale);
        ctx.font = '900 12px system-ui, -apple-system, sans-serif';
        const metrics = ctx.measureText(f.text);
        const padX = 9;
        const bw = metrics.width + padX * 2;
        const bh = 20;
        ctx.beginPath();
        if (typeof ctx.roundRect === 'function') {
          ctx.roundRect(-bw / 2, -bh / 2, bw, bh, 10);
        } else {
          const rx = -bw / 2;
          const ry = -bh / 2;
          const rr = 10;
          ctx.moveTo(rx + rr, ry);
          ctx.lineTo(rx + bw - rr, ry);
          ctx.quadraticCurveTo(rx + bw, ry, rx + bw, ry + rr);
          ctx.lineTo(rx + bw, ry + bh - rr);
          ctx.quadraticCurveTo(rx + bw, ry + bh, rx + bw - rr, ry + bh);
          ctx.lineTo(rx + rr, ry + bh);
          ctx.quadraticCurveTo(rx, ry + bh, rx, ry + bh - rr);
          ctx.lineTo(rx, ry + rr);
          ctx.quadraticCurveTo(rx, ry, rx + rr, ry);
          ctx.closePath();
        }
        ctx.fillStyle = 'rgba(2, 6, 23, 0.88)';
        ctx.fill();
        ctx.lineWidth = 1.2;
        ctx.strokeStyle = 'rgba(251, 191, 36, 0.78)';
        ctx.stroke();
        ctx.fillStyle = '#fde047';
        ctx.fillText(f.text, 0, 0.5);
      } else {
        const fontSize = f.type === 'normal' ? 13 : 12;
        ctx.font = `800 ${fontSize}px system-ui, -apple-system, sans-serif`;
        ctx.lineWidth = 2.8;
        ctx.strokeStyle = 'rgba(15, 23, 42, 0.9)';
        ctx.strokeText(f.text, 0, 0);
        ctx.fillStyle =
          f.type === 'poison'
            ? '#a3e635'
            : f.type === 'dot'
            ? '#fb923c'
            : f.type === 'heal'
            ? '#34d399'
            : f.type === 'box'
            ? '#7dd3fc'
            : '#ffffff';
        ctx.fillText(f.text, 0, 0);
      }
      ctx.restore();
    }
    ctx.restore();
  };

  // ---------- 对外统一触发接口 ----------
  useImperativeHandle(ref, () => ({
    spawnVfx(type, fromPos, toPos, options = {}) {
      const rt = runtimeRef.current;
      if (document.hidden) return;
      const fx = fromPos?.x ?? rt.width * 0.5;
      const fy = fromPos?.y ?? rt.height * 0.8;
      const tx = toPos?.x ?? rt.width * 0.5;
      const ty = toPos?.y ?? rt.height * 0.42;
      const goldOutline = Boolean(rt.ambient.microwaveActive || options.goldOutline);

      switch (type) {
        case 'egg_tap': {
          // 点击落点处瞬时白金冲击波环 + 4~6 片旋转白色三角碎蛋壳 + 1 滴金黄蛋液飞溅
          const ring = allocEffect(rt);
          ring.kind = 'ring';
          ring.x = tx;
          ring.y = ty;
          ring.radius = 6;
          ring.maxRadius = 36;
          ring.life = 0.22;
          ring.color = '#fde047';

          const shellCount = 4 + Math.floor(Math.random() * 3);
          for (let i = 0; i < shellCount; i++) {
            const p = allocParticle(rt);
            const a = -Math.PI * 0.9 + (i / shellCount) * Math.PI * 1.1 + (Math.random() - 0.5) * 0.5;
            const spd = 85 + Math.random() * 105;
            p.kind = 'triangle';
            p.x = tx + (Math.random() - 0.5) * 10;
            p.y = ty + (Math.random() - 0.5) * 10;
            p.vx = Math.cos(a) * spd;
            p.vy = Math.sin(a) * spd - 45;
            p.g = 430;
            p.size = 7 + Math.random() * 4;
            p.angle = Math.random() * Math.PI * 2;
            p.vAngle = (Math.random() - 0.5) * 16;
            p.life = 0.48 + Math.random() * 0.18;
            p.color = i % 2 === 0 ? '#ffffff' : '#fef3c7';
          }
          // 1 滴金黄蛋液
          const yolk = allocParticle(rt);
          const ya = -Math.PI * 0.5 + (Math.random() - 0.5) * 1.1;
          yolk.kind = 'yolk';
          yolk.x = tx;
          yolk.y = ty;
          yolk.vx = Math.cos(ya) * (75 + Math.random() * 45);
          yolk.vy = Math.sin(ya) * (95 + Math.random() * 40) - 25;
          yolk.g = 360;
          yolk.size = 7.2;
          yolk.life = 0.54;
          break;
        }

        case 'zombie_slash': {
          spawnStrikeTrail(rt, fx, fy, tx, ty, '#38bdf8', goldOutline);
          const ef = allocEffect(rt);
          ef.kind = 'slash';
          ef.x = tx + (Math.random() - 0.5) * 12;
          ef.y = ty + (Math.random() - 0.5) * 10;
          ef.angle = -Math.PI * 0.25 + (Math.random() - 0.5) * 0.28;
          ef.scale = options.heavy ? 1.38 : 1.08;
          ef.life = options.heavy ? 0.42 : 0.34;
          ef.color = '#38bdf8';
          ef.secondaryColor = '#e0f2fe';
          ef.goldOutline = goldOutline;
          spawnHitSparks(rt, tx, ty, '#7dd3fc', options.heavy ? 6 : 4);
          break;
        }

        case 'zombie_berserk': {
          for (let i = 0; i < 10; i++) {
            const p = allocParticle(rt);
            p.kind = 'steam';
            p.x = fx + (Math.random() - 0.5) * 24;
            p.y = fy + (Math.random() - 0.5) * 14;
            p.vx = (Math.random() - 0.5) * 48;
            p.vy = -(40 + Math.random() * 52);
            p.size = 6.5;
            p.endSize = 17;
            p.life = 0.62 + Math.random() * 0.22;
            p.color = i % 2 === 0 ? '#dc2626' : '#f87171';
          }
          break;
        }

        case 'zombie_berserk_slash': {
          // 狂暴升级：双道暗红爪痕 + 2~3 颗翠绿吸血光点弧线飞回僵尸肉
          spawnStrikeTrail(rt, fx, fy, tx, ty, '#ef4444', goldOutline);
          const ef = allocEffect(rt);
          ef.kind = 'dual_claw';
          ef.x = tx;
          ef.y = ty;
          ef.angle = -Math.PI * 0.22 + (Math.random() - 0.5) * 0.25;
          ef.scale = options.heavy ? 1.38 : 1.14;
          ef.life = 0.4;
          ef.goldOutline = goldOutline;
          spawnHitSparks(rt, tx, ty, '#f87171', 5);

          const orbCount = 2 + (Math.random() < 0.5 ? 1 : 0);
          for (let i = 0; i < orbCount; i++) {
            const p = allocParticle(rt);
            p.kind = 'lifesteal';
            p.curved = true;
            p.sx = tx + (Math.random() - 0.5) * 18;
            p.sy = ty + (Math.random() - 0.5) * 14;
            p.tx = fx;
            p.ty = fy;
            const side = i % 2 === 0 ? -1 : 1;
            p.cx = (p.sx + p.tx) * 0.5 + side * (42 + Math.random() * 28);
            p.cy = (p.sy + p.ty) * 0.5 - 14;
            p.size = 5.2;
            p.life = 0.48 + i * 0.07;
          }
          break;
        }

        case 'laoganma_ult': {
          const wave = allocEffect(rt);
          wave.kind = 'oil_wave';
          wave.life = 0.78;

          const targets = Array.isArray(options.targets) && options.targets.length > 0
            ? options.targets
            : [{ x: tx, y: ty }];
          const sparksPerTarget = Math.max(3, Math.floor(14 / targets.length));
          targets.forEach((pos) => {
            for (let i = 0; i < sparksPerTarget; i++) {
              const p = allocParticle(rt);
              p.kind = 'spark';
              p.x = pos.x + (Math.random() - 0.5) * 36;
              p.y = pos.y + 10 + (Math.random() - 0.5) * 16;
              p.vx = (Math.random() - 0.5) * 44;
              p.vy = -(58 + Math.random() * 68);
              p.size = 3.2 + Math.random() * 2.4;
              p.life = 0.54 + Math.random() * 0.24;
              p.color = i % 2 === 0 ? '#fb923c' : '#ef4444';
            }
          });
          break;
        }

        case 'onion_ult': {
          for (let i = 0; i < 2; i++) {
            const ef = allocEffect(rt);
            ef.kind = 'tear_ripple';
            ef.x = fx;
            ef.y = fy;
            ef.tx = tx;
            ef.ty = ty;
            ef.radius = 12;
            ef.maxRadius = 82;
            ef.life = 0.56;
            ef.delay = i * 0.12;
            ef.color = i === 0 ? '#c084fc' : '#bef264';
            ef.secondaryColor = i === 0 ? '#bef264' : '#e9d5ff';
          }
          break;
        }

        case 'onion_death': {
          for (let i = 0; i < 3; i++) {
            const ef = allocEffect(rt);
            ef.kind = 'tear_ripple';
            ef.x = fx;
            ef.y = fy;
            ef.tx = fx;
            ef.ty = fy;
            ef.radius = 14;
            ef.maxRadius = 140;
            ef.life = 0.65;
            ef.delay = i * 0.08;
            ef.color = i % 2 === 0 ? '#c084fc' : '#bef264';
            ef.secondaryColor = '#e9d5ff';
          }
          break;
        }

        case 'cola_bubble': {
          for (let i = 0; i < 3; i++) {
            const p = allocParticle(rt);
            p.kind = 'bubble';
            p.x = fx + (Math.random() - 0.5) * 22;
            p.y = fy - 6;
            p.vx = (Math.random() - 0.5) * 16;
            p.vy = -(30 + Math.random() * 24);
            p.size = 3.8 + Math.random() * 2.5;
            p.life = 0.54;
            p.color = '#92400e';
            p.strokeColor = '#fde68a';
          }
          break;
        }

        case 'cola_ult': {
          const beam = allocEffect(rt);
          beam.kind = 'cola_beam';
          beam.x = fx;
          beam.y = fy - 10;
          beam.tx = tx;
          beam.ty = ty;
          beam.life = 0.42;

          const impactRing = allocEffect(rt);
          impactRing.kind = 'ring';
          impactRing.x = tx;
          impactRing.y = ty;
          impactRing.radius = 10;
          impactRing.maxRadius = 52;
          impactRing.life = 0.34;
          impactRing.color = '#fef3c7';

          for (let i = 0; i < 14; i++) {
            const p = allocParticle(rt);
            const a = Math.random() * Math.PI * 2;
            const spd = 55 + Math.random() * 110;
            p.kind = 'foam';
            p.x = tx + (Math.random() - 0.5) * 12;
            p.y = ty + (Math.random() - 0.5) * 12;
            p.vx = Math.cos(a) * spd;
            p.vy = Math.sin(a) * spd - 24;
            p.g = 110;
            p.size = 4.8 + Math.random() * 5.2;
            p.life = 0.48 + Math.random() * 0.22;
            p.color = '#ffffff';
            p.strokeColor = '#cbd5e1';
          }
          rt.hitStopRemaining = 0.05;
          break;
        }

        case 'potato_poison': {
          const orb = allocEffect(rt);
          orb.kind = 'poison_orb';
          orb.x = fx;
          orb.y = fy - 8;
          orb.tx = tx;
          orb.ty = ty;
          orb.scale = options.heavy ? 1.3 : 1.05;
          orb.life = 0.34;
          break;
        }

        case 'scallion_sacrifice': {
          const targets = Array.isArray(options.targets) && options.targets.length > 0
            ? options.targets
            : [{ x: rt.width * 0.5, y: rt.height * 0.86 }];
          const count = 8 + Math.floor(Math.random() * 3);
          for (let i = 0; i < count; i++) {
            const target = targets[i % targets.length];
            const p = allocParticle(rt);
            p.kind = 'scallion';
            p.curved = true;
            p.sx = fx + (Math.random() - 0.5) * 12;
            p.sy = fy;
            p.tx = target.x + (Math.random() - 0.5) * 12;
            p.ty = target.y;
            p.cx = (p.sx + p.tx) * 0.5;
            p.cy = Math.min(p.sy, p.ty) - (46 + Math.random() * 36);
            p.size = 6.2;
            p.angle = Math.random() * Math.PI;
            p.vAngle = (Math.random() - 0.5) * 16;
            p.life = 0.42 + Math.random() * 0.16;
            p.color = i % 2 === 0 ? '#22c55e' : '#4ade80';
            if (i < targets.length) p.onArrive = 'gold_ring';
          }
          break;
        }

        case 'yogurt_ult': {
          spawnStrikeTrail(rt, fx, fy, tx, ty, '#38bdf8', goldOutline);
          const ef = allocEffect(rt);
          ef.kind = 'slash';
          ef.x = tx;
          ef.y = ty;
          ef.angle = -Math.PI * 0.3;
          ef.scale = 1.18;
          ef.life = 0.36;
          ef.color = '#38bdf8';
          ef.secondaryColor = '#f0f9ff';
          ef.goldOutline = goldOutline;
          spawnHitSparks(rt, tx, ty, '#7dd3fc', 5);
          const targets = Array.isArray(options.targets) ? options.targets : [];
          targets.forEach((pos) => {
            const ring = allocEffect(rt);
            ring.kind = 'ring';
            ring.x = pos.x;
            ring.y = pos.y;
            ring.radius = 8;
            ring.maxRadius = 32;
            ring.life = 0.48;
            ring.color = '#34d399';
          });
          break;
        }

        case 'enemy_freeze': {
          // ❄️ 极寒冰封：从敌方射向我方英雄的寒冰束 + 冰晶霜环 + 碎冰渣
          spawnStrikeTrail(rt, fx, fy, tx, ty, '#38bdf8', false);
          for (let i = 0; i < 2; i++) {
            const ring = allocEffect(rt);
            ring.kind = 'ring';
            ring.x = tx;
            ring.y = ty;
            ring.delay = i * 0.08;
            ring.radius = 6;
            ring.maxRadius = 34 + i * 8;
            ring.life = 0.45;
            ring.color = i === 0 ? '#7dd3fc' : '#e0f2fe';
          }
          for (let i = 0; i < 7; i++) {
            const p = allocParticle(rt);
            const a = Math.random() * Math.PI * 2;
            const spd = 40 + Math.random() * 65;
            p.kind = 'triangle';
            p.x = tx + (Math.random() - 0.5) * 14;
            p.y = ty + (Math.random() - 0.5) * 14;
            p.vx = Math.cos(a) * spd;
            p.vy = Math.sin(a) * spd - 20;
            p.g = 220;
            p.size = 4.5 + Math.random() * 3;
            p.angle = Math.random() * Math.PI * 2;
            p.vAngle = (Math.random() - 0.5) * 12;
            p.life = 0.48;
            p.color = i % 2 === 0 ? '#e0f2fe' : '#38bdf8';
          }
          break;
        }

        case 'enemy_regen': {
          // 💚 油腻再生：敌方绿色脉冲环 + 上升回血光泡
          const ring = allocEffect(rt);
          ring.kind = 'ring';
          ring.x = tx;
          ring.y = ty;
          ring.radius = 12;
          ring.maxRadius = 48;
          ring.life = 0.46;
          ring.color = '#34d399';
          for (let i = 0; i < 6; i++) {
            const p = allocParticle(rt);
            p.kind = 'bubble';
            p.x = tx + (Math.random() - 0.5) * 44;
            p.y = ty + 14 + (Math.random() - 0.5) * 14;
            p.vx = (Math.random() - 0.5) * 16;
            p.vy = -(36 + Math.random() * 34);
            p.size = 3.5 + Math.random() * 2.5;
            p.life = 0.52;
            p.color = 'rgba(52, 211, 153, 0.55)';
            p.strokeColor = '#a7f3d0';
          }
          break;
        }

        case 'enemy_spicy': {
          // 🔥 辛辣反呛：敌方辣油火星飞溅至受击我方角色
          spawnStrikeTrail(rt, fx, fy, tx, ty, '#f97316', false);
          spawnHitSparks(rt, tx, ty, '#fb923c', 5);
          break;
        }

        case 'shield_aura': {
          // 🛡️ 肉冻护盾：目标前排角色展开双层金白光盾环 + 晶莹粒子
          const targets = Array.isArray(options.targets) && options.targets.length > 0
            ? options.targets
            : [{ x: fx, y: fy }];
          targets.forEach((pos) => {
            for (let i = 0; i < 2; i++) {
              const ring = allocEffect(rt);
              ring.kind = 'ring';
              ring.x = pos.x;
              ring.y = pos.y;
              ring.delay = i * 0.08;
              ring.radius = 10;
              ring.maxRadius = 38 + i * 10;
              ring.life = 0.5;
              ring.color = i === 0 ? '#fde68a' : '#7dd3fc';
            }
            spawnHitSparks(rt, pos.x, pos.y, '#fef08a', 5);
          });
          break;
        }

        case 'ice_barrage': {
          // ❄️ 冰沙弹幕：向敌方全体齐射冰晶轨迹 + 碎冰爆裂
          const targets = Array.isArray(options.targets) && options.targets.length > 0
            ? options.targets
            : [{ x: tx, y: ty }];
          targets.forEach((pos) => {
            spawnStrikeTrail(rt, fx, fy, pos.x, pos.y, '#38bdf8', goldOutline);
            const ring = allocEffect(rt);
            ring.kind = 'ring';
            ring.x = pos.x;
            ring.y = pos.y;
            ring.radius = 8;
            ring.maxRadius = 36;
            ring.life = 0.44;
            ring.color = '#7dd3fc';
            for (let i = 0; i < 6; i++) {
              const p = allocParticle(rt);
              const a = Math.random() * Math.PI * 2;
              const spd = 45 + Math.random() * 75;
              p.kind = 'triangle';
              p.x = pos.x + (Math.random() - 0.5) * 14;
              p.y = pos.y + (Math.random() - 0.5) * 14;
              p.vx = Math.cos(a) * spd;
              p.vy = Math.sin(a) * spd - 22;
              p.g = 210;
              p.size = 4.5 + Math.random() * 3;
              p.angle = Math.random() * Math.PI * 2;
              p.vAngle = (Math.random() - 0.5) * 14;
              p.life = 0.48;
              p.color = i % 2 === 0 ? '#e0f2fe' : '#38bdf8';
            }
          });
          break;
        }

        case 'backstab_strike': {
          // 🗡️ 芥末切后排：高速翠绿突袭射线 + 十字毒辣斩
          spawnStrikeTrail(rt, fx, fy, tx, ty, '#84cc16', goldOutline);
          const count = options.heavy ? 2 : 1;
          for (let i = 0; i < count; i++) {
            const ef = allocEffect(rt);
            ef.kind = 'slash';
            ef.x = tx;
            ef.y = ty;
            ef.angle = i === 0 ? -0.68 : 0.68;
            ef.scale = options.heavy ? 1.38 : 1.08;
            ef.life = options.heavy ? 0.4 : 0.3;
            ef.color = '#84cc16';
            ef.secondaryColor = '#ecfccb';
            ef.goldOutline = goldOutline;
          }
          spawnHitSparks(rt, tx, ty, '#bef264', options.heavy ? 8 : 5);
          break;
        }

        case 'energy_link': {
          // ⚡ 鲜味充能：金色能量粒子弧线飞向主 C 并炸开金环
          const targets = Array.isArray(options.targets) && options.targets.length > 0
            ? options.targets
            : [{ x: fx, y: fy }];
          targets.forEach((pos) => {
            for (let i = 0; i < 7; i++) {
              const p = allocParticle(rt);
              p.kind = 'bubble';
              p.curved = true;
              p.sx = fx + (Math.random() - 0.5) * 10;
              p.sy = fy;
              p.tx = pos.x + (Math.random() - 0.5) * 10;
              p.ty = pos.y;
              p.cx = (p.sx + p.tx) * 0.5;
              p.cy = Math.min(p.sy, p.ty) - (36 + Math.random() * 28);
              p.size = 4.2 + Math.random() * 2.4;
              p.life = 0.36 + Math.random() * 0.14;
              p.color = 'rgba(250, 204, 21, 0.85)';
              p.strokeColor = '#fef9c3';
              if (i === 0) p.onArrive = 'gold_ring';
            }
          });
          break;
        }

        case 'normal_slash':
        default: {
          const slashColor = options.color || '#38bdf8';
          spawnStrikeTrail(rt, fx, fy, tx, ty, slashColor, goldOutline);
          const ef = allocEffect(rt);
          ef.kind = 'slash';
          ef.x = tx + (Math.random() - 0.5) * 14;
          ef.y = ty + (Math.random() - 0.5) * 12;
          ef.angle = (Math.random() < 0.5 ? -0.58 : 0.48) + (Math.random() - 0.5) * 0.32;
          ef.scale = options.heavy ? 1.32 : 1.02;
          ef.life = options.heavy ? 0.4 : 0.32;
          ef.color = slashColor;
          ef.secondaryColor = '#ffffff';
          ef.goldOutline = goldOutline;
          spawnHitSparks(rt, tx, ty, slashColor, options.heavy ? 6 : 4);
          break;
        }
      }

      startLoop(rt);
    },

    spawnFloater(text, pos, floaterType = 'normal') {
      const rt = runtimeRef.current;
      if (document.hidden) return;
      const f = allocFloater(rt);
      f.text = text;
      f.type = floaterType;
      const baseX = pos?.x ?? rt.width * 0.5;
      const baseY = pos?.y ?? rt.height * 0.36;
      const safeMarginX = (floaterType === 'crit' || floaterType === 'ult') ? 78 : 44;
      f.x = clamp(baseX + (Math.random() - 0.5) * 48, safeMarginX, Math.max(safeMarginX, rt.width - safeMarginX));
      f.y = floaterType === 'ult'
        ? Math.max(26, baseY - 26)
        : clamp(baseY + (Math.random() - 0.5) * 20, 28, Math.max(28, rt.height - 40));
      f.vx = (Math.random() - 0.5) * 14;
      f.life = floaterType === 'ult' ? 1.05 : floaterType === 'crit' ? 0.86 : 0.72;
      startLoop(rt);
    },

    setAmbientState(nextAmbient) {
      const rt = runtimeRef.current;
      rt.ambient = { ...rt.ambient, ...nextAmbient };
      if (!document.hidden && hasAmbientWork(rt)) {
        startLoop(rt);
      }
    },

    clearAll() {
      const rt = runtimeRef.current;
      clearBuffers(rt);
      rt.hitStopRemaining = 0;
    },
  }));

  return (
    <canvas
      ref={canvasRef}
      style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', pointerEvents: 'none', zIndex: 20 }}
    />
  );
});

export default BattleVfxCanvas;
