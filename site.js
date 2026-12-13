(() => {
  "use strict";

  const root = document.documentElement;
  const key = "academic-website-theme";
  const buttons = [...document.querySelectorAll("[data-mode]")];
  const tabs = [...document.querySelectorAll(".academic-tab[data-tab]")];
  const routeBase = location.pathname.includes("/stories/") ? "../" : "./";

  const routes = {"home":"index.html","research":"research.html","software":"software.html","academic":"academic.html","professional":"professional-cv.html","conferences":"conferences.html","stories":"stories.html","cv":"cv.html"};
  tabs.forEach(tab => {
    tab.href = routeBase + routes[tab.dataset.tab];
    tab.target = "_self";
  });
  const cvLink = document.querySelector('.academic-contact-icon[aria-label="Curriculum Vitae"]');
  if (cvLink) cvLink.href = `${routeBase}cv.html`;

  function applyTheme(mode, save = false) {
    const selected = mode === "dark" ? "dark" : "light";
    root.dataset.academicTheme = selected;
    root.dataset.bsTheme = selected;
    root.style.colorScheme = selected;
    buttons.forEach(button => button.setAttribute("aria-pressed", String(button.dataset.mode === selected)));
    if (save) {
      try { localStorage.setItem(key, selected); } catch (_) {}
    }
  }

  let preferred = null;
  try { preferred = localStorage.getItem(key); } catch (_) {}
  applyTheme(preferred || (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light"));
  buttons.forEach(button => button.addEventListener("click", () => applyTheme(button.dataset.mode, true)));

  // Preserve legacy homepage fragment links without duplicating content.
  const current = location.pathname.split("/").pop() || "index.html";
  const activePage = location.pathname.includes("/stories/") ? "stories" :
    current === "bambaganaci.html" ? "software" :
    Object.keys(routes).find(id => routes[id] === current);
  tabs.forEach(tab => {
    const active = tab.dataset.tab === activePage;
    tab.classList.toggle("is-active", active);
    if (active) tab.setAttribute("aria-current", "page");
    else tab.removeAttribute("aria-current");
  });
  if (current === "index.html") {
    const aliases = {"statistical-software":"software","academic-profile":"academic","professional-experience":"professional","conference-record":"conferences","curriculum-vitae":"cv"};
    const redirectLegacy = () => {
      const raw = location.hash.slice(1);
      const id = aliases[raw] || raw;
      if (id !== "home" && Object.prototype.hasOwnProperty.call(routes, id)) {
        location.replace(routeBase + routes[id]);
      }
    };
    redirectLegacy();
    addEventListener("hashchange", redirectLegacy);
  }

  // Keep the editorial tools derived from the same Quarto listing as the archive.
  function addStoryTools() {
    const main = document.querySelector("main.content");
    const title = main?.querySelector("h1");
    const cover = main?.querySelector("figure.story-cover");
    if (!main || !title || !cover || !location.pathname.includes("/stories/")) return;

    const prose = [...main.querySelectorAll("p")]
      .filter(p => !p.closest("figure, .meta, .story-tools, .story-navigation"));
    const words = prose.map(p => p.textContent.trim()).join(" ").split(/\s+/).filter(Boolean).length;
    const minutes = Math.max(1, Math.ceil(words / 220));
    const meta = document.createElement("p");
    meta.className = "story-reading-time";
    meta.textContent = `${minutes} min read`;
    title.after(meta);

    const controls = document.createElement("div");
    controls.className = "story-tools";
    controls.setAttribute("aria-label", "Story actions");
    const copy = document.createElement("button");
    copy.type = "button";
    copy.className = "story-tool-button";
    copy.textContent = "Copy link";
    copy.setAttribute("aria-label", `Copy link to ${title.textContent.trim()}`);
    copy.addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText(location.href);
        copy.textContent = "Link copied";
        setTimeout(() => { copy.textContent = "Copy link"; }, 1800);
      } catch (_) {
        copy.textContent = "Select the page address to copy";
      }
    });
    controls.append(copy);
    if (navigator.share) {
      const share = document.createElement("button");
      share.type = "button";
      share.className = "story-tool-button";
      share.textContent = "Share";
      share.setAttribute("aria-label", `Share ${title.textContent.trim()}`);
      share.addEventListener("click", () => navigator.share({ title: title.textContent.trim(), url: location.href }).catch(() => {}));
      controls.append(share);
    }
    meta.after(controls);

    const progress = document.createElement("div");
    progress.className = "story-progress";
    progress.setAttribute("role", "progressbar");
    progress.setAttribute("aria-label", "Reading progress");
    progress.setAttribute("aria-valuemin", "0");
    progress.setAttribute("aria-valuemax", "100");
    progress.setAttribute("aria-valuenow", "0");
    progress.innerHTML = '<span></span>';
    document.body.append(progress);
    let scheduled = false;
    addEventListener("scroll", () => {
      if (scheduled) return;
      scheduled = true;
      requestAnimationFrame(() => {
        const range = document.documentElement.scrollHeight - innerHeight;
        const value = range > 0 ? Math.min(100, Math.max(0, Math.round(scrollY / range * 100))) : 100;
        progress.style.setProperty("--reading-progress", `${value}%`);
        progress.setAttribute("aria-valuenow", String(value));
        scheduled = false;
      });
    }, { passive: true });

    fetch(`${routeBase}stories.html`).then(response => response.ok ? response.text() : "")
      .then(markup => {
        if (!markup) return;
        const page = new DOMParser().parseFromString(markup, "text/html");
        const listingUrl = new URL(`${routeBase}stories.html`, location.href);
        const entries = [...page.querySelectorAll(".quarto-grid-item")].map(card => {
          const link = card.closest("a.quarto-grid-link");
          if (!link) return null;
          const raw = card.closest("[data-listing-date-sort]")?.getAttribute("data-listing-date-sort") || "";
          const date = new Date(/^\d{10,13}$/.test(raw) ? Number(raw) : raw);
          const categories = [...card.querySelectorAll(".listing-category, .listing-categories a, .listing-categories span")].map(x => x.textContent.trim()).filter(Boolean);
          const encoded = card.closest("[data-categories]")?.getAttribute("data-categories");
          if (!categories.length && encoded) {
            try { categories.push(...decodeURIComponent(atob(encoded)).split(",")); } catch (_) {}
          }
          return { href: new URL(link.getAttribute("href"), listingUrl).pathname, title: card.querySelector(".listing-title")?.textContent.trim() || link.textContent.trim(), categories, year: Number.isNaN(date.getTime()) ? "" : String(date.getFullYear()) };
        }).filter(Boolean);
        const current = location.pathname.replace(/\/$/, "");
        const index = entries.findIndex(item => item.href.replace(/\/$/, "") === current);
        if (index < 0) return;

        const nav = document.createElement("nav");
        nav.className = "story-navigation";
        nav.setAttribute("aria-label", "Story navigation");
        const previous = entries[index - 1];
        const next = entries[index + 1];
        [[previous, "← Previous"], [next, "Next →"]].forEach(([item, label]) => {
          if (!item) return;
          const a = document.createElement("a");
          a.href = new URL(item.href, location.href).pathname;
          a.innerHTML = `<span>${label}</span><strong>${escapeText(item.title)}</strong>`;
          nav.append(a);
        });

        const related = entries.filter((item, i) => i !== index && item.categories.some(category => entries[index].categories.includes(category))).slice(0, 3);
        if (related.length) {
          const section = document.createElement("section");
          section.className = "related-stories";
          const heading = document.createElement("h2");
          heading.textContent = "Related writing";
          section.append(heading);
          const list = document.createElement("ul");
          related.forEach(item => {
            const li = document.createElement("li");
            const a = document.createElement("a");
            a.href = new URL(item.href, location.href).pathname;
            a.textContent = item.title;
            li.append(a); list.append(li);
          });
          section.append(list);
          main.append(section);
        }
        if (nav.childElementCount) main.append(nav);
      }).catch(() => {});

    function escapeText(value) {
      const node = document.createElement("span");
      node.textContent = value;
      return node.innerHTML;
    }
  }

  function groupStoryArchive() {
    const grid = document.querySelector(".quarto-listing-container-grid .list.grid");
    if (!grid || !location.pathname.endsWith("stories.html")) return;
    // Keep the native Quarto category widget and its event handlers, but move it
    // from the empty margin column into the reading order before the listing.
    const sidebar = document.querySelector("#quarto-margin-sidebar");
    const listing = document.querySelector("#listing-listing");
    if (sidebar?.querySelector(".quarto-listing-category") && listing) {
      sidebar.classList.add("story-subjects");
      listing.before(sidebar);
      const choices = [...sidebar.querySelectorAll(".quarto-listing-category .category")];
      for (const choice of choices) {
        choice.setAttribute("role", "button");
        choice.tabIndex = 0;
        choice.addEventListener("keydown", event => {
          if (event.key === "Enter" || event.key === " ") {
            event.preventDefault();
            choice.click();
          }
        });
      }
    }
    const search = document.querySelector("#listing-listing .quarto-listing-filter input");
    if (search) { search.placeholder = "Search stories"; search.setAttribute("aria-label", "Search stories"); }
    let previousYear = "";
    [...grid.children].forEach(item => {
      const raw = item.getAttribute("data-listing-date-sort");
      const date = raw ? new Date(/^\d{10,13}$/.test(raw) ? Number(raw) : raw) : null;
      const year = date && !Number.isNaN(date.getTime()) ? String(date.getFullYear()) : "";
      if (year && year !== previousYear) {
        const heading = document.createElement("h2");
        heading.className = "story-archive-year";
        heading.textContent = year;
        heading.setAttribute("aria-label", `Stories from ${year}`);
        grid.insertBefore(heading, item);
        previousYear = year;
      }
    });
    const updateYears = () => {
      let header = null;
      let hasVisibleStory = false;
      [...grid.children].forEach(item => {
        if (item.classList.contains("story-archive-year")) {
          if (header) header.hidden = !hasVisibleStory;
          header = item;
          hasVisibleStory = false;
        } else if (header && item.offsetParent !== null) hasVisibleStory = true;
      });
      if (header) header.hidden = !hasVisibleStory;
    };
    updateYears();
    new MutationObserver(updateYears).observe(grid, { subtree: true, attributes: true, attributeFilter: ["style"] });
  }

  addStoryTools();
  groupStoryArchive();

  const methodFilter = document.querySelector(".method-filter");
  const methodQuery = document.querySelector("#method-query");
  const methodCount = document.querySelector("#method-count");
  if (methodFilter && methodQuery && methodCount) {
    const groups = [...document.querySelectorAll(".method-group")];
    const rows = [...document.querySelectorAll("[data-method-row]")];
    methodFilter.hidden = false;
    function filterMethods() {
      const query = methodQuery.value.trim().toLowerCase();
      let count = 0;
      for (const row of rows) {
        const searchable = (row.textContent + " " + row.getAttribute("data-category")).toLowerCase();
        row.hidden = !searchable.includes(query);
        if (!row.hidden) count++;
      }
      for (const group of groups) group.hidden = !group.querySelector("[data-method-row]:not([hidden])");
      methodCount.textContent = count + (count === 1 ? " method" : " methods");
    }
    methodQuery.addEventListener("input", filterMethods);
    filterMethods();
  }

})();
