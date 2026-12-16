/*
 * Print & Craft Co. — Exit-intent / timed DISCOUNT popup (v2, GHL-free).
 * Email signup saved to Brevo via the shop's own API (shop.printncraftco.com),
 * which replies with the WELCOME10 coupon code and emails it to the visitor.
 * Loaded standalone at the end of <body> on all main-site pages.
 *
 * Test any time with ?poppreview=1 on any page.
 */
(function () {
  "use strict";

  var SHOP_API = "https://shop.printncraftco.com/wp-json/pnc/v1/lead";
  var TIMED_DELAY  = 25000;        /* show after 25s if exit-intent hasn't fired */
  var ARM_EXIT_AFTER = 5000;       /* don't arm exit-intent for the first 5s */
  var SNOOZE_DAYS  = 7;            /* don't re-show for this many days after shown/dismissed */
  var PREVIEW = /poppreview/.test(location.search);

  var HEADLINE = "Get 10% Off Your First Order";
  var SUBTEXT  = "Join our list for a one-time discount code, new drops, and deals — crafted in South Texas, shipped to all 50 states.";

  /* ── FREQUENCY CAP ─────────────────────────────────────────────────── */
  var LS_SHOWN = "pnc_popup_shown_at";
  var LS_DONE  = "pnc_popup_submitted";
  function recentlyShown() {
    if (PREVIEW) return false;
    try {
      if (localStorage.getItem(LS_DONE) === "1") return true;
      var t = parseInt(localStorage.getItem(LS_SHOWN) || "0", 10);
      return t && (Date.now() - t) < SNOOZE_DAYS * 864e5;
    } catch (e) { return false; }
  }
  function markShown()     { try { if (!PREVIEW) localStorage.setItem(LS_SHOWN, String(Date.now())); } catch (e) {} }
  function markSubmitted() { try { if (!PREVIEW) localStorage.setItem(LS_DONE, "1"); } catch (e) {} }

  if (recentlyShown()) return;

  /* ── STYLES ─────────────────────────────────────────────────────────── */
  var css = ''
    + '.pnc-pop-overlay{position:fixed;inset:0;z-index:99999;display:flex;align-items:center;'
    + 'justify-content:center;padding:20px;background:rgba(17,17,17,.6);opacity:0;'
    + 'transition:opacity .3s ease;-webkit-backdrop-filter:blur(3px);backdrop-filter:blur(3px);}'
    + '.pnc-pop-overlay.pnc-open{opacity:1;}'
    + '.pnc-pop-card{position:relative;width:100%;max-width:440px;background:#fff;border-radius:18px;'
    + 'box-shadow:0 24px 60px rgba(0,0,0,.28);padding:36px 32px 24px;text-align:center;'
    + 'transform:translateY(16px) scale(.98);transition:transform .3s cubic-bezier(.16,1,.3,1);'
    + 'font-family:Inter,-apple-system,BlinkMacSystemFont,Arial,sans-serif;overflow:hidden;}'
    + '.pnc-pop-overlay.pnc-open .pnc-pop-card{transform:translateY(0) scale(1);}'
    + '.pnc-pop-rail{position:absolute;top:0;left:0;right:0;height:6px;'
    + 'background:linear-gradient(135deg,#FFD1B3,#FAD0E6,#C8B6FF);}'
    + '.pnc-pop-logo{height:42px;width:auto;margin:4px auto 14px;display:block;}'
    + '.pnc-pop-badge{display:inline-block;background:#E93D3D;color:#fff;font-size:11px;'
    + 'font-weight:800;letter-spacing:.09em;text-transform:uppercase;border-radius:50px;'
    + 'padding:6px 14px;margin-bottom:12px;}'
    + '.pnc-pop-head{font-size:25px;font-weight:800;letter-spacing:-.02em;color:#111;margin:0 0 8px;}'
    + '.pnc-pop-sub{font-size:13.5px;line-height:1.55;color:#555;margin:0 0 18px;}'
    + '.pnc-pop-input{width:100%;box-sizing:border-box;border:1px solid #e3e3e3;border-radius:12px;'
    + 'padding:14px 16px;font-size:14px;color:#111;background:#fff;outline:none;margin-bottom:10px;'
    + 'font-family:inherit;transition:border-color .2s;}'
    + '.pnc-pop-input:focus{border-color:#C8B6FF;box-shadow:0 0 0 3px rgba(200,182,255,.25);}'
    + '.pnc-pop-hp{position:absolute;left:-9999px;width:1px;height:1px;opacity:0;}'
    + '.pnc-pop-btn{width:100%;border:none;border-radius:50px;padding:16px 20px;'
    + 'background:linear-gradient(135deg,#FFD1B3,#FAD0E6,#C8B6FF);color:#111;font-size:14px;'
    + 'font-weight:700;text-transform:uppercase;letter-spacing:.05em;cursor:pointer;'
    + 'box-shadow:0 6px 18px rgba(200,182,255,.4);transition:box-shadow .3s ease;font-family:inherit;}'
    + '.pnc-pop-btn:hover{box-shadow:0 10px 28px rgba(200,182,255,.6);}'
    + '.pnc-pop-btn:disabled{opacity:.6;cursor:default;}'
    + '.pnc-pop-msg{font-size:13px;margin-top:12px;display:none;}'
    + '.pnc-pop-msg.error{display:block;color:#E93D3D;font-weight:600;}'
    + '.pnc-pop-msg.success{display:block;background:#f6f6f6;border-radius:12px;padding:12px;color:#111;}'
    + '.pnc-pop-code{display:inline-block;margin:8px 0 4px;padding:8px 18px;border:2px dashed #C8B6FF;'
    + 'border-radius:50px;font-size:19px;font-weight:800;letter-spacing:.08em;color:#111;}'
    + '.pnc-pop-foot{margin-top:14px;font-size:11px;color:#a5a5a5;letter-spacing:.02em;}'
    + '@media(max-width:480px){.pnc-pop-card{padding:30px 20px 20px;}.pnc-pop-head{font-size:21px;}}';

  var style = document.createElement("style");
  style.textContent = css;
  document.head.appendChild(style);

  /* ── BUILD ──────────────────────────────────────────────────────────── */
  function build() {
    if (document.getElementById("pncPopOverlay")) return true;
    var ov = document.createElement("div");
    ov.id = "pncPopOverlay";
    ov.className = "pnc-pop-overlay";
    ov.innerHTML =
      '<div class="pnc-pop-card" role="dialog" aria-modal="true" aria-label="10% off your first order">' +
        '<div class="pnc-pop-rail"></div>' +
        '<button id="pncPopClose" aria-label="Close" style="position:absolute;top:12px;right:14px;' +
          'background:none;border:none;font-size:24px;line-height:1;color:#999;cursor:pointer;' +
          'font-family:inherit;">&times;</button>' +
        '<img class="pnc-pop-logo" src="/brand/n-icon.svg" alt="Print & Craft Co.">' +
        '<div class="pnc-pop-badge">10% Off</div>' +
        '<h3 class="pnc-pop-head">' + HEADLINE + '</h3>' +
        '<p class="pnc-pop-sub">' + SUBTEXT + '</p>' +
        '<form id="pncPopForm" novalidate>' +
          '<input type="text" id="pncPopName" placeholder="First name (optional)" autocomplete="given-name">' +
          '<input type="email" id="pncPopEmail" placeholder="Your email address" autocomplete="email" required>' +
          '<input type="text" id="pncPopHp" class="pnc-pop-hp" tabindex="-1" aria-hidden="true" autocomplete="off">' +
          '<button type="submit" class="pnc-pop-btn">Claim My 10% Off</button>' +
        '</form>' +
        '<div id="pncPopMsg" class="pnc-pop-msg"></div>' +
        '<div class="pnc-pop-foot">One email — your code and occasional drops. Unsubscribe anytime.</div>' +
      '</div>';
    document.body.appendChild(ov);
    requestAnimationFrame(function () { ov.classList.add("pnc-open"); });

    function close() {
      ov.classList.remove("pnc-open");
      setTimeout(function () { ov.remove(); }, 260);
      document.removeEventListener("keydown", esc);
    }
    function esc(e) { if (e.key === "Escape") close(); }
    ov.addEventListener("click", function (e) { if (e.target === ov) close(); });
    ov.querySelector("#pncPopClose").addEventListener("click", close);
    document.addEventListener("keydown", esc);

    var form = ov.querySelector("#pncPopForm");
    var msg = ov.querySelector("#pncPopMsg");
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var email = form.querySelector("#pncPopEmail").value.trim();
      var name = form.querySelector("#pncPopName").value.trim();
      var btn = form.querySelector(".pnc-pop-btn");
      msg.className = "pnc-pop-msg";
      msg.textContent = "";
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        msg.className = "pnc-pop-msg error";
        msg.textContent = "Please enter a valid email address.";
        return;
      }
      btn.disabled = true;
      btn.textContent = "Getting your code…";
      fetch(SHOP_API, {
        method: "POST",
        headers: { "Content-Type": "application/json", "Accept": "application/json" },
        body: JSON.stringify({ kind: "discount", email: email, name: name, hp: form.querySelector("#pncPopHp").value })
      }).then(function (r) {
        return r.json().then(function (j) { return { ok: r.ok, j: j }; });
      }).then(function (res) {
        if (res.ok) {
          markSubmitted();
          form.querySelector("#pncPopEmail").style.display = "none";
          form.querySelector("#pncPopName").style.display = "none";
          form.querySelector("#pncPopHp").style.display = "none";
          btn.style.display = "none";
          msg.className = "pnc-pop-msg success";
          msg.innerHTML = '<div style="font-weight:700;">Here you go — 10% off your first order:</div>' +
            '<span class="pnc-pop-code">' + (res.j && res.j.code ? res.j.code : "WELCOME10") + '</span>' +
            '<div style="font-size:12px;color:#555;margin-top:4px;">We also emailed the code to you. Enter it at checkout.</div>';
        } else {
          msg.className = "pnc-pop-msg error";
          msg.textContent = (res.j && res.j.error) ? res.j.error : "Something went wrong — try again.";
          btn.disabled = false;
          btn.textContent = "Claim My 10% Off";
        }
      }).catch(function () {
        msg.className = "pnc-pop-msg error";
        msg.textContent = "Network hiccup — please try again.";
        btn.disabled = false;
        btn.textContent = "Claim My 10% Off";
      });
    });
    return true;
  }

  /* ── TRIGGERS ───────────────────────────────────────────────────────── */
  function open() { markShown(); build(); }

  function init() {
    var fired = false;
    function once() { if (!fired) { fired = true; open(); } }
    document.addEventListener("mouseout", function (e) {
      if (Date.now() - ARM_EXIT_AFTER < 0) return;
      if (!e.relatedTarget && e.clientY <= 8) once();      /* exit intent */
    });
    setTimeout(once, TIMED_DELAY);                         /* timed fallback */
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
