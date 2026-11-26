// Arte y técnicas en alfarería · interacción del sitio
document.documentElement.classList.remove("no-js");

// Encabezado: sombra al hacer scroll
const header = document.querySelector(".header");
const onScroll = () => header && header.classList.toggle("is-scrolled", window.scrollY > 8);
window.addEventListener("scroll", onScroll, { passive: true });
onScroll();

// Menú de celular
const toggle = document.querySelector(".nav-toggle");
const nav = document.getElementById("menu");
if (toggle && nav) {
  toggle.addEventListener("click", () => {
    const abierto = toggle.getAttribute("aria-expanded") === "true";
    toggle.setAttribute("aria-expanded", String(!abierto));
    nav.classList.toggle("abierto", !abierto);
  });
  nav.addEventListener("click", (e) => {
    if (e.target.closest("a")) {
      toggle.setAttribute("aria-expanded", "false");
      nav.classList.remove("abierto");
    }
  });
}

// Franja de lagartijas: se duplica para que el desplazamiento sea continuo
document.querySelectorAll(".lagartijas__pista").forEach((pista) => {
  const items = Array.from(pista.children);
  items.forEach((n) => {
    const c = n.cloneNode(true);
    c.setAttribute("aria-hidden", "true");
    pista.appendChild(c);
  });
});

// Apariciones suaves al hacer scroll
const animables = document.querySelectorAll(".revelar, .libro-entrada");
if ("IntersectionObserver" in window) {
  const io = new IntersectionObserver(
    (entries) => {
      entries.forEach((en) => {
        if (en.isIntersecting) {
          en.target.classList.add("visible");
          io.unobserve(en.target);
        }
      });
    },
    { threshold: 0.15, rootMargin: "0px 0px -40px 0px" }
  );
  animables.forEach((el) => io.observe(el));
} else {
  animables.forEach((el) => el.classList.add("visible"));
}

// Videos: muestran la portada y solo cargan al tocar "reproducir".
// Para activar un video, en el HTML poné en <div class="video__marco">:
//   data-youtube="ID_DEL_VIDEO"   (video de YouTube, puede ser "No listado")
//   o data-mp4="videos/archivo.mp4"
document.querySelectorAll(".video__marco").forEach((marco) => {
  const btn = marco.querySelector(".video__portada");
  const yt = marco.dataset.youtube;
  const mp4 = marco.dataset.mp4;
  if (!btn) return;
  if (!yt && !mp4) {
    btn.disabled = true;
    return;
  }
  btn.addEventListener("click", () => {
    let el;
    if (yt) {
      el = document.createElement("iframe");
      el.src = `https://www.youtube-nocookie.com/embed/${encodeURIComponent(yt)}?autoplay=1&rel=0`;
      el.title = btn.getAttribute("aria-label") || "Video";
      el.allow = "accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture; fullscreen";
      el.allowFullscreen = true;
    } else {
      el = document.createElement("video");
      el.src = mp4;
      el.controls = true;
      el.autoplay = true;
      el.playsInline = true;
    }
    btn.replaceWith(el);
  });
});

// Año en el pie
document.querySelectorAll("[data-anio]").forEach((n) => (n.textContent = new Date().getFullYear()));
