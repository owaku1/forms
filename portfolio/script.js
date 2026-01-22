/* ==========================================================
   Modern CV — UI/UX interactions + EmailJS contact (no backend)
   ========================================================== */

const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/* ==========================================================
   EMAILJS — NASTAVENÍ
   Public Key v nové verzi EmailJS nemusí začínat "public_"
   ========================================================== */
const EMAILJS_PUBLIC_KEY = "ODBTs8C0uS-Aoa_Rc"; // ✅ z tvého screenshotu

// ⬇️ DOPLŇ tyhle 2 hodnoty z EmailJS dashboardu:
const EMAILJS_SERVICE_ID = "service_sqlza25";     // ← SEM (Email Services → Service ID)
const EMAILJS_TEMPLATE_ID = "template_ormt11d";   // ← SEM (Email Templates → Template ID)

/* ===== Year ===== */
const yearEl = $("#year");
if (yearEl) yearEl.textContent = new Date().getFullYear();

/* ===== Glow spot follows mouse ===== */
(() => {
  const spot = $("#fxSpot");
  if (!spot || prefersReduced) return;

  let x = window.innerWidth * 0.35;
  let y = window.innerHeight * 0.25;
  let tx = x, ty = y;

  window.addEventListener("mousemove", (e) => {
    tx = e.clientX;
    ty = e.clientY;
  }, { passive: true });

  const loop = () => {
    x += (tx - x) * 0.08;
    y += (ty - y) * 0.08;
    spot.style.left = `${x}px`;
    spot.style.top = `${y}px`;
    requestAnimationFrame(loop);
  };
  loop();
})();

/* ===== Scroll progress ===== */
(() => {
  const bar = $("#scrollbarBar");
  if (!bar) return;

  const onScroll = () => {
    const h = document.documentElement;
    const max = h.scrollHeight - h.clientHeight;
    const p = max > 0 ? (h.scrollTop / max) * 100 : 0;
    bar.style.width = `${p}%`;
  };

  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();
})();

/* ===== Mobile nav toggle ===== */
(() => {
  const toggle = $("#navToggle");
  const menu = $("#navMenu");
  if (!toggle || !menu) return;

  const setOpen = (open) => {
    menu.classList.toggle("is-open", open);
    toggle.setAttribute("aria-expanded", open ? "true" : "false");
  };

  toggle.addEventListener("click", () => setOpen(!menu.classList.contains("is-open")));
  $$(".nav__link", menu).forEach(a => a.addEventListener("click", () => setOpen(false)));

  document.addEventListener("click", (e) => {
    if (window.innerWidth > 640) return;
    if (menu.contains(e.target) || toggle.contains(e.target)) return;
    setOpen(false);
  });
})();

/* ===== Active nav link on scroll ===== */
(() => {
  const links = $$(".nav__link").filter(a => a.getAttribute("href")?.startsWith("#"));
  const sections = links.map(a => $(a.getAttribute("href"))).filter(Boolean);

  const setActive = () => {
    const y = window.scrollY + 120;
    let activeId = "#top";
    for (const sec of sections) if (sec.offsetTop <= y) activeId = `#${sec.id}`;
    links.forEach(a => a.classList.toggle("is-active", a.getAttribute("href") === activeId));
  };

  window.addEventListener("scroll", setActive, { passive: true });
  setActive();
})();

/* ===== Reveal animations ===== */
(() => {
  const nodes = $$(".reveal");
  if (!nodes.length) return;

  if (prefersReduced) {
    nodes.forEach(n => n.classList.add("is-in"));
    return;
  }

  const io = new IntersectionObserver((entries) => {
    entries.forEach(ent => {
      if (ent.isIntersecting) {
        ent.target.classList.add("is-in");
        io.unobserve(ent.target);
      }
    });
  }, { threshold: 0.12 });

  nodes.forEach(n => io.observe(n));
})();

/* ===== Magnetic buttons ===== */
(() => {
  const mags = $$(".magnetic");
  if (prefersReduced || !mags.length) return;

  mags.forEach(btn => {
    btn.addEventListener("mousemove", (e) => {
      const r = btn.getBoundingClientRect();
      const dx = (e.clientX - (r.left + r.width / 2)) / r.width;
      const dy = (e.clientY - (r.top + r.height / 2)) / r.height;
      btn.style.transform = `translate(${dx * 10}px, ${dy * 10}px)`;
    });
    btn.addEventListener("mouseleave", () => (btn.style.transform = ""));
  });
})();

/* ===== Hero showcase ===== */
(() => {
  const root = $("#showcase");
  if (!root) return;

  const items = [
    { icon: "🧾", title: "Pokladna", text: "Rychlé odbavení + přesnost při vracení." },
    { icon: "📦", title: "Doplňování", text: "Regály přehledně, logicky, bez zmatků." },
    { icon: "🧼", title: "Úklid", text: "Čistý front i zázemí — detaily rozhodují." },
    { icon: "⏱️", title: "Tempo", text: "Stíhám návaly a držím klid." },
    { icon: "✅", title: "Spolehlivost", text: "Dochvilnost, kontrola, stabilní výkon." },
    { icon: "🤝", title: "Komunikace", text: "Slušně a profesionálně i v tlaku." },
  ];

  root.innerHTML = items.map(i => `
    <article class="showcard" tabindex="0">
      <div class="showcard__top">
        <div class="showcard__icon" aria-hidden="true">${i.icon}</div>
        <span class="badge badge--soft">skills</span>
      </div>
      <h3 class="showcard__title">${i.title}</h3>
      <p class="showcard__text">${i.text}</p>
    </article>
  `).join("");
})();

/* ===== Documents gallery + lightbox ===== */
(() => {
  const gallery = $("#gallery");
  const modal = $("#modal");
  const modalMedia = $("#modalMedia");
  const modalTitle = $("#modalTitle");
  const modalDesc = $("#modalDesc");
  if (!gallery || !modal || !modalMedia || !modalTitle || !modalDesc) return;

  const docs = [
    { title: "Potvrzení o praxi", desc: "Sem dej fotku dokumentu (později doplň src).", src: "" },
    { title: "Školení / certifikace", desc: "Např. BOZP, hygiena, práce s pokladnou.", src: "" },
    { title: "Reference", desc: "Krátká reference od zaměstnavatele.", src: "" },
    { title: "Životopis PDF", desc: "Náhled CV / výstup pro tisk.", src: "" },
    { title: "Dostupnost směn", desc: "Přehled kdy můžeš.", src: "" },
    { title: "Další dokument", desc: "Cokoliv relevantního k práci.", src: "" },
  ];

  const gradients = [
    "radial-gradient(circle at 30% 30%, rgba(30,215,96,.35), transparent 60%), linear-gradient(135deg, rgba(255,255,255,.06), rgba(255,255,255,.02))",
    "radial-gradient(circle at 70% 30%, rgba(92,255,141,.22), transparent 60%), linear-gradient(135deg, rgba(255,255,255,.06), rgba(255,255,255,.02))",
    "radial-gradient(circle at 40% 70%, rgba(30,215,96,.25), transparent 60%), linear-gradient(135deg, rgba(255,255,255,.06), rgba(255,255,255,.02))",
  ];

  gallery.innerHTML = docs.map((d, idx) => `
    <article class="gitem" data-idx="${idx}" tabindex="0" role="button" aria-label="Otevřít ${d.title}">
      <div class="gthumb" style="background:${gradients[idx % gradients.length]}">
        <span class="gthumb__label">Dokument</span>
      </div>
      <div class="gmeta">
        <h3 class="gtitle">${d.title}</h3>
        <p class="gdesc">${d.desc}</p>
      </div>
    </article>
  `).join("");

  let lastFocus = null;

  const open = (idx) => {
    const d = docs[idx];
    lastFocus = document.activeElement;

    modal.classList.add("is-open");
    modal.setAttribute("aria-hidden", "false");

    modalTitle.textContent = d.title;
    modalDesc.textContent = d.desc;

    if (d.src) {
      modalMedia.innerHTML = `<img alt="${d.title}" src="${d.src}" style="width:100%;height:100%;object-fit:cover" />`;
    } else {
      modalMedia.innerHTML = `
        <div style="width:100%;height:100%;display:grid;place-items:center;color:rgba(255,255,255,.75)">
          <div style="text-align:center;max-width:50ch;padding:16px">
            <div style="font-size:22px;font-weight:900;margin-bottom:6px">Náhled dokumentu</div>
            <div style="color:rgba(255,255,255,.65)">
              Doplň <span style="font-family:var(--mono)">src</span> u položek v <span style="font-family:var(--mono)">script.js</span>.
            </div>
          </div>
        </div>`;
    }

    $(".modal__close")?.focus();
    document.body.style.overflow = "hidden";
  };

  const close = () => {
    modal.classList.remove("is-open");
    modal.setAttribute("aria-hidden", "true");
    modalMedia.innerHTML = "";
    document.body.style.overflow = "";
    lastFocus?.focus?.();
  };

  const clickOpen = (el) => {
    const idx = Number(el.getAttribute("data-idx"));
    if (!Number.isFinite(idx)) return;
    open(idx);
  };

  gallery.addEventListener("click", (e) => {
    const item = e.target.closest(".gitem");
    if (item) clickOpen(item);
  });

  gallery.addEventListener("keydown", (e) => {
    if (e.key !== "Enter" && e.key !== " ") return;
    const item = e.target.closest(".gitem");
    if (item) {
      e.preventDefault();
      clickOpen(item);
    }
  });

  modal.addEventListener("click", (e) => {
    const closeEl = e.target.closest("[data-close='true']");
    if (closeEl) close();
  });

  document.addEventListener("keydown", (e) => {
    if (!modal.classList.contains("is-open")) return;
    if (e.key === "Escape") close();
  });
})();

/* ==========================================================
   EMAILJS — init + send
   ========================================================== */

(() => {
  if (!window.emailjs) {
    console.warn("EmailJS SDK se nenačetl (CDN).");
    return;
  }

  // správný init pro novou verzi
  try {
    window.emailjs.init({ publicKey: EMAILJS_PUBLIC_KEY });
    console.log("✅ EmailJS init OK");
  } catch (e) {
    console.error("❌ EmailJS init fail:", e);
  }
})();

/* ===== Contact form → EmailJS ===== */
(() => {
  const form = $("#contactForm");
  const toast = $("#toast");
  const btn = $("#sendBtn");
  const btnText = $("#sendBtnText");
  const sp = $("#sendSpinner");
  const ts = $("#formTs");

  if (!form || !toast || !btn || !btnText || !sp || !ts) return;

  // anti-spam: start timestamp
  ts.value = String(Date.now());

  const showToast = (msg, ok = true) => {
    toast.textContent = msg;
    toast.classList.add("is-show");
    toast.classList.toggle("is-ok", ok);
    toast.classList.toggle("is-bad", !ok);
  };

  const hideToast = () => {
    toast.classList.remove("is-show", "is-ok", "is-bad");
    toast.textContent = "";
  };

  const setLoading = (on) => {
    btn.disabled = on;
    sp.style.display = on ? "inline-block" : "none";
    btnText.textContent = on ? "Odesílám..." : "Odeslat";
  };

  const isEmail = (v) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(v).trim());

  // anti-spam: proti klik-spamu
  const canSendNow = () => {
    const k = "contact_last_send_ts";
    const last = Number(localStorage.getItem(k) || "0");
    const now = Date.now();
    if (now - last < 10_000) return false; // 10s
    localStorage.setItem(k, String(now));
    return true;
  };

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    hideToast();

    const fromName = String(form.elements["from_name"]?.value || "").trim();
    const replyTo = String(form.elements["reply_to"]?.value || "").trim();
    const message = String(form.elements["message"]?.value || "").trim();
    const company = String(form.elements["company"]?.value || "").trim(); // honeypot
    const startTs = Number(form.elements["form_ts"]?.value || "0");

    // honeypot (bot)
    if (company) return showToast("OK", true);

    // time anti-spam (bot vyplní instantně)
    if (startTs && (Date.now() - startTs) < 2500) {
      return showToast("Zkus to prosím znovu (ochrana proti spamu).", false);
    }

    // validace
    if (fromName.length < 2) return showToast("Prosím zadej jméno (min. 2 znaky).", false);
    if (!isEmail(replyTo)) return showToast("Prosím zadej platný e-mail.", false);
    if (message.length < 10) return showToast("Zpráva je moc krátká (min. 10 znaků).", false);

    if (!canSendNow()) return showToast("Chvilku počkej a zkus to znovu.", false);

    // kontrola, že jsi doplnil ID
    if (EMAILJS_SERVICE_ID === "service_xxxxx" || EMAILJS_TEMPLATE_ID === "template_xxxxx") {
      return showToast("Doplň SERVICE_ID a TEMPLATE_ID v script.js (EmailJS dashboard).", false);
    }

    setLoading(true);

    try {
      await window.emailjs.sendForm(
        EMAILJS_SERVICE_ID,
        EMAILJS_TEMPLATE_ID,
        form
      );

      showToast("✅ Zpráva odeslána. Díky! Ozvu se co nejdřív.", true);
      form.reset();
      ts.value = String(Date.now());
    } catch (err) {
      const msg = (err && (err.text || err.message)) ? String(err.text || err.message) : "Nepodařilo se odeslat.";
      showToast(`❌ ${msg}`, false);
      console.error("EmailJS error:", err);
    } finally {
      setLoading(false);
    }
  });
})();
