import React, { useEffect, useImperativeHandle, useRef, forwardRef } from 'react';

// ============================================================================
// 高性能 2D 战斗特效 Canvas 引擎（对象池 / 循环缓冲 / 按需唤醒 RAF）
// ============================================================================
const MAX_PARTICLES = 80;
const MAX_FLOATERS = 18;
const MAX_EFFECTS = 24;

const createParticleSlot = () => ({
  active: false,
  kind: 'circle', // 'triangle' | 'yolk' | 'circle' | 'steam' | 'spark' | 'bubble' | 'foam' | 'dust' | 'scallion' | 'lifesteal' | 'poisonBubble'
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
  kind: 'slash', // 'slash' | 'dual_claw' | 'oil_wave' | 'tear_ripple' | 'cola_beam' | 'poison_orb' | 'ring'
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
    const handleVisibility = () => {
      clearBuffers(rt);
      rt.lastTime = 0;
      rt.hitStopRemaining = 0;
      if (document.hidden && rt.running) {
        cancelAnimationFrame(rt.rafId);
        rt.rafId = 0;
        rt.running = false;
      } else if (!document.hidden && hasAmbientWork(rt)) {
        startLoop(rt);
      }
    };
    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      if (ro) ro.disconnect();
      window.removeEventListener('resize', resize);
      document.removeEventListener('visibilitychange', handleVisibility);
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
      rt.ctx.clearRect(0, 0, rt.width, rt.height);
    }
  };

  const hasAmbientWork = (rt) => {
    const a = rt.ambient;
    return Boolean(a.stunActive || a.burnActive || a.microwaveActive || a.berserkPos || a.colaPos);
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
    const ef = allocEffect(rt);
    ef.kind = 'ring';
    ef.x = x;
    ef.y = y;
    ef.life = 0.42;
    ef.color = '#fbbf24';
    ef.secondaryColor = '#fef08a';
    ef.radius = 6;
    ef.maxRadius = 30;
  };

  const spawnPoisonBurst = (rt, x, y) => {
    const count = 3 + (Math.random() < 0.5 ? 1 : 0);
    for (let i = 0; i < count; i++) {
      const p = allocParticle(rt);
      p.kind = 'poisonBubble';
      p.x = x + (Math.random() - 0.5) * 34;
      p.y = y + (Math.random() - 0.5) * 20;
      p.vx = (Math.random() - 0.5) * 14;
      p.vy = -(22 + Math.random() * 26);
      p.size = 3 + Math.random() * 2;
      p.endSize = 10 + Math.random() * 5;
      p.life = 0.48 + Math.random() * 0.22;
      p.color = i % 2 === 0 ? '#a855f7' : '#c084fc';
      p.strokeColor = '#e9d5ff';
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

    // 灼烧火星
    if (a.burnActive && a.enemyPos) {
      t.burn += dt;
      if (t.burn >= 0.14) {
        t.burn = 0;
        const p = allocParticle(rt);
        p.kind = 'spark';
        p.x = a.enemyPos.x + (Math.random() - 0.5) * 44;
        p.y = a.enemyPos.y + 12 + (Math.random() - 0.5) * 14;
        p.vx = (Math.random() - 0.5) * 24;
        p.vy = -(48 + Math.random() * 42);
        p.size = 2.2 + Math.random() * 2.2;
        p.life = 0.45 + Math.random() * 0.25;
        p.color = Math.random() < 0.5 ? '#fb923c' : '#ef4444';
      }
    }

    // 僵尸肉狂暴：周围冒血红蒸汽粒子
    if (a.berserkPos) {
      t.berserk += dt;
      if (t.berserk >= 0.18) {
        t.berserk = 0;
        const p = allocParticle(rt);
        p.kind = 'steam';
        p.x = a.berserkPos.x + (Math.random() - 0.5) * 26;
        p.y = a.berserkPos.y + (Math.random() - 0.5) * 14;
        p.vx = (Math.random() - 0.5) * 14;
        p.vy = -(24 + Math.random() * 22);
        p.size = 4;
        p.endSize = 11;
        p.life = 0.55 + Math.random() * 0.2;
        p.color = Math.random() < 0.5 ? '#dc2626' : '#ef4444';
      }
    }

    // 摇晃过的冰可乐：叠气压阶段偶尔冒棕色小气泡
    if (a.colaPos) {
      t.cola += dt;
      if (t.cola >= 0.32) {
        t.cola = 0;
        const p = allocParticle(rt);
        p.kind = 'bubble';
        p.x = a.colaPos.x + (Math.random() - 0.5) * 22;
        p.y = a.colaPos.y - 6;
        p.vx = (Math.random() - 0.5) * 12;
        p.vy = -(22 + Math.random() * 18);
        p.size = 2.5 + Math.random() * 2.5;
        p.life = 0.55 + Math.random() * 0.2;
        p.color = '#b45309';
        p.strokeColor = '#fcd34d';
      }
    }

    // 微波炉暴走：温热光尘粒子缓慢飘动
    if (a.microwaveActive) {
      t.microwave += dt;
      if (t.microwave >= 0.16) {
        t.microwave = 0;
        const p = allocParticle(rt);
        p.kind = 'dust';
        p.x = Math.random() * rt.width;
        p.y = rt.height - Math.random() * 40;
        p.vx = (Math.random() - 0.5) * 18;
        p.vy = -(18 + Math.random() * 24);
        p.size = 1.8 + Math.random() * 2.4;
        p.life = 1.2 + Math.random() * 0.7;
        p.color = Math.random() < 0.5 ? '#fde68a' : '#fb923c';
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
      if (ef.kind === 'poison_orb' && !ef.triggeredImpact && ef.age >= ef.life * 0.92) {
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
    const edge = 28;

    ctx.save();
    // 顶部、底部、左侧、右侧暗橙色脉冲内发光晕
    const alpha = 0.34 * pulse;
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
    const alpha = progress < 0.25 ? progress / 0.25 : 1 - (progress - 0.25) / 0.75;
    const sweep = clamp(progress * 1.6, 0, 1);
    const radius = 34 * scale;

    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.globalAlpha = clamp(alpha, 0, 1);

    const startA = -Math.PI * 0.65;
    const endA = startA + Math.PI * 1.15 * sweep;

    // 弯月刀光主体路径
    ctx.beginPath();
    ctx.arc(0, 0, radius, startA, endA);
    ctx.arc(4 * scale, 3 * scale, radius * 0.74, endA, startA, true);
    ctx.closePath();

    if (goldOutline) {
      ctx.lineWidth = 3.2;
      ctx.strokeStyle = '#fbbf24';
      ctx.stroke();
    }

    const grad = ctx.createLinearGradient(-radius, -radius, radius, radius);
    grad.addColorStop(0, secondaryColor);
    grad.addColorStop(0.55, color);
    grad.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = grad;
    ctx.fill();
    ctx.restore();
  };

  const drawEffects = (rt, ctx) => {
    for (let i = 0; i < MAX_EFFECTS; i++) {
      const ef = rt.effects[i];
      if (!ef.active || ef.delay > 0) continue;
      const u = clamp(ef.age / ef.life, 0, 1);

      if (ef.kind === 'slash') {
        drawCrescentSlash(ctx, ef.x, ef.y, ef.angle, ef.scale, u, ef.color, ef.secondaryColor, ef.goldOutline);
      } else if (ef.kind === 'dual_claw') {
        // 双道暗红爪痕
        drawCrescentSlash(ctx, ef.x - 10, ef.y - 7, ef.angle, ef.scale, u, '#991b1b', '#f87171', ef.goldOutline);
        drawCrescentSlash(ctx, ef.x + 10, ef.y + 7, ef.angle + 0.14, ef.scale * 0.96, clamp(u * 1.08, 0, 1), '#dc2626', '#fca5a5', ef.goldOutline);
      } else if (ef.kind === 'oil_wave') {
        // 老干妈女帝：底部向上翻涌半透明红油波浪
        const w = rt.width;
        const h = rt.height;
        const rise = 1 - Math.pow(1 - Math.min(1, u * 1.35), 2);
        const crestY = h - rise * (h * 0.72);
        const alpha = u < 0.7 ? 0.44 : 0.44 * (1 - (u - 0.7) / 0.3);

        ctx.save();
        ctx.globalAlpha = clamp(alpha, 0, 1);
        ctx.beginPath();
        ctx.moveTo(0, h);
        const steps = 16;
        for (let s = 0; s <= steps; s++) {
          const px = (s / steps) * w;
          const wave = Math.sin(s * 0.9 + u * 11) * 9 + Math.cos(s * 1.5 - u * 8) * 4;
          ctx.lineTo(px, crestY + wave);
        }
        ctx.lineTo(w, h);
        ctx.closePath();

        const grad = ctx.createLinearGradient(0, crestY - 12, 0, h);
        grad.addColorStop(0, '#f97316');
        grad.addColorStop(0.25, '#dc2626');
        grad.addColorStop(1, '#7f1d1d');
        ctx.fillStyle = grad;
        ctx.fill();

        // 波峰油光高光线
        ctx.lineWidth = 2.5;
        ctx.strokeStyle = 'rgba(253, 186, 116, 0.85)';
        ctx.stroke();
        ctx.restore();
      } else if (ef.kind === 'tear_ripple') {
        // 半颗洋葱：淡紫/黄绿半透明同心圆催泪波纹
        const curX = ef.x + (ef.tx - ef.x) * u;
        const curY = ef.y + (ef.ty - ef.y) * u;
        const r = ef.radius + (ef.maxRadius - ef.radius) * (1 - Math.pow(1 - u, 2));
        const alpha = (1 - u) * 0.72;

        ctx.save();
        ctx.globalAlpha = clamp(alpha, 0, 1);
        ctx.beginPath();
        ctx.arc(curX, curY, r, 0, Math.PI * 2);
        ctx.strokeStyle = ef.color;
        ctx.lineWidth = 3.5 * (1 - u * 0.5);
        ctx.stroke();

        ctx.beginPath();
        ctx.arc(curX, curY, r * 0.72, 0, Math.PI * 2);
        ctx.strokeStyle = ef.secondaryColor;
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.restore();
      } else if (ef.kind === 'cola_beam') {
        // 摇晃过的冰可乐：高压棕色碳酸气柱光束
        const alpha = u < 0.2 ? u / 0.2 : 1 - (u - 0.2) / 0.8;
        const width = (1 - u * 0.45) * 18;
        const dx = ef.tx - ef.x;
        const dy = ef.ty - ef.y;
        const len = Math.hypot(dx, dy) || 1;
        const angle = Math.atan2(dy, dx);

        ctx.save();
        ctx.translate(ef.x, ef.y);
        ctx.rotate(angle);
        ctx.globalAlpha = clamp(alpha, 0, 1);

        // 外层棕色气柱
        const grad = ctx.createLinearGradient(0, -width, 0, width);
        grad.addColorStop(0, 'rgba(120, 53, 15, 0.15)');
        grad.addColorStop(0.25, '#92400e');
        grad.addColorStop(0.5, '#f59e0b');
        grad.addColorStop(0.75, '#92400e');
        grad.addColorStop(1, 'rgba(120, 53, 15, 0.15)');
        ctx.fillStyle = grad;
        ctx.fillRect(0, -width * 0.5, len, width);

        // 中央白色高压气泡核心
        ctx.fillStyle = 'rgba(254, 243, 199, 0.88)';
        ctx.fillRect(0, -width * 0.16, len, width * 0.32);
        ctx.restore();
      } else if (ef.kind === 'poison_orb') {
        // 发芽土豆：抛物线飞行荧光绿毒球
        const inv = 1 - u;
        const cx = (ef.x + ef.tx) * 0.5 + (ef.x < ef.tx ? -24 : 24);
        const cy = Math.min(ef.y, ef.ty) - 52;
        const px = inv * inv * ef.x + 2 * inv * u * cx + u * u * ef.tx;
        const py = inv * inv * ef.y + 2 * inv * u * cy + u * u * ef.ty;
        const r = 6.5 * ef.scale;

        ctx.save();
        // 拖尾
        const prevU = Math.max(0, u - 0.12);
        const pinv = 1 - prevU;
        const tx = pinv * pinv * ef.x + 2 * pinv * prevU * cx + prevU * prevU * ef.tx;
        const ty = pinv * pinv * ef.y + 2 * pinv * prevU * cy + prevU * prevU * ef.ty;
        ctx.beginPath();
        ctx.moveTo(tx, ty);
        ctx.lineTo(px, py);
        ctx.strokeStyle = 'rgba(163, 230, 53, 0.55)';
        ctx.lineWidth = r * 1.1;
        ctx.lineCap = 'round';
        ctx.stroke();

        // 毒球本体
        ctx.beginPath();
        ctx.arc(px, py, r, 0, Math.PI * 2);
        ctx.fillStyle = '#a3e635';
        ctx.fill();
        ctx.lineWidth = 2;
        ctx.strokeStyle = '#365314';
        ctx.stroke();

        ctx.beginPath();
        ctx.arc(px - r * 0.28, py - r * 0.28, r * 0.32, 0, Math.PI * 2);
        ctx.fillStyle = '#ecfccb';
        ctx.fill();
        ctx.restore();
      } else if (ef.kind === 'ring') {
        const r = ef.radius + (ef.maxRadius - ef.radius) * u;
        ctx.save();
        ctx.globalAlpha = clamp(1 - u, 0, 1);
        ctx.beginPath();
        ctx.arc(ef.x, ef.y, r, 0, Math.PI * 2);
        ctx.strokeStyle = ef.color;
        ctx.lineWidth = 3 * (1 - u * 0.5);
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
        ctx.lineTo(s * 0.9, s * 0.75);
        ctx.lineTo(-s * 0.85, s * 0.55);
        ctx.closePath();
        ctx.fillStyle = p.color;
        ctx.fill();
        ctx.lineWidth = 1;
        ctx.strokeStyle = '#cbd5e1';
        ctx.stroke();
      } else if (p.kind === 'yolk') {
        // 临期鸡蛋：金黄蛋液飞溅
        ctx.translate(p.x, p.y);
        ctx.rotate(Math.atan2(p.vy, p.vx));
        ctx.beginPath();
        ctx.ellipse(0, 0, p.size * 1.35, p.size * 0.85, 0, 0, Math.PI * 2);
        ctx.fillStyle = '#facc15';
        ctx.fill();
        ctx.lineWidth = 1.2;
        ctx.strokeStyle = '#d97706';
        ctx.stroke();
      } else if (p.kind === 'steam') {
        // 血红蒸汽粒子
        const r = p.size + (p.endSize - p.size) * u;
        ctx.globalAlpha = clamp((1 - u) * 0.45, 0, 1);
        ctx.beginPath();
        ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
        ctx.fillStyle = p.color;
        ctx.fill();
      } else if (p.kind === 'spark' || p.kind === 'dust') {
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * (1 - u * 0.35), 0, Math.PI * 2);
        ctx.fillStyle = p.color;
        ctx.fill();
      } else if (p.kind === 'lifesteal') {
        // 翠绿吸血光点
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * 1.5, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(52, 211, 153, 0.32)';
        ctx.fill();
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fillStyle = '#34d399';
        ctx.fill();
      } else if (p.kind === 'bubble' || p.kind === 'foam') {
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * (p.kind === 'foam' ? 1 - u * 0.25 : 1), 0, Math.PI * 2);
        ctx.fillStyle = p.color;
        ctx.fill();
        if (p.strokeColor) {
          ctx.lineWidth = 1.2;
          ctx.strokeStyle = p.strokeColor;
          ctx.stroke();
        }
      } else if (p.kind === 'poisonBubble') {
        // 膨胀破裂的紫色毒气泡
        const r = p.size + (p.endSize - p.size) * u;
        if (u > 0.82) {
          // 破裂瞬间的放射短线
          ctx.strokeStyle = p.strokeColor || '#e9d5ff';
          ctx.lineWidth = 1.5;
          for (let k = 0; k < 5; k++) {
            const a = (k / 5) * Math.PI * 2;
            ctx.beginPath();
            ctx.moveTo(p.x + Math.cos(a) * r * 0.7, p.y + Math.sin(a) * r * 0.7);
            ctx.lineTo(p.x + Math.cos(a) * r * 1.25, p.y + Math.sin(a) * r * 1.25);
            ctx.stroke();
          }
        } else {
          ctx.beginPath();
          ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
          ctx.fillStyle = 'rgba(168, 85, 247, 0.38)';
          ctx.fill();
          ctx.lineWidth = 1.6;
          ctx.strokeStyle = p.color;
          ctx.stroke();
        }
      } else if (p.kind === 'scallion') {
        // 干瘪小葱：绿色葱花段
        ctx.translate(p.x, p.y);
        ctx.rotate(p.angle);
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.size, -p.size * 0.42, p.size * 2, p.size * 0.84);
        ctx.strokeStyle = '#dcfce7';
        ctx.lineWidth = 1;
        ctx.strokeRect(-p.size, -p.size * 0.42, p.size * 2, p.size * 0.84);
      } else {
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fillStyle = p.color;
        ctx.fill();
      }
      ctx.restore();
    }
  };

  // 眩晕时敌方头顶旋转黄色小星
  const drawStunStars = (rt, ctx) => {
    if (!rt.ambient.stunActive || !rt.ambient.enemyHeadPos) return;
    const { x, y } = rt.ambient.enemyHeadPos;
    const t = rt.ambientClock * 4.2;

    ctx.save();
    for (let i = 0; i < 3; i++) {
      const a = t + (i * Math.PI * 2) / 3;
      const sx = x + Math.cos(a) * 26;
      const sy = y + Math.sin(a) * 7;
      const r = 4.2 + Math.sin(a) * 1.2;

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
      ctx.lineWidth = 1;
      ctx.strokeStyle = '#b45309';
      ctx.stroke();
      ctx.restore();
    }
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
      const lift = f.type === 'ult' ? 38 : 46;
      const curY = f.y - lift * (1 - Math.pow(1 - u, 2));
      const curX = f.x + f.vx * u;
      const alpha = u < 0.7 ? 1 : 1 - (u - 0.7) / 0.3;

      ctx.save();
      ctx.globalAlpha = clamp(alpha, 0, 1);
      ctx.translate(curX, curY);

      if (f.type === 'crit') {
        // 暴击：放大 1.45 倍、金红渐变、先弹大后回缩曲线
        const popScale = u < 0.16
          ? 0.75 + (u / 0.16) * 0.78 // 0.75 -> 1.53
          : u < 0.34
          ? 1.53 - ((u - 0.16) / 0.18) * 0.53 // 1.53 -> 1.0
          : 1.0;
        ctx.scale(popScale, popScale);
        const fontSize = Math.round(13 * 1.45); // ~19px
        ctx.font = `900 ${fontSize}px system-ui, -apple-system, sans-serif`;
        ctx.lineWidth = 3.5;
        ctx.strokeStyle = 'rgba(15, 23, 42, 0.92)';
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
          // 4~6 片白色三角形碎蛋壳 + 1 滴金黄蛋液飞溅
          const shellCount = 4 + Math.floor(Math.random() * 3);
          for (let i = 0; i < shellCount; i++) {
            const p = allocParticle(rt);
            const a = -Math.PI * 0.85 + Math.random() * Math.PI * 0.7 + (Math.random() - 0.5) * 0.9;
            const spd = 75 + Math.random() * 95;
            p.kind = 'triangle';
            p.x = tx + (Math.random() - 0.5) * 8;
            p.y = ty + (Math.random() - 0.5) * 8;
            p.vx = Math.cos(a) * spd;
            p.vy = Math.sin(a) * spd - 35;
            p.g = 420;
            p.size = 4.2 + Math.random() * 2.8;
            p.angle = Math.random() * Math.PI * 2;
            p.vAngle = (Math.random() - 0.5) * 14;
            p.life = 0.42 + Math.random() * 0.18;
            p.color = i % 2 === 0 ? '#ffffff' : '#fef3c7';
          }
          // 1 滴金黄蛋液
          const yolk = allocParticle(rt);
          const ya = -Math.PI * 0.5 + (Math.random() - 0.5) * 1.1;
          yolk.kind = 'yolk';
          yolk.x = tx;
          yolk.y = ty;
          yolk.vx = Math.cos(ya) * (65 + Math.random() * 45);
          yolk.vy = Math.sin(ya) * (85 + Math.random() * 40) - 20;
          yolk.g = 380;
          yolk.size = 4.5;
          yolk.life = 0.46;
          break;
        }

        case 'zombie_slash': {
          const ef = allocEffect(rt);
          ef.kind = 'slash';
          ef.x = tx + (Math.random() - 0.5) * 14;
          ef.y = ty + (Math.random() - 0.5) * 10;
          ef.angle = -Math.PI * 0.25 + (Math.random() - 0.5) * 0.3;
          ef.scale = options.heavy ? 1.35 : 1.0;
          ef.life = options.heavy ? 0.34 : 0.26;
          ef.color = '#38bdf8';
          ef.secondaryColor = '#e0f2fe';
          ef.goldOutline = goldOutline;
          break;
        }

        case 'zombie_berserk': {
          // 触发解冻狂暴瞬间爆发血红蒸汽
          for (let i = 0; i < 8; i++) {
            const p = allocParticle(rt);
            p.kind = 'steam';
            p.x = fx + (Math.random() - 0.5) * 20;
            p.y = fy + (Math.random() - 0.5) * 12;
            p.vx = (Math.random() - 0.5) * 42;
            p.vy = -(35 + Math.random() * 45);
            p.size = 5;
            p.endSize = 14;
            p.life = 0.55 + Math.random() * 0.2;
            p.color = i % 2 === 0 ? '#dc2626' : '#f87171';
          }
          break;
        }

        case 'zombie_berserk_slash': {
          // 狂暴升级：双道暗红爪痕 + 2~3 颗翠绿吸血光点弧线飞回僵尸肉
          const ef = allocEffect(rt);
          ef.kind = 'dual_claw';
          ef.x = tx;
          ef.y = ty;
          ef.angle = -Math.PI * 0.22 + (Math.random() - 0.5) * 0.25;
          ef.scale = options.heavy ? 1.35 : 1.08;
          ef.life = 0.32;
          ef.goldOutline = goldOutline;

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
            p.cx = (p.sx + p.tx) * 0.5 + side * (36 + Math.random() * 26);
            p.cy = (p.sy + p.ty) * 0.5 - 12;
            p.size = 3.6;
            p.life = 0.42 + i * 0.06;
          }
          break;
        }

        case 'laoganma_ult': {
          // 底部向上翻涌半透明红油波浪 + 敌方位置火星爆发
          const wave = allocEffect(rt);
          wave.kind = 'oil_wave';
          wave.life = 0.68;

          for (let i = 0; i < 10; i++) {
            const p = allocParticle(rt);
            p.kind = 'spark';
            p.x = tx + (Math.random() - 0.5) * 46;
            p.y = ty + 14 + (Math.random() - 0.5) * 18;
            p.vx = (Math.random() - 0.5) * 40;
            p.vy = -(55 + Math.random() * 65);
            p.size = 2.4 + Math.random() * 2.4;
            p.life = 0.5 + Math.random() * 0.25;
            p.color = i % 2 === 0 ? '#fb923c' : '#ef4444';
          }
          break;
        }

        case 'onion_ult': {
          // 从洋葱向敌方扩散 2 道淡紫/黄绿半透明同心圆催泪波纹
          for (let i = 0; i < 2; i++) {
            const ef = allocEffect(rt);
            ef.kind = 'tear_ripple';
            ef.x = fx;
            ef.y = fy;
            ef.tx = tx;
            ef.ty = ty;
            ef.radius = 10;
            ef.maxRadius = 64;
            ef.life = 0.48;
            ef.delay = i * 0.11;
            ef.color = i === 0 ? '#c084fc' : '#bef264';
            ef.secondaryColor = i === 0 ? '#bef264' : '#d8b4fe';
          }
          break;
        }

        case 'onion_death': {
          // 阵亡被动：原地炸开更大范围催泪波纹
          for (let i = 0; i < 3; i++) {
            const ef = allocEffect(rt);
            ef.kind = 'tear_ripple';
            ef.x = fx;
            ef.y = fy;
            ef.tx = fx;
            ef.ty = fy;
            ef.radius = 12;
            ef.maxRadius = 115;
            ef.life = 0.58;
            ef.delay = i * 0.08;
            ef.color = i % 2 === 0 ? '#c084fc' : '#bef264';
            ef.secondaryColor = '#e9d5ff';
          }
          break;
        }

        case 'cola_bubble': {
          for (let i = 0; i < 2; i++) {
            const p = allocParticle(rt);
            p.kind = 'bubble';
            p.x = fx + (Math.random() - 0.5) * 20;
            p.y = fy - 4;
            p.vx = (Math.random() - 0.5) * 14;
            p.vy = -(24 + Math.random() * 20);
            p.size = 2.6 + Math.random() * 2;
            p.life = 0.48;
            p.color = '#92400e';
            p.strokeColor = '#fcd34d';
          }
          break;
        }

        case 'cola_ult': {
          // 高压棕色碳酸气柱光束 + 命中点白色泡沫圆粒 + 50ms 顿帧
          const beam = allocEffect(rt);
          beam.kind = 'cola_beam';
          beam.x = fx;
          beam.y = fy - 8;
          beam.tx = tx;
          beam.ty = ty;
          beam.life = 0.34;

          for (let i = 0; i < 12; i++) {
            const p = allocParticle(rt);
            const a = Math.random() * Math.PI * 2;
            const spd = 45 + Math.random() * 95;
            p.kind = 'foam';
            p.x = tx + (Math.random() - 0.5) * 10;
            p.y = ty + (Math.random() - 0.5) * 10;
            p.vx = Math.cos(a) * spd;
            p.vy = Math.sin(a) * spd - 20;
            p.g = 110;
            p.size = 3.2 + Math.random() * 4.5;
            p.life = 0.42 + Math.random() * 0.2;
            p.color = '#ffffff';
            p.strokeColor = '#e2e8f0';
          }
          rt.hitStopRemaining = 0.05;
          break;
        }

        case 'potato_poison': {
          // 抛物线飞行荧光绿毒球，命中后自动爆出 3~4 个膨胀破裂的紫色毒气泡
          const orb = allocEffect(rt);
          orb.kind = 'poison_orb';
          orb.x = fx;
          orb.y = fy - 6;
          orb.tx = tx;
          orb.ty = ty;
          orb.scale = options.heavy ? 1.25 : 1.0;
          orb.life = 0.28;
          break;
        }

        case 'scallion_sacrifice': {
          // 8~10 段绿色葱花抛物线散落向存活队友，并触发金色增益光环
          const targets = Array.isArray(options.targets) && options.targets.length > 0
            ? options.targets
            : [{ x: rt.width * 0.5, y: rt.height * 0.86 }];
          const count = 8 + Math.floor(Math.random() * 3);
          for (let i = 0; i < count; i++) {
            const target = targets[i % targets.length];
            const p = allocParticle(rt);
            p.kind = 'scallion';
            p.curved = true;
            p.sx = fx + (Math.random() - 0.5) * 10;
            p.sy = fy;
            p.tx = target.x + (Math.random() - 0.5) * 12;
            p.ty = target.y;
            p.cx = (p.sx + p.tx) * 0.5;
            p.cy = Math.min(p.sy, p.ty) - (38 + Math.random() * 34);
            p.size = 4.2;
            p.angle = Math.random() * Math.PI;
            p.vAngle = (Math.random() - 0.5) * 14;
            p.life = 0.36 + Math.random() * 0.14;
            p.color = i % 2 === 0 ? '#22c55e' : '#4ade80';
            // 每个队友由第一片落下的葱花触发金色光环
            if (i < targets.length) p.onArrive = 'gold_ring';
          }
          break;
        }

        case 'yogurt_ult': {
          const ef = allocEffect(rt);
          ef.kind = 'slash';
          ef.x = tx;
          ef.y = ty;
          ef.angle = -Math.PI * 0.3;
          ef.scale = 1.1;
          ef.life = 0.28;
          ef.color = '#38bdf8';
          ef.secondaryColor = '#f0f9ff';
          ef.goldOutline = goldOutline;
          const targets = Array.isArray(options.targets) ? options.targets : [];
          targets.forEach((pos) => {
            const ring = allocEffect(rt);
            ring.kind = 'ring';
            ring.x = pos.x;
            ring.y = pos.y;
            ring.radius = 6;
            ring.maxRadius = 26;
            ring.life = 0.42;
            ring.color = '#34d399';
          });
          break;
        }

        case 'normal_slash':
        default: {
          const ef = allocEffect(rt);
          ef.kind = 'slash';
          ef.x = tx + (Math.random() - 0.5) * 16;
          ef.y = ty + (Math.random() - 0.5) * 12;
          ef.angle = (Math.random() < 0.5 ? -0.55 : 0.45) + (Math.random() - 0.5) * 0.35;
          ef.scale = options.heavy ? 1.25 : 0.88;
          ef.life = 0.22;
          ef.color = options.color || '#f8fafc';
          ef.secondaryColor = '#ffffff';
          ef.goldOutline = goldOutline;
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
      f.x = clamp(baseX + (Math.random() - 0.5) * 64, 36, Math.max(36, rt.width - 36));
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
