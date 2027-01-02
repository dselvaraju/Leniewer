"use strict";(globalThis.rspackChunk=globalThis.rspackChunk||[]).push([[5944],{73480(e,t,r){r.d(t,{Z_:()=>d,iC:()=>g,zj:()=>p});var i=r(10606),a=r(67179);let n=e=>Array.isArray(e)?e[0]:e,l=e=>e?.instance??e?.instances?.[0]??e?.images?.[0]??{},o=e=>`${e?.SeriesDescription??""} ${l(e).SeriesDescription??""}`.toUpperCase();function d(e){let t=l(e),r=String(n(t.ImageLaterality??t.Laterality??t.SharedFunctionalGroupsSequence?.[0]?.FrameAnatomySequence?.[0]?.FrameLaterality)??"").toUpperCase();if("R"===r||"L"===r)return r;let i=/(?:^|[^A-Z])(R|L)\s?-?(CC|MLO|ML|LM|XCCL|XCCM)\b|\b(RIGHT|LEFT)\b/.exec(o(e));if(i)return i[1]??i[3][0]}let s={0x17caba94:"CC","R-10242":"CC",0x17cddf49:"MLO","R-10226":"MLO",0x17cc3964:"ML","R-10224":"ML"};function p(e){let t=l(e),r=n(t.ViewCodeSequence)?.CodeValue;if(r&&s[r])return s[r];let i=String(n(t.ViewPosition)??"").toUpperCase(),a=`${i} ${o(e)}`;return/\bMLO\b/.test(a)?"MLO":/\b(XCCL|XCCM|CC)\b/.test(a)?"CC":/\b(ML|LM|LMO)\b/.test(a)?"ML":void 0}function c(e){if((e?.Modality??l(e).Modality)!=="MG")return;let t=d(e),r=p(e);return t&&r?`${t}${"ML"===r?"MLO":r}`:void 0}function w(e){let t=String(n(l(e).ViewPosition)??"").toUpperCase();if("PA"===t||"AP"===t)return t;if(["LL","RL","LAT","LATERAL"].includes(t))return"LAT";let r=o(e);return/\bLAT(ERAL)?\b|\bLL\b|\bRL\b/.test(r)?"LAT":/\bPA\b|POSTERO/.test(r)?"PA":/\bAP\b|PORTABLE|ANTERO/.test(r)?"AP":void 0}function x(e){if((e?.Modality??l(e).Modality)!=="MR")return;let t=o(e);return/LOC|SCOUT|SURVEY|3.?PLANE|CALIBRATION/.test(t)?"LOC":/ADC|APPARENT/.test(t)?"ADC":/DWI|DIFF|TRACE|B\s?1000/.test(t)?"DWI":/FLAIR/.test(t)?"FLAIR":/SWI|SWAN|SUSCEPT|T2\*/.test(t)?"SWI":/T1/.test(t)&&/POST|\+C|GAD|GD|CONTRAST|\bC\+/.test(t)?"T1C":/T1|MPRAGE|SPGR|BRAVO/.test(t)?"T1":/T2/.test(t)?"T2":"OTHER"}function u(e){let t=e?.ModalitiesInStudy??e?.series?.map(e=>e.Modality)??[],r=(Array.isArray(t)?t:String(t).split(/[\\,/]/)).map(e=>String(e).toUpperCase());return r.includes("MG")?"MG":r.includes("CR")||r.includes("DX")?"XR":r.includes("MR")?"MR":r.includes("PT")?"PT":r.includes("CT")?"CT":r[0]}function g(e){let t,r;e.addCustomAttribute("leniewerBreastImage","Breast laterality and view (RCC, LMLO …)",c),e.addCustomAttribute("leniewerXrayView","Radiograph view (PA, AP, LAT)",w),e.addCustomAttribute("leniewerMrSequence","MR sequence family",x),e.addCustomAttribute("leniewerStudyOrder","Current study 0, confirmed priors 1, 2 …, others -1",(e,t)=>(0,a.en)(e,t?.studies)),e.addCustomAttribute("leniewerHasPrior","A confirmed prior is open",(e,t)=>(t?.studies??[]).some(e=>(0,a.en)(e,t.studies)>0)),t=i.bj,r=i.GZ,e.addCustomAttribute(t,"The series to show as a volume",r),e.addCustomAttribute("leniewerStudyKind","Study kind (MG, XR, MR, CT …)",u)}},86984(e,t,r){r.d(t,{Ge:()=>n,T9:()=>l});var i=r(88479),a=r(73480);function n(e){let t,r=String((Array.isArray(t=e?.PatientOrientation)?t[0]:"string"==typeof t?t.split("\\")[0]:void 0)??"").toUpperCase();return!!r.startsWith("P")||!r.startsWith("A")&&void 0}function l({servicesManager:e}){let{cornerstoneViewportService:t}=e.services,r=[t.subscribe(t.EVENTS.VIEWPORT_DATA_CHANGED,({viewportId:e})=>requestAnimationFrame(()=>(e=>{let r=t.getCornerstoneViewport(e),l=r?.getCurrentImageId?.();if(!l||"function"!=typeof r.worldToCanvas)return;let o=function(e){if(e?.Modality!=="MG")return;let t=(0,a.Z_)({instance:e,SeriesDescription:e?.SeriesDescription});if(!t)return;let r="R"===t;return{flipHorizontal:(n(e)??r)!==r,chestWallRight:r}}(i.metaData.get("instance",l));o&&(r.setCamera({flipHorizontal:o.flipHorizontal}),function(e,t){let r=e.getImageData?.(),i=r?.dimensions;if(!r?.imageData||!i)return;let a=[[-.5,(i[1]-1)/2,0],[i[0]-.5,(i[1]-1)/2,0]].map(t=>e.worldToCanvas(r.imageData.indexToWorld(t))),n=a[0][1],l=a.map(e=>e[0]),o=t?Math.max(...l):Math.min(...l),d=t?e.canvas.clientWidth:0,s=e.canvasToWorld([o,n]),p=e.canvasToWorld([d,n]),c=[0,1,2].map(e=>s[e]-p[e]),{focalPoint:w,position:x}=e.getCamera();e.setCamera({focalPoint:w.map((e,t)=>e+c[t]),position:x.map((e,t)=>e+c[t])})}(r,o.chestWallRight),r.render())})(e)))];return()=>{r.forEach(e=>e.unsubscribe())}}},91339(e,t,r){r.d(t,{$t:()=>o,Dm:()=>i,IX:()=>a,_k:()=>n,eY:()=>l,tO:()=>d});let i=e=>Number(/\/frames\/(\d+)/.exec(e)?.[1]??/[?&]frame=(\d+)/.exec(e)?.[1]??0)||void 0,a=e=>e.startsWith("dicomfile:"),n=(e,t)=>`${e}#${t&&t>1?t:""}`,l=e=>Number(e?.NumberOfFrames)>1;function o(e,t,r,a){for(let n of e){if(n.SeriesInstanceUID!==t)continue;let e=n.images?.findIndex(e=>e.SOPInstanceUID===r&&(l(e)||!a||(i(e.imageId)??1)===a))??-1;if(e<0)continue;let o=n.images[e];if(!l(o))return{ds:n,instance:o,index:e,imageId:o.imageId};let d=Math.min(Math.max(a??1,1),Number(o.NumberOfFrames)),s=n.images.slice(0,e).reduce((e,t)=>e+(Number(t.NumberOfFrames)||1),0);return{ds:n,instance:o,index:s+d-1,imageId:function(e,t){if(/\/frames\/\d+/.test(e))return e.replace(/\/frames\/\d+/,`/frames/${t}`);let r=e.replace(/[?&]frame=\d+/,"");return`${r}${r.includes("?")?"&":"?"}frame=${t}`}(o.imageId,d),frame:d}}}let d=e=>`Im ${e.instanceNumber??(e.frame?1:e.imageIndex+1)}${e.frame?` frame ${e.frame}`:""}`},8052(e,t,r){r.d(t,{Q:()=>b});var i=r(88479),a=r(24482),n=r(91339);let l=(0,a.$)("leniewer.keyImages.v2",200,e=>Math.max(0,...(e??[]).map(e=>Date.parse(e.flaggedAt)||0))),o=new Set,d=new Map,s=new Map,p=[],c=new Set,w=0,x=e=>!!e&&[e.imageId,e.studyInstanceUid,e.sopInstanceUid].every(e=>"string"==typeof e),u=e=>`${e.studyInstanceUid} ${e.seriesInstanceUid} ${h(e)}`,g=()=>[...s.values()].flat().map(e=>d.has(u(e))?{...e,...d.get(u(e))}:e);function f(){p=g(),w+=1,o.forEach(e=>e())}function m(e,t){let r=t((c.has(e)?void 0:l.read(e))??s.get(e)??[]).slice(-500);s.set(e,r),l.write(e,r)?c.delete(e):c.add(e)}let h=e=>(0,n._k)(e.sopInstanceUid,e.frame??(0,n.Dm)(e.imageId)),v=(e,t)=>h(e)===h(t),b={list:e=>e?p.filter(t=>e.includes(t.studyInstanceUid)):p,has:function(e){if(!e||!p.length)return!1;if(!(0,n.IX)(e))return p.some(t=>t.imageId===e);let t=(0,n._k)(i.metaData.get("instance",e)?.SOPInstanceUID,(0,n.Dm)(e));return p.some(e=>h(e)===t)},find:e=>p.find(t=>v(t,e)),toggle(e){let t=p.some(t=>v(t,e));return m(e.studyInstanceUid,r=>[...r.filter(t=>!v(t,e)),...t?[]:[e]]),f(),!t},add(e){for(let t of new Set(e.map(e=>e.studyInstanceUid)))m(t,r=>[...r,...e.filter(e=>e.studyInstanceUid===t&&!r.some(t=>v(t,e)))]);e.length&&f()},remove(e){p.filter(t=>v(t,e)).forEach(t=>m(t.studyInstanceUid,t=>t.filter(t=>!v(t,e)))),f()},relocate(e){e.size&&(e.forEach((e,t)=>d.set(u(t),e)),f())},catchUp:y,clear(e){e.forEach(e=>m(e,()=>[])),f()},subscribe:e=>(o.add(e),()=>o.delete(e)),getVersion:()=>w};function y(){l.studies().filter(e=>!c.has(e)).forEach(e=>s.set(e,(l.read(e)??[]).filter(x)));let e=JSON.stringify(p);JSON.stringify(p=g())!==e&&f()}l.takeOver("leniewer.keyImages.v1",e=>[...new Set(e.filter(x).map(e=>e.studyInstanceUid))].map(t=>{let r=e.filter(e=>x(e)&&e.studyInstanceUid===t);return!!(l.read(t)||l.write(t,r))||(s.set(t,r),c.add(t),!1)}).every(Boolean)),y(),l.follow((e,t)=>{c.has(e)||(s.set(e,t.filter(x)),f())},y)},64696(e,t,r){r.d(t,{A4:()=>w,f:()=>x,kM:()=>u,qA:()=>g});var i=r(52512),a=r(58026);let n="1.2.840.10008.5.1.4.1.1.",l={[`${n}9.1.1`]:"12-lead ECG",[`${n}9.1.2`]:"ECG recording",[`${n}9.1.3`]:"Ambulatory ECG",[`${n}9.1.4`]:"ECG recording"},o={[`${n}9.2.1`]:"Pressure recording",[`${n}9.3.1`]:"Electrophysiology recording",[`${n}9.4`]:"Sound recording",[`${n}9.5`]:"Arterial pulse recording",[`${n}9.6`]:"Respiratory recording",[`${n}9.7.1`]:"EEG recording",[`${n}9.7.2`]:"EMG recording",[`${n}9.7.3`]:"Eye movement recording",[`${n}9.7.4`]:"Sleep EEG recording",[`${n}9.8`]:"Body position recording",[`${n}104.2`]:"Clinical document (CDA)",[`${n}104.3`]:"3D model",[`${n}104.4`]:"3D model",[`${n}104.5`]:"3D model",[`${n}66`]:"Raw data",[`${n}66.1`]:"Image registration",[`${n}66.2`]:"Image registration",[`${n}66.3`]:"Image registration",[`${n}66.4`]:"Segmentation",[`${n}66.5`]:"Surface model",[`${n}66.6`]:"Nerve tract model",[`${n}11`]:"Presentation state",[`${n}88`]:"Structured report",[`${n}481.3`]:"Radiotherapy structures",[`${n}481`]:"Radiotherapy data"},d=`${n}104.1`,s=e=>Array.isArray(e)?e[0]:e,p=e=>Array.isArray(e)?e:e?[e]:[],c=e=>s(e?.AvailableTransferSyntaxUID)||s(e?.TransferSyntaxUID)||void 0;function w(e,t){let r=(0,a.Xc)(e);if("MPEG-2"===r||"H.265"===r&&!t('video/mp4; codecs="hvc1.1.6.L93.B0"'))return(0,a.e8)(r)}function x(e,t){let r,n=String(s(e?.SOPClassUID)??"");if(l[n])return{kind:"ecg",name:l[n],cannotShow:function(e){let t=p(e?.WaveformSequence);if(!(!t.length||t.some(e=>{let t=p(e.ChannelDefinitionSequence).map(e=>s(e.ChannelSensitivityUnitsSequence)?.CodeValue);if(t.length&&t.every(i.gz))return!1;let[r,a]=[s(e.WaveformSampleInterpretation),Number(s(e.WaveformBitsAllocated))];return!r||!a||(0,i.tx)(r,a)})))return t.flatMap(e=>p(e.ChannelDefinitionSequence)).map(e=>s(e.ChannelSensitivityUnitsSequence)?.CodeValue).every(i.gz)?i.xt:"Its samples are stored in a format Leniewer does not read."}(e)};if(n===d){let t=String(s(e.MIMETypeOfEncapsulatedDocument)??"application/pdf").trim();return{kind:"pdf",name:"PDF document",cannotShow:/^application\/(x-)?pdf$/i.test(t)?void 0:"It is not a PDF, although it is filed as one."}}if((r=c(e))?!!(0,a.Xc)(r):"YBR_PARTIAL_420"===s(e?.PhotometricInterpretation))return{kind:"video",name:"Video clip",cannotShow:w(c(e),t)}}function u(e){let t=String(s(e?.SOPClassUID)??""),r=function(e){let t=e.split(".");for(;t.length;t.pop())if(o[t.join(".")])return o[t.join(".")]}(t),a=t===`${n}66.4`||t===`${n}481.3`;return{kind:"other",name:r??"Unknown object",cannotShow:t===`${n}9.2.1`?i.xt:a?"It does not say which images it belongs to, so it cannot be laid over them.":r?"Leniewer has no view for this kind of data.":"Leniewer does not know this kind of data."}}let g=[...Object.keys(l),d]},35324(e,t,r){r.d(t,{Jn:()=>o,$e:()=>p,C3:()=>c});var i=r(22603),a=r(41262);let n=()=>new a.W("failed","Only part of the file arrived from the archive.");function l(e,t,r){let i=Uint8Array.from(t,e=>e.charCodeAt(0));for(let t=e.indexOf(i[0],r);t>=0&&t+i.length<=e.length;t=e.indexOf(i[0],t+1)){let r=1;for(;r<i.length&&e[t+r]===i[r];)r++;if(r===i.length)return t}return -1}function o({servicesManager:e,extensionManager:t}){let[r]=t.getActiveDataSource?.()??[];return{wadoRoot:r?.getConfig?.()?.wadoRoot,headers:e.services.userAuthenticationService?.getAuthorizationHeader?.()??{}}}async function d(e,t,r){let i;if(!e.wadoRoot)throw new a.W("failed","This archive does not hand out the original file.");let{StudyInstanceUID:n,SeriesInstanceUID:l,SOPInstanceUID:o}=t,d=`${e.wadoRoot}/studies/${n}/series/${l}/instances/${o}`;try{i=await fetch(d,{headers:{...e.headers,Accept:'multipart/related; type="application/dicom"; transfer-syntax=*'},signal:r,redirect:"manual"})}catch{throw new a.W("failed","The archive could not be reached.")}if("opaqueredirect"===i.type)throw new a.W("failed","The archive passed the request on to another address, which Leniewer does not follow.");if(!i.ok||!i.body){var s;throw new a.W("failed",401===(s=i.status)||403===s?"The archive did not accept your sign-in for this file.":404===s||410===s?"The archive does not have this file any more.":"The archive did not send the file.")}return i}let s=e=>String(e?.url??"").startsWith("dicomfile:");async function p(e,t,{signal:r,onProgress:o}){if(s(t))return new Uint8Array(await i.Ay.wadouri.loadFileRequest(t.url));let c=await d(e,t,r),w=c.body.getReader(),x=[],u=0;try{for(;;){let{done:e,value:t}=await w.read();if(e)break;x.push(t),u+=t.length,o()}}catch{throw new a.W("failed","The connection to the archive was lost.")}let g=new Uint8Array(u),f=0;for(let e of x)g.set(e,f),f+=e.length;return function(e,t){if(!/^\s*multipart\//i.test(t??""))return e;let r=/boundary=(?:"([^"]+)"|([^;\s]+))/i.exec(t);if(!r)throw new a.W("failed","The archive sent a reply that could not be read.");let i=`--${r[1]??r[2]}`,o=l(e,i,0),d=o<0?-1:l(e,"\r\n\r\n",o);if(d<0)throw n();let s=d+4,p=/^content-length:\s*(\d+)/im.exec(Array.from(e.subarray(o,d),e=>String.fromCharCode(e)).join(""));if(p){let t=s+Number(p[1]);if(0===l(e.subarray(t,t+i.length+2),`\r
${i}`,0))return e.subarray(s,t)}let c=l(e,`\r
${i}`,s);if(c<0)throw n();return e.subarray(s,c)}(g,c.headers.get("content-type"))}async function c(e,t){if(s(t))return;let r=new AbortController;try{let i=(await d(e,t,r.signal)).body.getReader(),a="";for(;a.length<8192;){let{done:e,value:t}=await i.read();if(e)break;for(let e of t.subarray(0,8192))a+=String.fromCharCode(e);let r=/\x02\x00\x10\x00UI[\s\S]{2}([\d.]+)[^\d.]/.exec(a);if(r)return r[1]}}catch{}finally{r.abort()}}},62043(e,t,r){r.d(t,{FE:()=>d,KS:()=>w,ks:()=>p,u0:()=>c});var i=r(50313),a=r(55619),n=r(52512),l=r(41262);function o(e,t){let r=(0,a.HM)(e.subarray(t)),i=new Uint8Array(t+r.length);return i.set(e.subarray(0,t)),i.set(r,t),i}function d(e,t){let r;try{r=i.parseDicom(e,{inflater:o})}catch{throw new l.W("damaged","The file ends early or cannot be read.")}if(r.string("x00080018")!==t)throw new l.W("failed","The archive sent a different file from the one asked for.");return{dataSet:r,bytes:r.byteArray,transferSyntax:r.string("x00020010")}}let s={"ISO_IR 192":"utf-8",GB18030:"gb18030",GBK:"gbk"};function p({dataSet:e,bytes:t,transferSyntax:r}){let i=new TextDecoder(s[e.string("x00080005")]??"windows-1252"),a=(e,r)=>{let a=e?.elements[r];if(a?.length)return i.decode(t.subarray(a.dataOffset,a.dataOffset+a.length)).replace(/[\0 ]+$/,"").trim()||void 0},l=(e,t)=>e?.elements[t]?(0,n.$Q)(a(e,t)):void 0,o=(e,t)=>(e?.elements[t]?.items??[]).map(e=>e.dataSet),d="1.2.840.10008.1.2.2"!==r;return o(e,"x54000100").map(e=>{let r=e.elements.x54001010,i=e.uint16("x54001004")??0,n=e.elements.x5400100a,s=a(e,"x54001006")??"",p=new DataView(t.buffer,t.byteOffset,t.byteLength);return{label:a(e,"x003a0020"),channelCount:e.uint16("x003a0005")??0,sampleCount:e.uint32("x003a0010")??0,frequency:l(e,"x003a001a"),bitsAllocated:i,interpretation:s,littleEndian:d,padding:(()=>{if(!n||n.length<i/8)return;let e=n.dataOffset;return"SS"===s?p.getInt16(e,d):"US"===s?p.getUint16(e,d):"SL"===s?p.getInt32(e,d):"UL"===s?p.getUint32(e,d):"SB"===s?p.getInt8(e):p.getUint8(e)})(),data:r?t.subarray(r.dataOffset,r.dataOffset+r.length):new Uint8Array(0),channels:o(e,"x003a0200").map(e=>{let[t]=o(e,"x003a0208"),[r]=o(e,"x003a0211");return{label:a(e,"x003a0203"),source:a(t,"x00080104"),sensitivity:l(e,"x003a0210"),unit:a(r,"x00080100"),unitScheme:a(r,"x00080102"),correction:l(e,"x003a0212"),baseline:l(e,"x003a0213"),timeSkew:l(e,"x003a0214"),sampleSkew:l(e,"x003a0215")}})}})}function c({dataSet:e,bytes:t}){let r=e.elements.x00420011;if(!r?.length)throw new l.W("damaged","The file holds no document.");let i=e.uint32("x00420015");if(i>r.length)throw new l.W("damaged","The document is cut short.");return t.subarray(r.dataOffset,r.dataOffset+(i||r.length))}function w({dataSet:e,bytes:t}){let r=e.elements.x7fe00010?.fragments??[];if(!r.length)throw new l.W("damaged","The file holds no video.");let i=new Uint8Array(r.reduce((e,t)=>e+t.length,0)),a=0;for(let e of r)i.set(t.subarray(e.position,e.position+e.length),a),a+=e.length;return i}},52512(e,t,r){r.d(t,{$Q:()=>a,gz:()=>p,oM:()=>f,tx:()=>d,xt:()=>m});var i=r(41262);let a=(e="")=>/^[+-]?(\d+\.?\d*|\.\d+)(e[+-]?\d+)?$/i.test(e.trim())?Number(e):NaN,n={V:1e3,mV:1,uV:.001,µV:.001,μV:.001,nV:1e-6},l=/^(k|h|m)?(mm\[Hg\]|m\[Hg\]|Pa|bar|cm\[H2O\]|m\[H2O\])$/i,o={SB:{bits:8,read:(e,t)=>e.getInt8(t)},UB:{bits:8,read:(e,t)=>e.getUint8(t)},SS:{bits:16,read:(e,t,r)=>e.getInt16(t,r)},US:{bits:16,read:(e,t,r)=>e.getUint16(t,r)},SL:{bits:32,read:(e,t,r)=>e.getInt32(t,r)},UL:{bits:32,read:(e,t,r)=>e.getUint32(t,r)}},d=(e,t)=>!!e&&o[e]?.bits===t,s=(e,t)=>"UCUM"===t&&e?n[e]:void 0,p=e=>l.test(e??""),c=e=>!!e&&Number.isFinite(e),w=/^(?:lead\s+)?(III|II|I|aVR|aVL|aVF|V[1-9]R?)(?=$|[\s,(])(.*)$/i,x=/inver|revers|negat|flip|opposite|posterior|right|[-−]/i;function u(e){let t=e.trim(),r=w.exec(t);return(r&&!x.test(r[2])?r[1]:t.replace(/^lead\s+/i,"").replace(/\s+/g," ")).toUpperCase()}let g=(e,t)=>(e*t.sensitivity*(t.correction??1)+(t.baseline??0))*s(t.unit,t.unitScheme);function f(e){if(!d(e.interpretation,e.bitsAllocated))throw new i.W("unsupported","Its samples are stored in a format Leniewer does not read.");let t=e.bitsAllocated/8,r=e.channelCount*e.sampleCount*t,a=r%2==1&&e.data.length===r+1;if(!r||e.data.length!==r&&!a)throw new i.W("damaged","The recording does not hold the number of samples it says it does.");if(e.channels.length!==e.channelCount)throw new i.W("damaged","The list of leads does not match the recording.");if(!e.frequency||!(e.frequency>0)||!Number.isFinite(e.frequency))throw new i.W("damaged","The file does not say how fast the recording was sampled.");let n=e.channels.map(e=>p(e.unit));if(n.every(Boolean))throw new i.W("unsupported",m);let l=e.channels.every((e,t)=>n[t]||c(e.sensitivity)&&(void 0===e.correction||c(e.correction))&&(void 0===e.baseline||Number.isFinite(e.baseline))&&void 0!==s(e.unit,e.unitScheme)),{read:w}=o[e.interpretation],x=new DataView(e.data.buffer,e.data.byteOffset,e.data.byteLength),f=e.channels.map((r,i)=>{let a,o,d=(a=r.label?.trim(),o=r.source?.trim(),a||o?a?o&&u(a)!==u(o)?`${a} (coded as ${o})`:a:o.replace(/^lead\s+/i,""):`Channel ${i+1}, no lead name`);if(n[i])return{name:d,values:new Float32Array(0),min:0,max:0,notDrawn:"Pressure channel, not shown"};let s=new Float32Array(e.sampleCount),p=1/0,c=-1/0;for(let a=0;a<e.sampleCount;a++){let n=w(x,(a*e.channelCount+i)*t,e.littleEndian),o=n===e.padding?NaN:l?g(n,r):n;s[a]=o,o<p&&(p=o),o>c&&(c=o)}return p>c?{name:d,values:s,min:0,max:0,notDrawn:"No samples recorded"}:{name:d,values:s,min:p,max:c}});return{label:e.label,calibrated:l,frequency:e.frequency,sampleCount:e.sampleCount,duration:e.sampleCount/e.frequency,leads:f,skewed:e.channels.some((e,t)=>!n[t]&&(!!e.timeSkew||!!e.sampleSkew||Number.isNaN(e.timeSkew)||Number.isNaN(e.sampleSkew)))}}let m="It is a pressure recording, and Leniewer shows only ECG recordings."},55456(e,t,r){r.d(t,{v:()=>o});var i=r(41262);let a="PDF worker stopped",n=e=>new URL(`${window.PUBLIC_URL||"/"}pdfjs/${e}/`,document.baseURI).href;async function l(e,t,i){let l=new Worker(new URL(r.p+r.u(5631),r.b),Object.assign({},{type:"module"},{type:void 0})),o=new e.PDFWorker({port:l}),d=e.getDocument({data:t.slice(),worker:o,stopAtErrors:i,isEvalSupported:!1,enableXfa:!1,verbosity:e.VerbosityLevel.ERRORS,cMapUrl:n("cmaps"),cMapPacked:!0,standardFontDataUrl:n("standard_fonts")}),s=()=>{d.destroy().catch(()=>{}).finally(()=>{o.destroy(),l.terminate()})},p=new Promise((e,t)=>l.addEventListener("error",()=>t(Error(a))));try{return{doc:await Promise.race([d.promise,p]),annotationMode:e.AnnotationMode.ENABLE_STORAGE,incomplete:!i,dispose:s}}catch(e){throw s(),e}}async function o(e,t=!1){if(!String.fromCharCode(...e.subarray(0,1024)).includes("%PDF-"))throw new i.W("damaged","The document inside is not a readable PDF.");let n=await r.e(3419).then(r.bind(r,61206));try{let r=await l(n,e,!t);if(r.doc.numPages)return r;r.dispose()}catch(r){let e=function(e){if(e instanceof i.W)return e;if(e?.name==="PasswordException")return new i.W("unsupported","The document is locked with a password.");let t=`${e?.name} ${e?.message} ${e?.details??""}`;return/InvalidPDF|FormatError|XRef|MissingDataException|invalid pdf|bad (?:end|xref|token)|structure/i.test(t)?new i.W("damaged","The document cannot be read."):new i.W("failed","The document arrived, but the part of Leniewer that reads it did not work.")}(r);if("unsupported"===e.kind||"failed"===e.kind&&(t||r?.message===a))throw e}if(!t)return o(e,!0);throw new i.W("damaged","The document cannot be read.")}},41262(e,t,r){r.d(t,{W:()=>i});class i extends Error{constructor(e,t,r){super(t),this.kind=void 0,this.next=void 0,this.name="OpenProblem",this.kind=e,this.next=r}}},58026(e,t,r){r.d(t,{Xc:()=>n,e8:()=>l,oC:()=>d});var i=r(41262);let a=[[/^1\.2\.840\.10008\.1\.2\.4\.10[01](\.1)?$/,"MPEG-2"],[/^1\.2\.840\.10008\.1\.2\.4\.10[2-6](\.1)?$/,"H.264"],[/^1\.2\.840\.10008\.1\.2\.4\.10[78]$/,"H.265"]],n=e=>a.find(([t])=>t.test(e??""))?.[1],l=e=>`It is ${e} video, which this browser cannot play.`,o=(e,t)=>String.fromCharCode(...e.subarray(t,t+4));function d(e,t){if("MPEG-2"===t)throw new i.W("unsupported",l(t));if(e.length<16)throw new i.W("damaged","The file holds no video.");if("ftyp"!==o(e,4))throw new i.W("unsupported","The video is packed in a way this browser cannot play.");let{types:r,whole:a}=function(e){let t=new DataView(e.buffer,e.byteOffset,e.byteLength),r=[],i=0;for(;i+8<=e.length;){let a=o(e,i+4);if(!/^[\x20-\x7e]{4}$/.test(a))break;let n=t.getUint32(i);if(1===n&&i+16<=e.length&&(n=Number(t.getBigUint64(i+8))),0===n&&(n=e.length-i),n<8)break;r.push(a),i+=n}return{types:r,whole:i<=e.length}}(e);if(!a||!r.includes("moov"))throw new i.W("damaged","The video is cut short.")}},61051(e,t,r){let i;r.d(t,{X:()=>l,x:()=>o});var a=r(88479),n=r(41262);function l(){return(i??=function(){try{let e=document.createElement("canvas"),t=e.getContext("webgl2")??e.getContext("webgl");return t?.getExtension("WEBGL_lose_context")?.loseContext(),!!t}catch{return!1}}())&&!(0,a.getShouldUseCPURendering)()}let o=()=>new n.W("unsupported","This browser or computer can’t draw images, because graphics acceleration is off.","Turn on graphics (hardware) acceleration in the browser’s settings and restart the browser. If that does not help, use another computer or ask your IT support.")},85217(e,t,r){r.d(t,{Cx:()=>w,DK:()=>g,EM:()=>c,Sp:()=>u,v_:()=>x});var i=r(35324),a=r(62043),n=r(52512),l=r(55456),o=r(41262),d=r(58026),s=r(64696);let p=new Set;function c(e){return p.add(e),()=>void p.delete(e)}function w(e,t){e.leniewerItem.notice!==t&&(e.leniewerItem.notice=t,p.forEach(e=>e()))}let x=e=>""!==document.createElement("video").canPlayType(e);async function u(e,t,{signal:r,onProgress:p,onArrived:c}){let{kind:w,cannotShow:g}=e.leniewerItem;if(g||"other"===w)throw new o.W("unsupported",g??"");let f=await (0,i.$e)((0,i.Jn)(t),e.instance,{signal:r,onProgress:p});c();let m=(0,a.FE)(f,e.instance.SOPInstanceUID);if("ecg"===w){let e=(0,a.ks)(m);if(!e.length)throw new o.W("damaged","The file holds no recording.");let t=e.map(e=>{try{return(0,n.oM)(e)}catch(e){if(e instanceof o.W)return e;throw e}});if(t.every(e=>e instanceof o.W))throw t[0];return{kind:w,groups:t}}if("pdf"===w){let e=(0,a.u0)(m);return{kind:w,bytes:e,pdf:await (0,l.v)(e)}}let h=(0,d.Xc)(m.transferSyntax),v=(0,s.A4)(m.transferSyntax,x);if(v)throw new o.W("unsupported",v);let b=(0,a.KS)(m);(0,d.oC)(b,h);let y=URL.createObjectURL(new Blob([b],{type:"video/mp4"}));try{return{kind:w,url:y,duration:await new Promise((e,t)=>{let i=document.createElement("video"),a=e=>{i.removeAttribute("src"),i.load(),e()};i.preload="metadata",i.onloadedmetadata=()=>{let{duration:r,videoWidth:n}=i;a(()=>n&&Number.isFinite(r)?e(r):t(new o.W("unsupported","This browser cannot play the video.")))},i.onerror=()=>a(()=>t("H.264"===h&&x('video/mp4; codecs="avc1.640028"')?new o.W("damaged","The video cannot be read."):new o.W("unsupported","This browser cannot play the video."))),r.addEventListener("abort",()=>a(()=>t(new DOMException("Stopped","AbortError")))),i.src=y})}}catch(e){throw URL.revokeObjectURL(y),e}}function g(e){"pdf"===e.kind&&e.pdf.dispose(),"video"===e.kind&&URL.revokeObjectURL(e.url)}},68722(e,t,r){r.d(t,{Jc:()=>d,Ru:()=>p,bd:()=>s,d7:()=>w});var i=r(50679),a=r(35324),n=r(64696),l=r(85217);let o="@leniewer/extension-core",d=`${o}.sopClassHandlerModule.nonImage`,s=`${o}.sopClassHandlerModule.cannotShow`,p=`${o}.viewportModule.nonImage`;function c(e,t,r){let[a]=e;return{displaySetInstanceUID:i.Wp.guid(),SOPClassHandlerId:r,SOPClassUID:a.SOPClassUID,SOPInstanceUID:a.SOPInstanceUID,SeriesInstanceUID:a.SeriesInstanceUID,StudyInstanceUID:a.StudyInstanceUID,Modality:a.Modality,SeriesDescription:a.SeriesDescription??"",SeriesNumber:a.SeriesNumber,SeriesDate:a.SeriesDate,SeriesTime:a.SeriesTime,label:a.SeriesDescription||t.name,instances:e,instance:a,numImageFrames:0,numInstances:e.length,isReconstructable:!1,supportsWindowLevel:!1,leniewerItem:t}}function w(e){let{displaySetService:t}=e.servicesManager.services;t.setUnsuportedSOPClassHandler(s);let r=async t=>{let{instance:r}=t;if(r.AvailableTransferSyntaxUID||r.TransferSyntaxUID)return;let i=(0,n.A4)(await (0,a.C3)((0,a.Jn)(e),r),l.v_);i&&(t.leniewerItem.cannotShow=i,(0,l.Cx)(t,i))};return[{name:"nonImage",sopClassUids:[...new Set([...n.qA,...Object.values(i.Wp.sopClassDictionary)])],getDisplaySetsFromSeries:e=>e.flatMap(e=>{let t=(0,n.f)(e,l.v_);if(!t)return[];let i=c([e],t,d);return"video"===t.kind&&r(i),[i]})},{name:"cannotShow",sopClassUids:[],getDisplaySetsFromSeries:e=>e.length?[c(e,(0,n.kM)(e[0]),s)]:[]}]}},62163(e,t,r){r.d(t,{I:()=>d,P:()=>o});var i=r(86326);let a=new Map,n=new Map,l=new Set;function o(e){let t=n.get(e);return t||(t=t=>{t?a.set(e,t):a.delete(e),l.forEach(e=>e())},n.set(e,t)),t}let d=e=>(0,i.useSyncExternalStore)(e=>(l.add(e),()=>void l.delete(e)),()=>a.get(e))},76572(e,t,r){r.d(t,{Ft:()=>x,Uj:()=>p,fW:()=>g});var i=r(88479),a=r(73480),n=r(86984);let l={},o=new Map,d=new Set,s=new Set(["CR","DX","US"]),p={get:e=>o.get(e)??l,subscribe:e=>(d.add(e),()=>void d.delete(e))},c=e=>e.element?.closest?.("[data-cy=viewport-pane]")??null,w=new WeakMap;function x({servicesManager:e}){let{cornerstoneViewportService:t}=e.services,r=new Set,g=0,f=()=>{g=0;let e=[...r];r.clear(),e.forEach(e=>{let r=t.getCornerstoneViewport(e);if(r?.element?.isConnected)try{let e,t,x,u;e=r.id,t=function(e){var t,r;let o,d=e.canvas,p=d.clientWidth,x=d.clientHeight,u=e.getImageData?.();if(!u?.dimensions||!p||!x||e.type===i.Enums.ViewportType.VOLUME_3D)return l;let g=u.spacing??[1,1,1],f={zoom:(t=d.height,r=e.getCamera().parallelScale,o=t/(2*r)*g[0]*100,Number.isFinite(o)&&o>0?Math.round(o):void 0)};if("function"!=typeof e?.setStack){let t=i.utilities.getImageSliceDataForVolumeViewport(e);return t?{...f,index:t.imageIndex,count:t.numberOfSlices}:f}let m=e.getImageIds(),h=m.indexOf(e.getCornerstoneImage?.()?.imageId);h>=0&&Object.assign(f,{index:h,count:m.length});let v=i.metaData.get("instance",e.getCurrentImageId?.());if(f.air=function(e,t,r){var i,l;let o,d;if(t?.Modality!=="MG")return;let s=(0,n.Ge)(t)??"R"===(0,a.Z_)({instance:t,SeriesDescription:t.SeriesDescription}),[p,c]=r.dimensions,w=[-.5,p-.5].map(t=>e.worldToCanvas(r.imageData.indexToWorld([t,(c-1)/2,0])));return i=w[+!!s],o=(l=w[+!s])[0]-i[0],d=l[1]-i[1],Math.abs(o)>=Math.abs(d)?o>=0?"right":"left":d>=0?"bottom":"top"}(e,v,u),s.has(v?.Modality)){let t={width:u.dimensions[0]*g[0],height:u.dimensions[1]*g[1]},r=Math.round((e.getRotation?.()??0)/90)%2==1,i=c(e),a=Math.max(56,2*Math.max(0,...[...i?.querySelectorAll(".lw-corner--line")??[]].map(e=>e.offsetHeight+6))),n=[...i?.querySelectorAll(".lw-corner .lw-vp-tag")??[]].map(e=>e.offsetWidth),{place:l,scale:o,free:d}=function(e,t,r=56,i=160){let a=Math.min(e.width/t.width,e.height/t.height);if(!Number.isFinite(a)||a<=0)return{place:"lines",free:0,scale:1};let n=r=>Math.max(0,(e.width-t.width*r)/2);if(n(a)>=i)return{place:"sides",free:n(a),scale:1};let l=Math.min(a,Math.max(e.height-r,e.height/2)/t.height);return{place:"lines",free:n(l),scale:l/a}}({width:p,height:x},r?{width:t.height,height:t.width}:t,a,((e=[])=>Math.max(160,Math.ceil(Math.max(0,...e))+18))(n));f.place=l,i?.style.setProperty("--lw-side",`${Math.floor(d)-18}px`),i?.style.setProperty("--lw-lines",`${a/2}px`),r||function(e,t,r){if(w.get(e)===r)return;let i=1/t,a=e.options?.displayArea?.imageArea?.[0]??1;!(.002>Math.abs(e.getZoom()-1)&&e.getPan().every(e=>1>Math.abs(e)))||(w.set(e,r),5e-4>Math.abs(a-i)||(e.setDisplayArea({type:"FIT",imageArea:[i,i],imageCanvasPoint:{imagePoint:[.5,.5],canvasPoint:[.5,.5]},storeAsInitialCamera:!0}),e.render()))}(e,o,[p,x,t.width,t.height,o].map(e=>e.toFixed(3)).join())}return f}(r),x=p.get(e),(u=c(r))&&(u.toggleAttribute("data-air",!!t.air),t.air&&(u.dataset.air=t.air),t.place?u.dataset.place=t.place:delete u.dataset.place),["zoom","index","count","air","place"].every(e=>x[e]===t[e])||(o.set(e,t),d.forEach(e=>e()))}catch{}})},m=e=>{e&&(r.add(e),g||=requestAnimationFrame(f))},h=e=>m(e.detail?.viewportId??e.target?.dataset?.viewportid),v=e=>m(e.detail);return document.addEventListener(i.Enums.Events.IMAGE_RENDERED,h,!0),window.addEventListener(u,v),()=>{document.removeEventListener(i.Enums.Events.IMAGE_RENDERED,h,!0),window.removeEventListener(u,v),cancelAnimationFrame(g),o.clear()}}let u="leniewer:pane-text",g=e=>window.dispatchEvent(new CustomEvent(u,{detail:e}))},90123(e,t,r){r.d(t,{a$:()=>u,eA:()=>w,fd:()=>x,oR:()=>l,su:()=>g,x3:()=>c});var i=r(88479);let a=new Map,n=(e,t)=>`${e.id}|${t}`,l=(e,t)=>a.get(n(e,t))??{name:"hot_iron",opacity:.6},o=(e,t)=>e.getActors().find(e=>String(e.referencedId??e.uid)===t);function d(e,t){if(t.slabThickness>=1)return;let r=t.actor?.getMapper?.()?.getClippingPlanes?.()??[];if(r.length<2)return;let{viewPlaneNormal:i,focalPoint:a}=e.getCamera();[-1,1].forEach((e,t)=>r[t].setOrigin([a[0]+e*i[0],a[1]+e*i[1],a[2]+e*i[2]]))}function s(e,t){let{colormap:r,voiRange:i}=e.getProperties(t)??{};return JSON.stringify([o(e,t)?.slabThickness,e.getBlendMode?.(),r?.name,r?.opacity,r?.opacityMapping,i?.lower,i?.upper])}function p(e,t,r){let i=e.globalDefaultProperties;e.setProperties(r,t),null==i&&(e.globalDefaultProperties=i)}function c(e,t){let r=e.getProperties(t)?.voiRange;return{now:r,opened:a.get(n(e,t))?.opened??r}}function w(e,t,r){let{now:i}=c(e,t);i&&!(r<=i.lower)&&(p(e,t,{voiRange:{lower:i.lower,upper:r}}),u(e,t))}function x(e){for(let{referencedId:t,uid:r}of(e?.getActors?.()??[]).slice(1)){let i=String(t??r),l=a.get(n(e,i))?.opened;l&&(p(e,i,{voiRange:l}),u(e,i))}}function u(e,t,r={}){let{name:c,opacity:w}={...l(e,t),...r},x=e.getProperties(t)?.voiRange,g={name:c,opacity:w,opened:a.get(n(e,t))?.opened??x};a.set(n(e,t),g);let f=function(e){if(!e||!Number.isFinite(e.lower)||!Number.isFinite(e.upper)||e.upper<=e.lower)return;let{lower:t,upper:r}=e;return[{value:t,opacity:0},{value:t+.4*(r-t),opacity:1},{value:r,opacity:1}]}(x);p(e,t,{colormap:{name:c,opacity:w,...f&&{opacityMapping:f}}}),function(e,t){let r=o(e,t),a=r?.actor?.getMapper?.();if(!a?.getSampleDistance)return;let n=(e.getBlendMode?.()??i.Enums.BlendModes.COMPOSITE)!==i.Enums.BlendModes.COMPOSITE,l=2*Math.max(r.slabThickness??0,1);r.actor.getProperty().setScalarOpacityUnitDistance(0,n?a.getSampleDistance():l),d(e,r)}(e,t),g.applied=s(e,t),e.render()}function g({servicesManager:e}){let{displaySetService:t}=e.services,r=new WeakSet,l=[i.Enums.Events.VOLUME_VIEWPORT_NEW_VOLUME,i.Enums.Events.VOI_MODIFIED,i.Enums.Events.COLORMAP_MODIFIED,i.Enums.Events.IMAGE_RENDERED],o=new Map,p=e=>{if(!e||o.has(e))return;let p=()=>(e=>{if(!e||r.has(e)||"function"!=typeof e.getAllVolumeIds||e.type===i.Enums.ViewportType.VOLUME_3D)return;let l=(e.getActors?.()??[]).slice(1);if(!l.length)return;let o=t.getActiveDisplaySets().filter(e=>["PT","NM"].includes(e.Modality));for(let t of l){let i=String(t.referencedId??t.uid);if(!o.some(e=>i.includes(e.displaySetInstanceUID)))continue;let l=a.get(n(e,i))?.applied;if(!l||l!==s(e,i)){r.add(e);try{u(e,i)}finally{r.delete(e)}}}})((0,i.getEnabledElements)().find(t=>t.viewport?.element===e)?.viewport),c=e=>{let{actorEntry:t,viewport:r}=e.detail;a.has(n(r,String(t.referencedId??t.uid)))&&d(r,t)};l.forEach(t=>e.addEventListener(t,p)),e.addEventListener(i.Enums.Events.CLIPPING_PLANES_UPDATED,c),o.set(e,()=>{l.forEach(t=>e.removeEventListener(t,p)),e.removeEventListener(i.Enums.Events.CLIPPING_PLANES_UPDATED,c)})},c=e=>p(e.detail?.element),w=e=>{o.get(e.detail?.element)?.(),o.delete(e.detail?.element)};return i.eventTarget.addEventListener(i.Enums.Events.ELEMENT_ENABLED,c),i.eventTarget.addEventListener(i.Enums.Events.ELEMENT_DISABLED,w),(0,i.getEnabledElements)().forEach(e=>p(e.viewport?.element)),()=>{i.eventTarget.removeEventListener(i.Enums.Events.ELEMENT_ENABLED,c),i.eventTarget.removeEventListener(i.Enums.Events.ELEMENT_DISABLED,w),o.forEach(e=>e()),o.clear(),a.clear()}}},30214(e,t,r){r.d(t,{EQ:()=>d,Gk:()=>o,iO:()=>a});var i=r(63750);function a(e){let t="string"==typeof e?e.replace(/_reformat$/,""):"";return t in i.hR?t:void 0}let n={axial:{x:0,y:0,width:2/3,height:1},coronal:{x:2/3,y:0,width:1/3,height:.5},sagittal:{x:2/3,y:.5,width:1/3,height:.5}},l=["Planes of the body","Planes of the scan"];function o(e){return{...e,name:"Planes",stages:e.stages.map((e,t)=>({...e,name:l[t]??e.name,viewportStructure:{layoutType:"grid",properties:{rows:2,columns:3,layoutOptions:e.viewports.map(e=>n[a(e.viewportOptions.orientation)])}}}))}}function d({toolGroupService:e,cornerstoneViewportService:t}){let r=e.getToolGroup("mpr");r?.setToolConfiguration("Crosshairs",{referenceLinesCenterGapRadius:46,viewportIndicators:!1});let n=r?.getToolInstance("Crosshairs");n&&(n._getReferenceLineColor=e=>{let r=a(t.getViewportInfo(e)?.viewportOptions?.orientation);return r?i.hR[r]:"#EEF1F1"})}},63890(e,t,r){r.d(t,{E:()=>d,L:()=>o});var i=r(86326),a=r(40910),n=r(67179),l=r(28589);let o={current:"current",prior:"prior",newer:"newer","same-day":"same-day",undated:"undated",unconfirmed:"warning",different:"warning",unknown:"undated"};function d({instance:e,servicesManager:t}){let r=(0,l.UW)(t,e)?.relation;return r?i.createElement("span",{className:"lw-vp-tag","data-relation":r,"data-cy":"lw-viewport-study-tag"},i.createElement(a.In,{name:o[r],size:13}),n.kz[r]):null}},28589(e,t,r){r.d(t,{A7:()=>x,H6:()=>l,HU:()=>p,UW:()=>g,YU:()=>s,ZF:()=>c,d2:()=>u,zS:()=>o,zd:()=>d});var i=r(86326),a=r(50679),n=r(67179);let l=()=>((...e)=>{let t=new URLSearchParams(window.location.search);return e.flatMap(e=>t.getAll(e))})("StudyInstanceUIDs","studyInstanceUIDs").flatMap(e=>e.split(",")).filter(Boolean),o=()=>l()[0];function d(e){let t=new Set(e.getActiveDisplaySets().map(e=>e.StudyInstanceUID).filter(Boolean));return[...new Set([...l().filter(e=>t.has(e)),...t])]}let s=(e,t)=>t&&e.getActiveDisplaySets().some(e=>e.StudyInstanceUID===t)?a.H8.getStudy(t):void 0;function p(e,t){let r=o();return(0,n.cy)(r,s(e,r),s(e,t)??{StudyInstanceUID:t,series:[]})}function c(e,t){let r=e.EVENTS,i=[r.DISPLAY_SETS_ADDED,r.DISPLAY_SETS_CHANGED,r.DISPLAY_SETS_REMOVED].map(r=>e.subscribe(r,t));return i.push(a.H8.subscribe(a.H8.EVENTS.INSTANCES_ADDED,t)),()=>i.forEach(e=>e.unsubscribe())}let w=new WeakMap;function x(e,t){let r=w.get(e);if(!r){let t=r=new Set;w.set(e,t);let i=e.setServiceImplementation,a=e.getState();e.setServiceImplementation=function(...r){i.apply(this,r);let n=e.getState();n!==a&&(a=n,[...t].forEach(e=>e()))}}return r.add(t),()=>void r.delete(t)}function u(e){let[,t]=(0,i.useReducer)(e=>e+1,0);(0,i.useEffect)(()=>(t(),c(e,t)),[e])}function g(e,t){let{displaySetService:r,viewportGridService:a}=e.services;u(r);let[,n]=(0,i.useReducer)(e=>e+1,0);(0,i.useEffect)(()=>x(a,n),[a]);let l=t?.StudyInstanceUID;if(!l)return;let o=p(r,l);return"current"!==o.relation||d(r).length>1?o:void 0}},9127(e,t,r){r.d(t,{T:()=>a});var i=r(73480);let a=e=>{let t={instance:e,SeriesDescription:e.SeriesDescription};return[(0,i.Z_)(t),(0,i.zj)(t)].filter(Boolean).join(" ")}},92262(e,t,r){r.d(t,{Kn:()=>p,TA:()=>d,p7:()=>s,qA:()=>n});var i=r(88479);let a=e=>String(Number(e.toFixed(1>Math.abs(e)?2:1))),n=({lower:e,upper:t},r)=>`${r?"SUV ":""}${a(e)} to ${a(t)}`,l=(e,t)=>s(t)?n(e,!0):n(e,!1)+(({BQML:" Bq/ml",CNTS:" counts",PROPCNTS:" counts"})[t?.instances?.[0]?.Units??""]??""),o=(e,t)=>`W ${e.toFixed(0)} L ${t.toFixed(0)}`,d=e=>["PT","NM"].includes(e?.Modality);function s(e){let t=e?.imageIds?.[0]??e?.images?.[0]?.imageId;return!!t&&Number(i.metaData.get("scalingModule",t)?.suvbw)>0}function p({servicesManager:e,viewportId:t,voi:r}){let{viewportGridService:a,displaySetService:n,cornerstoneViewportService:s}=e.services,c=(a.getDisplaySetsUIDsForViewport(t)??[]).map(e=>n.getDisplaySetByUID(e)).filter(e=>e&&!e.isOverlayDisplaySet);if(c.length>1){let e=s.getCornerstoneViewport(t);return c.map(t=>{let r=e?.getActors?.().find(e=>String(e.referencedId??e.uid).includes(t.displaySetInstanceUID)),a=r&&e.getProperties(r.referencedId)?.voiRange;if(!a)return"";if(d(t))return`${t.Modality} ${l(a,t)}`;let{windowWidth:n,windowCenter:s}=i.utilities.windowLevel.toWindowLevel(a.lower,a.upper);return`${t.Modality} ${o(n,s)}`}).filter(Boolean).join(" \xb7 ")}let{windowWidth:w,windowCenter:x}=r??{};return"number"!=typeof w||"number"!=typeof x?"":d(c[0])?l(s.getCornerstoneViewport(t)?.getProperties?.()?.voiRange??i.utilities.windowLevel.toLowHighRange(w,x),c[0]):o(w,x)}},24482(e,t,r){r.d(t,{$:()=>i});function i(e,t,r){let i=t=>`${e}.${t}`,a=t=>t?.startsWith(`${e}.`)?t.slice(e.length+1):void 0,n=e=>{try{return e?JSON.parse(e):void 0}catch{return}},l=e=>{try{return n(localStorage.getItem(i(e)))}catch{return}},o=()=>{try{return Object.keys(localStorage).map(a).filter(e=>!!e)}catch{return[]}};return{read:l,studies:o,write(e,a){let n,d=!1;try{d=null===localStorage.getItem(i(e)),localStorage.setItem(i(e),JSON.stringify(a))}catch{return!1}return d&&((n=o()).length<=t||n.filter(t=>t!==e).map(e=>{let t;return{uid:e,at:(t=l(e))&&r(t)||0}}).sort((e,t)=>e.at-t.at).slice(0,n.length-t).forEach(({uid:e})=>localStorage.removeItem(i(e)))),!0},follow(e,t){window.addEventListener("focus",t),window.addEventListener("pageshow",t),document.addEventListener("visibilitychange",()=>!document.hidden&&t()),window.addEventListener("storage",t=>{let r=a(t.key),i=n(t.newValue);r&&i&&e(r,i)})},takeOver(e,t){try{let r=localStorage.getItem(e);r&&t(JSON.parse(r))&&localStorage.removeItem(e)}catch{}}}}},64683(e,t,r){r.d(t,{J:()=>o,N:()=>d});let i="leniewer.prefs.v1",a={cornerText:!0,ribbonLabels:!0},n=new Set,l="u">typeof localStorage?function(){try{return{...a,...JSON.parse(localStorage.getItem(i)??"{}")}}catch{return{...a}}}():{...a};function o(e=l){"u">typeof document&&(document.body.classList.toggle("leniewer-no-corner-text",!e.cornerText),document.body.classList.toggle("lw-no-tool-names",!e.ribbonLabels))}let d={get:()=>l,defaults:()=>({...a}),replace(e){l={...a,...e};try{localStorage.setItem(i,JSON.stringify(l))}catch{}o(l),n.forEach(e=>e(l))},set(e){l={...l,...e};try{localStorage.setItem(i,JSON.stringify(l))}catch{}o(l),n.forEach(e=>e(l))},reset(){try{localStorage.removeItem(i)}catch{}o(l={...a}),n.forEach(e=>e(l))},subscribe:e=>(n.add(e),()=>n.delete(e))}},73655(e,t,r){r.d(t,{Lw:()=>a,ai:()=>l});let i=[{commandName:"leniewerToggleKeyImage",label:"Key image",keys:"k"},{commandName:"leniewerToggleCornerText",label:"Corner text",keys:"t"},{commandName:"leniewerToggleStrip",label:"Series, narrow or wide",keys:"s"},{commandName:"leniewerToggleCard",label:"Findings, key images and report",keys:"p"},{commandName:"leniewerToggleFocus",label:"Focus view",keys:"f"},{commandName:"leniewerReviewReport",label:"Review and finish report",keys:""}];function a(e){let t={};try{t=JSON.parse(localStorage.getItem("user-preferred-keys")??"{}")??{}}catch{}return(function(e,t,r=[]){let i=new Set(Object.entries(t).filter(([e])=>!r.includes(e)).map(([,e])=>e).map(e=>String(Array.isArray(e)?e.join("+"):e).toLowerCase()));return e.map(e=>i.has(e.keys)?{...e,keys:""}:e)})(i,t,i.map(e)).map(e=>({...e,isEditable:!0}))}let n=e=>String(Array.isArray(e.keys)?e.keys.join("+"):e.keys??"").toLowerCase();function l(e){let t=Object.entries(e).filter(([,e])=>n(e));return Object.fromEntries(t.flatMap(([e,r])=>{let i=t.filter(([t,i])=>t!==e&&n(i)===n(r)).map(([,e])=>String(e.label));return i.length?[[e,i]]:[]}))}},48723(e,t,r){r.d(t,{Kh:()=>a,iO:()=>o,r6:()=>i,tN:()=>d});let i=[{id:"window",label:"Window",icon:"g-window",first:"WindowLevel",tools:["WindowLevel","invert"]},{id:"measure",label:"Measure",icon:"g-measure",first:"Length",tools:["Length","Bidirectional","Angle","CobbAngle"]},{id:"region",label:"Region",icon:"g-region",first:"EllipticalROI",tools:["EllipticalROI","RectangleROI","CircleROI","PlanarFreehandROI","Probe"]},{id:"mark",label:"Mark",icon:"g-mark",first:"ArrowAnnotate",tools:["ArrowAnnotate","CalibrationLine"]},{id:"key",label:"Key image",icon:"star",tools:["leniewer.keyImage"],direct:!0},{id:"planes",label:"Planes",icon:"g-planes",tools:["leniewer.mpr","leniewer.mip","Crosshairs","ReferenceLines","leniewer.fusion"]},{id:"3d",label:"3D",icon:"g-3d",tools:["leniewer.3d"],direct:!0},{id:"compare",label:"Compare",icon:"g-compare",tools:["ImageSliceSync"]},{id:"more",label:"More",icon:"more",tools:["Zoom","Pan","StackScroll","Magnify","Reset","leniewer.fit","rotate-right","leniewer.rotateLeft","flipHorizontal","leniewer.flipDown","leniewer.undo","leniewer.redo","Cine","ImageOverlayViewer","leniewer.cornerText","TagBrowser","leniewer.export"]}],a="leniewer.dock",n=(e,t,r,i,a,n={})=>({id:e,uiType:"ohif.toolButton",props:{icon:t,label:r,tooltip:i,commands:a,...n}}),l=(e,t,r,i,a)=>({id:e,uiType:"ohif.toolButton",props:{icon:r,label:i,tooltip:a,protocolId:t,commands:{commandName:"toggleHangingProtocol",commandOptions:{protocolId:t}},evaluate:"evaluate.leniewer.protocolActive"}}),o=[{id:"leniewer.derivedBadge",uiType:"leniewer.derivedBadge",props:{label:"Derived series",evaluate:{name:"evaluate.leniewer.derivedBadge",hideWhenDisabled:!0}}},l("leniewer.mpr","mpr","layout-advanced-mpr","MPR","Axial, sagittal and coronal reformats"),l("leniewer.3d","main3D","layout-advanced-3d-main","3D","Volume rendering with MPR"),{id:"leniewer.mip",uiType:"ohif.toolButton",props:{icon:"CT-MIP",label:"MIP",tooltip:"Maximum intensity projection, 20 mm slab (MPR views)",commands:{commandName:"leniewerToggleMip",commandOptions:{slabThickness:20}},evaluate:"evaluate.leniewer.mipActive"}},{id:"leniewer.fusion",uiType:"ohif.toolButton",props:{icon:"tool-fusion-color",label:"Fusion",tooltip:"Overlay PET on CT (same frame of reference); press again to remove",commands:"leniewerToggleFusion",evaluate:"evaluate.leniewer.fusionActive"}},{id:"leniewer.keyImage",uiType:"ohif.toolButton",props:{icon:"leniewer-key-image",label:"Key image",tooltip:"Flag the current image as a key image",commands:"leniewerToggleKeyImage",evaluate:"evaluate.leniewer.keyImageActive"}},{id:"leniewer.export",uiType:"ohif.toolButton",props:{icon:"tool-capture",label:"Export",tooltip:"Export the image, or the series or study as DICOM files",commands:"leniewerOpenExport"}},n("leniewer.fit","fit","Fit","Fit the image to the pane","fitViewportToWindow"),n("leniewer.rotateLeft","rotate-left","Rotate left","Turn the image to the left","rotateViewportCCW"),n("leniewer.flipDown","flip-down","Flip down","Flip the image top to bottom, vertical flip","flipViewportVertical"),n("leniewer.undo","undo","Undo","Undo the last change","undo"),n("leniewer.redo","redo","Redo","Do the change again","redo"),n("leniewer.cornerText","text","Hide corner text","Show or hide the corner text on images","leniewerToggleCornerText")],d={primary:[],"viewportActionMenu.topLeft":[],"viewportActionMenu.topRight":["leniewer.derivedBadge"],"viewportActionMenu.bottomLeft":[],[a]:i.flatMap(e=>e.tools)}},10606(e,t,r){let i;r.d(t,{$3:()=>l,GZ:()=>w,KD:()=>h,Rb:()=>c,V6:()=>s,Z9:()=>x,_9:()=>d,bj:()=>p,sy:()=>u,yp:()=>g});var a=r(61051);let n="Needs a CT, MR or other series of parallel slices. This series can’t be turned into a volume.",l="Slices are missing, uneven or tilted, so planes and 3D would show findings in the wrong place. Read this series slice by slice.";function o(e,t){return t?.isOverlayDisplaySet?e.getDisplaySetByUID(t.referencedDisplaySetInstanceUID??"")??e.getActiveDisplaySets().find(e=>e.StudyInstanceUID===t.StudyInstanceUID&&t.referencedSeriesInstanceUID&&e.SeriesInstanceUID===t.referencedSeriesInstanceUID)??t:t}let d=(e,t)=>o(e.services.displaySetService,((e,t)=>{let{viewportGridService:r,displaySetService:i}=e.services,a=t??r.getActiveViewportId();return(a&&r.getState().viewports?.get(a)?.displaySetInstanceUIDs||[]).map(e=>i.getDisplaySetByUID(e)).filter(Boolean)})(e,t)[0]);function s(e,t){if(!(0,a.X)())return(0,a.x)().message;let r=d(e,t);return r?r.unevenSlices?l:r.isReconstructable?void 0:n:"Open an image series first."}let p="leniewerVolumeSeries",c=e=>void(i=e);function w(e,t){return!t||(i?e?.displaySetInstanceUID===i:e?.StudyInstanceUID===t.studies?.[0]?.StudyInstanceUID)}function x(e,t){return(t&&e.getProtocolById?.(t)?.stages||[]).some(e=>e.viewports?.some(e=>/^volume/.test(e.viewportOptions?.viewportType??"")))}let u=e=>e.getState?.()?.protocolId,g=e=>![...e.getState().viewports?.values()??[]].some(e=>e.displaySetInstanceUIDs?.length),f=Symbol("leniewer.keepGridTargets"),m={viewportType:"stack",orientation:"acquisition",toolGroupId:"default",customViewportProps:{},syncGroups:[],presentationIds:void 0};function h({hangingProtocolService:e,viewportGridService:t,displaySetService:r,uiNotificationService:i}){let a=t.setDisplaySetsForViewports;if(!a||a[f])return;let d=function(d,...s){let{viewports:p,isHangingProtocolLayout:c}=t.getState(),w=[...p?.keys()??[]][0],g=!1!==c&&x(e,u(e)),f=(d??[]).map(e=>e?.viewportId?e:{...e,viewportId:w}).flatMap(e=>{let t;if(!e.viewportId)return[];let a=p?.get(e.viewportId);if(t=e.viewportOptions?.viewportType?e:a,!/^(volume|orthographic)/.test(t?.viewportOptions?.viewportType??""))return[e];let d=(e.displaySetInstanceUIDs??[]).map(e=>o(r,r.getDisplaySetByUID(e))).filter(e=>e&&!e.isOverlayDisplaySet),s=d.find(e=>e.unevenSlices)??d.find(e=>!e.isReconstructable);return s?g||1!==e.displaySetInstanceUIDs.length?(i?.show({title:"Volume view",message:s.unevenSlices?l:n,type:"warning",duration:8e3}),[]):[{...e,viewportOptions:{...a?.viewportOptions,...e.viewportOptions,...m}}]:[e]});return f.length?a.call(this,f,...s):Promise.resolve()};d[f]=!0,t.setDisplaySetsForViewports=d}},80362(e,t,r){r.d(t,{LP:()=>n,ky:()=>o,uB:()=>a,xx:()=>l});var i=r(86326);function a({progress:e,tone:t="accent",className:r,label:n}){let l="number"==typeof e&&Number.isFinite(e),o=l?Math.max(0,Math.min(100,e)):void 0;return i.createElement("div",{className:["lw-scan",l?"":"lw-scan--sweep","prior"===t?"lw-scan--prior":"",r].filter(Boolean).join(" "),role:"progressbar","aria-label":n??"Loading","aria-valuemin":l?0:void 0,"aria-valuemax":l?100:void 0,"aria-valuenow":l?Math.round(o):void 0,"data-cy":"lw-scan-line"},i.createElement("span",{style:l?{width:`${o}%`}:void 0}))}function n({size:e=22,className:t}){return i.createElement("svg",{width:e,height:e,viewBox:"0 0 22 22","aria-hidden":"true",className:t},i.createElement("rect",{x:"1.5",y:"1.5",width:"19",height:"19",rx:"5",fill:"none",stroke:"currentColor",strokeWidth:"1.5"}),i.createElement("path",{d:"M7 6v10h8",fill:"none",stroke:"currentColor",strokeWidth:"1.75"}),i.createElement("path",{d:"M4 11h14",stroke:"var(--lw-accent)",strokeWidth:"1.5"}))}function l({className:e,textBlock:t,progress:r}){let o="string"==typeof e&&e.includes("!relative");return i.createElement("div",{className:["lw-loading",o?"lw-loading--inline":""].join(" "),"data-cy":"lw-loading"},i.createElement(n,{size:32,className:"lw-loading-mark"}),i.createElement(a,{progress:r}),t&&i.createElement("div",null,t))}function o({className:e,totalNumbers:t,percentComplete:r,loadingText:a="Loading",targetText:n="items"}){let d;return d=t||null!==r?t?`${Math.floor((r??0)*t/100)} / ${t} ${n}`:`${r}%`:a,i.createElement(l,{className:e,progress:r,textBlock:i.createElement("span",{className:"lw-mono"},d)})}},48437(e,t,r){r.d(t,{U:()=>a});var i=r(86326);function a({text:e}){return i.createElement(i.Fragment,null,e.split(/(?<=[_/\-^])/).map((e,t)=>i.createElement(i.Fragment,{key:t},t>0&&i.createElement("wbr",null),e)))}},20515(e,t,r){r.d(t,{p:()=>n,v:()=>a});var i=r(50679);let a=e=>e?i.Wp.formatDate(e,"DD MMM YYYY"):"",n=e=>e&&e.length>=4?`${e.slice(0,2)}:${e.slice(2,4)}`:""},40910(e,t,r){r.d(t,{$n:()=>h,lG:()=>D,In:()=>x,ue:()=>v,xx:()=>A.xx,uH:()=>N,W1:()=>y,Z4:()=>E,rm:()=>k,Dr:()=>M,Wq:()=>S,bX:()=>I,cQ:()=>$,dn:()=>i.dn,uB:()=>A.uB,l6:()=>L,dO:()=>C,UD:()=>i.UD,D7:()=>i.D7,Y6:()=>b,BN:()=>a.BN,yf:()=>i.yf,pJ:()=>a.pJ,Ms:()=>i.Ms,Sc:()=>a.Sc});var i=r(63750),a=r(31372),n=r(86326);function l(){return(l=Object.assign?Object.assign.bind():function(e){for(var t=1;t<arguments.length;t++){var r=arguments[t];for(var i in r)({}).hasOwnProperty.call(r,i)&&(e[i]=r[i])}return e}).apply(null,arguments)}let o=(...e)=>n.createElement(n.Fragment,null,e.map((e,t)=>n.createElement(n.Fragment,{key:t},e))),d=(...e)=>n.createElement("g",{transform:"scale(.8333)",strokeWidth:1.8},o(...e)),s=(e,t={})=>n.createElement("path",l({d:e},t)),p=(e,t,r=1.25)=>n.createElement("circle",{cx:e,cy:t,r:r,fill:"currentColor",stroke:"none"}),c={window:o(n.createElement("circle",{cx:"10",cy:"10",r:"7"}),s("M10 3v14"),s("M10 4.25a5.75 5.75 0 0 1 0 11.5z",{fill:"currentColor",stroke:"none"})),presets:o(n.createElement("circle",{cx:"10",cy:"10",r:"7"}),s("M10 3v14"),s("M13 7.5h2M13 10h2.5M13 12.5h2")),zoom:o(n.createElement("circle",{cx:"8.5",cy:"8.5",r:"5"}),s("M12.25 12.25L17 17"),s("M6.5 8.5h4M8.5 6.5v4")),pan:o(s("M10 2.5v15M2.5 10h15"),s("M7.75 4.75L10 2.5l2.25 2.25M7.75 15.25L10 17.5l2.25-2.25M4.75 7.75L2.5 10l2.25 2.25M15.25 7.75L17.5 10l-2.25 2.25")),scroll:o(n.createElement("rect",{x:"5",y:"2.75",width:"10",height:"14.5",rx:"1"}),s("M8 6.5h4M8 10h4M8 13.5h4")),magnify:o(n.createElement("circle",{cx:"10",cy:"10",r:"7"}),n.createElement("circle",{cx:"10",cy:"10",r:"3"})),reset:o(s("M4 10a6 6 0 1 0 1.8-4.3"),s("M4 3.5v3h3")),invert:o(n.createElement("rect",{x:"3",y:"3",width:"14",height:"14",rx:"1"}),s("M3 17L17 3V17z",{fill:"currentColor",stroke:"none"})),rotate:o(n.createElement("rect",{x:"3",y:"8",width:"9",height:"9",rx:"1"}),s("M8 3.5h3.5a5 5 0 0 1 5 5V11"),s("M14.5 9.25L16.5 11.25l2-2")),flip:o(s("M10 2.5v15",{strokeDasharray:"2 2"}),s("M7.5 5L3 15h4.5zM12.5 5L17 15h-4.5z")),cine:o(n.createElement("circle",{cx:"10",cy:"10",r:"7"}),s("M8.25 7v6l5-3z",{fill:"currentColor",stroke:"none"})),capture:o(n.createElement("rect",{x:"2.75",y:"5.5",width:"14.5",height:"11",rx:"1"}),s("M7 5.5l1.25-2.25h3.5L13 5.5"),n.createElement("circle",{cx:"10",cy:"11",r:"3"})),length:o(s("M4 16L16 4"),s("M2.5 14.5l3 3M14.5 2.5l3 3")),bidirectional:o(s("M4 16L16 4"),s("M7 7l6 6")),angle:o(s("M3.5 16.5h13M3.5 16.5L13 4"),s("M8.5 16.5a5 5 0 0 0-1.9-3.9")),cobb:o(s("M3 6.5l7 2.5M17 4.5l-7 4.5"),s("M4 15l6-2M16 16l-6-3"),p(10,9),p(10,13)),ellipse:o(n.createElement("ellipse",{cx:"10",cy:"10",rx:"7.5",ry:"5"})),rectangle:o(n.createElement("rect",{x:"3",y:"5",width:"14",height:"10"})),circle:o(n.createElement("circle",{cx:"10",cy:"10",r:"6.5"})),freehand:o(s("M4.5 12C2.5 8 6 3.5 10 4.5s7 3 5 7-6 5.5-8.5 4-.5-3 1.5-2.5")),probe:o(n.createElement("circle",{cx:"10",cy:"10",r:"2.5"}),s("M10 2.5v3.5M10 14v3.5M2.5 10H6M14 10h3.5")),arrow:o(s("M4 16L15.5 4.5"),s("M9.5 4.5h6v6")),calibrate:o(s("M2.5 7.5h15v5h-15z"),s("M5.5 7.5v2.5M8.5 7.5v1.5M11.5 7.5v2.5M14.5 7.5v1.5")),tags:o(s("M3 4.5h14M3 8.5h14M3 12.5h9M3 16.5h6")),layout:o(n.createElement("rect",{x:"2.75",y:"3.75",width:"14.5",height:"12.5",rx:"1"}),s("M10 3.75v12.5M2.75 10h14.5")),mpr:o(s("M10 2.75l7 3.75-7 3.75-7-3.75z"),s("M3 10.25l7 3.75 7-3.75"),s("M3 14l7 3.25L17 14")),volume:o(s("M10 2.75l6.5 3.5v7.5L10 17.25l-6.5-3.5v-7.5z"),s("M3.5 6.25L10 9.75l6.5-3.5M10 9.75v7.5")),mip:o(n.createElement("rect",{x:"3",y:"3",width:"14",height:"14",rx:"1"}),s("M3 7h14M3 10h14M3 13h14",{strokeOpacity:.45}),s("M7 17V9.5l3 2 3-4.5V17")),fusion:o(n.createElement("circle",{cx:"7.5",cy:"10",r:"5"}),n.createElement("circle",{cx:"12.5",cy:"10",r:"5"})),crosshairs:o(n.createElement("circle",{cx:"10",cy:"10",r:"6"}),s("M10 1.75v5M10 13.25v5M1.75 10h5M13.25 10h5")),sync:o(s("M7.5 12.5l5-5"),s("M9 5.5l1.5-1.5a3.2 3.2 0 0 1 4.5 4.5L13.5 10M11 14.5l-1.5 1.5A3.2 3.2 0 0 1 5 11.5L6.5 10")),"ref-lines":o(n.createElement("rect",{x:"2.75",y:"2.75",width:"14.5",height:"14.5",rx:"1"}),s("M2.75 12l14.5-5",{strokeDasharray:"2.5 2"})),overlays:o(n.createElement("rect",{x:"2.75",y:"2.75",width:"14.5",height:"14.5",rx:"1"}),s("M5.5 6h4M5.5 8.5h2.5M10.5 14h4M12 11.5h2.5")),more:o(p(4.5,10),p(10,10),p(15.5,10)),"chevron-left":o(s("M12.5 4.5L7 10l5.5 5.5")),"chevron-right":o(s("M7.5 4.5L13 10l-5.5 5.5")),"chevron-down":o(s("M4.5 7.5L10 13l5.5-5.5")),undo:o(s("M4 8.5h8a4.5 4.5 0 0 1 0 9H8"),s("M7.5 5L4 8.5 7.5 12")),redo:o(s("M16 8.5H8a4.5 4.5 0 0 0 0 9h4"),s("M12.5 5L16 8.5 12.5 12")),settings:o(s("M3 5.5h8M15 5.5h2M3 14.5h2M9 14.5h8"),n.createElement("circle",{cx:"13",cy:"5.5",r:"2"}),n.createElement("circle",{cx:"7",cy:"14.5",r:"2"})),refresh:o(s("M16 10a6 6 0 1 1-1.8-4.3"),s("M16 3.5v3h-3")),upload:o(s("M10 13V3M6 7l4-4 4 4"),s("M3 12.5v4.5h14v-4.5")),folder:o(s("M2.75 5.5V16h14.5V7.25H10L8.5 4.25H2.75z")),history:o(n.createElement("circle",{cx:"10",cy:"10",r:"7"}),s("M10 6v4.25l2.75 2")),close:o(s("M5 5l10 10M15 5L5 15")),check:o(s("M4 10.5l4 4 8-9")),search:o(n.createElement("circle",{cx:"8.5",cy:"8.5",r:"5.25"}),s("M12.25 12.25L17 17")),eye:o(s("M2.5 10s2.75-5.25 7.5-5.25S17.5 10 17.5 10 14.75 15.25 10 15.25 2.5 10 2.5 10z"),n.createElement("circle",{cx:"10",cy:"10",r:"2.25"})),"eye-off":o(s("M2.5 10s2.75-5.25 7.5-5.25S17.5 10 17.5 10 14.75 15.25 10 15.25 2.5 10 2.5 10z",{strokeOpacity:.5}),s("M3.5 3.5l13 13")),trash:o(s("M3.5 5.5h13M8 5.5V3.25h4V5.5"),s("M5 5.5l.75 11.25h8.5L15 5.5"),s("M8.5 8.5v5.5M11.5 8.5v5.5")),keyboard:o(n.createElement("rect",{x:"2.25",y:"5",width:"15.5",height:"10",rx:"1"}),s("M5 8h1M8 8h1M11 8h1M14 8h1M5 10.5h1M14 10.5h1M7.5 12.5h5M8 10.5h4")),mouse:o(n.createElement("rect",{x:"5.5",y:"2.75",width:"9",height:"14.5",rx:"4.5"}),s("M10 2.75v5.5M5.5 8.25h9")),info:o(n.createElement("circle",{cx:"10",cy:"10",r:"7"}),s("M10 9v5"),p(10,6.25,1)),command:o(n.createElement("rect",{x:"2.75",y:"3.75",width:"14.5",height:"12.5",rx:"1"}),s("M6 8l2.5 2L6 12M10 12h4")),"panel-left":o(n.createElement("rect",{x:"2.75",y:"3.75",width:"14.5",height:"12.5",rx:"1"}),s("M7.5 3.75v12.5")),"panel-right":o(n.createElement("rect",{x:"2.75",y:"3.75",width:"14.5",height:"12.5",rx:"1"}),s("M12.5 3.75v12.5")),findings:o(s("M4 4.5h12M4 10h12M4 15.5h7"),p(16,15.5,1.25)),target:o(n.createElement("circle",{cx:"10",cy:"10",r:"6"}),s("M10 2v4M10 14v4M2 10h4M14 10h4")),"g-window":d(n.createElement("circle",{cx:"12",cy:"12",r:"10"}),s("M12 18a6 6 0 0 0 0-12z")),"g-measure":d(s("M21.3 15.3a2.4 2.4 0 0 1 0 3.4l-2.6 2.6a2.4 2.4 0 0 1-3.4 0L2.7 8.7a2.41 2.41 0 0 1 0-3.4l2.6-2.6a2.41 2.41 0 0 1 3.4 0Z"),s("m14.5 12.5 2-2M11.5 9.5l2-2M8.5 6.5l2-2M17.5 15.5l2-2")),"g-region":d(n.createElement("circle",{cx:"12",cy:"12",r:"1"}),n.createElement("circle",{cx:"12",cy:"12",r:"10"})),"g-mark":d(s("M13 21h8M21.174 6.812a1 1 0 0 0-3.986-3.987L3.842 16.174a2 2 0 0 0-.5.83l-1.321 4.352a.5.5 0 0 0 .623.622l4.353-1.32a2 2 0 0 0 .83-.497z")),"g-planes":d(s("m15.194 13.707 3.814 1.86-1.86 3.814M16.472 7.528A5 10 0 1 0 13 21.798M21.798 11A10 5 0 1 0 19 15.57")),"g-3d":d(s("M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16ZM3.3 7l8.7 5 8.7-5M12 22V12")),"g-compare":d(n.createElement("rect",{width:"18",height:"18",x:"3",y:"3",rx:"2"}),s("M12 3v18")),star:d(s("M11.525 2.295a.53.53 0 0 1 .95 0l2.31 4.679a2.12 2.12 0 0 0 1.595 1.16l5.166.756a.53.53 0 0 1 .294.904l-3.736 3.638a2.12 2.12 0 0 0-.611 1.878l.882 5.14a.53.53 0 0 1-.771.56l-4.618-2.428a2.12 2.12 0 0 0-1.973 0L6.396 21.01a.53.53 0 0 1-.77-.56l.881-5.139a2.12 2.12 0 0 0-.611-1.879L2.16 9.795a.53.53 0 0 1 .294-.906l5.165-.755a2.12 2.12 0 0 0 1.597-1.16z")),look:d(s("M12 2v2M14.837 16.385a6 6 0 1 1-7.223-7.222c.624-.147.97.66.715 1.248a4 4 0 0 0 5.26 5.259c.589-.255 1.396.09 1.248.715M16 12a4 4 0 0 0-4-4M19 5l-1.256 1.256M20 12h2")),options:d(s("M14 17H5M19 7h-9"),n.createElement("circle",{cx:"17",cy:"17",r:"3"}),n.createElement("circle",{cx:"7",cy:"7",r:"3"})),warning:d(s("m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3M12 9v4M12 17h.01")),current:d(n.createElement("circle",{cx:"12",cy:"12",r:"1"}),n.createElement("circle",{cx:"12",cy:"12",r:"10"})),prior:d(s("M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8M3 3v5h5M12 7v5l4 2")),newer:d(s("M5 12h14M12 5l7 7-7 7")),"same-day":d(s("M5 9h14M5 15h14")),undated:d(n.createElement("circle",{cx:"12",cy:"12",r:"10"}),s("M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3M12 17h.01")),"image-off":d(s("M2 2l20 20M10.41 10.41a2 2 0 1 1-2.83-2.83M13.5 13.5L6 21M18 12l3 3M3.59 3.59A2 2 0 0 0 3 5v14a2 2 0 0 0 2 2h14c.55 0 1.052-.22 1.41-.59M21 15V5a2 2 0 0 0-2-2H9")),document:d(s("M6 22a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h8a2.4 2.4 0 0 1 1.704.706l3.588 3.588A2.4 2.4 0 0 1 20 8v12a2 2 0 0 1-2 2zM14 2v5a1 1 0 0 0 1 1h5M10 9H8M16 13H8M16 17H8")),focus:d(n.createElement("circle",{cx:"12",cy:"12",r:"3"}),s("M3 7V5a2 2 0 0 1 2-2h2M17 3h2a2 2 0 0 1 2 2v2M21 17v2a2 2 0 0 1-2 2h-2M7 21H5a2 2 0 0 1-2-2v-2")),play:d(s("M6 3l14 9-14 9z")),pause:d(s("M7 4h3v16H7zM14 4h3v16h-3z")),fit:d(s("M8 3H5a2 2 0 0 0-2 2v3M21 8V5a2 2 0 0 0-2-2h-3M3 16v3a2 2 0 0 0 2 2h3M16 21h3a2 2 0 0 0 2-2v-3")),"rotate-left":o(n.createElement("rect",{x:"8",y:"8",width:"9",height:"9",rx:"1"}),s("M12 3.5H8.5a5 5 0 0 0-5 5V11"),s("M5.5 9.25L3.5 11.25l-2-2")),"flip-down":o(s("M2.5 10h15",{strokeDasharray:"2 2"}),s("M5 7.5L15 3v4.5zM5 12.5L15 17v-4.5z")),text:d(s("M4 7V4h16v3M9 20h6M12 4v16")),sort:o(s("M6 4v12M3.5 13.5L6 16l2.5-2.5M11.5 5H17M11.5 10h4M11.5 15h2.5")),cards:o(n.createElement("rect",{x:"3",y:"3.5",width:"14",height:"5.5",rx:"1.5"}),n.createElement("rect",{x:"3",y:"11.5",width:"14",height:"5.5",rx:"1.5"})),rows:o(s("M3 4.5h14M3 8.2h14M3 11.8h14M3 15.5h14")),plus:o(s("M10 4.5v11M4.5 10h11")),"arrow-right":o(s("M4 10h12M11 5l5 5-5 5")),ecg:o(s("M2 10.5h3.5l1.8-5.5 3.4 10 2-4.5H18")),unknown:o(n.createElement("rect",{x:"4.5",y:"4.5",width:"11",height:"11",rx:"1",strokeDasharray:"2 2"}))},w={"tool-window-level":"window","tool-zoom":"zoom","tool-move":"pan","tool-stack-scroll":"scroll","tool-magnify":"magnify","tool-reset":"reset","tool-invert":"invert","tool-rotate-right":"rotate","tool-flip-horizontal":"flip","tool-cine":"cine","tool-capture":"capture","tool-length":"length","tool-bidirectional":"bidirectional","tool-angle":"angle","icon-tool-cobb-angle":"cobb","tool-cobb-angle":"cobb","tool-ellipse":"ellipse","tool-rectangle":"rectangle","tool-circle":"circle","icon-tool-freehand-roi":"freehand","tool-freehand-roi":"freehand","tool-probe":"probe","tool-annotate":"arrow","tool-calibration":"calibrate","dicom-tag-browser":"tags","tool-layout":"layout","layout-advanced-mpr":"mpr","layout-advanced-3d-main":"volume","CT-MIP":"mip","tool-fusion-color":"fusion","tool-crosshair":"crosshairs",link:"sync","tool-referenceLines":"ref-lines","toggle-dicom-overlay":"overlays","tool-more-menu":"more","leniewer-key-image":"star","leniewer-report":"document"};function x({name:e,size:t=20,className:r,title:i,...a}){let o=c[w[e]??e]??c.unknown;return n.createElement("svg",l({width:t,height:t,viewBox:"0 0 20 20",fill:"none",stroke:"currentColor",strokeWidth:1.5,strokeLinecap:"round",strokeLinejoin:"round",className:["lw-icon",r].filter(Boolean).join(" "),"data-icon":w[e]??e,"aria-hidden":!i||void 0,role:i?"img":void 0},a),i&&n.createElement("title",null,i),o)}Object.keys(c);var u=r(16405),g=r(99823),f=r(53978);function m(){return(m=Object.assign?Object.assign.bind():function(e){for(var t=1;t<arguments.length;t++){var r=arguments[t];for(var i in r)({}).hasOwnProperty.call(r,i)&&(e[i]=r[i])}return e}).apply(null,arguments)}let h=n.forwardRef(function({variant:e="ghost",size:t="md",icon:r,shortcut:i,className:a,children:l,type:o="button",...d},s){let p=["lw-btn","ghost"!==e?`lw-btn--${e}`:"","lg"===t?"lw-btn--lg":"","icon"===t?"lw-btn--icon":"",a].filter(Boolean).join(" ");return n.createElement("button",m({ref:s,type:o,className:p},d),r&&n.createElement(x,{name:r,size:"lg"===t?18:16}),l,i&&n.createElement(v,null,i))});function v({children:e}){return n.createElement("kbd",{className:"lw-kbd"},e)}function b({content:e,side:t="bottom",children:r}){return n.createElement(u.Kq,{delayDuration:400,skipDelayDuration:200},n.createElement(u.bL,{open:!!e&&void 0},n.createElement(u.l9,{asChild:!0},r),n.createElement(u.ZL,null,n.createElement(u.UC,{side:t,sideOffset:6,className:"lw-tooltip","data-cy":"lw-tooltip"},e))))}let y=g.bL,$=g.l9;function k({children:e,align:t="start",side:r,...i}){return n.createElement(g.ZL,null,n.createElement(g.UC,m({align:t,side:r,sideOffset:6,className:"lw-menu"},i),e))}function M({icon:e,hint:t,children:r,...i}){return n.createElement(g.q7,m({className:"lw-menu-item"},i),e&&n.createElement(x,{name:e,size:16}),n.createElement("span",null,r),t&&n.createElement("span",{className:"lw-menu-hint"},t))}function E({checked:e,hint:t,children:r,...i}){return n.createElement(g.H_,m({className:"lw-menu-item",checked:e},i),n.createElement(x,{name:e?"check":"unknown",size:16,style:e?void 0:{visibility:"hidden"}}),n.createElement("span",null,r),t&&n.createElement("span",{className:"lw-menu-hint"},t))}function S({children:e}){return n.createElement(g.JU,{className:"lw-menu-label"},e)}function I(){return n.createElement(g.wv,{className:"lw-menu-sep"})}function D({open:e,onOpenChange:t,title:r,description:i,width:a=640,className:l,children:o,...d}){return n.createElement(f.bL,{open:e,onOpenChange:t},n.createElement(f.ZL,null,n.createElement(f.hJ,{className:"lw-dialog-overlay",onMouseDown:e=>e.preventDefault()}),n.createElement(f.UC,m({className:["lw-dialog",l].filter(Boolean).join(" "),style:{width:`min(${a}px, calc(100vw - var(--lw-column, 0px) - 32px))`}},d),n.createElement("div",{className:"lw-dialog-head"},n.createElement(f.hE,{className:"lw-dialog-title",tabIndex:-1},r),n.createElement(f.bm,{asChild:!0},n.createElement(h,{size:"icon",icon:"close","aria-label":"Close","data-cy":"lw-dialog-close"}))),i?n.createElement(f.VY,{className:"lw-dialog-desc"},i):n.createElement(f.VY,{className:"lw-sr-only"},r),o)))}function C({checked:e,onCheckedChange:t,className:r,...i}){return n.createElement("button",m({type:"button",role:"switch","aria-checked":e,className:["lw-switch",r].filter(Boolean).join(" "),onClick:()=>t(!e)},i),n.createElement("span",null))}function L({value:e,onValueChange:t,options:r,className:i,...a}){return n.createElement("span",{className:["lw-select",i].filter(Boolean).join(" ")},n.createElement("select",m({value:e,onChange:e=>t(e.target.value)},a),r.map(e=>n.createElement("option",{key:e.value,value:e.value},e.label))),n.createElement(x,{name:"chevron-down",size:14}))}var A=r(80362);function T(){return(T=Object.assign?Object.assign.bind():function(e){for(var t=1;t<arguments.length;t++){var r=arguments[t];for(var i in r)({}).hasOwnProperty.call(r,i)&&(e[i]=r[i])}return e}).apply(null,arguments)}function N({side:e,...t}){let r=function(){let[e,t]=n.useState((0,a.BN)());return n.useEffect(()=>{let e=(0,a.Rz)(t);return()=>{e()}},[]),e}(),l="tide"===r?"studio":"tide";return n.createElement(b,{content:`Look: ${i.UD[r].label}. Change to ${i.UD[l].label}`,side:e},n.createElement(h,T({size:"icon",icon:"look"},t,{"aria-label":`Change to ${i.UD[l].label}, ${i.UD[l].hint.toLowerCase()}`,"data-cy":"lw-room-light",onClick:()=>(0,a.pJ)(l)})))}},31372(e,t,r){r.d(t,{BN:()=>y,Qi:()=>M,pJ:()=>$,Rz:()=>k,Sc:()=>E}),r(84916),r(15833),r(14242);var i=r(63750);let a="body.leniewer",n=`
${a} {
  font-family: var(--lw-font-ui);
  font-size: 14px;
  font-weight: 500;
  line-height: 20px;
  font-variant-numeric: tabular-nums;
  word-spacing: .06em;
  background: var(--lw-surface-1);
  color: var(--lw-text-high);
  -webkit-font-smoothing: antialiased;
}
${a} ::placeholder { color: var(--lw-text-mid); opacity: 1; }
${a} ::selection { background: color-mix(in srgb, var(--lw-accent) 35%, transparent); }
${a} :focus-visible { outline: 2px solid var(--lw-accent); outline-offset: 2px; }
${a} * { scrollbar-color: var(--lw-control) transparent; scrollbar-width: thin; }
${a} .lw-mono { font-family: var(--lw-font-id); font-variant-numeric: tabular-nums; }

/* Buttons */
${a} .lw-btn {
  display: inline-flex; align-items: center; justify-content: center; gap: 6px;
  height: 32px; padding: 0 12px; border-radius: var(--lw-radius);
  font: 600 13px/18px var(--lw-font-ui); color: var(--lw-text-mid);
  background: transparent; border: 1px solid transparent; cursor: pointer;
  transition: background var(--lw-motion), color var(--lw-motion), border-color var(--lw-motion);
  white-space: nowrap;
}
${a} .lw-btn:hover:not(:disabled) { background: var(--lw-surface-3); color: var(--lw-text-high); }
${a} .lw-btn:disabled { opacity: .4; cursor: not-allowed; }
${a} .lw-btn--secondary { border-color: var(--lw-control); color: var(--lw-text-high); }
${a} .lw-btn--primary { background: var(--lw-accent); color: var(--lw-accent-ink); font-weight: 600; }
${a} .lw-btn--primary:hover:not(:disabled) { background: color-mix(in srgb, var(--lw-accent) 88%, white); color: var(--lw-accent-ink); }
${a} .lw-btn--lg { height: 42px; padding: 0 16px; font-size: 14px; border-radius: var(--lw-radius-lg); }
${a} .lw-btn--icon { width: 32px; padding: 0; }
${a} .lw-btn[aria-pressed='true'] { background: var(--lw-accent); color: var(--lw-accent-ink); }

/* Keyboard hint */
${a} .lw-kbd {
  display: inline-flex; align-items: center; height: 18px; padding: 0 5px; margin-left: 6px;
  font: 600 12px/1 var(--lw-font-ui); color: var(--lw-text-mid);
  border: 1px solid var(--lw-line); border-radius: 6px;
}
${a} .lw-btn--primary .lw-kbd { color: inherit; border-color: color-mix(in srgb, currentColor 35%, transparent); }

/* Chips */
${a} .lw-chip {
  display: inline-flex; align-items: center; height: 22px; padding: 0 8px; border-radius: 7px;
  border: 1px solid var(--lw-control); color: var(--lw-text-mid); font: 600 12px/1 var(--lw-font-ui); white-space: nowrap;
}
${a} .lw-chip--warning { border-color: transparent; background: var(--lw-chip); color: var(--lw-chip-ink); }

/* Tooltip */
${a} .lw-tooltip {
  z-index: 1000; padding: 6px 10px; border-radius: 9px; max-width: 360px;
  background: var(--lw-surface-3); color: var(--lw-text-high); border: 1px solid var(--lw-line);
  font: 500 12px/16px var(--lw-font-ui); box-shadow: 0 6px 20px rgb(0 0 0 / .45);
  animation: lw-fade var(--lw-motion);
}

/* Menus */
${a} .lw-menu {
  z-index: 1000; min-width: 212px; padding: 6px; border-radius: var(--lw-radius-lg);
  background: var(--lw-surface-2); border: 1px solid var(--lw-line); color: var(--lw-text-high);
  box-shadow: 0 14px 36px rgb(0 0 0 / .55); animation: lw-fade var(--lw-motion);
}
${a} .lw-menu-label { padding: 6px 10px 4px; font: 500 12px/14px var(--lw-font-ui); color: var(--lw-text-mid); }
${a} .lw-menu-item {
  display: flex; align-items: center; gap: 10px; min-height: 36px; padding: 0 10px; border-radius: 9px;
  font: 600 14px/20px var(--lw-font-ui); color: var(--lw-text-high); cursor: pointer; outline: none; user-select: none;
}
${a} .lw-menu-item[data-highlighted] { background: var(--lw-surface-3); }
${a} .lw-menu-item[data-disabled] { opacity: .4; cursor: not-allowed; }
${a} .lw-menu-item .lw-menu-hint { margin-left: auto; padding-left: 16px; font: 500 12px/1 var(--lw-font-id); color: var(--lw-text-mid); }
${a} .lw-menu-item[aria-checked='true'] .lw-icon { color: var(--lw-accent); }
/* The list of a right-click: two columns */
${a} .lw-vmenu { position: fixed; display: grid; grid-template-columns: 1fr 1fr; gap: 0 12px; align-items: start; max-height: calc(100vh - 8px); overflow-y: auto; }
${a} .lw-vmenu-part + .lw-vmenu-part { margin-top: 4px; padding-top: 4px; border-top: 1px solid var(--lw-line); }
${a} .lw-vmenu-item { display: flex; align-items: center; gap: 9px; width: 100%; height: 30px; padding: 0 9px; border: 0; border-radius: 9px; background: transparent; color: var(--lw-text-high); font: 500 13px/18px var(--lw-font-ui); text-align: left; cursor: pointer; }
${a} :is(.lw-vmenu, .lw-vmenu-item):focus { outline: none; }
${a} .lw-vmenu-item[data-focused='true'] { background: var(--lw-surface-3); }
${a} .lw-vmenu-item[data-active='true'] { color: var(--lw-accent); font-weight: 650; }
${a} .lw-vmenu-item[aria-disabled='true'] { color: var(--lw-text-mid); opacity: .45; background: transparent; cursor: not-allowed; }
${a} .lw-vmenu-icon { display: grid; place-items: center; flex: none; width: 16px; color: var(--lw-text-mid); }
${a} [data-active='true'] > .lw-vmenu-icon { color: inherit; }
${a} .lw-vmenu-hint { display: flex; align-items: center; gap: 8px; flex: none; margin-left: auto; font: 500 12px/1 var(--lw-font-id); color: var(--lw-text-mid); }
${a} .lw-vmenu-hint kbd { min-width: 12px; font: inherit; text-align: center; color: var(--lw-text-high); }
/* Tool ring: it opens on the image, with the ground around it taking the press that closes it */
${a} :is(.lw-menu-ground, .lw-ring-ground) { position: fixed; inset: 0; z-index: 1000; touch-action: none; }
${a} .lw-ring {
  position: absolute; width: 232px; height: 232px; border-radius: 50%; outline: none; user-select: none;
  background: var(--lw-surface-2); box-shadow: inset 0 0 0 1px var(--lw-line), 0 14px 36px rgb(0 0 0 / .55); animation: lw-ring-in 140ms ease-out;
}
${a} .lw-ring-place {
  position: absolute; left: 84px; top: 84px; display: grid; place-items: center; align-content: center; gap: 3px; width: 64px; height: 64px; padding: 0;
  border: 0; border-radius: 24px; background: transparent; color: var(--lw-text-high); font: 600 12px/14px var(--lw-font-ui); text-align: center; cursor: pointer;
}
${a} .lw-ring-place > .lw-icon { color: var(--lw-text-mid); }
${a} .lw-ring-place[data-at='true'] { background: var(--lw-surface-3); }
${a} .lw-ring-place[data-active='true'] { background: var(--lw-accent); color: var(--lw-accent-ink); }
${a} .lw-ring-place[data-active='true'] > .lw-icon { color: inherit; }
${a} .lw-ring-place[aria-disabled='true'] { cursor: not-allowed; }
${a} .lw-ring-place[aria-disabled='true'] > * { opacity: .45; }
${a} .lw-ring-place:focus, ${a} .lw-dock-menu:focus { outline: none; }
${a} [data-keys='true'] > .lw-ring-place:focus { outline: 2px solid var(--lw-accent); outline-offset: -2px; }
${a} [data-keys='true'] > .lw-ring-place[data-active='true']:focus { outline-offset: 2px; }
${a} .lw-ring-core { border-radius: 50%; background: var(--lw-surface-1); box-shadow: inset 0 0 0 1px var(--lw-line); color: var(--lw-text-mid); }
${a} .lw-ring-core[data-at='true'] { color: var(--lw-text-high); }
${a} .lw-ring-reason {
  position: absolute; transform: translateX(-50%); width: max-content; padding: 7px 12px; border-radius: 9px;
  background: var(--lw-surface-2); color: var(--lw-text-high); font: 500 12px/16px var(--lw-font-ui); text-align: center; box-shadow: inset 0 0 0 1px var(--lw-line), 0 6px 20px rgb(0 0 0 / .45);
}
${a} .lw-menu-sep { height: 1px; margin: 4px 6px; background: var(--lw-line); }

/* Scan line: Leniewer's loading signature, used instead of any spinner. It rests for .8 s: without a
   graphics card (remote desktops), drawing its movement held up the first image. */
${a} .lw-scan { position: relative; height: 2px; overflow: hidden; background: color-mix(in srgb, var(--lw-line) 60%, transparent); }
${a} .lw-scan > span { position: absolute; left: 0; top: 0; bottom: 0; background: var(--lw-accent); transition: width 160ms linear; }
${a} .lw-scan--prior > span { background: var(--lw-prior); }
${a} .lw-scan--sweep > span { width: 28%; animation: lw-sweep 1.1s cubic-bezier(.4,0,.2,1) .8s infinite; }
${a} .lw-loading {
  position: absolute; inset: 0; z-index: 20; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 14px;
  background: var(--lw-surface-1); color: var(--lw-text-mid); font: 500 12px/16px var(--lw-font-ui);
}
${a} .lw-loading--inline { position: relative; inset: auto; min-height: 160px; background: transparent; }
${a} .lw-loading .lw-scan { width: 180px; }
${a} .lw-loading-mark { color: var(--lw-text-high); }

/* Tool band: the dock, and the bar for cine above it */
${a} .lw-band { display: grid; grid-template-columns: minmax(0, 1fr) auto minmax(0, 1fr); align-items: center; gap: 8px; flex: none; height: 68px; padding: 0 8px; background: #000; }
${a} .lw-dock { position: relative; grid-column: 2; display: flex; align-items: center; gap: 2px; padding: 5px; border-radius: var(--lw-radius-card); background: var(--lw-surface-1); box-shadow: inset 0 0 0 1px var(--lw-line); }
${a} :is(.lw-dock-btn, .lw-dock-find) { display: grid; justify-items: center; align-content: center; gap: 2px; width: 64px; height: 46px; padding: 0; border: 0; border-radius: 12px; background: transparent; color: var(--lw-text-mid); font: 600 12px/15px var(--lw-font-ui); white-space: nowrap; cursor: pointer; transition: background var(--lw-motion), color var(--lw-motion); }
${a} :is(.lw-dock-btn, .lw-dock-find):hover, ${a} .lw-dock-btn[aria-expanded='true'] { background: var(--lw-surface-3); color: var(--lw-text-high); }
${a} .lw-dock-btn[data-active='true'] { background: var(--lw-accent); color: var(--lw-accent-ink); }
${a} .lw-dock-btn[aria-disabled='true'] { opacity: .45; cursor: not-allowed; }
${a} .lw-dock :focus-visible { outline-offset: 1px; }
${a} .lw-dock-line { flex: none; width: 1px; height: 30px; margin: 0 4px; background: var(--lw-line); }
${a} .lw-dock-find { display: flex; align-items: center; gap: 9px; width: auto; padding: 0 12px; background: var(--lw-surface-3); color: var(--lw-text-high); font-size: 14px; }
${a} .lw-dock-find small { color: var(--lw-text-mid); font-size: 12px; }
${a} .lw-dock .lw-dock-small { width: 40px; height: 46px; border-radius: 12px; }
${a} .lw-dock .lw-dock-small .lw-icon { width: 19px; height: 19px; }
${a} .lw-tip-line { display: flex; align-items: center; }
${a} .lw-dock-menu { position: fixed; overflow-y: auto; animation: none; }
${a} .lw-dock-menu-part + .lw-dock-menu-part { margin-top: 6px; padding-top: 6px; border-top: 1px solid var(--lw-line); }
${a} .lw-dock-menu .lw-menu-item { width: 100%; border: 0; background: transparent; text-align: left; white-space: nowrap; }
${a} .lw-dock-menu .lw-menu-item > .lw-icon { color: var(--lw-text-mid); }
${a} .lw-dock-menu .lw-menu-item:is(:hover, :focus-visible):not([aria-disabled='true']) { background: var(--lw-surface-3); }
${a} .lw-dock-menu .lw-menu-item:focus-visible { outline-offset: -2px; }
${a} .lw-dock-menu .lw-menu-item[data-active='true'] { background: var(--lw-accent-soft); }
${a} .lw-dock-menu .lw-menu-item[data-active='true'] > .lw-icon { color: var(--lw-accent); }
${a} .lw-dock-menu .lw-menu-item[aria-disabled='true'] { opacity: .45; cursor: not-allowed; }
${a} .lw-menu-tick + .lw-menu-hint { margin-left: 0; }
${a} .lw-menu-tick { margin-left: auto; }
${a} .lw-cine { display: flex; align-items: center; justify-content: center; gap: 16px; flex: none; height: 40px; padding: 0 12px; background: #000; color: var(--lw-i-mid); font: 500 13px/18px var(--lw-font-ui); }
${a} .lw-cine-rate { display: flex; align-items: center; gap: 10px; }
${a} .lw-cine-rate input { width: min(200px, 24vw); accent-color: var(--lw-i-accent); }
${a} .lw-cine .lw-btn { color: var(--lw-i-text); }
${a} .lw-cine .lw-btn:hover { background: #282E2F; color: var(--lw-i-text); }
${a}.lw-no-tool-names .lw-dock-btn { width: 44px; }
${a}.lw-no-tool-names .lw-dock-name { display: none; }
@media (min-width: 1200px) and (min-height: 900px) {
  ${a} .lw-band { height: 80px; }
  ${a} .lw-dock { padding: 6px; }
  ${a} .lw-dock-btn { width: 68px; }
  ${a} :is(.lw-dock-btn, .lw-dock-find), ${a} .lw-dock .lw-dock-small { height: 54px; }
}
@media (max-width: 1279px) {
  ${a} .lw-dock-btn { width: 54px; letter-spacing: -.03em; word-spacing: 0; }
  ${a} .lw-dock-btn[data-cy='leniewer.keyImage'] { width: 60px; }
  ${a} .lw-dock-find { display: grid; gap: 2px; width: 48px; padding: 0; background: transparent; color: var(--lw-text-mid); font-size: 12px; }
  ${a} :is(.lw-dock-find small, .lw-dock-long) { display: none; }
}

${a} .lw-icon { flex-shrink: 0; }

/* Measurements: a black edge all round, so they stay readable on white anatomy */
${a} .svg-layer:has(> :not(defs)) { filter: drop-shadow(1.25px 0 #000) drop-shadow(-1.25px 0 #000) drop-shadow(0 1.25px #000) drop-shadow(0 -1.25px #000); }

/* Crosshair: a little stronger than the engine draws it; twice that while it is dragged */
${a} .svg-layer line:is(${Object.values(i.hR).map(e=>`[stroke='${e}']`).join(", ")})[stroke-width='1'] { stroke-width: 1.5; }

/* Dialog */
/* Whose images these are and the regulatory label are never dimmed, and no dialog lies over them */
${a} :is(.lw-cap, .lw-reg, .lw-line, .lw-wl-foot) { position: relative; z-index: 902; }
${a} .lw-dialog-overlay { position: fixed; inset: 0; z-index: 901; background: rgb(0 0 0 / .55); animation: lw-fade var(--lw-motion); }
${a} .lw-dialog {
  position: fixed; z-index: 901; left: calc(50% + var(--lw-column, 0px) / 2); top: calc(50% + var(--lw-line-h, 0px) / 2); transform: translate(-50%, -50%);
  max-height: calc(100vh - var(--lw-line-h, 0px) - 64px); display: flex; flex-direction: column; padding: 16px 20px 18px;
  background: var(--lw-surface-2); color: var(--lw-text-high); border: 1px solid var(--lw-line); border-radius: var(--lw-radius-card);
  box-shadow: 0 14px 36px rgb(0 0 0 / .55); animation: lw-fade var(--lw-motion); outline: none;
}
/* The engine's own dialog (DICOM tags): beside the identity too, never over it */
${a} > :has(+ [role='dialog']:not(.lw-dialog)).fixed.inset-0 { background: rgb(0 0 0 / .55); }
${a} > [role='dialog']:not(.lw-dialog) {
  left: calc(50% + var(--lw-column, 0px) / 2); top: calc(50% + var(--lw-line-h, 0px) / 2);
  max-width: min(768px, calc(100vw - var(--lw-column, 0px) - 32px)); max-height: calc(100vh - var(--lw-line-h, 0px) - 32px); overflow: auto;
}
${a} .lw-dialog-head { display: flex; align-items: center; justify-content: space-between; gap: 12px; margin-bottom: 12px; }
${a} .lw-dialog-title { margin: 0; outline: none; font: 650 16px/20px var(--lw-font-ui); }
${a} .lw-dialog-desc { margin: -6px 0 12px; color: var(--lw-text-mid); font-size: 12px; }
${a} .lw-dialog-foot { display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-top: 16px; padding-top: 14px; border-top: 1px solid var(--lw-line); }
/* Review and finish: whose report it is and the buttons stay, the middle scrolls. */
${a} .lw-review { padding: 0; overflow: hidden; background: var(--lw-surface-1); }
${a} .lw-review .lw-dialog-head { margin: 0; padding: 14px 14px 0 22px; }
${a} .lw-review-who { padding: 6px 22px 14px; border-bottom: 1px solid var(--lw-line); color: var(--lw-text-mid); font: 500 13px/19px var(--lw-font-ui); overflow-wrap: anywhere; }
${a} .lw-review-who > div { display: flex; flex-wrap: wrap; align-items: baseline; gap: 0 18px; }
${a} .lw-review-who > div > * { min-width: 0; }
${a} .lw-review-who strong { font: 700 20px/27px var(--lw-font-ui); color: var(--lw-text-high); }
${a} .lw-review-who b { font: 600 14px/20px var(--lw-font-id); color: var(--lw-text-high); }
${a} .lw-review-body { container-type: inline-size; flex: 1 1 auto; min-height: 0; overflow-y: auto; overscroll-behavior: contain; padding: 0 22px 18px; }
${a} .lw-review-notes { margin: 0; padding: 16px 0 0; background: var(--lw-surface-1); }
${a} .lw-review-notes[data-blocks='true'] { position: sticky; top: 0; z-index: 1; }
${a} .lw-review-notes[data-blocks='true'] + .lw-review-notes { padding-top: 6px; }
${a} .lw-review-note { display: flex; gap: 10px; padding: 9px 12px; border-radius: 10px; background: var(--lw-surface-2); font: 500 13px/19px var(--lw-font-ui); overflow-wrap: anywhere; }
${a} .lw-review-note + .lw-review-note { margin-top: 6px; }
${a} .lw-review-note > svg { flex: none; margin-top: 1px; color: var(--lw-text-mid); }
${a} .lw-review-note > div { flex: 1; min-width: 0; }
${a} .lw-review-note ul { margin: 3px 0 0; padding-left: 16px; color: var(--lw-text-mid); }
${a} .lw-review-note .lw-btn { flex: none; margin: -2px -4px -2px 0; }
${a} [data-blocks='true'] > .lw-review-note { background: color-mix(in srgb, var(--lw-warning) 13%, var(--lw-surface-1)); font-weight: 600; }
${a} [data-blocks='true'] > .lw-review-note > svg { color: var(--lw-warning); }
${a} .lw-review-parts { display: grid; gap: 20px 28px; padding-top: 18px; }
${a} .lw-review-parts > div { min-width: 0; }
${a} .lw-review-parts section + section { margin-top: 20px; }
${a} .lw-review-parts h3 { display: flex; align-items: center; justify-content: space-between; min-height: 32px; margin: 0 0 4px; font: 650 13px/18px var(--lw-font-ui); color: var(--lw-text-mid); }
${a} .lw-review-parts h3 .lw-btn { margin-right: -14px; }
${a} .lw-review-text { max-width: 72ch; margin: 0; white-space: pre-wrap; overflow-wrap: anywhere; font: 400 15px/23px var(--lw-font-ui); }
${a} .lw-review-text[data-empty='true'] { color: var(--lw-text-mid); }
@container (min-width: 780px) {
  ${a} .lw-review-parts { grid-template-columns: minmax(0, 1fr) minmax(320px, 36%); }
}
${a} .lw-review-foot { display: flex; align-items: center; gap: 10px 18px; padding: 14px 22px 16px; border-top: 1px solid var(--lw-line); }
${a} .lw-review-say { flex: 1; min-width: 0; outline: none; font: 600 13px/18px var(--lw-font-ui); overflow-wrap: anywhere; }
${a} .lw-review-say [data-bad='true'] { color: var(--lw-warning); }
${a} .lw-review-say .lw-set-hint { display: block; font-weight: 400; }
${a} .lw-review-acts { display: flex; flex: none; gap: 8px; }
${a} .lw-review-acts .lw-btn { height: 38px; padding: 0 16px; }
@media (max-width: 700px) {
  ${a} .lw-review { width: calc(100vw - 16px) !important; max-height: calc(100vh - var(--lw-line-h, 0px) - 16px); }
  ${a} .lw-review .lw-dialog-head { padding: 10px 8px 0 14px; }
  ${a} .lw-review-who { padding: 2px 14px 10px; }
  ${a} .lw-review-body { padding: 0 14px 14px; }
  ${a} .lw-review-note { flex-wrap: wrap; }
  ${a} .lw-review-note > div { flex-basis: calc(100% - 27px); }
  ${a} .lw-review-note .lw-btn { margin: 0 0 2px 27px; }
  ${a} .lw-review-foot { flex-direction: column; align-items: stretch; padding: 10px 14px 14px; }
  ${a} .lw-review-acts { display: grid; grid-template-columns: 1fr 1fr; }
  ${a} .lw-review-acts .lw-btn { height: 44px; justify-content: center; }
  ${a} .lw-review-acts .lw-btn:is(.lw-btn--primary, .lw-review-back) { grid-column: 1 / -1; }
}
${a} .lw-sr-only { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; }
${a} .lw-row-gap { display: flex; gap: 8px; }
${a} .lw-flex-1 { flex: 1; }
${a} .lw-truncate { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
${a} .lw-link { color: var(--lw-accent); text-underline-offset: 2px; }

/* Text fields */
${a} .lw-input, ${a} .lw-textarea {
  width: 100%; padding: 6px 10px; border-radius: var(--lw-radius); outline: none;
  background: var(--lw-surface-1); color: var(--lw-text-high); border: 1px solid var(--lw-control);
  font: 500 14px/20px var(--lw-font-ui); transition: border-color var(--lw-motion);
}
${a} .lw-input { height: 36px; }
${a} .lw-two-texts :is(h3, p).lw-two-texts-head { display: flex; gap: 8px; margin: 0 0 8px; padding: 0; color: var(--lw-text-high); font: 600 13px/18px var(--lw-font-ui); outline: none; }
${a} .lw-two-texts { margin-bottom: 12px; }
${a} .lw-two-texts-head > svg { flex: none; color: var(--lw-warning); }
${a} .lw-two-texts-one { margin-bottom: 8px; padding: 8px 10px; border-radius: var(--lw-radius); background: var(--lw-surface-1); border: 1px solid var(--lw-line); }
${a} .lw-two-texts-one > span { display: block; margin-top: 6px; font-size: 12px; color: var(--lw-text-mid); }
${a} .lw-two-texts-one > p { margin: 0 0 6px; white-space: pre-wrap; overflow-wrap: anywhere; }
${a} .lw-textarea { min-height: 96px; resize: vertical; line-height: 19px; }
${a} .lw-input:hover, ${a} .lw-textarea:hover { border-color: var(--lw-text-mid); }
${a} .lw-input:focus-visible, ${a} .lw-textarea:focus-visible { border-color: var(--lw-accent); outline: none; box-shadow: 0 0 0 1px var(--lw-accent); }
${a} .lw-input:disabled, ${a} .lw-textarea:disabled { opacity: .5; }

/* Switch and select */
${a} .lw-switch {
  position: relative; width: 34px; height: 20px; border-radius: 10px; padding: 0; cursor: pointer;
  background: var(--lw-surface-3); border: 1px solid var(--lw-control); transition: background var(--lw-motion);
}
${a} .lw-switch > span { position: absolute; top: 2px; left: 2px; width: 14px; height: 14px; border-radius: 50%; background: var(--lw-text-mid); transition: transform var(--lw-motion), background var(--lw-motion); }
${a} .lw-switch[aria-checked='true'] { background: var(--lw-accent); border-color: var(--lw-accent); }
${a} .lw-switch[aria-checked='true'] > span { transform: translateX(14px); background: var(--lw-accent-ink); }
${a} .lw-select { position: relative; display: inline-flex; align-items: center; }
${a} .lw-select select {
  appearance: none; height: 34px; min-width: 176px; padding: 0 30px 0 10px; border-radius: var(--lw-radius);
  background: var(--lw-surface-1); color: var(--lw-text-high); border: 1px solid var(--lw-control); font: 500 13px/18px var(--lw-font-ui); cursor: pointer;
}
${a} .lw-select select:hover { border-color: var(--lw-text-mid); }
${a} .lw-select .lw-icon { position: absolute; right: 9px; pointer-events: none; color: var(--lw-text-mid); }

/* Settings */
${a} .lw-settings { display: flex; flex-direction: column; height: min(560px, calc(100vh - var(--lw-line-h, 0px) - 156px)); }
${a} .lw-settings-main { display: flex; flex: 1; min-height: 0; }
${a} .lw-settings-nav { display: flex; flex-direction: column; gap: 2px; width: 184px; flex-shrink: 0; padding-right: 12px; border-right: 1px solid var(--lw-line); }
${a} .lw-settings-tab { height: 32px; padding: 0 10px; text-align: left; border: 0; border-radius: var(--lw-radius); background: transparent; color: var(--lw-text-mid); font: 500 13px/18px var(--lw-font-ui); cursor: pointer; }
${a} .lw-settings-tab:hover { background: var(--lw-surface-3); color: var(--lw-text-high); }
${a} .lw-settings-tab[aria-current='true'] { background: var(--lw-accent-soft); color: var(--lw-text-high); }
${a} .lw-settings-body { flex: 1; min-height: 0; overflow-y: auto; padding: 0 6px 0 22px; }
@media (max-width: 640px) {
  ${a} .lw-settings-main { flex-direction: column; gap: 14px; }
  ${a} .lw-settings-nav { flex-flow: row wrap; width: auto; padding: 0 0 10px; border-right: 0; border-bottom: 1px solid var(--lw-line); }
  ${a} .lw-settings-body { padding: 0 4px 0 0; }
}
${a} .lw-set-section { margin-bottom: 18px; }
${a} .lw-set-title { margin: 0 0 2px; font: 600 12px/16px var(--lw-font-ui); color: var(--lw-text-mid); }
${a} .lw-set-row { display: flex; align-items: center; justify-content: space-between; gap: 24px; padding: 11px 0; border-bottom: 1px solid var(--lw-line); }
${a} .lw-set-row:last-child { border-bottom: 0; }
${a} .lw-set-label { font-size: 13px; color: var(--lw-text-high); }
${a} .lw-set-hint { margin: 2px 0 0; font-size: 12px; line-height: 17px; color: var(--lw-text-mid); }
${a} .lw-set-ring { display: grid; grid-template-columns: repeat(auto-fit, minmax(230px, 1fr)); gap: 10px 24px; padding: 11px 0; }
${a} .lw-set-ring label { display: flex; align-items: center; justify-content: space-between; gap: 12px; }
${a} .lw-set-ring select { width: 150px; }
${a} .lw-set-lead { margin-bottom: 10px; }
${a} .lw-set-control { flex-shrink: 0; }
${a} .lw-shortcuts { display: grid; grid-template-columns: 1fr 1fr; column-gap: 28px; }
${a} .lw-shortcut-row { display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 5px 0; border-bottom: 1px solid var(--lw-line); font-size: 13px; }
${a} .lw-shortcut-row { flex-wrap: wrap; }
${a} .lw-shortcut-shared { display: flex; align-items: flex-start; gap: 6px; flex-basis: 100%; font-size: 12px; line-height: 16px; color: var(--lw-warning); }
${a} .lw-shortcut-row[data-shared='true'] .lw-shortcut-key { border-color: var(--lw-warning); }
${a} .lw-shortcut-key {
  min-width: 84px; height: 26px; padding: 0 8px; border-radius: var(--lw-radius); cursor: pointer;
  font: 500 12px/1 var(--lw-font-id); color: var(--lw-text-high); background: transparent; border: 1px solid var(--lw-control);
}
${a} .lw-shortcut-key:hover { background: var(--lw-surface-3); }
${a} .lw-shortcut-key[data-recording='true'] { border-color: var(--lw-accent); background: var(--lw-accent-soft); }
${a} .lw-about-id { display: flex; align-items: center; gap: 16px; margin-bottom: 16px; }
${a} .lw-about-reg { margin-bottom: 18px; padding: 8px 12px; border-radius: var(--lw-radius); font-size: 13px; border: 1px solid color-mix(in srgb, var(--lw-warning) 45%, transparent); background: color-mix(in srgb, var(--lw-warning) 10%, transparent); }

/* Key images */
${a} .lw-keys { display: flex; flex-direction: column; padding: 4px 0 0; }
${a} .lw-keys-head { display: flex; align-items: center; justify-content: space-between; margin-bottom: 8px; }
${a} .lw-keys-title { font: 650 13px/18px var(--lw-font-ui); color: var(--lw-text-mid); }
${a} .lw-keys-list { display: flex; flex-direction: column; gap: 2px; margin: 0; padding: 0; list-style: none; }
${a} .lw-keys-foot { display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-top: auto; padding-top: 12px; }
${a} .lw-key-mark { display: inline-flex; color: var(--lw-warning); }

/* Findings card, and its rows (findings, key images, report) */
${a} .lw-card-col { position: relative; display: flex; flex: none; min-height: 0; padding: 8px 8px 0; background: #000; container-type: inline-size; }
${a} .lw-card { flex: 1; align-self: flex-start; min-width: 0; max-height: 100%; display: flex; flex-direction: column; overflow: hidden; border-radius: var(--lw-radius-card); background: var(--lw-surface-1); box-shadow: inset 0 0 0 1px var(--lw-line); color: var(--lw-text-high); }
${a} .lw-card-tabs { display: flex; flex: none; align-items: center; gap: 2px; padding: 10px 10px 8px; }
${a} .lw-card-tabs button { height: 32px; padding: 0 11px; border: 0; border-radius: 99px; background: transparent; color: var(--lw-text-mid); font: 650 13px/18px var(--lw-font-ui); white-space: nowrap; cursor: pointer; transition: background var(--lw-motion), color var(--lw-motion); }
${a} .lw-card-tabs button:hover { color: var(--lw-text-high); }
${a} .lw-card-tabs [aria-selected='true'] { background: var(--lw-surface-3); color: var(--lw-text-high); }
${a} .lw-card-tabs .lw-card-close { display: grid; place-items: center; flex: none; width: 32px; margin-left: auto; padding: 0; }
@container (max-width: 300px) { ${a} .lw-card-tabs button { padding: 0 8px; font-size: 12.5px; } }
${a} .lw-card-tabs :focus-visible { outline-offset: -2px; }
${a} .lw-card-body { flex: 1; min-height: 0; overflow-y: auto; padding: 4px 12px 12px; }
${a} .lw-card-body h3 { position: sticky; top: -4px; z-index: 2; margin: 0 -2px; padding: 8px 4px 6px; background: var(--lw-surface-1); font: 650 13px/18px var(--lw-font-ui); color: var(--lw-text-mid); }
${a} .lw-card-body section + section h3 { margin-top: 18px; }
${a} .lw-card-body h3[data-relation='prior'] { color: var(--lw-prior); }
${a} .lw-card-body h3:is([data-relation='different'], [data-relation='unconfirmed']) { color: var(--lw-warning); }
${a} .lw-card-empty { margin: 4px 2px; font-size: 13px; line-height: 18px; color: var(--lw-text-mid); }
${a} .lw-finding { position: relative; display: flex; align-items: center; margin-bottom: 6px; border-radius: var(--lw-radius-lg); background: var(--lw-surface-2); }
${a} .lw-finding:is(:hover, :focus-within) { background: var(--lw-surface-3); }
${a} .lw-finding[data-selected='true'] { box-shadow: inset 0 0 0 2px var(--lw-accent); }
${a} .lw-finding[data-hidden='true'] :is(.lw-finding-pic, .lw-finding-label, .lw-finding-values, .lw-finding-where) { opacity: .55; }
${a} .lw-finding-main { display: flex; align-items: center; gap: 11px; flex: 1; min-width: 0; min-height: 52px; padding: 8px 12px; border: 0; border-radius: var(--lw-radius-lg); background: transparent; color: var(--lw-text-high); text-align: left; cursor: pointer; }
${a} .lw-finding-main:focus-visible { outline-offset: -2px; }
${a} .lw-finding-text { display: flex; flex-direction: column; min-width: 0; flex: 1; overflow-wrap: anywhere; }
${a} .lw-finding-label { font: 650 14px/19px var(--lw-font-ui); }
${a} .lw-finding-where { font-size: 12.5px; line-height: 16px; color: var(--lw-text-mid); }
${a} .lw-finding-values { display: flex; flex-wrap: wrap; gap: 0 12px; font: 600 14px/19px var(--lw-font-id); }
${a} .lw-finding-values[data-many='true'] { display: grid; grid-template-columns: repeat(auto-fill, minmax(118px, 1fr)); font-size: 13px; line-height: 18px; }
${a} .lw-finding-row { min-height: 72px; }
${a} .lw-finding-row .lw-finding-main { align-self: stretch; min-height: 72px; padding: 8px 12px 8px 8px; }
${a} .lw-finding-pic { position: relative; display: grid; place-items: center; flex: none; align-self: flex-start; width: 56px; height: 56px; border-radius: 8px; background: #000; color: var(--lw-i-mid); }
${a} .lw-finding-pic img { width: 56px; height: 56px; border-radius: 8px; animation: lw-fade var(--lw-motion); }
${a} .lw-finding-pic[data-kind='failed'] { color: var(--lw-i-warning); }
${a} .lw-finding-pic .lw-scan { position: absolute; left: 8px; right: 8px; bottom: 8px; }
${a} .lw-finding-mark { position: absolute; width: 12px; height: 12px; margin: -6px 0 0 -6px; border: 2px solid var(--lw-i-finding); border-radius: 50%; box-shadow: 0 0 0 1px #000, inset 0 0 0 1px #000; }
${a} .lw-finding-again { position: absolute; top: 8px; left: 8px; width: 56px; height: 56px; padding: 0; border: 0; border-radius: 8px; background: transparent; cursor: pointer; }
${a} .lw-finding-note { font-size: 12.5px; line-height: 16px; color: var(--lw-text-high); }
${a} .lw-finding-tag { display: inline-flex; align-items: center; gap: 4px; margin-right: 8px; vertical-align: top; font-weight: 650; }
${a} .lw-finding-acts { position: absolute; top: 2px; right: 4px; display: flex; padding-left: 28px; background: linear-gradient(90deg, transparent, var(--lw-surface-3) 24px); opacity: 0; pointer-events: none; }
${a} .lw-finding:is(:hover, :focus-within, [data-hidden='true']) .lw-finding-acts { opacity: 1; pointer-events: auto; }
${a} .lw-finding[data-hidden='true']:not(:hover, :focus-within) .lw-finding-acts { background: none; }
${a} .lw-finding-acts .lw-finding-act { width: 28px; height: 26px; }
${a} .lw-finding[data-hidden='true'] .lw-finding-label { padding-right: 56px; }
@media (hover: none) {
  ${a} .lw-finding .lw-finding-acts { background: none; opacity: 1; pointer-events: auto; }
  ${a} .lw-finding-acts .lw-finding-act { width: 36px; height: 36px; }
  ${a} .lw-finding-row .lw-finding-text { padding-right: 72px; }
}
${a} .lw-finding-act { width: 30px; height: 30px; }
${a} .lw-finding-act:focus-visible { outline-offset: -2px; }
${a} .lw-pill { grid-column: 3; justify-self: end; display: flex; align-items: center; gap: 8px; height: 42px; padding: 0 8px 0 14px; border: 0; border-radius: 99px; background: var(--lw-surface-1); box-shadow: inset 0 0 0 1px var(--lw-line); color: var(--lw-text-high); font: 650 13px/18px var(--lw-font-ui); white-space: nowrap; cursor: pointer; transition: background var(--lw-motion); }
${a} .lw-pill:hover { background: var(--lw-surface-3); }
${a} .lw-pill i { min-width: 26px; padding: 0 7px; border-radius: 99px; background: var(--lw-surface-3); font: 600 13px/26px var(--lw-font-id); text-align: center; }
${a} .lw-pill [data-unsaved='true'] { color: var(--lw-warning); }
@media (max-width: 1279px) {
  ${a} .lw-band { grid-template-columns: auto minmax(0, 1fr); }
  ${a} .lw-dock { grid-column: 1; }
  ${a} .lw-pill { grid-column: 2; }
}

/* Reading screen: left column, panes, one band. The ground is black in both looks */
${a} .lw-shell { display: flex; height: 100vh; height: 100dvh; background: #000; overflow: hidden; }
${a} .lw-main { display: flex; flex-direction: column; flex: 1; min-width: 0; min-height: 0; }
${a} .lw-left { position: relative; display: flex; flex-direction: column; flex: none; min-height: 0; }
/* The capsule keeps its height and never scrolls. The films give way first, then the messages, which scroll by themselves */
${a} .lw-left-main { display: flex; flex-direction: column; gap: 8px; flex: 1; min-height: 0; padding: 8px; overflow: clip; }
${a} .lw-left .lw-notice-slot { flex: 0 1 auto; min-height: 0; overflow-y: auto; overscroll-behavior: contain; }
${a} .lw-left .lw-notice-slot:has(.lw-notice) { min-height: 58px; }
${a} .lw-left .lw-notice-slot:not(:has(.lw-notice)) { display: none; }
${a} .lw-reg { flex: none; display: flex; align-items: center; min-height: 40px; margin-bottom: 14px; padding: 2px 8px 2px 16px; color: var(--lw-i-warning); font: 650 12.5px/16px var(--lw-font-ui); }
${a} .lw-left[data-wide='true'] .lw-reg { min-height: 44px; }
${a} .lw-grip { position: absolute; top: 0; bottom: 0; z-index: 5; width: 8px; cursor: col-resize; touch-action: none; outline-offset: -2px; }
${a} .lw-grip[data-side='left'] { right: 0; }
${a} .lw-grip[data-side='right'] { left: 0; }
${a} .lw-grip::after { content: ''; position: absolute; top: calc(50% - 22px); left: 3px; width: 3px; height: 44px; border-radius: 3px; background: var(--lw-i-mid); opacity: 0; transition: opacity var(--lw-motion); }
${a} .lw-grip:is(:hover, :focus-visible, [data-dragging='true'])::after { opacity: 1; }

${a} .lw-cap { flex: none; padding: 12px; border-radius: var(--lw-radius-card); background: var(--lw-surface-1); box-shadow: inset 0 0 0 1px var(--lw-line); color: var(--lw-text-mid); font: 500 13px/18px var(--lw-font-ui); overflow-wrap: anywhere; }
${a} .lw-back { display: flex; align-items: center; gap: 4px; height: 24px; margin: -2px 0 6px -4px; padding: 0 6px 0 0; border: 0; border-radius: 8px; background: transparent; color: var(--lw-text-mid); font: 600 12.5px/18px var(--lw-font-ui); cursor: pointer; transition: color var(--lw-motion), background var(--lw-motion); }
${a} .lw-back:hover { color: var(--lw-text-high); }
${a} .lw-cap h1 { margin: 0 0 4px; font: 700 18px/22px var(--lw-font-ui); letter-spacing: -.01em; color: var(--lw-text-high); }
${a} .lw-cap h1 button { display: block; width: 100%; padding: 0; border: 0; border-radius: 6px; background: transparent; color: inherit; font: inherit; letter-spacing: inherit; text-align: left; overflow-wrap: anywhere; cursor: pointer; }
${a} .lw-cap h1 button:hover { text-decoration: underline; text-decoration-thickness: 1px; text-underline-offset: 3px; }
${a} .lw-cap b { font-weight: 600; color: var(--lw-text-high); }
${a} .lw-cap .lw-id { font-family: var(--lw-font-id); letter-spacing: .01em; }
${a} .lw-cap dl { max-height: max(96px, 100vh - 560px); overflow-y: auto; overscroll-behavior: contain; margin: 8px 0 0; padding-top: 8px; border-top: 1px solid var(--lw-line); font-size: 12px; line-height: 16px; }
${a} .lw-cap dd { margin: 0 0 6px; color: var(--lw-text-high); }
@media (max-height: 699px) {
  ${a} .lw-cap { padding: 9px 11px; }
  ${a} .lw-cap h1 { font-size: 16px; line-height: 19px; }
  ${a} .lw-warn-chip { margin-top: 5px; padding: 4px 8px; font-size: 12px; line-height: 15px; }
}
${a} .lw-cap-empty { margin: 0; font: 600 14px/20px var(--lw-font-ui); color: var(--lw-text-high); }
${a} .lw-warn-chip { display: flex; align-items: flex-start; gap: 7px; width: 100%; margin-top: 8px; padding: 6px 9px; border: 0; border-radius: 9px; background: var(--lw-chip); color: var(--lw-chip-ink); font: 700 12.5px/16px var(--lw-font-ui); text-align: left; overflow-wrap: anywhere; cursor: pointer; }
${a} .lw-warn-chip span { min-width: 0; }
@media (min-width: 1600px) {
  ${a} .lw-left[data-wide='true'] .lw-cap { display: grid; grid-template-columns: 36px minmax(0, 1fr); column-gap: 12px; }
  ${a} .lw-left[data-wide='true'] .lw-cap > :is(.lw-warn-chip, :only-child) { grid-column: 1 / -1; }
  ${a} .lw-left[data-wide='true'] .lw-cap-empty { align-self: center; }
  ${a} .lw-left[data-wide='true'] .lw-back { display: grid; place-items: center; width: 36px; height: 36px; margin: 0; padding: 0; border-radius: 50%; background: var(--lw-surface-3); color: var(--lw-text-high); }
  ${a} .lw-left[data-wide='true'] .lw-back span { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); }
}

/* The capsule as a line: focus view, and windows under 1024 px */
${a} .lw-line { flex: none; background: #000; color: var(--lw-i-mid); font: 500 13px/18px var(--lw-font-ui); }
${a} .lw-line-row { display: flex; flex-wrap: wrap; align-items: center; gap: 0 14px; min-height: 36px; padding: 3px 6px 3px 12px; }
${a} .lw-line-row > * { min-width: 0; overflow-wrap: anywhere; }
${a} .lw-line h1 { margin: 0; font: 700 15px/20px var(--lw-font-ui); color: var(--lw-i-text); }
${a} .lw-line .lw-id { font-family: var(--lw-font-id); color: var(--lw-i-text); }
${a} .lw-line-empty { color: var(--lw-i-text); font-weight: 600; }
${a} .lw-line .lw-warn-chip { width: auto; margin: 2px 0; padding: 4px 9px; }
${a} .lw-line-label { margin-left: auto; color: var(--lw-i-warning); font: 650 12.5px/16px var(--lw-font-ui); }
${a} .lw-line .lw-back { margin: 0 0 0 -6px; }
${a} .lw-line .lw-btn--secondary { height: 28px; border-radius: 99px; font-size: 12.5px; }
${a} .lw-line .lw-notices { flex-flow: row wrap; justify-content: center; padding: 0 8px 6px; }
${a} .lw-line .lw-notices .lw-notice { max-width: 100%; }
${a} .lw-left--drawer { width: 168px; padding: 8px 0 0 8px; }
${a} .lw-dock-btn { position: relative; }
${a} .lw-dock-btn i { position: absolute; top: 2px; right: 6px; min-width: 16px; padding: 0 4px; border-radius: 99px; background: var(--lw-surface-3); color: var(--lw-text-high); font: 600 11px/16px var(--lw-font-id); text-align: center; }
@media (max-width: 1023px) { ${a} .lw-band { display: flex; justify-content: center; } }
${a} .lw-dock-btn [data-unsaved='true'] { color: var(--lw-warning); }

${a} .lw-strip { flex: 0 1000 auto; min-height: 48px; display: flex; flex-direction: column; overflow: hidden; border-radius: var(--lw-radius-card); background: var(--lw-surface-1); box-shadow: inset 0 0 0 1px var(--lw-line); }
${a} .lw-strip-scroll { padding: 10px 8px; overflow-y: auto; }
${a} .lw-strip-none { margin: 0; padding: 4px; font-size: 13px; line-height: 18px; color: var(--lw-text-mid); }
${a} .lw-strip-study + .lw-strip-study { margin-top: 12px; padding-top: 10px; border-top: 1px solid var(--lw-line); }
${a} .lw-strip h2 { display: flex; align-items: center; gap: 6px; margin: 0; padding: 0 4px; font: 650 13px/18px var(--lw-font-ui); color: var(--lw-text-high); }
${a} .lw-strip-study[data-relation='prior'] h2 { color: var(--lw-prior); }
${a} .lw-strip-study:is([data-relation='different'], [data-relation='unconfirmed']) h2 { color: var(--lw-warning); }
${a} .lw-strip-count { margin-left: auto; min-width: 20px; padding: 0 6px; border-radius: 99px; background: var(--lw-surface-3); color: var(--lw-text-high); font: 600 12px/18px var(--lw-font-id); text-align: center; }
${a} .lw-strip-study > p { display: flex; flex-direction: column; margin: 0 0 7px; padding: 0 4px; font-size: 12px; line-height: 16px; color: var(--lw-text-mid); }
${a} .lw-films { display: grid; grid-template-columns: minmax(0, 1fr); gap: 6px; }
${a} .lw-strip[data-wide='true'] .lw-films { grid-template-columns: repeat(auto-fill, minmax(100px, 1fr)); }
${a} .lw-film { position: relative; display: flex; flex-direction: column; justify-content: flex-start; min-width: 0; padding: 0; border: 0; border-radius: var(--lw-radius-lg); overflow: hidden; background: var(--lw-surface-2); color: var(--lw-text-high); text-align: left; cursor: pointer; }
${a} .lw-film:hover { background: var(--lw-surface-3); transition: background var(--lw-motion); } /* under the pointer only: fading as films were marked shown held up the first image */
${a} .lw-film[data-shown='true'] { box-shadow: 0 0 0 1px var(--lw-control); }
${a} .lw-film[data-active='true'] { background: var(--lw-accent); box-shadow: 0 0 0 2px var(--lw-accent); }
${a} .lw-film[data-dragging='true'] { opacity: .6; }
${a} .lw-film-img { position: relative; display: flex; align-items: center; justify-content: center; width: 100%; height: 76px; background: #000; }
@media (min-width: 1600px) { ${a} .lw-film-img { height: 86px; } }
${a} .lw-film-img img { width: 100%; height: 100%; object-fit: contain; }
${a} .lw-film-empty { padding: 0 8px; text-align: center; font: 600 13px/16px var(--lw-font-ui); color: var(--lw-i-mid); }
${a} .lw-film-load { position: absolute !important; left: 0; right: 0; bottom: 0; height: 3px; }
${a} .lw-film-load > span { background: var(--lw-i-accent); }
${a} .lw-film-label { display: flex; justify-content: space-between; gap: 6px; padding: 3px 8px 5px; font: 600 12px/16px var(--lw-font-ui); }
${a} .lw-film-label .lw-mono { flex: none; font: 500 12px/16px var(--lw-font-id); color: var(--lw-text-mid); }
${a} .lw-film[data-active='true'] :is(.lw-film-label, .lw-mono, .lw-match-note) { color: var(--lw-accent-ink); }
${a} .lw-film > .lw-match-note { padding: 0 8px 6px; }
${a} .lw-thumb-name { word-spacing: .12em; }
/* These break at a space or a joining mark. A longer word ends in an ellipsis; the tooltip has it whole */
${a} :is(.lw-thumb-name, .lw-strip-desc, .lw-tray-row-desc) { min-width: 0; max-width: 100%; overflow: hidden; text-overflow: ellipsis; overflow-wrap: normal; }
${a} .lw-thumb-notice { position: absolute; top: 6px; right: 6px; color: var(--lw-i-warning); }
${a} .lw-tray-gap { display: block; }
${a} .lw-tray-row { display: flex; flex-direction: column; width: 100%; margin-top: 4px; padding: 6px 8px; border: 0; border-radius: var(--lw-radius-lg); background: var(--lw-surface-2); color: var(--lw-text-high); font: 500 12px/16px var(--lw-font-ui); cursor: pointer; text-align: left; }
${a} .lw-tray-row:hover { background: var(--lw-surface-3); }
${a} :is(.lw-tray-row, .lw-tray-mismatch) .lw-rel { white-space: normal; }
${a} .lw-tray-row .lw-mono { color: var(--lw-text-mid); font-size: 12px; }
${a} .lw-tray-mismatch { display: flex; flex-direction: column; gap: 2px; margin-top: 4px; padding: 6px 8px; border-radius: var(--lw-radius-lg); box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--lw-warning) 45%, transparent); font-size: 12px; line-height: 16px; color: var(--lw-text-mid); overflow-wrap: anywhere; }
${a} .lw-match-note { padding: 0 4px 6px; overflow-wrap: anywhere; font-size: 12px; line-height: 16px; color: var(--lw-text-mid); }
${a} .lw-rel { font-size: 12px; white-space: nowrap; color: var(--lw-text-mid); }
${a} .lw-rel[data-relation='prior'] { color: var(--lw-prior); }
${a} :is(.lw-match-note, .lw-rel):is([data-relation='different'], [data-relation='unconfirmed']) { color: var(--lw-warning); }
${a} .lw-tray-row-desc { font-weight: 600; }

/* Layout picker */
${a} .lw-grid-pick { display: grid; grid-template-columns: repeat(4, 1fr); gap: 4px; padding: 6px; }
${a} .lw-grid-cell { height: 26px; padding: 0; border-radius: 3px; border: 1px solid var(--lw-line); background: var(--lw-surface-1); cursor: pointer; }
${a} .lw-grid-cell[data-on='true'] { background: var(--lw-accent-soft); border-color: var(--lw-accent); }
${a} .lw-grid-size { grid-column: 1 / -1; padding: 4px 2px 2px; font: 500 12px/16px var(--lw-font-id); color: var(--lw-text-mid); }

/* Command palette */
${a} .lw-cmdk { padding: 0; overflow: hidden; }
${a} .lw-cmdk .lw-dialog-head { display: none; }
${a} .lw-cmdk-input { display: flex; align-items: center; gap: 10px; height: 48px; padding: 0 14px; border-bottom: 1px solid var(--lw-line); color: var(--lw-text-mid); }
${a} .lw-cmdk-input input { flex: 1; height: 100%; border: 0; outline: none; background: transparent; color: var(--lw-text-high); font: 500 15px/20px var(--lw-font-ui); }
${a} .lw-cmdk-list { max-height: min(420px, calc(100vh - var(--lw-line-h, 0px) - 200px)); overflow-y: auto; padding: 6px; }
${a} .lw-cmdk-group { padding: 8px 10px 4px; font: 600 12px/14px var(--lw-font-ui); color: var(--lw-text-mid); }
${a} .lw-cmdk-item { display: flex; align-items: center; gap: 10px; width: 100%; height: 34px; padding: 0 10px; border: 0; border-radius: var(--lw-radius); background: transparent; color: var(--lw-text-high); font: 500 13px/18px var(--lw-font-ui); text-align: left; cursor: pointer; }
${a} .lw-cmdk-item[data-selected='true'] { background: var(--lw-surface-3); box-shadow: inset 2px 0 0 var(--lw-accent); }
${a} .lw-cmdk-item .lw-menu-hint { margin-left: auto; font: 500 12px/1 var(--lw-font-id); color: var(--lw-text-mid); }
${a} .lw-cmdk-item[aria-disabled='true'] { color: var(--lw-text-mid); cursor: not-allowed; }
${a} .lw-cmdk-item > span:not(.lw-menu-hint) { flex: none; }
${a} .lw-cmdk-item[aria-disabled='true'] .lw-menu-hint { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; line-height: 16px; }
${a} .lw-cmdk-empty { padding: 20px; text-align: center; color: var(--lw-text-mid); }
${a} .lw-cmdk-foot { display: flex; gap: 14px; padding: 8px 14px; border-top: 1px solid var(--lw-line); font-size: 12px; color: var(--lw-text-mid); }

/* Worklist */
${a} .lw-vsep { width: 1px; height: 22px; background: var(--lw-line); flex-shrink: 0; }
${a} .lw-flip-y { transform: scaleY(-1); }
${a} .lw-nowrap { white-space: nowrap; }
${a} .lw-w-full { width: 100%; }

/* Viewport corner chips: derived series (overlays/DerivedSeriesBadge) and fusion (overlays/FusionControl) */
${a} .lw-dsb { display: inline-flex; align-items: center; gap: 2px; height: 24px; padding: 0 2px 0 0; border-radius: 12px; background: color-mix(in srgb, var(--lw-surface-2) 88%, transparent); border: 1px solid var(--lw-line); color: var(--lw-text-high); font: 500 12px/16px var(--lw-font-ui); pointer-events: auto; max-width: 260px; }
${a} .lw-dsb-tag { display: inline-flex; align-items: center; height: 22px; padding: 0 8px; border-radius: 11px; font: 600 12px/16px var(--lw-font-id); color: var(--lw-text-high); }
${a} .lw-dsb[data-loaded='false'] .lw-dsb-tag { color: var(--lw-text-mid); }
${a} .lw-dsb-btn { display: inline-flex; align-items: center; justify-content: center; gap: 4px; height: 20px; min-width: 20px; padding: 0 4px; border: 0; border-radius: 10px; background: transparent; color: var(--lw-text-mid); font: inherit; cursor: pointer; }
${a} .lw-dsb-btn:hover { background: var(--lw-surface-3); color: var(--lw-text-high); }
${a} .lw-dsb-btn:focus-visible { outline: 2px solid var(--lw-accent); outline-offset: 1px; }
${a} .lw-dsb-load { padding: 0 10px; background: var(--lw-accent); color: var(--lw-accent-ink); }
${a} .lw-dsb-load:hover { background: var(--lw-accent); color: var(--lw-accent-ink); filter: brightness(1.1); }
${a} .lw-dsb-label { display: inline-flex; align-items: center; gap: 6px; min-width: 0; padding: 0 2px; }
${a} .lw-dsb-dim { color: var(--lw-text-mid); }
${a} .lw-fusion-chip { padding: 0 10px 0 0; height: 24px; color: var(--lw-text-high); }
${a} .lw-fusion-slider, .lw-menu .lw-fusion-slider { display: flex; align-items: center; gap: 8px; padding: 6px 10px 10px; font: 500 12px/16px var(--lw-font-id); color: var(--lw-text-mid); }
.lw-menu .lw-fusion-slider input { flex: 1; min-width: 160px; accent-color: var(--lw-accent); }


/* Studies that did not open */
${a} .lw-study-problem { position: absolute; inset: 0; z-index: 60; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 10px; padding: 24px; background: var(--lw-surface-1); color: var(--lw-text-mid); font: 500 13px/19px var(--lw-font-ui); text-align: center; }
${a} .lw-study-problem h1 { color: var(--lw-text-high); font: 600 18px/24px var(--lw-font-ui); }
${a} .lw-study-problem p { max-width: 480px; }
${a} .lw-study-problem > div { display: flex; gap: 8px; margin-top: 6px; }
${a} .lw-study-missing { display: flex; flex-shrink: 0; align-items: center; justify-content: center; gap: 12px; padding: 4px 12px; background: var(--lw-surface-2); border-bottom: 1px solid var(--lw-warning); color: var(--lw-warning); font: 600 13px/18px var(--lw-font-ui); }
${a} .lw-notices { position: fixed; right: 16px; bottom: 36px; z-index: 1000; display: flex; flex-direction: column; gap: 8px; width: min(360px, calc(100vw - 32px)); pointer-events: none; }
${a} .lw-notice-slot { flex: none; }
${a} .lw-notice-slot:empty { display: none; }
${a} .lw-notices[data-in-column='true'] { position: static; width: auto; }
${a} .lw-notices[data-in-column='true']:empty { display: none; }
${a} .lw-notices[data-in-column='true'] .lw-notice { padding: 8px 4px 8px 10px; font-size: 12.5px; line-height: 17px; overflow-wrap: anywhere; }
${a} .lw-notice { display: flex; align-items: flex-start; justify-content: space-between; gap: 8px; padding: 10px 8px 10px 14px; background: var(--lw-surface-2); border: 1px solid var(--lw-line); border-left: 3px solid var(--lw-accent); border-radius: var(--lw-radius-lg); color: var(--lw-text-high); font: 500 13px/18px var(--lw-font-ui); pointer-events: auto; }
${a} .lw-notice[data-type='error'], ${a} .lw-notice[data-type='warning'] { border-left-color: var(--lw-warning); }

/* Viewport prompt (overlays/ViewportPrompt) */
${a} .lw-vprompt-wrap { display: flex; justify-content: center; padding: 8px 12px; pointer-events: none; }
${a} .lw-vprompt { display: flex; align-items: center; flex-wrap: wrap; gap: 10px 12px; max-width: min(720px, 100%); padding: 10px 10px 10px 14px; border-radius: var(--lw-radius-lg); background: var(--lw-surface-2); border: 1px solid var(--lw-line); border-left: 3px solid var(--lw-accent); box-shadow: 0 8px 24px rgba(0,0,0,.35); color: var(--lw-text-high); font: 500 13px/18px var(--lw-font-ui); pointer-events: auto; }
${a} .lw-vprompt[data-type='warning'], ${a} .lw-vprompt[data-type='error'] { border-left-color: var(--lw-warning); }
${a} .lw-vprompt-icon { flex-shrink: 0; color: var(--lw-text-mid); }
${a} .lw-vprompt[data-type='warning'] .lw-vprompt-icon { color: var(--lw-warning); }
${a} .lw-vprompt-msg { flex: 1 1 240px; min-width: 0; }
${a} .lw-vprompt-actions { display: flex; gap: 6px; margin-left: auto; }


@keyframes lw-sweep { 0% { transform: translateX(-100%); } 100% { transform: translateX(360%); } }
@keyframes lw-ring-in { from { opacity: 0; transform: scale(.92); } }
@keyframes lw-fade { from { opacity: 0; } to { opacity: 1; } }
@media (prefers-reduced-motion: reduce) {
  ${a} *, ${a} *::before, ${a} *::after { animation-duration: 1ms !important; transition-duration: 1ms !important; }
  ${a} .lw-scan--sweep > span { animation: none; width: 100%; opacity: .5; }
}
`,l="body.leniewer",o=`${l} [data-cy='viewport-grid']`,d=`${l} [data-cy='viewport-pane']`,s="text-shadow: 1px 0 #000, -1px 0 #000, 0 1px #000, 0 -1px #000, 0 0 4px #000;",p=`
/* Frame: accent on the active pane, a grey edge on the others, none on a single pane */
${l} .lw-panes { background: #000; outline-offset: -2px; }
${l} .lw-panes > div:has(> [data-cy='viewport-grid']) { height: 100%; border: 0; }
${o} > * { border: 0 !important; transition: none; }
${o} > * > :last-child { border-radius: 0; border: 0; box-shadow: inset -1px -1px 0 #2A3031; z-index: 6; }
${o} > * > .border-highlight:last-child { box-shadow: inset 0 0 0 2px var(--lw-i-accent); }
${o} > :only-child > :last-child { box-shadow: none; }
${o} > [data-lw-drop] > :last-child { box-shadow: none; border: 2px dashed var(--lw-i-accent) !important; }
${d} { position: relative; background: #000; padding: 2px calc(2px + var(--lw-rail)) 2px 2px; }
${o} > :only-child [data-cy='viewport-pane'] { padding: 0 var(--lw-rail) 0 0; }

/* Slice rail: its own room beside every image, never over one */
${l} .lw-panes { --lw-rail: 0px; }
${l} .lw-panes[data-rails='wide'] { --lw-rail: 24px; }
${l} .lw-panes[data-rails='narrow'] { --lw-rail: 16px; }
${d} :has(> [aria-label='Image navigation scrollbar']) { display: none; }
${l} .lw-rails { position: absolute; inset: 0; z-index: 7; pointer-events: none; }
${l} .lw-rail-pane { position: absolute; display: flex; justify-content: flex-end; padding: 2px; }
${l} .lw-rails[data-single='true'] .lw-rail-pane { padding: 0; }
${l} .lw-rail { position: relative; flex: none; width: var(--lw-rail); height: 100%; pointer-events: auto; cursor: pointer; touch-action: none; }
${l} .lw-rail:focus-visible { outline: 2px solid var(--lw-i-accent); outline-offset: -2px; }
${l} .lw-rail > span { position: absolute; }
${l} .lw-rail-track { left: 9px; top: 14px; bottom: 14px; width: 4px; border-radius: 4px; background: var(--lw-i-track); }
${l} .lw-rail-loaded { left: 9px; width: 4px; background: var(--lw-i-loaded); }
${l} .lw-rail-failed { left: 7px; width: 8px; height: 3px; margin-top: -1.5px; background: var(--lw-i-warning); box-shadow: 0 0 0 1px #000; }
${l} .lw-rail-finding { left: -1px; width: 6px; height: 6px; margin-top: -3px; border-radius: 50%; background: var(--lw-i-finding); }
${l} .lw-rail-key { left: 17px; width: 5px; height: 5px; margin-top: -2.5px; transform: rotate(45deg); background: var(--lw-i-key); }
${l} .lw-rail-thumb { left: 6px; width: 10px; height: 28px; margin-top: -14px; border: 2px solid var(--lw-i-accent); border-radius: 8px; background: #000; box-shadow: 0 0 0 1px #000; pointer-events: none; }
${l} .lw-rail[data-active='true'] .lw-rail-thumb { background: var(--lw-i-accent); }
${l} .lw-panes[data-rails='narrow'] :is(.lw-rail-track, .lw-rail-loaded) { left: 7px; width: 3px; }
${l} .lw-panes[data-rails='narrow'] .lw-rail-failed { left: 5px; width: 7px; }
${l} .lw-panes[data-rails='narrow'] .lw-rail-finding { width: 5px; height: 5px; margin-top: -2.5px; }
${l} .lw-panes[data-rails='narrow'] .lw-rail-key { left: 12px; width: 4px; height: 4px; }
${l} .lw-panes[data-rails='narrow'] .lw-rail-thumb { left: 4px; width: 9px; }
${d} .viewport-wrapper { container-type: size; }

/* Corner text */
${d} .viewport-overlay { max-width: calc(50% - 20px); color: var(--lw-i-text); font: 500 12.5px/16px var(--lw-font-id); font-variant-numeric: tabular-nums; ${s} }
${d} .viewport-overlay :is([data-part], .lw-fusion-badge > span) { max-width: 100%; overflow: visible; white-space: normal; overflow-wrap: anywhere; }
${d} .orientation-marker-value { color: var(--lw-i-text); ${s} }
${d} .viewport-overlay.overlay-top { top: 8px; }
${d} .viewport-overlay.overlay-bottom { bottom: 7px; }
${d} .viewport-overlay.left-viewport { left: 9px; }
${d} .viewport-overlay.right-viewport-scrollbar { right: 9px; }
${l} .lw-corner { display: flex; flex-direction: column; align-items: flex-start; }
${l} :is(.lw-corner--tr, .lw-corner--br) { align-items: flex-end; text-align: right; }
${l} .lw-corner [data-part='name'] { font-weight: 600; }
${l} .lw-corner [data-part='plane'] { font: 650 14px/18px var(--lw-font-ui); }
${l} .lw-corner [data-part='view'] { font: 600 15px/19px var(--lw-font-id); }
${l} .lw-corner [data-part='mini'] { display: none; font-size: 11px; line-height: 14px; }
${l} .lw-corner > :is(.lw-vp-tag, .lw-key-badge, .lw-fusion-badge) { margin-bottom: 4px; }
${l} .lw-chips { display: flex; flex-direction: column; align-items: inherit; gap: 4px; text-shadow: none; }
${l} .lw-chips > span { display: contents; }
${l} .lw-chips .lw-dsb { margin-bottom: 4px; }

/* X-ray and ultrasound: a line above and a line below, clear of the image */
${d}[data-place='lines'] .viewport-overlay:has(.lw-corner--line) { max-width: calc(100% - 18px); }
${d}[data-place='sides'] .viewport-overlay { max-width: var(--lw-side, calc(50% - 20px)); }
${d}[data-place='lines'] .ViewportOrientationMarkers .top-mid { top: calc(var(--lw-lines) + 2px); }
${d}[data-place='lines'] .overlay-top { top: 4px; }
${d}[data-place='lines'] .overlay-bottom { bottom: 4px; }
${l} .lw-corner--line { flex-flow: row wrap; align-items: center; gap: 0 14px; }
${l} .lw-corner--line > :is(.lw-vp-tag, .lw-key-badge, .lw-fusion-badge) { margin: 0; min-height: 20px; }
${l} .lw-corner--line .lw-chips .lw-dsb { margin: 0; }
${l} .lw-corner--line > .lw-fusion-badge { flex-direction: row; }

/* Narrow planes: the plane, the name and the ID in one line each, clear of the head. The capsule has the name
   whole; with more than one person open the capsule may name another, so then it wraps here */
@container (max-width: 640px) {
  ${l} .lw-corner--plane :is([data-part='date'], [data-part='born'], [data-part='place'], [data-part='series'], [data-part='desc'], [data-part='thick'], [data-part='tech']) { display: none; }
  ${d} .viewport-overlay:has(> * > .lw-corner--plane.lw-corner--tl) { max-width: calc(100% - 18px); }
  ${d} .viewport-overlay .lw-corner--plane [data-part='name'] { max-width: calc(50cqw - 29px); }
  ${l}:not(.lw-several-people) [data-cy='viewport-pane'] .viewport-overlay .lw-corner--plane [data-part='name'] { overflow: hidden; white-space: nowrap; text-overflow: ellipsis; }
}
@container (max-width: 380px) {
  ${l} .lw-corner .lw-vp-tag { height: auto; min-height: 22px; padding-block: 3px; line-height: 14px; white-space: normal; }
}

/* Small panes give up the least needed first; name, ID and tag stay */
@container (max-width: 520px) or (max-height: 380px) {
  ${l} .lw-corner :is([data-part='place'], [data-part='tech']) { display: none; }
}
@container (max-width: 460px) or (max-height: 340px) {
  ${l} .lw-corner [data-part='born'] { display: none; }
}
@container (max-width: 419px) or (max-height: 319px) {
  ${l} .lw-corner :is([data-part='thick'], [data-part='desc']) { display: none; }
}
@container (max-width: 259px) or (max-height: 199px) {
  ${l} .lw-corner { font-size: 11px; line-height: 14px; }
  ${l} .lw-corner :is([data-part='series'], [data-part='date'], [data-part='wl'], [data-part='zoom'], [data-part='n']) { display: none; }
  ${l} .lw-corner [data-part='mini'] { display: inline; }
  ${l} .lw-corner .lw-vp-tag { min-height: 18px; padding: 1px 6px; font-size: 11px; }
}
@container (max-width: 149px) or (max-height: 119px) {
  ${l} .lw-corner [data-part='mini'] { display: none; }
}

/* Tag that says which study a pane shows: words, icon and colour */
${l} .lw-vp-tag { display: inline-flex; align-items: center; gap: 6px; flex: none; height: 22px; padding: 0 9px; border-radius: 7px; font: 650 12.5px/1 var(--lw-font-ui); text-shadow: none; white-space: nowrap; color: var(--lw-i-text); background: var(--lw-i-tag); box-shadow: inset 0 0 0 1px currentColor; }
${l} .lw-vp-tag[data-relation='current'] { color: var(--lw-i-accent); }
${l} .lw-vp-tag[data-relation='prior'] { color: var(--lw-i-prior); }
${l} .lw-vp-tag:is([data-relation='different'], [data-relation='unconfirmed']) { color: var(--lw-i-warning); }
${l} .lw-key-badge { display: inline-flex; align-items: center; gap: 5px; padding: 2px 8px; border-radius: 7px; color: var(--lw-i-key); background: var(--lw-i-tag); box-shadow: inset 0 0 0 1px currentColor; text-shadow: none; font: 600 12px/16px var(--lw-font-ui); }
${l} .lw-fusion-badge { display: flex; flex-direction: column; align-items: inherit; gap: 0 10px; }
${l} .lw-fusion-badge-tag { font-weight: 600; }
${l} .lw-fusion-badge-dim { color: var(--lw-i-mid); }

/* T: corner text off. The tag stays, and whose image it is while another patient is open */
${l}.leniewer-no-corner-text .viewport-overlay { visibility: hidden; }
${l}.leniewer-no-corner-text .viewport-overlay :is(.lw-vp-tag, .lw-chips, [data-part='plane']),
${l}.leniewer-no-corner-text.lw-several-people .viewport-overlay :is([data-part='name'], [data-part='id']) { visibility: visible; }
${l}.leniewer-no-corner-text .viewport-wrapper::after {
  content: 'Corner text off' var(--lw-corner-key, ''); position: absolute; left: 9px; bottom: 7px; z-index: 5; pointer-events: none;
  font: 500 12px/16px var(--lw-font-ui); color: var(--lw-i-mid); ${s}
}

/* Slots that nothing filled */
${l} .lw-empty-slots { position: absolute; inset: 0; pointer-events: none; z-index: 4; }
${l} .lw-empty-slot { position: absolute; display: flex; align-items: center; justify-content: center; padding: 12px; text-align: center; }
${l} .lw-empty-slot > span { font: 500 14px/20px var(--lw-font-ui); color: var(--lw-i-mid); }

/* ECG, PDF, video and messages (nonImage/) */
${l} .lw-item { position: relative; display: flex; flex-direction: column; width: 100%; height: 100%; min-height: 0; background: #000; color: var(--lw-i-mid); font: 500 13px/18px var(--lw-font-ui); text-align: left; }
${l} .lw-image-problems { position: absolute; inset: 0; pointer-events: none; z-index: 5; }
${l} .lw-image-problems .lw-item { position: absolute; background-clip: content-box; padding: 2px calc(2px + var(--lw-rail)) 2px 2px; }
${l} .lw-image-problems[data-single='true'] .lw-item { padding: 0 var(--lw-rail) 0 0; }
${l} .lw-image-problems .lw-btn { pointer-events: auto; }
${l} .lw-item-id { display: flex; flex-wrap: wrap; align-items: center; gap: 2px 14px; padding: 7px 9px; color: var(--lw-i-text); font: 500 12.5px/16px var(--lw-font-id); }
${l} .lw-item-id > * { overflow-wrap: anywhere; min-width: 0; }
${l} .lw-report-values { flex: none; display: flex; flex-wrap: wrap; gap: 2px 6px; max-height: 112px; overflow: auto; margin: 0; padding: 5px 22px 5px 5px; list-style: none; color: var(--lw-i-text); font: 500 12.5px/16px var(--lw-font-id); }
${l} .lw-report-values button, ${l} .lw-report-values span { display: block; padding: 3px 6px; border: 0; border-radius: 6px; background: transparent; color: inherit; font: inherit; text-align: left; overflow-wrap: anywhere; }
${l} .lw-report-values button { cursor: pointer; }
${l} .lw-report-values button:hover { background: var(--lw-surface-3); }
${l} .lw-report-values button:focus-visible { outline: 2px solid var(--lw-accent); outline-offset: -2px; }
${l} .lw-report-values b { font-weight: 650; }
${l} .lw-report-values i { font-style: normal; opacity: .75; }
${l} .lw-item-id strong { font-weight: 600; }
${l} .lw-item-msg { flex: 1; min-height: 0; overflow: auto; display: flex; flex-direction: column; align-items: center; justify-content: safe center; gap: 6px; padding: 12px 16px; text-align: center; }
${l} .lw-item-msg > div { max-width: 520px; }
${l} .lw-item-msg > .lw-icon { flex: none; color: var(--lw-i-warning); }
${l} .lw-item-msg > .lw-scan { flex: none; width: 200px; margin-bottom: 6px; }
${l} .lw-item-msg-name { color: var(--lw-i-text); font: 650 16px/20px var(--lw-font-ui); }
${l} .lw-item-msg .lw-btn { flex: none; margin-top: 6px; border-radius: 99px; }
@media (max-height: 899px) {
  ${l}:has([data-cy='viewport-grid'] > :nth-child(2)) .lw-item-msg > .lw-icon { display: none; }
}
${l} .lw-volume-notice { position: absolute; display: flex; align-items: flex-end; padding: 2px calc(2px + var(--lw-rail)) 48px 2px; }
${l} .lw-volume-notice > div { display: flex; flex-wrap: wrap; align-items: center; justify-content: center; gap: 4px 14px; width: 100%; padding: 5px 10px; background: var(--lw-i-tag); color: var(--lw-i-text); font: 500 12.5px/17px var(--lw-font-ui); text-align: center; }
${l} .lw-volume-notice > [role='alert'] { color: var(--lw-i-warning); box-shadow: inset 0 1px 0 var(--lw-i-warning), inset 0 -1px 0 var(--lw-i-warning); font-weight: 600; }
${l} .lw-item-body { flex: 1; min-height: 0; display: flex; flex-direction: column; }
${l} .lw-item-bar, ${l} .lw-item-foot { display: flex; flex-wrap: wrap; align-items: center; gap: 4px 12px; padding: 6px 10px; }
${l} .lw-item-foot--ecg { max-height: 40%; overflow: auto; flex-shrink: 0; }
${l} .lw-ecg-warning { color: var(--lw-warning); }
${l} .lw-ecg-hidden { display: flex; flex-shrink: 0; gap: 1px; background: #000; }
${l} .lw-ecg-hidden button { flex: 1; min-height: 28px; padding: 4px 10px; border: 0; background: var(--lw-chip); color: var(--lw-chip-ink); font: 600 13px/18px var(--lw-font-ui); text-align: left; cursor: pointer; }
${l} .lw-ecg-scroll, ${l} .lw-pdf-scroll { flex: 1; min-height: 0; overflow: auto; scrollbar-gutter: stable; }
${l} .lw-ecg-scroll:focus-visible, ${l} .lw-pdf-scroll:focus-visible { outline: 2px solid var(--lw-i-accent); outline-offset: -2px; }
${l} .lw-ecg-scroll canvas { position: sticky; top: 0; left: 0; display: block; }
${l} .lw-ecg-names { position: sticky; left: 0; pointer-events: none; }
${l} .lw-ecg-name { position: absolute; left: 10px; right: 4px; transform: translateY(-50%); overflow-wrap: anywhere; color: var(--lw-text-high); font: 600 13px/15px var(--lw-font-ui); }
${l} .lw-ecg-note { display: block; color: var(--lw-text-mid); font-weight: 500; }
${l} .lw-pdf-scroll { padding: 8px 16px; }
${l} .lw-pdf-page { position: relative; margin: 0 auto 12px; background: #fff; }
${l} .lw-pdf-page canvas { width: 100%; height: 100%; display: block; }
${l} .lw-pdf-page > span { position: absolute; inset: 0; display: flex; align-items: center; justify-content: center; color: #1A1A1C; }
${l} .lw-item-body video { flex: 1; min-height: 0; width: 100%; object-fit: contain; }
${l} .lw-item-bar input[type='range'] { flex: 1; min-width: 80px; accent-color: var(--lw-accent); }
`,c="body.leniewer",w=`
${c} .lw-wl { position: relative; display: grid; gap: 0 20px; grid-template: 'list prev' minmax(0, 1fr) 'foot foot' minmax(32px, auto) / minmax(0, 1fr) clamp(400px, 38vw, 960px); height: 100vh; height: 100dvh; padding: 16px 16px 0; background: var(--lw-surface-1); color: var(--lw-text-high); font: 500 14px/20px var(--lw-font-ui); font-variant-numeric: tabular-nums; }
${c} .lw-wl * { min-width: 0; }
${c} .lw-wl-list { grid-area: list; display: flex; flex-direction: column; min-height: 0; overflow-anchor: none; }
${c} .lw-wl-id { font-family: var(--lw-font-id); letter-spacing: .01em; }
${c} .lw-wl-dim, ${c} .lw-wl [data-blank='true'] { color: var(--lw-text-mid); }
${c} .lw-wl-hit { background: none; color: inherit; text-decoration: underline; text-decoration-color: var(--lw-accent); text-decoration-thickness: 2px; text-underline-offset: 3px; }
${c} .lw-wl .lw-link { padding: 2px 0; border: 0; background: none; color: var(--lw-accent); font: 650 14px/20px var(--lw-font-ui); text-decoration: underline; text-underline-offset: 3px; cursor: pointer; }

${c} .lw-wl-bar { display: flex; align-items: center; gap: 12px; height: 44px; flex: none; }
${c} .lw-wl-search { flex: 1; display: flex; align-items: center; gap: 10px; max-width: 440px; height: 44px; margin-left: 14px; padding: 0 12px 0 16px; border-radius: 99px; background: var(--lw-surface-2); box-shadow: inset 0 0 0 1px var(--lw-control); color: var(--lw-text-mid); }
${c} .lw-wl-search:focus-within { box-shadow: inset 0 0 0 2px var(--lw-accent); }
${c} .lw-wl-search input { flex: 1; height: 100%; padding: 0; border: 0; outline: none; background: transparent; color: var(--lw-text-high); font: 500 14px/20px var(--lw-font-ui); text-overflow: ellipsis; }
${c} .lw-wl-acts { display: flex; align-items: center; gap: 2px; margin-left: auto; flex: none; }
${c} .lw-wl-acts .lw-btn { height: 40px; min-width: 40px; border-radius: 12px; color: var(--lw-text-high); }

${c} .lw-wl-head { display: flex; align-items: flex-end; gap: 16px; margin: 20px 0 10px; }
${c} .lw-wl-head h1 { margin: 0; font: 700 34px/40px var(--lw-font-ui); letter-spacing: -.02em; }
${c} .lw-wl-total { display: block; }
${c} .lw-wl-head small { display: block; margin-top: 2px; font: 500 15px/22px var(--lw-font-ui); letter-spacing: 0; color: var(--lw-text-mid); overflow-wrap: anywhere; }
${c} .lw-wl-head small b { color: var(--lw-text-high); font-weight: 650; }
${c} .lw-wl-head small[data-warn='true'] { color: var(--lw-warning); }
${c} .lw-wl-head small .lw-icon { display: inline-block; margin-right: 6px; vertical-align: -3px; }
${c} .lw-wl-head-end { display: flex; align-items: center; gap: 8px; margin-left: auto; flex: none; }
${c} .lw-wl-scan { height: 2px; margin-bottom: 6px; flex: none; }
${c} .lw-seg { display: flex; height: 34px; overflow: hidden; border-radius: 99px; box-shadow: inset 0 0 0 1px var(--lw-control); }
${c} .lw-seg button { display: grid; place-items: center; width: 42px; border: 0; background: none; color: var(--lw-text-mid); cursor: pointer; }
${c} .lw-seg button:hover { color: var(--lw-text-high); }
${c} .lw-seg button[aria-pressed='true'] { background: var(--lw-text-high); color: var(--lw-surface-1); }
${c} .lw-seg button:focus-visible { outline-offset: -4px; }

${c} .lw-wpill { display: inline-flex; align-items: center; gap: 7px; flex: none; height: 34px; padding: 0 14px; border: 0; border-radius: 99px; background: none; color: var(--lw-text-mid); font: 600 13.5px/18px var(--lw-font-ui); white-space: nowrap; cursor: pointer; transition: background var(--lw-motion), color var(--lw-motion); }
${c} .lw-wpill:hover:not(:disabled) { background: var(--lw-surface-3); color: var(--lw-text-high); }
${c} .lw-wpill:disabled { opacity: .5; cursor: not-allowed; }
${c} .lw-wpill[aria-pressed='true'] { background: var(--lw-text-high); color: var(--lw-surface-1); }
${c} .lw-wpill-pair { display: inline-flex; align-items: center; flex: none; }
${c} .lw-wpill-name { max-width: 24ch; overflow: hidden; text-overflow: ellipsis; }
${c} .lw-wl-lists { display: flex; flex-wrap: wrap; align-items: center; gap: 4px; margin-left: -2px; flex: none; }
${c} .lw-wl-undo { display: inline-flex; align-items: center; gap: 8px; height: 34px; padding: 0 8px; color: var(--lw-text-mid); }
${c} .lw-wl-filters { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 4px 12px; margin: 8px 0 10px; flex: none; }
${c} .lw-wl-filters > div { display: flex; align-items: center; gap: 2px; }
${c} .lw-filter { display: inline-flex; align-items: center; gap: 4px; height: 30px; padding: 0 9px; border: 0; border-radius: 99px; background: none; color: var(--lw-text-mid); font: 600 13px/18px var(--lw-font-ui); white-space: nowrap; cursor: pointer; transition: background var(--lw-motion), color var(--lw-motion); }
${c} .lw-filter:hover { color: var(--lw-text-high); background: var(--lw-surface-2); }
${c} .lw-filter[aria-pressed='true'] { color: var(--lw-text-high); background: var(--lw-surface-3); }
${c} .lw-wl-menus { display: flex; flex-wrap: wrap; gap: 8px; margin: 4px 0 12px; flex: none; }
${c} .lw-wl-menus .lw-wpill { max-width: 100%; box-shadow: inset 0 0 0 1px var(--lw-control); color: var(--lw-text-high); }
${c} .lw-wl-menus .lw-wpill > span { overflow: hidden; text-overflow: ellipsis; }
${c} .lw-wl-long-menu { max-height: min(560px, calc(100vh - 60px)); overflow-y: auto; }
${c} .lw-wl-dates { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
${c} .lw-wl-dates label { font: 600 13px/18px var(--lw-font-ui); color: var(--lw-text-mid); }
${c} .lw-wl-dates input { margin-top: 6px; }

${c} .lw-wl-rows { flex: 1; min-height: 0; overflow: auto; overflow-anchor: none; margin: 0 -6px 0 -4px; padding: 4px 6px 8px 4px; outline: none; }
${c} .lw-wl-rows:focus-visible [aria-selected='true'] { outline: 2px solid var(--lw-text-high); outline-offset: 2px; }
${c} .lw-wl-rows[aria-busy='true'] :is(.lw-scard, tbody), ${c} .lw-pv-scroll[aria-busy='true'], ${c} .lw-wl-fold[aria-busy='true'] > :first-child { opacity: .4; }
${c} .lw-scard { display: grid; grid-template-columns: 64px minmax(0, 1.08fr) minmax(0, 1.12fr) 132px; align-items: center; gap: 0 16px; min-height: 80px; padding: 8px 16px 8px 8px; border-radius: 16px; background: var(--lw-surface-2); box-shadow: inset 0 0 0 1px var(--lw-line); cursor: pointer; }
${c} .lw-scard + .lw-scard { margin-top: 6px; }
${c} .lw-scard:hover { background: var(--lw-surface-3); }
${c} .lw-scard[aria-selected='true'] { background: var(--lw-accent-soft); box-shadow: 0 0 0 2px var(--lw-accent); }
${c} .lw-wl-patient { overflow-wrap: anywhere; }
${c} .lw-scard .lw-wl-patient { display: flex; gap: 8px; font: 700 16px/20px var(--lw-font-ui); }
${c} .lw-scard[data-opened='true'] .lw-wl-patient { font-weight: 550; }
${c} .lw-wl-dot { display: block; width: 9px; height: 9px; border-radius: 50%; background: var(--lw-accent); flex: none; }
${c} .lw-scard .lw-wl-dot { margin-top: 6px; }
${c} .lw-scard-line, ${c} .lw-scard-end { font-size: 13px; line-height: 18px; color: var(--lw-text-mid); overflow-wrap: anywhere; }
${c} .lw-scard-line b, ${c} .lw-scard-end b { color: var(--lw-text-high); font-weight: 600; }
${c} .lw-scard-desc { font: 600 14.5px/19px var(--lw-font-ui); overflow-wrap: anywhere; }
${c} .lw-scard-end { text-align: right; }
${c} .lw-scard-seen { display: flex; align-items: center; justify-content: flex-end; gap: 4px; }
${c} .lw-scard-more { display: none; }
${c} .lw-wl-mods { display: inline-flex; flex-wrap: wrap; gap: 3px 4px; vertical-align: middle; }
${c} .lw-wl-mod { padding: 0 6px; border-radius: 5px; background: var(--lw-surface-3); font: 600 12px/18px var(--lw-font-id); color: var(--lw-text-high); white-space: nowrap; }
${c} [aria-selected='true'] .lw-wl-mod, ${c} .lw-scard:hover .lw-wl-mod { background: var(--lw-surface-1); }
${c} .lw-wl-more { font: 600 12px/18px var(--lw-font-id); color: var(--lw-text-mid); }
${c} [data-wide='true'] .lw-scard { grid-template-columns: 64px minmax(0, 1.05fr) minmax(0, 1.1fr) minmax(0, .6fr) 132px; }
${c} [data-wide='true'] .lw-scard-more { display: block; }
${c} [data-wide='true'] .lw-scard-acc { display: none; }
${c} [data-narrow='true'] .lw-scard { grid-template-columns: 64px minmax(0, 1.15fr) minmax(0, 1fr) 128px; gap: 0 14px; }
${c} [data-narrow='true'] :is(.lw-wl-wide) { display: none; }

${c} .lw-thumb { position: relative; display: grid; place-content: center; justify-items: center; gap: 3px; width: 64px; height: 64px; overflow: hidden; border-radius: 9px; background: #000; color: var(--lw-i-mid); font: 600 12px/14px var(--lw-font-ui); text-align: center; }
${c} .lw-thumb img { width: 64px; height: 64px; object-fit: contain; animation: lw-fade var(--lw-motion); }
${c} .lw-thumb[data-kind='none'] { background: var(--lw-surface-3); color: var(--lw-text-high); }
${c} .lw-thumb[data-kind='failed'] { box-shadow: inset 0 0 0 1px var(--lw-i-warning); color: var(--lw-i-warning); font: 500 11px/13px var(--lw-font-ui); }
${c} .lw-thumb-letters { font: 600 13px/16px var(--lw-font-id); }
${c} .lw-thumb .lw-scan { position: absolute; left: 0; right: 0; bottom: 8px; }

${c} .lw-wl[data-view='compact'] { grid-template-columns: minmax(0, 1fr) 340px; }
${c} .lw-wl[data-view='compact'] .lw-wl-rows { margin: 0; padding: 0; border-radius: 16px; background: var(--lw-surface-2); box-shadow: inset 0 0 0 1px var(--lw-line); }
${c} .lw-wl-table { width: 100%; table-layout: fixed; border-collapse: collapse; font-size: 13px; line-height: 17px; }
${c} .lw-wl-table th { position: sticky; top: 0; z-index: 1; padding: 9px 8px; background: var(--lw-surface-2); box-shadow: inset 0 -1px 0 var(--lw-line); color: var(--lw-text-mid); font: 600 12px/16px var(--lw-font-ui); text-align: left; }
${c} .lw-wl-table td { height: 36px; padding: 6px 8px; border-top: 1px solid var(--lw-line); vertical-align: top; overflow-wrap: anywhere; }
${c} .lw-wl-table .lw-wl-dot { margin-top: 4px; }
${c} .lw-wl-table tbody tr { cursor: pointer; }
${c} .lw-wl-table tbody tr:hover { background: var(--lw-surface-3); }
${c} .lw-wl-table tbody tr[aria-selected='true'] { background: var(--lw-accent-soft); outline: 2px solid var(--lw-accent); outline-offset: -2px; }
${c} .lw-wl-table tr[data-opened='false'] .lw-wl-patient { font-weight: 700; }
${c} .lw-wl-sort { display: inline-flex; align-items: center; gap: 4px; padding: 0; border: 0; background: none; color: inherit; font: inherit; cursor: pointer; }
${c} .lw-wl-sort:hover, ${c} th[aria-sort] .lw-wl-sort { color: var(--lw-text-high); }
${c} .lw-col-dot { width: 28px; }
${c} .lw-col-patient { width: 16%; }
${c} .lw-col-id { width: 98px; }
${c} .lw-col-born { width: 106px; }
${c} .lw-col-date { width: 106px; }
${c} .lw-col-mod { width: 82px; }
${c} .lw-col-ref { width: 86px; }
${c} .lw-col-num { width: 58px; text-align: right !important; }

${c} .lw-wl-preview { grid-area: prev; position: relative; display: flex; flex-direction: column; min-height: 0; margin-bottom: 2px; overflow: hidden; border-radius: 18px; background: var(--lw-surface-2); box-shadow: inset 0 0 0 1px var(--lw-line); }
${c} .lw-pv-scroll { flex: 1; min-height: 0; display: flex; flex-direction: column; overflow: auto; }
${c} .lw-pv-picture { flex: none; display: flex; flex-direction: column; height: 46vh; min-height: 200px; background: #000; color: var(--lw-i-mid); }
${c} .lw-pv-cap { display: flex; align-items: center; gap: 8px; flex: none; min-height: 34px; padding: 4px 16px; font: 500 12.5px/16px var(--lw-font-ui); }
${c} .lw-pv-cap b { color: var(--lw-i-text); font-weight: 650; }
${c} .lw-pv-cap > span:first-of-type { flex: none; }
${c} .lw-pv-series { margin-left: auto; text-align: right; overflow-wrap: anywhere; }
${c} .lw-pv-picture img { flex: 1; min-height: 0; width: 100%; padding-bottom: 10px; object-fit: contain; animation: lw-fade var(--lw-motion); }
${c} .lw-pv-say { flex: 1; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 8px; padding: 0 24px 24px; text-align: center; }
${c} .lw-pv-say strong { color: var(--lw-i-text); font: 650 16px/22px var(--lw-font-ui); }
${c} .lw-pv-say .lw-scan { width: 160px; }
${c} .lw-pv-who { flex: none; padding: 16px 20px 12px; user-select: text; }
${c} .lw-wl-preview-name { margin: 0 0 3px; font: 700 25px/30px var(--lw-font-ui); letter-spacing: -.015em; overflow-wrap: anywhere; }
${c} .lw-pv-line { font-size: 14px; line-height: 20px; color: var(--lw-text-mid); overflow-wrap: anywhere; }
${c} .lw-pv-line b { color: var(--lw-text-high); font-weight: 600; }
${c} .lw-pv-ids { display: flex; flex-wrap: wrap; gap: 0 14px; }
${c} .lw-pv-study { display: flex; flex-wrap: wrap; align-items: center; gap: 4px 8px; margin: 8px 0 2px; font: 600 14.5px/19px var(--lw-font-ui); overflow-wrap: anywhere; }
${c} .lw-pv-more { padding: 2px 20px 14px; border-top: 1px solid var(--lw-line); }
${c} .lw-pv-more h3 { margin: 12px 0 7px; font: 650 13px/18px var(--lw-font-ui); }
${c} .lw-pv-more h3 span { color: var(--lw-text-mid); font-weight: 500; }
${c} .lw-pv-note { color: var(--lw-text-mid); }
${c} .lw-pv-nothing { margin: auto; padding: 32px; text-align: center; }
${c} .lw-pv-films { display: grid; grid-template-columns: repeat(auto-fill, minmax(148px, 1fr)); gap: 8px; }
${c} .lw-pv-film { display: grid; grid-template-columns: 48px minmax(0, 1fr); align-items: center; gap: 9px; padding: 5px; border: 0; border-radius: 11px; background: var(--lw-surface-1); color: var(--lw-text-high); font: 600 12.5px/16px var(--lw-font-ui); text-align: left; overflow-wrap: anywhere; cursor: pointer; }
${c} .lw-pv-film:hover { background: var(--lw-surface-3); }
${c} .lw-pv-film[aria-pressed='true'] { box-shadow: 0 0 0 2px var(--lw-control); }
${c} .lw-pv-film small { display: block; font: 500 12px/16px var(--lw-font-id); color: var(--lw-text-mid); }
${c} .lw-pv-film :is(.lw-thumb, img) { width: 48px; height: 48px; border-radius: 7px; }
${c} .lw-pv-film .lw-thumb[data-kind='failed'] span { display: none; }
${c} .lw-wl-priors { margin: 0; padding: 0; list-style: none; }
${c} .lw-wl-priors label { display: grid; grid-template-columns: 18px minmax(0, 1fr) auto; align-items: start; gap: 2px 10px; margin-bottom: 6px; padding: 8px 10px; border-radius: 11px; background: var(--lw-surface-1); cursor: pointer; }
${c} .lw-wl-priors label:hover { background: var(--lw-surface-3); }
${c} .lw-wl-priors input { appearance: none; display: grid; place-content: center; width: 18px; height: 18px; margin: 1px 0 0; border: 1.5px solid var(--lw-control); border-radius: 5px; background: none; cursor: pointer; }
${c} .lw-wl-priors input:checked { border-color: var(--lw-accent); background: var(--lw-accent); }
${c} .lw-wl-priors input:checked::after { content: ''; width: 9px; height: 5px; margin-top: -3px; border: solid var(--lw-accent-ink); border-width: 0 0 2px 2px; transform: rotate(-45deg); }
${c} .lw-wl-prior-study { overflow-wrap: anywhere; }
${c} .lw-wl-prior-study b { font-weight: 600; }
${c} .lw-wl-priors .lw-rel { display: inline-flex; align-items: center; gap: 5px; font: 650 13px/20px var(--lw-font-ui); }
${c} .lw-wl-priors .lw-match-note { grid-column: 2 / -1; padding: 0; font-size: 12.5px; line-height: 17px; }
${c} .lw-pv-go { display: flex; align-items: center; gap: 14px; flex: none; padding: 12px 20px 14px; border-top: 1px solid var(--lw-line); }
${c} .lw-pv-hint { font-size: 13px; line-height: 17px; color: var(--lw-text-mid); }
${c} .lw-pv-open { display: inline-flex; align-items: center; justify-content: center; gap: 10px; flex: none; min-height: 46px; max-width: 100%; padding: 6px 20px; border: 0; border-radius: 99px; background: var(--lw-accent); color: var(--lw-accent-ink); font: 700 15px/20px var(--lw-font-ui); text-align: left; cursor: pointer; }
${c} .lw-pv-open:hover:not(:disabled) { background: color-mix(in srgb, var(--lw-accent) 88%, white); }
${c} .lw-pv-open:disabled { opacity: .55; cursor: default; }
${c} .lw-wl[data-view='compact'] .lw-pv-go { flex-wrap: wrap; }
${c} .lw-wl[data-view='compact'] .lw-pv-picture { height: 34vh; }
${c} .lw-wl[data-view='compact'] .lw-wl-priors label { grid-template-columns: 18px minmax(0, 1fr); }
${c} .lw-wl[data-view='compact'] .lw-wl-priors .lw-rel { grid-column: 2; }
${c} .lw-pv-close { position: absolute; top: 1px; right: 4px; z-index: 2; color: var(--lw-i-text); }
${c} .lw-wl-preview[data-over='true'] { position: absolute; top: 16px; right: 16px; bottom: 34px; z-index: 5; width: 400px; box-shadow: inset 0 0 0 1px var(--lw-line), 0 14px 48px rgb(0 0 0 / .55); }
${c} .lw-wl-preview[data-over='true'] .lw-pv-cap { padding-right: 44px; }
${c} .lw-wl-fold { display: flex; align-items: center; gap: 12px; flex: none; min-height: 64px; margin-top: 8px; padding: 8px 10px 8px 16px; border-radius: 16px; background: var(--lw-surface-2); box-shadow: inset 0 0 0 1px var(--lw-line); }
${c} .lw-wl-fold > :first-child { flex: 1; display: flex; flex-direction: column; overflow-wrap: anywhere; }
${c} .lw-wl-fold > :first-child span { font-size: 13px; line-height: 18px; color: var(--lw-text-mid); }

${c} .lw-wl-foot { grid-area: foot; display: flex; align-items: center; gap: 18px; font-size: 12.5px; color: var(--lw-text-mid); white-space: nowrap; }
${c} .lw-wl-reg { flex: none; color: var(--lw-warning); font-weight: 650; }
${c} .lw-wl-source { overflow: hidden; text-overflow: ellipsis; }
${c} .lw-wl-keys { margin-left: auto; flex: none; }
${c} .lw-wl-keys .lw-kbd { margin: 0 3px 0 8px; border-color: var(--lw-control); }
${c} .lw-wl-point { position: fixed; width: 1px; height: 1px; pointer-events: none; }

${c} .lw-local-status { display: flex; align-items: center; gap: 10px; margin-bottom: 8px; color: var(--lw-text-mid); flex: none; }
${c} .lw-local-status .lw-scan { width: 120px; }
${c} .lw-local-status--error { color: var(--lw-warning); }
${c} .lw-drop { position: fixed; inset: 16px 16px 40px; z-index: 901; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 8px; border: 2px dashed var(--lw-accent); border-radius: 18px; background: color-mix(in srgb, var(--lw-surface-1) 92%, transparent); color: var(--lw-text-mid); text-align: center; pointer-events: none; }
${c} .lw-drop .lw-icon, ${c} .lw-wl-first .lw-icon { color: var(--lw-accent); }
${c} :is(.lw-drop, .lw-wl-first) strong { color: var(--lw-text-high); font: 700 20px/26px var(--lw-font-ui); }
${c} .lw-wl-first { display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 8px; flex: 0 1 420px; padding: 24px; border: 2px dashed var(--lw-control); border-radius: 18px; color: var(--lw-text-mid); text-align: center; }
${c} .lw-wl-first > div { display: flex; flex-wrap: wrap; justify-content: center; gap: 8px; margin-top: 12px; }
${c} .lw-wl :is([hidden]) { display: none; }
@media (hover: none) { ${c} .lw-wl-no-touch { display: none; } }
@media (max-width: 1339px) { ${c} .lw-wl[data-view='compact'] { grid-template: 'list' minmax(0, 1fr) 'foot' 32px / minmax(0, 1fr); } }
/* Little height, as at 200% zoom: the head scrolls away */
@media (max-height: 599px) { ${c} .lw-wl-list { overflow: auto; margin: 0 -6px; padding: 0 6px; } ${c} .lw-wl-rows { flex: none; height: calc(100dvh - 56px); } ${c} .lw-wl-head { margin: 10px 0 6px; } }
@media (max-height: 799px) { ${c} .lw-pv-picture { height: 34vh; } }

/* The list alone; the preview is a page of its own */
${c} .lw-wl[data-paged='true'] { grid-template: 'list' minmax(0, 1fr) 'foot' minmax(36px, auto) / minmax(0, 1fr); }
${c} .lw-wl[data-paged='true'] .lw-wl-preview { grid-area: list; z-index: 1; margin: -8px -8px 0; }
${c} .lw-wl[data-paged='true'] .lw-wl-list[hidden] { display: flex; visibility: hidden; }
${c} .lw-wl[data-paged='true'] .lw-pv-picture { height: 38vh; }
${c} .lw-wl[data-paged='true'] .lw-pv-hint:has(kbd) { display: none; }
${c} .lw-wl[data-paged='true'] .lw-pv-go { flex-wrap: wrap; }
${c} .lw-wl[data-paged='true'] .lw-pv-open { flex: 1; min-height: 50px; }
${c} .lw-wl[data-paged='true'] :is(.lw-wl-keys, .lw-wl-search kbd) { display: none; }
${c} .lw-wl[data-paged='true'] :is(.lw-wl-acts .lw-btn, .lw-wl-menus .lw-wpill, .lw-wl-head-end .lw-wpill) { height: 44px; min-width: 44px; justify-content: center; }
${c} .lw-pv-back { display: flex; align-items: center; gap: 6px; flex: none; height: 44px; padding: 0 14px; border: 0; background: none; color: var(--lw-text-high); font: 600 15px/20px var(--lw-font-ui); cursor: pointer; }
@media (max-width: 599px) {
  ${c} .lw-wl { padding: 12px 12px 0; }
  ${c} .lw-wl-bar { flex-wrap: wrap; height: auto; }
  ${c} .lw-wl-search { order: 3; flex: 1 0 100%; max-width: none; height: 48px; margin: 0; }
  ${c} .lw-wl-search input { font-size: 16px; }
  ${c} .lw-wl-head { margin: 16px 0 8px; }
  ${c} .lw-wl-head h1 { font-size: 30px; line-height: 36px; }
  ${c} .lw-wl-menus { gap: 6px; }
  ${c} .lw-wl-menus .lw-wpill { gap: 4px; padding: 0 10px; font-size: 13px; }
  ${c} [data-narrow='true'] .lw-scard { grid-template-columns: 64px minmax(0, 1fr); align-items: start; padding: 11px; }
  ${c} .lw-scard > .lw-thumb { grid-row: 1 / span 3; }
  ${c} .lw-scard > :not(.lw-thumb) { grid-column: 2; }
  ${c} .lw-scard-study { margin-top: 6px; }
  ${c} .lw-scard-end { display: flex; flex-wrap: wrap; gap: 0 10px; margin-top: 3px; text-align: left; white-space: normal; }
  ${c} :is(.lw-scard-acc, .lw-scard-count) { display: none; }
  ${c} .lw-wl-priors label { grid-template-columns: 20px minmax(0, 1fr); }
  ${c} .lw-wl-priors .lw-rel { grid-column: 2; }
  ${c} .lw-pv-films { grid-template-columns: 1fr 1fr; }
  ${c} .lw-wl-foot { justify-content: center; padding: 5px 0; line-height: 17px; }
  ${c} .lw-wl-reg { flex: 0 1 auto; white-space: normal; text-align: center; }
  ${c} .lw-wl-source { display: none; }
}
`;var x=r(64683);let u="leniewer",g="leniewer-look",f="leniewer.theme";function m(e,t){return`${e} {
${Object.entries(t).map(([e,t])=>`  ${e}: ${t};`).join("\n")}
}`}let h=e=>({...(0,i.yf)(e),...(0,i.$r)(e)}),v=`body.${u}`,b=new Set;function y(){let e=document.body.dataset.lwTheme;return e&&i.D7.includes(e)?e:"tide"}function $(e){let t=(0,i.Ms)(e);if(t){document.body.dataset.lwTheme=t;try{window.localStorage.setItem(f,t)}catch{}b.forEach(e=>e(t))}}function k(e){return b.add(e),()=>b.delete(e)}function M(e){if(document.body.classList.add(u),document.body.dataset.lwTheme=function(){try{return(0,i.Ms)(window.localStorage.getItem(f))??null}catch{return null}}()??(0,i.Ms)(e)??"tide",!document.getElementById(g)){let e=document.createElement("style");e.id=g,e.textContent=`${[m(v,{...h(i.LH.tide),...(0,i.Q5)("tide"),"color-scheme":"dark"}),m(`${v}[data-lw-theme='tide'][data-lw-screen='worklist']`,h(i.pr)),m(`${v}[data-lw-theme='studio']`,{...h(i.LH.studio),...(0,i.Q5)("studio"),"color-scheme":"light"}),...i.D7.map(e=>{let t={...i.dn,accent:i.uZ.accent[e]};return m(`${v}[data-lw-theme='${e}'] [data-cy='viewport-pane'], ${v}[data-lw-theme='${e}'] .lw-on-black`,{...h(t),"color-scheme":"dark"})})].join("\n")}
${n}
${p}
${w}`,document.head.appendChild(e)}document.title="Leniewer",(0,x.J)()}function E(){return document.body.dataset.lwScreen="worklist",()=>void delete document.body.dataset.lwScreen}},63750(e,t,r){r.d(t,{$r:()=>v,D7:()=>i,G8:()=>g,LH:()=>o,Ms:()=>l,Q5:()=>h,UD:()=>a,YX:()=>w,dn:()=>p,hR:()=>c,pr:()=>d,uZ:()=>s,yf:()=>m});let i=["tide","studio"],a={tide:{label:"Tide",hint:"Dark panels, for reading"},studio:{label:"Studio",hint:"Light panels, for bright offices"}},n={reading:"tide",clinic:"tide",daylight:"studio"},l=e=>i.includes(e)?e:n[String(e)],o={tide:{surface1:"#131718",surface2:"#1C2122",surface3:"#282E2F",line:"rgb(230 240 240 / .10)",lineSolid:"#2A3031",control:"#7C8889",textHigh:"#EEF1F1",textMid:"#A9B2B3",accent:"#8FF0D2",accentInk:"#06302B",critical:"#FFA08A",warning:"#FFC46B",ok:"#8FF0D2",prior:"#AFC8FF"},studio:{surface1:"#F3F5F8",surface2:"#FFFFFF",surface3:"#E5E8EE",line:"rgb(16 20 40 / .12)",lineSolid:"#D8DBE1",control:"#737A8C",textHigh:"#11131A",textMid:"#4F5464",accent:"#2743F5",accentInk:"#FFFFFF",critical:"#B3202C",warning:"#7A4A00",ok:"#0A6B42",prior:"#4B3F8F"}},d={...o.tide,surface1:"#0A2329",surface2:"#0F3038",surface3:"#1B4852",line:"rgb(190 240 232 / .12)",lineSolid:"#1F3C40",control:"#7FA5A6",textHigh:"#F0FAF7",textMid:"#A4C6C4",critical:"#FFB3A1",prior:"#BDD1FF"},s={text:"#EEF1F1",textMid:"#B9C1C2",tagGround:"#0B0D0E",edge:"#2A3031",prior:"#AFC8FF",warning:"#FFC46B",finding:"#FFD166",keyImage:"#FFFFFF",railTrack:"#5F6869",railLoaded:"#C2CACB",accent:{tide:"#8FF0D2",studio:"#8FA3FF"}},p={...o.tide,textHigh:s.text,textMid:s.textMid},c={axial:"#8FF0D2",coronal:"#AFC8FF",sagittal:"#FFB3DC"},w={measurement:s.finding,selected:"#FFFFFF"},x="'Segoe UI', 'Yu Gothic UI', 'Microsoft YaHei', 'Malgun Gothic', 'Noto Sans', system-ui, sans-serif",u={tide:`'Manrope Variable', ${x}`,studio:`'Onest Variable', ${x}`},g=`'Atkinson Hyperlegible Next', ${x}`;function f(e){let t=parseInt(e.slice(1),16),r=(t>>16&255)/255,i=(t>>8&255)/255,a=(255&t)/255,n=Math.max(r,i,a),l=Math.min(r,i,a),o=(n+l)/2,d=0,s=0;if(n!==l){let e=n-l;s=o>.5?e/(2-n-l):e/(n+l),d=(n===r?(i-a)/e+6*(i<a):n===i?(a-r)/e+2:(r-i)/e+4)*60}let p=e=>Math.round(10*e)/10;return`${p(d)} ${p(100*s)}% ${p(100*o)}%`}function m(e){return{"--lw-surface-1":e.surface1,"--lw-surface-2":e.surface2,"--lw-surface-3":e.surface3,"--lw-line":e.line,"--lw-control":e.control,"--lw-text-high":e.textHigh,"--lw-text-mid":e.textMid,"--lw-accent":e.accent,"--lw-accent-ink":e.accentInk,"--lw-accent-soft":`color-mix(in srgb, ${e.accent} 14%, ${e.surface2})`,"--lw-critical":e.critical,"--lw-warning":e.warning,"--lw-ok":e.ok,"--lw-prior":e.prior}}function h(e){return{"--lw-font-ui":u[e],"--lw-font-id":g,"--lw-radius":"11px","--lw-radius-lg":"14px","--lw-radius-card":"18px","--lw-motion":"140ms ease-out","--lw-chip":"#FFC46B","--lw-chip-ink":"#2A1800","--lw-i-accent":s.accent[e],"--lw-i-text":s.text,"--lw-i-mid":s.textMid,"--lw-i-tag":s.tagGround,"--lw-i-edge":s.edge,"--lw-i-prior":s.prior,"--lw-i-warning":s.warning,"--lw-i-finding":s.finding,"--lw-i-key":s.keyImage,"--lw-i-track":s.railTrack,"--lw-i-loaded":s.railLoaded}}function v(e){return{"--highlight":f(e.accent),"--neutral":f(e.textMid),"--neutral-light":f(e.textHigh),"--neutral-dark":f(e.surface3),"--background":f(e.surface1),"--foreground":f(e.textHigh),"--card":f(e.surface2),"--card-foreground":f(e.textHigh),"--popover":f(e.surface3),"--popover-foreground":f(e.textHigh),"--primary":f(e.accent),"--primary-foreground":f(e.accentInk),"--secondary":f(e.surface3),"--secondary-foreground":f(e.textHigh),"--muted":f(e.surface3),"--muted-foreground":f(e.textMid),"--accent":f(e.surface3),"--accent-foreground":f(e.textHigh),"--destructive":f(e.critical),"--destructive-foreground":f(e.surface1),"--border":f(e.lineSolid),"--input":f(e.lineSolid),"--ring":f(e.accent),"--radius":"0.6875rem"}}},67179(e,t,r){r.d(t,{Dp:()=>ee,E4:()=>a,F5:()=>Z,H2:()=>q,J3:()=>h,M$:()=>J,Nl:()=>R,Od:()=>Q,Ov:()=>V,QC:()=>m,Rk:()=>es,S8:()=>ed,UF:()=>W,Wo:()=>b,Wq:()=>ec,cy:()=>ew,en:()=>em,i$:()=>er,iY:()=>z,id:()=>eg,kR:()=>eo,kz:()=>i,le:()=>eh,p_:()=>eb,uV:()=>B,vp:()=>et,w4:()=>j,xr:()=>ei,zX:()=>ea});let i={current:"Current",prior:"Prior",newer:"Newer","same-day":"Same day",undated:"Order not known",unconfirmed:"Patient not confirmed",different:"Different patient",unknown:"Not the current study"},a=e=>"unconfirmed"===e||"different"===e,n=new Set("UNKNOWN UNIDENTIFIED ANON ANONYMOUS NONE NA NULL TEST TEMP 123456".split(" ")),l=new Set(["PATIENT","NAME","NO","MALE","FEMALE"]),o=e=>String((Array.isArray(e)?e[0]:e)??"").trim(),d=e=>{let t=e.normalize("NFKC").toUpperCase().replace(/[^\p{L}\p{M}\p{N}\p{Co}]/gu,"");return!t||"0"===t||n.has(t)||/^(.)\1+$/u.test(t)},s=new Set(["19000101","00010101","11111111"]),p=["Alphabetic","Ideographic","Phonetic"];function c(e){let t=Array.isArray(e)?e[0]:e;if(null==t)return["","",""];if("string"==typeof t||t instanceof String){let e=String(t).split("=");return p.map((t,r)=>e[r]??"")}return p.map(e=>o(t[e]))}let w=e=>e.normalize("NFKC").toUpperCase().normalize("NFD").replace(/(\p{Script=Latin})\p{M}+/gu,"$1").replace(/[ŁØĐ]/g,e=>({Ł:"L",Ø:"O",Đ:"D"})[e]).normalize("NFC"),x=e=>e.replace(/[^\p{L}\p{M}\p{N}\p{Co}\uFFFD?]/gu,""),u=/[?\uFFFD]/,g=e=>/[\p{L}\p{N}\p{Co}]/u.test(e);function f(e){let t=w(e);if(function(e){if(!g(e)||/UNKNOWN|UNIDENTIFIED|ANONYMOUS/.test(e))return!0;let t=e.split("^").slice(0,3).flatMap(e=>e.split(/[\s,._-]+/)).map(x).filter(Boolean);return!!(2===t.length&&t.includes("DOE")&&(t.includes("JOHN")||t.includes("JANE")))||t.length>0&&t.every(e=>l.has(e)||d(e))}(t))return;let[r="",i="",a="",,n=""]=t.split("^").map(x);return r||i||a?{family:r,given:i,middle:a,suffix:n}:void 0}function m(e){let t=c(e);return v(t.find(g)??t.find(e=>x(e)))}let h=e=>c(e).map(v).filter(t=>t&&g(t)&&t!==m(e));function v(e){if(!e)return"";let[t,...r]=e.split("^").map(e=>e.trim());return[t,r.filter(Boolean).join(" ")].filter(Boolean).join(", ")}let b="No name";function y(e){let t=/^(\d{4})[.-]?(\d{2})[.-]?(\d{2})$/.exec(o(e));if(!t)return"";let r=new Date(Date.UTC(+t[1],t[2]-1,+t[3]));return r.setUTCFullYear(+t[1]),r.getUTCMonth()===t[2]-1&&r.getUTCDate()===+t[3]?t[1]+t[2]+t[3]:""}function $(e){let t=/^(\d{2})(?::?(\d{2})(?::?(\d{2})(?:\.(\d{1,6}))?)?)?$/.exec(o(e));return!t||+t[1]>23||+(t[2]??0)>59||+(t[3]??0)>60?"":t.slice(1).join("")}function k(e){let t=y(e.birthDate),r=y(e.date);return s.has(t)||r&&t>r?"":t}let M={is:"agrees",reasons:[]},E=(...e)=>({is:"contradicts",reasons:e}),S=(...e)=>({is:"unchecked",reasons:e}),I=(e,t,r)=>`${e} missing in ${t&&r?"both studies":"one study"}`,D=e=>o(e.issuer).toUpperCase(),C=[""," in ideographic characters"," in phonetic characters"];function L(e,t){let r,[i,a]=[c(e.name),c(t.name)],n=i.map((e,t)=>[f(e),f(a[t])]),l=i.findIndex((e,t)=>{let[r,i]=[e,a[t]].map(e=>w(e).split("^").map(x).join("^").replace(/\^+$/,""));return!!r&&!!i&&r!==i&&(!!u.test(r)||!!u.test(i))}),o=n.findIndex(([e,t])=>e&&t&&["family","given"].some(r=>{let i,a;return e[r]!==t[r]&&(i=e[r],!u.test(i))&&(a=t[r],!u.test(a))}));if(o>=0)return{...E(`different name${C[o]}`),group:o};if(l>=0)return{...S(`unreadable character in the name${C[l]}`),group:l};if(!n.filter(e=>!!e[0]&&!!e[1]).length){let e=[i,a].map(e=>!e.some(x));return e[0]||e[1]?S(I("name",e[0],e[1])):S([0,1].every(e=>n.some(t=>t[e]))?"names in different scripts":"placeholder name")}let d=[];return n.forEach(([e,t],i)=>{if(!e||!t)return;let a=[...e.middle&&t.middle&&e.middle!==t.middle?["different middle name"]:[],...e.suffix!==t.suffix?["different name suffix"]:[]].filter(e=>!d.includes(e));a.length&&(r??=i),d.push(...a)}),d.length?{...S(...d),group:r}:M}let A=e=>Date.UTC(+e.slice(0,4),e.slice(4,6)-1,+e.slice(6,8)),T=(e,t)=>`${e} ${t}${1===e?"":"s"}`;function N(e,t){let r=Math.round((A(t)-A(e))/864e5);if(r<60)return T(r,"day");let[i,a,n]=[e,t].map(e=>[+e.slice(0,4),+e.slice(4,6),+e.slice(6,8)]).reduce((e,t)=>t.map((t,r)=>t-e[r])),l=12*i+a-(n<0);return l<24?`${l} mo`:`${Math.floor(l/12)} y`}let U=e=>3600*e.slice(0,2)+60*(e.slice(2,4)||0)+ +(e.slice(4,6)||0);function F(e,t){let r=U(t)-U(e);return r>=3600?`${Math.floor(r/3600)} h`:r>=60?`${Math.floor(r/60)} min`:"under 1 min"}function O(e,t,r){let i=t.sent??t,a=void 0===r?"":c(i.name)[r],n=(e,t,r)=>o(r)&&o(t).toUpperCase()!==o(r).toUpperCase()?[`${e} ${o(r)}`]:[];return{name:x(a)&&v(a)||m(i.name),birthDate:o(i.birthDate)||void 0,also:[...o(t.mrn)&&o(e.mrn)!==o(t.mrn)?[`ID ${o(t.mrn)}`]:[],...o(e.issuer)?n("ID issuer",e.issuer,t.issuer):[],...o(e.sex)?n("sex",e.sex,t.sex):[]]}}function P(e,t){let[r,i,a]=[function(e,t){let[r,i]=[o(e.mrn),o(t.mrn)];if(!r||!i)return S(I("patient ID",!r,!i));if(d(r)||d(i))return S("placeholder ID");let[a,n]=[D(e),D(t)],l=[...r.toUpperCase()!==i.toUpperCase()?["different ID"]:[],...a&&n&&a!==n?["different ID issuer"]:[]];return l.length?E(...l):r===i?M:S("ID differs in upper and lower case")}(e,t),L(e,t),function(e,t){let[r,i]=[k(e),k(t)];if(r&&i)return r===i?M:E("different birth date");let a=[!!o(e.birthDate),!!o(t.birthDate)];return a[0]&&!r||a[1]&&!i?S("placeholder or impossible birth date"):S(I("birth date",!r,!i))}(e,t)],[n,l]=[e,t].map(e=>o(e.sex).toUpperCase()),s=[r,i,a];return{id:r,name:i,born:a,all:s,sexDiffers:"M"===n&&"F"===l||"F"===n&&"M"===l,contradictions:s.filter(e=>"contradicts"===e.is).length}}function R(e,t){let{id:r,name:i,born:a,all:n,sexDiffers:l,contradictions:o}=P(e,t),d=[...n.flatMap(e=>e.reasons),...l?["different sex"]:[]],s=O(e,t,i.group);if(o>=2)return{relation:"different",reasons:d,who:s};let p=!k(e)&&!k(t),c=D(e)===D(t),w="agrees"===a.is||p&&c;return"agrees"===r.is&&"agrees"===i.is&&!l&&w?{...function(e,t){let[r,i]=[y(e.date),y(t.date)];if(!r||!i)return{relation:"undated"};if(r!==i)return i<r?{relation:"prior",gap:`${N(i,r)} earlier`}:{relation:"newer",gap:`${N(r,i)} later`};let[a,n]=[$(e.time),$(t.time)],l=Math.min(a.length,n.length),[o,d]=[a.slice(0,l),n.slice(0,l)];return o===d?{relation:"same-day"}:d<o?{relation:"prior",gap:`same day, ${F(d,o)} earlier`}:{relation:"newer",gap:`same day, ${F(o,d)} later`}}(e,t),reasons:[],note:p?"No birth date to check":void 0}:(p&&!c&&"agrees"===r.is&&d.push("ID issuer missing in one study"),{relation:"unconfirmed",reasons:d,who:s})}let z=(e,t)=>!a(R(e,t).relation),j=e=>[i[e.relation],e.gap].filter(Boolean).join(" \xb7 "),B=e=>a(e.relation)?`Check before comparing: ${e.reasons.join(", ")}`:e.note;function W(e,t){if(!a(e.relation)||!e.who)return"";let{name:r,birthDate:i,also:n,inCurrent:l}=e.who,o=[r||b,i&&t(i),...n].filter(Boolean).join(", ");return l?`the current study also holds ${o}`:o}let V=e=>({mrn:e?.PatientID,issuer:e?.IssuerOfPatientID,name:e?.PatientName,birthDate:e?.PatientBirthDate,sex:e?.PatientSex,date:e?.StudyDate,time:e?.StudyTime}),H=["mrn","issuer","name","birthDate","sex","date","time"],G=(e,t)=>"name"===e?c(t).some(x):""!==o(t),_=(e,t)=>"mrn"===e?!d(o(t.mrn)):"name"===e?c(t.name).some(f):"birthDate"===e?!!k(t):G(e,t[e]),q=e=>Array.isArray(e?.series)?e.series.map(e=>e?.instances?.[0]).filter(Boolean).sort((e,t)=>((e,t)=>{let[r,i]=[e,t].map(e=>null==e||""===e?1/0:Number(e));return r<i?-1:+(r>i)})(e.SeriesNumber,t.SeriesNumber)):e?[e]:[];function X(e){let t=q(e),r=t.map(V),i={};for(let e of H)i[e]=(r.find(t=>_(e,t))??r.find(t=>G(e,t[e])))?.[e];return r.map((e,r)=>{let a={...i,sent:e};for(let t of H)_(t,e)&&(a[t]=e[t]);return{seriesUid:t[r].SeriesInstanceUID,record:a}})}function J(e){let t=new Map;for(let{record:r}of X(e)){let e=JSON.stringify(H.map(e=>"name"===e?c(r.name):o(r[e])));t.has(e)||t.set(e,r)}return[...t.values()]}function Y(e,t){let{contradictions:r,sexDiffers:i}=P(e,t);return r>=2?"people":r||i?"details":void 0}function K(e,t){for(let[r,i]of e.entries()){let a=e.slice(r+1).find(e=>Y(i,e)===t);if(a)return[i,a]}}let Z=(e,t)=>"people"===Y(e,t),Q=e=>!!K(e,"people"),ee=e=>!Q(e)&&!!K(e,"details"),et=(e,t)=>X(e).find(e=>e.seriesUid===t)?.record;function er(e){let t=new Map,r=[];for(let{seriesUid:i,record:a}of X(e)){let e=r.find(e=>Y(e,a));e?i&&t.set(i,R(e,a)):r.push(a)}return t}function ei(e){let t=X(e).map(e=>e.record),r=[];for(let e of t)r.every(t=>Z(t,e))&&r.push(e);return r.length>1?r.map(e=>e.sent):K(t,"people")?.map(e=>e.sent)??r.slice(0,1)}function ea(e,t){let r=J(e);if(!ee(r))return{twoPeople:Q(r),versions:[]};let i=r.flatMap((e,t)=>{let i=r.slice(0,t).find(t=>Y(t,e));return i?[{against:i,r:e}]:[]}),a=i.some(({against:e,r:t})=>"contradicts"===L(e,t).is&&en(e)===en(t)),n=i.map(({against:e,r})=>`${(function(e,t){let{all:r,sexDiffers:i}=P(e,t);return[...r.filter(e=>"contradicts"===e.is).flatMap(e=>e.reasons),...i?["different sex"]:[]]})(e,r).join(", ")}: ${el(r.sent,t,a)}`);return{twoPeople:!1,versions:[el(r[0],t,a),...new Set(n)]}}let en=e=>c(e.name).filter(e=>x(e)).map(v).join(" / ");function el(e,t,r=!1){let i=en(e),a=c(e.name).join("=").replace(/=+$/,""),n=o(e.birthDate);return[i?`${i}${r?` (sent as "${a}")`:""}`:b,n&&(t(n)||n),o(e.sex),o(e.mrn)&&`ID ${o(e.mrn)}`,o(e.issuer)&&`ID issuer ${o(e.issuer)}`].filter(Boolean).join(", ")}let eo=(e,t)=>el(J(e)[0]??{},t);function ed({failed:e,loading:t}){let r=(e,t,r)=>e?[`${e} series ${1===e?t:r}, so ${1===e?"it was":"they were"} not checked.`]:[];return[...r(e,"could not be loaded","could not be loaded"),...r(t,"is still loading","are still loading")]}function es(e){let t=ei(e)[0]??{},r=q(e),i={PatientName:t.name,PatientID:t.mrn,PatientBirthDate:t.birthDate,PatientSex:t.sex,IssuerOfPatientID:o(t.issuer)||void 0};for(let e of["StudyDate","StudyTime","StudyID","AccessionNumber"])i[e]=r.map(t=>t[e]).find(e=>o(e));return i.ReferringPhysicianName=r.map(e=>e.ReferringPhysicianName).find(m),i}let ep=["prior","newer","same-day","undated","unconfirmed","different"];function ec(e,t){let r=e.flatMap((r,i)=>t.map(t=>{let a=R(r,t);return i>0&&a.who&&Y(e[0],r)&&(a.who={...R(t,r).who,inCurrent:!0}),a})),i=new Set(r.map(e=>e.relation));i.has("prior")&&(i.has("newer")||i.has("same-day"))&&r.push({relation:"undated",reasons:[]});let n=r.sort((e,t)=>ep.indexOf(t.relation)-ep.indexOf(e.relation))[0];if(!n)return;let l=[...Q(e)?["more than one patient in the current study"]:[],...Q(t)?["more than one patient in that study"]:[]];if(!l.length)return n;let{relation:o,reasons:d,who:s}=n;return a(o)?{relation:o,reasons:[...l,...d],who:s}:{relation:"unconfirmed",reasons:l,who:O(e[0],t[0])}}function ew(e,t,r){return e?r?.StudyInstanceUID===e?{relation:"current",reasons:[]}:ec(J(t),J(r))??{relation:"unknown",reasons:[]}:{relation:"unknown",reasons:[]}}let ex=new Set(["KO","SR","PR","DOC","OT","REG","SEG","RTSTRUCT"]),eu=e=>new Set(String(e??"").toUpperCase().split(/[\\/,\s]+/).filter(e=>e&&!ex.has(e)));function eg(e,t,r){let i=eu(e.modalities),a=e=>[...eu(e.modalities)].some(e=>i.has(e)),n=e=>y(e.date)+$(e.time);return t.filter(e=>"prior"===r(e)).sort((e,t)=>Number(a(t))-Number(a(e))||(n(e)<n(t)?1:n(e)>n(t)?-1:0))}let ef=e=>[...(e?.series??[]).map(e=>e?.Modality??e?.instances?.[0]?.Modality),e?.Modality].filter(Boolean).join("\\");function em(e,t=[]){let r=t[0];if(!e||!r)return -1;if(e.StudyInstanceUID===r.StudyInstanceUID)return 0;let i=t.slice(1).filter(Boolean).map(e=>({...J(e)[0]??{},modalities:ef(e),study:e})),a=eg({modalities:ef(r)},i,e=>ew(r.StudyInstanceUID,r,e.study).relation).findIndex(t=>t.study.StudyInstanceUID===e.StudyInstanceUID);return a<0?-1:a+1}function eh({view:e,open:t,listed:r,archive:i,mixed:a}){if(a)return"No prior shown: more than one patient in this study";if(t.includes("prior"))return e?`No prior ${e}`:"No matching series in prior";if("searching"===i)return"Looking for priors";let n=[...t,...r];if(r.includes("prior"))return"Prior not opened";if(n.includes("unconfirmed"))return"Possible prior: patient not confirmed";for(let[e,t]of[["newer","newer"],["same-day","same-day"],["undated","undated"]])if(n.includes(e))return`No earlier study: ${t} study in series list`;return"failed"===i?"Could not check for priors":"No prior found"}let ev=[["prior",e=>T(e,"prior")],["newer",e=>`${e} newer`],["same-day",e=>`${e} same-day`],["undated",e=>`${e} with order not known`],["unconfirmed",e=>`${e} not confirmed`],["different",e=>T(e,"different patient")]];function eb(e){let t=ev.map(([t,r])=>[e.filter(e=>e===t).length,r]).filter(([e])=>e).map(([e,t])=>t(e));return t.length?`Open with ${t.length>1?`${t.slice(0,-1).join(", ")} and ${t.at(-1)}`:t[0]}`:"Open"}}}]);
//# sourceMappingURL=5944.bundle.e8e00b0b6e4f9e8f.js.map