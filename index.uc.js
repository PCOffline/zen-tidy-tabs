// ==UserScript==
// @name           Zen Tidy Tabs
// @description    Arc-style AI tab tidying integrated into Zen's native sidebar.
//                 A hover-reveal "Tidy" control clusters the open tabs via an
//                 LLM (OpenRouter) into native Zen tab groups. Right-click a
//                 group label to rename / recolor it; left-click renames inline.
// @author         PCOffline
// @version        0.5.0
// @include        main
// ==/UserScript==
"use strict";(()=>{var r={debug:!1,prefs:{apiKey:"zen-tidy-tabs.apikey",model:"zen-tidy-tabs.model",labelStyle:"zen-tidy-tabs.labelstyle",urlMode:"zen-tidy-tabs.urlmode"},api:{endpoint:"https://openrouter.ai/api/v1/chat/completions",defaultModel:"openai/gpt-4o-mini",maxTokens:2048,maxTokensCeiling:8192,tokensPerTab:24,tokensBuffer:256,temperature:0,seed:7,timeoutMs:9e4,errorBodyMaxChars:300,outputPreviewMaxChars:200,referer:"https://github.com/PCOffline/zen-tidy-tabs",title:"Zen Tidy Tabs"},ui:{controlId:"zen-tidy-tabs-button",styleId:"zen-tidy-tabs-style",overlayId:"zen-tidy-tabs-overlay",notificationValue:"zen-tidy-tabs-msg",label:"🧹 Tidy",busyLabel:"↻ Tidying…",tooltip:"Tidy tabs with AI",clearButtonClass:"zen-workspace-close-unpinned-tabs-button",editingLabelClass:"zen-tidy-tabs-inline-editing",editingRootClass:"zen-tidy-tabs-editing",inlineInputClass:"zen-tidy-tabs-inline-input"},panel:{hideSaveAndClose:!0,overrideUngroup:!0,ids:{saveAndClose:"tabGroupEditor_saveAndCloseGroup",ungroup:"tabGroupEditor_ungroupTabs"}},grouping:{colors:["blue","red","yellow","green","pink","purple","cyan","orange","gray"],minTabs:3,minGroups:2,maxGroups:8,targetTabsPerGroup:3},snapshot:{titleMax:160,urlMax:120},timing:{emptyCheckDelayMs:80,emptyCheckIntervalMs:150,emptyCheckMaxTries:6,emptyWatcherDebounceMs:500,notifyDurationMs:6e3,mountRetryMs:250,mountMaxAttempts:40}};var T=e=>{let t=`[Zen Tidy Tabs] [${e}]`;return{info:(...o)=>console.info(t,...o),warn:(...o)=>console.warn(t,...o),error:(...o)=>console.error(t,...o),debug:(...o)=>{r.debug&&console.debug(t,...o)}}},l={init:T("Initialization"),config:T("Config"),dom:T("DOM"),styles:T("Styles"),ai:T("AI"),groups:T("Groups"),tidy:T("Tidy"),user:T("User Interaction"),diagnose:T("Diagnostics")};var je=()=>{if(typeof window<"u"&&window.gBrowser)return window;try{let e=Services.wm.getMostRecentWindow("navigator:browser");return e?.gBrowser?e:null}catch(e){return l.init.error("Could not resolve a browser window via Services.wm; gBrowser is unavailable.",e),null}},A=je();if(!A){let e="No window with gBrowser found. Use the Browser Console (Ctrl+Shift+J) with devtools.chrome.enabled = true.";throw l.init.error(`Startup aborted: ${e}`),new Error(e)}var h=A,c=A.document,f=A.gBrowser;var x=e=>(e?.getAttribute("label")||e?.label||"").trim(),te=e=>e.color??e.getAttribute("color")??"",F=e=>[...e.tabs??e.querySelectorAll("tab, .tabbrowser-tab")],M=(e,t)=>{e.label=t,e.setAttribute("label",t)},oe=(e,t)=>{e.color=t,e.setAttribute("color",t)},j=()=>h.gZenWorkspaces?.activeWorkspaceElement??c.querySelector("zen-workspace[active]")??f.selectedTab?.closest(".zen-workspace-tabs-section")??c.querySelector("zen-workspace"),k=()=>f.selectedTab?.closest(".zen-workspace-tabs-section")??c.querySelector(".zen-workspace-tabs-section[active]")??c.querySelector(".zen-workspace-tabs-section"),I=e=>[...e.querySelectorAll("tab-group, tab, .tabbrowser-tab")].find(t=>t.matches("tab-group, .tab-group")||!(t.pinned||t.hasAttribute("zen-essential")))??null,ne="toolbarbutton, button, label, span, hbox, vbox, toolbaritem, div, image, [label], [tooltiptext]",De=(e,t)=>{try{return getComputedStyle(e,t).content??""}catch{return""}},$=e=>{let t=o=>(o??"").trim().toLowerCase()==="clear";return t(e.getAttribute("label"))||t(e.textContent)||e.children.length===0&&["::before","::after"].some(o=>/clear/i.test(De(e,o)))},re=e=>[...e.querySelectorAll(ne)].filter($),O=()=>{for(let e of[j(),k(),c])for(let t of e?.querySelectorAll(ne)??[])if($(t))return t;return null},E=e=>{if(!e)return"null";let t=e.id?`#${e.id}`:"",o=e.classList[0]?`.${e.classList[0]}`:"";return e.tagName.toLowerCase()+t+o};var Ue=12,We=8,D=e=>{let t=[];for(let o=e;o&&t.length<We;)t.unshift(E(o)),o=o.parentElement;return t.join(" > ")},U=()=>{let e=k(),t=re(c);l.diagnose.info({addTabGroup:typeof f.addTabGroup,openTabs:f.tabs.length,selectedTab:D(f.selectedTab),activeSection:E(e),sectionChildren:[...e?.children??[]].map(E),firstNormalNode:E(e&&I(e)),clearControl:E(O()),clearCandidates:t.slice(0,Ue).map(D),newTabButton:D(c.querySelector("#tabs-newtab-button, [command='cmd_newNavigatorTab'], .tabs-newtab-button, #vertical-tabs-newtab-button"))})};var se=[],y=e=>{se.push(e)},Ke=()=>{for(let e of se.splice(0).reverse())try{e()}catch(t){l.init.warn("A teardown step failed; continuing.",t)}},ie=()=>{h.__zenTidyTabsTeardown?.(),h.__zenTidyTabsTeardown=Ke};var ae=(e,t)=>{let o=new Set(t),n=e.filter(i=>!o.has(i)),s=0;return()=>n.shift()??e[s++%e.length]??e[0]};var qe="Other",W=e=>e.trim().toLowerCase(),Ye=e=>{let t=[e,e.match(/\{[\s\S]*\}/)?.[0]];for(let n of t)try{return JSON.parse(n??"")}catch{}let o=e.slice(0,r.api.outputPreviewMaxChars);throw new Error(`Could not parse model output: ${o}`)},le=(e,t)=>{let o=Ye(e),n=Array.isArray(o?.groups)?o.groups:[],s=new Map(t.entries()),i=b=>{let N=typeof b=="string"?Number(b):b,ee=s.get(N);return ee!==void 0&&s.delete(N)?[ee]:[]},p=n.map(b=>({name:String(b?.name??"").trim()||"Group",tabs:(Array.isArray(b?.tabs)?b.tabs:[]).flatMap(i)})).filter(b=>b.tabs.length>0),a=p.filter(b=>b.tabs.length>1).length,d=[],m=[];for(let b of p)b.tabs.length>1||a-- >0?d.push(b):m.push(...b.tabs);return m.push(...s.values()),m.length>0&&(l.ai.debug(`Folding ${m.length} leftover tab(s) into "Other".`),d.push({name:qe,tabs:m})),d};var Je=["detailed","compact","minimal"],Xe=["filled","text"],R=(e,t="")=>{try{return Services.prefs.getStringPref(e,t)}catch{return t}},P=(e,t)=>{try{Services.prefs.setStringPref(e,t)}catch(o){l.config.error(`Failed to save preference "${e}".`,o)}},ce=(e,t)=>e.find(o=>o===t)??e[0],v={apiKey:()=>R(r.prefs.apiKey),model:()=>R(r.prefs.model,r.api.defaultModel),labelStyle:()=>ce(Xe,R(r.prefs.labelStyle)),urlMode:()=>ce(Je,R(r.prefs.urlMode)),save(e){P(r.prefs.apiKey,e.apiKey),P(r.prefs.model,e.model),P(r.prefs.labelStyle,e.labelStyle),P(r.prefs.urlMode,e.urlMode)}};var pe=(e,t)=>!e||t==="minimal"?"":t==="compact"?URL.parse(e)?.hostname??"":e.replace(/[?#].*$/s,"").slice(0,r.snapshot.urlMax);var Ve=e=>!(e.pinned||e.hidden||e.closing||e.hasAttribute("zen-empty-tab")||e.hasAttribute("zen-glance-tab")),Qe=e=>{let t=h.gZenWorkspaces?.activeWorkspace,o=e.getAttribute("zen-workspace-id");return!t||!o||o===t},B=({includeGrouped:e=!0}={})=>f.tabs.filter(t=>Ve(t)&&Qe(t)&&(e||!t.group)),_=e=>!e.closing&&e.isConnected&&f.tabs.includes(e),de=e=>{let t=v.urlMode();return e.map((o,n)=>{let s=(o.label??"").slice(0,r.snapshot.titleMax),i=pe(o.linkedBrowser?.currentURI?.spec??"",t),p=x(o.group);return{i:n,title:s,...i&&{url:i},...p&&{group:p}}})};var ue=e=>F(e).some(_),me=e=>{for(let t of e)try{f.ungroupTab(t)}catch(o){l.groups.warn("Failed to detach a tab from its group.",o)}},be=e=>{try{f.removeTabGroup(e)}catch(t){l.groups.debug("removeTabGroup failed; removing the element.",t)}e.isConnected&&e.remove()},K=e=>{let t=F(e).filter(_);return me(t),ue(e)||be(e),t.filter(o=>o.group!==e).length},et=(e,t,o)=>{try{M(e,t),oe(e,o)}catch(n){l.groups.debug(`Could not label the new group "${t}".`,n)}},tt=(e,t,o)=>{me(t.filter(s=>s.group));let n=[{label:e,color:o,insertBefore:t[0]},{label:e,color:o},{label:e,color:o,isUserTriggered:!0}];for(let s of n)try{let i=f.addTabGroup(t,s);if(i)return et(i,e,o),!0}catch(i){l.groups.debug(`addTabGroup attempt failed for "${e}".`,i)}return l.groups.error(`Could not create "${e}" (${t.length} tab(s)).`),!1},ot=(e,t)=>{if(t.length!==0)try{e.addTabs(t)}catch(o){l.groups.warn(`Could not add tabs to "${x(e)}".`,o)}},nt=e=>{let t=new Map;for(let{group:o}of e){let n=W(x(o));o&&n&&!t.has(n)&&t.set(n,o)}return t},ge=e=>{if(typeof f.addTabGroup!="function")throw new Error("gBrowser.addTabGroup is unavailable in this Zen build.");let t=e.map(({name:a,tabs:d})=>({name:a,key:W(a),tabs:d.filter(_)})).filter(a=>a.tabs.length>0),o=nt(t.flatMap(a=>a.tabs)),n=new Set(t.map(a=>a.key)),s=new Map;for(let[a,d]of o)n.has(a)?s.set(a,d):(M(d,""),K(d));let i=ae(r.grouping.colors,[...s.values()].map(te)),p={realized:0,failed:0};for(let{name:a,key:d,tabs:m}of t){let b=s.get(d);b?(ot(b,m.filter(N=>N.group!==b)),p.realized++):tt(a,m,i())?p.realized++:p.failed++}return p},fe=()=>{let e=k()??c;for(let t of e.querySelectorAll("tab-group")){let o=t.querySelector(`.${r.ui.editingLabelClass}`);!ue(t)&&!o&&be(t)}},ye=()=>{let{emptyCheckDelayMs:e,emptyCheckIntervalMs:t,emptyCheckMaxTries:o}=r.timing;for(let n=0;n<o;n++)setTimeout(fe,e+n*t)},he=()=>{let e,t=new MutationObserver(()=>{e??=setTimeout(()=>{e=void 0,fe()},r.timing.emptyWatcherDebounceMs)});t.observe(c.getElementById("tabbrowser-tabs")??c.documentElement,{childList:!0,subtree:!0}),y(()=>{t.disconnect(),clearTimeout(e)})};var C=async(e,{isError:t=!1}={})=>{(t?l.tidy.error:l.tidy.info)(e);try{let o=f.getNotificationBox(),n=await o.appendNotification(r.ui.notificationValue,{label:`Zen Tidy Tabs: ${e}`,priority:t?o.PRIORITY_WARNING_HIGH:o.PRIORITY_INFO_LOW},[]);if(!n)return;setTimeout(()=>{try{o.removeNotification(n)}catch{}},r.timing.notifyDurationMs)}catch(o){l.tidy.debug("The notification box is unavailable.",o)}};var Z=class extends Error{status;constructor(t,o){super(`OpenRouter ${t}: ${o}`),this.status=t}},ve=async(e,t)=>{let{endpoint:o,timeoutMs:n,errorBodyMaxChars:s,referer:i,title:p}=r.api,a=new AbortController,d=setTimeout(()=>a.abort(),n),m;try{m=await fetch(o,{method:"POST",headers:{"Content-Type":"application/json",Authorization:`Bearer ${t}`,"HTTP-Referer":i,"X-Title":p},body:JSON.stringify(e),signal:a.signal})}catch(b){throw a.signal.aborted?new Error(`OpenRouter request timed out after ${n/1e3}s`):(l.ai.error(`Network error while contacting ${o}.`,b),b)}finally{clearTimeout(d)}if(!m.ok){let b=(await m.text()).slice(0,s);throw new Z(m.status,b)}return await m.json()},rt=e=>e instanceof Z&&e.status===400&&/response_format|json/i.test(e.message),Te=e=>{if(e.error){let i=e.error.message||JSON.stringify(e.error);throw new Error(`API error: ${i}`)}let t=e.choices?.[0],o={model:e.model,usage:e.usage,finishReason:t?.finish_reason};if(t?.finish_reason==="length")throw l.ai.error("The model response was truncated.",o),new Error("Model response was truncated before completing the JSON (hit the output token limit). Try tidying fewer tabs or use a model with a larger output budget.");let n=t?.message?.content??"",s=(Array.isArray(n)?n.map(i=>i?.text??i?.content??"").join(""):n).trim();if(!s)throw l.ai.error("The model returned an empty completion.",{...o,reasoningOnly:!!t?.message?.reasoning}),new Error("Model returned empty content. Try a concrete instruct model (e.g. openai/gpt-4o-mini) instead of a free/reasoning router.");return s},xe=async({apiKey:e,model:t,messages:o,schema:n,maxTokens:s})=>{let i={model:t,temperature:r.api.temperature,seed:r.api.seed,max_tokens:s,messages:o},p={type:"json_schema",json_schema:{name:"tidy_groups",strict:!0,schema:n}};for(let a of[p,{type:"json_object"}])try{return Te(await ve({...i,response_format:a},e))}catch(d){if(!rt(d))throw d;l.ai.warn(`Model "${t}" rejected response_format=${a.type}; retrying with a looser contract.`)}return Te(await ve(i,e))};var we={type:"object",additionalProperties:!1,required:["groups"],properties:{groups:{type:"array",items:{type:"object",additionalProperties:!1,required:["name","tabs"],properties:{name:{type:"string"},tabs:{type:"array",items:{type:"integer"}}}}}}},st=e=>{let{minGroups:t,maxGroups:o,targetTabsPerGroup:n}=r.grouping,s=Math.ceil(e/n);return Math.min(o,Math.max(t,s))},it=`
- STABILITY: many tabs already have a "group" name. When a tab's current
group still makes sense, KEEP it there and reuse that exact name — do not
rename or reshuffle a sensible group just to change it. Prefer adding new
tabs into a fitting existing group over inventing a parallel one.
- REORGANIZE only with a clear reason: e.g. new tabs make a BROADER category
sensible (an existing "Cooking" group plus new chicken-care tabs becomes
"Chicken"), or the current split is clearly wrong. A broader, more accurate
category is worth moving older tabs for; cosmetic churn is not.`,at=e=>{let t=e.length,o=t-1,n=st(t),s=e.some(i=>i.group);return`You are "Tidy", an engine that organizes a browser sidebar's open tabs
into a small set of clean, intuitive groups — like Arc's "Tidy Tabs".

## Input
${t} tabs. Each object has {"i": <index 0-${o}>, "title": <string>}
and may also include "url": <string> and "group": <string> (the name of
the group the tab is CURRENTLY in). Treat "group" as a strong hint, not a
command. Use whatever fields are present; the title is always the primary signal.

The ${t} tabs are provided in the user message as a JSON array,
one object per tab.

## What a good grouping looks like
- Group by what the user is DOING — a project, topic, game, or task —
not merely by website. Tabs from different domains often belong
together (a wiki page, a YouTube video, and a store page about the
same game are one group).
- Name an EXPANDABLE CATEGORY, not the single tab in front of you. A
group should be something later tabs could naturally join: "Wynncraft"
over "Gaming", "Chicken Recipes" over "Grandma's Chicken Soup". Don't
make a group as specific as possible — as specific as is still reusable.
- Prefer multi-tab groups. A single-tab group is fine ONLY when its name
is a real category a later tab could join, never when it just
re-describes that one tab.
- Keep granularity consistent: groups of roughly comparable size.
Avoid one giant catch-all sitting next to several singletons.
- Merge near-duplicates (the same product, repeated searches) together.${s?it:""}

## Grounding (critical)
- Use ONLY the titles and URLs given. Never invent a theme that the
tabs do not clearly support. If no tab is about sports, there is no
"Sports" group. Every group must be justified by its members.

## Avoid
- A vague mega-group holding most tabs.
- Many one-tab groups when those tabs share an obvious theme.
- A one-tab group whose name just describes that tab (a recipe group
named after one dish) instead of an expandable category.
- Two different groups that mean the same thing.

## Naming
- 1-3 words, Title Case, human-readable. No emojis, no quotes.
- Name the shared theme, not a list of the items.
- "Other" is a LAST RESORT — only for a tab that fits no reasonable
category, or a pile of mutually unrelated tabs. Never reach for it when
a genuine expandable category fits. Avoid "Misc", "Various", "General",
"Web", and "Stuff" entirely; use "Other" if you truly must.

## Hard constraints (must all hold)
1. Produce between 1 and ${n} groups (1 is fine if every tab shares one theme).
2. Every index 0-${o} appears in EXACTLY ONE group.
 Never skip an index, never repeat one, never invent one out of range.
3. Output ONLY a single JSON object matching the schema — no prose,
 no markdown, no code fences.

## Output schema
{"groups":[{"name":"<Title Case label>","tabs":[<indices>]}]}

## Examples
Input: [{"i":0,"title":"Horses - Wynncraft Wiki","url":"wiki.wynncraft.com/horses"},{"i":1,"title":"Wynncraft Market","url":"trade.wynncraft.com"},{"i":2,"title":"Best Beef Chili Recipe","url":"allrecipes.com/chili"},{"i":3,"title":"Van Gogh Mouse Pad - AliExpress","url":"aliexpress.com/x"},{"i":4,"title":"Monet Mouse Pad - AliExpress","url":"aliexpress.com/y"}]
Output: {"groups":[{"name":"Wynncraft","tabs":[0,1]},{"name":"Mouse Pad Shopping","tabs":[3,4]},{"name":"Recipes","tabs":[2]}]}

Input (all one theme): [{"i":0,"title":"React useEffect docs","url":"react.dev"},{"i":1,"title":"React Router tutorial","url":"reactrouter.com"},{"i":2,"title":"Why my React app re-renders","url":"stackoverflow.com"}]
Output: {"groups":[{"name":"React","tabs":[0,1,2]}]}

Input (one solid theme + unrelated odds and ends): [{"i":0,"title":"Rust ownership - The Rust Book"},{"i":1,"title":"Tokio async tutorial"},{"i":2,"title":"Why won't my future compile - stackoverflow"},{"i":3,"title":"DMV appointment booking"},{"i":4,"title":"Local weather - today"}]
Output: {"groups":[{"name":"Rust","tabs":[0,1,2]},{"name":"Other","tabs":[3,4]}]}

Now output only the JSON object.`},Ee=e=>[{role:"system",content:at(e)},{role:"user",content:`<tabs>
${JSON.stringify(e)}
</tabs>`}];var H,Ce=!1,z=()=>c.getElementById(r.ui.controlId),Le=e=>{let t=c.createElement(e?.tagName??"span");t.id=r.ui.controlId,t.textContent=r.ui.label,t.setAttribute("label",r.ui.label),t.setAttribute("tooltiptext",r.ui.tooltip),t.title=r.ui.tooltip,e?(t.className=e.className,t.classList.remove(r.ui.clearButtonClass),t.dataset.twin="1"):t.className="zen-tidy-tabs-fallback";let o=(n,s)=>t.addEventListener(n,i=>{i.preventDefault(),i.stopPropagation(),s()});return o("click",()=>H?.onTidy()),o("command",()=>H?.onTidy()),o("contextmenu",()=>H?.onSettings()),t},lt=()=>{let e=z();return e?.dataset.twin==="1"&&e.nextElementSibling!==null&&$(e.nextElementSibling)&&(j()?.contains(e)??!1)},ke=()=>{if(lt())return!0;let e=O();return e?(z()?.remove(),e.before(Le(e)),l.dom.info(`Tidy control mounted beside ${E(e)}.`),!0):!1},ct=()=>{let e=k(),t=z();if(t&&(!e||e.contains(t)))return!0;t?.remove();let o=e&&I(e);return o?.before(Le(null)),!!o},pt=()=>{let e=h.gZenWorkspaces;if(Ce||typeof e?.addChangeListeners!="function")return;let t=()=>{S()};e.addChangeListeners(t,{once:!1}),y(()=>e.removeChangeListeners(t)),Ce=!0},S=()=>(pt(),ke()||ct()),Me=e=>{H=e,y(()=>z()?.remove());let t=()=>{ke()},o=c.documentElement;if(o.addEventListener("mouseover",t,!0),y(()=>o.removeEventListener("mouseover",t,!0)),S())return;let{mountRetryMs:n,mountMaxAttempts:s}=r.timing,i=0,p=setInterval(()=>{let a=S();(a||++i>=s)&&clearInterval(p),!a&&i>=s&&l.dom.warn("Tidy control not placed yet; it will appear when you hover the tab separator.")},n);y(()=>clearInterval(p))},q=e=>{let t=z();if(!t)return;let o=e?r.ui.busyLabel:r.ui.label;t.textContent=o,t.setAttribute("label",o),t.style.pointerEvents=e?"none":""};var Y=!1,dt=e=>{let{maxTokens:t,maxTokensCeiling:o,tokensPerTab:n,tokensBuffer:s}=r.api,i=e*n+s;return Math.min(o,Math.max(t,i))},ut=async(e,t)=>{let o=v.model();l.tidy.info(`Tidying ${e.length} tab(s) with "${o}".`);let n=await xe({apiKey:t,model:o,messages:Ee(de(e)),schema:we,maxTokens:dt(e.length)}),s=le(n,e);l.tidy.info("Grouping plan:",s.map(a=>`${a.name}(${a.tabs.length})`).join(", "));let{realized:i,failed:p}=ge(s);if(ye(),p===0)C(`Sorted ${e.length} tabs into ${i} groups.`);else if(i>0)C(`Tidied into ${i} groups; ${p} could not be created.`,{isError:!0});else throw new Error("no groups could be created.")},J=async()=>{if(Y){l.tidy.debug("Ignoring activation: a tidy run is already in progress.");return}let e=v.apiKey();if(!e){C(`Set your key in about:config → ${r.prefs.apiKey}`,{isError:!0});return}let{minTabs:t}=r.grouping,o=B();if(o.length<t){C(`Need at least ${t} tabs to tidy.`,{isError:!0});return}Y=!0,q(!0);try{await ut(o,e)}catch(n){l.tidy.error("Tidy run failed.",n);let s=n instanceof Error?n.message:String(n);C(`Tidy failed: ${s}`,{isError:!0})}finally{Y=!1,q(!1)}};var Se=!1,mt=e=>{let{panel:t}=e;if(!t||Se)return;let o=n=>{let s=n.target?.id===r.panel.ids.ungroup,i=e.activeGroup;if(s&&(n.preventDefault(),n.stopPropagation(),i)){let p=x(i),a=K(i);l.user.info(`Ungrouped ${a} tab(s) from "${p}".`),e.close()}};t.addEventListener("command",o,!0),y(()=>t.removeEventListener("command",o,!0)),Se=!0},ze=e=>{let t=f.tabGroupMenu;if(!t){l.user.error("This Zen build has no native group edit panel.");return}if(t.openEditModal(e),r.panel.hideSaveAndClose){let o=c.getElementById(r.panel.ids.saveAndClose);o&&(o.hidden=!0)}r.panel.overrideUngroup&&mt(t)};var Ge="http://www.w3.org/1999/xhtml",$e=`.${r.ui.inlineInputClass}`,Oe=".tab-group-label",Re=["font-family","font-size","font-weight","font-style","letter-spacing"],bt=[...Re,"line-height","color","background-color","background-image","padding-top","padding-right","padding-bottom","padding-left","border-radius","height","text-align","text-shadow"],gt=2,ft=8,L,Ne=(e,t,o)=>{for(let n of o)t.style.setProperty(n,e.getPropertyValue(n))},yt=(e,t)=>{let o=c.createElementNS(Ge,"input");o.className=r.ui.inlineInputClass,o.value=t,o.setAttribute("aria-label","Rename group");let n=c.createElementNS(Ge,"span");n.style.cssText="position: absolute; visibility: hidden; white-space: pre; pointer-events: none;";let s=getComputedStyle(e);return Ne(s,o,bt),Ne(s,n,Re),o.style.boxSizing="content-box",o.style.flex="0 0 auto",{input:o,measure:n,fit:()=>{n.textContent=o.value;let p=Math.ceil(n.getBoundingClientRect().width)+gt;o.style.width=`${Math.max(p,ft)}px`}}},ht=(e,t,o)=>{if(!(!o||o===t))try{M(e,o),l.user.info(`Renamed group "${t}" to "${o}".`)}catch(n){l.user.error(`Failed to rename group "${t}" to "${o}".`,n)}},vt=(e,t)=>{if(L?.label===t){L.input.focus();return}L?.finish("discard");let o=x(e),{input:n,measure:s,fit:i}=yt(t,o),p=c.documentElement,a=m=>{m.target!==n&&d("save")},d=m=>{L?.input===n&&(L=void 0,c.removeEventListener("mousedown",a,!0),s.remove(),n.remove(),p.classList.remove(r.ui.editingRootClass),t.style.removeProperty("display"),t.classList.remove(r.ui.editingLabelClass),m==="save"&&ht(e,o,n.value.trim()))};n.addEventListener("input",i),n.addEventListener("blur",()=>d("save")),n.addEventListener("keydown",m=>{m.stopPropagation(),(m.key==="Enter"||m.key==="Escape")&&(m.preventDefault(),d(m.key==="Enter"?"save":"discard"))}),c.addEventListener("mousedown",a,!0),p.classList.add(r.ui.editingRootClass),t.classList.add(r.ui.editingLabelClass),t.style.display="none",t.before(s,n),i(),L={label:t,input:n,finish:d},n.focus(),n.select()},Pe=e=>e.closest("tab-group"),Ae=e=>{let t=e.target;if(e.button!==0)return;if(t.closest($e)){e.stopPropagation();return}let o=t.closest(Oe),n=o&&Pe(o);n&&(e.preventDefault(),e.stopPropagation(),vt(n,o))},Ie=e=>{let t=e.target.closest(`${Oe}, ${$e}`),o=t&&Pe(t);o&&(e.preventDefault(),e.stopPropagation(),L?.finish("discard"),setTimeout(()=>ze(o),0))},Be=()=>{c.addEventListener("click",Ae,!0),c.addEventListener("contextmenu",Ie,!0),y(()=>{c.removeEventListener("click",Ae,!0),c.removeEventListener("contextmenu",Ie,!0),L?.finish("discard")})};var u={el(e,t,o=""){let n=c.createElement(e);return n.className=t,n.textContent=o,n},field(e,t){let o=u.el("div","zen-tidy-tabs-field");return o.append(u.el("label","zen-tidy-tabs-label",e),t),o},input(e,{type:t="text",placeholder:o=""}={}){let n=u.el("input","zen-tidy-tabs-input");return n.type=t,n.value=e,n.placeholder=o,n},button(e,t,o){let n=u.el("button",`zen-tidy-tabs-btn ${t}`,e);return n.addEventListener("click",o),n},segmented(e,t,o){let n=t,s=u.el("div","zen-tidy-tabs-segment"),i=e.map(([a,d])=>{let m=u.el("button","zen-tidy-tabs-seg",d);return m.addEventListener("click",()=>{p(a),o?.(a)}),{value:a,button:m}}),p=a=>{n=a;for(let d of i)d.button.classList.toggle("active",d.value===a)};return p(t),s.append(...i.map(({button:a})=>a)),{el:s,value:()=>n}}};var Tt="button, [href], input, select, textarea, [tabindex]:not([tabindex='-1'])",X,xt=(e,t)=>{let o=[...t.querySelectorAll(Tt)].filter(p=>!p.disabled&&p.offsetParent!==null),n=c.activeElement,s=e.shiftKey&&(n===o[0]||!t.contains(n)),i=!e.shiftKey&&n===o.at(-1);(s||i)&&(e.preventDefault(),o.at(s?-1:0)?.focus())},w=()=>{X?.()},_e=e=>{w();let t=u.el("div","zen-tidy-tabs-overlay");t.id=r.ui.overlayId;let o=u.el("div","zen-tidy-tabs-modal");o.setAttribute("role","dialog"),o.setAttribute("aria-modal","true"),o.setAttribute("aria-label",e);let n=u.el("div","zen-tidy-tabs-modal-header"),s=u.el("button","zen-tidy-tabs-modal-close","✕");s.setAttribute("aria-label","Close"),s.addEventListener("click",w),n.append(u.el("div","zen-tidy-tabs-modal-title",e),s);let i=u.el("div","zen-tidy-tabs-modal-body"),p=u.el("div","zen-tidy-tabs-modal-footer");o.append(n,i,p),t.append(o),t.addEventListener("mousedown",d=>{d.target===t&&w()});let a=d=>{d.key==="Escape"?w():d.key==="Tab"&&xt(d,o)};return c.addEventListener("keydown",a,!0),X=()=>{X=void 0,c.removeEventListener("keydown",a,!0),t.remove()},c.documentElement.append(t),requestAnimationFrame(()=>t.classList.add("open")),{body:i,footer:p}};y(w);var g={bg:"var(--zen-main-browser-background, #1f1e25)",elevated:"var(--zen-colors-tertiary, #2a2833)",border:"var(--zen-colors-border, #3a3845)",text:"var(--zen-primary-color, #ECECEC)",muted:"#9b99a6",accent:"var(--zen-primary-color, #6c5ce7)"},wt=`
  #${r.ui.controlId} {
    cursor: pointer;
    color: inherit !important;
    font: inherit !important;
    background: none !important;
    border: none !important;
    box-shadow: none !important;
  }
  #${r.ui.controlId}::before { content: none !important; }
  #${r.ui.controlId}.zen-tidy-tabs-fallback {
    display: block !important;
    visibility: visible !important;
    box-sizing: border-box;
    width: calc(100% - 12px);
    margin: 2px 6px;
    padding: 2px 6px;
    text-align: right;
    font-size: 12px;
    color: ${g.accent} !important;
    opacity: 0;
    transition: opacity .12s ease;
  }
  .zen-workspace-tabs-section:hover #${r.ui.controlId}.zen-tidy-tabs-fallback { opacity: .85; }
  #${r.ui.controlId}.zen-tidy-tabs-fallback:hover { opacity: 1; }

  .zen-tidy-tabs-overlay {
    position: fixed; inset: 0; z-index: 2147483647;
    display: flex; align-items: center; justify-content: center;
    background: rgba(0,0,0,.45);
    -moz-window-dragging: no-drag;
    opacity: 0; transition: opacity .14s ease;
  }
  .zen-tidy-tabs-overlay.open { opacity: 1; }
  .zen-tidy-tabs-modal {
    width: 340px; max-width: calc(100vw - 32px);
    background: ${g.bg};
    color: ${g.text};
    border: 1px solid ${g.border};
    border-radius: 14px;
    box-shadow: 0 18px 48px rgba(0,0,0,.5);
    font: menu;
    overflow: hidden;
    transform: translateY(6px) scale(.985);
    transition: transform .14s ease;
  }
  .zen-tidy-tabs-overlay.open .zen-tidy-tabs-modal { transform: none; }
  .zen-tidy-tabs-modal-header {
    display: flex; align-items: center; justify-content: space-between;
    padding: 14px 16px 10px;
  }
  .zen-tidy-tabs-modal-title { font-size: 14px; font-weight: 600; }
  .zen-tidy-tabs-modal-close {
    all: unset; cursor: pointer; color: ${g.muted};
    width: 22px; height: 22px; border-radius: 6px; text-align: center;
  }
  .zen-tidy-tabs-modal-close:hover { background: ${g.elevated}; color: ${g.text}; }
  .zen-tidy-tabs-modal-body { padding: 4px 16px 8px; display: flex; flex-direction: column; gap: 14px; }
  .zen-tidy-tabs-modal-footer {
    display: flex; align-items: center; gap: 8px;
    padding: 12px 16px 16px;
  }
  .zen-tidy-tabs-spacer { flex: 1; }

  .zen-tidy-tabs-field { display: flex; flex-direction: column; gap: 6px; }
  .zen-tidy-tabs-label { font-size: 11px; color: ${g.muted}; font-weight: 600; }
  .zen-tidy-tabs-input {
    all: unset; box-sizing: border-box; width: 100%;
    padding: 8px 10px; font-size: 13px;
    color: ${g.text};
    background: ${g.elevated};
    border: 1px solid ${g.border}; border-radius: 9px;
  }
  .zen-tidy-tabs-input:focus {
    border-color: ${g.accent};
  }

  .zen-tidy-tabs-segment {
    display: inline-flex; flex-wrap: wrap; padding: 3px; gap: 3px;
    background: ${g.elevated}; border: 1px solid ${g.border};
    border-radius: 10px;
  }
  .zen-tidy-tabs-seg {
    all: unset; cursor: pointer; padding: 5px 12px; font-size: 12px;
    color: ${g.muted}; border-radius: 7px; text-align: center;
  }
  .zen-tidy-tabs-seg.active { background: ${g.accent}; color: #fff; }

  .zen-tidy-tabs-hint { margin: 2px 0 0; font-size: 11px; color: ${g.muted}; }
  .zen-tidy-tabs-privacy-note { margin: 2px 0 0; font-size: 13px; line-height: 1.45; color: ${g.text}; }
  .zen-tidy-tabs-link { color: ${g.accent}; cursor: pointer; text-decoration: underline; }

  .zen-tidy-tabs-btn {
    all: unset; cursor: pointer; padding: 7px 14px; font-size: 13px; font-weight: 600;
    border-radius: 9px; color: ${g.text}; background: ${g.elevated};
    border: 1px solid ${g.border}; text-align: center;
  }
  .zen-tidy-tabs-btn:hover { filter: brightness(1.12); }
  .zen-tidy-tabs-btn.primary { background: ${g.accent}; border-color: transparent; color: #fff; }
  .zen-tidy-tabs-btn.ghost { background: transparent; }

  .${r.ui.inlineInputClass} {
    all: unset;
    box-sizing: border-box;
    min-width: 0; max-width: 100%;
    font: inherit;
    cursor: text;
    caret-color: ${g.accent};
  }

  /* BADGE-7: while renaming, stop Zen's empty sidebar from swallowing the mouse press */
  :root.${r.ui.editingRootClass} .zen-workspace-empty-space {
    -moz-window-dragging: no-drag;
  }
`,Et=`
  .tab-group-label {
    background: transparent !important;
    color: var(--toolbox-textcolor, var(--toolbar-color, currentColor)) !important;
    opacity: .9;
    font-weight: 700 !important;
    letter-spacing: .01em;
    text-shadow: none !important;
  }
  .tab-group-label:hover { opacity: 1; }
`,Ze=()=>c.getElementById(r.ui.styleId),G=()=>{let e=Ze()??c.createElement("style");e.id=r.ui.styleId,e.textContent=wt+(v.labelStyle()==="text"?Et:""),e.isConnected||((c.head??c.documentElement).append(e),y(()=>Ze()?.remove()))};var V="https://openrouter.ai/keys",He={detailed:"The tab's title and full URL are sent to the AI.",compact:"The tab's title and hostname are sent to the AI.",minimal:"Only the tab's title is sent to the AI."},Fe=()=>{w(),typeof h.openTrustedLinkIn=="function"?h.openTrustedLinkIn(V,"tab"):f.selectedTab=f.addTrustedTab(V)},Ct=()=>{let e=u.el("a","zen-tidy-tabs-link","openrouter.ai/keys");e.href=V,e.addEventListener("click",o=>{o.preventDefault(),Fe()}),e.addEventListener("keydown",o=>{o.key===" "&&(o.preventDefault(),Fe())});let t=u.el("p","zen-tidy-tabs-hint");return t.append("Key is stored locally. Get one at ",e,"."),t},Q=()=>{let{body:e,footer:t}=_e("Zen Tidy Tabs Settings"),o=u.input(v.apiKey(),{type:"password",placeholder:"sk-or-v1-..."}),n=u.input(v.model(),{placeholder:r.api.defaultModel}),s=u.segmented([["filled","Colored"],["text","Text only"]],v.labelStyle()),i=u.el("p","zen-tidy-tabs-privacy-note",He[v.urlMode()]),p=u.segmented([["detailed","Detailed"],["compact","Compact"],["minimal","Minimal"]],v.urlMode(),d=>{i.textContent=He[d]});e.append(u.field("OpenRouter API key",o),u.field("Model",n),u.field("Group labels",s.el),u.field("Tab info sent to AI",p.el),i,Ct());let a=()=>{v.save({apiKey:o.value.trim(),model:n.value.trim(),labelStyle:s.value(),urlMode:p.value()}),l.user.info("Settings saved."),G(),w(),C("Settings saved.")};t.append(u.el("div","zen-tidy-tabs-spacer"),u.button("Cancel","ghost",w),u.button("Save settings","primary",a)),o.focus()};ie();G();Be();he();Me({onTidy:J,onSettings:Q});h.zenTidyTabs={run:J,settings:Q,mount:S,diagnose:U,injectStyles:G,collect:(e=!0)=>B({includeGrouped:e})};r.debug&&U();l.init.info("Ready — left-click the Tidy control to organize tabs; right-click it for settings.");})();
