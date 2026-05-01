export type LandingTemplate = {
  name: string
  html: string
}

export const LANDING_TEMPLATES: Record<string, LandingTemplate> = {
  lumina: {
    name: "Lumina",
    html: `<!doctype html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Lumina – Ship faster, build smarter</title>
  <style>
    *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
    :root {
      --bg: #05050a;
      --surface: rgba(255,255,255,0.04);
      --border: rgba(255,255,255,0.07);
      --accent: #6366f1;
      --accent2: #a78bfa;
      --text: #f0f0f8;
      --muted: #7878a0;
    }
    html { scroll-behavior: smooth; }
    body { background: var(--bg); color: var(--text); font-family: -apple-system,'Segoe UI',sans-serif; overflow-x: hidden; }
    .orbs { position: fixed; inset: 0; pointer-events: none; z-index: 0; overflow: hidden; }
    .orb { position: absolute; border-radius: 50%; filter: blur(130px); animation: drift 10s ease-in-out infinite; }
    .orb-1 { width: 700px; height: 700px; background: rgba(99,102,241,0.14); top: -250px; left: -150px; }
    .orb-2 { width: 500px; height: 500px; background: rgba(167,139,250,0.09); bottom: -150px; right: -100px; animation-delay: -5s; }
    @keyframes drift { 0%,100% { transform: translateY(0) scale(1); } 50% { transform: translateY(-28px) scale(1.04); } }
    nav {
      position: fixed; top: 0; left: 0; right: 0; z-index: 100;
      display: flex; align-items: center; justify-content: space-between;
      padding: 0 5%; height: 64px;
      background: rgba(5,5,10,0.75); backdrop-filter: blur(20px);
      border-bottom: 1px solid var(--border);
    }
    .nav-logo { display: flex; align-items: center; gap: 9px; font-size: 18px; font-weight: 700; letter-spacing: -0.04em; color: var(--text); text-decoration: none; }
    .nav-logo-icon { width: 30px; height: 30px; border-radius: 8px; background: linear-gradient(135deg, var(--accent), var(--accent2)); display: grid; place-items: center; }
    .nav-links { display: flex; gap: 30px; list-style: none; }
    .nav-links a { color: var(--muted); text-decoration: none; font-size: 13px; letter-spacing: 0.01em; transition: color .2s; }
    .nav-links a:hover { color: var(--text); }
    .nav-cta { background: var(--accent); color: #fff; padding: 8px 18px; border-radius: 8px; font-size: 13px; font-weight: 600; text-decoration: none; transition: opacity .2s, transform .2s; }
    .nav-cta:hover { opacity: .85; transform: translateY(-1px); }
    .hero { position: relative; z-index: 1; min-height: 100vh; display: flex; flex-direction: column; align-items: center; justify-content: center; text-align: center; padding: 110px 5% 80px; }
    .badge {
      display: inline-flex; align-items: center; gap: 8px;
      padding: 5px 14px; border-radius: 100px;
      background: rgba(99,102,241,0.1); border: 1px solid rgba(99,102,241,0.25);
      font-size: 11px; color: var(--accent2); font-weight: 700; letter-spacing: 0.08em; text-transform: uppercase;
      margin-bottom: 28px; animation: fadeUp .7s ease both;
    }
    .badge-dot { width: 6px; height: 6px; border-radius: 50%; background: var(--accent); animation: blink 2s infinite; }
    @keyframes blink { 0%,100% { opacity: 1; } 50% { opacity: .35; } }
    h1 { font-size: clamp(44px,7.5vw,96px); font-weight: 800; letter-spacing: -0.045em; line-height: .94; max-width: 880px; animation: fadeUp .7s .1s ease both; }
    .grad { background: linear-gradient(135deg, var(--accent), var(--accent2) 50%, #e879f9); -webkit-background-clip: text; -webkit-text-fill-color: transparent; background-clip: text; }
    .hero-sub { margin-top: 22px; max-width: 520px; color: var(--muted); font-size: 17px; line-height: 1.7; animation: fadeUp .7s .2s ease both; }
    .hero-actions { margin-top: 36px; display: flex; gap: 12px; animation: fadeUp .7s .3s ease both; }
    .btn { padding: 13px 26px; border-radius: 12px; font-size: 14px; font-weight: 600; text-decoration: none; transition: transform .2s, box-shadow .2s; }
    .btn-primary { background: var(--accent); color: #fff; box-shadow: 0 0 0 rgba(99,102,241,.3); }
    .btn-primary:hover { transform: translateY(-2px); box-shadow: 0 8px 30px rgba(99,102,241,.35); }
    .btn-ghost { background: var(--surface); color: var(--text); border: 1px solid var(--border); }
    .btn-ghost:hover { background: rgba(255,255,255,.07); transform: translateY(-2px); }
    .mockup {
      margin-top: 60px; width: 100%; max-width: 900px;
      border-radius: 20px; overflow: hidden;
      border: 1px solid var(--border);
      box-shadow: 0 40px 120px rgba(0,0,0,.65);
      animation: fadeUp .9s .4s ease both;
    }
    .mockup-bar { display: flex; align-items: center; gap: 7px; padding: 12px 16px; background: rgba(255,255,255,.03); border-bottom: 1px solid var(--border); }
    .dot { width: 10px; height: 10px; border-radius: 50%; }
    .mockup-inner { display: grid; grid-template-columns: 190px 1fr; min-height: 260px; }
    .sidebar { background: rgba(255,255,255,.02); border-right: 1px solid var(--border); padding: 18px; display: flex; flex-direction: column; gap: 8px; }
    .si { height: 30px; border-radius: 7px; background: rgba(255,255,255,.04); }
    .si.active { background: rgba(99,102,241,.18); }
    .main { padding: 24px; display: grid; grid-template-columns: 1fr 1fr; gap: 14px; align-content: start; }
    .scard { background: rgba(255,255,255,.03); border: 1px solid var(--border); border-radius: 12px; padding: 18px; }
    .snum { font-size: 26px; font-weight: 700; }
    .slabel { color: var(--muted); font-size: 11px; margin-top: 3px; }
    .sbar { height: 3px; background: rgba(255,255,255,.06); border-radius: 2px; margin-top: 12px; }
    .sfill { height: 3px; border-radius: 2px; background: linear-gradient(90deg, var(--accent), var(--accent2)); }
    @keyframes fadeUp { from { opacity: 0; transform: translateY(18px); } to { opacity: 1; transform: translateY(0); } }
    .section { position: relative; z-index: 1; padding: 100px 5%; max-width: 1200px; margin: 0 auto; }
    .slabel-top { color: var(--accent2); font-size: 11px; font-weight: 700; letter-spacing: .1em; text-transform: uppercase; text-align: center; }
    h2 { font-size: clamp(32px,4vw,54px); font-weight: 800; letter-spacing: -0.04em; text-align: center; margin-top: 10px; }
    .sub { color: var(--muted); font-size: 16px; text-align: center; max-width: 500px; margin: 14px auto 0; line-height: 1.7; }
    .grid3 { display: grid; grid-template-columns: repeat(3,1fr); gap: 22px; margin-top: 56px; }
    .fcard { background: var(--surface); border: 1px solid var(--border); border-radius: 20px; padding: 30px; transition: border-color .2s, transform .3s, box-shadow .3s; }
    .fcard:hover { border-color: rgba(99,102,241,.35); transform: translateY(-5px); box-shadow: 0 24px 64px rgba(0,0,0,.45); }
    .ficon { width: 46px; height: 46px; border-radius: 13px; background: rgba(99,102,241,.14); display: grid; place-items: center; font-size: 20px; margin-bottom: 18px; }
    .ftitle { font-size: 17px; font-weight: 700; letter-spacing: -0.025em; margin-bottom: 9px; }
    .fdesc { color: var(--muted); font-size: 13px; line-height: 1.75; }
    footer { position: relative; z-index: 1; border-top: 1px solid var(--border); padding: 36px 5%; display: flex; justify-content: space-between; align-items: center; }
    .fcopy { color: var(--muted); font-size: 12px; }
    .flinks { display: flex; gap: 22px; }
    .flinks a { color: var(--muted); text-decoration: none; font-size: 12px; transition: color .2s; }
    .flinks a:hover { color: var(--text); }
    @media(max-width:768px) { .grid3 { grid-template-columns: 1fr; } .mockup-inner { grid-template-columns: 1fr; } .sidebar { display: none; } .nav-links { display: none; } footer { flex-direction: column; gap: 14px; text-align: center; } }
  </style>
</head>
<body>
  <div class="orbs"><div class="orb orb-1"></div><div class="orb orb-2"></div></div>
  <nav>
    <a href="#" class="nav-logo">
      <div class="nav-logo-icon"><svg width="14" height="14" viewBox="0 0 14 14" fill="none"><path d="M7 1.5L12.5 4.5V9.5L7 12.5L1.5 9.5V4.5L7 1.5Z" stroke="white" stroke-width="1.5"/></svg></div>
      Lumina
    </a>
    <ul class="nav-links">
      <li><a href="#features">Features</a></li>
      <li><a href="#">Pricing</a></li>
      <li><a href="#">Docs</a></li>
      <li><a href="#">Blog</a></li>
    </ul>
    <a href="#" class="nav-cta">Get started free →</a>
  </nav>
  <section class="hero">
    <div class="badge"><span class="badge-dot"></span>Now in public beta</div>
    <h1>Build <span class="grad">incredible</span><br/>software, faster</h1>
    <p class="hero-sub">Lumina is the developer platform that turns your ideas into production-ready apps in minutes, not months. No infrastructure. No ops.</p>
    <div class="hero-actions">
      <a href="#" class="btn btn-primary">Start building for free</a>
      <a href="#" class="btn btn-ghost">See how it works</a>
    </div>
    <div class="mockup">
      <div class="mockup-bar">
        <div class="dot" style="background:#ff5f56"></div>
        <div class="dot" style="background:#febc2e"></div>
        <div class="dot" style="background:#28c840"></div>
      </div>
      <div class="mockup-inner">
        <div class="sidebar">
          <div class="si active"></div>
          <div class="si"></div>
          <div class="si"></div>
          <div class="si"></div>
        </div>
        <div class="main">
          <div class="scard"><div class="snum">98.9%</div><div class="slabel">Uptime SLA</div><div class="sbar"><div class="sfill" style="width:99%"></div></div></div>
          <div class="scard"><div class="snum">2.4M</div><div class="slabel">Requests / day</div><div class="sbar"><div class="sfill" style="width:74%"></div></div></div>
          <div class="scard"><div class="snum">$0</div><div class="slabel">To get started</div><div class="sbar"><div class="sfill" style="width:100%;background:#10b981"></div></div></div>
          <div class="scard"><div class="snum">140ms</div><div class="slabel">Avg. response time</div><div class="sbar"><div class="sfill" style="width:55%;background:#f59e0b"></div></div></div>
        </div>
      </div>
    </div>
  </section>
  <div class="section" id="features">
    <div class="slabel-top">Why Lumina</div>
    <h2>Everything you need to ship</h2>
    <p class="sub">A complete platform for modern teams who move fast and break nothing. From zero to production in one step.</p>
    <div class="grid3">
      <div class="fcard"><div class="ficon">⚡</div><div class="ftitle">Lightning Deploy</div><p class="fdesc">Push to production in seconds with our global edge network. Zero configuration, infinite scale.</p></div>
      <div class="fcard"><div class="ficon">🔐</div><div class="ftitle">Built-in Security</div><p class="fdesc">SOC 2 Type II certified. End-to-end encryption at rest and in transit. DDoS protection built in.</p></div>
      <div class="fcard"><div class="ficon">📊</div><div class="ftitle">Real-time Analytics</div><p class="fdesc">Understand your users with powerful dashboards. No sampling, no data limits, full history.</p></div>
    </div>
  </div>
  <footer>
    <div class="fcopy">© 2025 Lumina, Inc. All rights reserved.</div>
    <div class="flinks"><a href="#">Privacy</a><a href="#">Terms</a><a href="#">Status</a></div>
  </footer>
</body>
</html>`,
  },

  botanica: {
    name: "Botanica",
    html: `<!doctype html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Botanica – Living with Nature</title>
  <style>
    *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
    :root {
      --bg: #faf8f5;
      --surface: #f3ede4;
      --green: #2d5a27;
      --green2: #3f7538;
      --text: #1c1a17;
      --muted: #7a6e61;
      --border: #e4dcd0;
      --amber: #c8853a;
    }
    html { scroll-behavior: smooth; }
    body { background: var(--bg); color: var(--text); font-family: Georgia,'Times New Roman',serif; }
    nav {
      position: fixed; top: 0; left: 0; right: 0; z-index: 100;
      display: flex; align-items: center; justify-content: space-between;
      padding: 0 6%; height: 72px;
      background: rgba(250,248,245,.94); backdrop-filter: blur(14px);
      border-bottom: 1px solid var(--border);
    }
    .logo { font-size: 20px; font-weight: 400; letter-spacing: .1em; color: var(--green); text-decoration: none; text-transform: uppercase; }
    .nav-links { display: flex; gap: 34px; list-style: none; }
    .nav-links a { color: var(--muted); text-decoration: none; font-family: -apple-system,sans-serif; font-size: 12px; letter-spacing: .06em; text-transform: uppercase; transition: color .2s; }
    .nav-links a:hover { color: var(--text); }
    .nav-cta { background: var(--green); color: #fff; padding: 10px 22px; font-family: -apple-system,sans-serif; font-size: 12px; font-weight: 600; letter-spacing: .06em; text-transform: uppercase; text-decoration: none; transition: background .2s; }
    .nav-cta:hover { background: var(--green2); }
    .hero { position: relative; height: 100vh; overflow: hidden; }
    .hero-img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; animation: slowzoom 22s ease-in-out infinite alternate; transform-origin: center; }
    @keyframes slowzoom { from { transform: scale(1); } to { transform: scale(1.09); } }
    .hero-overlay { position: absolute; inset: 0; background: linear-gradient(to bottom, rgba(20,18,14,.18) 0%, rgba(20,18,14,.62) 100%); }
    .hero-content { position: absolute; bottom: 13%; left: 6%; right: 6%; color: #fff; }
    .eyebrow { font-family: -apple-system,sans-serif; font-size: 10px; letter-spacing: .22em; text-transform: uppercase; color: rgba(255,255,255,.65); margin-bottom: 18px; }
    .hero-content h1 { font-size: clamp(54px,9.5vw,122px); font-weight: 400; letter-spacing: -0.025em; line-height: .91; max-width: 880px; }
    .hero-content p { margin-top: 22px; font-family: -apple-system,sans-serif; font-size: 16px; line-height: 1.65; color: rgba(255,255,255,.72); max-width: 440px; }
    .hero-cta { margin-top: 36px; display: inline-flex; align-items: center; gap: 10px; color: #fff; text-decoration: none; font-family: -apple-system,sans-serif; font-size: 12px; letter-spacing: .1em; text-transform: uppercase; border-bottom: 1px solid rgba(255,255,255,.5); padding-bottom: 4px; transition: border-color .2s; }
    .hero-cta:hover { border-color: #fff; }
    .about { display: grid; grid-template-columns: 1fr 1fr; min-height: 65vh; }
    .about-img-wrap { overflow: hidden; }
    .about-img { width: 100%; height: 100%; object-fit: cover; transition: transform .9s ease; display: block; }
    .about-img-wrap:hover .about-img { transform: scale(1.05); }
    .about-copy { padding: 80px 8%; display: flex; flex-direction: column; justify-content: center; background: var(--surface); }
    .about-tag { font-family: -apple-system,sans-serif; font-size: 10px; letter-spacing: .22em; text-transform: uppercase; color: var(--amber); margin-bottom: 22px; }
    .about-copy h2 { font-size: clamp(30px,3.5vw,50px); font-weight: 400; letter-spacing: -0.025em; line-height: 1.1; }
    .about-copy p { font-family: -apple-system,sans-serif; font-size: 14px; line-height: 1.8; color: var(--muted); margin-top: 18px; max-width: 420px; }
    .about-link { margin-top: 30px; display: inline-flex; align-items: center; gap: 8px; font-family: -apple-system,sans-serif; font-size: 12px; letter-spacing: .08em; text-transform: uppercase; color: var(--green); text-decoration: none; border-bottom: 1px solid var(--green); padding-bottom: 3px; align-self: flex-start; transition: color .2s; }
    .about-link:hover { color: var(--green2); }
    .products { padding: 100px 6%; }
    .prod-head { display: flex; justify-content: space-between; align-items: baseline; margin-bottom: 56px; }
    .products h2 { font-size: clamp(28px,3.5vw,44px); font-weight: 400; letter-spacing: -0.025em; }
    .prod-all { font-family: -apple-system,sans-serif; font-size: 12px; letter-spacing: .08em; text-transform: uppercase; color: var(--green); text-decoration: none; border-bottom: 1px solid currentColor; padding-bottom: 2px; }
    .grid3 { display: grid; grid-template-columns: repeat(3,1fr); gap: 28px; }
    .pcard { cursor: pointer; }
    .pimg-wrap { overflow: hidden; aspect-ratio: 3/4; }
    .pimg { width: 100%; height: 100%; object-fit: cover; transition: transform .65s ease; display: block; }
    .pcard:hover .pimg { transform: scale(1.07); }
    .pinfo { padding: 14px 0 0; }
    .pname { font-size: 17px; font-weight: 400; margin-bottom: 3px; }
    .ptype { font-family: -apple-system,sans-serif; font-size: 11px; letter-spacing: .1em; text-transform: uppercase; color: var(--muted); }
    .pprice { font-family: -apple-system,sans-serif; font-size: 14px; font-weight: 600; color: var(--green); margin-top: 7px; }
    footer { background: var(--green); color: rgba(255,255,255,.78); padding: 64px 6%; display: grid; grid-template-columns: 1.4fr 1fr 1fr; gap: 48px; }
    .fbrand-name { font-size: 22px; color: #fff; letter-spacing: .1em; text-transform: uppercase; margin-bottom: 12px; }
    .fbrand-desc { font-family: -apple-system,sans-serif; font-size: 13px; line-height: 1.7; }
    .fcol h4 { font-family: -apple-system,sans-serif; font-size: 10px; letter-spacing: .22em; text-transform: uppercase; color: rgba(255,255,255,.45); margin-bottom: 16px; }
    .fcol ul { list-style: none; display: flex; flex-direction: column; gap: 10px; }
    .fcol a { font-family: -apple-system,sans-serif; color: rgba(255,255,255,.68); text-decoration: none; font-size: 13px; transition: color .2s; }
    .fcol a:hover { color: #fff; }
    @media(max-width:768px) { .about { grid-template-columns: 1fr; } .grid3 { grid-template-columns: 1fr 1fr; } .nav-links { display: none; } footer { grid-template-columns: 1fr; } }
  </style>
</head>
<body>
  <nav>
    <a href="#" class="logo">Botanica</a>
    <ul class="nav-links">
      <li><a href="#about">Story</a></li>
      <li><a href="#products">Shop</a></li>
      <li><a href="#">Journal</a></li>
      <li><a href="#">Contact</a></li>
    </ul>
    <a href="#" class="nav-cta">Shop Now</a>
  </nav>
  <section class="hero">
    <img class="hero-img" src="https://images.unsplash.com/photo-1448375240586-882707db888b?w=1800&q=80" alt="Forest" />
    <div class="hero-overlay"></div>
    <div class="hero-content">
      <p class="eyebrow">Spring Collection 2025</p>
      <h1>Where nature<br/>meets design</h1>
      <p>Handcrafted products made from sustainably sourced botanicals. Every item tells a story rooted in the earth.</p>
      <a href="#products" class="hero-cta">Explore the collection ↓</a>
    </div>
  </section>
  <section class="about" id="about">
    <div class="about-img-wrap">
      <img class="about-img" src="https://images.unsplash.com/photo-1416879595882-3373a0480b5b?w=900&q=80" alt="Workshop" />
    </div>
    <div class="about-copy">
      <p class="about-tag">Our Philosophy</p>
      <h2>Crafted with<br/>intention</h2>
      <p>Each Botanica product is made in small batches by hand, using ingredients grown without synthetic chemicals. We believe true beauty comes from the earth — and should return to it.</p>
      <a href="#" class="about-link">Learn our story →</a>
    </div>
  </section>
  <section class="products" id="products">
    <div class="prod-head">
      <h2>Featured Collection</h2>
      <a href="#" class="prod-all">View all →</a>
    </div>
    <div class="grid3">
      <div class="pcard">
        <div class="pimg-wrap"><img class="pimg" src="https://images.unsplash.com/photo-1556228578-0d85b1a4d571?w=600&q=80" alt="Serum" /></div>
        <div class="pinfo"><div class="pname">Forest Renewal Serum</div><div class="ptype">Skincare</div><div class="pprice">$68</div></div>
      </div>
      <div class="pcard">
        <div class="pimg-wrap"><img class="pimg" src="https://images.unsplash.com/photo-1602874801006-c3cfc14b0b43?w=600&q=80" alt="Candle" /></div>
        <div class="pinfo"><div class="pname">Wild Cedar Candle</div><div class="ptype">Home</div><div class="pprice">$42</div></div>
      </div>
      <div class="pcard">
        <div class="pimg-wrap"><img class="pimg" src="https://images.unsplash.com/photo-1563822249366-3efb23b8e0c9?w=600&q=80" alt="Tea" /></div>
        <div class="pinfo"><div class="pname">Herbal Ritual Tea</div><div class="ptype">Wellness</div><div class="pprice">$28</div></div>
      </div>
    </div>
  </section>
  <footer>
    <div>
      <div class="fbrand-name">Botanica</div>
      <p class="fbrand-desc">Sustainably sourced, thoughtfully crafted. Beauty in harmony with the natural world.</p>
    </div>
    <div class="fcol">
      <h4>Navigate</h4>
      <ul><li><a href="#">Shop</a></li><li><a href="#">Our Story</a></li><li><a href="#">Journal</a></li><li><a href="#">Sustainability</a></li></ul>
    </div>
    <div class="fcol">
      <h4>Connect</h4>
      <ul><li><a href="#">Instagram</a></li><li><a href="#">Pinterest</a></li><li><a href="#">Newsletter</a></li></ul>
    </div>
  </footer>
</body>
</html>`,
  },

  apex: {
    name: "Apex Studio",
    html: `<!doctype html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Apex Studio – Digital Experiences</title>
  <style>
    *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
    :root { --bg: #080808; --text: #f2f2f0; --muted: #666; --red: #e8311a; --border: #1a1a1a; }
    html { scroll-behavior: smooth; }
    body { background: var(--bg); color: var(--text); font-family: -apple-system,'Helvetica Neue',sans-serif; overflow-x: hidden; }
    nav {
      position: fixed; top: 0; left: 0; right: 0; z-index: 100;
      display: flex; align-items: center; justify-content: space-between;
      padding: 0 5%; height: 64px;
      background: rgba(8,8,8,.88); backdrop-filter: blur(14px);
      border-bottom: 1px solid var(--border);
    }
    .logo { font-size: 16px; font-weight: 800; letter-spacing: -.03em; color: var(--text); text-decoration: none; text-transform: uppercase; }
    .logo span { color: var(--red); }
    .nav-links { display: flex; gap: 28px; list-style: none; }
    .nav-links a { color: var(--muted); text-decoration: none; font-size: 12px; letter-spacing: .08em; text-transform: uppercase; transition: color .15s; }
    .nav-links a:hover { color: var(--text); }
    .nav-cta { background: var(--red); color: #fff; padding: 9px 18px; font-size: 12px; font-weight: 700; letter-spacing: .06em; text-transform: uppercase; text-decoration: none; transition: opacity .15s; }
    .nav-cta:hover { opacity: .85; }
    .hero { position: relative; min-height: 100vh; display: flex; align-items: flex-end; overflow: hidden; }
    .hero-bg { position: absolute; inset: 0; }
    .hero-bg img { width: 100%; height: 100%; object-fit: cover; filter: brightness(.28) saturate(.6); }
    .hero-noise { position: absolute; inset: 0; background-image: url("data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)' opacity='0.04'/%3E%3C/svg%3E"); opacity: .4; }
    .hero-content { position: relative; z-index: 1; padding: 0 5% 80px; width: 100%; padding-top: 120px; }
    .hero-label { font-size: 10px; letter-spacing: .22em; text-transform: uppercase; color: var(--red); margin-bottom: 24px; }
    h1 { font-size: clamp(58px,10vw,138px); font-weight: 900; letter-spacing: -0.05em; line-height: .88; max-width: 1100px; text-transform: uppercase; }
    .hero-row { display: flex; align-items: flex-end; justify-content: space-between; margin-top: 48px; flex-wrap: wrap; gap: 24px; }
    .hero-desc { max-width: 380px; color: rgba(242,242,240,.55); font-size: 14px; line-height: 1.75; }
    .hero-actions { display: flex; gap: 12px; }
    .btn { padding: 14px 26px; font-size: 12px; font-weight: 700; letter-spacing: .08em; text-transform: uppercase; text-decoration: none; transition: opacity .15s, transform .15s; display: inline-block; }
    .btn-red { background: var(--red); color: #fff; }
    .btn-red:hover { opacity: .85; transform: translateY(-1px); }
    .btn-outline { border: 1px solid rgba(255,255,255,.2); color: var(--text); }
    .btn-outline:hover { background: rgba(255,255,255,.06); transform: translateY(-1px); }
    .marquee-wrap { overflow: hidden; border-top: 1px solid var(--border); border-bottom: 1px solid var(--border); padding: 18px 0; }
    .marquee { display: flex; gap: 48px; white-space: nowrap; animation: scroll 22s linear infinite; }
    .marquee-item { font-size: 11px; letter-spacing: .18em; text-transform: uppercase; color: var(--muted); display: flex; align-items: center; gap: 14px; flex-shrink: 0; }
    .marquee-item::after { content: '×'; color: var(--red); }
    @keyframes scroll { from { transform: translateX(0); } to { transform: translateX(-50%); } }
    .work { padding: 96px 5%; }
    .work-head { display: flex; justify-content: space-between; align-items: center; margin-bottom: 48px; }
    .work-head h2 { font-size: clamp(28px,4vw,48px); font-weight: 900; letter-spacing: -0.04em; text-transform: uppercase; }
    .work-all { font-size: 11px; letter-spacing: .1em; text-transform: uppercase; color: var(--muted); text-decoration: none; border-bottom: 1px solid var(--muted); padding-bottom: 2px; transition: color .15s, border-color .15s; }
    .work-all:hover { color: var(--text); border-color: var(--text); }
    .work-grid { display: grid; grid-template-columns: 1.4fr 1fr; grid-template-rows: auto auto; gap: 3px; }
    .wcard { position: relative; overflow: hidden; cursor: pointer; }
    .wcard:first-child { grid-row: 1/3; }
    .wcard img { width: 100%; height: 100%; object-fit: cover; aspect-ratio: auto; filter: brightness(.7) saturate(.8); transition: transform .65s ease, filter .4s ease; display: block; }
    .wcard:first-child img { aspect-ratio: 3/4; }
    .wcard:not(:first-child) img { aspect-ratio: 16/9; }
    .wcard:hover img { transform: scale(1.06); filter: brightness(.6) saturate(.9); }
    .wcard-info { position: absolute; bottom: 0; left: 0; right: 0; padding: 24px; background: linear-gradient(to top, rgba(0,0,0,.85), transparent); transform: translateY(8px); opacity: .9; transition: transform .3s, opacity .3s; }
    .wcard:hover .wcard-info { transform: translateY(0); opacity: 1; }
    .wtag { font-size: 9px; letter-spacing: .2em; text-transform: uppercase; color: var(--red); margin-bottom: 6px; }
    .wtitle { font-size: 18px; font-weight: 700; letter-spacing: -0.02em; }
    .stats { padding: 80px 5%; border-top: 1px solid var(--border); display: grid; grid-template-columns: repeat(4,1fr); gap: 1px; background: var(--border); }
    .stat { background: var(--bg); padding: 48px 5%; }
    .stat-num { font-size: clamp(44px,5vw,72px); font-weight: 900; letter-spacing: -0.05em; line-height: 1; }
    .stat-num span { color: var(--red); }
    .stat-label { color: var(--muted); font-size: 11px; letter-spacing: .1em; text-transform: uppercase; margin-top: 8px; }
    footer { background: var(--bg); border-top: 1px solid var(--border); padding: 40px 5%; display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 20px; }
    .footer-logo { font-size: 18px; font-weight: 900; letter-spacing: -.03em; text-transform: uppercase; }
    .footer-logo span { color: var(--red); }
    .footer-links { display: flex; gap: 24px; }
    .footer-links a { color: var(--muted); text-decoration: none; font-size: 11px; letter-spacing: .08em; text-transform: uppercase; transition: color .15s; }
    .footer-links a:hover { color: var(--text); }
    .footer-copy { color: var(--muted); font-size: 11px; }
    @media(max-width:768px) { .work-grid { grid-template-columns: 1fr; } .wcard:first-child { grid-row: auto; } .stats { grid-template-columns: 1fr 1fr; } .nav-links { display: none; } footer { flex-direction: column; align-items: flex-start; } }
  </style>
</head>
<body>
  <nav>
    <a href="#" class="logo">Apex<span>.</span></a>
    <ul class="nav-links">
      <li><a href="#work">Work</a></li>
      <li><a href="#">Services</a></li>
      <li><a href="#">About</a></li>
      <li><a href="#">Careers</a></li>
    </ul>
    <a href="#" class="nav-cta">Start a project</a>
  </nav>
  <section class="hero">
    <div class="hero-bg">
      <img src="https://images.unsplash.com/photo-1478760329108-5c3ed9d495a0?w=1800&q=80" alt="Studio" />
      <div class="hero-noise"></div>
    </div>
    <div class="hero-content">
      <p class="hero-label">Digital Creative Studio</p>
      <h1>We craft digital<br/><span style="color:var(--red)">experiences</span><br/>that matter</h1>
      <div class="hero-row">
        <p class="hero-desc">We partner with ambitious brands to design and build products that redefine their industry. Strategy, design, and engineering — under one roof.</p>
        <div class="hero-actions">
          <a href="#work" class="btn btn-red">See our work</a>
          <a href="#" class="btn btn-outline">Get in touch</a>
        </div>
      </div>
    </div>
  </section>
  <div class="marquee-wrap">
    <div class="marquee">
      <span class="marquee-item">Branding</span>
      <span class="marquee-item">Product Design</span>
      <span class="marquee-item">Web Development</span>
      <span class="marquee-item">Motion</span>
      <span class="marquee-item">Strategy</span>
      <span class="marquee-item">UX Research</span>
      <span class="marquee-item">Branding</span>
      <span class="marquee-item">Product Design</span>
      <span class="marquee-item">Web Development</span>
      <span class="marquee-item">Motion</span>
      <span class="marquee-item">Strategy</span>
      <span class="marquee-item">UX Research</span>
    </div>
  </div>
  <section class="work" id="work">
    <div class="work-head">
      <h2>Selected Work</h2>
      <a href="#" class="work-all">All projects →</a>
    </div>
    <div class="work-grid">
      <div class="wcard">
        <img src="https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=900&q=80" alt="Project" />
        <div class="wcard-info"><div class="wtag">Brand Identity</div><div class="wtitle">Meridian Capital Rebrand</div></div>
      </div>
      <div class="wcard">
        <img src="https://images.unsplash.com/photo-1555421689-d68471e189f2?w=800&q=80" alt="Project" />
        <div class="wcard-info"><div class="wtag">Product Design</div><div class="wtitle">Nova Finance App</div></div>
      </div>
      <div class="wcard">
        <img src="https://images.unsplash.com/photo-1531297484001-80022131f5a1?w=800&q=80" alt="Project" />
        <div class="wcard-info"><div class="wtag">Development</div><div class="wtitle">Pulse E-commerce Platform</div></div>
      </div>
    </div>
  </section>
  <div class="stats">
    <div class="stat"><div class="stat-num">8<span>+</span></div><div class="stat-label">Years of craft</div></div>
    <div class="stat"><div class="stat-num">140<span>+</span></div><div class="stat-label">Projects shipped</div></div>
    <div class="stat"><div class="stat-num">48<span>+</span></div><div class="stat-label">Global clients</div></div>
    <div class="stat"><div class="stat-num">12<span>×</span></div><div class="stat-label">Industry awards</div></div>
  </div>
  <footer>
    <div class="footer-logo">Apex<span>.</span></div>
    <div class="footer-links">
      <a href="#">Instagram</a>
      <a href="#">Twitter</a>
      <a href="#">LinkedIn</a>
      <a href="#">Dribbble</a>
    </div>
    <div class="footer-copy">© 2025 Apex Studio</div>
  </footer>
</body>
</html>`,
  },
}
