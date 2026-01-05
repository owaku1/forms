/* ==========================================================
   Modern CV — UI/UX interactions + PHP contact API (DB + mail)
   ========================================================== */

   const $ = (sel, root = document) => root.querySelector(sel);
   const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
   
   const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
   
   // Year
   $("#year").textContent = new Date().getFullYear();
   
   // FX spot follows mouse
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
   
   // Scroll progress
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
   
   // Mobile nav toggle
   (() => {
     const toggle = $("#navToggle");
     const menu = $("#navMenu");
     if (!toggle || !menu) return;
   
     const setOpen = (open) => {
       menu.classList.toggle("is-open", open);
       toggle.setAttribute("aria-expanded", open ? "true" : "false");
     };
   
     toggle.addEventListener("click", () => {
       setOpen(!menu.classList.contains("is-open"));
     });
   
     // close on link click
     $$(".nav__link", menu).forEach(a => {
       a.addEventListener("click", () => setOpen(false));
     });
   
     // close on outside click
     document.addEventListener("click", (e) => {
       if (window.innerWidth > 640) return;
       if (menu.contains(e.target) || toggle.contains(e.target)) return;
       setOpen(false);
     });
   })();
   
   // Active nav link on scroll
   (() => {
     const links = $$(".nav__link").filter(a => a.getAttribute("href")?.startsWith("#"));
     const sections = links
       .map(a => $(a.getAttribute("href")))
       .filter(Boolean);
   
     const setActive = () => {
       const y = window.scrollY + 120;
       let activeId = "#top";
       for (const sec of sections) {
         if (sec.offsetTop <= y) activeId = `#${sec.id}`;
       }
       links.forEach(a => a.classList.toggle("is-active", a.getAttribute("href") === activeId));
     };
   
     window.addEventListener("scroll", setActive, { passive: true });
     setActive();
   })();
   
   // Reveal animations (IntersectionObserver)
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
   
   // Magnetic buttons
   (() => {
     const mags = $$(".magnetic");
     if (prefersReduced || !mags.length) return;
   
     mags.forEach(btn => {
       btn.addEventListener("mousemove", (e) => {
         const r = btn.getBoundingClientRect();
         const dx = (e.clientX - (r.left + r.width/2)) / r.width;
         const dy = (e.clientY - (r.top + r.height/2)) / r.height;
         btn.style.transform = `translate(${dx * 10}px, ${dy * 10}px)`;
       });
       btn.addEventListener("mouseleave", () => {
         btn.style.transform = "";
       });
     });
   })();
   
   // Showcase cards (hero right)
   (() => {
     const root = $("#showcase");
     if (!root) return;
   
     const items = [
       { icon: "🧾", title: "Pokladna", text: "Rychlé odbavení + přesnost při vracení." },
       { icon: "📦", title: "Doplňování", text: "Regály přehledně, logicky, bez bordelu." },
       { icon: "🧼", title: "Úklid", text: "Čistý front i zázemí, detaily rozhodují." },
       { icon: "⏱️", title: "Tempo", text: "Stíhám návaly a držím klid." },
       { icon: "✅", title: "Zodpovědnost", text: "Dochvilnost, kontrola, stabilní výkon." },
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
   
   // Documents gallery + lightbox modal
   (() => {
     const gallery = $("#gallery");
     const modal = $("#modal");
     const modalMedia = $("#modalMedia");
     const modalTitle = $("#modalTitle");
     const modalDesc = $("#modalDesc");
     if (!gallery || !modal || !modalMedia || !modalTitle || !modalDesc) return;
   
     // Placeholder "docs" (nahraď vlastním obrázkem: g.src)
     const docs = [
       { title: "Potvrzení o praxi", desc: "Nahraď vlastním dokumentem (foto/PDF screenshot).", src: "" },
       { title: "Školení / certifikace", desc: "Např. hygiena, BOZP, práce s pokladnou.", src: "" },
       { title: "Reference", desc: "Krátká reference od zaměstnavatele (pokud máš).", src: "" },
       { title: "Životopis PDF", desc: "Můžeš sem dát cover image CV.", src: "" },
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
   
       // Pokud dáš src (obrázek), zobrazí se img. Jinak placeholder.
       if (d.src) {
         modalMedia.innerHTML = `<img alt="${d.title}" src="${d.src}" style="width:100%;height:100%;object-fit:cover" />`;
       } else {
         modalMedia.innerHTML = `<div style="width:100%;height:100%;display:grid;place-items:center;color:rgba(255,255,255,.75)">
           <div style="text-align:center;max-width:48ch;padding:16px">
             <div style="font-size:22px;font-weight:900;margin-bottom:6px">Náhled dokumentu</div>
             <div style="color:rgba(255,255,255,.65)">Sem vlož vlastní obrázek dokumentu (např. <span style="font-family:var(--mono)">img/cert1.jpg</span>)</div>
           </div>
         </div>`;
       }
   
       // Focus close button
       const closeBtn = $('[data-close="true"]', modal.parentElement || document) || $(".modal__close");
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
   
   // Contact form → PHP API (DB + mail)
   (() => {
     const form = $("#contactForm");
     const toast = $("#toast");
     const btn = $("#sendBtn");
     const btnText = $("#sendBtnText");
     const sp = $("#sendSpinner");
     const ts = $("#formTs");
     if (!form || !toast || !btn || !btnText || !sp || !ts) return;
   
     ts.value = String(Date.now()); // start timestamp
   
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
   
     form.addEventListener("submit", async (e) => {
       e.preventDefault();
       hideToast();
   
       const fd = new FormData(form);
       const name = String(fd.get("name") || "").trim();
       const email = String(fd.get("email") || "").trim();
       const message = String(fd.get("message") || "").trim();
       const website = String(fd.get("website") || "").trim(); // honeypot
       const tsVal = String(fd.get("ts") || "").trim();
   
       // Basic client validation
       if (name.length < 2) return showToast("Prosím zadej jméno (min. 2 znaky).", false);
       if (!isEmail(email)) return showToast("Prosím zadej platný e-mail.", false);
       if (message.length < 10) return showToast("Zpráva je moc krátká (min. 10 znaků).", false);
   
       setLoading(true);
   
       try {
         const res = await fetch("api/contact.php", {
           method: "POST",
           headers: { "Content-Type": "application/json" },
           body: JSON.stringify({ name, email, message, website, ts: tsVal })
         });
   
         const data = await res.json().catch(() => ({}));
         if (!res.ok || !data.ok) {
           throw new Error(data?.message || "Nepodařilo se odeslat. Zkus to prosím znovu.");
         }
   
         showToast("✅ Zpráva odeslána. Díky! Ozvu se co nejdřív.", true);
         form.reset();
         ts.value = String(Date.now()); // reset anti-spam timestamp
       } catch (err) {
         showToast(`❌ ${err.message}`, false);
       } finally {
         setLoading(false);
       }
     });
   })();
   