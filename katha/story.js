(() => {
  "use strict";
  const S = window.KATHA_SESSIONS || [];
  const n = S.length;
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
  const esc = value => String(value ?? "").replace(/[&<>"']/g, c => ({
    "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;"
  }[c]));
  const dateLabel = value => {
    const date = new Date(`${value}T12:00:00`);
    return Number.isNaN(date.getTime()) ? esc(value) :
      date.toLocaleDateString("en-GB", {day:"numeric", month:"long", year:"numeric"});
  };
  const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
  const setText = (id, value) => { const node = document.getElementById(id); if (node) node.textContent = value; };

  // Multilingual Katha wordmark. CSS animation is deliberately used rather than a raster GIF.
  const wordmark = [
    ["KATHA","Latin"], ["कथा","Devanagari"], ["কথা","Bengali"],
    ["கதை","Tamil"], ["物語","Japanese"], ["이야기","Korean"], ["حكاية","Arabic"]
  ];
  let wordIndex = 0;
  const morphWord = $("#morphWord");
  if (morphWord) {
    morphWord.textContent = wordmark[0][0];
    window.setInterval(() => {
      if (document.hidden || reduceMotion) return;
      wordIndex = (wordIndex + 1) % wordmark.length;
      morphWord.style.animation = "none";
      void morphWord.offsetWidth;
      morphWord.textContent = wordmark[wordIndex][0];
      morphWord.lang = ({Latin:"en",Devanagari:"hi",Bengali:"bn",Tamil:"ta",Japanese:"ja",Korean:"ko",Arabic:"ar"})[wordmark[wordIndex][1]];
      morphWord.style.animation = "";
    }, 1750);
  }

  // Paper / Night appearance toggle; remembers the setting locally.
  const themeToggle = $("#themeToggle");
  const themeLabel = $("#themeLabel");
  let theme = "night";
  try { theme = localStorage.getItem("katha-theme") || "night"; } catch (_) {}
  document.documentElement.dataset.theme = theme;
  function paintTheme() {
    const isNight = document.documentElement.dataset.theme === "night";
    if (themeLabel) themeLabel.textContent = isNight ? "NIGHT" : "PAPER";
    if (themeToggle) themeToggle.setAttribute("aria-label", `Switch to ${isNight ? "paper" : "night"} theme`);
    const meta = $('meta[name="theme-color"]');
    if (meta) meta.content = isNight ? "#101916" : "#f2eee5";
  }
  paintTheme();
  themeToggle?.addEventListener("click", () => {
    document.documentElement.dataset.theme = document.documentElement.dataset.theme === "night" ? "paper" : "night";
    try { localStorage.setItem("katha-theme", document.documentElement.dataset.theme); } catch (_) {}
    paintTheme();
  });

  // Mobile navigation.
  const menuToggle = $("#menuToggle");
  const mainNav = $(".main-nav");
  menuToggle?.addEventListener("click", () => {
    const open = mainNav.classList.toggle("open");
    menuToggle.setAttribute("aria-expanded", String(open));
    menuToggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
  });
  $$(".main-nav a").forEach(a => a.addEventListener("click", () => {
    mainNav.classList.remove("open");
    menuToggle?.setAttribute("aria-expanded", "false");
  }));

  // Reading progress.
  const bar = $("#bar");
  function updateProgress() {
    const max = document.documentElement.scrollHeight - window.innerHeight;
    if (bar) bar.style.width = `${max > 0 ? (window.scrollY / max) * 100 : 0}%`;
  }
  window.addEventListener("scroll", updateProgress, {passive:true});
  updateProgress();

  // Render narrative cards from one editable data file.
  const stepsEl = $("#steps");
  if (!n) {
    stepsEl.innerHTML = '<section class="step on"><div class="inner"><h2>No stories have been added yet.</h2><p>Add sessions in data.js to begin the journey.</p></div></section>';
    return;
  }
  const countries = [...new Set(S.map(s => s.country))];
  const themes = [...new Set(S.map(s => s.theme))];
  setText("countryCount", String(countries.length).padStart(2,"0"));
  setText("storyCount", String(S.length).padStart(2,"0"));
  setText("sessionCount", String(new Set(S.map(s => s.session || s.date)).size).padStart(2,"0"));
  setText("mapCounter", `00 / ${String(n).padStart(2,"0")}`);

  stepsEl.innerHTML = `
    <section class="step" data-i="-1"><div class="inner">
      <p class="kicker">Katha · ${n} stories in this collection</p>
      <h1>A thread begins<br><em>with a voice.</em></h1>
      <p>Each gathering brings a new storyteller to the circle. Scroll to follow the thread from one country to another.</p>
      <p class="scroll">SCROLL TO BEGIN ↓</p>
    </div></section>
    ${S.map((s,i) => `
      <section class="step" data-i="${i}">
        <div class="inner">
          <p class="kicker">SESSION ${String(i+1).padStart(2,"0")} / ${String(n).padStart(2,"0")} · ${esc(s.region || "AROUND THE WORLD")}</p>
          <h2>${esc(s.flag || "✳")} ${esc(s.country)}:<br><em>${esc(s.title)}</em></h2>
          <p class="meta">${dateLabel(s.date)} · ${esc(s.theme)}</p>
          <p>${esc(s.tale)}</p>
          <blockquote>“${esc(s.quote)}”</blockquote>
          <div class="story-byline"><span class="story-avatar">${esc((s.teller || "K").trim().charAt(0).toUpperCase())}</span><div><strong>${esc(s.teller)}</strong><span>${esc(s.embassy)}</span></div></div>
          <p class="knot">THREAD KNOT ${String(i+1).padStart(2,"0")} · ${esc(s.knot)}</p>
        </div>
      </section>`).join("")}
    <section class="step" data-i="${n}"><div class="inner">
      <p class="kicker">THE THREAD SO FAR</p>
      <h2>${countries.length} countries.<br><em>${n} stories. One world.</em></h2>
      <p>The next knot is waiting. Bring a story from your country to the circle and help the thread travel further.</p>
      <p class="scroll"><a href="#join">ADD YOUR STORY ↗</a></p>
    </div></section>`;
  const stepEls = $$(".step", stepsEl);

  // Session filters and cards.
  const countryFilter = $("#countryFilter"), themeFilter = $("#themeFilter");
  const storyGrid = $("#storyGrid"), resultCount = $("#resultCount"), emptyState = $("#emptyState");
  countries.forEach(country => countryFilter.add(new Option(country,country)));
  themes.forEach(themeName => themeFilter.add(new Option(themeName,themeName)));
  const cardMarkup = S.map((s,i) => `
    <article class="archive-card" data-country="${esc(s.country)}" data-theme="${esc(s.theme)}">
      <div class="archive-image" style="background-image:linear-gradient(0deg,#10191666,transparent 60%),url('${esc(s.image)}')"></div>
      <div class="archive-body"><span class="archive-meta">${esc(s.flag || "")} ${esc(s.country)} · STORY ${String(i+1).padStart(2,"0")}</span>
      <h3>${esc(s.title)}</h3><p>${esc(s.summary || s.tale)}</p>
      <a href="#journey" data-story-index="${i}">FOLLOW THIS STORY ↗</a></div>
    </article>`).join("");
  storyGrid.innerHTML = cardMarkup;
  function filterCards() {
    const country = countryFilter.value, themeName = themeFilter.value;
    let count = 0;
    $$(".archive-card",storyGrid).forEach(card => {
      const visible = (country === "all" || card.dataset.country === country) &&
                      (themeName === "all" || card.dataset.theme === themeName);
      card.hidden = !visible;
      if (visible) count++;
    });
    resultCount.textContent = `${String(count).padStart(2,"0")} ${count === 1 ? "STORY" : "STORIES"}`;
    emptyState.hidden = count !== 0;
  }
  countryFilter.addEventListener("change",filterCards);
  themeFilter.addEventListener("change",filterCards);
  storyGrid.addEventListener("click",event => {
    const link = event.target.closest("[data-story-index]");
    if (link) {
      const index = Number(link.dataset.storyIndex);
      stepEls[index+1]?.scrollIntoView({behavior:reduceMotion?"auto":"smooth",block:"center"});
    }
  });
  filterCards();

  // Scroll-linked interactive world map. It fails gracefully if external map data is blocked.
  const svgEl = $("#map"), hud = $("#hud"), dots = $("#dots");
  const VW=960,VH=540;
  let go = () => {};
  function buildFallbackMap(message) {
    svgEl.innerHTML = `<defs><radialGradient id="globe"><stop stop-color="#496252" stop-opacity=".35"/><stop offset="1" stop-color="#101916" stop-opacity="0"/></radialGradient></defs>
      <ellipse cx="480" cy="260" rx="390" ry="205" fill="url(#globe)" stroke="var(--line)"/>
      <path d="M110 245 Q210 110 345 180 T550 150 T830 235 M160 300 Q310 420 480 330 T820 315" fill="none" stroke="var(--line)" stroke-width="2" stroke-dasharray="5 8"/>`;
    countries.forEach((country,i) => {
      const x=145+(i%5)*165, y=205+Math.floor(i/5)*105;
      const circle=document.createElementNS("http://www.w3.org/2000/svg","circle");
      circle.setAttribute("cx",x);circle.setAttribute("cy",y);circle.setAttribute("r","5");circle.setAttribute("fill","var(--accent)");svgEl.append(circle);
      const text=document.createElementNS("http://www.w3.org/2000/svg","text");
      text.setAttribute("x",x+11);text.setAttribute("y",y+4);text.setAttribute("fill","var(--ink)");text.setAttribute("font-size","13");text.textContent=country;svgEl.append(text);
    });
    hud.innerHTML = `<strong>Map preview</strong><span>${esc(message || "The story points are shown schematically.")}</span>`;
    dots.innerHTML="";
  }

  async function initMap() {
    if (!window.d3 || !window.topojson) {
      buildFallbackMap("Map libraries could not load. The story still works.");
      return;
    }
    try {
      const world = await d3.json("https://cdn.jsdelivr.net/npm/world-atlas@2/countries-110m.json");
      const features = topojson.feature(world,world.objects.countries).features;
      const byName = new Map(features.map(f => [f.properties.name,f]));
      const indexByCountry = new Map(S.map((s,i) => [s.mapName || s.country,i]));
      const svg=d3.select(svgEl).attr("viewBox",`0 0 ${VW} ${VH}`).classed("intro",true);
      const projection=d3.geoNaturalEarth1().fitSize([VW,VH],{type:"Sphere"});
      const path=d3.geoPath(projection), group=svg.append("g");
      group.append("path").attr("class","sphere").attr("d",path({type:"Sphere"}));
      const land=group.append("g").selectAll("path").data(features).join("path").attr("class","land").attr("d",path);
      const thread=group.append("path").attr("class","thread");
      const pins=group.append("g").selectAll("g").data(S).join("g").attr("class","pin future");
      pins.append("circle");pins.append("text").text(d=>d.country);
      const head=group.append("circle").attr("class","head");
      let transform=[0,0,1],progress=0,current=-2;
      const pointFor=s=>s.lonlat || [0,0];
      function target(i) {
        if(i<0 || i>=n)return [0,0,1];
        const s=S[i], feature=byName.get(s.mapName || s.country);
        let bounds;
        if(feature) bounds=path.bounds(feature);
        else {const [x,y]=projection(pointFor(s));bounds=[[x-20,y-20],[x+20,y+20]];}
        const [[x0,y0],[x1,y1]]=bounds;
        const scale=Math.min(5,0.50/Math.max((x1-x0)/VW,(y1-y0)/VH));
        return [VW/2-scale*(x0+x1)/2,VH/2-scale*(y0+y1)/2,scale];
      }
      function draw() {
        const k=transform[2];
        group.attr("transform",`translate(${transform[0]},${transform[1]}) scale(${k})`);
        pins.attr("transform",d=>`translate(${projection(pointFor(d))})`);
        pins.select("circle").attr("r",5/k).attr("stroke-width",1.5/k);
        pins.select("text").attr("x",9/k).attr("y",4/k).attr("font-size",12/k).attr("stroke-width",3/k);
        const a=clamp(Math.floor(progress),0,n-1),b=Math.min(a+1,n-1),f=progress-a;
        const pts=S.slice(0,a+1).map(pointFor);
        if(b!==a&&f>0)pts.push(d3.geoInterpolate(pointFor(S[a]),pointFor(S[b]))(f));
        thread.attr("d",pts.length>1?path({type:"LineString",coordinates:pts}):null)
          .attr("stroke-width",2.2/k).attr("stroke-dasharray",`${7/k} ${6/k}`);
        const p=pts[pts.length-1] || pointFor(S[0]);
        head.attr("transform",`translate(${projection(p)})`).attr("r",7/k).attr("stroke-width",2/k);
      }
      go = i => {
        if(i===current)return;current=i;
        const fromT=transform.slice(),toT=target(i),fromP=progress,toP=clamp(i,0,n-1);
        svg.interrupt("camera");
        svg.transition("camera").duration(reduceMotion?0:1450).ease(d3.easeCubicInOut)
          .tween("move",()=>t=>{
            transform=fromT.map((v,j)=>v+(toT[j]-v)*t);
            progress=fromP+(toP-fromP)*t;draw();
          });
        svg.classed("intro",i<0);
        land.attr("class",d=>{
          const j=indexByCountry.get(d.properties.name);
          return "land"+(j!==undefined&&j<=i?(j===i?" active":" seen"):"");
        });
        pins.classed("future",(d,j)=>j>i);
        const visited=S.slice(0,clamp(i+1,0,n));
        if(hud)hud.innerHTML=i<0?`<strong>The thread is waiting.</strong><span>Scroll to begin the journey.</span>`:
          `<strong>${i<n?`${esc(S[i].country)} · story ${i+1} of ${n}`:"The thread so far"}</strong><span>${visited.map(s=>esc(s.knot)).join(" · ")}</span>`;
        setText("mapCounter",`${String(clamp(i+1,0,n)).padStart(2,"0")} / ${String(n).padStart(2,"0")}`);
        $$("#dots button").forEach((button,j)=>button.classList.toggle("on",j===i));
      };
      dots.innerHTML=S.map((s,i)=>`<button type="button" aria-label="Jump to ${esc(s.country)}" title="${esc(s.country)}"></button>`).join("");
      $$("#dots button").forEach((button,i)=>button.addEventListener("click",()=>stepEls[i+1]?.scrollIntoView({behavior:reduceMotion?"auto":"smooth",block:"center"})));
      draw();go(-1);
    } catch(error) {
      console.warn("Katha map loaded in fallback mode:",error);
      buildFallbackMap("The live map data could not be reached. The narrative remains available.");
    }
  }

  const observer=new IntersectionObserver(entries=>{
    entries.forEach(entry=>{
      if(entry.isIntersecting){
        stepEls.forEach(step=>step.classList.toggle("on",step===entry.target));
        go(Number(entry.target.dataset.i));
      }
    });
  },{rootMargin:"-42% 0px -42% 0px"});
  stepEls.forEach(step=>observer.observe(step));
  initMap();
})();