const express = require('express');
const path = require('path');
const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use('/public', express.static(path.join(__dirname, 'public')));

// ── State ──
let immunityClaimed = false;
let winnerTimestamp = null;

// ── Shared Styles ──
const BASE_STYLES = `
  @import url('https://fonts.googleapis.com/css2?family=Cinzel+Decorative:wght@400;700;900&family=Cinzel:wght@400;700&family=MedievalSharp&display=swap');

  *, *::before, *::after { margin: 0; padding: 0; box-sizing: border-box; }

  :root {
    --ember: #e8531e;
    --gold: #d4a017;
    --ash: #1a1008;
    --smoke: #2a1f12;
    --sand: #c4a265;
    --charcoal: #0d0a05;
  }

  body {
    font-family: 'Cinzel', serif;
    background: var(--charcoal);
    color: var(--sand);
    min-height: 100vh;
    overflow-x: hidden;
  }

  .page-wrap {
    min-height: 100vh;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    padding: 2rem;
    position: relative;
  }

  /* Animated ember particles */
  .embers {
    position: fixed;
    top: 0; left: 0;
    width: 100%; height: 100%;
    pointer-events: none;
    z-index: 0;
    overflow: hidden;
  }
  .ember-particle {
    position: absolute;
    bottom: -10px;
    width: 4px; height: 4px;
    background: var(--ember);
    border-radius: 50%;
    box-shadow: 0 0 6px 2px rgba(232,83,30,0.6);
    animation: float-up linear infinite;
    opacity: 0;
  }
  @keyframes float-up {
    0%   { transform: translateY(0) translateX(0); opacity: 0; }
    10%  { opacity: 1; }
    90%  { opacity: 0.6; }
    100% { transform: translateY(-100vh) translateX(40px); opacity: 0; }
  }

  .grain-overlay {
    position: fixed;
    top: 0; left: 0;
    width: 100%; height: 100%;
    background-image: url("data:image/svg+xml,%3Csvg viewBox='0 0 256 256' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)' opacity='0.04'/%3E%3C/svg%3E");
    pointer-events: none;
    z-index: 1;
  }

  .content { position: relative; z-index: 2; text-align: center; max-width: 600px; }

  .tribal-border {
    border: 2px solid var(--gold);
    border-image: repeating-linear-gradient(
      45deg, var(--gold), var(--gold) 4px, transparent 4px, transparent 8px
    ) 6;
    padding: 2.5rem 2rem;
    background: rgba(26,16,8,0.85);
    backdrop-filter: blur(4px);
  }
`;

// ── Helper: Generate ember particles HTML ──
function embers(count = 18) {
  let html = '<div class="embers">';
  for (let i = 0; i < count; i++) {
    const left = Math.random() * 100;
    const dur = 4 + Math.random() * 6;
    const delay = Math.random() * 8;
    const size = 2 + Math.random() * 4;
    html += `<div class="ember-particle" style="left:${left}%;animation-duration:${dur}s;animation-delay:${delay}s;width:${size}px;height:${size}px;"></div>`;
  }
  html += '</div>';
  return html;
}

// ══════════════════════════════════════
// HOME PAGE
// ══════════════════════════════════════
app.get('/', (req, res) => {
  res.send(`<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Tribal Council</title>
  <style>
    ${BASE_STYLES}

    body {
      background:
        radial-gradient(ellipse at 50% 80%, rgba(232,83,30,0.15) 0%, transparent 60%),
        radial-gradient(ellipse at 50% 100%, rgba(212,160,23,0.08) 0%, transparent 40%),
        var(--charcoal);
    }

    .campfire-scene {
      position: relative;
      width: 260px; height: 260px;
      margin: 0 auto 2rem;
    }

    /* CSS Campfire */
    .fire-wrap {
      position: absolute;
      bottom: 60px;
      left: 50%; transform: translateX(-50%);
      width: 80px; height: 100px;
    }
    .flame {
      position: absolute;
      bottom: 0;
      border-radius: 50% 50% 50% 50% / 60% 60% 40% 40%;
      animation: flicker ease-in-out infinite;
    }
    .flame.main {
      left: 10px; width: 60px; height: 90px;
      background: linear-gradient(to top, #e8531e, #d4a017 40%, #fff3 80%);
      animation-duration: 0.8s;
    }
    .flame.left {
      left: 0; width: 35px; height: 65px;
      background: linear-gradient(to top, #c0350a, #e8531e 60%, #d4a01788);
      animation-duration: 1.1s; animation-delay: 0.2s;
    }
    .flame.right {
      right: 0; width: 30px; height: 55px;
      background: linear-gradient(to top, #c0350a, #e8531e 50%, #d4a01766);
      animation-duration: 0.9s; animation-delay: 0.4s;
    }
    @keyframes flicker {
      0%, 100% { transform: scaleX(1) scaleY(1) rotate(-1deg); opacity: 1; }
      25% { transform: scaleX(0.9) scaleY(1.05) rotate(1deg); opacity: 0.95; }
      50% { transform: scaleX(1.05) scaleY(0.95) rotate(-2deg); opacity: 1; }
      75% { transform: scaleX(0.95) scaleY(1.02) rotate(1deg); opacity: 0.9; }
    }

    /* Fire glow */
    .fire-glow {
      position: absolute;
      bottom: 40px; left: 50%; transform: translateX(-50%);
      width: 200px; height: 120px;
      background: radial-gradient(ellipse, rgba(232,83,30,0.4), transparent 70%);
      filter: blur(20px);
      animation: glow-pulse 2s ease-in-out infinite;
    }
    @keyframes glow-pulse {
      0%, 100% { opacity: 0.7; transform: translateX(-50%) scale(1); }
      50% { opacity: 1; transform: translateX(-50%) scale(1.1); }
    }

    /* Logs */
    .logs {
      position: absolute; bottom: 30px;
      left: 50%; transform: translateX(-50%);
      width: 140px; height: 40px;
    }
    .log {
      position: absolute;
      height: 18px;
      background: linear-gradient(to bottom, #4a2c0a, #2d1a06);
      border-radius: 9px;
      border: 1px solid #5a3410;
    }
    .log:nth-child(1) { width: 120px; bottom: 0; left: 10px; transform: rotate(-8deg); }
    .log:nth-child(2) { width: 110px; bottom: 4px; left: 15px; transform: rotate(12deg); }
    .log:nth-child(3) { width: 90px; bottom: 12px; left: 25px; transform: rotate(-3deg); }

    /* Rocks */
    .rocks {
      position: absolute; bottom: 18px;
      left: 50%; transform: translateX(-50%);
      width: 180px; height: 30px;
    }
    .rock {
      position: absolute; bottom: 0;
      background: linear-gradient(135deg, #3a3a3a, #1e1e1e);
      border-radius: 50% 50% 45% 45%;
      border: 1px solid #4a4a4a;
    }
    .rock:nth-child(1) { width: 30px; height: 22px; left: 0; }
    .rock:nth-child(2) { width: 25px; height: 18px; left: 28px; }
    .rock:nth-child(3) { width: 35px; height: 20px; left: 55px; }
    .rock:nth-child(4) { width: 28px; height: 19px; left: 92px; }
    .rock:nth-child(5) { width: 32px; height: 21px; left: 118px; }
    .rock:nth-child(6) { width: 26px; height: 17px; left: 148px; }

    h1 {
      font-family: 'Cinzel Decorative', serif;
      font-size: clamp(1.8rem, 5vw, 2.8rem);
      font-weight: 900;
      color: var(--gold);
      text-shadow: 0 0 30px rgba(212,160,23,0.4), 0 2px 4px rgba(0,0,0,0.8);
      letter-spacing: 0.06em;
      margin-bottom: 0.5rem;
    }

    .subtitle {
      font-family: 'MedievalSharp', cursive;
      font-size: 1.05rem;
      color: var(--sand);
      opacity: 0.7;
      margin-bottom: 2rem;
      letter-spacing: 0.12em;
      text-transform: uppercase;
    }

    .immunity-btn {
      display: inline-block;
      padding: 1.1rem 2.5rem;
      font-family: 'Cinzel Decorative', serif;
      font-size: 1.1rem;
      font-weight: 700;
      color: var(--charcoal);
      background: linear-gradient(135deg, var(--gold), #b8860b, var(--gold));
      background-size: 200% 200%;
      border: none;
      border-radius: 0;
      cursor: pointer;
      text-transform: uppercase;
      letter-spacing: 0.1em;
      position: relative;
      transition: all 0.3s;
      text-decoration: none;
      animation: shimmer 3s ease-in-out infinite;
      box-shadow: 0 0 20px rgba(212,160,23,0.3), inset 0 1px 0 rgba(255,255,255,0.2);
    }
    @keyframes shimmer {
      0%, 100% { background-position: 0% 50%; }
      50% { background-position: 100% 50%; }
    }
    .immunity-btn:hover {
      transform: translateY(-2px);
      box-shadow: 0 0 40px rgba(212,160,23,0.5), inset 0 1px 0 rgba(255,255,255,0.3);
    }
    .immunity-btn:active { transform: translateY(0); }

    .torch-left, .torch-right {
      position: absolute;
      top: 20px;
      width: 12px; height: 120px;
      background: linear-gradient(to bottom, #5a3410, #3a2008);
      border-radius: 3px;
    }
    .torch-left { left: 20px; transform: rotate(-5deg); }
    .torch-right { right: 20px; transform: rotate(5deg); }
    .torch-flame {
      position: absolute;
      top: -25px; left: -10px;
      width: 32px; height: 35px;
      border-radius: 50% 50% 50% 50% / 60% 60% 40% 40%;
      background: linear-gradient(to top, #e8531e, #d4a017 60%, #fff3);
      animation: flicker 1s ease-in-out infinite;
    }

    /* Admin link */
    .admin-link {
      position: fixed;
      bottom: 1rem;
      right: 1rem;
      font-size: 0.7rem;
      color: rgba(196,162,101,0.2);
      text-decoration: none;
      transition: color 0.3s;
      z-index: 10;
    }
    .admin-link:hover { color: rgba(196,162,101,0.5); }

    /* Fade in */
    .fade-in { animation: fadeIn 1.2s ease-out forwards; opacity: 0; }
    .fade-in-delay { animation: fadeIn 1.2s ease-out 0.3s forwards; opacity: 0; }
    .fade-in-delay2 { animation: fadeIn 1.2s ease-out 0.6s forwards; opacity: 0; }
    @keyframes fadeIn { to { opacity: 1; } }
  </style>
</head>
<body>
  ${embers(20)}
  <div class="grain-overlay"></div>

  <div class="page-wrap">
    <div class="content">
      <div class="campfire-scene fade-in">
        <div class="torch-left"><div class="torch-flame"></div></div>
        <div class="torch-right"><div class="torch-flame" style="animation-delay:0.5s"></div></div>
        <div class="fire-glow"></div>
        <div class="fire-wrap">
          <div class="flame main"></div>
          <div class="flame left"></div>
          <div class="flame right"></div>
        </div>
        <div class="logs"><div class="log"></div><div class="log"></div><div class="log"></div></div>
        <div class="rocks"><div class="rock"></div><div class="rock"></div><div class="rock"></div><div class="rock"></div><div class="rock"></div><div class="rock"></div></div>
      </div>

      <div class="tribal-border">
        <h1 class="fade-in-delay">Tribal Council</h1>
        <p class="subtitle fade-in-delay">The tribe has spoken</p>
        <a href="/claim" class="immunity-btn fade-in-delay2">Do You Want Immunity?</a>
      </div>
    </div>
  </div>

  <a href="/admin" class="admin-link">&#9881;</a>
</body>
</html>`);
});

// ══════════════════════════════════════
// CLAIM ROUTE (redirects based on state)
// ══════════════════════════════════════
app.get('/claim', (req, res) => {
  if (!immunityClaimed) {
    immunityClaimed = true;
    winnerTimestamp = new Date().toISOString();
    return res.redirect('/winner');
  }
  return res.redirect('/eliminated');
});

// ══════════════════════════════════════
// WINNER PAGE
// ══════════════════════════════════════
app.get('/winner', (req, res) => {
  // Only show if immunity has been claimed
  if (!immunityClaimed) return res.redirect('/');

  res.send(`<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Immunity Won!</title>
  <style>
    ${BASE_STYLES}

    body {
      background:
        radial-gradient(ellipse at 50% 40%, rgba(212,160,23,0.2) 0%, transparent 60%),
        radial-gradient(ellipse at 50% 60%, rgba(232,83,30,0.08) 0%, transparent 50%),
        var(--charcoal);
    }

    /* Idol */
    .idol-container {
      position: relative;
      width: 200px; height: 280px;
      margin: 0 auto 2rem;
    }

    .idol-glow {
      position: absolute;
      top: 50%; left: 50%;
      transform: translate(-50%, -50%);
      width: 240px; height: 300px;
      background: radial-gradient(ellipse, rgba(212,160,23,0.35), transparent 65%);
      filter: blur(25px);
      animation: idol-pulse 3s ease-in-out infinite;
    }
    @keyframes idol-pulse {
      0%, 100% { opacity: 0.6; transform: translate(-50%, -50%) scale(1); }
      50% { opacity: 1; transform: translate(-50%, -50%) scale(1.15); }
    }

    .idol-svg { position: relative; z-index: 2; filter: drop-shadow(0 0 20px rgba(212,160,23,0.5)); }

    h1 {
      font-family: 'Cinzel Decorative', serif;
      font-size: clamp(1.5rem, 4vw, 2.4rem);
      font-weight: 900;
      color: var(--gold);
      text-shadow: 0 0 30px rgba(212,160,23,0.5);
      margin-bottom: 1rem;
    }

    .winner-text {
      font-family: 'MedievalSharp', cursive;
      font-size: 1.05rem;
      line-height: 1.8;
      color: var(--sand);
      max-width: 480px;
      margin: 0 auto;
    }

    .gift-note {
      margin-top: 1.5rem;
      padding: 1rem 1.5rem;
      border-left: 3px solid var(--gold);
      background: rgba(212,160,23,0.06);
      font-size: 0.9rem;
      color: rgba(196,162,101,0.8);
      font-style: italic;
    }

    .screenshot-reminder {
      margin-top: 1.5rem;
      font-size: 0.85rem;
      color: var(--ember);
      font-weight: 700;
      letter-spacing: 0.08em;
      text-transform: uppercase;
      animation: pulse-text 2s ease-in-out infinite;
    }
    @keyframes pulse-text {
      0%, 100% { opacity: 0.7; }
      50% { opacity: 1; }
    }

    .home-link {
      display: inline-block;
      margin-top: 2rem;
      color: var(--sand);
      opacity: 0.5;
      text-decoration: none;
      font-size: 0.85rem;
      letter-spacing: 0.1em;
      transition: opacity 0.3s;
    }
    .home-link:hover { opacity: 1; }

    .fade-in { animation: fadeIn 1s ease-out forwards; opacity: 0; }
    .fade-in-delay { animation: fadeIn 1s ease-out 0.4s forwards; opacity: 0; }
    .fade-in-delay2 { animation: fadeIn 1s ease-out 0.8s forwards; opacity: 0; }
    @keyframes fadeIn { to { opacity: 1; } }

    /* Sparkle particles */
    .sparkles {
      position: fixed; top: 0; left: 0;
      width: 100%; height: 100%;
      pointer-events: none; z-index: 0;
      overflow: hidden;
    }
    .sparkle {
      position: absolute;
      width: 3px; height: 3px;
      background: var(--gold);
      border-radius: 50%;
      box-shadow: 0 0 6px 1px rgba(212,160,23,0.8);
      animation: sparkle-fall linear infinite;
      opacity: 0;
    }
    @keyframes sparkle-fall {
      0%   { transform: translateY(-10px) rotate(0deg); opacity: 0; }
      15%  { opacity: 1; }
      85%  { opacity: 0.8; }
      100% { transform: translateY(100vh) rotate(360deg); opacity: 0; }
    }
  </style>
</head>
<body>
  <div class="sparkles">
    ${Array.from({length: 25}, (_, i) => {
      const left = Math.random() * 100;
      const dur = 3 + Math.random() * 5;
      const delay = Math.random() * 6;
      return `<div class="sparkle" style="left:${left}%;animation-duration:${dur}s;animation-delay:${delay}s;"></div>`;
    }).join('')}
  </div>
  <div class="grain-overlay"></div>

  <div class="page-wrap">
    <div class="content">

      <div class="idol-container fade-in">
        <div class="idol-glow"></div>
        <svg class="idol-svg" width="180" height="260" viewBox="0 0 180 260" xmlns="http://www.w3.org/2000/svg">
          <!-- Base/Pedestal -->
          <path d="M60 240 L120 240 L130 258 L50 258 Z" fill="#8B6914" stroke="#D4A017" stroke-width="1.5"/>
          <rect x="70" y="220" width="40" height="22" rx="3" fill="#A0781E" stroke="#D4A017" stroke-width="1"/>

          <!-- Body -->
          <path d="M75 220 L72 170 C72 170 60 165 58 140 C56 115 68 100 75 95
                   L70 80 C70 80 62 70 65 55 C68 40 78 35 90 32
                   C102 35 112 40 115 55 C118 70 110 80 110 80
                   L105 95 C112 100 124 115 122 140 C120 165 108 170 108 170
                   L105 220 Z"
                fill="url(#idol-gradient)" stroke="#D4A017" stroke-width="2"/>

          <!-- Face features -->
          <circle cx="80" cy="58" r="4" fill="#0d0a05" opacity="0.8"/>
          <circle cx="100" cy="58" r="4" fill="#0d0a05" opacity="0.8"/>
          <path d="M82 72 Q90 80 98 72" stroke="#0d0a05" stroke-width="2" fill="none" opacity="0.7"/>

          <!-- Crown/Headdress -->
          <path d="M65 35 L60 10 L75 25 L90 5 L105 25 L120 10 L115 35" fill="#D4A017" stroke="#8B6914" stroke-width="1.5"/>

          <!-- Necklace -->
          <ellipse cx="90" cy="95" rx="18" ry="5" fill="none" stroke="#D4A017" stroke-width="1.5"/>
          <circle cx="90" cy="99" r="5" fill="#E8531E" stroke="#D4A017" stroke-width="1"/>

          <!-- Arm patterns -->
          <path d="M65 120 L55 130 L65 140" stroke="#D4A017" stroke-width="1.5" fill="none"/>
          <path d="M115 120 L125 130 L115 140" stroke="#D4A017" stroke-width="1.5" fill="none"/>

          <!-- Body engravings -->
          <path d="M82 140 L90 130 L98 140 L90 150 Z" stroke="#D4A017" stroke-width="1" fill="none" opacity="0.6"/>
          <line x1="90" y1="160" x2="90" y2="185" stroke="#D4A017" stroke-width="1" opacity="0.4"/>
          <line x1="80" y1="175" x2="100" y2="175" stroke="#D4A017" stroke-width="1" opacity="0.4"/>

          <defs>
            <linearGradient id="idol-gradient" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stop-color="#B8860B"/>
              <stop offset="30%" stop-color="#D4A017"/>
              <stop offset="50%" stop-color="#C49612"/>
              <stop offset="70%" stop-color="#D4A017"/>
              <stop offset="100%" stop-color="#8B6914"/>
            </linearGradient>
          </defs>
        </svg>
      </div>

      <div class="tribal-border fade-in-delay">
        <h1>Congratulations!</h1>
        <p class="winner-text">
          You have won <strong style="color:var(--gold)">Immunity</strong>.
        </p>
        <div class="gift-note">
          If you do not need immunity, you can gift this to someone who does.
        </div>
        <p class="screenshot-reminder fade-in-delay2">
          &#128247; Screenshot this page to prove you have won immunity
        </p>
      </div>

      <a href="/" class="home-link">&larr; Return to Tribal Council</a>
    </div>
  </div>
</body>
</html>`);
});

// ══════════════════════════════════════
// ELIMINATED PAGE
// ══════════════════════════════════════
app.get('/eliminated', (req, res) => {
  res.send(`<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Too Slow...</title>
  <style>
    ${BASE_STYLES}

    body {
      background:
        radial-gradient(ellipse at 50% 80%, rgba(60,40,20,0.3) 0%, transparent 50%),
        var(--charcoal);
    }

    .dead-fire {
      position: relative;
      width: 220px; height: 160px;
      margin: 0 auto 2.5rem;
      opacity: 0.7;
    }

    /* Smoke wisps */
    .smoke {
      position: absolute;
      bottom: 80px; left: 50%;
      width: 20px; height: 60px;
      background: linear-gradient(to top, rgba(100,90,80,0.3), transparent);
      border-radius: 50%;
      filter: blur(8px);
      animation: smoke-rise 4s ease-out infinite;
      opacity: 0;
    }
    .smoke:nth-child(1) { transform: translateX(-15px); animation-delay: 0s; }
    .smoke:nth-child(2) { transform: translateX(5px); animation-delay: 1.5s; }
    .smoke:nth-child(3) { transform: translateX(-5px); animation-delay: 3s; }
    @keyframes smoke-rise {
      0% { opacity: 0; transform: translateY(0) translateX(-10px) scaleX(1); }
      20% { opacity: 0.4; }
      100% { opacity: 0; transform: translateY(-100px) translateX(15px) scaleX(2.5); }
    }

    /* Charred logs */
    .charred-logs {
      position: absolute; bottom: 20px;
      left: 50%; transform: translateX(-50%);
      width: 160px; height: 45px;
    }
    .charred-log {
      position: absolute;
      height: 16px;
      background: linear-gradient(to bottom, #1a1a1a, #0d0d0d);
      border-radius: 8px;
      border: 1px solid #2a2a2a;
    }
    .charred-log:nth-child(1) { width: 120px; bottom: 0; left: 20px; transform: rotate(-10deg); }
    .charred-log:nth-child(2) { width: 100px; bottom: 6px; left: 30px; transform: rotate(8deg); }
    .charred-log:nth-child(3) { width: 80px; bottom: 14px; left: 40px; transform: rotate(-4deg); }

    /* Ash pile */
    .ash-pile {
      position: absolute; bottom: 10px;
      left: 50%; transform: translateX(-50%);
      width: 130px; height: 20px;
      background: radial-gradient(ellipse, #2a2a2a, transparent);
      border-radius: 50%;
    }

    .dead-rocks {
      position: absolute; bottom: 5px;
      left: 50%; transform: translateX(-50%);
      width: 180px; height: 25px;
    }
    .dead-rock {
      position: absolute; bottom: 0;
      background: linear-gradient(135deg, #2a2a2a, #151515);
      border-radius: 50% 50% 45% 45%;
      border: 1px solid #333;
    }
    .dead-rock:nth-child(1) { width: 28px; height: 20px; left: 0; }
    .dead-rock:nth-child(2) { width: 24px; height: 16px; left: 30px; }
    .dead-rock:nth-child(3) { width: 32px; height: 18px; left: 55px; }
    .dead-rock:nth-child(4) { width: 26px; height: 17px; left: 90px; }
    .dead-rock:nth-child(5) { width: 30px; height: 19px; left: 118px; }
    .dead-rock:nth-child(6) { width: 24px; height: 15px; left: 150px; }

    h1 {
      font-family: 'Cinzel Decorative', serif;
      font-size: clamp(1.8rem, 5vw, 2.8rem);
      font-weight: 900;
      color: #5a4a3a;
      text-shadow: 0 2px 4px rgba(0,0,0,0.5);
      margin-bottom: 1rem;
    }

    .elim-text {
      font-family: 'MedievalSharp', cursive;
      font-size: 1.1rem;
      color: #6a5a4a;
      margin-bottom: 0.5rem;
    }

    .snuff {
      margin-top: 1rem;
      font-size: 0.85rem;
      color: #4a3a2a;
      letter-spacing: 0.15em;
      text-transform: uppercase;
    }

    .home-link {
      display: inline-block;
      margin-top: 2rem;
      color: #5a4a3a;
      opacity: 0.5;
      text-decoration: none;
      font-size: 0.85rem;
      letter-spacing: 0.1em;
      transition: opacity 0.3s;
    }
    .home-link:hover { opacity: 0.8; }

    .tribal-border {
      border-color: #3a3028;
      border-image: repeating-linear-gradient(
        45deg, #3a3028, #3a3028 4px, transparent 4px, transparent 8px
      ) 6;
    }

    .fade-in { animation: fadeIn 1.5s ease-out forwards; opacity: 0; }
    .fade-in-delay { animation: fadeIn 1.5s ease-out 0.4s forwards; opacity: 0; }
    @keyframes fadeIn { to { opacity: 1; } }
  </style>
</head>
<body>
  <div class="grain-overlay"></div>

  <div class="page-wrap">
    <div class="content">

      <div class="dead-fire fade-in">
        <div class="smoke"></div>
        <div class="smoke"></div>
        <div class="smoke"></div>
        <div class="ash-pile"></div>
        <div class="charred-logs">
          <div class="charred-log"></div>
          <div class="charred-log"></div>
          <div class="charred-log"></div>
        </div>
        <div class="dead-rocks">
          <div class="dead-rock"></div>
          <div class="dead-rock"></div>
          <div class="dead-rock"></div>
          <div class="dead-rock"></div>
          <div class="dead-rock"></div>
          <div class="dead-rock"></div>
        </div>
      </div>

      <div class="tribal-border fade-in-delay">
        <h1>Sorry, Too Slow</h1>
        <p class="elim-text">The immunity idol has already been claimed.</p>
        <p class="snuff">Your torch has been snuffed</p>
      </div>

      <a href="/" class="home-link">&larr; Return to Tribal Council</a>
    </div>
  </div>
</body>
</html>`);
});

// ══════════════════════════════════════
// ADMIN PAGE
// ══════════════════════════════════════
app.get('/admin', (req, res) => {
  res.send(`<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Admin - Tribal Council</title>
  <style>
    ${BASE_STYLES}

    body {
      background: var(--charcoal);
    }

    h1 {
      font-family: 'Cinzel Decorative', serif;
      font-size: 1.6rem;
      color: var(--gold);
      margin-bottom: 1.5rem;
    }

    .status {
      font-family: 'MedievalSharp', cursive;
      font-size: 1rem;
      margin-bottom: 1.5rem;
      padding: 0.8rem 1.2rem;
      border-radius: 4px;
    }
    .status.active { background: rgba(232,83,30,0.15); color: var(--ember); }
    .status.ready { background: rgba(76,175,80,0.12); color: #7cb87e; }

    label {
      display: block;
      font-size: 0.85rem;
      color: var(--sand);
      opacity: 0.7;
      margin-bottom: 0.4rem;
      letter-spacing: 0.08em;
      text-transform: uppercase;
    }

    input[type="password"] {
      width: 100%;
      padding: 0.8rem 1rem;
      font-family: 'Cinzel', serif;
      font-size: 1rem;
      background: rgba(0,0,0,0.4);
      border: 1px solid rgba(196,162,101,0.3);
      color: var(--sand);
      margin-bottom: 1.2rem;
      outline: none;
      transition: border-color 0.3s;
    }
    input[type="password"]:focus {
      border-color: var(--gold);
    }

    .reset-btn {
      display: inline-block;
      padding: 0.9rem 2rem;
      font-family: 'Cinzel', serif;
      font-size: 0.95rem;
      font-weight: 700;
      color: #fff;
      background: var(--ember);
      border: none;
      cursor: pointer;
      text-transform: uppercase;
      letter-spacing: 0.1em;
      transition: all 0.3s;
    }
    .reset-btn:hover { background: #c0350a; transform: translateY(-1px); }
    .reset-btn:disabled { opacity: 0.4; cursor: not-allowed; transform: none; }

    .msg {
      margin-top: 1rem;
      font-family: 'MedievalSharp', cursive;
      font-size: 0.95rem;
      min-height: 1.4em;
    }
    .msg.success { color: #7cb87e; }
    .msg.error { color: var(--ember); }

    .home-link {
      display: inline-block;
      margin-top: 2rem;
      color: var(--sand);
      opacity: 0.5;
      text-decoration: none;
      font-size: 0.85rem;
      letter-spacing: 0.1em;
      transition: opacity 0.3s;
    }
    .home-link:hover { opacity: 1; }
  </style>
</head>
<body>
  <div class="grain-overlay"></div>
  ${embers(8)}

  <div class="page-wrap">
    <div class="content">
      <div class="tribal-border">
        <h1>&#9881; Admin</h1>

        <div class="status ${immunityClaimed ? 'active' : 'ready'}">
          Immunity Status: <strong>${immunityClaimed ? 'CLAIMED' : 'AVAILABLE'}</strong>
          ${winnerTimestamp ? `<br><small>Won at: ${new Date(winnerTimestamp).toLocaleString()}</small>` : ''}
        </div>

        <label for="pw">Admin Password</label>
        <input type="password" id="pw" placeholder="Enter password..." />

        <button class="reset-btn" id="resetBtn" onclick="doReset()">Reset Immunity</button>

        <div class="msg" id="msg"></div>
      </div>

      <a href="/" class="home-link">&larr; Return to Tribal Council</a>
    </div>
  </div>

  <script>
    async function doReset() {
      const pw = document.getElementById('pw').value;
      const msg = document.getElementById('msg');
      const btn = document.getElementById('resetBtn');
      btn.disabled = true;

      try {
        const res = await fetch('/api/reset', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ password: pw })
        });
        const data = await res.json();
        if (data.success) {
          msg.className = 'msg success';
          msg.textContent = 'Immunity has been reset! The idol is back in play.';
          setTimeout(() => location.reload(), 1500);
        } else {
          msg.className = 'msg error';
          msg.textContent = data.message || 'Incorrect password.';
        }
      } catch (e) {
        msg.className = 'msg error';
        msg.textContent = 'Something went wrong.';
      }
      btn.disabled = false;
    }

    document.getElementById('pw').addEventListener('keypress', (e) => {
      if (e.key === 'Enter') doReset();
    });
  </script>
</body>
</html>`);
});

// ══════════════════════════════════════
// RESET API
// ══════════════════════════════════════
app.post('/api/reset', (req, res) => {
  const { password } = req.body;
  if (password === 'iasurvivor') {
    immunityClaimed = false;
    winnerTimestamp = null;
    return res.json({ success: true });
  }
  return res.json({ success: false, message: 'The tribe rejects your password.' });
});

// ══════════════════════════════════════
// STATUS API (for checking without refresh)
// ══════════════════════════════════════
app.get('/api/status', (req, res) => {
  res.json({ claimed: immunityClaimed, timestamp: winnerTimestamp });
});

// ── Start ──
app.listen(PORT, () => {
  console.log(`Tribal Council is live on port ${PORT}`);
});
