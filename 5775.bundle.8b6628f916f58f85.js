"use strict";(globalThis.rspackChunk=globalThis.rspackChunk||[]).push([[5775],{44050(e,r,t){t.d(r,{OY:()=>o,f2:()=>d});var l=t(86326),i=t(8052),a=t(52292);let o="#fbbf24";function n({viewportId:e,servicesManager:r}){(0,l.useSyncExternalStore)(i.Q.subscribe,i.Q.getVersion);let t=r.services.cornerstoneViewportService.getCornerstoneViewport(e),d=t?.getCurrentImageId?.();return i.Q.has(d)?l.createElement("span",{"data-cy":"leniewer-key-image-badge",className:"lw-key-badge",style:{color:o,background:"rgba(251, 191, 36, 0.18)"}},l.createElement(a.In,{name:"star",size:12}),"Key image"):null}let d={id:"LeniewerKeyImageBadge",title:"Key image",contentF:e=>l.createElement(n,{viewportId:e.viewportId,servicesManager:e.servicesManager})}},8052(e,r,t){t.d(r,{Q:()=>d});let l="leniewer.keyImages.v1",i=new Set,a=function(){try{return JSON.parse(localStorage.getItem(l)??"[]")}catch{return[]}}(),o=0;function n(e){a=e.length>500?e.slice(e.length-500):e,o+=1;try{localStorage.setItem(l,JSON.stringify(a))}catch{}i.forEach(e=>e())}let d={list:e=>e?a.filter(r=>e.includes(r.studyInstanceUid)):a,has:e=>!!e&&a.some(r=>r.imageId===e),toggle:e=>a.some(r=>r.imageId===e.imageId)?(n(a.filter(r=>r.imageId!==e.imageId)),!1):(n([...a,e]),!0),add(e){let r=e.filter(e=>!a.some(r=>r.imageId===e.imageId));r.length&&n([...a,...r])},remove(e){n(a.filter(r=>r.imageId!==e))},clear(e){n(a.filter(r=>!e.includes(r.studyInstanceUid)))},subscribe:e=>(i.add(e),()=>i.delete(e)),getVersion:()=>o}},64683(e,r,t){t.d(r,{J:()=>n,N:()=>d});let l="leniewer.prefs.v1",i={cornerText:!0,ribbonLabels:!0},a=new Set,o="u">typeof localStorage?function(){try{return{...i,...JSON.parse(localStorage.getItem(l)??"{}")}}catch{return{...i}}}():{...i};function n(e=o){"u">typeof document&&(document.body.classList.toggle("leniewer-no-corner-text",!e.cornerText),document.body.classList.toggle("leniewer-compact-ribbon",!e.ribbonLabels))}let d={get:()=>o,defaults:()=>({...i}),replace(e){o={...i,...e};try{localStorage.setItem(l,JSON.stringify(o))}catch{}n(o),a.forEach(e=>e(o))},set(e){o={...o,...e};try{localStorage.setItem(l,JSON.stringify(o))}catch{}n(o),a.forEach(e=>e(o))},reset(){try{localStorage.removeItem(l)}catch{}n(o={...i}),a.forEach(e=>e(o))},subscribe:e=>(a.add(e),()=>a.delete(e))}},48723(e,r,t){t.d(r,{Dp:()=>l,iO:()=>a,tN:()=>o});let l=[{id:"leniewer.navigate",label:"Navigate"},{id:"leniewer.image",label:"Image"},{id:"leniewer.measure",label:"Measure"},{id:"leniewer.annotate",label:"Annotate"},{id:"leniewer.views",label:"Views"},{id:"leniewer.compare",label:"Compare"}],i=(e,r,t,l,i)=>({id:e,uiType:"ohif.toolButton",props:{icon:t,label:l,tooltip:i,protocolId:r,commands:{commandName:"toggleHangingProtocol",commandOptions:{protocolId:r}},evaluate:"evaluate.leniewer.protocolActive"}}),a=[{id:"leniewer.fusionControl",uiType:"leniewer.fusionControl",props:{label:"Fusion"}},{id:"leniewer.derivedBadge",uiType:"leniewer.derivedBadge",props:{label:"Derived series",evaluate:{name:"evaluate.leniewer.derivedBadge",hideWhenDisabled:!0}}},{id:"leniewer.wlPresets",uiType:"leniewer.wlPresets",props:{icon:"tool-window-level",label:"Presets",tooltip:"Window/level presets (keys 1–4)"}},i("leniewer.mpr","mpr","layout-advanced-mpr","MPR","Axial, sagittal and coronal reformats"),i("leniewer.3d","main3D","layout-advanced-3d-main","3D","Volume rendering with MPR"),{id:"leniewer.mip",uiType:"ohif.toolButton",props:{icon:"CT-MIP",label:"MIP",tooltip:"Maximum intensity projection, 20 mm slab (MPR views)",commands:{commandName:"leniewerToggleMip",commandOptions:{slabThickness:20}},evaluate:"evaluate.leniewer.mipActive"}},{id:"leniewer.fusion",uiType:"ohif.toolButton",props:{icon:"tool-fusion-color",label:"Fusion",tooltip:"Overlay PET on CT (same frame of reference); press again to remove",commands:"leniewerToggleFusion",evaluate:"evaluate.leniewer.fusionActive"}},{id:"leniewer.keyImage",uiType:"ohif.toolButton",props:{icon:"leniewer-key-image",label:"Key image",tooltip:"Flag the current image as a key image",commands:"leniewerToggleKeyImage",evaluate:"evaluate.leniewer.keyImageActive"}},{id:"leniewer.export",uiType:"ohif.toolButton",props:{icon:"tool-capture",label:"Export",tooltip:"Export the image, or the series or study as DICOM files",commands:"leniewerOpenExport"}}],o={primary:[],"viewportActionMenu.topLeft":[],"viewportActionMenu.topRight":["leniewer.fusionControl","leniewer.derivedBadge"],"viewportActionMenu.bottomLeft":[],"leniewer.navigate":["WindowLevel","leniewer.wlPresets","Zoom","Pan","StackScroll","Magnify","Reset"],"leniewer.image":["invert","rotate-right","flipHorizontal","Cine","leniewer.export"],"leniewer.measure":["Length","Bidirectional","Angle","CobbAngle","EllipticalROI","RectangleROI","CircleROI","PlanarFreehandROI","Probe"],"leniewer.annotate":["ArrowAnnotate","leniewer.keyImage","CalibrationLine","TagBrowser"],"leniewer.views":["Layout","leniewer.mpr","leniewer.3d","leniewer.mip","leniewer.fusion","Crosshairs"],"leniewer.compare":["ImageSliceSync","ReferenceLines","ImageOverlayViewer"]}},80362(e,r,t){t.d(r,{LP:()=>a,ky:()=>n,uB:()=>i,xx:()=>o});var l=t(86326);function i({progress:e,tone:r="iris",className:t,label:a}){let o="number"==typeof e&&Number.isFinite(e),n=o?Math.max(0,Math.min(100,e)):void 0;return l.createElement("div",{className:["lw-scan",o?"":"lw-scan--sweep","prior"===r?"lw-scan--prior":"",t].filter(Boolean).join(" "),role:"progressbar","aria-label":a??"Loading","aria-valuemin":o?0:void 0,"aria-valuemax":o?100:void 0,"aria-valuenow":o?Math.round(n):void 0,"data-cy":"lw-scan-line"},l.createElement("span",{style:o?{width:`${n}%`}:void 0}))}function a({size:e=22,className:r}){return l.createElement("svg",{width:e,height:e,viewBox:"0 0 22 22","aria-hidden":"true",className:r},l.createElement("rect",{x:"1.5",y:"1.5",width:"19",height:"19",rx:"5",fill:"none",stroke:"currentColor",strokeWidth:"1.5"}),l.createElement("path",{d:"M7 6v10h8",fill:"none",stroke:"currentColor",strokeWidth:"1.75"}),l.createElement("path",{d:"M4 11h14",stroke:"var(--lw-iris)",strokeWidth:"1.5"}))}function o({className:e,textBlock:r,progress:t}){let n="string"==typeof e&&e.includes("!relative");return l.createElement("div",{className:["lw-loading",n?"lw-loading--inline":""].join(" "),"data-cy":"lw-loading"},l.createElement(a,{size:32,className:"lw-loading-mark"}),l.createElement(i,{progress:t}),r&&l.createElement("div",null,r))}function n({className:e,totalNumbers:r,percentComplete:t,loadingText:i="Loading",targetText:a="items"}){let d;return d=r||null!==t?r?`${Math.floor((t??0)*r/100)} / ${r} ${a}`:`${t}%`:i,l.createElement(o,{className:e,progress:t,textBlock:l.createElement("span",{className:"lw-mono"},d)})}},52292(e,r,t){t.d(r,{$n:()=>h,lG:()=>L,In:()=>w,ue:()=>f,xx:()=>I.xx,W1:()=>b,Z4:()=>M,rm:()=>$,Dr:()=>k,Wq:()=>E,bX:()=>z,cQ:()=>y,Z:()=>A,uB:()=>I.uB,l6:()=>D,dO:()=>C,UD:()=>l.UD,D7:()=>l.D7,Y6:()=>v,BN:()=>i.BN,pJ:()=>i.pJ});var l=t(63750),i=t(76180),a=t(86326);function o(){return(o=Object.assign?Object.assign.bind():function(e){for(var r=1;r<arguments.length;r++){var t=arguments[r];for(var l in t)({}).hasOwnProperty.call(t,l)&&(e[l]=t[l])}return e}).apply(null,arguments)}let n=(...e)=>a.createElement(a.Fragment,null,e.map((e,r)=>a.createElement(a.Fragment,{key:r},e))),d=(e,r={})=>a.createElement("path",o({d:e},r)),s=(e,r,t=1.25)=>a.createElement("circle",{cx:e,cy:r,r:t,fill:"currentColor",stroke:"none"}),p={window:n(a.createElement("circle",{cx:"10",cy:"10",r:"7"}),d("M10 3v14"),d("M10 4.25a5.75 5.75 0 0 1 0 11.5z",{fill:"currentColor",stroke:"none"})),presets:n(a.createElement("circle",{cx:"10",cy:"10",r:"7"}),d("M10 3v14"),d("M13 7.5h2M13 10h2.5M13 12.5h2")),zoom:n(a.createElement("circle",{cx:"8.5",cy:"8.5",r:"5"}),d("M12.25 12.25L17 17"),d("M6.5 8.5h4M8.5 6.5v4")),pan:n(d("M10 2.5v15M2.5 10h15"),d("M7.75 4.75L10 2.5l2.25 2.25M7.75 15.25L10 17.5l2.25-2.25M4.75 7.75L2.5 10l2.25 2.25M15.25 7.75L17.5 10l-2.25 2.25")),scroll:n(a.createElement("rect",{x:"5",y:"2.75",width:"10",height:"14.5",rx:"1"}),d("M8 6.5h4M8 10h4M8 13.5h4")),magnify:n(a.createElement("circle",{cx:"10",cy:"10",r:"7"}),a.createElement("circle",{cx:"10",cy:"10",r:"3"})),reset:n(d("M4 10a6 6 0 1 0 1.8-4.3"),d("M4 3.5v3h3")),invert:n(a.createElement("rect",{x:"3",y:"3",width:"14",height:"14",rx:"1"}),d("M3 17L17 3V17z",{fill:"currentColor",stroke:"none"})),rotate:n(a.createElement("rect",{x:"3",y:"8",width:"9",height:"9",rx:"1"}),d("M8 3.5h3.5a5 5 0 0 1 5 5V11"),d("M14.5 9.25L16.5 11.25l2-2")),flip:n(d("M10 2.5v15",{strokeDasharray:"2 2"}),d("M7.5 5L3 15h4.5zM12.5 5L17 15h-4.5z")),cine:n(a.createElement("circle",{cx:"10",cy:"10",r:"7"}),d("M8.25 7v6l5-3z",{fill:"currentColor",stroke:"none"})),capture:n(a.createElement("rect",{x:"2.75",y:"5.5",width:"14.5",height:"11",rx:"1"}),d("M7 5.5l1.25-2.25h3.5L13 5.5"),a.createElement("circle",{cx:"10",cy:"11",r:"3"})),length:n(d("M4 16L16 4"),d("M2.5 14.5l3 3M14.5 2.5l3 3")),bidirectional:n(d("M4 16L16 4"),d("M7 7l6 6")),angle:n(d("M3.5 16.5h13M3.5 16.5L13 4"),d("M8.5 16.5a5 5 0 0 0-1.9-3.9")),cobb:n(d("M3 6.5l7 2.5M17 4.5l-7 4.5"),d("M4 15l6-2M16 16l-6-3"),s(10,9),s(10,13)),ellipse:n(a.createElement("ellipse",{cx:"10",cy:"10",rx:"7.5",ry:"5"})),rectangle:n(a.createElement("rect",{x:"3",y:"5",width:"14",height:"10"})),circle:n(a.createElement("circle",{cx:"10",cy:"10",r:"6.5"})),freehand:n(d("M4.5 12C2.5 8 6 3.5 10 4.5s7 3 5 7-6 5.5-8.5 4-.5-3 1.5-2.5")),probe:n(a.createElement("circle",{cx:"10",cy:"10",r:"2.5"}),d("M10 2.5v3.5M10 14v3.5M2.5 10H6M14 10h3.5")),arrow:n(d("M4 16L15.5 4.5"),d("M9.5 4.5h6v6")),calibrate:n(d("M2.5 7.5h15v5h-15z"),d("M5.5 7.5v2.5M8.5 7.5v1.5M11.5 7.5v2.5M14.5 7.5v1.5")),tags:n(d("M3 4.5h14M3 8.5h14M3 12.5h9M3 16.5h6")),layout:n(a.createElement("rect",{x:"2.75",y:"3.75",width:"14.5",height:"12.5",rx:"1"}),d("M10 3.75v12.5M2.75 10h14.5")),mpr:n(d("M10 2.75l7 3.75-7 3.75-7-3.75z"),d("M3 10.25l7 3.75 7-3.75"),d("M3 14l7 3.25L17 14")),volume:n(d("M10 2.75l6.5 3.5v7.5L10 17.25l-6.5-3.5v-7.5z"),d("M3.5 6.25L10 9.75l6.5-3.5M10 9.75v7.5")),mip:n(a.createElement("rect",{x:"3",y:"3",width:"14",height:"14",rx:"1"}),d("M3 7h14M3 10h14M3 13h14",{strokeOpacity:.45}),d("M7 17V9.5l3 2 3-4.5V17")),fusion:n(a.createElement("circle",{cx:"7.5",cy:"10",r:"5"}),a.createElement("circle",{cx:"12.5",cy:"10",r:"5"})),crosshairs:n(a.createElement("circle",{cx:"10",cy:"10",r:"6"}),d("M10 1.75v5M10 13.25v5M1.75 10h5M13.25 10h5")),sync:n(d("M7.5 12.5l5-5"),d("M9 5.5l1.5-1.5a3.2 3.2 0 0 1 4.5 4.5L13.5 10M11 14.5l-1.5 1.5A3.2 3.2 0 0 1 5 11.5L6.5 10")),"ref-lines":n(a.createElement("rect",{x:"2.75",y:"2.75",width:"14.5",height:"14.5",rx:"1"}),d("M2.75 12l14.5-5",{strokeDasharray:"2.5 2"})),overlays:n(a.createElement("rect",{x:"2.75",y:"2.75",width:"14.5",height:"14.5",rx:"1"}),d("M5.5 6h4M5.5 8.5h2.5M10.5 14h4M12 11.5h2.5")),more:n(s(4.5,10),s(10,10),s(15.5,10)),"chevron-left":n(d("M12.5 4.5L7 10l5.5 5.5")),"chevron-right":n(d("M7.5 4.5L13 10l-5.5 5.5")),"chevron-down":n(d("M4.5 7.5L10 13l5.5-5.5")),undo:n(d("M4 8.5h8a4.5 4.5 0 0 1 0 9H8"),d("M7.5 5L4 8.5 7.5 12")),redo:n(d("M16 8.5H8a4.5 4.5 0 0 0 0 9h4"),d("M12.5 5L16 8.5 12.5 12")),settings:n(d("M3 5.5h8M15 5.5h2M3 14.5h2M9 14.5h8"),a.createElement("circle",{cx:"13",cy:"5.5",r:"2"}),a.createElement("circle",{cx:"7",cy:"14.5",r:"2"})),refresh:n(d("M16 10a6 6 0 1 1-1.8-4.3"),d("M16 3.5v3h-3")),upload:n(d("M10 13V3M6 7l4-4 4 4"),d("M3 12.5v4.5h14v-4.5")),folder:n(d("M2.75 5.5V16h14.5V7.25H10L8.5 4.25H2.75z")),history:n(a.createElement("circle",{cx:"10",cy:"10",r:"7"}),d("M10 6v4.25l2.75 2")),close:n(d("M5 5l10 10M15 5L5 15")),check:n(d("M4 10.5l4 4 8-9")),search:n(a.createElement("circle",{cx:"8.5",cy:"8.5",r:"5.25"}),d("M12.25 12.25L17 17")),eye:n(d("M2.5 10s2.75-5.25 7.5-5.25S17.5 10 17.5 10 14.75 15.25 10 15.25 2.5 10 2.5 10z"),a.createElement("circle",{cx:"10",cy:"10",r:"2.25"})),"eye-off":n(d("M2.5 10s2.75-5.25 7.5-5.25S17.5 10 17.5 10 14.75 15.25 10 15.25 2.5 10 2.5 10z",{strokeOpacity:.5}),d("M3.5 3.5l13 13")),trash:n(d("M3.5 5.5h13M8 5.5V3.25h4V5.5"),d("M5 5.5l.75 11.25h8.5L15 5.5"),d("M8.5 8.5v5.5M11.5 8.5v5.5")),keyboard:n(a.createElement("rect",{x:"2.25",y:"5",width:"15.5",height:"10",rx:"1"}),d("M5 8h1M8 8h1M11 8h1M14 8h1M5 10.5h1M14 10.5h1M7.5 12.5h5M8 10.5h4")),mouse:n(a.createElement("rect",{x:"5.5",y:"2.75",width:"9",height:"14.5",rx:"4.5"}),d("M10 2.75v5.5M5.5 8.25h9")),info:n(a.createElement("circle",{cx:"10",cy:"10",r:"7"}),d("M10 9v5"),s(10,6.25,1)),command:n(a.createElement("rect",{x:"2.75",y:"3.75",width:"14.5",height:"12.5",rx:"1"}),d("M6 8l2.5 2L6 12M10 12h4")),"panel-left":n(a.createElement("rect",{x:"2.75",y:"3.75",width:"14.5",height:"12.5",rx:"1"}),d("M7.5 3.75v12.5")),"panel-right":n(a.createElement("rect",{x:"2.75",y:"3.75",width:"14.5",height:"12.5",rx:"1"}),d("M12.5 3.75v12.5")),findings:n(d("M4 4.5h12M4 10h12M4 15.5h7"),s(16,15.5,1.25)),star:n(d("M10 2.75l2.1 4.3 4.65.65-3.37 3.3.8 4.65L10 13.45l-4.18 2.2.8-4.65-3.37-3.3 4.65-.65z",{strokeLinejoin:"round"})),target:n(a.createElement("circle",{cx:"10",cy:"10",r:"6"}),d("M10 2v4M10 14v4M2 10h4M14 10h4")),room:n(a.createElement("rect",{x:"2.75",y:"4",width:"14.5",height:"9.5",rx:"1"}),d("M7 16.5h6M10 13.5v3"),d("M6 8.75h8",{strokeOpacity:.6})),moon:n(d("M15.5 12.25A6.5 6.5 0 0 1 7.75 4.5a6.5 6.5 0 1 0 7.75 7.75z")),sun:n(a.createElement("circle",{cx:"10",cy:"10",r:"3.25"}),d("M10 2v2M10 16v2M2 10h2M16 10h2M4.3 4.3l1.4 1.4M14.3 14.3l1.4 1.4M4.3 15.7l1.4-1.4M14.3 5.7l1.4-1.4")),lamp:n(d("M6 3.5h8l2 6H4z"),d("M10 9.5v6M6.5 16.5h7")),unknown:n(a.createElement("rect",{x:"4.5",y:"4.5",width:"11",height:"11",rx:"1",strokeDasharray:"2 2"}))},c={"tool-window-level":"window","tool-zoom":"zoom","tool-move":"pan","tool-stack-scroll":"scroll","tool-magnify":"magnify","tool-reset":"reset","tool-invert":"invert","tool-rotate-right":"rotate","tool-flip-horizontal":"flip","tool-cine":"cine","tool-capture":"capture","tool-length":"length","tool-bidirectional":"bidirectional","tool-angle":"angle","icon-tool-cobb-angle":"cobb","tool-cobb-angle":"cobb","tool-ellipse":"ellipse","tool-rectangle":"rectangle","tool-circle":"circle","icon-tool-freehand-roi":"freehand","tool-freehand-roi":"freehand","tool-probe":"probe","tool-annotate":"arrow","tool-calibration":"calibrate","dicom-tag-browser":"tags","tool-layout":"layout","layout-advanced-mpr":"mpr","layout-advanced-3d-main":"volume","CT-MIP":"mip","tool-fusion-color":"fusion","tool-crosshair":"crosshairs",link:"sync","tool-referenceLines":"ref-lines","toggle-dicom-overlay":"overlays","tool-more-menu":"more","leniewer-key-image":"star"};function w({name:e,size:r=20,className:t,title:l,...i}){let n=p[c[e]??e]??p.unknown;return a.createElement("svg",o({width:r,height:r,viewBox:"0 0 20 20",fill:"none",stroke:"currentColor",strokeWidth:1.5,strokeLinecap:"square",strokeLinejoin:"miter",className:["lw-icon",t].filter(Boolean).join(" "),"data-icon":c[e]??e,"aria-hidden":!l||void 0,role:l?"img":void 0},i),l&&a.createElement("title",null,l),n)}Object.keys(p);var x=t(16405),g=t(99823),u=t(53978);function m(){return(m=Object.assign?Object.assign.bind():function(e){for(var r=1;r<arguments.length;r++){var t=arguments[r];for(var l in t)({}).hasOwnProperty.call(t,l)&&(e[l]=t[l])}return e}).apply(null,arguments)}let h=a.forwardRef(function({variant:e="ghost",size:r="md",icon:t,shortcut:l,className:i,children:o,type:n="button",...d},s){let p=["lw-btn","ghost"!==e?`lw-btn--${e}`:"","lg"===r?"lw-btn--lg":"","icon"===r?"lw-btn--icon":"",i].filter(Boolean).join(" ");return a.createElement("button",m({ref:s,type:n,className:p},d),t&&a.createElement(w,{name:t,size:"lg"===r?18:16}),o,l&&a.createElement(f,null,l))});function f({children:e}){return a.createElement("kbd",{className:"lw-kbd"},e)}function v({content:e,side:r="bottom",children:t}){return a.createElement(x.Kq,{delayDuration:400,skipDelayDuration:200},a.createElement(x.bL,null,a.createElement(x.l9,{asChild:!0},t),a.createElement(x.ZL,null,a.createElement(x.UC,{side:r,sideOffset:6,className:"lw-tooltip","data-cy":"lw-tooltip"},e))))}let b=g.bL,y=g.l9;function $({children:e,align:r="start",...t}){return a.createElement(g.ZL,null,a.createElement(g.UC,m({align:r,sideOffset:6,className:"lw-menu"},t),e))}function k({icon:e,hint:r,children:t,...l}){return a.createElement(g.q7,m({className:"lw-menu-item"},l),e&&a.createElement(w,{name:e,size:16}),a.createElement("span",null,t),r&&a.createElement("span",{className:"lw-menu-hint"},r))}function M({checked:e,hint:r,children:t,...l}){return a.createElement(g.H_,m({className:"lw-menu-item",checked:e},l),a.createElement(w,{name:e?"check":"unknown",size:16,style:e?void 0:{visibility:"hidden"}}),a.createElement("span",null,t),r&&a.createElement("span",{className:"lw-menu-hint"},r))}function E({children:e}){return a.createElement(g.JU,{className:"lw-menu-label"},e)}function z(){return a.createElement(g.wv,{className:"lw-menu-sep"})}function L({open:e,onOpenChange:r,title:t,description:l,width:i=640,className:o,children:n,...d}){return a.createElement(u.bL,{open:e,onOpenChange:r},a.createElement(u.ZL,null,a.createElement(u.hJ,{className:"lw-dialog-overlay"}),a.createElement(u.UC,m({className:["lw-dialog",o].filter(Boolean).join(" "),style:{width:`min(${i}px, calc(100vw - 32px))`}},d),a.createElement("div",{className:"lw-dialog-head"},a.createElement(u.hE,{className:"lw-dialog-title"},t),a.createElement(u.bm,{asChild:!0},a.createElement(h,{size:"icon",icon:"close","aria-label":"Close","data-cy":"lw-dialog-close"}))),l?a.createElement(u.VY,{className:"lw-dialog-desc"},l):a.createElement(u.VY,{className:"lw-sr-only"},t),n)))}function C({checked:e,onCheckedChange:r,className:t,...l}){return a.createElement("button",m({type:"button",role:"switch","aria-checked":e,className:["lw-switch",t].filter(Boolean).join(" "),onClick:()=>r(!e)},l),a.createElement("span",null))}function D({value:e,onValueChange:r,options:t,className:l,...i}){return a.createElement("span",{className:["lw-select",l].filter(Boolean).join(" ")},a.createElement("select",m({value:e,onChange:e=>r(e.target.value)},i),t.map(e=>a.createElement("option",{key:e.value,value:e.value},e.label))),a.createElement(w,{name:"chevron-down",size:14}))}var I=t(80362);function A(){let e=function(){let[e,r]=a.useState((0,i.BN)());return a.useEffect(()=>{let e=(0,i.Rz)(r);return()=>{e()}},[]),e}();return a.createElement(b,null,a.createElement(v,{content:`Room light: ${l.UD[e].label}`},a.createElement(y,{asChild:!0},a.createElement(h,{size:"icon",icon:"daylight"===e?"sun":"clinic"===e?"lamp":"moon","aria-label":"Room light","data-cy":"lw-room-light"}))),a.createElement($,{align:"end"},a.createElement(E,null,"Room light"),l.D7.map(r=>a.createElement(M,{key:r,checked:e===r,onSelect:()=>(0,i.pJ)(r),hint:l.UD[r].hint,"data-cy":`lw-theme-${r}`},l.UD[r].label))))}},76180(e,r,t){t.d(r,{BN:()=>w,Qi:()=>u,pJ:()=>x,Rz:()=>g}),t(84916),t(15833),t(14242),t(6350),t(17819);var l=t(63750);let i="body.leniewer",a=`
${i} {
  font-family: var(--lw-font-ui);
  font-size: 13px;
  line-height: 18px;
  font-variant-numeric: tabular-nums;
  background: var(--lw-surface-1);
  color: var(--lw-text-high);
  -webkit-font-smoothing: antialiased;
}
${i} ::placeholder { color: var(--lw-text-mid); opacity: 1; }
${i} ::selection { background: color-mix(in srgb, var(--lw-iris) 35%, transparent); }
${i} :focus-visible { outline: 2px solid var(--lw-iris); outline-offset: 1px; }
${i} * { scrollbar-color: var(--lw-line) transparent; scrollbar-width: thin; }
${i} .lw-mono { font-family: var(--lw-font-mono); font-variant-numeric: tabular-nums; }

/* Buttons */
${i} .lw-btn {
  display: inline-flex; align-items: center; justify-content: center; gap: 6px;
  height: 32px; padding: 0 12px; border-radius: var(--lw-radius);
  font: 500 12px/16px var(--lw-font-ui); color: var(--lw-text-mid);
  background: transparent; border: 1px solid transparent; cursor: pointer;
  transition: background var(--lw-motion), color var(--lw-motion), border-color var(--lw-motion);
  white-space: nowrap;
}
${i} .lw-btn:hover:not(:disabled) { background: var(--lw-surface-3); color: var(--lw-text-high); }
${i} .lw-btn:disabled { opacity: .4; cursor: not-allowed; }
${i} .lw-btn--secondary { border-color: var(--lw-line); color: var(--lw-text-high); }
${i} .lw-btn--primary { background: var(--lw-iris); color: var(--lw-iris-ink); font-weight: 600; }
${i} .lw-btn--primary:hover:not(:disabled) { background: color-mix(in srgb, var(--lw-iris) 88%, white); color: var(--lw-iris-ink); }
${i} .lw-btn--lg { height: 40px; padding: 0 16px; font-size: 13px; border-radius: var(--lw-radius-lg); }
${i} .lw-btn--icon { width: 32px; padding: 0; }
${i} .lw-btn[aria-pressed='true'] { background: var(--lw-iris-soft); color: var(--lw-text-high); }

/* Keyboard hint */
${i} .lw-kbd {
  display: inline-flex; align-items: center; height: 18px; padding: 0 5px; margin-left: 6px;
  font: 400 11px/1 var(--lw-font-mono); color: var(--lw-text-mid);
  border: 1px solid var(--lw-line); border-bottom-width: 2px; border-radius: 4px;
}
${i} .lw-btn--primary .lw-kbd { color: inherit; border-color: color-mix(in srgb, currentColor 35%, transparent); }

/* Chips */
${i} .lw-chip {
  display: inline-flex; align-items: center; height: 22px; padding: 0 8px; border-radius: var(--lw-radius);
  border: 1px solid var(--lw-line); color: var(--lw-text-mid); font: 500 12px/1 var(--lw-font-ui); white-space: nowrap;
}
${i} .lw-chip--prior { border-color: color-mix(in srgb, var(--lw-prior) 45%, transparent); color: var(--lw-prior); }
${i} .lw-chip--warning { border-color: color-mix(in srgb, var(--lw-warning) 45%, transparent); color: var(--lw-warning); }

/* Tooltip */
${i} .lw-tooltip {
  z-index: 1000; padding: 5px 8px; border-radius: var(--lw-radius);
  background: var(--lw-surface-3); color: var(--lw-text-high); border: 1px solid var(--lw-line);
  font: 400 12px/16px var(--lw-font-ui); box-shadow: 0 6px 20px rgb(0 0 0 / .35);
  animation: lw-fade var(--lw-motion);
}

/* Menus */
${i} .lw-menu {
  z-index: 1000; min-width: 200px; padding: 4px; border-radius: var(--lw-radius-lg);
  background: var(--lw-surface-2); border: 1px solid var(--lw-line); color: var(--lw-text-high);
  box-shadow: 0 12px 32px rgb(0 0 0 / .45); animation: lw-fade var(--lw-motion);
}
${i} .lw-menu-label { padding: 6px 10px 4px; font: 500 11px/14px var(--lw-font-ui); color: var(--lw-text-low); }
${i} .lw-menu-item {
  display: flex; align-items: center; gap: 8px; height: 30px; padding: 0 10px; border-radius: var(--lw-radius);
  font: 400 13px/18px var(--lw-font-ui); color: var(--lw-text-high); cursor: pointer; outline: none; user-select: none;
}
${i} .lw-menu-item[data-highlighted] { background: var(--lw-surface-3); }
${i} .lw-menu-item[data-disabled] { opacity: .4; cursor: not-allowed; }
${i} .lw-menu-item .lw-menu-hint { margin-left: auto; padding-left: 16px; font: 400 11px/1 var(--lw-font-mono); color: var(--lw-text-low); }
${i} .lw-menu-item[aria-checked='true'] .lw-icon { color: var(--lw-iris); }
${i} .lw-menu-sep { height: 1px; margin: 4px 6px; background: var(--lw-line); }

/* Scan line: Darkroom's loading signature, used instead of any spinner */
${i} .lw-scan { position: relative; height: 2px; overflow: hidden; background: color-mix(in srgb, var(--lw-line) 60%, transparent); }
${i} .lw-scan > span { position: absolute; left: 0; top: 0; bottom: 0; background: var(--lw-iris); transition: width 160ms linear; }
${i} .lw-scan--prior > span { background: var(--lw-prior); }
${i} .lw-scan--sweep > span { width: 28%; animation: lw-sweep 1.1s cubic-bezier(.4,0,.2,1) infinite; }
${i} .lw-loading {
  position: absolute; inset: 0; z-index: 20; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 14px;
  background: var(--lw-surface-1); color: var(--lw-text-mid); font: 400 12px/16px var(--lw-font-ui);
}
${i} .lw-loading--inline { position: relative; inset: auto; min-height: 160px; background: transparent; }
${i} .lw-loading .lw-scan { width: 180px; }
${i} .lw-loading-mark { color: var(--lw-text-high); }

/* Ribbon tools */
${i} .lw-tool {
  display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 3px;
  height: 46px; min-width: 46px; padding: 0 4px; border-radius: var(--lw-radius);
  color: var(--lw-text-mid); background: transparent; border: 0; cursor: pointer;
  transition: background var(--lw-motion), color var(--lw-motion);
}
${i} .lw-tool:hover:not(:disabled) { background: var(--lw-surface-3); color: var(--lw-text-high); }
${i} .lw-tool:disabled { opacity: .35; cursor: not-allowed; }
${i} .lw-tool[data-active='true'] { background: var(--lw-iris-soft); color: var(--lw-text-high); }
${i} .lw-tool[data-active='true'] .lw-icon { color: var(--lw-iris); }
${i} .lw-tool[data-toggled='true'] .lw-icon { color: var(--lw-iris); }
${i} .lw-tool-label { max-width: 64px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font: 500 11px/12px var(--lw-font-ui); }
${i} .lw-group-label { padding-top: 1px; text-align: center; font: 400 10.5px/12px var(--lw-font-ui); color: var(--lw-text-low); }

${i} .lw-icon { flex-shrink: 0; }

/* Text on images: mono face, tabular figures, a thin black halo for contrast on any pixel */
${i} .overlay-item {
  font-family: var(--lw-font-mono); font-size: 12px; line-height: 15px; font-variant-numeric: tabular-nums;
  color: #D8D6D0; text-shadow: 0 0 2px #000, 0 0 2px #000, 0 0 1px #000;
}

/* Dialog */
${i} .lw-dialog-overlay { position: fixed; inset: 0; z-index: 900; background: rgb(0 0 0 / .55); animation: lw-fade var(--lw-motion); }
${i} .lw-dialog {
  position: fixed; z-index: 901; left: 50%; top: 50%; transform: translate(-50%, -50%);
  max-height: calc(100vh - 48px); display: flex; flex-direction: column; padding: 16px 20px 18px;
  background: var(--lw-surface-2); color: var(--lw-text-high); border: 1px solid var(--lw-line); border-radius: var(--lw-radius-lg);
  box-shadow: 0 24px 64px rgb(0 0 0 / .5); animation: lw-fade var(--lw-motion); outline: none;
}
${i} .lw-dialog-head { display: flex; align-items: center; justify-content: space-between; gap: 12px; margin-bottom: 12px; }
${i} .lw-dialog-title { margin: 0; font: 600 15px/20px var(--lw-font-ui); }
${i} .lw-dialog-desc { margin: -6px 0 12px; color: var(--lw-text-mid); font-size: 12px; }
${i} .lw-dialog-foot { display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-top: 16px; padding-top: 14px; border-top: 1px solid var(--lw-line); }
${i} .lw-sr-only { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; }
${i} .lw-row-gap { display: flex; gap: 8px; }
${i} .lw-flex-1 { flex: 1; }
${i} .lw-truncate { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
${i} .lw-link { color: var(--lw-iris); text-underline-offset: 2px; }

/* Text fields */
${i} .lw-input, ${i} .lw-textarea {
  width: 100%; padding: 6px 10px; border-radius: var(--lw-radius); outline: none;
  background: var(--lw-surface-1); color: var(--lw-text-high); border: 1px solid var(--lw-line);
  font: 400 13px/18px var(--lw-font-ui); transition: border-color var(--lw-motion);
}
${i} .lw-input { height: 32px; }
${i} .lw-textarea { min-height: 96px; resize: vertical; line-height: 19px; }
${i} .lw-input:hover, ${i} .lw-textarea:hover { border-color: var(--lw-text-low); }
${i} .lw-input:focus-visible, ${i} .lw-textarea:focus-visible { border-color: var(--lw-iris); outline: none; box-shadow: 0 0 0 1px var(--lw-iris); }
${i} .lw-input:disabled, ${i} .lw-textarea:disabled { opacity: .5; }

/* Switch and select */
${i} .lw-switch {
  position: relative; width: 34px; height: 20px; border-radius: 10px; padding: 0; cursor: pointer;
  background: var(--lw-surface-3); border: 1px solid var(--lw-line); transition: background var(--lw-motion);
}
${i} .lw-switch > span { position: absolute; top: 2px; left: 2px; width: 14px; height: 14px; border-radius: 50%; background: var(--lw-text-mid); transition: transform var(--lw-motion), background var(--lw-motion); }
${i} .lw-switch[aria-checked='true'] { background: var(--lw-iris); border-color: var(--lw-iris); }
${i} .lw-switch[aria-checked='true'] > span { transform: translateX(14px); background: var(--lw-iris-ink); }
${i} .lw-select { position: relative; display: inline-flex; align-items: center; }
${i} .lw-select select {
  appearance: none; height: 32px; min-width: 176px; padding: 0 30px 0 10px; border-radius: var(--lw-radius);
  background: var(--lw-surface-1); color: var(--lw-text-high); border: 1px solid var(--lw-line); font: 400 13px/18px var(--lw-font-ui); cursor: pointer;
}
${i} .lw-select select:hover { border-color: var(--lw-text-low); }
${i} .lw-select .lw-icon { position: absolute; right: 9px; pointer-events: none; color: var(--lw-text-mid); }

/* Settings */
${i} .lw-settings { display: flex; flex-direction: column; height: min(560px, calc(100vh - 140px)); }
${i} .lw-settings-main { display: flex; flex: 1; min-height: 0; }
${i} .lw-settings-nav { display: flex; flex-direction: column; gap: 2px; width: 184px; flex-shrink: 0; padding-right: 12px; border-right: 1px solid var(--lw-line); }
${i} .lw-settings-tab { height: 32px; padding: 0 10px; text-align: left; border: 0; border-radius: var(--lw-radius); background: transparent; color: var(--lw-text-mid); font: 500 13px/18px var(--lw-font-ui); cursor: pointer; }
${i} .lw-settings-tab:hover { background: var(--lw-surface-3); color: var(--lw-text-high); }
${i} .lw-settings-tab[aria-current='true'] { background: var(--lw-iris-soft); color: var(--lw-text-high); }
${i} .lw-settings-body { flex: 1; min-height: 0; overflow-y: auto; padding: 0 6px 0 22px; }
${i} .lw-set-section { margin-bottom: 18px; }
${i} .lw-set-title { margin: 0 0 2px; font: 600 12px/16px var(--lw-font-ui); color: var(--lw-text-mid); }
${i} .lw-set-row { display: flex; align-items: center; justify-content: space-between; gap: 24px; padding: 11px 0; border-bottom: 1px solid var(--lw-line); }
${i} .lw-set-row:last-child { border-bottom: 0; }
${i} .lw-set-label { font-size: 13px; color: var(--lw-text-high); }
${i} .lw-set-hint { margin: 2px 0 0; font-size: 12px; line-height: 17px; color: var(--lw-text-mid); }
${i} .lw-set-lead { margin-bottom: 10px; }
${i} .lw-set-control { flex-shrink: 0; }
${i} .lw-shortcuts { display: grid; grid-template-columns: 1fr 1fr; column-gap: 28px; }
${i} .lw-shortcut-row { display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 5px 0; border-bottom: 1px solid var(--lw-line); font-size: 13px; }
${i} .lw-shortcut-key {
  min-width: 84px; height: 26px; padding: 0 8px; border-radius: var(--lw-radius); cursor: pointer;
  font: 400 12px/1 var(--lw-font-mono); color: var(--lw-text-high); background: transparent; border: 1px solid var(--lw-line); border-bottom-width: 2px;
}
${i} .lw-shortcut-key:hover { background: var(--lw-surface-3); }
${i} .lw-shortcut-key[data-recording='true'] { border-color: var(--lw-iris); background: var(--lw-iris-soft); }
${i} .lw-about-id { display: flex; align-items: center; gap: 16px; margin-bottom: 16px; }
${i} .lw-about-reg { margin-bottom: 18px; padding: 8px 12px; border-radius: var(--lw-radius); font-size: 13px; border: 1px solid color-mix(in srgb, var(--lw-warning) 45%, transparent); background: color-mix(in srgb, var(--lw-warning) 10%, transparent); }

/* Key images */
${i} .lw-keys { display: flex; flex-direction: column; height: 100%; padding: 12px; }
${i} .lw-keys-head { display: flex; align-items: center; justify-content: space-between; margin-bottom: 8px; }
${i} .lw-keys-title { font: 600 12px/16px var(--lw-font-ui); color: var(--lw-text-mid); }
${i} .lw-keys-list { display: flex; flex-direction: column; gap: 2px; margin: 0; padding: 0; list-style: none; }
${i} .lw-keys-foot { display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-top: auto; padding-top: 12px; }
${i} .lw-key-badge { display: inline-flex; align-items: center; gap: 4px; padding: 1px 6px; border-radius: 4px; font: 500 11px/16px var(--lw-font-ui); }

/* Findings rows (inspector, key images) */
${i} .lw-finding { display: flex; align-items: center; gap: 2px; border-radius: var(--lw-radius); }
${i} .lw-finding:hover, ${i} .lw-finding[data-selected='true'] { background: var(--lw-surface-3); }
${i} .lw-finding[data-selected='true'] { box-shadow: inset 2px 0 0 var(--lw-iris); }
${i} .lw-finding[data-hidden='true'] .lw-finding-main { opacity: .5; }
${i} .lw-finding-main { display: flex; align-items: center; gap: 8px; flex: 1; min-width: 0; padding: 6px 8px; border: 0; background: transparent; color: var(--lw-text-high); text-align: left; cursor: pointer; border-radius: var(--lw-radius); }
${i} .lw-finding-n { width: 18px; flex-shrink: 0; color: var(--lw-text-low); font-size: 12px; }
${i} .lw-finding-text { display: flex; flex-direction: column; min-width: 0; flex: 1; }
${i} .lw-finding-label { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: 13px; }
${i} .lw-finding-where { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: 11px; color: var(--lw-text-mid); }
${i} .lw-finding-value { flex-shrink: 0; font-size: 12px; color: var(--lw-text-high); }
${i} .lw-finding-act { width: 28px; height: 28px; opacity: 0; }
${i} .lw-finding:hover .lw-finding-act, ${i} .lw-finding-act:focus-visible, ${i} .lw-finding[data-hidden='true'] .lw-finding-act { opacity: 1; }

/* Reading shell: series tray, inspector, side columns */
${i} .lw-side { position: relative; display: flex; flex-direction: column; flex-shrink: 0; min-height: 0; background: var(--lw-surface-1); }
${i} .lw-side--left { border-right: 1px solid var(--lw-line); }
${i} .lw-side--right { border-left: 1px solid var(--lw-line); }
${i} .lw-side-grip { position: absolute; top: 0; bottom: 0; width: 6px; z-index: 5; cursor: col-resize; }
${i} .lw-side--left .lw-side-grip { right: -3px; }
${i} .lw-side--right .lw-side-grip { left: -3px; }
${i} .lw-side-grip:hover, ${i} .lw-side-grip[data-dragging='true'] { background: color-mix(in srgb, var(--lw-iris) 50%, transparent); }
${i} .lw-rail { display: flex; flex-direction: column; align-items: center; gap: 4px; width: 40px; padding-top: 6px; flex-shrink: 0; background: var(--lw-surface-1); border-left: 1px solid var(--lw-line); }

${i} .lw-tray { display: flex; flex-direction: column; height: 100%; min-height: 0; }
${i} .lw-tray-head, ${i} .lw-insp-head { display: flex; align-items: center; gap: 4px; height: 40px; padding: 0 6px 0 12px; flex-shrink: 0; border-bottom: 1px solid var(--lw-line); }
${i} .lw-tray[data-compact='true'] .lw-tray-head { padding: 0; justify-content: center; }
${i} .lw-tray-title { flex: 1; font: 600 12px/16px var(--lw-font-ui); color: var(--lw-text-mid); }
${i} .lw-tray-body { flex: 1; min-height: 0; overflow-y: auto; padding: 8px; }
${i} .lw-tray[data-compact='true'] .lw-tray-body { padding: 6px 4px; }
${i} .lw-tray-loading { padding: 24px 12px; }
${i} .lw-tray-study { margin-bottom: 14px; }
${i} .lw-tray-study-head { display: flex; align-items: center; justify-content: space-between; gap: 8px; padding: 0 2px 6px; }
${i} .lw-tray-study-tag { font: 600 12px/16px var(--lw-font-ui); color: var(--lw-iris); }
${i} .lw-tray-study[data-prior='true'] .lw-tray-study-tag { color: var(--lw-prior); }
${i} .lw-tray-study-tag.lw-tray-older { color: var(--lw-text-mid); }
${i} .lw-tray-date { font-size: 12px; color: var(--lw-text-mid); }
${i} .lw-tray-study-desc { margin: -2px 2px 8px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: 12px; color: var(--lw-text-high); }
${i} .lw-tray-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(104px, 1fr)); gap: 6px; }
${i} .lw-tray[data-compact='true'] .lw-tray-grid { grid-template-columns: 1fr; }
${i} .lw-thumb {
  position: relative; display: flex; flex-direction: column; gap: 4px; padding: 4px; min-width: 0; text-align: left; cursor: pointer;
  background: var(--lw-surface-2); border: 1px solid transparent; border-radius: var(--lw-radius); color: var(--lw-text-high);
  transition: border-color var(--lw-motion), background var(--lw-motion);
}
${i} .lw-thumb:hover { background: var(--lw-surface-3); }
${i} .lw-thumb[data-shown='true'] { border-color: var(--lw-line); }
${i} .lw-thumb[data-active='true'] { border-color: var(--lw-iris); }
${i} .lw-thumb[data-prior='true'][data-active='true'] { border-color: var(--lw-prior); }
${i} .lw-thumb-img { display: flex; align-items: center; justify-content: center; aspect-ratio: 1; overflow: hidden; border-radius: 3px; background: #000; }
${i} .lw-thumb-img img { width: 100%; height: 100%; object-fit: contain; }
${i} .lw-thumb-empty { font: 500 12px/1 var(--lw-font-mono); color: #8F8D88; }
${i} .lw-thumb-label { display: flex; align-items: baseline; justify-content: space-between; gap: 6px; padding: 0 2px; font-size: 12px; line-height: 16px; }
${i} .lw-thumb-label .lw-mono { flex-shrink: 0; font-size: 11px; color: var(--lw-text-mid); }
${i} .lw-thumb-name { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
${i} .lw-thumb-load { position: absolute; left: 4px; right: 4px; bottom: 0; }
${i} .lw-tray-row { display: flex; align-items: baseline; justify-content: space-between; gap: 8px; width: 100%; height: 30px; padding: 0 6px; border: 0; border-radius: var(--lw-radius); background: transparent; color: var(--lw-text-high); font-size: 12px; cursor: pointer; text-align: left; }
${i} .lw-tray-row:hover { background: var(--lw-surface-3); }
${i} .lw-tray-row .lw-mono { color: var(--lw-text-mid); font-size: 11px; }
${i} .lw-tray-mismatch { display: flex; flex-direction: column; gap: 2px; padding: 6px; border-radius: var(--lw-radius); border: 1px solid color-mix(in srgb, var(--lw-warning) 40%, transparent); font-size: 12px; color: var(--lw-text-mid); }
${i} .lw-tray-mismatch-note { font-size: 11px; line-height: 15px; color: var(--lw-warning); }
${i} .lw-tray-row-desc { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }

${i} .lw-insp { display: flex; flex-direction: column; height: 100%; min-height: 0; }
${i} .lw-insp-head { padding-left: 6px; }
${i} .lw-tab { height: 28px; padding: 0 10px; border: 0; border-radius: var(--lw-radius); background: transparent; color: var(--lw-text-mid); font: 500 12px/16px var(--lw-font-ui); cursor: pointer; }
${i} .lw-tab:hover { color: var(--lw-text-high); background: var(--lw-surface-3); }
${i} .lw-tab[aria-selected='true'] { color: var(--lw-text-high); background: var(--lw-iris-soft); }
${i} .lw-insp-body { flex: 1; min-height: 0; overflow-y: auto; }
${i} .lw-insp-list { padding: 8px 6px; }
${i} .lw-insp-group { margin-bottom: 12px; }
${i} .lw-insp-group-head { display: flex; align-items: center; gap: 8px; padding: 2px 8px 6px; }
${i} .lw-insp-group-name { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font: 600 12px/16px var(--lw-font-ui); color: var(--lw-text-mid); }
${i} .lw-insp-count { font-size: 11px; color: var(--lw-text-low); }
${i} .lw-insp-empty { display: flex; flex-direction: column; align-items: center; gap: 6px; padding: 40px 20px; text-align: center; color: var(--lw-text-mid); }
${i} .lw-insp-empty p { margin: 0; }
${i} .lw-insp-hint { font-size: 12px; color: var(--lw-text-low); }

/* Layout picker */
${i} .lw-grid-pick { display: grid; grid-template-columns: repeat(4, 22px); gap: 3px; padding: 6px; }
${i} .lw-grid-cell { width: 22px; height: 22px; padding: 0; border-radius: 3px; border: 1px solid var(--lw-line); background: var(--lw-surface-1); cursor: pointer; }
${i} .lw-grid-cell[data-on='true'] { background: var(--lw-iris-soft); border-color: var(--lw-iris); }
${i} .lw-grid-size { padding: 2px 8px 6px; font: 400 12px/16px var(--lw-font-mono); color: var(--lw-text-mid); }

/* Command palette */
${i} .lw-cmdk { padding: 0; overflow: hidden; }
${i} .lw-cmdk .lw-dialog-head { display: none; }
${i} .lw-cmdk-input { display: flex; align-items: center; gap: 10px; height: 48px; padding: 0 14px; border-bottom: 1px solid var(--lw-line); color: var(--lw-text-mid); }
${i} .lw-cmdk-input input { flex: 1; height: 100%; border: 0; outline: none; background: transparent; color: var(--lw-text-high); font: 400 15px/20px var(--lw-font-ui); }
${i} .lw-cmdk-list { max-height: min(420px, calc(100vh - 200px)); overflow-y: auto; padding: 6px; }
${i} .lw-cmdk-group { padding: 8px 10px 4px; font: 600 11px/14px var(--lw-font-ui); color: var(--lw-text-low); }
${i} .lw-cmdk-item { display: flex; align-items: center; gap: 10px; width: 100%; height: 34px; padding: 0 10px; border: 0; border-radius: var(--lw-radius); background: transparent; color: var(--lw-text-high); font: 400 13px/18px var(--lw-font-ui); text-align: left; cursor: pointer; }
${i} .lw-cmdk-item[data-selected='true'] { background: var(--lw-surface-3); box-shadow: inset 2px 0 0 var(--lw-iris); }
${i} .lw-cmdk-item .lw-menu-hint { margin-left: auto; font: 400 11px/1 var(--lw-font-mono); color: var(--lw-text-low); }
${i} .lw-cmdk-empty { padding: 20px; text-align: center; color: var(--lw-text-mid); }
${i} .lw-cmdk-foot { display: flex; gap: 14px; padding: 8px 14px; border-top: 1px solid var(--lw-line); font-size: 11px; color: var(--lw-text-low); }

/* Empty hanging-protocol slots */
${i} .lw-empty-slots { position: absolute; inset: 2px 0; pointer-events: none; z-index: 4; }
${i} .lw-empty-slot { position: absolute; display: flex; align-items: center; justify-content: center; }
${i} .lw-empty-slot > span { padding: 4px 10px; border: 1px dashed #3A3936; border-radius: var(--lw-radius); font: 500 13px/18px var(--lw-font-ui); color: #8F8D88; background: #000; }

/* Viewport study tag (top-right overlay): Current in Iris, Prior in the prior colour */
${i} .lw-vp-tag { display: inline-flex; padding: 0 5px; border-radius: 3px; font: 600 11px/16px var(--lw-font-ui); text-shadow: none; }
${i} .lw-vp-tag[data-prior='false'] { color: #A08CFF; background: rgb(160 140 255 / .16); }
${i} .lw-vp-tag[data-prior='true'] { color: #C8B48A; background: rgb(200 180 138 / .16); }

/* Worklist */
${i} .lw-wl { display: flex; flex-direction: column; height: 100vh; background: var(--lw-surface-1); color: var(--lw-text-high); }
${i} .lw-wl-head { display: flex; align-items: center; gap: 14px; height: 52px; padding: 0 12px; flex-shrink: 0; background: var(--lw-surface-2); border-bottom: 1px solid var(--lw-line); }
${i} .lw-vsep { width: 1px; height: 22px; background: var(--lw-line); flex-shrink: 0; }
${i} .lw-wl-title { margin: 0; font: 600 15px/20px var(--lw-font-ui); }
${i} .lw-wl-search { position: relative; display: flex; align-items: center; gap: 8px; width: min(460px, 40vw); height: 36px; margin-left: 8px; padding: 0 8px 0 10px; border-radius: var(--lw-radius-lg); background: var(--lw-surface-1); border: 1px solid var(--lw-line); color: var(--lw-text-mid); }
${i} .lw-wl-search:focus-within { border-color: var(--lw-iris); }
${i} .lw-wl-search input { flex: 1; min-width: 0; height: 100%; border: 0; outline: none; background: transparent; color: var(--lw-text-high); font: 400 14px/20px var(--lw-font-ui); }
${i} .lw-wl-search input:focus-visible { outline: none; }
${i} .lw-wl-head-end { display: flex; align-items: center; gap: 4px; margin-left: auto; }
${i} .lw-wl-main { display: flex; flex: 1; min-height: 0; }
${i} .lw-wl-lists { display: flex; flex-direction: column; gap: 2px; width: 208px; flex-shrink: 0; padding: 10px 8px; overflow-y: auto; border-right: 1px solid var(--lw-line); }
${i} .lw-wl-lists-title { padding: 10px 8px 4px; font: 600 12px/16px var(--lw-font-ui); color: var(--lw-text-mid); }
${i} .lw-wl-lists-title:first-child { padding-top: 0; }
${i} .lw-wl-list { display: flex; align-items: center; gap: 8px; width: 100%; min-width: 0; height: 32px; padding: 0 8px; border: 0; border-radius: var(--lw-radius); background: transparent; color: var(--lw-text-mid); font: 500 13px/18px var(--lw-font-ui); text-align: left; cursor: pointer; }
${i} .lw-wl-list:hover { background: var(--lw-surface-3); color: var(--lw-text-high); }
${i} .lw-wl-list[aria-current='true'] { background: var(--lw-iris-soft); color: var(--lw-text-high); }
${i} .lw-wl-list-row { display: flex; align-items: center; }
${i} .lw-wl-list-row:hover .lw-finding-act { opacity: 1; }
${i} .lw-wl-count { margin-left: auto; font-size: 12px; color: var(--lw-text-mid); }
${i} .lw-wl-save { margin-top: auto; justify-content: flex-start; }
${i} .lw-wl-dot { display: inline-block; width: 8px; height: 8px; border-radius: 50%; background: var(--lw-iris); flex-shrink: 0; }
${i} .lw-wl-center { display: flex; flex-direction: column; flex: 1; min-width: 0; }
${i} .lw-wl-filters { display: flex; align-items: center; gap: 6px; height: 46px; padding: 0 12px; flex-shrink: 0; overflow-x: auto; border-bottom: 1px solid var(--lw-line); }
${i} .lw-filter { height: 28px; padding: 0 11px; flex-shrink: 0; border-radius: 14px; border: 1px solid var(--lw-line); background: transparent; color: var(--lw-text-mid); font: 500 12px/16px var(--lw-font-ui); cursor: pointer; transition: background var(--lw-motion), color var(--lw-motion), border-color var(--lw-motion); }
${i} .lw-filter:hover { color: var(--lw-text-high); background: var(--lw-surface-3); }
${i} .lw-filter[aria-pressed='true'] { color: var(--lw-text-high); background: var(--lw-iris-soft); border-color: var(--lw-iris); }
${i} .lw-wl-total { margin-left: auto; padding-left: 12px; flex-shrink: 0; font-size: 12px; color: var(--lw-text-mid); }
${i} .lw-wl-table-wrap { flex: 1; min-height: 0; overflow: auto; }
${i} .lw-wl-table { width: 100%; border-collapse: collapse; font-size: 13px; }
${i} .lw-wl-table thead th { position: sticky; top: 0; z-index: 1; height: 34px; padding: 0 12px; text-align: left; white-space: nowrap; background: var(--lw-surface-2); border-bottom: 1px solid var(--lw-line); font: 500 12px/16px var(--lw-font-ui); color: var(--lw-text-mid); }
${i} .lw-wl-sort { display: inline-flex; align-items: center; gap: 4px; padding: 0; border: 0; background: transparent; color: inherit; font: inherit; cursor: pointer; }
${i} .lw-wl-sort:hover, ${i} th[aria-sort] .lw-wl-sort { color: var(--lw-text-high); }
${i} .lw-flip-y { transform: scaleY(-1); }
${i} .lw-wl-table tbody tr { height: 36px; cursor: pointer; border-bottom: 1px solid color-mix(in srgb, var(--lw-line) 70%, transparent); }
${i} .lw-wl-table tbody tr:hover { background: var(--lw-surface-2); }
${i} .lw-wl-table tbody tr[aria-selected='true'] { background: var(--lw-iris-soft); box-shadow: inset 2px 0 0 var(--lw-iris); }
${i} .lw-wl-table td { padding: 0 12px; vertical-align: middle; }
${i} .lw-wl-table tr[data-opened='false'] .lw-wl-patient { font-weight: 600; }
${i} .lw-wl-status-col { width: 28px; padding-right: 0 !important; }
${i} .lw-wl-patient { font-weight: 500; white-space: nowrap; }
${i} .lw-wl-dim { color: var(--lw-text-mid); }
${i} .lw-wl-num { text-align: right !important; }
${i} .lw-nowrap { white-space: nowrap; }
${i} .lw-wl-mod { display: inline-flex; white-space: nowrap; padding: 0 5px; border-radius: 4px; background: var(--lw-surface-3); font: 500 11px/18px var(--lw-font-mono); color: var(--lw-text-high); }
${i} .lw-wl-empty { padding: 32px; text-align: center; color: var(--lw-text-mid); }
${i} .lw-wl-preview { display: flex; flex-direction: column; width: 340px; flex-shrink: 0; background: var(--lw-surface-2); border-left: 1px solid var(--lw-line); }
${i} .lw-wl-preview-id { display: flex; flex-direction: column; gap: 3px; padding: 16px; border-bottom: 1px solid var(--lw-line); font-size: 12px; }
${i} .lw-wl-preview-name { font: 600 17px/22px var(--lw-font-ui); }
${i} .lw-wl-preview-study { margin-top: 8px; font-size: 13px; }
${i} .lw-wl-preview-body { flex: 1; min-height: 0; overflow-y: auto; padding: 14px 16px; }
${i} .lw-wl-series, ${i} .lw-wl-priors { margin: 4px 0 18px; padding: 0; list-style: none; font-size: 12px; }
${i} .lw-wl-series li { display: grid; grid-template-columns: 24px 36px 1fr auto; align-items: center; gap: 8px; height: 26px; }
${i} .lw-wl-series li > :first-child { text-align: right; }
${i} .lw-wl-priors label { display: grid; grid-template-columns: 18px 84px 36px 1fr; align-items: center; gap: 8px; min-height: 30px; padding: 0 6px; border-radius: var(--lw-radius); cursor: pointer; }
${i} .lw-wl-priors label:hover { background: var(--lw-surface-3); }
${i} .lw-wl-priors input { accent-color: var(--lw-iris); width: 14px; height: 14px; }
${i} .lw-wl-mismatch { margin: 0 0 6px 32px; }
${i} .lw-wl-preview-foot { padding: 12px; border-top: 1px solid var(--lw-line); }
${i} .lw-w-full { width: 100%; }
${i} .lw-wl-foot { display: flex; align-items: center; gap: 16px; height: 26px; padding: 0 12px; flex-shrink: 0; background: var(--lw-surface-2); border-top: 1px solid var(--lw-line); font-size: 11px; color: var(--lw-text-mid); }
${i} .lw-ok-dot { display: inline-block; width: 6px; height: 6px; margin-right: 6px; border-radius: 50%; background: var(--lw-ok); vertical-align: middle; }
${i} .lw-wl-reg { margin-left: auto; color: var(--lw-warning); }
${i} .lw-wl-desc { max-width: 320px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
/* Narrow screens (1366 px laptops): drop the least-used columns so Description stays visible. */
@media (max-width: 1600px) {
  ${i} .lw-wl-opt { display: none; }
  ${i} .lw-wl-desc { max-width: 220px; }
}
@media (max-width: 1440px) {
  ${i} .lw-wl-lists { width: 168px; }
  ${i} .lw-wl-preview { width: 300px; }
  ${i} .lw-wl-table td, ${i} .lw-wl-table thead th { padding: 0 8px; }
  ${i} .lw-wl-desc { max-width: 180px; }
}
@media (max-width: 1280px) {
  ${i} .lw-wl-lists { display: none; }
  ${i} .lw-wl-preview { width: 300px; }
}

/* Viewport corner chips: derived series (overlays/DerivedSeriesBadge) and fusion (overlays/FusionControl) */
${i} .lw-dsb { display: inline-flex; align-items: center; gap: 2px; height: 24px; padding: 0 2px 0 0; border-radius: 12px; background: color-mix(in srgb, var(--lw-surface-2) 88%, transparent); border: 1px solid var(--lw-line); color: var(--lw-text-high); font: 500 12px/16px var(--lw-font-ui); pointer-events: auto; max-width: 260px; }
${i} .lw-dsb-tag { display: inline-flex; align-items: center; height: 22px; padding: 0 8px; border-radius: 11px; font: 600 11px/16px var(--lw-font-mono); color: var(--lw-text-high); }
${i} .lw-dsb[data-loaded='false'] .lw-dsb-tag { color: var(--lw-text-mid); }
${i} .lw-dsb-btn { display: inline-flex; align-items: center; justify-content: center; gap: 4px; height: 20px; min-width: 20px; padding: 0 4px; border: 0; border-radius: 10px; background: transparent; color: var(--lw-text-mid); font: inherit; cursor: pointer; }
${i} .lw-dsb-btn:hover { background: var(--lw-surface-3); color: var(--lw-text-high); }
${i} .lw-dsb-btn:focus-visible { outline: 2px solid var(--lw-iris); outline-offset: 1px; }
${i} .lw-dsb-load { padding: 0 10px; background: var(--lw-iris); color: var(--lw-iris-ink); }
${i} .lw-dsb-load:hover { background: var(--lw-iris); color: var(--lw-iris-ink); filter: brightness(1.1); }
${i} .lw-dsb-label { display: inline-flex; align-items: center; gap: 6px; min-width: 0; padding: 0 2px; }
${i} .lw-dsb-dim { color: var(--lw-text-mid); }
${i} .lw-fusion-chip { padding: 0 10px 0 0; height: 24px; color: var(--lw-text-high); }
${i} .lw-fusion-slider, .lw-menu .lw-fusion-slider { display: flex; align-items: center; gap: 8px; padding: 6px 10px 10px; font: 500 11px/16px var(--lw-font-mono); color: var(--lw-text-mid); }
.lw-menu .lw-fusion-slider input { flex: 1; min-width: 160px; accent-color: var(--lw-iris); }

${i} .lw-fusion-badge { display: flex; flex-direction: column; align-items: flex-end; gap: 2px; font: 400 11px/14px var(--lw-font-ui); }
${i} .lw-fusion-badge-tag { padding: 1px 6px; border-radius: 4px; background: var(--lw-iris-soft); color: var(--lw-text-high); font-weight: 600; }
${i} .lw-fusion-badge-dim { opacity: .7; }

/* Viewport prompt (overlays/ViewportPrompt) */
${i} .lw-vprompt-wrap { display: flex; justify-content: center; padding: 8px 12px; pointer-events: none; }
${i} .lw-vprompt { display: flex; align-items: center; flex-wrap: wrap; gap: 10px 12px; max-width: min(720px, 100%); padding: 10px 10px 10px 14px; border-radius: var(--lw-radius-lg); background: var(--lw-surface-2); border: 1px solid var(--lw-line); border-left: 3px solid var(--lw-iris); box-shadow: 0 8px 24px rgba(0,0,0,.35); color: var(--lw-text-high); font: 400 13px/18px var(--lw-font-ui); pointer-events: auto; }
${i} .lw-vprompt[data-type='warning'], ${i} .lw-vprompt[data-type='error'] { border-left-color: var(--lw-warning); }
${i} .lw-vprompt-icon { flex-shrink: 0; color: var(--lw-text-mid); }
${i} .lw-vprompt[data-type='warning'] .lw-vprompt-icon { color: var(--lw-warning); }
${i} .lw-vprompt-msg { flex: 1 1 240px; min-width: 0; }
${i} .lw-vprompt-actions { display: flex; gap: 6px; margin-left: auto; }

/* Preferences (settings/prefs.ts) */
body.leniewer-no-corner-text [data-cy^='viewport-overlay-'] { visibility: hidden; }
body.leniewer-no-corner-text [data-cy='viewport-pane'] { position: relative; }
body.leniewer-no-corner-text [data-cy='viewport-pane']::after {
  content: 'Corner text off'; position: absolute; left: 8px; bottom: 6px; z-index: 5;
  font: 400 11px/1 var(--lw-font-ui); color: #8F8D88; pointer-events: none;
}
body.leniewer-compact-ribbon .lw-tool-label { display: none; }
body.leniewer-compact-ribbon .lw-tool { height: 40px; min-width: 40px; }

@keyframes lw-sweep { 0% { transform: translateX(-100%); } 100% { transform: translateX(360%); } }
@keyframes lw-fade { from { opacity: 0; } to { opacity: 1; } }
@media (prefers-reduced-motion: reduce) {
  ${i} *, ${i} *::before, ${i} *::after { animation-duration: 1ms !important; transition-duration: 1ms !important; }
  ${i} .lw-scan--sweep > span { animation: none; width: 100%; opacity: .5; }
}
`;var o=t(64683);let n="leniewer",d="leniewer-darkroom",s="leniewer.theme";function p(e,r){return`${e} {
${Object.entries(r).map(([e,r])=>`  ${e}: ${r};`).join("\n")}
}`}let c=new Set;function w(){let e=document.body.dataset.lwTheme;return e&&l.D7.includes(e)?e:"reading"}function x(e){if(l.D7.includes(e)){document.body.dataset.lwTheme=e;try{window.localStorage.setItem(s,e)}catch{}c.forEach(r=>r(e))}}function g(e){return c.add(e),()=>c.delete(e)}function u(e){if(document.body.classList.add(n),document.body.dataset.lwTheme=function(){try{let e=window.localStorage.getItem(s);return e&&l.D7.includes(e)?e:null}catch{return null}}()??(e&&l.D7.includes(e)?e:"reading"),!document.getElementById(d)){let e,r=document.createElement("style");r.id=d,r.textContent=`${l.D7.map(e=>{let r=l.LH[e];return p("reading"===e?`body.${n}, body.${n}[data-lw-theme='reading']`:`body.${n}[data-lw-theme='${e}']`,{...{...(0,l.eO)(r),...(0,l.$r)(r)},"color-scheme":"daylight"===e?"light":"dark"})}).join("\n")}
${e=l.LH.reading,p(["[data-cy='viewport-pane']",".series-modality-label"].map(e=>`body.${n}[data-lw-theme='daylight'] ${e}`).join(",\n"),{...(0,l.eO)(e),...(0,l.$r)(e),"color-scheme":"dark"})}
${a}`,document.head.appendChild(r)}document.title="Leniewer",(0,o.J)()}},63750(e,r,t){t.d(r,{$r:()=>p,D7:()=>l,LH:()=>a,MO:()=>n,UD:()=>i,YX:()=>o,eO:()=>s});let l=["reading","clinic","daylight"],i={reading:{label:"Reading room",hint:"Dim room, darkest interface"},clinic:{label:"Clinic",hint:"Brighter rooms"},daylight:{label:"Daylight",hint:"Office desks, worklist, referrers"}},a={reading:{viewport:"#000000",surface1:"#0B0B0C",surface2:"#131314",surface3:"#1C1C1E",line:"#262628",textHigh:"#E4E2DC",textMid:"#9E9C96",textLow:"#67655F",iris:"#A08CFF",irisInk:"#14112A",critical:"#E5484D",warning:"#E8A23A",ok:"#4CB782",prior:"#C8B48A"},clinic:{viewport:"#000000",surface1:"#151517",surface2:"#1D1D20",surface3:"#26262A",line:"#333337",textHigh:"#ECEAE4",textMid:"#A9A7A1",textLow:"#75736D",iris:"#A99AFF",irisInk:"#14112A",critical:"#E5484D",warning:"#E8A23A",ok:"#4CB782",prior:"#C8B48A"},daylight:{viewport:"#000000",surface1:"#F6F5F2",surface2:"#FFFFFF",surface3:"#EDECE8",line:"#DAD8D2",textHigh:"#1A1A1C",textMid:"#5C5A55",textLow:"#8C8A84",iris:"#5B45D6",irisInk:"#FFFFFF",critical:"#C9252C",warning:"#A86A00",ok:"#18794E",prior:"#7A6634"}},o={measurement:"#F2D16B",selected:"#A08CFF",ai:"#E8A23A"},n="'Atkinson Hyperlegible Mono', ui-monospace, 'SF Mono', Menlo, monospace";function d(e){let r=parseInt(e.slice(1),16),t=(r>>16&255)/255,l=(r>>8&255)/255,i=(255&r)/255,a=Math.max(t,l,i),o=Math.min(t,l,i),n=(a+o)/2,d=0,s=0;if(a!==o){let e=a-o;s=n>.5?e/(2-a-o):e/(a+o),d=(a===t?(l-i)/e+6*(l<i):a===l?(i-t)/e+2:(t-l)/e+4)*60}let p=e=>Math.round(10*e)/10;return`${p(d)} ${p(100*s)}% ${p(100*n)}%`}function s(e){return{"--lw-viewport":e.viewport,"--lw-surface-1":e.surface1,"--lw-surface-2":e.surface2,"--lw-surface-3":e.surface3,"--lw-line":e.line,"--lw-text-high":e.textHigh,"--lw-text-mid":e.textMid,"--lw-text-low":e.textLow,"--lw-iris":e.iris,"--lw-iris-ink":e.irisInk,"--lw-iris-soft":`color-mix(in srgb, ${e.iris} 14%, transparent)`,"--lw-critical":e.critical,"--lw-warning":e.warning,"--lw-ok":e.ok,"--lw-prior":e.prior,"--lw-font-ui":"'Atkinson Hyperlegible Next', 'Segoe UI', system-ui, sans-serif","--lw-font-mono":n,"--lw-radius":"6px","--lw-radius-lg":"8px","--lw-motion":"120ms cubic-bezier(0.2, 0, 0, 1)"}}function p(e){return{"--highlight":d(e.iris),"--neutral":d(e.textMid),"--neutral-light":d(e.textHigh),"--neutral-dark":d(e.surface3),"--background":d(e.surface1),"--foreground":d(e.textHigh),"--card":d(e.surface2),"--card-foreground":d(e.textHigh),"--popover":d(e.surface3),"--popover-foreground":d(e.textHigh),"--primary":d(e.iris),"--primary-foreground":d(e.irisInk),"--secondary":d(e.surface3),"--secondary-foreground":d(e.textHigh),"--muted":d(e.surface3),"--muted-foreground":d(e.textMid),"--accent":d(e.surface3),"--accent-foreground":d(e.textHigh),"--destructive":d(e.critical),"--destructive-foreground":"0 0% 100%","--border":d(e.line),"--input":d(e.line),"--ring":d(e.iris),"--radius":"0.375rem"}}}}]);
//# sourceMappingURL=5775.bundle.8b6628f916f58f85.js.map