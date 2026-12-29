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
"use strict";(()=>{var r={debug:!1,prefs:{apiKey:"zen-tidy-tabs.apikey",model:"zen-tidy-tabs.model",labelStyle:"zen-tidy-tabs.labelstyle",urlMode:"zen-tidy-tabs.urlmode"},api:{endpoint:"https://openrouter.ai/api/v1/chat/completions",defaultModel:"openai/gpt-4o-mini",maxTokens:2048,maxTokensCeiling:8192,tokensPerTab:24,tokensBuffer:256,temperature:0,seed:7,timeoutMs:9e4,errorBodyMaxChars:300,outputPreviewMaxChars:200,referer:"https://github.com/PCOffline/zen-tidy-tabs",title:"Zen Tidy Tabs"},ui:{controlId:"zen-tidy-tabs-button",styleId:"zen-tidy-tabs-style",overlayId:"zen-tidy-tabs-overlay",notificationValue:"zen-tidy-tabs-msg",label:"🧹 Tidy",busyLabel:"↻ Tidying…",tooltip:"Tidy tabs with AI",clearButtonClass:"zen-workspace-close-unpinned-tabs-button",editingLabelClass:"zen-tidy-tabs-inline-editing",editingRootClass:"zen-tidy-tabs-editing",inlineInputClass:"zen-tidy-tabs-inline-input"},panel:{hideSaveAndClose:!0,overrideUngroup:!0,ids:{saveAndClose:"tabGroupEditor_saveAndCloseGroup",ungroup:"tabGroupEditor_ungroupTabs"}},grouping:{colors:["blue","red","yellow","green","pink","purple","cyan","orange","gray"],minTabs:3,minGroups:2,maxGroups:8,targetTabsPerGroup:3},snapshot:{titleMax:160,urlMax:120},timing:{emptyCheckDelayMs:80,emptyCheckIntervalMs:150,emptyCheckMaxTries:6,emptyWatcherDebounceMs:500,notifyDurationMs:6e3,mountRetryMs:250,mountMaxAttempts:40}};var w=e=>{let t=`[Zen Tidy Tabs] [${e}]`;return{info:(...o)=>console.info(t,...o),warn:(...o)=>console.warn(t,...o),error:(...o)=>console.error(t,...o),debug:(...o)=>{r.debug&&console.debug(t,...o)}}},l={init:w("Initialization"),config:w("Config"),dom:w("DOM"),styles:w("Styles"),ai:w("AI"),groups:w("Groups"),tidy:w("Tidy"),user:w("User Interaction"),diagnose:w("Diagnostics")};var Xe=()=>{if(typeof window<"u"&&window.gBrowser)return window;try{let e=Services.wm.getMostRecentWindow("navigator:browser");return e?.gBrowser?e:null}catch(e){return l.init.error("Could not resolve a browser window via Services.wm; gBrowser is unavailable.",e),null}},$=Xe();if(!$){let e="No window with gBrowser found. Use the Browser Console (Ctrl+Shift+J) with devtools.chrome.enabled = true.";throw l.init.error(`Startup aborted: ${e}`),new Error(e)}var y=$,p=$.document,g=$.gBrowser;var x=e=>(e?.getAttribute("label")||e?.label||"").trim(),se=e=>e.color??e.getAttribute("color")??"",U=e=>[...e.tabs??e.querySelectorAll("tab, .tabbrowser-tab")],z=(e,t)=>{e.label=t,e.setAttribute("label",t)},ie=(e,t)=>{e.color=t,e.setAttribute("color",t)},W=()=>y.gZenWorkspaces?.activeWorkspaceElement??p.querySelector("zen-workspace[active]")??g.selectedTab?.closest(".zen-workspace-tabs-section")??p.querySelector("zen-workspace"),M=()=>g.selectedTab?.closest(".zen-workspace-tabs-section")??p.querySelector(".zen-workspace-tabs-section[active]")??p.querySelector(".zen-workspace-tabs-section"),O=e=>[...e.querySelectorAll("tab-group, tab, .tabbrowser-tab")].find(t=>t.matches("tab-group, .tab-group")||!(t.pinned||t.hasAttribute("zen-essential")))??null,ae="toolbarbutton, button, label, span, hbox, vbox, toolbaritem, div, image, [label], [tooltiptext]",Ve=(e,t)=>{try{return getComputedStyle(e,t).content??""}catch{return""}},P=e=>{let t=o=>(o??"").trim().toLowerCase()==="clear";return e.classList.contains(r.ui.clearButtonClass)||t(e.getAttribute("label"))||t(e.textContent)||e.children.length===0&&["::before","::after"].some(o=>/clear/i.test(Ve(e,o)))},le=e=>[...e.querySelectorAll(ae)].filter(P),R=()=>{for(let e of[W(),M(),p]){let t=e?.querySelector(`.${r.ui.clearButtonClass}`);if(t)return t;for(let o of e?.querySelectorAll(ae)??[])if(P(o))return o}return null},C=e=>{if(!e)return"null";let t=e.id?`#${e.id}`:"",o=e.classList[0]?`.${e.classList[0]}`:"";return e.tagName.toLowerCase()+t+o};var Qe=12,et=8,K=e=>{let t=[];for(let o=e;o&&t.length<et;)t.unshift(C(o)),o=o.parentElement;return t.join(" > ")},q=()=>{let e=M(),t=le(p);l.diagnose.info({addTabGroup:typeof g.addTabGroup,openTabs:g.tabs.length,selectedTab:K(g.selectedTab),activeSection:C(e),sectionChildren:[...e?.children??[]].map(C),firstNormalNode:C(e&&O(e)),clearControl:C(R()),clearCandidates:t.slice(0,Qe).map(K),newTabButton:K(p.querySelector("#tabs-newtab-button, [command='cmd_newNavigatorTab'], .tabs-newtab-button, #vertical-tabs-newtab-button"))})};var ce=[],h=e=>{ce.push(e)},pe=()=>{for(let e of ce.splice(0).reverse())try{e()}catch(t){l.init.warn("A teardown step failed; continuing.",t)}},Y=()=>y.__zenTidyTabsTeardown===pe,de=()=>{y.__zenTidyTabsTeardown?.(),y.__zenTidyTabsTeardown=pe};var ue=(e,t)=>{let o=new Set(t),n=e.filter(i=>!o.has(i)),s=0;return()=>n.shift()??e[s++%e.length]??e[0]};var B="Other",G=e=>e.trim().toLowerCase(),tt=e=>{let t=[e,e.match(/\{[\s\S]*\}/)?.[0]];for(let n of t)try{return JSON.parse(n??"")}catch{}let o=e.slice(0,r.api.outputPreviewMaxChars);throw new Error(`Could not parse model output: ${o}`)},ot=e=>typeof e=="string"&&/^\d+$/.test(e)?Number(e):typeof e=="number"?e:-1,nt=e=>{let t=new Map;for(let{name:o,tabs:n}of e){let s=G(o),i=t.get(s);t.set(s,{name:i?.name??o,tabs:[...i?.tabs??[],...n]})}return t},me=(e,t)=>{let o=tt(e),n=Array.isArray(o?.groups)?o.groups:[],s=new Map(t.entries()),i=f=>{let S=ot(f),re=s.get(S);return re!==void 0&&s.delete(S)?[re]:[]},c=nt(n.map(f=>({name:String(f?.name??"").trim()||"Group",tabs:(Array.isArray(f?.tabs)?f.tabs:[]).flatMap(i)})).filter(f=>f.tabs.length>0));if(c.size===0)throw new Error("the model's reply contained no usable groups.");let a=c.get(G(B))?.tabs??[];c.delete(G(B));let d=[...c.values()],m=d.filter(f=>f.tabs.length>1).length,T=[];for(let f of d)f.tabs.length>1||m-- >0?T.push(f):a.push(...f.tabs);return a.push(...s.values()),a.length>0&&(l.ai.debug(`Putting ${a.length} tab(s) in "${B}".`),T.push({name:B,tabs:a})),T};var rt=["detailed","compact","minimal"],st=["filled","text"],_=e=>{try{return Services.prefs.getStringPref(e,"")}catch{return""}},Z=(e,t)=>{try{Services.prefs.setStringPref(e,t)}catch(o){l.config.error(`Failed to save preference "${e}".`,o)}},be=(e,t)=>e.find(o=>o===t)??e[0],v={apiKey:()=>_(r.prefs.apiKey),model:()=>v.customModel()||r.api.defaultModel,customModel:()=>_(r.prefs.model).trim(),labelStyle:()=>be(st,_(r.prefs.labelStyle)),urlMode:()=>be(rt,_(r.prefs.urlMode)),save(e){Z(r.prefs.apiKey,e.apiKey),Z(r.prefs.model,e.model),Z(r.prefs.labelStyle,e.labelStyle),Z(r.prefs.urlMode,e.urlMode)}};var ge=(e,t)=>!e||t==="minimal"?"":t==="compact"?URL.parse(e)?.hostname??"":e.replace(/[?#].*$/s,"").replace(/^([\w+.-]+:\/\/)[^/]*@/,"$1").slice(0,r.snapshot.urlMax);var it=e=>!(e.pinned||e.hidden||e.closing||e.hasAttribute("zen-empty-tab")||e.hasAttribute("zen-glance-tab")),at=e=>{let t=y.gZenWorkspaces?.activeWorkspace,o=e.getAttribute("zen-workspace-id");return!t||!o||o===t},H=({includeGrouped:e=!0}={})=>g.tabs.filter(t=>it(t)&&at(t)&&(e||!t.group)),F=e=>!e.closing&&e.isConnected&&g.tabs.includes(e),fe=e=>{let t=v.urlMode();return e.map((o,n)=>{let s=(o.label??"").slice(0,r.snapshot.titleMax),i=ge(o.linkedBrowser?.currentURI?.spec??"",t),c=x(o.group);return{i:n,title:s,...i&&{url:i},...c&&{group:c}}})};var ye=e=>U(e).some(F),he=e=>{for(let t of e)try{g.ungroupTab(t)}catch(o){l.groups.warn("Failed to detach a tab from its group.",o)}},ve=e=>{let t=g.tabGroupMenu;t?.activeGroup===e&&t.close(),e.remove(),g.tabContainer._invalidateCachedTabs?.()},J=e=>{let t=U(e).filter(F);return he(t),ye(e)||ve(e),t.filter(o=>o.group!==e).length},lt=(e,t,o)=>{try{z(e,t),ie(e,o)}catch(n){l.groups.debug(`Could not label the new group "${t}".`,n)}},ct=(e,t,o)=>{he(t.filter(s=>s.group));let n=[{label:e,color:o,insertBefore:t[0]},{label:e,color:o},{label:e,color:o,isUserTriggered:!0}];for(let s of n)try{let i=g.addTabGroup(t,s);if(i)return lt(i,e,o),i}catch(i){l.groups.debug(`addTabGroup attempt failed for "${e}".`,i)}return l.groups.error(`Could not create "${e}" (${t.length} tab(s)).`),null},pt=(e,t)=>{if(t.length!==0)try{e.addTabs(t)}catch(o){l.groups.warn(`Could not add tabs to "${x(e)}".`,o)}},dt=e=>{let t=new Map;for(let{group:o}of e){let n=G(x(o));o&&n&&!t.has(n)&&t.set(n,o)}return t},Te=e=>{if(typeof g.addTabGroup!="function")throw new Error("gBrowser.addTabGroup is unavailable in this Zen build.");let t=e.map(({name:a,tabs:d})=>({name:a,key:G(a),tabs:d.filter(F)})).filter(a=>a.tabs.length>0),o=dt(t.flatMap(a=>a.tabs)),n=new Set(t.map(a=>a.key)),s=new Map;for(let[a,d]of o)n.has(a)?s.set(a,d):(z(d,""),J(d));let i=ue(r.grouping.colors,[...s.values()].map(se)),c={realized:0,failed:0,sorted:0};for(let{name:a,key:d,tabs:m}of t){let T=s.get(d);T&&pt(T,m.filter(S=>S.group!==T));let f=T??ct(a,m,i());f?(c.realized++,c.sorted+=m.filter(S=>S.group===f).length):c.failed++}return c},we=()=>{let e=M()??p;for(let t of e.querySelectorAll("tab-group")){let o=t.querySelector(`.${r.ui.editingLabelClass}`);!ye(t)&&!o&&ve(t)}},xe=[],Ee=()=>{for(let e of xe)clearTimeout(e)},Ce=()=>{let{emptyCheckDelayMs:e,emptyCheckIntervalMs:t,emptyCheckMaxTries:o}=r.timing;Ee(),xe=Array.from({length:o},(n,s)=>setTimeout(we,e+s*t))},Le=()=>{let e,t=new MutationObserver(()=>{e??=setTimeout(()=>{e=void 0,we()},r.timing.emptyWatcherDebounceMs)});t.observe(p.getElementById("tabbrowser-tabs")??p.documentElement,{childList:!0,subtree:!0}),h(()=>{t.disconnect(),clearTimeout(e),Ee()})};var L=async(e,{isError:t=!1}={})=>{(t?l.tidy.error:l.tidy.info)(e);try{let o=g.getNotificationBox(),n=await o.appendNotification(r.ui.notificationValue,{label:`Zen Tidy Tabs: ${e}`,priority:t?o.PRIORITY_WARNING_HIGH:o.PRIORITY_INFO_LOW},[]);if(!n)return;setTimeout(()=>{try{o.removeNotification(n)}catch{}},r.timing.notifyDurationMs)}catch(o){l.tidy.debug("The notification box is unavailable.",o)}};var j=class extends Error{status;constructor(t,o){super(`OpenRouter ${t}: ${o}`),this.status=t}},ke=async(e,t)=>{let{endpoint:o,timeoutMs:n,errorBodyMaxChars:s,referer:i,title:c}=r.api,a=new AbortController,d=setTimeout(()=>a.abort(),n);try{let m=await fetch(o,{method:"POST",headers:{"Content-Type":"application/json",Authorization:`Bearer ${t}`,"HTTP-Referer":i,"X-Title":c},body:JSON.stringify(e),signal:a.signal});if(!m.ok){let T=(await m.text()).slice(0,s);throw new j(m.status,T)}return await m.json()}catch(m){throw a.signal.aborted?new Error(`OpenRouter request timed out after ${n/1e3}s`):m}finally{clearTimeout(d)}},ut=e=>e instanceof j&&e.status===400&&/response_format|json/i.test(e.message),Me=e=>{if(e.error){let i=e.error.message||JSON.stringify(e.error);throw new Error(`API error: ${i}`)}let t=e.choices?.[0],o={model:e.model,usage:e.usage,finishReason:t?.finish_reason};if(t?.finish_reason==="length")throw l.ai.error("The model response was truncated.",o),new Error("Model response was truncated before completing the JSON (hit the output token limit). Try tidying fewer tabs or use a model with a larger output budget.");let n=t?.message?.content??"",s=(Array.isArray(n)?n.map(i=>i?.text??i?.content??"").join(""):n).trim();if(!s)throw l.ai.error("The model returned an empty completion.",{...o,reasoningOnly:!!t?.message?.reasoning}),new Error("Model returned empty content. Try a concrete instruct model (e.g. openai/gpt-4o-mini) instead of a free/reasoning router.");return s},Se=async({apiKey:e,model:t,messages:o,schema:n,maxTokens:s})=>{let i={model:t,temperature:r.api.temperature,seed:r.api.seed,max_tokens:s,messages:o},c={type:"json_schema",json_schema:{name:"tidy_groups",strict:!0,schema:n}};for(let a of[c,{type:"json_object"}])try{return Me(await ke({...i,response_format:a},e))}catch(d){if(!ut(d))throw d;l.ai.warn(`Model "${t}" rejected response_format=${a.type}; retrying with a looser contract.`)}return Me(await ke(i,e))};var Ge={type:"object",additionalProperties:!1,required:["groups"],properties:{groups:{type:"array",items:{type:"object",additionalProperties:!1,required:["name","tabs"],properties:{name:{type:"string"},tabs:{type:"array",items:{type:"integer"}}}}}}},mt=e=>{let{minGroups:t,maxGroups:o,targetTabsPerGroup:n}=r.grouping,s=Math.ceil(e/n);return Math.min(o,Math.max(t,s))},bt=`
- STABILITY: many tabs already have a "group" name. When a tab's current
group still makes sense, KEEP it there and reuse that exact name — do not
rename or reshuffle a sensible group just to change it. Prefer adding new
tabs into a fitting existing group over inventing a parallel one.
- REORGANIZE only with a clear reason: e.g. new tabs make a BROADER category
sensible (an existing "Cooking" group plus new chicken-care tabs becomes
"Chicken"), or the current split is clearly wrong. A broader, more accurate
category is worth moving older tabs for; cosmetic churn is not.`,gt=e=>{let t=e.length,o=t-1,n=mt(t),s=e.some(i=>i.group);return`You are "Tidy", an engine that organizes a browser sidebar's open tabs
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
- Merge near-duplicates (the same product, repeated searches) together.${s?bt:""}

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

Now output only the JSON object.`},ze=e=>[{role:"system",content:gt(e)},{role:"user",content:`<tabs>
${JSON.stringify(e)}
</tabs>`}];var D,X=!1,Ne=!1,I=()=>p.getElementById(r.ui.controlId),Ie=e=>{let t=X?r.ui.busyLabel:r.ui.label;e.textContent=t,e.setAttribute("label",t),e.style.pointerEvents=X?"none":""},Ae=e=>{let t=p.createElement(e?.tagName??"span");t.id=r.ui.controlId,Ie(t),t.setAttribute("tooltiptext",r.ui.tooltip),t.title=r.ui.tooltip,e?(t.className=e.className,t.classList.remove(r.ui.clearButtonClass),t.dataset.twin="1"):t.className="zen-tidy-tabs-fallback";let o=(n,s)=>t.addEventListener(n,i=>{i.preventDefault(),i.stopPropagation(),s()});return o("click",()=>D?.onTidy()),o("command",()=>D?.onTidy()),o("contextmenu",()=>D?.onSettings()),t},ft=()=>{let e=I();return e?.dataset.twin==="1"&&e.nextElementSibling!==null&&P(e.nextElementSibling)&&(W()?.contains(e)??!1)},$e=()=>{if(ft())return!0;let e=R();return e?(I()?.remove(),e.before(Ae(e)),l.dom.info(`Tidy control mounted beside ${C(e)}.`),!0):!1},yt=()=>{let e=M(),t=I();if(t&&(!e||e.contains(t)))return!0;t?.remove();let o=e&&O(e);return o?.before(Ae(null)),!!o},ht=()=>{let e=y.gZenWorkspaces;if(Ne||typeof e?.addChangeListeners!="function")return;let t=()=>{N()};e.addChangeListeners(t,{once:!1}),h(()=>e.removeChangeListeners(t)),Ne=!0},N=()=>(ht(),$e()||yt()),Oe=e=>{D=e,h(()=>I()?.remove());let t=()=>{$e()},o=p.documentElement;if(o.addEventListener("mouseover",t,!0),h(()=>o.removeEventListener("mouseover",t,!0)),N())return;let{mountRetryMs:n,mountMaxAttempts:s}=r.timing,i=0,c=setInterval(()=>{let a=N();(a||++i>=s)&&clearInterval(c),!a&&i>=s&&l.dom.warn("Tidy control not placed yet; it will appear when you hover the tab separator.")},n);h(()=>clearInterval(c))},V=e=>{X=e;let t=I();t&&Ie(t)};var Q=!1,vt=e=>{let{maxTokens:t,maxTokensCeiling:o,tokensPerTab:n,tokensBuffer:s}=r.api,i=e*n+s;return Math.min(o,Math.max(t,i))},Tt=async(e,t)=>{let o=v.model();l.tidy.info(`Tidying ${e.length} tab(s) with "${o}".`);let n=await Se({apiKey:t,model:o,messages:ze(fe(e)),schema:Ge,maxTokens:vt(e.length)});if(!Y())throw new Error("the script was reloaded during the run.");let s=me(n,e);l.tidy.info("Grouping plan:",s.map(d=>`${d.name}(${d.tabs.length})`).join(", "));let{realized:i,failed:c,sorted:a}=Te(s);if(Ce(),i===0)throw new Error(c>0?"no groups could be created.":"the tabs were closed or left this workspace during the run.");c>0?L(`Tidied into ${i} groups; ${c} could not be created.`,{isError:!0}):L(`Sorted ${a} tabs into ${i} groups.`)},ee=async()=>{if(Q){l.tidy.debug("Ignoring activation: a tidy run is already in progress.");return}let e=v.apiKey();if(!e){L(`Set your key in about:config → ${r.prefs.apiKey}`,{isError:!0});return}let{minTabs:t}=r.grouping,o=H();if(o.length<t){L(`Need at least ${t} tabs to tidy.`,{isError:!0});return}Q=!0,V(!0);try{await Tt(o,e)}catch(n){l.tidy.error("Tidy run failed.",n);let s=n instanceof Error?n.message:String(n);L(`Tidy failed: ${s}`,{isError:!0})}finally{Q=!1,Y()&&V(!1)}};var Pe=!1,wt=e=>{let{panel:t}=e;if(!t||Pe)return;let o=n=>{let s=n.target?.id===r.panel.ids.ungroup,i=e.activeGroup;if(s&&(n.preventDefault(),n.stopPropagation(),i)){let c=x(i),a=J(i);l.user.info(`Ungrouped ${a} tab(s) from "${c}".`),e.close()}};t.addEventListener("command",o,!0),h(()=>t.removeEventListener("command",o,!0)),Pe=!0},Re=e=>{let t=g.tabGroupMenu;if(!t){l.user.error("This Zen build has no native group edit panel.");return}if(t.openEditModal(e),r.panel.hideSaveAndClose){let o=p.getElementById(r.panel.ids.saveAndClose);o&&(o.hidden=!0)}r.panel.overrideUngroup&&wt(t)};var Be="http://www.w3.org/1999/xhtml",Fe=`.${r.ui.inlineInputClass}`,je=".tab-group-label",De=["font-family","font-size","font-weight","font-style","letter-spacing"],xt=[...De,"line-height","color","background-color","background-image","padding-top","padding-right","padding-bottom","padding-left","border-radius","height","text-align","text-shadow"],Et=2,Ct=8,k,_e=(e,t,o)=>{for(let n of o)t.style.setProperty(n,e.getPropertyValue(n))},Lt=(e,t)=>{let o=p.createElementNS(Be,"input");o.className=r.ui.inlineInputClass,o.value=t,o.setAttribute("aria-label","Rename group");let n=p.createElementNS(Be,"span");n.style.cssText="position: absolute; visibility: hidden; white-space: pre; pointer-events: none;";let s=getComputedStyle(e);return _e(s,o,xt),_e(s,n,De),o.style.boxSizing="content-box",o.style.flex="0 0 auto",{input:o,measure:n,fit:()=>{n.textContent=o.value;let c=Math.ceil(n.getBoundingClientRect().width)+Et;o.style.width=`${Math.max(c,Ct)}px`}}},kt=(e,t,o)=>{if(!(!o||o===t))try{z(e,o),l.user.info(`Renamed group "${t}" to "${o}".`)}catch(n){l.user.error(`Failed to rename group "${t}" to "${o}".`,n)}},Mt=(e,t)=>{if(k?.label===t){k.input.focus();return}k?.finish("discard");let o=x(e),{input:n,measure:s,fit:i}=Lt(t,o),c=p.documentElement,a=m=>{m.target!==n&&d("save")},d=m=>{k?.input===n&&(k=void 0,p.removeEventListener("mousedown",a,!0),s.remove(),n.remove(),c.classList.remove(r.ui.editingRootClass),t.style.removeProperty("display"),t.classList.remove(r.ui.editingLabelClass),m==="save"&&kt(e,o,n.value.trim()))};n.addEventListener("input",i),n.addEventListener("blur",()=>d("save")),n.addEventListener("keydown",m=>{m.stopPropagation(),(m.key==="Enter"||m.key==="Escape")&&(m.preventDefault(),d(m.key==="Enter"?"save":"discard"))}),p.addEventListener("mousedown",a,!0),c.classList.add(r.ui.editingRootClass),t.classList.add(r.ui.editingLabelClass),t.style.display="none",t.before(s,n),i(),k={label:t,input:n,finish:d},n.focus(),n.select()},Ue=e=>e.closest("tab-group"),Ze=e=>{let t=e.target;if(e.button!==0)return;if(t.closest(Fe)){e.stopPropagation();return}let o=t.closest(je),n=o&&Ue(o);n&&(e.preventDefault(),e.stopPropagation(),Mt(n,o))},He=e=>{let t=e.target.closest(`${je}, ${Fe}`),o=t&&Ue(t);o&&(e.preventDefault(),e.stopPropagation(),k?.finish("discard"),setTimeout(()=>Re(o),0))},We=()=>{p.addEventListener("click",Ze,!0),p.addEventListener("contextmenu",He,!0),h(()=>{p.removeEventListener("click",Ze,!0),p.removeEventListener("contextmenu",He,!0),k?.finish("discard")})};var u={el(e,t,o=""){let n=p.createElement(e);return n.className=t,n.textContent=o,n},field(e,t){let o=u.el("div","zen-tidy-tabs-field");return o.append(u.el("label","zen-tidy-tabs-label",e),t),o},input(e,{type:t="text",placeholder:o=""}={}){let n=u.el("input","zen-tidy-tabs-input");return n.type=t,n.value=e,n.placeholder=o,n},button(e,t,o){let n=u.el("button",`zen-tidy-tabs-btn ${t}`,e);return n.addEventListener("click",o),n},segmented(e,t,o){let n=t,s=u.el("div","zen-tidy-tabs-segment"),i=e.map(([a,d])=>{let m=u.el("button","zen-tidy-tabs-seg",d);return m.addEventListener("click",()=>{c(a),o?.(a)}),{value:a,button:m}}),c=a=>{n=a;for(let d of i)d.button.classList.toggle("active",d.value===a)};return c(t),s.append(...i.map(({button:a})=>a)),{el:s,value:()=>n}}};var St="button, [href], input, select, textarea, [tabindex]:not([tabindex='-1'])",te,Gt=(e,t)=>{let o=[...t.querySelectorAll(St)].filter(c=>!c.disabled&&c.offsetParent!==null),n=p.activeElement,s=e.shiftKey&&(n===o[0]||!t.contains(n)),i=!e.shiftKey&&n===o.at(-1);(s||i)&&(e.preventDefault(),o.at(s?-1:0)?.focus())},E=()=>{te?.()},Ke=e=>{E();let t=u.el("div","zen-tidy-tabs-overlay");t.id=r.ui.overlayId;let o=u.el("div","zen-tidy-tabs-modal");o.setAttribute("role","dialog"),o.setAttribute("aria-modal","true"),o.setAttribute("aria-label",e);let n=u.el("div","zen-tidy-tabs-modal-header"),s=u.el("button","zen-tidy-tabs-modal-close","✕");s.setAttribute("aria-label","Close"),s.addEventListener("click",E),n.append(u.el("div","zen-tidy-tabs-modal-title",e),s);let i=u.el("div","zen-tidy-tabs-modal-body"),c=u.el("div","zen-tidy-tabs-modal-footer");o.append(n,i,c),t.append(o),t.addEventListener("mousedown",d=>{d.target===t&&E()});let a=d=>{d.key==="Escape"?E():d.key==="Tab"&&Gt(d,o)};return p.addEventListener("keydown",a,!0),te=()=>{te=void 0,p.removeEventListener("keydown",a,!0),t.remove()},p.documentElement.append(t),requestAnimationFrame(()=>t.classList.add("open")),{body:i,footer:c}};h(E);var b={bg:"var(--zen-main-browser-background, #1f1e25)",elevated:"var(--zen-colors-tertiary, #2a2833)",border:"var(--zen-colors-border, #3a3845)",text:"var(--zen-primary-color, #ECECEC)",muted:"#9b99a6",accent:"var(--zen-primary-color, #6c5ce7)"},zt=`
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
    color: ${b.accent} !important;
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
    background: ${b.bg};
    color: ${b.text};
    border: 1px solid ${b.border};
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
    all: unset; cursor: pointer; color: ${b.muted};
    width: 22px; height: 22px; border-radius: 6px; text-align: center;
  }
  .zen-tidy-tabs-modal-close:hover { background: ${b.elevated}; color: ${b.text}; }
  .zen-tidy-tabs-modal-body { padding: 4px 16px 8px; display: flex; flex-direction: column; gap: 14px; }
  .zen-tidy-tabs-modal-footer {
    display: flex; align-items: center; gap: 8px;
    padding: 12px 16px 16px;
  }
  .zen-tidy-tabs-spacer { flex: 1; }

  .zen-tidy-tabs-field { display: flex; flex-direction: column; gap: 6px; }
  .zen-tidy-tabs-label { font-size: 11px; color: ${b.muted}; font-weight: 600; }
  .zen-tidy-tabs-input {
    all: unset; box-sizing: border-box; width: 100%;
    padding: 8px 10px; font-size: 13px;
    color: ${b.text};
    background: ${b.elevated};
    border: 1px solid ${b.border}; border-radius: 9px;
  }
  .zen-tidy-tabs-input:focus {
    border-color: ${b.accent};
  }

  .zen-tidy-tabs-segment {
    display: inline-flex; flex-wrap: wrap; padding: 3px; gap: 3px;
    background: ${b.elevated}; border: 1px solid ${b.border};
    border-radius: 10px;
  }
  .zen-tidy-tabs-seg {
    all: unset; cursor: pointer; padding: 5px 12px; font-size: 12px;
    color: ${b.muted}; border-radius: 7px; text-align: center;
  }
  .zen-tidy-tabs-seg.active { background: ${b.accent}; color: #fff; }

  .zen-tidy-tabs-hint { margin: 2px 0 0; font-size: 11px; color: ${b.muted}; }
  .zen-tidy-tabs-privacy-note { margin: 2px 0 0; font-size: 13px; line-height: 1.45; color: ${b.text}; }
  .zen-tidy-tabs-link { color: ${b.accent}; cursor: pointer; text-decoration: underline; }

  .zen-tidy-tabs-btn {
    all: unset; cursor: pointer; padding: 7px 14px; font-size: 13px; font-weight: 600;
    border-radius: 9px; color: ${b.text}; background: ${b.elevated};
    border: 1px solid ${b.border}; text-align: center;
  }
  .zen-tidy-tabs-btn:hover { filter: brightness(1.12); }
  .zen-tidy-tabs-btn.primary { background: ${b.accent}; border-color: transparent; color: #fff; }
  .zen-tidy-tabs-btn.ghost { background: transparent; }

  .${r.ui.inlineInputClass} {
    all: unset;
    box-sizing: border-box;
    min-width: 0; max-width: 100%;
    font: inherit;
    cursor: text;
    caret-color: ${b.accent};
  }

  /* BADGE-7: while renaming, stop Zen's empty sidebar from swallowing the mouse press */
  :root.${r.ui.editingRootClass} .zen-workspace-empty-space {
    -moz-window-dragging: no-drag;
  }
`,Nt=`
  .tab-group-label {
    background: transparent !important;
    color: var(--toolbox-textcolor, var(--toolbar-color, currentColor)) !important;
    opacity: .9;
    font-weight: 700 !important;
    letter-spacing: .01em;
    text-shadow: none !important;
  }
  .tab-group-label:hover { opacity: 1; }
`,qe=()=>p.getElementById(r.ui.styleId),A=()=>{let e=qe()??p.createElement("style");e.id=r.ui.styleId,e.textContent=zt+(v.labelStyle()==="text"?Nt:""),e.isConnected||((p.head??p.documentElement).append(e),h(()=>qe()?.remove()))};var oe="https://openrouter.ai/keys",Ye={detailed:"The tab's title and address (without the query string) are sent to the AI.",compact:"The tab's title and hostname are sent to the AI.",minimal:"Only the tab's title is sent to the AI."},Je=()=>{E(),typeof y.openTrustedLinkIn=="function"?y.openTrustedLinkIn(oe,"tab"):g.selectedTab=g.addTrustedTab(oe)},It=()=>{let e=u.el("a","zen-tidy-tabs-link","openrouter.ai/keys");e.href=oe,e.addEventListener("click",o=>{o.preventDefault(),Je()}),e.addEventListener("keydown",o=>{o.key===" "&&(o.preventDefault(),Je())});let t=u.el("p","zen-tidy-tabs-hint");return t.append("Key is stored locally. Get one at ",e,"."),t},ne=()=>{let{body:e,footer:t}=Ke("Zen Tidy Tabs Settings"),o=u.input(v.apiKey(),{type:"password",placeholder:"sk-or-v1-..."}),n=u.input(v.customModel(),{placeholder:r.api.defaultModel}),s=u.segmented([["filled","Colored"],["text","Text only"]],v.labelStyle()),i=u.el("p","zen-tidy-tabs-privacy-note",Ye[v.urlMode()]),c=u.segmented([["detailed","Detailed"],["compact","Compact"],["minimal","Minimal"]],v.urlMode(),d=>{i.textContent=Ye[d]});e.append(u.field("OpenRouter API key",o),u.field("Model",n),u.field("Group labels",s.el),u.field("Tab info sent to AI",c.el),i,It());let a=()=>{v.save({apiKey:o.value.trim(),model:n.value.trim(),labelStyle:s.value(),urlMode:c.value()}),l.user.info("Settings saved."),A(),E(),L("Settings saved.")};t.append(u.el("div","zen-tidy-tabs-spacer"),u.button("Cancel","ghost",E),u.button("Save settings","primary",a)),o.focus()};de();A();We();Le();Oe({onTidy:ee,onSettings:ne});y.zenTidyTabs={run:ee,settings:ne,mount:N,diagnose:q,injectStyles:A,collect:(e=!0)=>H({includeGrouped:e})};r.debug&&q();l.init.info("Ready — left-click the Tidy control to organize tabs; right-click it for settings.");})();
