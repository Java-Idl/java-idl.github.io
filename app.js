import { SphereEngine, normalizeSafeUrl } from "./sphere-engine.js";

let projects = [];
let tagFilter="",browse=[];
const colors={fav:"#f198ae",security:"#efb754",cloud:"#88ba9e",hardware:"#d68872",privacy:"#92afdf",crypto:"#bc9bdc",software:"#bcc881",live:"#74d2d7"};
const labels={fav:"Fav",security:"Security",cloud:"Cloud",hardware:"Hardware",privacy:"Privacy",crypto:"Crypto",software:"Software",live:"Live demo"};
function styleNode(el,p){
  if(p.profile){el.classList.add("profile");return;}
  const n=p.tags.length;
  el.style.setProperty("--strip","linear-gradient(90deg,"+p.tags.map((t,i)=>colors[t]+" "+(100*i/n)+"% "+(100*(i+1)/n)+"%").join(",")+")");
  const days=(Date.now()-Date.parse(p.lastPushedAt))/86400000;
  const score=p.lastPushedAt?Math.pow(.5,Math.max(0,days)/75):.25;
  el.activity=.86+score*.14;
  el.style.setProperty("--weight",(.15+score*1.65)+"px");
  el.title=p.text+" · "+p.tags.map(t=>labels[t]).join(" / ");
}
function step(d){
  if(!activeProject)return;
  const set=browse.length>1 && browse.includes(activeProject)?browse:projects;
  handleSelectProject(set[(set.indexOf(activeProject)+d+set.length)%set.length]);
}
function setupTags(){
  document.getElementById("prev").onclick=()=>step(-1);
  document.getElementById("next").onclick=()=>step(1);
  const bar=document.getElementById("tags");
  for(const key of ["",...Object.keys(colors)]){
    const b=document.createElement("button");b.textContent=labels[key]||"All";b.style.setProperty("--color",colors[key]||"var(--foreground)");
    b.setAttribute("aria-pressed",String(!key));
    b.onclick=()=>{tagFilter=key;for(const t of bar.children)t.setAttribute("aria-pressed",String(t===b));renderProjectList(listSearchInput.value);};
    bar.append(b);
  }
}

function applyInlineMarkdown(text) {
  return text
    .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
    .replace(/\[(.*?)\]\((.*?)\)/g, '<a href="$2" target="_blank" rel="noopener noreferrer">$1</a>');
}

function parseMarkdown(md, headingOffset = 0) {
  const lines = md.split('\n');
  let html = '';
  let inList = false;

  for (let line of lines) {
    line = line.trim();
    if (!line) {
      if (inList) { html += '</ul>\n'; inList = false; }
      continue;
    }
    if (line === '---') {
      if (inList) { html += '</ul>\n'; inList = false; }
      html += '<hr>\n';
      continue;
    }
    const headingMatch = line.match(/^(#{1,6})\s+(.*)$/);
    if (headingMatch) {
      if (inList) { html += '</ul>\n'; inList = false; }
      const level = headingMatch[1].length;
      const hLevel = Math.min(6, level + headingOffset);
      html += `<h${hLevel}>${headingMatch[2]}</h${hLevel}>\n`;
      continue;
    }
    const listMatch = line.match(/^[\-\*]\s+(.*)$/);
    if (listMatch) {
      if (!inList) { html += '<ul>\n'; inList = true; }
      html += `  <li>${applyInlineMarkdown(listMatch[1])}</li>\n`;
      continue;
    }
    if (inList) { html += '</ul>\n'; inList = false; }
    html += `<p>${applyInlineMarkdown(line)}</p>\n`;
  }
  if (inList) html += '</ul>\n';
  return html;
}

let activeProject = null; // Currently opened project in preview
let hoveredProjectId = null;
let isListOpen = false;
let isAboutOpen = false;
let timeoutId = null;
let activeFocusTrapCleanup = null;
let lastActiveElement = null;

const appEl = document.getElementById("app");
const btnListToggle = document.getElementById("btn-list-toggle");
const btnAboutToggle = document.getElementById("btn-about-toggle");

const listSheetEl = document.getElementById("list-sheet");
const listTitleEl = document.getElementById("list-title");
const listSearchInput = document.getElementById("list-search");
const btnListClose = document.getElementById("btn-list-close");
const listGridEl = document.getElementById("list-grid");
const srAnnouncerEl = document.getElementById("sr-announcer");

const previewPanelEl = document.getElementById("preview-panel");
const previewTitleEl = document.getElementById("preview-title");
const btnPreviewRetry = document.getElementById("btn-preview-retry");
const btnPreviewFullscreen = document.getElementById("btn-preview-fullscreen");
const btnPreviewOpenFull = document.getElementById("btn-preview-open-full");
const btnPreviewClose = document.getElementById("btn-preview-close");
const previewFrame = document.getElementById("preview-frame");
const previewContentWrapper = document.getElementById("preview-content-wrapper");
const previewStatusText = document.getElementById("preview-status-text");
const previewStatusBar = document.getElementById("preview-status-bar");
const projectSummaryEl = document.getElementById("project-summary");
const projectDescriptionEl = document.getElementById("project-description");
const projectTechnologiesEl = document.getElementById("project-technologies");
const projectRepositoryEl = document.getElementById("project-repository");

const aboutPanelEl = document.getElementById("about-panel");
const btnAboutClose = document.getElementById("btn-about-close");

function enableFocusTrap(container) {
  if (activeFocusTrapCleanup) activeFocusTrapCleanup();

  const selectors = 'a[href], button:not([disabled]), iframe, textarea:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])';

  const handleKeyDown = (e) => {
    if (e.key !== "Tab") return;

    const focusables = Array.from(container.querySelectorAll(selectors))
      .filter(el => el.getClientRects().length > 0);
    if (focusables.length === 0) return;

    const first = focusables[0];
    const last = focusables[focusables.length - 1];

    if (e.shiftKey) {
      if (document.activeElement === first) {
        last.focus();
        e.preventDefault();
      }
    } else {
      if (document.activeElement === last) {
        first.focus();
        e.preventDefault();
      }
    }
  };

  container.addEventListener("keydown", handleKeyDown);
  activeFocusTrapCleanup = () => {
    container.removeEventListener("keydown", handleKeyDown);
    activeFocusTrapCleanup = null;
  };
}

function disableFocusTrap() {
  if (activeFocusTrapCleanup) {
    activeFocusTrapCleanup();
  }
}

function restoreFocus() {
  if (lastActiveElement && typeof lastActiveElement.focus === "function") {
    sphere.suppressFocus=true;
    (lastActiveElement.closest(".list-sheet, .side-panel") ? btnListToggle : lastActiveElement).focus({preventScroll:true});
    sphere.suppressFocus=false;
  }
  lastActiveElement = null;
}

const connectionColor = getComputedStyle(document.documentElement)
  .getPropertyValue("--accent-subtle")
  .trim() || undefined;

let sphere = null;
const motion=document.getElementById("motion");
function showMotion(){
  const label=sphere.paused?"Play orbit":"Pause orbit";
  motion.title=label;
  motion.setAttribute("aria-label",label);
  motion.querySelector("path").setAttribute("d",sphere.paused?"M5 3L17 10L5 17Z":"M4 3H8V17H4ZM12 3H16V17H12Z");
}
function toggleOrbit(){
  if(!sphere)return;
  sphere.setPaused(!sphere.paused);
  showMotion();
}
motion.addEventListener("click",toggleOrbit);
document.addEventListener("pointerdown",e=>{
  if(sphere?.focus && !e.target.closest("a,button,input,iframe,canvas,.list-sheet,.side-panel"))sphere.setPaused(false);
});

function updateShellState() {

  appEl.classList.remove("shell--panel-open", "shell--preview-open", "shell--about-open", "shell--list-open");

  if (activeProject) {
    appEl.classList.add("shell--panel-open", "shell--preview-open");
  } else if (isAboutOpen) {
    appEl.classList.add("shell--panel-open", "shell--about-open");
  }

  if (isListOpen) {
    appEl.classList.add("shell--list-open");
  }

  btnListToggle.setAttribute("aria-pressed", isListOpen);
  btnListToggle.textContent = "LIST";
  cycleKey="";cycleTarget=null;
  btnAboutToggle.setAttribute("aria-pressed", isAboutOpen);
}

function handleSelectProject(project) {
  if (!lastActiveElement) {
    lastActiveElement = document.activeElement;
  }
  activeProject = project;
  isListOpen = false;
  isAboutOpen = false;

  previewPanelEl.classList.toggle("compact", !project.embed);
  appEl.classList.toggle("compact-open", !project.embed);
  document.getElementById("date").textContent=project.lastPushedAt ? "Pushed "+new Date(project.lastPushedAt).toLocaleDateString("en-GB",{day:"numeric",month:"short",year:"numeric",timeZone:"UTC"}) : "No push date";
  document.getElementById("domains").replaceChildren(...project.tags.map(tag=>{
    const el=document.createElement("span");el.textContent=labels[tag];el.style.color=colors[tag];return el;
  }));
  projectSummaryEl.scrollTop=0;
  projectSummaryEl.getAnimations().forEach(x=>x.cancel());
  if(!sphere.mediaQuery.matches)projectSummaryEl.animate([{opacity:.25,transform:"translateY(6px)"},{opacity:1,transform:"none"}],{duration:240});

  previewTitleEl.textContent = project.text;
  previewTitleEl.title = project.text;

  previewPanelEl.classList.remove("hidden");
  aboutPanelEl.classList.add("hidden");
  listSheetEl.classList.add("hidden");

  updateShellState();

  renderProjectDetails(project);
  sphere.setActive(project.id);

  setTimeout(() => {
    if(activeProject!==project)return;
    btnPreviewClose.focus();
    enableFocusTrap(previewPanelEl);
  }, 50);
}

function renderProjectDetails(project) {
  projectDescriptionEl.textContent = project.description;
  projectTechnologiesEl.textContent = project.technologies;
  projectTechnologiesEl.classList.toggle("hidden", !project.technologies);

  const hasPreview = project.embed && Boolean(project.safeUrl);
  projectSummaryEl.classList.toggle("project-summary--with-preview", hasPreview);
  previewContentWrapper.classList.toggle("hidden", !hasPreview);
  btnPreviewRetry.classList.toggle("hidden", !hasPreview);
  btnPreviewFullscreen.classList.toggle("hidden", !hasPreview);

  btnPreviewOpenFull.textContent = project.demo ? "OPEN DEMO" : "GITHUB REPO";
  btnPreviewOpenFull.setAttribute("aria-label", project.demo ? "Open demo in new tab" : "Open GitHub repository in new tab");
  btnPreviewOpenFull.href = project.safeUrl;

  const hasSeparateRepository = Boolean(project.repository && project.demo);
  projectRepositoryEl.classList.toggle("hidden", !hasSeparateRepository);
  if (hasSeparateRepository) projectRepositoryEl.href = project.repository;
  else projectRepositoryEl.removeAttribute("href");

  if (hasPreview) loadIframe(project.safeUrl);
  else clearPreview();
}

function clearPreview() {
  if (timeoutId) clearTimeout(timeoutId);
  timeoutId = null;
  if (previewFrame.hasAttribute("src")) previewFrame.removeAttribute("src");
}

function loadIframe(url) {
  if (timeoutId) clearTimeout(timeoutId);

  if (!url) {
    setPreviewLoadState("error", "No URL available for this project");
    btnPreviewRetry.disabled = true;
    return;
  }

  btnPreviewRetry.disabled = false;
  setPreviewLoadState("loading", "ESTABLISHING LINK...");
  previewFrame.src = url;

  timeoutId = setTimeout(() => {
    if (previewContentWrapper.classList.contains("state-loading")) {
      setPreviewLoadState("error", "Unable to load preview. Try OPEN DEMO.");
    }
  }, 6000);
}

function setPreviewLoadState(state, message = "") {
  previewContentWrapper.classList.remove("state-loading", "state-loaded", "state-error");
  previewContentWrapper.classList.add("state-" + state);
  previewStatusText.textContent = message;

  previewStatusBar.className = `status-bar ${state}`;
}

previewFrame.addEventListener("load", () => {
  if (!activeProject?.embed || !previewFrame.hasAttribute("src")) return;
  if (timeoutId) clearTimeout(timeoutId);
  setPreviewLoadState("loaded");
});

previewFrame.addEventListener("error", () => {
  if (!activeProject?.embed || !previewFrame.hasAttribute("src")) return;
  if (timeoutId) clearTimeout(timeoutId);
  setPreviewLoadState("error", "Unable to load preview. Try OPEN DEMO.");
});

async function toggleFullscreen() {
  try {
    const isFullscreen = document.fullscreenElement === previewPanelEl;
    if (isFullscreen) {
      await document.exitFullscreen();
    } else {
      await previewPanelEl.requestFullscreen();
    }
  } catch (err) {
    console.error("Fullscreen toggle failed", err);
  }
}

document.addEventListener("fullscreenchange", () => {
  const isFullscreen = document.fullscreenElement === previewPanelEl;
  btnPreviewFullscreen.setAttribute("aria-pressed", isFullscreen);
  btnPreviewFullscreen.textContent = isFullscreen ? "EXIT FULL" : "FULLSCREEN";
});

function closePreviewPanel() {
  activeProject = null;
  clearPreview();
  previewPanelEl.classList.add("hidden");

  updateShellState();
  sphere.setActive(null);
  disableFocusTrap();
  restoreFocus();
}

function openAboutPanel() {
  if (!lastActiveElement) {
    lastActiveElement = document.activeElement;
  }
  activeProject = null;
  clearPreview();
  isAboutOpen = true;
  isListOpen = false;

  aboutPanelEl.classList.remove("hidden");
  previewPanelEl.classList.add("hidden");
  listSheetEl.classList.add("hidden");

  updateShellState();
  sphere.setActive(projects.length);

  setTimeout(() => {
    if(!isAboutOpen)return;
    btnAboutClose.focus();
    enableFocusTrap(aboutPanelEl);
  }, 50);
}

function closeAboutPanel() {
  sphere.setActive(null);
  isAboutOpen = false;
  aboutPanelEl.classList.add("hidden");
  updateShellState();
  disableFocusTrap();
  restoreFocus();
}

function closeListSheet() {
  sphere.setActive(null);
  isListOpen = false;
  listSheetEl.classList.add("hidden");
  updateShellState();
  disableFocusTrap();
  restoreFocus();
}

function toggleListSheet(search=false) {
  isListOpen = !isListOpen;
  if (isListOpen) {
    if (!lastActiveElement) {
      lastActiveElement = document.activeElement;
    }
    if(activeProject){activeProject=null;clearPreview();previewPanelEl.classList.add("hidden");}
    sphere.setActive(null);
    renderProjectList(listSearchInput.value);
    isAboutOpen = false;
    aboutPanelEl.classList.add("hidden");
    listSheetEl.classList.remove("hidden");

    enableFocusTrap(listSheetEl);
    if(search){listSearchInput.focus();listSearchInput.select();}
    else (listGridEl.querySelector(".list-item")||listSearchInput).focus();
  } else {
    closeListSheet();
    return; // updateShellState already called inside closeListSheet
  }
  updateShellState();
}

function renderProjectList(filterText = "") {
  const query = filterText.trim().toLowerCase();

  const filtered = projects.filter(p => (!tagFilter || p.tags.includes(tagFilter)) && (!query ||
    [p.text, p.description, p.technologies,p.tags.map(t=>labels[t]).join(" ")].some(value => value.toLowerCase().includes(query))));
  browse=filtered;

  listGridEl.innerHTML = "";

  filtered.forEach(project => {
    const li = document.createElement("li");
    const button = document.createElement("button");
    button.type = "button";
    button.className = "list-item";
    if (activeProject && activeProject.id === project.id) {
      button.classList.add("is-active");
      button.setAttribute("aria-pressed", "true");
    }

    styleNode(button,project);
    button.title = project.text;
    button.setAttribute("aria-label", `Open ${project.text}`);

    const spanText = document.createElement("span");
    spanText.className = "list-item-text";
    spanText.textContent = project.text;

    const spanArrow = document.createElement("span");
    spanArrow.className = "list-item-arrow";
    spanArrow.setAttribute("aria-hidden", "true");
    spanArrow.textContent = "OPEN ›";

    button.appendChild(spanText);
    button.appendChild(spanArrow);

    button.addEventListener("click", () => {
      handleSelectProject(project);
    });

    button.addEventListener("focus",()=>{
      hoveredProjectId=null;
      listGridEl.querySelector(".search-match")?.classList.remove("search-match");
      if(isListOpen) sphere.setActive(project.id);
    });
    button.addEventListener("pointermove", () => {
      if(hoveredProjectId===project.id)return;
      hoveredProjectId = project.id;
      if (!activeProject) {
        sphere.setActive(project.id);
      }
    });

    button.addEventListener("mouseleave", () => {
      hoveredProjectId = null;
      if(!isListOpen || activeProject)return;
      const selected=listGridEl.querySelector(".list-item:focus, .search-match");
      const index=Array.from(listGridEl.querySelectorAll(".list-item")).indexOf(selected);
      if(index>=0)sphere.setActive(browse[index].id);
    });

    li.appendChild(button);
    listGridEl.appendChild(li);
  });

  if (filtered.length === 0) {
    const liEmpty = document.createElement("li");
    liEmpty.className = "list-empty";
    liEmpty.setAttribute("role", "status");
    liEmpty.textContent = "NO MATCHING PROJECTS";
    listGridEl.appendChild(liEmpty);
  }

  listTitleEl.textContent = `PROJECTS / ${filtered.length}`;
  srAnnouncerEl.textContent = query
    ? `${filtered.length} project${filtered.length !== 1 ? "s" : ""} matching "${filterText}"`
    : `${filtered.length} projects`;

  if(sphere && isListOpen){
    const first=(query || tagFilter) && filtered[0];
    if(first)listGridEl.querySelector(".list-item").classList.add("search-match");
    sphere.setActive(first?first.id:null);
    listGridEl.scrollTop=0;
  }
}

btnListToggle.addEventListener("click", ()=>toggleListSheet());
btnListClose.addEventListener("click", closeListSheet);

btnAboutToggle.addEventListener("click", () => {
  if (isAboutOpen) {
    closeAboutPanel();
  } else {
    openAboutPanel();
  }
});
btnAboutClose.addEventListener("click", closeAboutPanel);

btnPreviewClose.addEventListener("click", closePreviewPanel);
btnPreviewRetry.addEventListener("click", () => {
  if (activeProject?.embed) loadIframe(activeProject.safeUrl);
});
btnPreviewFullscreen.addEventListener("click", toggleFullscreen);

listSearchInput.addEventListener("input", (e) => {
  cycleKey="";cycleTarget=null;
  renderProjectList(e.target.value);
});

let cycleKey="",cycleTarget=null;
function jumpToMatch(letter){
  const candidates=isListOpen?browse:projects;
  const matches=candidates.filter(p=>p.text.toLowerCase().includes(letter));
  matches.sort((a,b)=>Number(b.text.toLowerCase().startsWith(letter))-Number(a.text.toLowerCase().startsWith(letter)));
  const i=cycleKey===letter?matches.indexOf(cycleTarget):-1;
  cycleKey=letter;
  cycleTarget=matches.length?matches[(i+1)%matches.length]:null;
  if(!cycleTarget){srAnnouncerEl.textContent="No project for "+letter;return;}
  const item=isListOpen?listGridEl.querySelectorAll(".list-item")[browse.indexOf(cycleTarget)]:sphere.points[cycleTarget.id].element;
  item.focus({preventScroll:!isListOpen});
  sphere.setActive(cycleTarget.id);
  srAnnouncerEl.textContent=cycleTarget.text+" · "+(matches.indexOf(cycleTarget)+1)+" of "+matches.length;
}

function navigatePortfolio(e){
  if(!sphere || e.altKey || e.metaKey || e.ctrlKey || e.isComposing)return;
  let key=e.key;
  if(!e.target.matches("input,textarea,[contenteditable=true]")){
    if(e.shiftKey && key.toLowerCase()==="l"){
      e.preventDefault();if(!e.repeat)toggleListSheet();return;
    }
    if(!isAboutOpen && !activeProject && /^[a-z0-9]$/i.test(key)){
      e.preventDefault();if(!e.repeat)jumpToMatch(key.toLowerCase());return;
    }
    cycleKey="";cycleTarget=null;
    if(key==="[" || key==="]"){
      e.preventDefault();
      if(activeProject){step(key==="]"?1:-1);return;}
      key=key==="]"?"ArrowRight":"ArrowLeft";
    }
  }
  const arrows=["ArrowLeft","ArrowRight","ArrowUp","ArrowDown"];
  if(isListOpen){
    const items=Array.from(listGridEl.querySelectorAll(".list-item"));
    const i=items.indexOf(e.target);
    if(key==="/" && e.target!==listSearchInput){e.preventDefault();listSearchInput.focus();listSearchInput.select();return;}
    if(e.target===listSearchInput){
      if(!items.length)return;
      if(key==="Enter"){e.preventDefault();items[0].click();}
      if(key==="ArrowDown"||key==="ArrowUp"){e.preventDefault();items[key==="ArrowDown"?0:items.length-1].focus();}
      return;
    }
    if(!arrows.includes(key)&&key!=="Home"&&key!=="End")return;
    e.preventDefault();
    if(e.target.closest("#tags")){
      const filters=Array.from(document.querySelectorAll("#tags button"));
      const j=filters.indexOf(e.target);
      if(key==="ArrowDown")items[0]?.focus();
      else if(key==="ArrowUp")listSearchInput.focus();
      else filters[key==="Home"?0:key==="End"?filters.length-1:(j+(key==="ArrowRight"?1:-1)+filters.length)%filters.length].focus();
      return;
    }
    if(i<0){items[0]?.focus();return;}
    const cols=getComputedStyle(listGridEl).gridTemplateColumns.split(" ").length;
    const n=items.length;
    if(key==="ArrowUp" && i<cols){listSearchInput.focus();return;}
    const next={Home:0,End:n-1,ArrowLeft:(i+n-1)%n,ArrowRight:(i+1)%n,ArrowUp:i-cols,ArrowDown:Math.min(i+cols,n-1)};
    items[next[key]].focus();
    return;
  }
  if(activeProject || isAboutOpen || e.target.matches("input,textarea"))return;
  if(arrows.includes(key)||key==="Home"||key==="End"){
    e.preventDefault();
    const nodes=Array.from(document.querySelectorAll(".node-link"));
    const i=nodes.indexOf(e.target);
    const backwards=key==="ArrowUp"||key==="ArrowLeft";
    const idx=key==="Home"?0:key==="End"?nodes.length-1:i<0?(backwards?nodes.length-1:0):(i+(backwards?-1:1)+nodes.length)%nodes.length;
    nodes[idx].focus({preventScroll:true});
  }
}
window.addEventListener("keydown",navigatePortfolio);

window.addEventListener("keydown", (e) => {
  if(e.defaultPrevented||e.metaKey||e.ctrlKey||e.altKey)return;
  const isInput =
    e.target instanceof HTMLElement &&
    (e.target.tagName === "INPUT" || e.target.tagName === "TEXTAREA");

  if(!isInput && activeProject && ["ArrowRight","ArrowLeft"].includes(e.key)){e.preventDefault();step(e.key==="ArrowRight"?1:-1);}
  if(!isInput && e.key==="/" && !isListOpen){e.preventDefault();toggleListSheet(true);}
  if(!isInput && e.code==="Space"){e.preventDefault();if(!e.repeat)toggleOrbit();}
  if (e.key === "Escape") {
    if (isListOpen) {
      toggleListSheet();
    } else if (activeProject) {
      closePreviewPanel();
    } else if (isAboutOpen) {
      closeAboutPanel();
    }
  }

  if (!isInput && (e.key === "q" || e.key === "Q" || e.key === "x" || e.key === "X")) {
    if (activeProject) {
      closePreviewPanel();
    } else if (isAboutOpen) {
      closeAboutPanel();
    }
  }
});

Promise.all([
  JSON.parse(document.getElementById("project-data").textContent),
  fetch("pub/about.md").then((res) => res.text()),
])
  .then(([projectsData, aboutMd]) => {

    projects = projectsData.map((p, i) => ({
      id: i,
      tags:p.tags,lastPushedAt:p.lastPushedAt,
      text: p.text,
      url: p.url,
      importance: p.importance || "medium",
      safeUrl: normalizeSafeUrl(p.url),
      description: p.description || "",
      technologies: p.technologies || "",
      repository: normalizeSafeUrl(p.repository),
      demo: Boolean(p.demo),
      embed: Boolean(p.demo && p.embed),
    }));

    const aboutMarkdownEl = document.querySelector(".about-markdown");
    if (aboutMarkdownEl) {
      aboutMarkdownEl.innerHTML = parseMarkdown(aboutMd, 1); // offset headings: h2→h3, h3→h4 to avoid clash with panel <h2> title
    }

    sphere = new SphereEngine({
      canvas: document.getElementById("scene-canvas"),
      sceneEl: document.getElementById("scene-container"),
      projects: [...projects,{id:projects.length,text:"About Me",importance:"medium",profile:true}],
      decorate:styleNode,onMotion:showMotion,
      connectionColor: connectionColor,
      onSelect: (point) => {
        if(point.id===projects.length){openAboutPanel();return;}
        handleSelectProject(projects[point.id]);
      },
    });

    showMotion();
    sphere.mediaQuery.addEventListener("change", ev=>{sphere.setPaused(ev.matches);showMotion();});
    setupTags();
    updateShellState();
  })
  .catch((err) => {
    console.error("Failed to initialize showcase:", err);

    const initErrorEl = document.getElementById("init-error");
    if (initErrorEl) initErrorEl.classList.remove("hidden");
    const btnInitRetry = document.getElementById("btn-init-retry");
    if (btnInitRetry) btnInitRetry.addEventListener("click", () => window.location.reload());
  });
