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
"use strict";(()=>{var r={debug:!1,prefs:{apiKey:"zen-tidy-tabs.apikey",model:"zen-tidy-tabs.model",labelStyle:"zen-tidy-tabs.labelstyle",urlMode:"zen-tidy-tabs.urlmode"},api:{endpoint:"https://openrouter.ai/api/v1/chat/completions",defaultModel:"openai/gpt-4o-mini",maxTokens:2048,maxTokensCeiling:8192,tokensPerTab:24,tokensBuffer:256,temperature:0,seed:7,timeoutMs:9e4,errorBodyMaxChars:300,outputPreviewMaxChars:200,referer:"https://github.com/PCOffline/zen-tidy-tabs",title:"Zen Tidy Tabs"},ui:{controlId:"zen-tidy-tabs-button",styleId:"zen-tidy-tabs-style",overlayId:"zen-tidy-tabs-overlay",notificationValue:"zen-tidy-tabs-msg",label:"🧹 Tidy",busyLabel:"↻ Tidying…",tooltip:"Tidy tabs with AI",clearButtonClass:"zen-workspace-close-unpinned-tabs-button",editingLabelClass:"zen-tidy-tabs-inline-editing",editingRootClass:"zen-tidy-tabs-editing",inlineInputClass:"zen-tidy-tabs-inline-input"},panel:{hideSaveAndClose:!0,overrideUngroup:!0,ids:{saveAndClose:"tabGroupEditor_saveAndCloseGroup",ungroup:"tabGroupEditor_ungroupTabs"}},grouping:{colors:["blue","red","yellow","green","pink","purple","cyan","orange","gray"],minTabs:3,minGroups:2,maxGroups:8,targetTabsPerGroup:3},snapshot:{titleMax:160,urlMax:120},timing:{emptyCheckDelayMs:80,emptyCheckIntervalMs:150,emptyCheckMaxTries:6,emptyWatcherDebounceMs:500,notifyDurationMs:6e3,mountRetryMs:250,mountMaxAttempts:40}};var x=e=>{let t=`[Zen Tidy Tabs] [${e}]`;return{info:(...o)=>console.info(t,...o),warn:(...o)=>console.warn(t,...o),error:(...o)=>console.error(t,...o),debug:(...o)=>{r.debug&&console.debug(t,...o)}}},c={init:x("Initialization"),config:x("Config"),dom:x("DOM"),styles:x("Styles"),ai:x("AI"),groups:x("Groups"),tidy:x("Tidy"),user:x("User Interaction"),diagnose:x("Diagnostics")};var Qe=()=>{if(typeof window<"u"&&window.gBrowser)return window;try{let e=Services.wm.getMostRecentWindow("navigator:browser");return e?.gBrowser?e:null}catch(e){return c.init.error("Could not resolve a browser window via Services.wm; gBrowser is unavailable.",e),null}},O=Qe();if(!O){let e="No window with gBrowser found. Use the Browser Console (Ctrl+Shift+J) with devtools.chrome.enabled = true.";throw c.init.error(`Startup aborted: ${e}`),new Error(e)}var y=O,p=O.document,g=O.gBrowser;var E=e=>(e?.getAttribute("label")||e?.label||"").trim(),ae=e=>e.color??e.getAttribute("color")??"",R=e=>[...e.tabs??e.querySelectorAll("tab, .tabbrowser-tab")],z=(e,t)=>{e.label=t,e.setAttribute("label",t)},ie=(e,t)=>{e.color=t,e.setAttribute("color",t)},W=()=>y.gZenWorkspaces?.activeWorkspaceElement??p.querySelector("zen-workspace[active]")??g.selectedTab?.closest(".zen-workspace-tabs-section")??p.querySelector("zen-workspace"),S=()=>g.selectedTab?.closest(".zen-workspace-tabs-section")??p.querySelector(".zen-workspace-tabs-section[active]")??p.querySelector(".zen-workspace-tabs-section"),B=e=>[...e.querySelectorAll("tab-group, tab, .tabbrowser-tab")].find(t=>t.matches("tab-group, .tab-group")||!(t.pinned||t.hasAttribute("zen-essential")))??null,le="toolbarbutton, button, label, span, hbox, vbox, toolbaritem, div, image, [label], [tooltiptext]",et=(e,t)=>{try{return getComputedStyle(e,t).content??""}catch{return""}},_=e=>{let t=o=>(o??"").trim().toLowerCase()==="clear";return e.classList.contains(r.ui.clearButtonClass)||t(e.getAttribute("label"))||t(e.textContent)||e.children.length===0&&["::before","::after"].some(o=>/clear/i.test(et(e,o)))},ce=e=>[...e.querySelectorAll(le)].filter(_),Z=()=>{for(let e of[W(),S(),p]){let t=e?.querySelector(`.${r.ui.clearButtonClass}`);if(t)return t;for(let o of e?.querySelectorAll(le)??[])if(_(o))return o}return null},L=e=>{if(!e)return"null";let t=e.id?`#${e.id}`:"",o=e.classList[0]?`.${e.classList[0]}`:"";return e.tagName.toLowerCase()+t+o};var tt=12,ot=8,K=e=>{let t=[];for(let o=e;o&&t.length<ot;)t.unshift(L(o)),o=o.parentElement;return t.join(" > ")},q=()=>{let e=S(),t=ce(p);c.diagnose.info({addTabGroup:typeof g.addTabGroup,openTabs:g.tabs.length,selectedTab:K(g.selectedTab),activeSection:L(e),sectionChildren:[...e?.children??[]].map(L),firstNormalNode:L(e&&B(e)),clearControl:L(Z()),clearCandidates:t.slice(0,tt).map(K),newTabButton:K(p.querySelector("#tabs-newtab-button, [command='cmd_newNavigatorTab'], .tabs-newtab-button, #vertical-tabs-newtab-button"))})};var N="Other",T=e=>e.trim().toLowerCase(),Y=e=>T(e)===T(N),nt=e=>{let t=[e,e.match(/\{[\s\S]*\}/)?.[0]];for(let n of t)try{return JSON.parse(n??"")}catch{}let o=e.slice(0,r.api.outputPreviewMaxChars);throw new Error(`Could not parse model output: ${o}`)},rt=e=>typeof e=="string"&&/^\d+$/.test(e)?Number(e):typeof e=="number"?e:-1,st=e=>{let t=new Map;for(let{name:o,tabs:n}of e){let s=T(o),a=t.get(s);t.set(s,{name:a?.name??o,tabs:[...a?.tabs??[],...n]})}return t},pe=(e,t)=>{let o=nt(e),n=Array.isArray(o?.groups)?o.groups:[],s=new Map(t.entries()),a=f=>{let G=rt(f),se=s.get(G);return se!==void 0&&s.delete(G)?[se]:[]},i=st(n.map(f=>({name:String(f?.name??"").trim()||"Group",tabs:(Array.isArray(f?.tabs)?f.tabs:[]).flatMap(a)})).filter(f=>f.tabs.length>0));if(i.size===0)throw new Error("the model's reply contained no usable groups.");let l=i.get(T(N))?.tabs??[];i.delete(T(N));let d=[...i.values()],m=d.filter(f=>f.tabs.length>1).length,w=[];for(let f of d)f.tabs.length>1||m-- >0?w.push(f):l.push(...f.tabs);return l.push(...s.values()),l.length>0&&(c.ai.debug(`Putting ${l.length} tab(s) in "${N}".`),w.push({name:N,tabs:l})),w};var at=(e,t)=>{let o=e.tabs.filter(n=>t.tabs.includes(n)).length;return o*2>e.tabs.length&&o*2>t.tabs.length},de=(e,t)=>{let o=new Map(t.map(i=>[T(i.name),i])),n=new Set(e.map(i=>T(i.name))),s=t.filter(i=>!Y(i.name)&&!n.has(T(i.name))),a=new Map;for(let i of e){let l=o.get(T(i.name))??(Y(i.name)?void 0:s.find(d=>at(i,d)));l&&a.set(i,l)}return a};var ue=[],h=e=>{ue.push(e)},me=()=>{for(let e of ue.splice(0).reverse())try{e()}catch(t){c.init.warn("A teardown step failed; continuing.",t)}},J=()=>y.__zenTidyTabsTeardown===me,be=()=>{y.__zenTidyTabsTeardown?.(),y.__zenTidyTabsTeardown=me};var ge=(e,t)=>{let o=new Set(t),n=e.filter(a=>!o.has(a)),s=0;return()=>n.shift()??e[s++%e.length]??e[0]};var it=["detailed","compact","minimal"],lt=["filled","text"],H=e=>{try{return Services.prefs.getStringPref(e,"")}catch{return""}},F=(e,t)=>{try{Services.prefs.setStringPref(e,t)}catch(o){c.config.error(`Failed to save preference "${e}".`,o)}},fe=(e,t)=>e.find(o=>o===t)??e[0],v={apiKey:()=>H(r.prefs.apiKey),model:()=>v.customModel()||r.api.defaultModel,customModel:()=>H(r.prefs.model).trim(),labelStyle:()=>fe(lt,H(r.prefs.labelStyle)),urlMode:()=>fe(it,H(r.prefs.urlMode)),save(e){F(r.prefs.apiKey,e.apiKey),F(r.prefs.model,e.model),F(r.prefs.labelStyle,e.labelStyle),F(r.prefs.urlMode,e.urlMode)}};var ye=(e,t)=>!e||t==="minimal"?"":t==="compact"?URL.parse(e)?.hostname??"":e.replace(/[?#].*$/s,"").replace(/^([\w+.-]+:\/\/)[^/]*@/,"$1").slice(0,r.snapshot.urlMax);var ct=e=>!(e.pinned||e.hidden||e.closing||e.hasAttribute("zen-empty-tab")||e.hasAttribute("zen-glance-tab")||e.group?.hasAttribute("split-view-group")),pt=e=>{let t=y.gZenWorkspaces?.activeWorkspace,o=e.getAttribute("zen-workspace-id");return!t||!o||o===t},j=({includeGrouped:e=!0}={})=>g.tabs.filter(t=>ct(t)&&pt(t)&&(e||!t.group)),I=e=>!e.closing&&e.isConnected&&g.tabs.includes(e),he=e=>{let t=v.urlMode();return e.map((o,n)=>{let s=(o.label??"").slice(0,r.snapshot.titleMax),a=ye(o.linkedBrowser?.currentURI?.spec??"",t),i=E(o.group);return{i:n,title:s,...a&&{url:a},...i&&{group:i}}})};var ve=e=>R(e).some(I),Te=e=>{for(let t of e)try{g.ungroupTab(t)}catch(o){c.groups.warn("Failed to detach a tab from its group.",o)}},we=e=>{let t=g.tabGroupMenu;t?.activeGroup===e&&t.close(),e.remove(),g.tabContainer._invalidateCachedTabs?.()},X=e=>{let t=R(e).filter(I);return Te(t),ve(e)||we(e),t.filter(o=>o.group!==e).length},dt=(e,t,o)=>{try{z(e,t),ie(e,o)}catch(n){c.groups.debug(`Could not label the new group "${t}".`,n)}},ut=(e,t,o)=>{Te(t.filter(s=>s.group));let n=[{label:e,color:o,insertBefore:t[0]},{label:e,color:o},{label:e,color:o,isUserTriggered:!0}];for(let s of n)try{let a=g.addTabGroup(t,s);if(a)return dt(a,e,o),a}catch(a){c.groups.debug(`addTabGroup attempt failed for "${e}".`,a)}return c.groups.error(`Could not create "${e}" (${t.length} tab(s)).`),null},mt=(e,t)=>{if(t.length!==0)try{e.addTabs(t)}catch(o){c.groups.warn(`Could not add tabs to "${E(e)}".`,o)}},bt=e=>{let t=new Map;for(let{group:o}of e){let n=E(o),s=T(n);if(o&&s&&!t.has(s)){let a=R(o).filter(I);t.set(s,{name:n,tabs:a,element:o})}}return[...t.values()]},xe=e=>{if(typeof g.addTabGroup!="function")throw new Error("gBrowser.addTabGroup is unavailable in this Zen build.");let t=e.map(({name:l,tabs:d})=>({name:l,tabs:d.filter(I)})).filter(l=>l.tabs.length>0),o=bt(t.flatMap(l=>l.tabs)),n=de(t,o),s=new Set(n.values());for(let l of o)s.has(l)||(z(l.element,""),X(l.element));let a=ge(r.grouping.colors,[...s].map(l=>ae(l.element))),i={realized:0,failed:0,sorted:0};for(let l of t){let{name:d,tabs:m}=l,w=n.get(l);w&&(T(w.name)!==T(d)&&z(w.element,d),mt(w.element,m.filter(G=>G.group!==w.element)));let f=w?.element??ut(d,m,a());f?(i.realized++,i.sorted+=m.filter(G=>G.group===f).length):i.failed++}return i},Ee=()=>{let e=S()??p;for(let t of e.querySelectorAll("tab-group")){let o=t.querySelector(`.${r.ui.editingLabelClass}`);!ve(t)&&!o&&we(t)}},Ce=[],Le=()=>{for(let e of Ce)clearTimeout(e)},Me=()=>{let{emptyCheckDelayMs:e,emptyCheckIntervalMs:t,emptyCheckMaxTries:o}=r.timing;Le(),Ce=Array.from({length:o},(n,s)=>setTimeout(Ee,e+s*t))},ke=()=>{let e,t=new MutationObserver(()=>{e??=setTimeout(()=>{e=void 0,Ee()},r.timing.emptyWatcherDebounceMs)});t.observe(p.getElementById("tabbrowser-tabs")??p.documentElement,{childList:!0,subtree:!0}),h(()=>{t.disconnect(),clearTimeout(e),Le()})};var M=async(e,{isError:t=!1}={})=>{(t?c.tidy.error:c.tidy.info)(e);try{let o=g.getNotificationBox(),n=await o.appendNotification(r.ui.notificationValue,{label:`Zen Tidy Tabs: ${e}`,priority:t?o.PRIORITY_WARNING_HIGH:o.PRIORITY_INFO_LOW},[]);if(!n)return;setTimeout(()=>{try{o.removeNotification(n)}catch{}},r.timing.notifyDurationMs)}catch(o){c.tidy.debug("The notification box is unavailable.",o)}};var D=class extends Error{status;constructor(t,o){super(`OpenRouter ${t}: ${o}`),this.status=t}},Se=async(e,t)=>{let{endpoint:o,timeoutMs:n,errorBodyMaxChars:s,referer:a,title:i}=r.api,l=new AbortController,d=setTimeout(()=>l.abort(),n);try{let m=await fetch(o,{method:"POST",headers:{"Content-Type":"application/json",Authorization:`Bearer ${t}`,"HTTP-Referer":a,"X-Title":i},body:JSON.stringify(e),signal:l.signal});if(!m.ok){let w=(await m.text()).slice(0,s);throw new D(m.status,w)}return await m.json()}catch(m){throw l.signal.aborted?new Error(`OpenRouter request timed out after ${n/1e3}s`):m}finally{clearTimeout(d)}},gt=e=>e instanceof D&&e.status===400&&/response_format|json/i.test(e.message),Ge=e=>{if(e.error){let a=e.error.message||JSON.stringify(e.error);throw new Error(`API error: ${a}`)}let t=e.choices?.[0],o={model:e.model,usage:e.usage,finishReason:t?.finish_reason};if(t?.finish_reason==="length")throw c.ai.error("The model response was truncated.",o),new Error("Model response was truncated before completing the JSON (hit the output token limit). Try tidying fewer tabs or use a model with a larger output budget.");let n=t?.message?.content??"",s=(Array.isArray(n)?n.map(a=>a?.text??a?.content??"").join(""):n).trim();if(!s)throw c.ai.error("The model returned an empty completion.",{...o,reasoningOnly:!!t?.message?.reasoning}),new Error("Model returned empty content. Try a concrete instruct model (e.g. openai/gpt-4o-mini) instead of a free/reasoning router.");return s},ze=async({apiKey:e,model:t,messages:o,schema:n,maxTokens:s})=>{let a={model:t,temperature:r.api.temperature,seed:r.api.seed,max_tokens:s,messages:o},i={type:"json_schema",json_schema:{name:"tidy_groups",strict:!0,schema:n}};for(let l of[i,{type:"json_object"}])try{return Ge(await Se({...a,response_format:l},e))}catch(d){if(!gt(d))throw d;c.ai.warn(`Model "${t}" rejected response_format=${l.type}; retrying with a looser contract.`)}return Ge(await Se(a,e))};var Ne={type:"object",additionalProperties:!1,required:["groups"],properties:{groups:{type:"array",items:{type:"object",additionalProperties:!1,required:["name","tabs"],properties:{name:{type:"string"},tabs:{type:"array",items:{type:"integer"}}}}}}},ft=e=>{let{minGroups:t,maxGroups:o,targetTabsPerGroup:n}=r.grouping,s=Math.ceil(e/n);return Math.min(o,Math.max(t,s))},yt=`
- STABILITY: many tabs already have a "group" name. When a tab's current
group still makes sense, KEEP it there and reuse that exact name — do not
rename or reshuffle a sensible group just to change it. Prefer adding new
tabs into a fitting existing group over inventing a parallel one.
- REORGANIZE only with a clear reason: e.g. new tabs make a BROADER category
sensible (an existing "Cooking" group plus new chicken-care tabs becomes
"Chicken"), or the current split is clearly wrong. A broader, more accurate
category is worth moving older tabs for; cosmetic churn is not.`,ht=e=>{let t=e.length,o=t-1,n=ft(t),s=e.some(a=>a.group);return`You are "Tidy", an engine that organizes a browser sidebar's open tabs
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
- Merge near-duplicates (the same product, repeated searches) together.${s?yt:""}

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

Now output only the JSON object.`},Ie=e=>[{role:"system",content:ht(e)},{role:"user",content:`<tabs>
${JSON.stringify(e)}
</tabs>`}];var U,V=!1,Ae=!1,$=()=>p.getElementById(r.ui.controlId),$e=e=>{let t=V?r.ui.busyLabel:r.ui.label;e.textContent=t,e.setAttribute("label",t),e.style.pointerEvents=V?"none":""},Pe=e=>{let t=p.createElement(e?.tagName??"span");t.id=r.ui.controlId,$e(t),t.setAttribute("tooltiptext",r.ui.tooltip),t.title=r.ui.tooltip,e?(t.className=e.className,t.classList.remove(r.ui.clearButtonClass),t.dataset.twin="1"):t.className="zen-tidy-tabs-fallback";let o=(n,s)=>t.addEventListener(n,a=>{a.preventDefault(),a.stopPropagation(),s()});return o("click",()=>U?.onTidy()),o("command",()=>U?.onTidy()),o("contextmenu",()=>U?.onSettings()),t},vt=()=>{let e=$();return e?.dataset.twin==="1"&&e.nextElementSibling!==null&&_(e.nextElementSibling)&&(W()?.contains(e)??!1)},Oe=()=>{if(vt())return!0;let e=Z();return e?($()?.remove(),e.before(Pe(e)),c.dom.info(`Tidy control mounted beside ${L(e)}.`),!0):!1},Tt=()=>{let e=S(),t=$();if(t&&(!e||e.contains(t)))return!0;t?.remove();let o=e&&B(e);return o?.before(Pe(null)),!!o},wt=()=>{let e=y.gZenWorkspaces;if(Ae||typeof e?.addChangeListeners!="function")return;let t=()=>{A()};e.addChangeListeners(t,{once:!1}),h(()=>e.removeChangeListeners(t)),Ae=!0},A=()=>(wt(),Oe()||Tt()),Re=e=>{U=e,h(()=>$()?.remove());let t=()=>{Oe()},o=p.documentElement;if(o.addEventListener("mouseover",t,!0),h(()=>o.removeEventListener("mouseover",t,!0)),A())return;let{mountRetryMs:n,mountMaxAttempts:s}=r.timing,a=0,i=setInterval(()=>{let l=A();(l||++a>=s)&&clearInterval(i),!l&&a>=s&&c.dom.warn("Tidy control not placed yet; it will appear when you hover the tab separator.")},n);h(()=>clearInterval(i))},Q=e=>{V=e;let t=$();t&&$e(t)};var ee=!1,xt=e=>{let{maxTokens:t,maxTokensCeiling:o,tokensPerTab:n,tokensBuffer:s}=r.api,a=e*n+s;return Math.min(o,Math.max(t,a))},Et=async(e,t)=>{let o=v.model();c.tidy.info(`Tidying ${e.length} tab(s) with "${o}".`);let n=await ze({apiKey:t,model:o,messages:Ie(he(e)),schema:Ne,maxTokens:xt(e.length)});if(!J())throw new Error("the script was reloaded during the run.");let s=pe(n,e);c.tidy.info("Grouping plan:",s.map(d=>`${d.name}(${d.tabs.length})`).join(", "));let{realized:a,failed:i,sorted:l}=xe(s);if(Me(),a===0)throw new Error(i>0?"no groups could be created.":"the tabs were closed or left this workspace during the run.");i>0?M(`Tidied into ${a} groups; ${i} could not be created.`,{isError:!0}):M(`Sorted ${l} tabs into ${a} groups.`)},te=async()=>{if(ee){c.tidy.debug("Ignoring activation: a tidy run is already in progress.");return}let e=v.apiKey();if(!e){M(`Set your key in about:config → ${r.prefs.apiKey}`,{isError:!0});return}let{minTabs:t}=r.grouping,o=j();if(o.length<t){M(`Need at least ${t} tabs to tidy.`,{isError:!0});return}ee=!0,Q(!0);try{await Et(o,e)}catch(n){c.tidy.error("Tidy run failed.",n);let s=n instanceof Error?n.message:String(n);M(`Tidy failed: ${s}`,{isError:!0})}finally{ee=!1,J()&&Q(!1)}};var Be=!1,Ct=e=>{let{panel:t}=e;if(!t||Be)return;let o=n=>{let s=n.target?.id===r.panel.ids.ungroup,a=e.activeGroup;if(s&&(n.preventDefault(),n.stopPropagation(),a)){let i=E(a),l=X(a);c.user.info(`Ungrouped ${l} tab(s) from "${i}".`),e.close()}};t.addEventListener("command",o,!0),h(()=>t.removeEventListener("command",o,!0)),Be=!0},_e=e=>{let t=g.tabGroupMenu;if(!t){c.user.error("This Zen build has no native group edit panel.");return}if(t.openEditModal(e),r.panel.hideSaveAndClose){let o=p.getElementById(r.panel.ids.saveAndClose);o&&(o.hidden=!0)}r.panel.overrideUngroup&&Ct(t)};var Ze="http://www.w3.org/1999/xhtml",De=`.${r.ui.inlineInputClass}`,Ue=".tab-group-label",We=["font-family","font-size","font-weight","font-style","letter-spacing"],Lt=[...We,"line-height","color","background-color","background-image","padding-top","padding-right","padding-bottom","padding-left","border-radius","height","text-align","text-shadow"],Mt=2,kt=8,k,He=(e,t,o)=>{for(let n of o)t.style.setProperty(n,e.getPropertyValue(n))},St=(e,t)=>{let o=p.createElementNS(Ze,"input");o.className=r.ui.inlineInputClass,o.value=t,o.setAttribute("aria-label","Rename group");let n=p.createElementNS(Ze,"span");n.style.cssText="position: absolute; visibility: hidden; white-space: pre; pointer-events: none;";let s=getComputedStyle(e);return He(s,o,Lt),He(s,n,We),o.style.boxSizing="content-box",o.style.flex="0 0 auto",{input:o,measure:n,fit:()=>{n.textContent=o.value;let i=Math.ceil(n.getBoundingClientRect().width)+Mt;o.style.width=`${Math.max(i,kt)}px`}}},Gt=(e,t,o)=>{if(!(!o||o===t))try{z(e,o),c.user.info(`Renamed group "${t}" to "${o}".`)}catch(n){c.user.error(`Failed to rename group "${t}" to "${o}".`,n)}},zt=(e,t)=>{if(k?.label===t){k.input.focus();return}k?.finish("discard");let o=E(e),{input:n,measure:s,fit:a}=St(t,o),i=p.documentElement,l=m=>{m.target!==n&&d("save")},d=m=>{k?.input===n&&(k=void 0,p.removeEventListener("mousedown",l,!0),s.remove(),n.remove(),i.classList.remove(r.ui.editingRootClass),t.style.removeProperty("display"),t.classList.remove(r.ui.editingLabelClass),m==="save"&&Gt(e,o,n.value.trim()))};n.addEventListener("input",a),n.addEventListener("blur",()=>d("save")),n.addEventListener("keydown",m=>{m.stopPropagation(),(m.key==="Enter"||m.key==="Escape")&&(m.preventDefault(),d(m.key==="Enter"?"save":"discard"))}),p.addEventListener("mousedown",l,!0),i.classList.add(r.ui.editingRootClass),t.classList.add(r.ui.editingLabelClass),t.style.display="none",t.before(s,n),a(),k={label:t,input:n,finish:d},n.focus(),n.select()},Ke=e=>e.closest("tab-group"),Fe=e=>{let t=e.target;if(e.button!==0)return;if(t.closest(De)){e.stopPropagation();return}let o=t.closest(Ue),n=o&&Ke(o);n&&(e.preventDefault(),e.stopPropagation(),zt(n,o))},je=e=>{let t=e.target.closest(`${Ue}, ${De}`),o=t&&Ke(t);o&&(e.preventDefault(),e.stopPropagation(),k?.finish("discard"),setTimeout(()=>_e(o),0))},qe=()=>{p.addEventListener("click",Fe,!0),p.addEventListener("contextmenu",je,!0),h(()=>{p.removeEventListener("click",Fe,!0),p.removeEventListener("contextmenu",je,!0),k?.finish("discard")})};var u={el(e,t,o=""){let n=p.createElement(e);return n.className=t,n.textContent=o,n},field(e,t){let o=u.el("div","zen-tidy-tabs-field");return o.append(u.el("label","zen-tidy-tabs-label",e),t),o},input(e,{type:t="text",placeholder:o=""}={}){let n=u.el("input","zen-tidy-tabs-input");return n.type=t,n.value=e,n.placeholder=o,n},button(e,t,o){let n=u.el("button",`zen-tidy-tabs-btn ${t}`,e);return n.addEventListener("click",o),n},segmented(e,t,o){let n=t,s=u.el("div","zen-tidy-tabs-segment"),a=e.map(([l,d])=>{let m=u.el("button","zen-tidy-tabs-seg",d);return m.addEventListener("click",()=>{i(l),o?.(l)}),{value:l,button:m}}),i=l=>{n=l;for(let d of a)d.button.classList.toggle("active",d.value===l)};return i(t),s.append(...a.map(({button:l})=>l)),{el:s,value:()=>n}}};var Nt="button, [href], input, select, textarea, [tabindex]:not([tabindex='-1'])",oe,It=(e,t)=>{let o=[...t.querySelectorAll(Nt)].filter(i=>!i.disabled&&i.offsetParent!==null),n=p.activeElement,s=e.shiftKey&&(n===o[0]||!t.contains(n)),a=!e.shiftKey&&n===o.at(-1);(s||a)&&(e.preventDefault(),o.at(s?-1:0)?.focus())},C=()=>{oe?.()},Ye=e=>{C();let t=u.el("div","zen-tidy-tabs-overlay");t.id=r.ui.overlayId;let o=u.el("div","zen-tidy-tabs-modal");o.setAttribute("role","dialog"),o.setAttribute("aria-modal","true"),o.setAttribute("aria-label",e);let n=u.el("div","zen-tidy-tabs-modal-header"),s=u.el("button","zen-tidy-tabs-modal-close","✕");s.setAttribute("aria-label","Close"),s.addEventListener("click",C),n.append(u.el("div","zen-tidy-tabs-modal-title",e),s);let a=u.el("div","zen-tidy-tabs-modal-body"),i=u.el("div","zen-tidy-tabs-modal-footer");o.append(n,a,i),t.append(o),t.addEventListener("mousedown",d=>{d.target===t&&C()});let l=d=>{d.key==="Escape"?C():d.key==="Tab"&&It(d,o)};return p.addEventListener("keydown",l,!0),oe=()=>{oe=void 0,p.removeEventListener("keydown",l,!0),t.remove()},p.documentElement.append(t),requestAnimationFrame(()=>t.classList.add("open")),{body:a,footer:i}};h(C);var b={bg:"var(--zen-main-browser-background, #1f1e25)",elevated:"var(--zen-colors-tertiary, #2a2833)",border:"var(--zen-colors-border, #3a3845)",text:"var(--zen-primary-color, #ECECEC)",muted:"#9b99a6",accent:"var(--zen-primary-color, #6c5ce7)"},At=`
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
`,$t=`
  .tab-group-label {
    background: transparent !important;
    color: var(--toolbox-textcolor, var(--toolbar-color, currentColor)) !important;
    opacity: .9;
    font-weight: 700 !important;
    letter-spacing: .01em;
    text-shadow: none !important;
  }
  .tab-group-label:hover { opacity: 1; }
`,Je=()=>p.getElementById(r.ui.styleId),P=()=>{let e=Je()??p.createElement("style");e.id=r.ui.styleId,e.textContent=At+(v.labelStyle()==="text"?$t:""),e.isConnected||((p.head??p.documentElement).append(e),h(()=>Je()?.remove()))};var ne="https://openrouter.ai/keys",Xe={detailed:"The tab's title and address (without the query string) are sent to the AI.",compact:"The tab's title and hostname are sent to the AI.",minimal:"Only the tab's title is sent to the AI."},Ve=()=>{C(),typeof y.openTrustedLinkIn=="function"?y.openTrustedLinkIn(ne,"tab"):g.selectedTab=g.addTrustedTab(ne)},Pt=()=>{let e=u.el("a","zen-tidy-tabs-link","openrouter.ai/keys");e.href=ne,e.addEventListener("click",o=>{o.preventDefault(),Ve()}),e.addEventListener("keydown",o=>{o.key===" "&&(o.preventDefault(),Ve())});let t=u.el("p","zen-tidy-tabs-hint");return t.append("Key is stored locally. Get one at ",e,"."),t},re=()=>{let{body:e,footer:t}=Ye("Zen Tidy Tabs Settings"),o=u.input(v.apiKey(),{type:"password",placeholder:"sk-or-v1-..."}),n=u.input(v.customModel(),{placeholder:r.api.defaultModel}),s=u.segmented([["filled","Colored"],["text","Text only"]],v.labelStyle()),a=u.el("p","zen-tidy-tabs-privacy-note",Xe[v.urlMode()]),i=u.segmented([["detailed","Detailed"],["compact","Compact"],["minimal","Minimal"]],v.urlMode(),d=>{a.textContent=Xe[d]});e.append(u.field("OpenRouter API key",o),u.field("Model",n),u.field("Group labels",s.el),u.field("Tab info sent to AI",i.el),a,Pt());let l=()=>{v.save({apiKey:o.value.trim(),model:n.value.trim(),labelStyle:s.value(),urlMode:i.value()}),c.user.info("Settings saved."),P(),C(),M("Settings saved.")};t.append(u.el("div","zen-tidy-tabs-spacer"),u.button("Cancel","ghost",C),u.button("Save settings","primary",l)),o.focus()};be();P();qe();ke();Re({onTidy:te,onSettings:re});y.zenTidyTabs={run:te,settings:re,mount:A,diagnose:q,injectStyles:P,collect:(e=!0)=>j({includeGrouped:e})};r.debug&&q();c.init.info("Ready — left-click the Tidy control to organize tabs; right-click it for settings.");})();
