(() => {
  const S = window.SITE || {};
  const reduzir = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const celular = matchMedia("(max-width: 760px)").matches;


  /* ── Rolagem que toca o vídeo ─────────────────────────────────────────── */
  const cine = document.querySelector(".cine");
  const canvas = cine && cine.querySelector(".cine-canvas");
  if (cine && canvas && S.frames && S.frames.total) {
    const ctx = canvas.getContext("2d");
    const total = S.frames.total;
    const padrao = celular ? S.frames.mobile : S.frames.desktop;
    const src = (i) => padrao.replace("{n}", String(i + 1).padStart(4, "0"));
    const quadros = new Array(total);
    const momentos = [...cine.querySelectorAll(".momento")];
    let alvo = 0, atual = 0, desenhado = -1;

    const carregar = (i) => {
      if (quadros[i]) return quadros[i];
      const img = new Image();
      img.decoding = "async";
      img.src = src(i);
      img.onload = () => { if (Math.round(atual) === i || desenhado === -1) desenhar(i, true); };
      return (quadros[i] = img);
    };

    // Carrega em passadas (1 a cada 8, depois 1 a cada 4…) para cobrir o filme inteiro cedo
    carregar(0);
    if (!reduzir) {
      const fila = [];
      for (const passo of [8, 4, 2, 1]) for (let i = 0; i < total; i += passo) if (!fila.includes(i)) fila.push(i);
      let k = 0;
      const lote = () => { for (let n = 0; n < 6 && k < fila.length; n++) carregar(fila[k++]); if (k < fila.length) setTimeout(lote, 40); };
      lote();
    }

    const pronto = (i) => quadros[i] && quadros[i].complete && quadros[i].naturalWidth;
    const maisProximo = (i) => {
      for (let d = 0; d < total; d++) {
        if (pronto(i - d)) return i - d;
        if (pronto(i + d)) return i + d;
      }
      return -1;
    };

    const ajustar = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(canvas.clientWidth * dpr);
      canvas.height = Math.round(canvas.clientHeight * dpr);
      desenhado = -1;
      desenhar(Math.round(atual), true);
    };

    function desenhar(i, forcar) {
      const j = maisProximo(i);
      if (j < 0 || (j === desenhado && !forcar)) return;
      const img = quadros[j];
      const cw = canvas.width, ch = canvas.height;
      const escala = Math.max(cw / img.naturalWidth, ch / img.naturalHeight); // "cover"
      const w = img.naturalWidth * escala, h = img.naturalHeight * escala;
      ctx.drawImage(img, (cw - w) / 2, (ch - h) / 2, w, h);
      desenhado = j;
    }

    const progresso = () => {
      const r = cine.getBoundingClientRect();
      const curso = cine.offsetHeight - innerHeight;
      return Math.min(1, Math.max(0, -r.top / (curso || 1)));
    };

    const atualizarMomentos = (p) => {
      for (const m of momentos) {
        const de = parseFloat(m.dataset.de || 0), ate = parseFloat(m.dataset.ate || 1);
        m.classList.toggle("ativo", p >= de && (p < ate || (ate >= 1 && p >= 1)));
      }
      cine.classList.toggle("andou", p > 0.02);
      cine.style.setProperty("--velo", Math.max(0, 1 - p / 0.3).toFixed(3)); // oscurece detrás del logo grande
    };

    const quadro = () => {
      alvo = progresso() * (total - 1);
      atual += (alvo - atual) * 0.18; // suaviza: sensação de filme, não de slide
      if (Math.abs(alvo - atual) < 0.05) atual = alvo;
      desenhar(Math.round(atual));
      atualizarMomentos(atual / (total - 1));
      requestAnimationFrame(quadro);
    };

    addEventListener("resize", ajustar);
    ajustar();
    if (reduzir) atualizarMomentos(0);
    else requestAnimationFrame(quadro);
  }

  /* ── Parallax leve nas artes ──────────────────────────────────────────── */
  const artes = reduzir ? [] : [...document.querySelectorAll(".arte")];
  if (artes.length) {
    const mover = () => {
      for (const a of artes) {
        const r = a.parentElement.getBoundingClientRect();
        if (r.bottom < 0 || r.top > innerHeight) continue;
        const c = (r.top + r.height / 2 - innerHeight / 2) / innerHeight;
        a.style.transform = `translate3d(0, ${(c * -60).toFixed(1)}px, 0) scale(1.08)`;
      }
    };
    addEventListener("scroll", () => requestAnimationFrame(mover), { passive: true });
    mover();
  }

  /* ── Topo, revelar e ano ──────────────────────────────────────────────── */
  const topo = document.querySelector(".topo");
  const whats = document.querySelector(".whats");
  let formNaTela = false; // o botão flutuante se recolhe para não cobrir o "Enviar"
  const aoRolar = () => {
    topo && topo.classList.toggle("rolou", scrollY > 40);
    whats && whats.classList.toggle("visivel", scrollY > innerHeight * 0.6 && !formNaTela);
  };
  const formEl = document.querySelector(".acciones"); // se esconde cuando están a la vista los botones de Visita
  if (formEl) new IntersectionObserver(([e]) => { formNaTela = e.isIntersecting; aoRolar(); }).observe(formEl);
  addEventListener("scroll", aoRolar, { passive: true });
  aoRolar();

  const io = new IntersectionObserver((es) => es.forEach((e) => {
    if (e.isIntersecting) { e.target.classList.add("visto"); io.unobserve(e.target); }
  }), { threshold: 0.18 });
  document.querySelectorAll(".revelar").forEach((el) => io.observe(el));
  document.querySelectorAll("[data-ano]").forEach((el) => (el.textContent = new Date().getFullYear()));

  /* ── Carruseles: se duplica el contenido para que el loop no tenga corte ── */
  document.querySelectorAll(".carrusel-pista").forEach((pista) => {
    [...pista.children].forEach((el) => {
      const c = el.cloneNode(true);
      c.setAttribute("aria-hidden", "true");
      if (c.matches("button")) c.tabIndex = -1;
      pista.appendChild(c);
    });
  });

  /* ── Cifras que suben desde cero ──────────────────────────────────────── */
  const formato = new Intl.NumberFormat("en-NZ");
  const contadores = document.querySelectorAll("[data-contar]");
  if (contadores.length && !reduzir) {
    contadores.forEach((el) => (el.textContent = "0"));
    const ioC = new IntersectionObserver((es) => es.forEach((e) => {
      if (!e.isIntersecting) return;
      ioC.unobserve(e.target);
      const fin = +e.target.dataset.contar, t0 = performance.now(), dur = 2200;
      const paso = (t) => {
        const k = Math.min(1, (t - t0) / dur), suave = 1 - Math.pow(1 - k, 3);
        e.target.textContent = formato.format(Math.round(fin * suave));
        if (k < 1) requestAnimationFrame(paso);
      };
      requestAnimationFrame(paso);
    }), { threshold: 0.6 });
    contadores.forEach((el) => ioC.observe(el));
  }

  /* ── Retrato de la cita: se inclina siguiendo el mouse ────────────────── */
  const cita = document.querySelector(".cita");
  const marco = cita && cita.querySelector(".cita-retrato-marco");
  if (marco && !reduzir && matchMedia("(hover: hover)").matches) {
    cita.addEventListener("mousemove", (e) => {
      const r = marco.getBoundingClientRect();
      const x = (e.clientX - (r.left + r.width / 2)) / innerWidth, y = (e.clientY - (r.top + r.height / 2)) / innerHeight;
      marco.style.setProperty("--ry", (x * 14).toFixed(2) + "deg");
      marco.style.setProperty("--rx", (y * -10).toFixed(2) + "deg");
    });
    cita.addEventListener("mouseleave", () => { marco.style.setProperty("--ry", "0deg"); marco.style.setProperty("--rx", "0deg"); });
  }

  /* ── Video del proceso: solo corre cuando está a la vista ─────────────── */
  document.querySelectorAll(".video-marco video, video.auto").forEach((video) => {
    if (reduzir) { video.controls = true; return; }
    new IntersectionObserver(([e]) => {
      if (e.isIntersecting) { video.preload = "auto"; video.play().catch(() => {}); } else video.pause();
    }, { threshold: 0.25 }).observe(video);
  });

  /* ── Visor de fotos de la galería ─────────────────────────────────────── */
  const visor = document.querySelector(".visor");
  if (visor && visor.showModal) {
    const vimg = visor.querySelector("img");
    document.querySelectorAll(".galeria-item").forEach((b) => b.addEventListener("click", () => {
      const i = b.querySelector("img"); vimg.src = i.src; vimg.alt = i.alt; visor.showModal();
    }));
    visor.addEventListener("click", (e) => { if (e.target !== vimg) visor.close(); });
  }

  /* ── Idioma EN / ES ───────────────────────────────────────────────────── */
  const raiz = document.documentElement;
  const poner = (es) => {
    raiz.classList.toggle("es", es);
    raiz.lang = es ? "es" : "en";
    try { localStorage.setItem("lh-idioma", es ? "es" : "en"); } catch (e) {}
  };
  let guardado = null;
  try { guardado = localStorage.getItem("lh-idioma"); } catch (e) {}
  poner(guardado ? guardado === "es" : /^es\b/i.test(navigator.language || ""));
  document.querySelectorAll(".idioma").forEach((b) => b.addEventListener("click", () => poner(!raiz.classList.contains("es"))));
})();