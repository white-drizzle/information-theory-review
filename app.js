(() => {
  "use strict";

  const chapters = window.INFO_CHAPTERS || [];
  const main = document.getElementById("main");
  const modes = { learn: "费曼详解学习版", quick: "速览复习版" };
  const closedBranches = new Set();
  const sectionCount = chapters.reduce((n, ch) => n + ch.sections.length, 0);
  const formulaCount = chapters.reduce((n, ch) => n + ch.sections.reduce((total, s) => total + (s.formulas || []).length, 0), 0);
  let currentChapter = null;
  let chartObserver = null;

  const paths = {
    map: '<circle cx="5" cy="12" r="2.5"/><circle cx="18.5" cy="5.5" r="2.5"/><circle cx="18.5" cy="18.5" r="2.5"/><path d="M7.5 12h2a3 3 0 0 0 3-3V8.5a3 3 0 0 1 3-3h.5M7.5 12h2a3 3 0 0 1 3 3v.5a3 3 0 0 0 3 3h.5"/>',
    learn: '<path d="M3 4.5h5.5A4.5 4.5 0 0 1 13 9v11a5 5 0 0 0-4.5-2.5H3z"/><path d="M13 9a4.5 4.5 0 0 1 4.5-4.5H21v13h-3.5A5 5 0 0 0 13 20"/>',
    quick: '<path d="M13.5 2.5 5 13h6.5l-1 8.5L19.5 10h-7z"/>',
    formulas: '<path d="M18 5H6l7 7-7 7h12"/>',
    arrow: '<path d="M4 12h15m-6-6 6 6-6 6"/>',
    up: '<path d="M6 18 18 6M7 6h11v11"/>',
    down: '<path d="M12 4v16m-6-6 6 6 6-6"/>',
    left: '<path d="M20 12H5m6-6-6 6 6 6"/>',
    fold: '<path d="M7 3l5 5 5-5M7 21l5-5 5 5"/>',
    unfold: '<path d="M7 8l5-5 5 5M7 16l5 5 5-5"/>',
    list: '<path d="M8 6h12M8 12h12M8 18h12"/><path d="M3 6h.1M3 12h.1M3 18h.1"/>',
    chevron: '<path d="m6 9 6 6 6-6"/>'
  };

  function icon(name) {
    return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths[name]}</svg>`;
  }

  function esc(value) {
    return String(value ?? "").replace(/[&<>"']/g, char => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
    })[char]);
  }

  function readingLink(mode, chapter, section) {
    return `#/${mode}/${encodeURIComponent(chapter.id)}${section ? "/" + encodeURIComponent(section.id) : ""}`;
  }

  function chapterNumber(chapter) {
    return chapters.indexOf(chapter) + 1;
  }

  function breadcrumb(current, parent) {
    return `<nav class="crumb" aria-label="面包屑"><a href="#/">首页</a><span aria-hidden="true">/</span>${parent ? `<a href="#/index/${parent}">${modes[parent]}</a><span aria-hidden="true">/</span>` : ""}<span aria-current="page">${esc(current)}</span></nav>`;
  }

  function modeSwitch(mode, getLink, label = "阅读版本") {
    return `<nav class="mode-switch" aria-label="${label}">${Object.keys(modes).map(key =>
      `<a href="${getLink(key)}" class="${key === mode ? "selected" : ""}" ${key === mode ? 'aria-current="true"' : ""}>${icon(key)}${modes[key]}</a>`
    ).join("")}</nav>`;
  }

  function homePage() {
    const entries = [
      ["map", "思维导图", "沿着章节分支找知识点，点击节点进入对应讲解。", "#/map"],
      ["learn", modes.learn, "用自己的话讲清概念，再通过例题和自测检验理解。", "#/index/learn"],
      ["quick", modes.quick, "集中回顾定义、公式与使用条件，快速定位薄弱环节。", "#/index/quick"],
      ["formulas", "公式汇总", "按章查阅公式、符号和适用条件。", "#/formulas"]
    ];
    return `<section class="hero">
      <div class="hero-copy">
        <p class="coverage"><span></span>教材第 1—${chapters.length} 章</p>
        <h1>信息论<span>复习手册</span></h1>
        <dl class="book-totals"><div><dt>章</dt><dd>${chapters.length}</dd></div><div><dt>个知识点</dt><dd>${sectionCount}</dd></div><div><dt>条公式</dt><dd>${formulaCount}</dd></div></dl>
        <a class="button primary" href="#/directory">浏览章节 ${icon("down")}</a>
      </div>
      <figure class="entropy" aria-labelledby="chart-heading">
        <div class="chart-top"><figcaption id="chart-heading">二元熵函数</figcaption><span class="math-symbol">H₂(p)</span></div>
        <div class="chart-board"><canvas id="entropy-chart" role="img" aria-label="二元熵函数曲线"></canvas></div>
        <div class="chart-controls"><label for="probability">事件概率 <i>p</i></label>
          <input type="range" id="probability" min="0" max="100" step="1" value="25">
          <output id="probability-value" for="probability">0.25</output>
        </div>
      </figure>
    </section>
    <section class="home-block" aria-labelledby="route-title">
      <div class="section-head"><h2 id="route-title">学习入口</h2></div>
      <div class="entry-grid">${entries.map(([key,title,summary,link]) =>
        `<a class="entry entry-${key}" href="${link}"><div class="entry-top"><span class="entry-icon">${icon(key)}</span>${icon("up")}</div><h3>${title}</h3><p>${summary}</p></a>`
      ).join("")}</div>
    </section>
    <section class="home-block" id="directory" tabindex="-1" aria-labelledby="directory-title">
      <div class="section-head"><h2 id="directory-title">章节索引</h2><span>${chapters.length} 章</span></div>
      <div class="directory">${chapters.map(ch => `<article class="directory-row">
        <div class="directory-title"><span class="number">${String(chapterNumber(ch)).padStart(2,"0")}</span><h3><a href="${readingLink("learn",ch)}">${esc(ch.title)}</a></h3></div>
        <span class="point-count">${ch.sections.length} 个知识点</span>
        <div class="row-links"><a href="${readingLink("learn",ch)}" aria-label="${esc(ch.title)}，费曼详解">费曼详解 ${icon("up")}</a><a href="${readingLink("quick",ch)}" aria-label="${esc(ch.title)}，速览复习">速览复习 ${icon("up")}</a></div>
      </article>`).join("")}</div>
    </section>`;
  }

  function drawChart() {
    const canvas = document.getElementById("entropy-chart");
    const range = document.getElementById("probability");
    const value = document.getElementById("probability-value");
    const binaryEntropy = p => (p <= 0 || p >= 1) ? 0 : -p*Math.log2(p) - (1-p)*Math.log2(1-p);
    function paint() {
      const {width, height} = canvas.getBoundingClientRect();
      if (!width || !height) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 3);
      canvas.width = Math.round(width*dpr);
      canvas.height = Math.round(height*dpr);
      const ctx = canvas.getContext("2d");
      ctx.scale(dpr, dpr);
      const margin = {left: 38, top: 24, right: 14, bottom: 27};
      const x = n => margin.left + n*(width-margin.left-margin.right);
      const y = n => height-margin.bottom-n*(height-margin.top-margin.bottom);
      const p = Number(range.value)/100;
      const h = binaryEntropy(p);
      value.value = p.toFixed(2);
      range.setAttribute("aria-valuetext", `${p.toFixed(2)}，熵 ${h.toFixed(3)} 比特`);
      canvas.setAttribute("aria-label", `二元熵在事件概率为 0.5 时达到 1 比特。当前 p = ${p.toFixed(2)}，H₂(p) = ${h.toFixed(3)} 比特。`);
      ctx.font = '12px "IBM Plex Mono", Consolas, monospace';
      ctx.lineWidth = 1;
      ctx.strokeStyle = "#447064";
      ctx.fillStyle = "#b9d0c3";
      for (const tick of [0,.25,.5,.75,1]) {
        ctx.setLineDash([2,5]);
        ctx.beginPath(); ctx.moveTo(x(tick),y(0)); ctx.lineTo(x(tick),y(1)); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(x(0),y(tick)); ctx.lineTo(x(1),y(tick)); ctx.stroke();
        if ([0,.5,1].includes(tick)) {
          ctx.textAlign = "center"; ctx.fillText(String(tick),x(tick),y(0)+17);
          ctx.textAlign = "right"; ctx.fillText(String(tick),x(0)-8,y(tick)+4);
        }
      }
      ctx.setLineDash([]);
      ctx.beginPath(); ctx.moveTo(x(0),y(0));
      for(let i=1;i<=150;i++) ctx.lineTo(x(i/150),y(binaryEntropy(i/150)));
      ctx.lineTo(x(1),y(0)); ctx.closePath();
      const shade = ctx.createLinearGradient(0,y(1),0,y(0));
      shade.addColorStop(0,"rgba(169,219,143,.27)");
      shade.addColorStop(1,"rgba(169,219,143,.025)");
      ctx.fillStyle = shade; ctx.fill();
      ctx.beginPath(); ctx.moveTo(x(0),y(0));
      for(let i=1;i<=150;i++) ctx.lineTo(x(i/150),y(binaryEntropy(i/150)));
      ctx.lineWidth=2.75; ctx.strokeStyle="#bce3a9"; ctx.stroke();
      ctx.beginPath(); ctx.setLineDash([4,4]); ctx.lineWidth=1.25; ctx.strokeStyle="#ebba69";
      ctx.moveTo(x(p),y(0)); ctx.lineTo(x(p),y(h)); ctx.stroke(); ctx.setLineDash([]);
      ctx.beginPath(); ctx.arc(x(p),y(h),5,0,Math.PI*2); ctx.fillStyle="#f6c67d"; ctx.fill();
      const label = `${h.toFixed(3)} bit`;
      const labelWidth = ctx.measureText(label).width+14;
      let labelX = x(p)+10;
      if (labelX+labelWidth>width-1) labelX = x(p)-labelWidth-10;
      const labelY = Math.max(1, y(h)-24);
      ctx.fillStyle="#ecbd77"; ctx.fillRect(labelX,labelY,labelWidth,19);
      ctx.textAlign="left"; ctx.fillStyle="#203831";
      ctx.fillText(label,labelX+7,labelY+13);
    }
    paint();
    range.addEventListener("input", paint);
    if ("ResizeObserver" in window) {
      chartObserver = new ResizeObserver(paint);
      chartObserver.observe(canvas.parentElement);
    }
  }

  function indexPage(mode) {
    const quick = mode === "quick";
    return `${breadcrumb(modes[mode])}<section class="page-intro">
      <h1>${modes[mode]}</h1><p>${quick ? "选择章节，回顾核心结论、公式和适用条件。" : "选择章节，从概念直觉读起，通过例题和自测练习复述。"} </p>
      ${modeSwitch(mode,key => `#/index/${key}`)}
    </section>
    <div class="index-grid">${chapters.map(ch => `<a class="index-card" href="${readingLink(mode,ch)}">
      <span class="chapter-tag">第 ${chapterNumber(ch)} 章</span><h2>${esc(ch.title)}</h2><p>${esc(ch.summary)}</p>
      <div class="index-meta"><span>${ch.sections.length} 个知识点</span>${icon("arrow")}</div>
    </a>`).join("")}</div>`;
  }

  function mindmap(mode) {
    return `${breadcrumb("思维导图")}<section class="page-intro">
      <h1>章节思维导图</h1><p>点击章节或知识点进入讲解，用节点旁的按钮折叠分支。</p>
    </section><div class="map-tools"><div class="map-mode"><span>打开方式</span>${modeSwitch(mode,key => key === "learn" ? "#/map" : "#/map/quick","知识点链接打开版本")}</div>
      <div class="map-actions"><button type="button" data-all="open">${icon("unfold")}展开全部</button><button type="button" data-all="close">${icon("fold")}折叠全部</button></div></div>
    <div class="map-board"><div class="tree">
      <div class="tree-root"><span>${icon("map")}信息论</span></div>
      <ol class="branches">${chapters.map((ch,i) => {
        const closed = closedBranches.has(ch.id);
        const title = esc(ch.title);
        return `<li class="branch tone-${i%4}">
          <div class="branch-node"><button type="button" data-branch="${esc(ch.id)}" aria-expanded="${!closed}" aria-controls="twigs-${esc(ch.id)}" aria-label="${closed ? "展开" : "折叠"}${title}"><span aria-hidden="true">${closed ? "+" : "−"}</span></button><a href="${readingLink(mode,ch)}"><small>第 ${i+1} 章</small>${title}</a></div>
          <ul class="twigs" id="twigs-${esc(ch.id)}" ${closed ? "hidden" : ""}>${ch.sections.map(s => `<li><a href="${readingLink(mode,ch,s)}">${esc(s.title)} ${icon("up")}</a></li>`).join("")}</ul>
        </li>`;
      }).join("")}</ol>
    </div></div>`;
  }

  function syncBranch(button) {
    const id = button.dataset.branch;
    const chapter = chapters.find(ch => ch.id === id);
    const closed = closedBranches.has(id);
    button.setAttribute("aria-expanded", String(!closed));
    button.setAttribute("aria-label", (closed ? "展开" : "折叠") + chapter.title);
    button.firstElementChild.textContent = closed ? "+" : "−";
    document.getElementById("twigs-"+id).hidden = closed;
  }

  function syncMapActions() {
    main.querySelector('[data-all="open"]').disabled = !closedBranches.size;
    main.querySelector('[data-all="close"]').disabled = closedBranches.size === chapters.length;
  }

  function formulaList(formulas) {
    if (!formulas?.length) return "";
    return `<div class="formulas">${formulas.map(f => {
      const text = f.plain || f.latex || "";
      let display = `<span class="plain-math">${esc(text)}</span>`;
      if (f.mathml) display = f.mathml;
      else if (f.svg) display = `<img src="${esc(f.svg)}" alt="${esc(text)}">`;
      return `<div class="formula"><div class="formula-name">${esc(f.name)}</div><div class="expression" tabindex="0">${display}</div>${f.note ? `<p>${esc(f.note)}</p>` : ""}</div>`;
    }).join("")}</div>`;
  }

  function sectionHtml(s,mode) {
    const learn = mode === "learn";
    return `<section class="knowledge" id="topic-${esc(s.id)}" tabindex="-1">
      <h2>${esc(s.title)}</h2>${s.source ? `<p class="source">教材位置 · ${esc(s.source)}</p>` : ""}
      ${learn ? (s.explain || []).map(p => `<p>${esc(p)}</p>`).join("") :
        `<ul class="takeaways">${(s.quick || []).map(p => `<li>${esc(p)}</li>`).join("")}</ul>`}
      ${formulaList(s.formulas)}
      ${learn && s.example ? `<div class="example"><h3>例题与解法</h3><p>${esc(s.example)}</p></div>` : ""}
      ${learn && s.check?.question ? `<div class="self-check"><h3>检验理解</h3><p>${esc(s.check.question)}</p><details><summary>查看参考答案</summary><p>${esc(s.check.answer)}</p></details></div>` : ""}
    </section>`;
  }

  function formulaPage(activeChapter) {
    const groups = chapters.map(ch => {
      const sections = ch.sections.filter(s => s.formulas?.length);
      return {ch, sections, count: sections.reduce((sum, s) => sum + s.formulas.length, 0)};
    }).filter(group => group.count);
    return `${breadcrumb("公式汇总")}
      <header class="page-intro"><h1>公式汇总</h1><p>${groups.length} 章 · ${formulaCount} 张公式卡</p></header>
      <div class="reader-grid">
        <aside class="reader-sidebar"><details class="reader-menu" ${window.matchMedia("(min-width: 821px)").matches ? "open" : ""}>
          <summary>${icon("list")}按章查公式${icon("chevron")}</summary>
          <nav aria-label="公式章节目录">${groups.map(({ch, count}) => `
            <div class="nav-chapter"><a href="#/formulas/${encodeURIComponent(ch.id)}" ${ch === activeChapter ? 'aria-current="location"' : ""}>
              <span>${chapterNumber(ch)}</span>${esc(ch.title)}<small class="formula-count">${count} 张</small>
            </a></div>`).join("")}</nav>
        </details></aside>
        <div class="reader">${groups.map(({ch, sections}) => `
          <section class="formula-chapter" aria-labelledby="formula-${esc(ch.id)}">
            <h2 id="formula-${esc(ch.id)}" tabindex="-1">第 ${chapterNumber(ch)} 章　${esc(ch.title)}</h2>
            ${sections.map(s => `<section class="formula-topic">
              <h3><a class="text-link" href="${readingLink("learn",ch,s)}">${esc(s.title)} ${icon("up")}</a></h3>
              ${s.source ? `<p class="source">${esc(s.source)}</p>` : ""}
              ${formulaList(s.formulas)}
            </section>`).join("")}
          </section>`).join("")}</div>
      </div>`;
  }

  function reader(ch,mode,section) {
    const i = chapters.indexOf(ch);
    const prev = chapters[i-1];
    const next = chapters[i+1];
    return `${breadcrumb(`第 ${i+1} 章`,mode)}<div class="reader-grid">
      <aside class="reader-sidebar"><details class="reader-menu" ${window.matchMedia("(min-width: 821px)").matches ? "open" : ""}><summary>${icon("list")}章节目录${icon("chevron")}</summary>
        <nav aria-label="阅读目录">${chapters.map((c,j) => `<div class="nav-chapter ${ch.id === c.id ? "active" : ""}">
          <a href="${readingLink(mode,c)}" ${c.id === ch.id && !section ? 'aria-current="page"' : ""}><span>${String(j+1).padStart(2,"0")}</span>${esc(c.title)}</a>
          ${c.id === ch.id ? `<ul>${c.sections.map(s => `<li><a data-topic="${esc(s.id)}" href="${readingLink(mode,c,s)}" ${section?.id === s.id ? 'aria-current="location"' : ""}>${esc(s.title)}</a></li>`).join("")}</ul>` : ""}
        </div>`).join("")}</nav></details></aside>
      <article class="reader">
        <header class="reader-header"><p class="coverage"><span></span>第 ${i+1} 章${ch.pages ? ` <span class="cover-dot">·</span> ${esc(ch.pages)}` : ""}</p>
          <h1>${esc(ch.title)}</h1><p class="lead">${esc(ch.summary)}</p>
          ${modeSwitch(mode,key => readingLink(key,ch,section))}
        </header>
        ${ch.sections.map(s => sectionHtml(s,mode)).join("")}
        <nav class="turn-page" aria-label="章节翻页">
          ${prev ? `<a href="${readingLink(mode,prev)}"><small>${icon("left")} 上一章</small>${esc(prev.title)}</a>` : "<span></span>"}
          ${next ? `<a href="${readingLink(mode,next)}"><small>下一章 ${icon("arrow")}</small>${esc(next.title)}</a>` : `<a href="#/map"><small>${icon("map")} 思维导图</small>回到全书知识点</a>`}
        </nav>
      </article></div>`;
  }

  function focusAt(id) {
    requestAnimationFrame(() => {
      const target = id && document.getElementById(id);
      if (target) {
        target.focus({preventScroll:true});
        target.scrollIntoView({block:"start"});
      } else {
        main.focus({preventScroll:true});
        window.scrollTo(0,0);
      }
    });
  }

  function syncActiveNav(key) {
    document.querySelectorAll("[data-nav]").forEach(link => {
      if (link.dataset.nav === key) link.setAttribute("aria-current","page");
      else link.removeAttribute("aria-current");
    });
  }

  function render() {
    const parts = location.hash.replace(/^#\/?/, "").split("/").filter(Boolean);
    const [view = "home", second, third] = parts;
    let nav = view;
    let title = "信息论复习手册";
    let target = null;
    if (chartObserver) { chartObserver.disconnect(); chartObserver = null; }
    let chapterKey = null;
    if (!chapters.length) {
      main.innerHTML = '<section class="page-intro"><h1>章节资料尚未载入</h1><p>请确认网页与配套章节数据文件位于同一目录，再重新打开。</p></section>';
    } else if (view === "home" || view === "directory") {
      nav = "home";
      main.innerHTML = homePage();
      drawChart();
      if (view === "directory") target = "directory";
    } else if (view === "map") {
      const mode = second === "quick" ? "quick" : "learn";
      title = "章节思维导图";
      main.innerHTML = mindmap(mode);
      syncMapActions();
    } else if (view === "formulas") {
      const ch = chapters.find(c => c.id === second);
      title = "公式汇总";
      main.innerHTML = formulaPage(ch);
      if (ch) target = "formula-" + ch.id;
    } else if (view === "index" && Object.hasOwn(modes,second)) {
      nav = second; title = modes[second];
      main.innerHTML = indexPage(second);
    } else if (Object.hasOwn(modes,view) && chapters.some(c => c.id === second)) {
      const ch = chapters.find(c => c.id === second);
      const section = ch.sections.find(s => s.id === third);
      title = `${section ? section.title + " · " : ""}${ch.title} · ${modes[view]}`;
      chapterKey = view + "/" + ch.id;
      if (chapterKey !== currentChapter) main.innerHTML = reader(ch,view,section);
      else {
        main.querySelectorAll(".reader-header .mode-switch a").forEach((a,i) => a.href = readingLink(Object.keys(modes)[i],ch,section));
        main.querySelectorAll(".reader-menu [aria-current]").forEach(a => a.removeAttribute("aria-current"));
        const link = section
          ? Array.from(main.querySelectorAll("[data-topic]")).find(a => a.dataset.topic === section.id)
          : main.querySelector(".nav-chapter.active > a");
        link?.setAttribute("aria-current",section ? "location" : "page");
      }
      if (section) target = "topic-" + section.id;
    } else {
      title = "页面未找到";
      main.innerHTML = '<section class="page-intro"><h1>页面未找到</h1><p><a class="text-link" href="#/">回到首页选择章节</a></p></section>';
    }
    currentChapter = chapterKey;
    syncActiveNav(nav);
    document.title = title === "信息论复习手册" ? title : title + " | 信息论复习手册";
    focusAt(target);
  }

  document.addEventListener("click", event => {
    const branch = event.target.closest("[data-branch]");
    if (branch) {
      const id = branch.dataset.branch;
      if (closedBranches.has(id)) closedBranches.delete(id);
      else closedBranches.add(id);
      syncBranch(branch);
      syncMapActions();
    }
    const all = event.target.closest("[data-all]");
    if (all) {
      closedBranches.clear();
      if (all.dataset.all === "close") chapters.forEach(ch => closedBranches.add(ch.id));
      main.querySelectorAll("[data-branch]").forEach(syncBranch);
      syncMapActions();
    }
    const chapterLink = event.target.closest(".reader-menu a");
    if (chapterLink && window.matchMedia("(max-width: 820px)").matches) {
      chapterLink.closest("details").open = false;
    }
    const same = event.target.closest('a[href^="#/"]');
    if (same && same.hash === location.hash && !event.ctrlKey && !event.metaKey && !event.shiftKey && !event.altKey) {
      render();
    }
  });
  document.getElementById("skip").addEventListener("click",event => {
    event.preventDefault();
    main.focus();
  });
  window.addEventListener("hashchange",render);
  render();
})();
