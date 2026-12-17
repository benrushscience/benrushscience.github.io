(function () {
  const sharedStylesheets = [
    "/assets/css/identity.css",
    "/assets/css/nav.css",
    "/assets/css/page-heroes.css",
    "/assets/css/interactions.css",
    "/assets/css/featured.css",
    "/assets/css/mini-viz.css",
    "/assets/css/hero-images.css",
  ];

  sharedStylesheets.forEach((href) => {
    const hasStylesheet = document.querySelector(`link[href="${href}"]`);
    if (hasStylesheet) return;

    const stylesheet = document.createElement("link");
    stylesheet.rel = "stylesheet";
    stylesheet.href = href;
    document.head.appendChild(stylesheet);
  });

  const header = document.querySelector("header");
  const siteHeader = document.querySelector(".site-header");
  const primaryNav = siteHeader ? siteHeader.querySelector("nav") : null;
  const main = document.querySelector("main");

  if (main && !main.id) main.id = "main-content";

  if (main && !document.querySelector(".skip-link")) {
    const skipLink = document.createElement("a");
    skipLink.className = "skip-link";
    skipLink.href = `#${main.id}`;
    skipLink.textContent = "Skip to main content";
    document.body.insertBefore(skipLink, document.body.firstChild);
  }

  if (header && siteHeader && primaryNav) {
    header.classList.add("site-nav-header");
    primaryNav.classList.add("site-nav");
    primaryNav.id = primaryNav.id || "primary-navigation";
    primaryNav.setAttribute("aria-label", "Primary navigation");

    if (!siteHeader.querySelector(".nav-toggle")) {
      const toggle = document.createElement("button");
      toggle.type = "button";
      toggle.className = "nav-toggle";
      toggle.setAttribute("aria-controls", primaryNav.id);
      toggle.setAttribute("aria-expanded", "false");
      toggle.innerHTML = '<span class="nav-toggle-label">Menu</span><span class="nav-toggle-lines" aria-hidden="true"><span class="nav-toggle-line"></span><span class="nav-toggle-line"></span><span class="nav-toggle-line"></span></span>';
      siteHeader.insertBefore(toggle, primaryNav);

      function closeNav() {
        document.body.classList.remove("nav-open");
        toggle.setAttribute("aria-expanded", "false");
      }

      toggle.addEventListener("click", () => {
        const isOpen = document.body.classList.toggle("nav-open");
        toggle.setAttribute("aria-expanded", String(isOpen));
      });

      primaryNav.addEventListener("click", (event) => {
        if (event.target.closest("a")) closeNav();
      });

      document.addEventListener("keydown", (event) => {
        if (event.key === "Escape") closeNav();
      });

      window.addEventListener("resize", () => {
        if (window.innerWidth > 880) closeNav();
      });
    }

    function updateHeaderState() {
      header.classList.toggle("is-scrolled", window.scrollY > 8);
    }

    updateHeaderState();
    window.addEventListener("scroll", updateHeaderState, { passive: true });
  }

  const links = document.querySelectorAll(".site-header nav a[href]");
  const current = window.location.pathname.replace(/\/$/, "");
  links.forEach((link) => {
    const target = new URL(link.href).pathname.replace(/\/$/, "");
    if (target === current) link.setAttribute("aria-current", "page");
  });

  // Publication content belongs in the Science HTML and generated CV, never in runtime inserts.

  const cvActions = document.querySelector(".cv-page .cv-actions");
  if (cvActions) {
    cvActions.innerHTML = '<button class="cv-download-btn" type="button" data-print-cv>Print / save current CV as PDF</button>';

    if (!document.getElementById("cv-print-styles")) {
      const cvPrintStyles = document.createElement("style");
      cvPrintStyles.id = "cv-print-styles";
      cvPrintStyles.textContent = `
        @media print {
          @page { margin: 0.6in; }
          .cv-page header,
          .cv-page footer,
          .cv-page .cv-actions,
          .cv-page .cv-toc,
          .cv-page .skip-link {
            display: none !important;
          }
          .cv-page .cv-layout {
            display: block !important;
          }
          .cv-page .doc-content {
            width: 100% !important;
            max-width: none !important;
          }
          .cv-page .cv-section {
            break-inside: auto;
          }
          .cv-page .cv-section > summary {
            list-style: none;
          }
          .cv-page .cv-section > summary::-webkit-details-marker {
            display: none;
          }
          .cv-page a {
            color: inherit !important;
            text-decoration: none !important;
          }
        }
      `;
      document.head.appendChild(cvPrintStyles);
    }

    let cvSectionOpenStates = [];
    window.addEventListener("beforeprint", () => {
      const cvSections = Array.from(document.querySelectorAll(".cv-page details.cv-section"));
      cvSectionOpenStates = cvSections.map((section) => section.open);
      cvSections.forEach((section) => {
        section.open = true;
      });
    });

    window.addEventListener("afterprint", () => {
      const cvSections = Array.from(document.querySelectorAll(".cv-page details.cv-section"));
      cvSections.forEach((section, index) => {
        section.open = cvSectionOpenStates[index] ?? section.open;
      });
    });

    const printCvButton = cvActions.querySelector("[data-print-cv]");
    if (printCvButton) {
      printCvButton.addEventListener("click", () => window.print());
    }
  }

  const glowTargets = document.querySelectorAll(".button, .cv-page .cv-download-btn, .nav-toggle");
  glowTargets.forEach((target) => {
    target.addEventListener("pointermove", (event) => {
      const rect = target.getBoundingClientRect();
      const x = ((event.clientX - rect.left) / rect.width) * 100;
      const y = ((event.clientY - rect.top) / rect.height) * 100;
      target.style.setProperty("--cursor-x", `${x}%`);
      target.style.setProperty("--cursor-y", `${y}%`);
    });
  });

  const revealSelectors = [
    ".home-hero",
    ".page-hero-header",
    ".home-identity-rail",
    ".featured-card",
    ".section-heading",
    ".module-section",
    ".module-card",
    ".card-grid",
    ".card",
    ".science-section",
    ".cv-section",
    // Long stories and workshop pages can exceed the scroll reveal threshold.
    "body:not(.workshops-page, .story-page) .hero > .doc-content",
    ".podcast-embed-wrap",
  ];

  revealSelectors.forEach((selector) => {
    document.querySelectorAll(selector).forEach((item) => {
      if (item.closest("header")) return;
      item.classList.add("reveal-on-scroll");
    });
  });

  const revealItems = document.querySelectorAll(".reveal-on-scroll");
  if (!revealItems.length) return;

  const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (prefersReducedMotion || !("IntersectionObserver" in window)) {
    revealItems.forEach((item) => item.classList.add("is-visible"));
    return;
  }

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("is-visible");
        observer.unobserve(entry.target);
      });
    },
    {
      threshold: 0.14,
      rootMargin: "0px 0px -36px 0px",
    }
  );

  revealItems.forEach((item, index) => {
    const siblings = Array.from(item.parentElement ? item.parentElement.children : []);
    const siblingIndex = Math.max(siblings.indexOf(item), 0);
    const delayIndex = Math.min(siblingIndex >= 0 ? siblingIndex : index, 5);
    item.style.setProperty("--reveal-delay", `${delayIndex * 55}ms`);
    observer.observe(item);
  });
})();

