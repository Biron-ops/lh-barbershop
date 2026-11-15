/* Carruseles: se mueven solos y además se pueden arrastrar con el mouse o el dedo.
   Toma la velocidad y la dirección de la animación CSS de cada carrusel y la reemplaza por JS.
   Va después del script que duplica el contenido de cada .carrusel-pista. */
(() => {
  document.querySelectorAll(".carrusel").forEach((car) => {
    const pista = car.querySelector(".carrusel-pista");
    if (!pista) return;
    const cs = getComputedStyle(pista);
    const dur = parseFloat(cs.animationDuration) || 50;          // segundos para recorrer la mitad
    const dir = cs.animationDirection === "reverse" ? 1 : -1;     // -1 = hacia la izquierda
    car.classList.add("arrastrable");                              // apaga la animación CSS

    let mitad = 0, x = 0, impulso = 0, sobre = false;
    let apretado = false, movido = false, x0 = 0, xIni = 0, ultX = 0, ultT = 0, bloquearClick = false;

    const medir = () => { mitad = pista.scrollWidth / 2; };
    medir();
    addEventListener("resize", medir);
    pista.querySelectorAll("img").forEach((i) => i.addEventListener("load", medir));
    pista.querySelectorAll("img, a").forEach((el) => el.setAttribute("draggable", "false"));

    let t0 = performance.now();
    const paso = (t) => {
      const dt = Math.min(0.05, (t - t0) / 1000); t0 = t;
      if (!(apretado && movido)) {
        const base = sobre ? 0 : (dir * mitad) / dur;
        impulso *= Math.pow(0.04, dt);                             // la inercia se frena sola
        x += (base + impulso) * dt;
      }
      if (mitad) x = ((x % mitad) - mitad) % mitad;                // loop sin corte
      pista.style.transform = `translate3d(${x}px,0,0)`;
      requestAnimationFrame(paso);
    };
    requestAnimationFrame(paso);

    car.addEventListener("pointerenter", (e) => { if (e.pointerType === "mouse") sobre = true; });
    car.addEventListener("pointerleave", (e) => { if (e.pointerType === "mouse") sobre = false; });

    car.addEventListener("pointerdown", (e) => {
      if (e.button !== 0) return;
      apretado = true; movido = false; x0 = e.clientX; xIni = x; ultX = e.clientX; ultT = e.timeStamp; impulso = 0;
    });
    car.addEventListener("pointermove", (e) => {
      if (!apretado) return;
      const dx = e.clientX - x0;
      if (!movido && Math.abs(dx) > 6) {
        movido = true; car.classList.add("arrastrando");
        try { car.setPointerCapture(e.pointerId); } catch (_) {}
      }
      if (!movido) return;
      x = xIni + dx;
      const dtm = (e.timeStamp - ultT) / 1000;
      if (dtm > 0) impulso = impulso * 0.6 + ((e.clientX - ultX) / dtm) * 0.4;
      ultX = e.clientX; ultT = e.timeStamp;
    });
    const soltar = (e) => {
      if (!apretado) return;
      apretado = false;
      if (movido) {
        bloquearClick = true;                                     // que soltar no abra la foto
        if (e.timeStamp - ultT > 80) impulso = 0;                 // si se quedó quieto, sin inercia
        impulso = Math.max(-2500, Math.min(2500, impulso));
        car.classList.remove("arrastrando");
        setTimeout(() => (bloquearClick = false), 0);
      }
      movido = false;
    };
    car.addEventListener("pointerup", soltar);
    car.addEventListener("pointercancel", soltar);
    car.addEventListener("click", (e) => { if (bloquearClick) { e.preventDefault(); e.stopPropagation(); } }, true);
  });
})();
