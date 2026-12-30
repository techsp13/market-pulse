/* TradePulse Pro — Shared Navigation Shell (Desktop Sidebar + Topbar + Mobile Bottom Nav) */
(function () {
  if (document.getElementById("tp-shell-mounted")) return;
  const page = document.documentElement.getAttribute("data-tp-page")
    || (location.pathname.includes("orderblock") ? "orderflow"
      : location.pathname.includes("journal") ? "journal"
        : location.pathname.includes("movers") ? "movers" : "finder");

  const PAGES = [
    {
      id: "finder",
      label: "Traders Finder",
      short: "Finder",
      href: "index.html",
      icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/><path d="M8 11h6M11 8v6"/></svg>`
    },
    {
      id: "movers",
      label: "Market Movers",
      short: "Movers",
      href: "movers.html",
      icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"><path d="m3 17 6-6 4 4 8-8"/><path d="M15 7h6v6"/></svg>`
    },
    {
      id: "orderflow",
      label: "Order Flow",
      short: "Order Flow",
      href: "orderblock.html",
      icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"><path d="M3 3v18h18"/><rect x="7" y="10" width="3" height="7" rx="1"/><rect x="12" y="6" width="3" height="11" rx="1"/><rect x="17" y="12" width="3" height="5" rx="1"/></svg>`
    },
    {
      id: "journal",
      label: "Trading Journal",
      short: "Journal",
      href: "journal.html",
      icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/><path d="M8 7h8M8 11h6"/></svg>`
    }
  ];

  const curMeta = PAGES.find(p => p.id === page) || PAGES[0];
  document.body.classList.add("tp-has-shell");
  if (localStorage.getItem("tp_sidebar_collapsed") === "1") {
    document.body.classList.add("tp-collapsed");
  }

  const marker = document.createElement("div");
  marker.id = "tp-shell-mounted";
  marker.innerHTML = `
    <aside class="tp-sidebar" aria-label="Main navigation">
      <div class="tp-brand">
        <div class="tp-logo">TP</div>
        <div class="tp-brand-text">
          <div class="tp-brand-name">TradePulse Pro</div>
          <div class="tp-brand-sub">SmartAPI Terminal</div>
        </div>
      </div>
      <div class="tp-sec-lbl">Workspace</div>
      <nav class="tp-nav">
        ${PAGES.map(p => `
          <a href="${p.href}" class="${p.id === page ? "active" : ""}" title="${p.label}">
            ${p.icon}
            <span class="tp-nav-lbl">${p.label}</span>
          </a>
        `).join("")}
      </nav>
      <div class="tp-sec-lbl">System</div>
      <div class="tp-nav" style="flex:0;">
        <button type="button" id="tpSettingsBtn" title="Settings & Data Info">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09a1.65 1.65 0 0 0-1-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09a1.65 1.65 0 0 0 1.51-1 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33h0a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51h0a1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82v0a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>
          <span class="tp-nav-lbl">Settings &amp; Info</span>
        </button>
      </div>
      <div class="tp-side-foot">
        <button type="button" class="tp-collapse-btn" id="tpCollapseBtn">
          <span>⇄</span><span class="tp-side-foot-txt">Collapse</span>
        </button>
      </div>
    </aside>

    <header class="tp-topbar">
      <button type="button" class="tp-icon-btn tp-menu-btn" id="tpMenuBtn" aria-label="Open menu">
        <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M4 6h16M4 12h16M4 18h16"/></svg>
      </button>
      <div class="tp-crumb">
        <span class="root">TradePulse Pro</span>
        <span class="sep">/</span>
        <span class="cur">${curMeta.label}</span>
      </div>
      <div class="tp-top-right">
        <span class="tp-pill tp-clock" id="tpClock">--:--:-- IST</span>
        <span class="tp-pill" id="tpMktPill"><span class="tp-dot"></span><span id="tpMktTxt">CLOSED</span></span>
        <button type="button" class="tp-icon-btn" id="tpInfoTopBtn" title="Settings & Info" aria-label="Settings">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><path d="M12 16v-4M12 8h.01"/></svg>
        </button>
        <div class="tp-avatar" title="Personal Workspace">SP</div>
      </div>
    </header>

    <nav class="tp-bottom-nav" aria-label="Mobile navigation">
      ${PAGES.map(p => `
        <a href="${p.href}" class="${p.id === page ? "active" : ""}">
          ${p.icon}<span>${p.short}</span>
        </a>
      `).join("")}
    </nav>

    <div class="tp-drawer-bg" id="tpDrawerBg"></div>
    <aside class="tp-drawer" id="tpDrawer" aria-label="Mobile drawer">
      <div class="tp-brand" style="justify-content:space-between;">
        <div style="display:flex;align-items:center;gap:10px;">
          <div class="tp-logo">TP</div>
          <div class="tp-brand-text">
            <div class="tp-brand-name">TradePulse Pro</div>
            <div class="tp-brand-sub">SmartAPI Terminal</div>
          </div>
        </div>
        <button type="button" class="tp-icon-btn" id="tpDrawerClose" aria-label="Close menu">✕</button>
      </div>
      <div class="tp-sec-lbl">Modules</div>
      <nav class="tp-nav">
        ${PAGES.map(p => `
          <a href="${p.href}" class="${p.id === page ? "active" : ""}">
            ${p.icon}<span>${p.label}</span>
          </a>
        `).join("")}
        <button type="button" id="tpDrawerSettingsBtn">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M2 12h3M19 12h3M4.9 19.1 7 17M17 7l2.1-2.1"/></svg>
          <span>Settings &amp; Info</span>
        </button>
      </nav>
      <div class="tp-side-foot" style="padding:12px 16px;font-size:11px;color:#64748b;">
        Profile: <strong style="color:#e2e8f0;">SP · Personal</strong>
      </div>
    </aside>

    <div class="tp-modal-bg" id="tpModalBg">
      <div class="tp-modal">
        <h3>⚙️ Workspace &amp; Data Sources</h3>
        <p><strong>Traders Finder:</strong> Live AngelOne SmartAPI F&amp;O scanner (<code>market_pulse_live.json</code>). Zero fake or Yahoo Finance feeds.</p>
        <p><strong>Order Flow:</strong> AngelOne SmartAPI <code>5m</code> OHLCV + 5-level depth bar-delta proxy (<code>orderblock_live.json</code>). Visual-only reference (3Y OB backtest was net negative).</p>
        <p><strong>Personal Trading Journal:</strong> Verified Zerodha EOD records (<code>journal_data.json</code>, auto-updated Mon–Fri <code>15:35 IST</code>) + your private browser <code>localStorage</code> edits (Add/Edit/Delete/Screenshots).</p>
        <p style="font-size:11px;color:#64748b;">Risk Plan Locked: Max <code>2</code> trades/day · Max Loss <code>-₹1,000</code> · Profit Lock <code>+₹2,000</code> (runner trails <code>10%</code> below peak).</p>
        <div class="row">
          <button type="button" class="tp-btn primary" id="tpModalClose">Close</button>
        </div>
      </div>
    </div>
  `;
  document.body.prepend(marker);

  document.getElementById("tpCollapseBtn").addEventListener("click", () => {
    document.body.classList.toggle("tp-collapsed");
    localStorage.setItem("tp_sidebar_collapsed", document.body.classList.contains("tp-collapsed") ? "1" : "0");
  });

  const drawer = document.getElementById("tpDrawer");
  const drawerBg = document.getElementById("tpDrawerBg");
  const openDrawer = () => { drawer.classList.add("open"); drawerBg.classList.add("open"); };
  const closeDrawer = () => { drawer.classList.remove("open"); drawerBg.classList.remove("open"); };
  document.getElementById("tpMenuBtn").addEventListener("click", openDrawer);
  document.getElementById("tpDrawerClose").addEventListener("click", closeDrawer);
  drawerBg.addEventListener("click", closeDrawer);
  document.getElementById("tpDrawerSettingsBtn").addEventListener("click", () => { closeDrawer(); openModal(); });

  const modal = document.getElementById("tpModalBg");
  const openModal = () => modal.classList.add("open");
  document.getElementById("tpSettingsBtn").addEventListener("click", openModal);
  document.getElementById("tpInfoTopBtn").addEventListener("click", openModal);
  document.getElementById("tpModalClose").addEventListener("click", () => modal.classList.remove("open"));
  modal.addEventListener("click", (e) => { if (e.target === modal) modal.classList.remove("open"); });

  function tick() {
    const now = new Date();
    const ist = new Date(now.toLocaleString("en-US", { timeZone: "Asia/Kolkata" }));
    const hh = String(ist.getHours()).padStart(2, "0");
    const mm = String(ist.getMinutes()).padStart(2, "0");
    const ss = String(ist.getSeconds()).padStart(2, "0");
    const day = ist.getDay();
    const mins = ist.getHours() * 60 + ist.getMinutes();
    const isOpen = day >= 1 && day <= 5 && mins >= 555 && mins <= 930;
    const clk = document.getElementById("tpClock");
    const pill = document.getElementById("tpMktPill");
    const txt = document.getElementById("tpMktTxt");
    if (clk) clk.textContent = `${hh}:${mm}:${ss} IST`;
    if (pill && txt) {
      pill.classList.toggle("open", isOpen);
      txt.textContent = isOpen ? "NSE LIVE" : "CLOSED";
    }
  }
  tick();
  setInterval(tick, 1000);
})();
