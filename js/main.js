/* ==========================================================================
   ROSMARI VARELA — 2027 PORTFOLIO (Vanilla JS sencillo y comentado)
   1. Cambio Light / Dark mode guardado en localStorage
   2. Cambio de idioma ES / EN básico (usa atributos data-en / data-es)
   3. Copiar email al portapapeles en Contact
   4. Resaltado automático de la sección activa en el índice (TOC)
   ========================================================================== */

document.addEventListener("DOMContentLoaded", () => {
  initTheme();
  initLanguage();
  initCopyButtons();
  initScrollSpy();
});

/* --------------------------------------------------------------------------
   1. LIGHT / DARK MODE
   -------------------------------------------------------------------------- */
function initTheme() {
  const savedTheme = localStorage.getItem("rv-theme") || "light";
  applyTheme(savedTheme);

  const toggleButtons = document.querySelectorAll("[data-theme-toggle]");
  toggleButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      const current = document.documentElement.getAttribute("data-theme") || "light";
      const next = current === "dark" ? "light" : "dark";
      applyTheme(next);
      localStorage.setItem("rv-theme", next);
    });
  });
}

function applyTheme(theme) {
  document.documentElement.setAttribute("data-theme", theme);
  const toggleButtons = document.querySelectorAll("[data-theme-toggle]");
  toggleButtons.forEach((btn) => {
    btn.setAttribute("aria-label", theme === "dark" ? "Switch to light mode" : "Switch to dark mode");
    btn.textContent = theme === "dark" ? "☀" : "☾";
  });
}

/* --------------------------------------------------------------------------
   2. IDIOMA ES / EN (para textos con data-en y data-es)
   -------------------------------------------------------------------------- */
function initLanguage() {
  const savedLang = localStorage.getItem("rv-lang") || "en";
  applyLanguage(savedLang);

  const langButtons = document.querySelectorAll("[data-lang-toggle]");
  langButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      const current = document.documentElement.getAttribute("lang") || "en";
      const next = current === "en" ? "es" : "en";
      applyLanguage(next);
      localStorage.setItem("rv-lang", next);
    });
  });
}

function applyLanguage(lang) {
  document.documentElement.setAttribute("lang", lang);

  // Actualiza la etiqueta del botón (EN / ES)
  document.querySelectorAll("[data-lang-toggle]").forEach((btn) => {
    btn.textContent = lang.toUpperCase();
  });

  // Traduce cualquier elemento que tenga data-en y data-es
  document.querySelectorAll("[data-en][data-es]").forEach((el) => {
    el.textContent = lang === "es" ? el.dataset.es : el.dataset.en;
  });

  // Actualiza enlaces y nombres de descarga dependientes del idioma (ej. CV EN / ES)
  document.querySelectorAll("[data-href-en][data-href-es]").forEach((el) => {
    el.setAttribute("href", lang === "es" ? el.dataset.hrefEs : el.dataset.hrefEn);
    if (el.dataset.downloadEn && el.dataset.downloadEs) {
      el.setAttribute("download", lang === "es" ? el.dataset.downloadEs : el.dataset.downloadEn);
    }
  });
}

/* --------------------------------------------------------------------------
   3. COPIAR EMAIL EN CONTACT (solo copia al portapapeles, nunca abre Gmail)
   -------------------------------------------------------------------------- */
function copyTextToClipboard(text) {
  if (navigator.clipboard && window.isSecureContext) {
    return navigator.clipboard.writeText(text);
  }
  return new Promise((resolve, reject) => {
    const textarea = document.createElement("textarea");
    textarea.value = text;
    textarea.setAttribute("readonly", "");
    textarea.style.position = "fixed";
    textarea.style.opacity = "0";
    textarea.style.pointerEvents = "none";
    document.body.appendChild(textarea);
    textarea.select();
    try {
      const ok = document.execCommand("copy");
      document.body.removeChild(textarea);
      if (ok) resolve();
      else reject(new Error("Copy failed"));
    } catch (err) {
      document.body.removeChild(textarea);
      reject(err);
    }
  });
}

function initCopyButtons() {
  let resetTimer = null;

  document.querySelectorAll("[data-copy]").forEach((trigger) => {
    trigger.addEventListener("click", async (e) => {
      e.preventDefault();
      const textToCopy = trigger.getAttribute("data-copy");
      if (!textToCopy) return;

      const targetId = trigger.getAttribute("data-copy-target");
      const feedbackEl = targetId ? document.getElementById(targetId) : trigger;

      try {
        await copyTextToClipboard(textToCopy);
        if (feedbackEl) {
          const lang = document.documentElement.getAttribute("lang") || "en";
          feedbackEl.textContent = lang === "es" ? "¡COPIADO! ✓" : "COPIED! ✓";
          clearTimeout(resetTimer);
          resetTimer = setTimeout(() => {
            const currentLang = document.documentElement.getAttribute("lang") || "en";
            if (feedbackEl.dataset.en && feedbackEl.dataset.es) {
              feedbackEl.textContent = currentLang === "es" ? feedbackEl.dataset.es : feedbackEl.dataset.en;
            }
          }, 1800);
        }
      } catch (_) {
        // Silencioso si el navegador bloquea el portapapeles; nunca abre mailto:
      }
    });
  });
}

/* --------------------------------------------------------------------------
   4. SCROLL-SPY PARA EL ÍNDICE IZQUIERDO DE LOS CASE STUDIES
   -------------------------------------------------------------------------- */
function initScrollSpy() {
  const tocLinks = document.querySelectorAll(".toc-link");
  if (!tocLinks.length) return;

  const sections = [...tocLinks]
    .map((link) => document.querySelector(link.getAttribute("href")))
    .filter(Boolean);

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        const activeId = `#${entry.target.id}`;
        tocLinks.forEach((link) => {
          link.classList.toggle("is-active", link.getAttribute("href") === activeId);
        });
      });
    },
    { rootMargin: "-20% 0px -65% 0px" }
  );

  sections.forEach((sec) => observer.observe(sec));
}

window.applyLanguage = applyLanguage;
window.initScrollSpy = initScrollSpy;
