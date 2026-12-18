// Leer el libro · visor que pasa las hojas como un libro real
// Las páginas son imágenes en img/libro/ (pagina-01.jpg … pagina-42.jpg),
// hechas a partir del PDF «libro final alfarería.pdf».
(() => {
  const lector = document.querySelector(".lector");
  if (!lector) return;

  const TOTAL_PAGINAS = 42; // la 43 del PDF es una hoja en blanco final
  const RUTA = "img/libro/";
  const PROPORCION = 595.276 / 841.89; // A4

  // Caras en orden de lectura: cada hoja tiene frente (derecha) y dorso (izquierda)
  const caras = [{ tipo: "tapa", src: RUTA + "tapa-frente.jpg", nombre: "Portada" }, { tipo: "guarda", nombre: "Guarda" }];
  for (let n = 1; n <= TOTAL_PAGINAS; n++) {
    caras.push({ tipo: "pagina", src: `${RUTA}pagina-${String(n).padStart(2, "0")}.jpg`, nombre: `Página ${n}`, n });
  }
  caras.push({ tipo: "guarda", nombre: "Guarda" }, { tipo: "tapa", src: RUTA + "tapa-dorso.jpg", nombre: "Contraportada" });
  const N = caras.length / 2; // número de hojas

  const escena = lector.querySelector(".lector__escena");
  const libro = lector.querySelector(".libro");
  const sombra = libro.querySelector(".libro__sombra");
  const bloqueIzq = libro.querySelector(".bloque--izq");
  const bloqueDer = libro.querySelector(".bloque--der");
  const proyIzq = libro.querySelector(".proyeccion--izq");
  const proyDer = libro.querySelector(".proyeccion--der");
  const btnAnt = lector.querySelector("[data-anterior]");
  const btnSig = lector.querySelector("[data-siguiente]");
  const barra = lector.querySelector(".lector__barra");
  const estado = lector.querySelector(".lector__estado");
  const btnAmpliar = lector.querySelector("[data-ampliar]");
  const btnPantalla = lector.querySelector("[data-pantalla]");
  const dialogo = document.querySelector(".ampliada");
  const reducido = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // ---------- Construcción de las hojas ----------
  const contenedor = libro.querySelector(".libro__hojas");
  proyIzq.style.zIndex = proyDer.style.zIndex = N + 5;
  const hojas = [];
  for (let i = 0; i < N; i++) {
    const hoja = document.createElement("div");
    hoja.className = "hoja" + (i === 0 || i === N - 1 ? " hoja--tapa" : "");
    hoja.dataset.i = i;
    const partes = [caras[2 * i], caras[2 * i + 1]].map((c, lado) => {
      const cara = document.createElement("div");
      cara.className = `cara cara--${lado ? "dorso" : "frente"}` + (c.tipo === "guarda" ? " cara--guarda" : "");
      if (c.src) {
        const img = document.createElement("img");
        img.alt = `${c.nombre} del libro`;
        img.decoding = "async";
        img.draggable = false;
        img.dataset.src = c.src;
        img.addEventListener("load", () => img.classList.add("cargada"));
        cara.appendChild(img);
      }
      const luz = document.createElement("div");
      luz.className = "cara__luz";
      cara.appendChild(luz);
      hoja.appendChild(cara);
      return { cara, luz };
    });
    contenedor.appendChild(hoja);
    hojas.push({ el: hoja, frente: partes[0], dorso: partes[1] });
  }

  // ---------- Estado ----------
  let pos = 0;           // cuántas hojas ya se pasaron
  let lado = "der";      // en celular: qué página se ve
  let simple = false;    // modo de una sola página (celular)
  let pw = 360, ph = 509;
  let animando = false;

  const cargarCerca = () => {
    for (let i = Math.max(0, pos - 3); i <= Math.min(N - 1, pos + 3); i++) {
      hojas[i].el.querySelectorAll("img[data-src]").forEach((img) => {
        img.src = img.dataset.src;
        img.removeAttribute("data-src");
      });
    }
  };

  const ordenar = (activa = -1) => {
    hojas.forEach((h, i) => {
      const girada = i < pos;
      h.el.style.zIndex = i === activa ? N + 10 : girada ? i + 1 : N - i;
      h.el.classList.toggle("oculta", i !== activa && (i < pos - 2 || i > pos + 1));
    });
  };

  const fijarAngulo = (h, grados) => {
    h.el.style.transform = `perspective(${Math.round(pw * 6.5)}px) rotateY(${-grados}deg)`;
  };

  // Luces y sombras mientras la hoja está en el aire (0° = a la derecha, 180° = a la izquierda)
  const sombrear = (h, grados) => {
    const r = (grados * Math.PI) / 180;
    const s = Math.sin(r);
    const borde = Math.abs(Math.cos(r)) * pw;
    if (grados < 90) {
      h.frente.luz.style.background = `linear-gradient(to right, rgba(0,0,0,${(0.04 * s).toFixed(3)}), rgba(0,0,0,${(0.42 * s * (grados / 90)).toFixed(3)}))`;
      h.dorso.luz.style.background = "";
      proyDer.style.opacity = 1;
      proyDer.style.background = `linear-gradient(to right, rgba(0,0,0,${(0.12 * s).toFixed(3)}) 0, rgba(0,0,0,${(0.5 * s).toFixed(3)}) ${borde}px, rgba(0,0,0,0) ${borde + 70 * s}px)`;
      proyIzq.style.opacity = 0;
    } else {
      h.dorso.luz.style.background = `linear-gradient(to left, rgba(0,0,0,${(0.04 * s).toFixed(3)}), rgba(0,0,0,${(0.42 * s * ((180 - grados) / 90)).toFixed(3)}))`;
      h.frente.luz.style.background = "";
      proyIzq.style.opacity = 1;
      proyIzq.style.background = `linear-gradient(to left, rgba(0,0,0,${(0.12 * s).toFixed(3)}) 0, rgba(0,0,0,${(0.5 * s).toFixed(3)}) ${borde}px, rgba(0,0,0,0) ${borde + 70 * s}px)`;
      proyDer.style.opacity = 0;
    }
  };

  const limpiar = (h) => {
    h.el.style.transform = "";
    h.frente.luz.style.background = "";
    h.dorso.luz.style.background = "";
    proyIzq.style.opacity = 0;
    proyDer.style.opacity = 0;
  };

  // Grosor del bloque de páginas a cada lado
  const capas = (cantidad, haciaIzq) => {
    const out = [];
    for (let k = 1; k <= cantidad; k++) {
      const c = k % 2 ? "#E6DED2" : "#F7F2EA";
      out.push(`${haciaIzq ? -k * 0.55 : k * 0.55}px ${k * 0.55}px 0 ${c}`);
    }
    if (cantidad) out.push(`${haciaIzq ? -cantidad * 0.55 - 1 : cantidad * 0.55 + 1}px ${cantidad * 0.55 + 1}px 2px rgba(0,0,0,.25)`);
    return out.join(",") || "none";
  };

  const dibujarCuerpo = () => {
    const izq = Math.max(0, pos - 1), der = Math.max(0, N - 1 - pos);
    const max = Math.max(4, Math.round(pw / 26));
    bloqueIzq.style.boxShadow = capas(Math.round((izq / (N - 2)) * max), true);
    bloqueDer.style.boxShadow = capas(Math.round((der / (N - 2)) * max), false);
    bloqueIzq.style.opacity = pos > 1 ? 1 : 0;
    bloqueDer.style.opacity = pos < N - 1 ? 1 : 0;

    // Posición del libro: cerrado queda centrado; abierto, centrado en el lomo
    let corrimiento = 0;
    if (simple) corrimiento = lado === "der" ? -pw / 2 : pw / 2;
    else if (pos === 0) corrimiento = -pw / 2;
    else if (pos === N) corrimiento = pw / 2;
    const cerrado = pos === 0 || pos === N;
    libro.style.setProperty("--corrimiento", `${corrimiento}px`);
    libro.style.setProperty("--giro", cerrado && !simple ? (pos === 0 ? "-2.5deg" : "2.5deg") : "0deg");
    libro.style.setProperty("--escala", cerrado && !simple ? ".94" : "1");
    lector.classList.toggle("cerrado", pos === 0);
    sombra.style.left = pos === 0 ? "50%" : "0";
    sombra.style.right = pos === N ? "50%" : "0";
  };

  const textoPosicion = () => {
    if (simple) {
      const c = lado === "der" ? caras[2 * pos] : caras[2 * pos - 1];
      return c ? c.nombre : "";
    }
    if (pos === 0) return "Portada";
    if (pos === N) return "Contraportada";
    const a = caras[2 * pos - 1], b = caras[2 * pos];
    if (a.n && b.n) return `Páginas ${a.n} y ${b.n} de ${TOTAL_PAGINAS}`;
    if (a.n) return `${a.nombre} de ${TOTAL_PAGINAS}`;
    if (b.n) return `${b.nombre} de ${TOTAL_PAGINAS}`;
    return "Interior de la tapa";
  };

  const puedeAvanzar = () => pos < N;
  const puedeRetroceder = () => (simple ? !(pos === 0 && lado === "der") : pos > 0);

  const actualizar = () => {
    hojas.forEach((h, i) => {
      h.el.classList.toggle("girada", i < pos);
    });
    ordenar();
    dibujarCuerpo();
    cargarCerca();
    estado.textContent = textoPosicion();
    barra.value = pos;
    barra.setAttribute("aria-valuetext", estado.textContent);
    btnAnt.disabled = !puedeRetroceder();
    btnSig.disabled = !puedeAvanzar();
  };

  // ---------- Animación de una hoja ----------
  const suavizar = (t) => -(Math.cos(Math.PI * t) - 1) / 2;

  const girar = (i, desde, hasta, alTerminar) => {
    const h = hojas[i];
    animando = true;
    ordenar(i);
    const dur = reducido ? 0 : 900 * (Math.abs(hasta - desde) / 180) + 120;
    const t0 = performance.now();
    const paso = (ahora) => {
      const t = dur ? Math.min(1, (ahora - t0) / dur) : 1;
      const g = desde + (hasta - desde) * suavizar(t);
      fijarAngulo(h, g);
      sombrear(h, g);
      if (t < 1) requestAnimationFrame(paso);
      else {
        limpiar(h);
        animando = false;
        alTerminar && alTerminar();
      }
    };
    requestAnimationFrame(paso);
  };

  // en celular el libro se desliza cuando la hoja ya va por la mitad
  const moverCuerpo = () => (simple && !reducido ? setTimeout(dibujarCuerpo, 420) : dibujarCuerpo());

  const pasarHoja = (adelante, desde) => {
    const i = adelante ? pos : pos - 1;
    if (i < 0 || i >= N) return;
    cargarCerca();
    if (adelante) {
      pos += 1;
      if (simple) lado = "izq";
      moverCuerpo();
      girar(i, desde ?? 0, 180, actualizar);
    } else {
      pos -= 1;
      if (simple) lado = "der";
      moverCuerpo();
      // mientras vuelve, la hoja todavía tiene que verse por encima de la izquierda
      hojas[i].el.classList.remove("girada");
      girar(i, desde ?? 180, 0, actualizar);
    }
    estado.textContent = textoPosicion();
  };

  const siguiente = () => {
    if (animando) return;
    if (simple && lado === "izq") {
      if (pos < N) { lado = "der"; actualizar(); }
      return;
    }
    if (pos < N) pasarHoja(true);
  };
  const anterior = () => {
    if (animando) return;
    if (simple && lado === "der") {
      if (pos > 0) { lado = "izq"; actualizar(); }
      return;
    }
    if (pos > 0) pasarHoja(false);
  };

  const irA = (destino) => {
    destino = Math.max(0, Math.min(N, destino));
    if (animando || destino === pos) return;
    // salto: se acomoda casi todo y se ve pasar la última hoja
    const adelante = destino > pos;
    pos = adelante ? destino - 1 : destino + 1;
    lado = "der";
    actualizar();
    pasarHoja(adelante);
  };

  // ---------- Medidas ----------
  const medir = () => {
    const enPantalla = document.fullscreenElement === lector || document.webkitFullscreenElement === lector;
    const ancho = lector.clientWidth;
    const controles = lector.querySelector(".lector__controles").offsetHeight + 90;
    const cabecera = enPantalla ? 0 : parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--header-h")) || 84;
    const altoDisp = Math.max(320, window.innerHeight - cabecera - controles - (enPantalla ? 10 : 40));
    simple = ancho < 720;
    if (simple) pw = Math.min(ancho * 0.84, altoDisp * PROPORCION, 560);
    else pw = Math.min((ancho - 80) / 2, altoDisp * PROPORCION, 620);
    pw = Math.floor(pw);
    ph = Math.round(pw / PROPORCION);
    lector.style.setProperty("--pw", `${pw}px`);
    lector.style.setProperty("--ph", `${ph}px`);
    if (!simple) lado = "der";
    else if (pos === N) lado = "izq";
    libro.classList.add("sin-transicion");
    actualizar();
    requestAnimationFrame(() => libro.classList.remove("sin-transicion"));
  };

  // ---------- Arrastrar la hoja (computadora) / deslizar (celular) ----------
  let toque = null;
  escena.addEventListener("pointerdown", (e) => {
    if (animando || e.button > 0) return;
    const caja = libro.getBoundingClientRect();
    const lomo = caja.left + caja.width / 2;
    const derecha = e.clientX >= lomo;
    toque = { x: e.clientX, y: e.clientY, derecha, lomo, i: -1, arrastra: false, t: performance.now() };
    if (!simple) {
      const i = derecha ? pos : pos - 1;
      if (i >= 0 && i < N) toque.i = i;
    }
    escena.setPointerCapture(e.pointerId);
  });

  escena.addEventListener("pointermove", (e) => {
    if (!toque) return;
    const dx = e.clientX - toque.x;
    if (!toque.arrastra && Math.abs(dx) > 8 && Math.abs(dx) > Math.abs(e.clientY - toque.y)) {
      toque.arrastra = true;
      if (!simple && toque.i >= 0) {
        lector.classList.add("arrastrando");
        if (!toque.derecha) hojas[toque.i].el.classList.remove("girada");
        ordenar(toque.i);
        cargarCerca();
      }
    }
    if (toque.arrastra && !simple && toque.i >= 0) {
      // el borde de la hoja sigue al dedo / mouse
      const borde = (toque.derecha ? pw : -pw) + dx;
      const g = (Math.acos(Math.max(-1, Math.min(1, borde / pw))) * 180) / Math.PI;
      toque.g = g;
      fijarAngulo(hojas[toque.i], g);
      sombrear(hojas[toque.i], g);
    }
  });

  const soltar = (e) => {
    if (!toque) return;
    const t = toque;
    toque = null;
    lector.classList.remove("arrastrando");
    const dx = e.clientX - t.x;
    const rapido = performance.now() - t.t < 300 && Math.abs(dx) > 30;

    if (!t.arrastra) {
      // un toque: derecha avanza, izquierda retrocede
      if (simple) (e.clientX > window.innerWidth / 2 ? siguiente : anterior)();
      else t.derecha ? siguiente() : anterior();
      return;
    }
    if (simple || t.i < 0) {
      if (dx < -30) siguiente();
      else if (dx > 30) anterior();
      return;
    }
    const g = t.g ?? (t.derecha ? 0 : 180);
    if (t.derecha) {
      if (g > 90 || (rapido && dx < 0)) pasarHoja(true, g);
      else girar(t.i, g, 0, actualizar);
    } else {
      if (g < 90 || (rapido && dx > 0)) pasarHoja(false, g);
      else girar(t.i, g, 180, actualizar);
    }
  };
  escena.addEventListener("pointerup", soltar);
  escena.addEventListener("pointercancel", (e) => soltar(e));

  // ---------- Controles ----------
  btnSig.addEventListener("click", siguiente);
  btnAnt.addEventListener("click", anterior);
  barra.max = N;
  barra.addEventListener("change", () => irA(Number(barra.value)));
  barra.addEventListener("input", () => {
    const p = Number(barra.value);
    const a = caras[2 * p - 1], b = caras[2 * p];
    estado.textContent = p === 0 ? "Portada" : p === N ? "Contraportada" : `Ir a: ${(a.n ? a.nombre : "") || b.nombre}`;
  });

  document.addEventListener("keydown", (e) => {
    if (dialogo && dialogo.open) return;
    if (e.target.closest("input, textarea, select, [contenteditable]")) return;
    if (e.key === "ArrowRight") { e.preventDefault(); siguiente(); }
    if (e.key === "ArrowLeft") { e.preventDefault(); anterior(); }
  });

  // Ver la página en grande
  if (btnAmpliar && dialogo) {
    const marco = dialogo.querySelector(".ampliada__marco");
    btnAmpliar.addEventListener("click", () => {
      let visibles;
      if (simple) visibles = [lado === "der" ? caras[2 * pos] : caras[2 * pos - 1]];
      else visibles = [caras[2 * pos - 1], caras[2 * pos]];
      visibles = visibles.filter((c) => c && c.src);
      marco.innerHTML = "";
      visibles.forEach((c) => {
        const img = document.createElement("img");
        img.src = c.src;
        img.alt = `${c.nombre} del libro, ampliada`;
        marco.appendChild(img);
      });
      if (!visibles.length) return;
      dialogo.showModal();
      marco.scrollTop = 0;
    });
    dialogo.querySelector(".ampliada__cerrar").addEventListener("click", () => dialogo.close());
    dialogo.addEventListener("click", (e) => {
      if (e.target === dialogo || e.target === marco) dialogo.close();
    });
  }

  // Pantalla completa (donde el navegador lo permite)
  const pedir = lector.requestFullscreen || lector.webkitRequestFullscreen;
  if (btnPantalla) {
    if (!pedir) btnPantalla.hidden = true;
    else {
      btnPantalla.addEventListener("click", () => {
        if (document.fullscreenElement || document.webkitFullscreenElement) (document.exitFullscreen || document.webkitExitFullscreen).call(document);
        else pedir.call(lector);
      });
    }
  }
  ["fullscreenchange", "webkitfullscreenchange"].forEach((ev) => document.addEventListener(ev, medir));

  let espera;
  window.addEventListener("resize", () => {
    clearTimeout(espera);
    espera = setTimeout(medir, 120);
  });

  lector.classList.add("listo");
  medir();
})();
