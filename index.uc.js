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
"use strict";(()=>{var r={debug:!1,prefs:{apiKey:"zen-tidy-tabs.apikey",model:"zen-tidy-tabs.model",labelStyle:"zen-tidy-tabs.labelstyle",urlMode:"zen-tidy-tabs.urlmode"},api:{endpoint:"https://openrouter.ai/api/v1/chat/completions",defaultModel:"openai/gpt-4o-mini",maxTokens:2048,maxTokensCeiling:8192,tokensPerTab:24,tokensBuffer:256,temperature:0,seed:7,timeoutMs:9e4,errorBodyMaxChars:300,outputPreviewMaxChars:200,referer:"https://github.com/PCOffline/zen-tidy-tabs",title:"Zen Tidy Tabs"},ui:{controlId:"zen-tidy-tabs-button",styleId:"zen-tidy-tabs-style",overlayId:"zen-tidy-tabs-overlay",notificationValue:"zen-tidy-tabs-msg",label:"🧹 Tidy",busyLabel:"↻ Tidying…",tooltip:"Tidy tabs with AI",clearButtonClass:"zen-workspace-close-unpinned-tabs-button",editingLabelClass:"zen-tidy-tabs-inline-editing",editingRootClass:"zen-tidy-tabs-editing",inlineInputClass:"zen-tidy-tabs-inline-input"},panel:{hideSaveAndClose:!0,overrideUngroup:!0,ids:{saveAndClose:"tabGroupEditor_saveAndCloseGroup",ungroup:"tabGroupEditor_ungroupTabs"}},grouping:{colors:["blue","red","yellow","green","pink","purple","cyan","orange","gray"],minTabs:3,minGroups:2,maxGroups:8,targetTabsPerGroup:3},snapshot:{titleMax:160,urlMax:120},timing:{emptyCheckDelayMs:80,emptyCheckIntervalMs:150,emptyCheckMaxTries:6,emptyWatcherDebounceMs:500,notifyDurationMs:6e3,mountRetryMs:250,mountMaxAttempts:40}};var w=e=>{let t=`[Zen Tidy Tabs] [${e}]`;return{info:(...o)=>console.info(t,...o),warn:(...o)=>console.warn(t,...o),error:(...o)=>console.error(t,...o),debug:(...o)=>{r.debug&&console.debug(t,...o)}}},l={init:w("Initialization"),config:w("Config"),dom:w("DOM"),styles:w("Styles"),ai:w("AI"),groups:w("Groups"),tidy:w("Tidy"),user:w("User Interaction"),diagnose:w("Diagnostics")};var Ke=()=>{if(typeof window<"u"&&window.gBrowser)return window;try{let e=Services.wm.getMostRecentWindow("navigator:browser");return e?.gBrowser?e:null}catch(e){return l.init.error("Could not resolve a browser window via Services.wm; gBrowser is unavailable.",e),null}},$=Ke();if(!$){let e="No window with gBrowser found. Use the Browser Console (Ctrl+Shift+J) with devtools.chrome.enabled = true.";throw l.init.error(`Startup aborted: ${e}`),new Error(e)}var v=$,p=$.document,g=$.gBrowser;var x=e=>(e?.getAttribute("label")||e?.label||"").trim(),re=e=>e.color??e.getAttribute("color")??"",U=e=>[...e.tabs??e.querySelectorAll("tab, .tabbrowser-tab")],z=(e,t)=>{e.label=t,e.setAttribute("label",t)},se=(e,t)=>{e.color=t,e.setAttribute("color",t)},W=()=>v.gZenWorkspaces?.activeWorkspaceElement??p.querySelector("zen-workspace[active]")??g.selectedTab?.closest(".zen-workspace-tabs-section")??p.querySelector("zen-workspace"),M=()=>g.selectedTab?.closest(".zen-workspace-tabs-section")??p.querySelector(".zen-workspace-tabs-section[active]")??p.querySelector(".zen-workspace-tabs-section"),O=e=>[...e.querySelectorAll("tab-group, tab, .tabbrowser-tab")].find(t=>t.matches("tab-group, .tab-group")||!(t.pinned||t.hasAttribute("zen-essential")))??null,ie="toolbarbutton, button, label, span, hbox, vbox, toolbaritem, div, image, [label], [tooltiptext]",qe=(e,t)=>{try{return getComputedStyle(e,t).content??""}catch{return""}},P=e=>{let t=o=>(o??"").trim().toLowerCase()==="clear";return t(e.getAttribute("label"))||t(e.textContent)||e.children.length===0&&["::before","::after"].some(o=>/clear/i.test(qe(e,o)))},ae=e=>[...e.querySelectorAll(ie)].filter(P),R=()=>{for(let e of[W(),M(),p])for(let t of e?.querySelectorAll(ie)??[])if(P(t))return t;return null},C=e=>{if(!e)return"null";let t=e.id?`#${e.id}`:"",o=e.classList[0]?`.${e.classList[0]}`:"";return e.tagName.toLowerCase()+t+o};var Ye=12,Je=8,K=e=>{let t=[];for(let o=e;o&&t.length<Je;)t.unshift(C(o)),o=o.parentElement;return t.join(" > ")},q=()=>{let e=M(),t=ae(p);l.diagnose.info({addTabGroup:typeof g.addTabGroup,openTabs:g.tabs.length,selectedTab:K(g.selectedTab),activeSection:C(e),sectionChildren:[...e?.children??[]].map(C),firstNormalNode:C(e&&O(e)),clearControl:C(R()),clearCandidates:t.slice(0,Ye).map(K),newTabButton:K(p.querySelector("#tabs-newtab-button, [command='cmd_newNavigatorTab'], .tabs-newtab-button, #vertical-tabs-newtab-button"))})};var le=[],y=e=>{le.push(e)},Xe=()=>{for(let e of le.splice(0).reverse())try{e()}catch(t){l.init.warn("A teardown step failed; continuing.",t)}},ce=()=>{v.__zenTidyTabsTeardown?.(),v.__zenTidyTabsTeardown=Xe};var pe=(e,t)=>{let o=new Set(t),n=e.filter(i=>!o.has(i)),s=0;return()=>n.shift()??e[s++%e.length]??e[0]};var B="Other",G=e=>e.trim().toLowerCase(),Ve=e=>{let t=[e,e.match(/\{[\s\S]*\}/)?.[0]];for(let n of t)try{return JSON.parse(n??"")}catch{}let o=e.slice(0,r.api.outputPreviewMaxChars);throw new Error(`Could not parse model output: ${o}`)},Qe=e=>typeof e=="string"&&/^\d+$/.test(e)?Number(e):typeof e=="number"?e:-1,et=e=>{let t=new Map;for(let{name:o,tabs:n}of e){let s=G(o),i=t.get(s);t.set(s,{name:i?.name??o,tabs:[...i?.tabs??[],...n]})}return t},de=(e,t)=>{let o=Ve(e),n=Array.isArray(o?.groups)?o.groups:[],s=new Map(t.entries()),i=f=>{let S=Qe(f),ne=s.get(S);return ne!==void 0&&s.delete(S)?[ne]:[]},c=et(n.map(f=>({name:String(f?.name??"").trim()||"Group",tabs:(Array.isArray(f?.tabs)?f.tabs:[]).flatMap(i)})).filter(f=>f.tabs.length>0));if(c.size===0)throw new Error("the model's reply contained no usable groups.");let a=c.get(G(B))?.tabs??[];c.delete(G(B));let d=[...c.values()],m=d.filter(f=>f.tabs.length>1).length,T=[];for(let f of d)f.tabs.length>1||m-- >0?T.push(f):a.push(...f.tabs);return a.push(...s.values()),a.length>0&&(l.ai.debug(`Putting ${a.length} tab(s) in "${B}".`),T.push({name:B,tabs:a})),T};var tt=["detailed","compact","minimal"],ot=["filled","text"],_=e=>{try{return Services.prefs.getStringPref(e,"")}catch{return""}},Z=(e,t)=>{try{Services.prefs.setStringPref(e,t)}catch(o){l.config.error(`Failed to save preference "${e}".`,o)}},ue=(e,t)=>e.find(o=>o===t)??e[0],h={apiKey:()=>_(r.prefs.apiKey),model:()=>h.customModel()||r.api.defaultModel,customModel:()=>_(r.prefs.model).trim(),labelStyle:()=>ue(ot,_(r.prefs.labelStyle)),urlMode:()=>ue(tt,_(r.prefs.urlMode)),save(e){Z(r.prefs.apiKey,e.apiKey),Z(r.prefs.model,e.model),Z(r.prefs.labelStyle,e.labelStyle),Z(r.prefs.urlMode,e.urlMode)}};var me=(e,t)=>!e||t==="minimal"?"":t==="compact"?URL.parse(e)?.hostname??"":e.replace(/[?#].*$/s,"").replace(/^([\w+.-]+:\/\/)[^/]*@/,"$1").slice(0,r.snapshot.urlMax);var nt=e=>!(e.pinned||e.hidden||e.closing||e.hasAttribute("zen-empty-tab")||e.hasAttribute("zen-glance-tab")),rt=e=>{let t=v.gZenWorkspaces?.activeWorkspace,o=e.getAttribute("zen-workspace-id");return!t||!o||o===t},H=({includeGrouped:e=!0}={})=>g.tabs.filter(t=>nt(t)&&rt(t)&&(e||!t.group)),F=e=>!e.closing&&e.isConnected&&g.tabs.includes(e),be=e=>{let t=h.urlMode();return e.map((o,n)=>{let s=(o.label??"").slice(0,r.snapshot.titleMax),i=me(o.linkedBrowser?.currentURI?.spec??"",t),c=x(o.group);return{i:n,title:s,...i&&{url:i},...c&&{group:c}}})};var ge=e=>U(e).some(F),fe=e=>{for(let t of e)try{g.ungroupTab(t)}catch(o){l.groups.warn("Failed to detach a tab from its group.",o)}},ye=e=>{let t=g.tabGroupMenu;t?.activeGroup===e&&t.close(),e.remove(),g.tabContainer._invalidateCachedTabs?.()},Y=e=>{let t=U(e).filter(F);return fe(t),ge(e)||ye(e),t.filter(o=>o.group!==e).length},st=(e,t,o)=>{try{z(e,t),se(e,o)}catch(n){l.groups.debug(`Could not label the new group "${t}".`,n)}},it=(e,t,o)=>{fe(t.filter(s=>s.group));let n=[{label:e,color:o,insertBefore:t[0]},{label:e,color:o},{label:e,color:o,isUserTriggered:!0}];for(let s of n)try{let i=g.addTabGroup(t,s);if(i)return st(i,e,o),i}catch(i){l.groups.debug(`addTabGroup attempt failed for "${e}".`,i)}return l.groups.error(`Could not create "${e}" (${t.length} tab(s)).`),null},at=(e,t)=>{if(t.length!==0)try{e.addTabs(t)}catch(o){l.groups.warn(`Could not add tabs to "${x(e)}".`,o)}},lt=e=>{let t=new Map;for(let{group:o}of e){let n=G(x(o));o&&n&&!t.has(n)&&t.set(n,o)}return t},he=e=>{if(typeof g.addTabGroup!="function")throw new Error("gBrowser.addTabGroup is unavailable in this Zen build.");let t=e.map(({name:a,tabs:d})=>({name:a,key:G(a),tabs:d.filter(F)})).filter(a=>a.tabs.length>0),o=lt(t.flatMap(a=>a.tabs)),n=new Set(t.map(a=>a.key)),s=new Map;for(let[a,d]of o)n.has(a)?s.set(a,d):(z(d,""),Y(d));let i=pe(r.grouping.colors,[...s.values()].map(re)),c={realized:0,failed:0,sorted:0};for(let{name:a,key:d,tabs:m}of t){let T=s.get(d);T&&at(T,m.filter(S=>S.group!==T));let f=T??it(a,m,i());f?(c.realized++,c.sorted+=m.filter(S=>S.group===f).length):c.failed++}return c},ve=()=>{let e=M()??p;for(let t of e.querySelectorAll("tab-group")){let o=t.querySelector(`.${r.ui.editingLabelClass}`);!ge(t)&&!o&&ye(t)}},Te=()=>{let{emptyCheckDelayMs:e,emptyCheckIntervalMs:t,emptyCheckMaxTries:o}=r.timing;for(let n=0;n<o;n++)setTimeout(ve,e+n*t)},we=()=>{let e,t=new MutationObserver(()=>{e??=setTimeout(()=>{e=void 0,ve()},r.timing.emptyWatcherDebounceMs)});t.observe(p.getElementById("tabbrowser-tabs")??p.documentElement,{childList:!0,subtree:!0}),y(()=>{t.disconnect(),clearTimeout(e)})};var k=async(e,{isError:t=!1}={})=>{(t?l.tidy.error:l.tidy.info)(e);try{let o=g.getNotificationBox(),n=await o.appendNotification(r.ui.notificationValue,{label:`Zen Tidy Tabs: ${e}`,priority:t?o.PRIORITY_WARNING_HIGH:o.PRIORITY_INFO_LOW},[]);if(!n)return;setTimeout(()=>{try{o.removeNotification(n)}catch{}},r.timing.notifyDurationMs)}catch(o){l.tidy.debug("The notification box is unavailable.",o)}};var j=class extends Error{status;constructor(t,o){super(`OpenRouter ${t}: ${o}`),this.status=t}},xe=async(e,t)=>{let{endpoint:o,timeoutMs:n,errorBodyMaxChars:s,referer:i,title:c}=r.api,a=new AbortController,d=setTimeout(()=>a.abort(),n);try{let m=await fetch(o,{method:"POST",headers:{"Content-Type":"application/json",Authorization:`Bearer ${t}`,"HTTP-Referer":i,"X-Title":c},body:JSON.stringify(e),signal:a.signal});if(!m.ok){let T=(await m.text()).slice(0,s);throw new j(m.status,T)}return await m.json()}catch(m){throw a.signal.aborted?new Error(`OpenRouter request timed out after ${n/1e3}s`):m}finally{clearTimeout(d)}},ct=e=>e instanceof j&&e.status===400&&/response_format|json/i.test(e.message),Ee=e=>{if(e.error){let i=e.error.message||JSON.stringify(e.error);throw new Error(`API error: ${i}`)}let t=e.choices?.[0],o={model:e.model,usage:e.usage,finishReason:t?.finish_reason};if(t?.finish_reason==="length")throw l.ai.error("The model response was truncated.",o),new Error("Model response was truncated before completing the JSON (hit the output token limit). Try tidying fewer tabs or use a model with a larger output budget.");let n=t?.message?.content??"",s=(Array.isArray(n)?n.map(i=>i?.text??i?.content??"").join(""):n).trim();if(!s)throw l.ai.error("The model returned an empty completion.",{...o,reasoningOnly:!!t?.message?.reasoning}),new Error("Model returned empty content. Try a concrete instruct model (e.g. openai/gpt-4o-mini) instead of a free/reasoning router.");return s},Ce=async({apiKey:e,model:t,messages:o,schema:n,maxTokens:s})=>{let i={model:t,temperature:r.api.temperature,seed:r.api.seed,max_tokens:s,messages:o},c={type:"json_schema",json_schema:{name:"tidy_groups",strict:!0,schema:n}};for(let a of[c,{type:"json_object"}])try{return Ee(await xe({...i,response_format:a},e))}catch(d){if(!ct(d))throw d;l.ai.warn(`Model "${t}" rejected response_format=${a.type}; retrying with a looser contract.`)}return Ee(await xe(i,e))};var ke={type:"object",additionalProperties:!1,required:["groups"],properties:{groups:{type:"array",items:{type:"object",additionalProperties:!1,required:["name","tabs"],properties:{name:{type:"string"},tabs:{type:"array",items:{type:"integer"}}}}}}},pt=e=>{let{minGroups:t,maxGroups:o,targetTabsPerGroup:n}=r.grouping,s=Math.ceil(e/n);return Math.min(o,Math.max(t,s))},dt=`
- STABILITY: many tabs already have a "group" name. When a tab's current
group still makes sense, KEEP it there and reuse that exact name — do not
rename or reshuffle a sensible group just to change it. Prefer adding new
tabs into a fitting existing group over inventing a parallel one.
- REORGANIZE only with a clear reason: e.g. new tabs make a BROADER category
sensible (an existing "Cooking" group plus new chicken-care tabs becomes
"Chicken"), or the current split is clearly wrong. A broader, more accurate
category is worth moving older tabs for; cosmetic churn is not.`,ut=e=>{let t=e.length,o=t-1,n=pt(t),s=e.some(i=>i.group);return`You are "Tidy", an engine that organizes a browser sidebar's open tabs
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
- Merge near-duplicates (the same product, repeated searches) together.${s?dt:""}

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

Now output only the JSON object.`},Le=e=>[{role:"system",content:ut(e)},{role:"user",content:`<tabs>
${JSON.stringify(e)}
</tabs>`}];var D,J=!1,Me=!1,I=()=>p.getElementById(r.ui.controlId),Se=e=>{let t=J?r.ui.busyLabel:r.ui.label;e.textContent=t,e.setAttribute("label",t),e.style.pointerEvents=J?"none":""},Ge=e=>{let t=p.createElement(e?.tagName??"span");t.id=r.ui.controlId,Se(t),t.setAttribute("tooltiptext",r.ui.tooltip),t.title=r.ui.tooltip,e?(t.className=e.className,t.classList.remove(r.ui.clearButtonClass),t.dataset.twin="1"):t.className="zen-tidy-tabs-fallback";let o=(n,s)=>t.addEventListener(n,i=>{i.preventDefault(),i.stopPropagation(),s()});return o("click",()=>D?.onTidy()),o("command",()=>D?.onTidy()),o("contextmenu",()=>D?.onSettings()),t},mt=()=>{let e=I();return e?.dataset.twin==="1"&&e.nextElementSibling!==null&&P(e.nextElementSibling)&&(W()?.contains(e)??!1)},ze=()=>{if(mt())return!0;let e=R();return e?(I()?.remove(),e.before(Ge(e)),l.dom.info(`Tidy control mounted beside ${C(e)}.`),!0):!1},bt=()=>{let e=M(),t=I();if(t&&(!e||e.contains(t)))return!0;t?.remove();let o=e&&O(e);return o?.before(Ge(null)),!!o},gt=()=>{let e=v.gZenWorkspaces;if(Me||typeof e?.addChangeListeners!="function")return;let t=()=>{N()};e.addChangeListeners(t,{once:!1}),y(()=>e.removeChangeListeners(t)),Me=!0},N=()=>(gt(),ze()||bt()),Ne=e=>{D=e,y(()=>I()?.remove());let t=()=>{ze()},o=p.documentElement;if(o.addEventListener("mouseover",t,!0),y(()=>o.removeEventListener("mouseover",t,!0)),N())return;let{mountRetryMs:n,mountMaxAttempts:s}=r.timing,i=0,c=setInterval(()=>{let a=N();(a||++i>=s)&&clearInterval(c),!a&&i>=s&&l.dom.warn("Tidy control not placed yet; it will appear when you hover the tab separator.")},n);y(()=>clearInterval(c))},X=e=>{J=e;let t=I();t&&Se(t)};var V=!1,ft=e=>{let{maxTokens:t,maxTokensCeiling:o,tokensPerTab:n,tokensBuffer:s}=r.api,i=e*n+s;return Math.min(o,Math.max(t,i))},yt=async(e,t)=>{let o=h.model();l.tidy.info(`Tidying ${e.length} tab(s) with "${o}".`);let n=await Ce({apiKey:t,model:o,messages:Le(be(e)),schema:ke,maxTokens:ft(e.length)}),s=de(n,e);l.tidy.info("Grouping plan:",s.map(d=>`${d.name}(${d.tabs.length})`).join(", "));let{realized:i,failed:c,sorted:a}=he(s);if(Te(),i===0)throw new Error(c>0?"no groups could be created.":"the tabs were closed or left this workspace during the run.");c>0?k(`Tidied into ${i} groups; ${c} could not be created.`,{isError:!0}):k(`Sorted ${a} tabs into ${i} groups.`)},Q=async()=>{if(V){l.tidy.debug("Ignoring activation: a tidy run is already in progress.");return}let e=h.apiKey();if(!e){k(`Set your key in about:config → ${r.prefs.apiKey}`,{isError:!0});return}let{minTabs:t}=r.grouping,o=H();if(o.length<t){k(`Need at least ${t} tabs to tidy.`,{isError:!0});return}V=!0,X(!0);try{await yt(o,e)}catch(n){l.tidy.error("Tidy run failed.",n);let s=n instanceof Error?n.message:String(n);k(`Tidy failed: ${s}`,{isError:!0})}finally{V=!1,X(!1)}};var Ie=!1,ht=e=>{let{panel:t}=e;if(!t||Ie)return;let o=n=>{let s=n.target?.id===r.panel.ids.ungroup,i=e.activeGroup;if(s&&(n.preventDefault(),n.stopPropagation(),i)){let c=x(i),a=Y(i);l.user.info(`Ungrouped ${a} tab(s) from "${c}".`),e.close()}};t.addEventListener("command",o,!0),y(()=>t.removeEventListener("command",o,!0)),Ie=!0},Ae=e=>{let t=g.tabGroupMenu;if(!t){l.user.error("This Zen build has no native group edit panel.");return}if(t.openEditModal(e),r.panel.hideSaveAndClose){let o=p.getElementById(r.panel.ids.saveAndClose);o&&(o.hidden=!0)}r.panel.overrideUngroup&&ht(t)};var $e="http://www.w3.org/1999/xhtml",Be=`.${r.ui.inlineInputClass}`,_e=".tab-group-label",Ze=["font-family","font-size","font-weight","font-style","letter-spacing"],vt=[...Ze,"line-height","color","background-color","background-image","padding-top","padding-right","padding-bottom","padding-left","border-radius","height","text-align","text-shadow"],Tt=2,wt=8,L,Oe=(e,t,o)=>{for(let n of o)t.style.setProperty(n,e.getPropertyValue(n))},xt=(e,t)=>{let o=p.createElementNS($e,"input");o.className=r.ui.inlineInputClass,o.value=t,o.setAttribute("aria-label","Rename group");let n=p.createElementNS($e,"span");n.style.cssText="position: absolute; visibility: hidden; white-space: pre; pointer-events: none;";let s=getComputedStyle(e);return Oe(s,o,vt),Oe(s,n,Ze),o.style.boxSizing="content-box",o.style.flex="0 0 auto",{input:o,measure:n,fit:()=>{n.textContent=o.value;let c=Math.ceil(n.getBoundingClientRect().width)+Tt;o.style.width=`${Math.max(c,wt)}px`}}},Et=(e,t,o)=>{if(!(!o||o===t))try{z(e,o),l.user.info(`Renamed group "${t}" to "${o}".`)}catch(n){l.user.error(`Failed to rename group "${t}" to "${o}".`,n)}},Ct=(e,t)=>{if(L?.label===t){L.input.focus();return}L?.finish("discard");let o=x(e),{input:n,measure:s,fit:i}=xt(t,o),c=p.documentElement,a=m=>{m.target!==n&&d("save")},d=m=>{L?.input===n&&(L=void 0,p.removeEventListener("mousedown",a,!0),s.remove(),n.remove(),c.classList.remove(r.ui.editingRootClass),t.style.removeProperty("display"),t.classList.remove(r.ui.editingLabelClass),m==="save"&&Et(e,o,n.value.trim()))};n.addEventListener("input",i),n.addEventListener("blur",()=>d("save")),n.addEventListener("keydown",m=>{m.stopPropagation(),(m.key==="Enter"||m.key==="Escape")&&(m.preventDefault(),d(m.key==="Enter"?"save":"discard"))}),p.addEventListener("mousedown",a,!0),c.classList.add(r.ui.editingRootClass),t.classList.add(r.ui.editingLabelClass),t.style.display="none",t.before(s,n),i(),L={label:t,input:n,finish:d},n.focus(),n.select()},He=e=>e.closest("tab-group"),Pe=e=>{let t=e.target;if(e.button!==0)return;if(t.closest(Be)){e.stopPropagation();return}let o=t.closest(_e),n=o&&He(o);n&&(e.preventDefault(),e.stopPropagation(),Ct(n,o))},Re=e=>{let t=e.target.closest(`${_e}, ${Be}`),o=t&&He(t);o&&(e.preventDefault(),e.stopPropagation(),L?.finish("discard"),setTimeout(()=>Ae(o),0))},Fe=()=>{p.addEventListener("click",Pe,!0),p.addEventListener("contextmenu",Re,!0),y(()=>{p.removeEventListener("click",Pe,!0),p.removeEventListener("contextmenu",Re,!0),L?.finish("discard")})};var u={el(e,t,o=""){let n=p.createElement(e);return n.className=t,n.textContent=o,n},field(e,t){let o=u.el("div","zen-tidy-tabs-field");return o.append(u.el("label","zen-tidy-tabs-label",e),t),o},input(e,{type:t="text",placeholder:o=""}={}){let n=u.el("input","zen-tidy-tabs-input");return n.type=t,n.value=e,n.placeholder=o,n},button(e,t,o){let n=u.el("button",`zen-tidy-tabs-btn ${t}`,e);return n.addEventListener("click",o),n},segmented(e,t,o){let n=t,s=u.el("div","zen-tidy-tabs-segment"),i=e.map(([a,d])=>{let m=u.el("button","zen-tidy-tabs-seg",d);return m.addEventListener("click",()=>{c(a),o?.(a)}),{value:a,button:m}}),c=a=>{n=a;for(let d of i)d.button.classList.toggle("active",d.value===a)};return c(t),s.append(...i.map(({button:a})=>a)),{el:s,value:()=>n}}};var kt="button, [href], input, select, textarea, [tabindex]:not([tabindex='-1'])",ee,Lt=(e,t)=>{let o=[...t.querySelectorAll(kt)].filter(c=>!c.disabled&&c.offsetParent!==null),n=p.activeElement,s=e.shiftKey&&(n===o[0]||!t.contains(n)),i=!e.shiftKey&&n===o.at(-1);(s||i)&&(e.preventDefault(),o.at(s?-1:0)?.focus())},E=()=>{ee?.()},je=e=>{E();let t=u.el("div","zen-tidy-tabs-overlay");t.id=r.ui.overlayId;let o=u.el("div","zen-tidy-tabs-modal");o.setAttribute("role","dialog"),o.setAttribute("aria-modal","true"),o.setAttribute("aria-label",e);let n=u.el("div","zen-tidy-tabs-modal-header"),s=u.el("button","zen-tidy-tabs-modal-close","✕");s.setAttribute("aria-label","Close"),s.addEventListener("click",E),n.append(u.el("div","zen-tidy-tabs-modal-title",e),s);let i=u.el("div","zen-tidy-tabs-modal-body"),c=u.el("div","zen-tidy-tabs-modal-footer");o.append(n,i,c),t.append(o),t.addEventListener("mousedown",d=>{d.target===t&&E()});let a=d=>{d.key==="Escape"?E():d.key==="Tab"&&Lt(d,o)};return p.addEventListener("keydown",a,!0),ee=()=>{ee=void 0,p.removeEventListener("keydown",a,!0),t.remove()},p.documentElement.append(t),requestAnimationFrame(()=>t.classList.add("open")),{body:i,footer:c}};y(E);var b={bg:"var(--zen-main-browser-background, #1f1e25)",elevated:"var(--zen-colors-tertiary, #2a2833)",border:"var(--zen-colors-border, #3a3845)",text:"var(--zen-primary-color, #ECECEC)",muted:"#9b99a6",accent:"var(--zen-primary-color, #6c5ce7)"},Mt=`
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
`,St=`
  .tab-group-label {
    background: transparent !important;
    color: var(--toolbox-textcolor, var(--toolbar-color, currentColor)) !important;
    opacity: .9;
    font-weight: 700 !important;
    letter-spacing: .01em;
    text-shadow: none !important;
  }
  .tab-group-label:hover { opacity: 1; }
`,De=()=>p.getElementById(r.ui.styleId),A=()=>{let e=De()??p.createElement("style");e.id=r.ui.styleId,e.textContent=Mt+(h.labelStyle()==="text"?St:""),e.isConnected||((p.head??p.documentElement).append(e),y(()=>De()?.remove()))};var te="https://openrouter.ai/keys",Ue={detailed:"The tab's title and address (without the query string) are sent to the AI.",compact:"The tab's title and hostname are sent to the AI.",minimal:"Only the tab's title is sent to the AI."},We=()=>{E(),typeof v.openTrustedLinkIn=="function"?v.openTrustedLinkIn(te,"tab"):g.selectedTab=g.addTrustedTab(te)},Gt=()=>{let e=u.el("a","zen-tidy-tabs-link","openrouter.ai/keys");e.href=te,e.addEventListener("click",o=>{o.preventDefault(),We()}),e.addEventListener("keydown",o=>{o.key===" "&&(o.preventDefault(),We())});let t=u.el("p","zen-tidy-tabs-hint");return t.append("Key is stored locally. Get one at ",e,"."),t},oe=()=>{let{body:e,footer:t}=je("Zen Tidy Tabs Settings"),o=u.input(h.apiKey(),{type:"password",placeholder:"sk-or-v1-..."}),n=u.input(h.customModel(),{placeholder:r.api.defaultModel}),s=u.segmented([["filled","Colored"],["text","Text only"]],h.labelStyle()),i=u.el("p","zen-tidy-tabs-privacy-note",Ue[h.urlMode()]),c=u.segmented([["detailed","Detailed"],["compact","Compact"],["minimal","Minimal"]],h.urlMode(),d=>{i.textContent=Ue[d]});e.append(u.field("OpenRouter API key",o),u.field("Model",n),u.field("Group labels",s.el),u.field("Tab info sent to AI",c.el),i,Gt());let a=()=>{h.save({apiKey:o.value.trim(),model:n.value.trim(),labelStyle:s.value(),urlMode:c.value()}),l.user.info("Settings saved."),A(),E(),k("Settings saved.")};t.append(u.el("div","zen-tidy-tabs-spacer"),u.button("Cancel","ghost",E),u.button("Save settings","primary",a)),o.focus()};ce();A();Fe();we();Ne({onTidy:Q,onSettings:oe});v.zenTidyTabs={run:Q,settings:oe,mount:N,diagnose:q,injectStyles:A,collect:(e=!0)=>H({includeGrouped:e})};r.debug&&q();l.init.info("Ready — left-click the Tidy control to organize tabs; right-click it for settings.");})();
