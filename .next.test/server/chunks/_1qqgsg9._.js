module.exports=[82903,(e,t,r)=>{let{EventEmitter:i}=e.r(427699);class AbortSignal{constructor(){this.eventEmitter=new i,this.onabort=null,this.aborted=!1,this.reason=void 0}toString(){return"[object AbortSignal]"}get[Symbol.toStringTag](){return"AbortSignal"}removeEventListener(e,t){this.eventEmitter.removeListener(e,t)}addEventListener(e,t){this.eventEmitter.on(e,t)}dispatchEvent(e){let t={type:e,target:this},r=`on${e}`;"function"==typeof this[r]&&this[r](t),this.eventEmitter.emit(e,t)}throwIfAborted(){if(this.aborted)throw this.reason}static abort(e){let t=new n;return t.abort(),t.signal}static timeout(e){let t=new n;return setTimeout(()=>t.abort(Error("TimeoutError")),e),t.signal}}class n{constructor(){this.signal=new AbortSignal}abort(e){this.signal.aborted||(this.signal.aborted=!0,e?this.signal.reason=e:this.signal.reason=Error("AbortError"),this.signal.dispatchEvent("abort"))}toString(){return"[object AbortController]"}get[Symbol.toStringTag](){return"AbortController"}}t.exports={AbortController:n,AbortSignal}},867264,(e,t,r)=>{var i,n=/^(?:0|[1-9]\d*)$/;function a(e,t,r){switch(r.length){case 0:return e.call(t);case 1:return e.call(t,r[0]);case 2:return e.call(t,r[0],r[1]);case 3:return e.call(t,r[0],r[1],r[2])}return e.apply(t,r)}var s=Object.prototype,o=s.hasOwnProperty,l=s.toString,d=s.propertyIsEnumerable,u=Math.max;function c(e,t,r,i){return void 0===e||m(e,s[r])&&!o.call(i,r)?t:e}function p(e,t){return t=u(void 0===t?e.length-1:t,0),function(){for(var r=arguments,i=-1,n=u(r.length-t,0),s=Array(n);++i<n;)s[i]=r[t+i];i=-1;for(var o=Array(t+1);++i<t;)o[i]=r[i];return o[t]=s,a(e,this,o)}}function h(e,t){return!!(t=null==t?0x1fffffffffffff:t)&&("number"==typeof e||n.test(e))&&e>-1&&e%1==0&&e<t}function m(e,t){return e===t||e!=e&&t!=t}var y=Array.isArray;function f(e){var t,r,i;return null!=e&&"number"==typeof(t=e.length)&&t>-1&&t%1==0&&t<=0x1fffffffffffff&&"[object Function]"!=(i=b(r=e)?l.call(r):"")&&"[object GeneratorFunction]"!=i}function b(e){var t=typeof e;return!!e&&("object"==t||"function"==t)}var g=(i=function(e,t,r,i){var n;!function(e,t,r,i){r||(r={});for(var n=-1,a=t.length;++n<a;){var s=t[n],l=i?i(r[s],e[s],s,r,e):void 0;!function(e,t,r){var i=e[t];o.call(e,t)&&m(i,r)&&(void 0!==r||t in e)||(e[t]=r)}(r,s,void 0===l?e[s]:l)}}(t,f(n=t)?function(e,t){var r,i,n,a=y(e)||(n=i=r=e)&&"object"==typeof n&&f(i)&&o.call(r,"callee")&&(!d.call(r,"callee")||"[object Arguments]"==l.call(r))?function(e,t){for(var r=-1,i=Array(e);++r<e;)i[r]=t(r);return i}(e.length,String):[],s=a.length,u=!!s;for(var c in e)(t||o.call(e,c))&&!(u&&("length"==c||h(c,s)))&&a.push(c);return a}(n,!0):function(e){if(!b(e)){var t,r,i=e,n=[];if(null!=i)for(var a in Object(i))n.push(a);return n}var l=(r=(t=e)&&t.constructor,t===("function"==typeof r&&r.prototype||s)),d=[];for(var u in e)"constructor"==u&&(l||!o.call(e,u))||d.push(u);return d}(n),e,i)},p(function(e,t){var r=-1,n=t.length,a=n>1?t[n-1]:void 0,s=n>2?t[2]:void 0;for(a=i.length>3&&"function"==typeof a?(n--,a):void 0,s&&function(e,t,r){if(!b(r))return!1;var i=typeof t;return("number"==i?!!(f(r)&&h(t,r.length)):"string"==i&&t in r)&&m(r[t],e)}(t[0],t[1],s)&&(a=n<3?void 0:a,n=1),e=Object(e);++r<n;){var o=t[r];o&&i(e,o,r,a)}return e}));t.exports=p(function(e){return e.push(void 0,c),a(g,void 0,e)})},512223,(e,t,r)=>{var i=Object.prototype,n=i.hasOwnProperty,a=i.toString,s=i.propertyIsEnumerable;t.exports=function(e){var t,r,i,o,l,d,u,c;return!!(i=t=e)&&"object"==typeof i&&null!=(r=t)&&"number"==typeof(o=r.length)&&o>-1&&o%1==0&&o<=0x1fffffffffffff&&"[object Function]"!=(u=typeof(d=l=r),c=d&&("object"==u||"function"==u)?a.call(l):"")&&"[object GeneratorFunction]"!=c&&n.call(e,"callee")&&(!s.call(e,"callee")||"[object Arguments]"==a.call(e))}},341967,(e,t,r)=>{"use strict";Object.defineProperty(r,"__esModule",{value:!0}),r.isArguments=r.defaults=r.noop=void 0,r.defaults=e.r(867264),r.isArguments=e.r(512223),r.noop=function(){}},559648,(e,t,r)=>{function i(e,t,r,i){return Math.round(e/r)+" "+i+(t>=1.5*r?"s":"")}t.exports=function(e,t){t=t||{};var r,n,a,s,o=typeof e;if("string"===o&&e.length>0){var l=e;if(!((l=String(l)).length>100)){var d=/^(-?(?:\d+)?\.?\d+) *(milliseconds?|msecs?|ms|seconds?|secs?|s|minutes?|mins?|m|hours?|hrs?|h|days?|d|weeks?|w|years?|yrs?|y)?$/i.exec(l);if(d){var u=parseFloat(d[1]);switch((d[2]||"ms").toLowerCase()){case"years":case"year":case"yrs":case"yr":case"y":return 315576e5*u;case"weeks":case"week":case"w":return 6048e5*u;case"days":case"day":case"d":return 864e5*u;case"hours":case"hour":case"hrs":case"hr":case"h":return 36e5*u;case"minutes":case"minute":case"mins":case"min":case"m":return 6e4*u;case"seconds":case"second":case"secs":case"sec":case"s":return 1e3*u;case"milliseconds":case"millisecond":case"msecs":case"msec":case"ms":return u;default:break}}}return}if("number"===o&&isFinite(e)){return t.long?(n=Math.abs(r=e))>=864e5?i(r,n,864e5,"day"):n>=36e5?i(r,n,36e5,"hour"):n>=6e4?i(r,n,6e4,"minute"):n>=1e3?i(r,n,1e3,"second"):r+" ms":(s=Math.abs(a=e))>=864e5?Math.round(a/864e5)+"d":s>=36e5?Math.round(a/36e5)+"h":s>=6e4?Math.round(a/6e4)+"m":s>=1e3?Math.round(a/1e3)+"s":a+"ms"}throw Error("val is not a non-empty string or a valid number. val="+JSON.stringify(e))}},373933,(e,t,r)=>{t.exports=function(t){function r(e){let t,n,a,s=null;function o(...e){if(!o.enabled)return;let i=Number(new Date);o.diff=i-(t||i),o.prev=t,o.curr=i,t=i,e[0]=r.coerce(e[0]),"string"!=typeof e[0]&&e.unshift("%O");let n=0;e[0]=e[0].replace(/%([a-zA-Z%])/g,(t,i)=>{if("%%"===t)return"%";n++;let a=r.formatters[i];if("function"==typeof a){let r=e[n];t=a.call(o,r),e.splice(n,1),n--}return t}),r.formatArgs.call(o,e),(o.log||r.log).apply(o,e)}return o.namespace=e,o.useColors=r.useColors(),o.color=r.selectColor(e),o.extend=i,o.destroy=r.destroy,Object.defineProperty(o,"enabled",{enumerable:!0,configurable:!1,get:()=>null!==s?s:(n!==r.namespaces&&(n=r.namespaces,a=r.enabled(e)),a),set:e=>{s=e}}),"function"==typeof r.init&&r.init(o),o}function i(e,t){let i=r(this.namespace+(void 0===t?":":t)+e);return i.log=this.log,i}function n(e,t){let r=0,i=0,n=-1,a=0;for(;r<e.length;)if(i<t.length&&(t[i]===e[r]||"*"===t[i]))"*"===t[i]?(n=i,a=r):r++,i++;else{if(-1===n)return!1;i=n+1,r=++a}for(;i<t.length&&"*"===t[i];)i++;return i===t.length}return r.debug=r,r.default=r,r.coerce=function(e){return e instanceof Error?e.stack||e.message:e},r.disable=function(){let e=[...r.names,...r.skips.map(e=>"-"+e)].join(",");return r.enable(""),e},r.enable=function(e){for(let t of(r.save(e),r.namespaces=e,r.names=[],r.skips=[],("string"==typeof e?e:"").trim().replace(/\s+/g,",").split(",").filter(Boolean)))"-"===t[0]?r.skips.push(t.slice(1)):r.names.push(t)},r.enabled=function(e){for(let t of r.skips)if(n(e,t))return!1;for(let t of r.names)if(n(e,t))return!0;return!1},r.humanize=e.r(559648),r.destroy=function(){console.warn("Instance method `debug.destroy()` is deprecated and no longer does anything. It will be removed in the next major version of `debug`.")},Object.keys(t).forEach(e=>{r[e]=t[e]}),r.names=[],r.skips=[],r.formatters={},r.selectColor=function(e){let t=0;for(let r=0;r<e.length;r++)t=(t<<5)-t+e.charCodeAt(r)|0;return r.colors[Math.abs(t)%r.colors.length]},r.enable(r.load()),r}},120955,(e,t,r)=>{"use strict";t.exports=(e,t=process.argv)=>{let r=e.startsWith("-")?"":1===e.length?"-":"--",i=t.indexOf(r+e),n=t.indexOf("--");return -1!==i&&(-1===n||i<n)}},218279,(e,t,r)=>{"use strict";let i;e.r(446786);let n=e.r(870722),a=e.r(120955),{env:s}=process;function o(e){return 0!==e&&{level:e,hasBasic:!0,has256:e>=2,has16m:e>=3}}function l(e,t){if(0===i)return 0;if(a("color=16m")||a("color=full")||a("color=truecolor"))return 3;if(a("color=256"))return 2;if(e&&!t&&void 0===i)return 0;let r=i||0;if("dumb"===s.TERM)return r;if("CI"in s)return["TRAVIS","CIRCLECI","APPVEYOR","GITLAB_CI","GITHUB_ACTIONS","BUILDKITE"].some(e=>e in s)||"codeship"===s.CI_NAME?1:r;if("TEAMCITY_VERSION"in s)return+!!/^(9\.(0*[1-9]\d*)\.|\d{2,}\.)/.test(s.TEAMCITY_VERSION);if("truecolor"===s.COLORTERM)return 3;if("TERM_PROGRAM"in s){let e=parseInt((s.TERM_PROGRAM_VERSION||"").split(".")[0],10);switch(s.TERM_PROGRAM){case"iTerm.app":return e>=3?3:2;case"Apple_Terminal":return 2}}return/-256(color)?$/i.test(s.TERM)?2:/^screen|^xterm|^vt100|^vt220|^rxvt|color|ansi|cygwin|linux/i.test(s.TERM)||"COLORTERM"in s?1:r}a("no-color")||a("no-colors")||a("color=false")||a("color=never")?i=0:(a("color")||a("colors")||a("color=true")||a("color=always"))&&(i=1),"FORCE_COLOR"in s&&(i="true"===s.FORCE_COLOR?1:"false"===s.FORCE_COLOR?0:0===s.FORCE_COLOR.length?1:Math.min(parseInt(s.FORCE_COLOR,10),3)),t.exports={supportsColor:function(e){return o(l(e,e&&e.isTTY))},stdout:o(l(!0,n.isatty(1))),stderr:o(l(!0,n.isatty(2)))}},425629,(e,t,r)=>{let i=e.r(870722),n=e.r(224361);r.init=function(e){e.inspectOpts={};let t=Object.keys(r.inspectOpts);for(let i=0;i<t.length;i++)e.inspectOpts[t[i]]=r.inspectOpts[t[i]]},r.log=function(...e){return process.stderr.write(n.formatWithOptions(r.inspectOpts,...e)+"\n")},r.formatArgs=function(e){let{namespace:i,useColors:n}=this;if(n){let r=this.color,n="\x1b[3"+(r<8?r:"8;5;"+r),a=`  ${n};1m${i} \u001B[0m`;e[0]=a+e[0].split("\n").join("\n"+a),e.push(n+"m+"+t.exports.humanize(this.diff)+"\x1b[0m")}else e[0]=(r.inspectOpts.hideDate?"":new Date().toISOString()+" ")+i+" "+e[0]},r.save=function(e){e?process.env.DEBUG=e:delete process.env.DEBUG},r.load=function(){return process.env.DEBUG},r.useColors=function(){return"colors"in r.inspectOpts?!!r.inspectOpts.colors:i.isatty(process.stderr.fd)},r.destroy=n.deprecate(()=>{},"Instance method `debug.destroy()` is deprecated and no longer does anything. It will be removed in the next major version of `debug`."),r.colors=[6,2,3,4,5,1];try{let t=e.r(218279);t&&(t.stderr||t).level>=2&&(r.colors=[20,21,26,27,32,33,38,39,40,41,42,43,44,45,56,57,62,63,68,69,74,75,76,77,78,79,80,81,92,93,98,99,112,113,128,129,134,135,148,149,160,161,162,163,164,165,166,167,168,169,170,171,172,173,178,179,184,185,196,197,198,199,200,201,202,203,204,205,206,207,208,209,214,215,220,221])}catch(e){}r.inspectOpts=Object.keys(process.env).filter(e=>/^debug_/i.test(e)).reduce((e,t)=>{let r=t.substring(6).toLowerCase().replace(/_([a-z])/g,(e,t)=>t.toUpperCase()),i=process.env[t];return i=!!/^(yes|on|true|enabled)$/i.test(i)||!/^(no|off|false|disabled)$/i.test(i)&&("null"===i?null:Number(i)),e[r]=i,e},{}),t.exports=e.r(373933)(r);let{formatters:a}=t.exports;a.o=function(e){return this.inspectOpts.colors=this.useColors,n.inspect(e,this.inspectOpts).split("\n").map(e=>e.trim()).join(" ")},a.O=function(e){return this.inspectOpts.colors=this.useColors,n.inspect(e,this.inspectOpts)}},897543,(e,t,r)=>{let i;r.formatArgs=function(e){if(e[0]=(this.useColors?"%c":"")+this.namespace+(this.useColors?" %c":" ")+e[0]+(this.useColors?"%c ":" ")+"+"+t.exports.humanize(this.diff),!this.useColors)return;let r="color: "+this.color;e.splice(1,0,r,"color: inherit");let i=0,n=0;e[0].replace(/%[a-zA-Z%]/g,e=>{"%%"!==e&&(i++,"%c"===e&&(n=i))}),e.splice(n,0,r)},r.save=function(e){try{e?r.storage.setItem("debug",e):r.storage.removeItem("debug")}catch(e){}},r.load=function(){let e;try{e=r.storage.getItem("debug")||r.storage.getItem("DEBUG")}catch(e){}return!e&&"u">typeof process&&"env"in process&&(e=process.env.DEBUG),e},r.useColors=function(){let e;return!("u">typeof navigator&&navigator.userAgent&&navigator.userAgent.toLowerCase().match(/(edge|trident)\/(\d+)/))&&("u">typeof document&&document.documentElement&&document.documentElement.style&&document.documentElement.style.WebkitAppearance||"u">typeof navigator&&navigator.userAgent&&(e=navigator.userAgent.toLowerCase().match(/firefox\/(\d+)/))&&parseInt(e[1],10)>=31||"u">typeof navigator&&navigator.userAgent&&navigator.userAgent.toLowerCase().match(/applewebkit\/(\d+)/))},r.storage=function(){try{return localStorage}catch(e){}}(),i=!1,r.destroy=()=>{i||(i=!0,console.warn("Instance method `debug.destroy()` is deprecated and no longer does anything. It will be removed in the next major version of `debug`."))},r.colors=["#0000CC","#0000FF","#0033CC","#0033FF","#0066CC","#0066FF","#0099CC","#0099FF","#00CC00","#00CC33","#00CC66","#00CC99","#00CCCC","#00CCFF","#3300CC","#3300FF","#3333CC","#3333FF","#3366CC","#3366FF","#3399CC","#3399FF","#33CC00","#33CC33","#33CC66","#33CC99","#33CCCC","#33CCFF","#6600CC","#6600FF","#6633CC","#6633FF","#66CC00","#66CC33","#9900CC","#9900FF","#9933CC","#9933FF","#99CC00","#99CC33","#CC0000","#CC0033","#CC0066","#CC0099","#CC00CC","#CC00FF","#CC3300","#CC3333","#CC3366","#CC3399","#CC33CC","#CC33FF","#CC6600","#CC6633","#CC9900","#CC9933","#CCCC00","#CCCC33","#FF0000","#FF0033","#FF0066","#FF0099","#FF00CC","#FF00FF","#FF3300","#FF3333","#FF3366","#FF3399","#FF33CC","#FF33FF","#FF6600","#FF6633","#FF9900","#FF9933","#FFCC00","#FFCC33"],r.log=console.debug||console.log||(()=>{}),t.exports=e.r(373933)(r);let{formatters:n}=t.exports;n.j=function(e){try{return JSON.stringify(e)}catch(e){return"[UnexpectedJSONParseError]: "+e.message}}},760919,(e,t,r)=>{"u"<typeof process||"renderer"===process.type||process.__nwjs?t.exports=e.r(897543):t.exports=e.r(425629)},484098,(e,t,r)=>{"use strict";Object.defineProperty(r,"__esModule",{value:!0}),r.genRedactedString=r.getStringValue=r.MAX_ARGUMENT_LENGTH=void 0;let i=e.r(760919);function n(e){if(null!==e)switch(typeof e){case"boolean":case"number":return;case"object":if(Buffer.isBuffer(e))return e.toString("hex");if(Array.isArray(e))return e.join(",");try{return JSON.stringify(e)}catch(e){return}case"string":return e}}function a(e,t){let{length:r}=e;return r<=t?e:e.slice(0,t)+' ... <REDACTED full-length="'+r+'">'}r.MAX_ARGUMENT_LENGTH=200,r.getStringValue=n,r.genRedactedString=a,r.default=function(e){let t=(0,i.default)(`ioredis:${e}`);function r(...e){if(t.enabled){for(let t=1;t<e.length;t++){let r=n(e[t]);"string"==typeof r&&r.length>200&&(e[t]=a(r,200))}return t.apply(null,e)}}return Object.defineProperties(r,{namespace:{get:()=>t.namespace},enabled:{get:()=>t.enabled},destroy:{get:()=>t.destroy},log:{get:()=>t.log,set(e){t.log=e}}}),r}},654582,(e,t,r)=>{"use strict";Object.defineProperty(r,"__esModule",{value:!0});let i=`-----BEGIN CERTIFICATE-----
MIIDTzCCAjegAwIBAgIJAKSVpiDswLcwMA0GCSqGSIb3DQEBBQUAMD4xFjAUBgNV
BAoMDUdhcmFudGlhIERhdGExJDAiBgNVBAMMG1NTTCBDZXJ0aWZpY2F0aW9uIEF1
dGhvcml0eTAeFw0xMzEwMDExMjE0NTVaFw0yMzA5MjkxMjE0NTVaMD4xFjAUBgNV
BAoMDUdhcmFudGlhIERhdGExJDAiBgNVBAMMG1NTTCBDZXJ0aWZpY2F0aW9uIEF1
dGhvcml0eTCCASIwDQYJKoZIhvcNAQEBBQADggEPADCCAQoCggEBALZqkh/DczWP
JnxnHLQ7QL0T4B4CDKWBKCcisriGbA6ZePWVNo4hfKQC6JrzfR+081NeD6VcWUiz
rmd+jtPhIY4c+WVQYm5PKaN6DT1imYdxQw7aqO5j2KUCEh/cznpLxeSHoTxlR34E
QwF28Wl3eg2vc5ct8LjU3eozWVk3gb7alx9mSA2SgmuX5lEQawl++rSjsBStemY2
BDwOpAMXIrdEyP/cVn8mkvi/BDs5M5G+09j0gfhyCzRWMQ7Hn71u1eolRxwVxgi3
TMn+/vTaFSqxKjgck6zuAYjBRPaHe7qLxHNr1So/Mc9nPy+3wHebFwbIcnUojwbp
4nctkWbjb2cCAwEAAaNQME4wHQYDVR0OBBYEFP1whtcrydmW3ZJeuSoKZIKjze3w
MB8GA1UdIwQYMBaAFP1whtcrydmW3ZJeuSoKZIKjze3wMAwGA1UdEwQFMAMBAf8w
DQYJKoZIhvcNAQEFBQADggEBAG2erXhwRAa7+ZOBs0B6X57Hwyd1R4kfmXcs0rta
lbPpvgULSiB+TCbf3EbhJnHGyvdCY1tvlffLjdA7HJ0PCOn+YYLBA0pTU/dyvrN6
Su8NuS5yubnt9mb13nDGYo1rnt0YRfxN+8DM3fXIVr038A30UlPX2Ou1ExFJT0MZ
uFKY6ZvLdI6/1cbgmguMlAhM+DhKyV6Sr5699LM3zqeI816pZmlREETYkGr91q7k
BpXJu/dtHaGxg1ZGu6w/PCsYGUcECWENYD4VQPd8N32JjOfu6vEgoEAwfPP+3oGp
Z4m3ewACcWOAenqflb+cQYC4PsF7qbXDmRaWrbKntOlZ3n0=
-----END CERTIFICATE-----
-----BEGIN CERTIFICATE-----
MIIGMTCCBBmgAwIBAgICEAAwDQYJKoZIhvcNAQELBQAwajELMAkGA1UEBhMCVVMx
CzAJBgNVBAgMAkNBMQswCQYDVQQHDAJDQTESMBAGA1UECgwJUmVkaXNMYWJzMS0w
KwYDVQQDDCRSZWRpc0xhYnMgUm9vdCBDZXJ0aWZpY2F0ZSBBdXRob3JpdHkwHhcN
MTgwMjI1MTUzNzM3WhcNMjgwMjIzMTUzNzM3WjBfMQswCQYDVQQGEwJVUzELMAkG
A1UECAwCQ0ExEjAQBgNVBAoMCVJlZGlzTGFiczEvMC0GA1UEAwwmUkNQIEludGVy
bWVkaWF0ZSBDZXJ0aWZpY2F0ZSBBdXRob3JpdHkwggIiMA0GCSqGSIb3DQEBAQUA
A4ICDwAwggIKAoICAQDf9dqbxc8Bq7Ctq9rWcxrGNKKHivqLAFpPq02yLPx6fsOv
Tq7GsDChAYBBc4v7Y2Ap9RD5Vs3dIhEANcnolf27QwrG9RMnnvzk8pCvp1o6zSU4
VuOE1W66/O1/7e2rVxyrnTcP7UgK43zNIXu7+tiAqWsO92uSnuMoGPGpeaUm1jym
hjWKtkAwDFSqvHY+XL5qDVBEjeUe+WHkYUg40cAXjusAqgm2hZt29c2wnVrxW25W
P0meNlzHGFdA2AC5z54iRiqj57dTfBTkHoBczQxcyw6hhzxZQ4e5I5zOKjXXEhZN
r0tA3YC14CTabKRus/JmZieyZzRgEy2oti64tmLYTqSlAD78pRL40VNoaSYetXLw
hhNsXCHgWaY6d5bLOc/aIQMAV5oLvZQKvuXAF1IDmhPA+bZbpWipp0zagf1P1H3s
UzsMdn2KM0ejzgotbtNlj5TcrVwpmvE3ktvUAuA+hi3FkVx1US+2Gsp5x4YOzJ7u
P1WPk6ShF0JgnJH2ILdj6kttTWwFzH17keSFICWDfH/+kM+k7Y1v3EXMQXE7y0T9
MjvJskz6d/nv+sQhY04xt64xFMGTnZjlJMzfQNi7zWFLTZnDD0lPowq7l3YiPoTT
t5Xky83lu0KZsZBo0WlWaDG00gLVdtRgVbcuSWxpi5BdLb1kRab66JptWjxwXQID
AQABo4HrMIHoMDoGA1UdHwQzMDEwL6AtoCuGKWh0dHBzOi8vcmwtY2Etc2VydmVy
LnJlZGlzbGFicy5jb20vdjEvY3JsMEYGCCsGAQUFBwEBBDowODA2BggrBgEFBQcw
AYYqaHR0cHM6Ly9ybC1jYS1zZXJ2ZXIucmVkaXNsYWJzLmNvbS92MS9vY3NwMB0G
A1UdDgQWBBQHar5OKvQUpP2qWt6mckzToeCOHDAfBgNVHSMEGDAWgBQi42wH6hM4
L2sujEvLM0/u8lRXTzASBgNVHRMBAf8ECDAGAQH/AgEAMA4GA1UdDwEB/wQEAwIB
hjANBgkqhkiG9w0BAQsFAAOCAgEAirEn/iTsAKyhd+pu2W3Z5NjCko4NPU0EYUbr
AP7+POK2rzjIrJO3nFYQ/LLuC7KCXG+2qwan2SAOGmqWst13Y+WHp44Kae0kaChW
vcYLXXSoGQGC8QuFSNUdaeg3RbMDYFT04dOkqufeWVccoHVxyTSg9eD8LZuHn5jw
7QDLiEECBmIJHk5Eeo2TAZrx4Yx6ufSUX5HeVjlAzqwtAqdt99uCJ/EL8bgpWbe+
XoSpvUv0SEC1I1dCAhCKAvRlIOA6VBcmzg5Am12KzkqTul12/VEFIgzqu0Zy2Jbc
AUPrYVu/+tOGXQaijy7YgwH8P8n3s7ZeUa1VABJHcxrxYduDDJBLZi+MjheUDaZ1
jQRHYevI2tlqeSBqdPKG4zBY5lS0GiAlmuze5oENt0P3XboHoZPHiqcK3VECgTVh
/BkJcuudETSJcZDmQ8YfoKfBzRQNg2sv/hwvUv73Ss51Sco8GEt2lD8uEdib1Q6z
zDT5lXJowSzOD5ZA9OGDjnSRL+2riNtKWKEqvtEG3VBJoBzu9GoxbAc7wIZLxmli
iF5a/Zf5X+UXD3s4TMmy6C4QZJpAA2egsSQCnraWO2ULhh7iXMysSkF/nzVfZn43
iqpaB8++9a37hWq14ZmOv0TJIDz//b2+KC4VFXWQ5W5QC6whsjT+OlG4p5ZYG0jo
616pxqo=
-----END CERTIFICATE-----
-----BEGIN CERTIFICATE-----
MIIFujCCA6KgAwIBAgIJAJ1aTT1lu2ScMA0GCSqGSIb3DQEBCwUAMGoxCzAJBgNV
BAYTAlVTMQswCQYDVQQIDAJDQTELMAkGA1UEBwwCQ0ExEjAQBgNVBAoMCVJlZGlz
TGFiczEtMCsGA1UEAwwkUmVkaXNMYWJzIFJvb3QgQ2VydGlmaWNhdGUgQXV0aG9y
aXR5MB4XDTE4MDIyNTE1MjA0MloXDTM4MDIyMDE1MjA0MlowajELMAkGA1UEBhMC
VVMxCzAJBgNVBAgMAkNBMQswCQYDVQQHDAJDQTESMBAGA1UECgwJUmVkaXNMYWJz
MS0wKwYDVQQDDCRSZWRpc0xhYnMgUm9vdCBDZXJ0aWZpY2F0ZSBBdXRob3JpdHkw
ggIiMA0GCSqGSIb3DQEBAQUAA4ICDwAwggIKAoICAQDLEjXy7YrbN5Waau5cd6g1
G5C2tMmeTpZ0duFAPxNU4oE3RHS5gGiok346fUXuUxbZ6QkuzeN2/2Z+RmRcJhQY
Dm0ZgdG4x59An1TJfnzKKoWj8ISmoHS/TGNBdFzXV7FYNLBuqZouqePI6ReC6Qhl
pp45huV32Q3a6IDrrvx7Wo5ZczEQeFNbCeCOQYNDdTmCyEkHqc2AGo8eoIlSTutT
ULOC7R5gzJVTS0e1hesQ7jmqHjbO+VQS1NAL4/5K6cuTEqUl+XhVhPdLWBXJQ5ag
54qhX4v+ojLzeU1R/Vc6NjMvVtptWY6JihpgplprN0Yh2556ewcXMeturcKgXfGJ
xeYzsjzXerEjrVocX5V8BNrg64NlifzTMKNOOv4fVZszq1SIHR8F9ROrqiOdh8iC
JpUbLpXH9hWCSEO6VRMB2xJoKu3cgl63kF30s77x7wLFMEHiwsQRKxooE1UhgS9K
2sO4TlQ1eWUvFvHSTVDQDlGQ6zu4qjbOpb3Q8bQwoK+ai2alkXVR4Ltxe9QlgYK3
StsnPhruzZGA0wbXdpw0bnM+YdlEm5ffSTpNIfgHeaa7Dtb801FtA71ZlH7A6TaI
SIQuUST9EKmv7xrJyx0W1pGoPOLw5T029aTjnICSLdtV9bLwysrLhIYG5bnPq78B
cS+jZHFGzD7PUVGQD01nOQIDAQABo2MwYTAdBgNVHQ4EFgQUIuNsB+oTOC9rLoxL
yzNP7vJUV08wHwYDVR0jBBgwFoAUIuNsB+oTOC9rLoxLyzNP7vJUV08wDwYDVR0T
AQH/BAUwAwEB/zAOBgNVHQ8BAf8EBAMCAYYwDQYJKoZIhvcNAQELBQADggIBAHfg
z5pMNUAKdMzK1aS1EDdK9yKz4qicILz5czSLj1mC7HKDRy8cVADUxEICis++CsCu
rYOvyCVergHQLREcxPq4rc5Nq1uj6J6649NEeh4WazOOjL4ZfQ1jVznMbGy+fJm3
3Hoelv6jWRG9iqeJZja7/1s6YC6bWymI/OY1e4wUKeNHAo+Vger7MlHV+RuabaX+
hSJ8bJAM59NCM7AgMTQpJCncrcdLeceYniGy5Q/qt2b5mJkQVkIdy4TPGGB+AXDJ
D0q3I/JDRkDUFNFdeW0js7fHdsvCR7O3tJy5zIgEV/o/BCkmJVtuwPYOrw/yOlKj
TY/U7ATAx9VFF6/vYEOMYSmrZlFX+98L6nJtwDqfLB5VTltqZ4H/KBxGE3IRSt9l
FXy40U+LnXzhhW+7VBAvyYX8GEXhHkKU8Gqk1xitrqfBXY74xKgyUSTolFSfFVgj
mcM/X4K45bka+qpkj7Kfv/8D4j6aZekwhN2ly6hhC1SmQ8qjMjpG/mrWOSSHZFmf
ybu9iD2AYHeIOkshIl6xYIa++Q/00/vs46IzAbQyriOi0XxlSMMVtPx0Q3isp+ji
n8Mq9eOuxYOEQ4of8twUkUDd528iwGtEdwf0Q01UyT84S62N8AySl1ZBKXJz6W4F
UhWfa/HQYOAPDdEjNgnVwLI23b8t0TozyCWw7q8h
-----END CERTIFICATE-----

-----BEGIN CERTIFICATE-----
MIIEjzCCA3egAwIBAgIQe55B/ALCKJDZtdNT8kD6hTANBgkqhkiG9w0BAQsFADBM
MSAwHgYDVQQLExdHbG9iYWxTaWduIFJvb3QgQ0EgLSBSMzETMBEGA1UEChMKR2xv
YmFsU2lnbjETMBEGA1UEAxMKR2xvYmFsU2lnbjAeFw0yMjAxMjYxMjAwMDBaFw0y
NTAxMjYwMDAwMDBaMFgxCzAJBgNVBAYTAkJFMRkwFwYDVQQKExBHbG9iYWxTaWdu
IG52LXNhMS4wLAYDVQQDEyVHbG9iYWxTaWduIEF0bGFzIFIzIE9WIFRMUyBDQSAy
MDIyIFEyMIIBIjANBgkqhkiG9w0BAQEFAAOCAQ8AMIIBCgKCAQEAmGmg1LW9b7Lf
8zDD83yBDTEkt+FOxKJZqF4veWc5KZsQj9HfnUS2e5nj/E+JImlGPsQuoiosLuXD
BVBNAMcUFa11buFMGMeEMwiTmCXoXRrXQmH0qjpOfKgYc5gHG3BsRGaRrf7VR4eg
ofNMG9wUBw4/g/TT7+bQJdA4NfE7Y4d5gEryZiBGB/swaX6Jp/8MF4TgUmOWmalK
dZCKyb4sPGQFRTtElk67F7vU+wdGcrcOx1tDcIB0ncjLPMnaFicagl+daWGsKqTh
counQb6QJtYHa91KvCfKWocMxQ7OIbB5UARLPmC4CJ1/f8YFm35ebfzAeULYdGXu
jE9CLor0OwIDAQABo4IBXzCCAVswDgYDVR0PAQH/BAQDAgGGMB0GA1UdJQQWMBQG
CCsGAQUFBwMBBggrBgEFBQcDAjASBgNVHRMBAf8ECDAGAQH/AgEAMB0GA1UdDgQW
BBSH5Zq7a7B/t95GfJWkDBpA8HHqdjAfBgNVHSMEGDAWgBSP8Et/qC5FJK5NUPpj
move4t0bvDB7BggrBgEFBQcBAQRvMG0wLgYIKwYBBQUHMAGGImh0dHA6Ly9vY3Nw
Mi5nbG9iYWxzaWduLmNvbS9yb290cjMwOwYIKwYBBQUHMAKGL2h0dHA6Ly9zZWN1
cmUuZ2xvYmFsc2lnbi5jb20vY2FjZXJ0L3Jvb3QtcjMuY3J0MDYGA1UdHwQvMC0w
K6ApoCeGJWh0dHA6Ly9jcmwuZ2xvYmFsc2lnbi5jb20vcm9vdC1yMy5jcmwwIQYD
VR0gBBowGDAIBgZngQwBAgIwDAYKKwYBBAGgMgoBAjANBgkqhkiG9w0BAQsFAAOC
AQEAKRic9/f+nmhQU/wz04APZLjgG5OgsuUOyUEZjKVhNGDwxGTvKhyXGGAMW2B/
3bRi+aElpXwoxu3pL6fkElbX3B0BeS5LoDtxkyiVEBMZ8m+sXbocwlPyxrPbX6mY
0rVIvnuUeBH8X0L5IwfpNVvKnBIilTbcebfHyXkPezGwz7E1yhUULjJFm2bt0SdX
y+4X/WeiiYIv+fTVgZZgl+/2MKIsu/qdBJc3f3TvJ8nz+Eax1zgZmww+RSQWeOj3
15Iw6Z5FX+NwzY/Ab+9PosR5UosSeq+9HhtaxZttXG1nVh+avYPGYddWmiMT90J5
ZgKnO/Fx2hBgTxhOTMYaD312kg==
-----END CERTIFICATE-----

-----BEGIN CERTIFICATE-----
MIIDXzCCAkegAwIBAgILBAAAAAABIVhTCKIwDQYJKoZIhvcNAQELBQAwTDEgMB4G
A1UECxMXR2xvYmFsU2lnbiBSb290IENBIC0gUjMxEzARBgNVBAoTCkdsb2JhbFNp
Z24xEzARBgNVBAMTCkdsb2JhbFNpZ24wHhcNMDkwMzE4MTAwMDAwWhcNMjkwMzE4
MTAwMDAwWjBMMSAwHgYDVQQLExdHbG9iYWxTaWduIFJvb3QgQ0EgLSBSMzETMBEG
A1UEChMKR2xvYmFsU2lnbjETMBEGA1UEAxMKR2xvYmFsU2lnbjCCASIwDQYJKoZI
hvcNAQEBBQADggEPADCCAQoCggEBAMwldpB5BngiFvXAg7aEyiie/QV2EcWtiHL8
RgJDx7KKnQRfJMsuS+FggkbhUqsMgUdwbN1k0ev1LKMPgj0MK66X17YUhhB5uzsT
gHeMCOFJ0mpiLx9e+pZo34knlTifBtc+ycsmWQ1z3rDI6SYOgxXG71uL0gRgykmm
KPZpO/bLyCiR5Z2KYVc3rHQU3HTgOu5yLy6c+9C7v/U9AOEGM+iCK65TpjoWc4zd
QQ4gOsC0p6Hpsk+QLjJg6VfLuQSSaGjlOCZgdbKfd/+RFO+uIEn8rUAVSNECMWEZ
XriX7613t2Saer9fwRPvm2L7DWzgVGkWqQPabumDk3F2xmmFghcCAwEAAaNCMEAw
DgYDVR0PAQH/BAQDAgEGMA8GA1UdEwEB/wQFMAMBAf8wHQYDVR0OBBYEFI/wS3+o
LkUkrk1Q+mOai97i3Ru8MA0GCSqGSIb3DQEBCwUAA4IBAQBLQNvAUKr+yAzv95ZU
RUm7lgAJQayzE4aGKAczymvmdLm6AC2upArT9fHxD4q/c2dKg8dEe3jgr25sbwMp
jjM5RcOO5LlXbKr8EpbsU8Yt5CRsuZRj+9xTaGdWPoO4zzUhw8lo/s7awlOqzJCK
6fBdRoyV3XpYKBovHd7NADdBj+1EbddTKJd+82cEHhXXipa0095MJ6RMG3NzdvQX
mcIfeg7jLQitChws/zyrVQ4PkX4268NXSb7hLi18YIvDQVETI53O9zJrlAGomecs
Mx86OyXShkDOOyyGeMlhLxS67ttVb9+E7gUJTb0o2HLO02JQZR7rkpeDMdmztcpH
WD9f
-----END CERTIFICATE-----`;r.default={RedisCloudFixed:{ca:i},RedisCloudFlexible:{ca:i}}},124814,(e,t,r)=>{"use strict";Object.defineProperty(r,"__esModule",{value:!0}),r.noop=r.defaults=r.Debug=r.getPackageMeta=r.zipMap=r.CONNECTION_CLOSED_ERROR_MSG=r.shuffle=r.sample=r.resolveTLSProfile=r.parseURL=r.optimizeErrorStack=r.toArg=r.convertMapToArray=r.convertObjectToArray=r.timeout=r.packObject=r.isInt=r.wrapMultiResult=r.convertBufferToString=void 0;let i=e.r(522734),n=e.r(814747),a=e.r(792509),s=e.r(341967);Object.defineProperty(r,"defaults",{enumerable:!0,get:function(){return s.defaults}}),Object.defineProperty(r,"noop",{enumerable:!0,get:function(){return s.noop}}),r.Debug=e.r(484098).default;let o=e.r(654582);function l(e){let t=parseFloat(e);return!isNaN(e)&&(0|t)===t}r.convertBufferToString=function e(t,r){if(t instanceof Buffer)return t.toString(r);if(Array.isArray(t)){let i=t.length,n=Array(i);for(let a=0;a<i;++a)n[a]=t[a]instanceof Buffer&&"utf8"===r?t[a].toString():e(t[a],r);return n}return t},r.wrapMultiResult=function(e){if(!e)return null;let t=[],r=e.length;for(let i=0;i<r;++i){let r=e[i];r instanceof Error?t.push([r]):t.push([null,r])}return t},r.isInt=l,r.packObject=function(e){let t={},r=e.length;for(let i=1;i<r;i+=2)t[e[i-1]]=e[i];return t},r.timeout=function(e,t){let r=null,i=function(){r&&(clearTimeout(r),r=null,e.apply(this,arguments))};return r=setTimeout(i,t,Error("timeout")),i},r.convertObjectToArray=function(e){let t=[],r=Object.keys(e);for(let i=0,n=r.length;i<n;i++)t.push(r[i],e[r[i]]);return t},r.convertMapToArray=function(e){let t=[],r=0;return e.forEach(function(e,i){t[r]=i,t[r+1]=e,r+=2}),t},r.toArg=function(e){return null==e?"":String(e)},r.optimizeErrorStack=function(e,t,r){let i,n=t.split("\n"),a="";for(i=1;i<n.length&&-1!==n[i].indexOf(r);++i);for(let e=i;e<n.length;++e)a+="\n"+n[e];if(e.stack){let t=e.stack.indexOf("\n");e.stack=e.stack.slice(0,t)+a}return e},r.parseURL=function(e){if(l(e))return{port:e};let t=(0,a.parse)(e,!0,!0);t.slashes||"/"===e[0]||(e="//"+e,t=(0,a.parse)(e,!0,!0));let r=t.query||{},i={};if(t.auth){let e=t.auth.indexOf(":");i.username=-1===e?t.auth:t.auth.slice(0,e),i.password=-1===e?"":t.auth.slice(e+1)}if(t.pathname&&("redis:"===t.protocol||"rediss:"===t.protocol?t.pathname.length>1&&(i.db=t.pathname.slice(1)):i.path=t.pathname),t.host&&(i.host=t.hostname),t.port&&(i.port=t.port),"string"==typeof r.family){let e=Number.parseInt(r.family,10);Number.isNaN(e)||(i.family=e)}return(0,s.defaults)(i,r),i},r.resolveTLSProfile=function(e){let t=null==e?void 0:e.tls;"string"==typeof t&&(t={profile:t});let r=o.default[null==t?void 0:t.profile];return r&&(t=Object.assign({},r,t),delete t.profile,e=Object.assign({},e,{tls:t})),e},r.sample=function(e,t=0){let r=e.length;return t>=r?null:e[t+Math.floor(Math.random()*(r-t))]},r.shuffle=function(e){let t=e.length;for(;t>0;){let r=Math.floor(Math.random()*t);t--,[e[t],e[r]]=[e[r],e[t]]}return e},r.CONNECTION_CLOSED_ERROR_MSG="Connection is closed.",r.zipMap=function(e,t){let r=new Map;return e.forEach((e,i)=>{r.set(e,t[i])}),r};let d=null;r.getPackageMeta=async function(){if(d)return d;try{let e=(0,n.resolve)("/ROOT/node_modules/.pnpm/ioredis@5.10.1/node_modules/ioredis/built/utils","..","..","package.json"),t=await i.promises.readFile(e,"utf8");return d={version:JSON.parse(t).version}}catch(e){return d={version:"error-fetching-version"}}}},865708,(e,t,r)=>{"use strict";t.exports={MAX_LENGTH:256,MAX_SAFE_COMPONENT_LENGTH:16,MAX_SAFE_BUILD_LENGTH:250,MAX_SAFE_INTEGER:Number.MAX_SAFE_INTEGER||0x1fffffffffffff,RELEASE_TYPES:["major","premajor","minor","preminor","patch","prepatch","prerelease"],SEMVER_SPEC_VERSION:"2.0.0",FLAG_INCLUDE_PRERELEASE:1,FLAG_LOOSE:2}},973037,(e,t,r)=>{"use strict";t.exports="object"==typeof process&&process.env&&process.env.NODE_DEBUG&&/\bsemver\b/i.test(process.env.NODE_DEBUG)?(...e)=>console.error("SEMVER",...e):()=>{}},45345,(e,t,r)=>{"use strict";let{MAX_SAFE_COMPONENT_LENGTH:i,MAX_SAFE_BUILD_LENGTH:n,MAX_LENGTH:a}=e.r(865708),s=e.r(973037),o=(r=t.exports={}).re=[],l=r.safeRe=[],d=r.src=[],u=r.safeSrc=[],c=r.t={},p=0,h="[a-zA-Z0-9-]",m=[["\\s",1],["\\d",a],[h,n]],y=(e,t,r)=>{let i=(e=>{for(let[t,r]of m)e=e.split(`${t}*`).join(`${t}{0,${r}}`).split(`${t}+`).join(`${t}{1,${r}}`);return e})(t),n=p++;s(e,n,t),c[e]=n,d[n]=t,u[n]=i,o[n]=new RegExp(t,r?"g":void 0),l[n]=new RegExp(i,r?"g":void 0)};y("NUMERICIDENTIFIER","0|[1-9]\\d*"),y("NUMERICIDENTIFIERLOOSE","\\d+"),y("NONNUMERICIDENTIFIER",`\\d*[a-zA-Z-]${h}*`),y("MAINVERSION",`(${d[c.NUMERICIDENTIFIER]})\\.(${d[c.NUMERICIDENTIFIER]})\\.(${d[c.NUMERICIDENTIFIER]})`),y("MAINVERSIONLOOSE",`(${d[c.NUMERICIDENTIFIERLOOSE]})\\.(${d[c.NUMERICIDENTIFIERLOOSE]})\\.(${d[c.NUMERICIDENTIFIERLOOSE]})`),y("PRERELEASEIDENTIFIER",`(?:${d[c.NONNUMERICIDENTIFIER]}|${d[c.NUMERICIDENTIFIER]})`),y("PRERELEASEIDENTIFIERLOOSE",`(?:${d[c.NONNUMERICIDENTIFIER]}|${d[c.NUMERICIDENTIFIERLOOSE]})`),y("PRERELEASE",`(?:-(${d[c.PRERELEASEIDENTIFIER]}(?:\\.${d[c.PRERELEASEIDENTIFIER]})*))`),y("PRERELEASELOOSE",`(?:-?(${d[c.PRERELEASEIDENTIFIERLOOSE]}(?:\\.${d[c.PRERELEASEIDENTIFIERLOOSE]})*))`),y("BUILDIDENTIFIER",`${h}+`),y("BUILD",`(?:\\+(${d[c.BUILDIDENTIFIER]}(?:\\.${d[c.BUILDIDENTIFIER]})*))`),y("FULLPLAIN",`v?${d[c.MAINVERSION]}${d[c.PRERELEASE]}?${d[c.BUILD]}?`),y("FULL",`^${d[c.FULLPLAIN]}$`),y("LOOSEPLAIN",`[v=\\s]*${d[c.MAINVERSIONLOOSE]}${d[c.PRERELEASELOOSE]}?${d[c.BUILD]}?`),y("LOOSE",`^${d[c.LOOSEPLAIN]}$`),y("GTLT","((?:<|>)?=?)"),y("XRANGEIDENTIFIERLOOSE",`${d[c.NUMERICIDENTIFIERLOOSE]}|x|X|\\*`),y("XRANGEIDENTIFIER",`${d[c.NUMERICIDENTIFIER]}|x|X|\\*`),y("XRANGEPLAIN",`[v=\\s]*(${d[c.XRANGEIDENTIFIER]})(?:\\.(${d[c.XRANGEIDENTIFIER]})(?:\\.(${d[c.XRANGEIDENTIFIER]})(?:${d[c.PRERELEASE]})?${d[c.BUILD]}?)?)?`),y("XRANGEPLAINLOOSE",`[v=\\s]*(${d[c.XRANGEIDENTIFIERLOOSE]})(?:\\.(${d[c.XRANGEIDENTIFIERLOOSE]})(?:\\.(${d[c.XRANGEIDENTIFIERLOOSE]})(?:${d[c.PRERELEASELOOSE]})?${d[c.BUILD]}?)?)?`),y("XRANGE",`^${d[c.GTLT]}\\s*${d[c.XRANGEPLAIN]}$`),y("XRANGELOOSE",`^${d[c.GTLT]}\\s*${d[c.XRANGEPLAINLOOSE]}$`),y("COERCEPLAIN",`(^|[^\\d])(\\d{1,${i}})(?:\\.(\\d{1,${i}}))?(?:\\.(\\d{1,${i}}))?`),y("COERCE",`${d[c.COERCEPLAIN]}(?:$|[^\\d])`),y("COERCEFULL",d[c.COERCEPLAIN]+`(?:${d[c.PRERELEASE]})?`+`(?:${d[c.BUILD]})?`+"(?:$|[^\\d])"),y("COERCERTL",d[c.COERCE],!0),y("COERCERTLFULL",d[c.COERCEFULL],!0),y("LONETILDE","(?:~>?)"),y("TILDETRIM",`(\\s*)${d[c.LONETILDE]}\\s+`,!0),r.tildeTrimReplace="$1~",y("TILDE",`^${d[c.LONETILDE]}${d[c.XRANGEPLAIN]}$`),y("TILDELOOSE",`^${d[c.LONETILDE]}${d[c.XRANGEPLAINLOOSE]}$`),y("LONECARET","(?:\\^)"),y("CARETTRIM",`(\\s*)${d[c.LONECARET]}\\s+`,!0),r.caretTrimReplace="$1^",y("CARET",`^${d[c.LONECARET]}${d[c.XRANGEPLAIN]}$`),y("CARETLOOSE",`^${d[c.LONECARET]}${d[c.XRANGEPLAINLOOSE]}$`),y("COMPARATORLOOSE",`^${d[c.GTLT]}\\s*(${d[c.LOOSEPLAIN]})$|^$`),y("COMPARATOR",`^${d[c.GTLT]}\\s*(${d[c.FULLPLAIN]})$|^$`),y("COMPARATORTRIM",`(\\s*)${d[c.GTLT]}\\s*(${d[c.LOOSEPLAIN]}|${d[c.XRANGEPLAIN]})`,!0),r.comparatorTrimReplace="$1$2$3",y("HYPHENRANGE",`^\\s*(${d[c.XRANGEPLAIN]})\\s+-\\s+(${d[c.XRANGEPLAIN]})\\s*$`),y("HYPHENRANGELOOSE",`^\\s*(${d[c.XRANGEPLAINLOOSE]})\\s+-\\s+(${d[c.XRANGEPLAINLOOSE]})\\s*$`),y("STAR","(<|>)?=?\\s*\\*"),y("GTE0","^\\s*>=\\s*0\\.0\\.0\\s*$"),y("GTE0PRE","^\\s*>=\\s*0\\.0\\.0-0\\s*$")},113220,(e,t,r)=>{"use strict";let i=Object.freeze({loose:!0}),n=Object.freeze({});t.exports=e=>e?"object"!=typeof e?i:e:n},987362,(e,t,r)=>{"use strict";let i=/^[0-9]+$/,n=(e,t)=>{if("number"==typeof e&&"number"==typeof t)return e===t?0:e<t?-1:1;let r=i.test(e),n=i.test(t);return r&&n&&(e*=1,t*=1),e===t?0:r&&!n?-1:n&&!r?1:e<t?-1:1};t.exports={compareIdentifiers:n,rcompareIdentifiers:(e,t)=>n(t,e)}},59286,(e,t,r)=>{"use strict";let i=e.r(973037),{MAX_LENGTH:n,MAX_SAFE_INTEGER:a}=e.r(865708),{safeRe:s,t:o}=e.r(45345),l=e.r(113220),{compareIdentifiers:d}=e.r(987362);class u{constructor(e,t){if(t=l(t),e instanceof u)if(!!t.loose===e.loose&&!!t.includePrerelease===e.includePrerelease)return e;else e=e.version;else if("string"!=typeof e)throw TypeError(`Invalid version. Must be a string. Got type "${typeof e}".`);if(e.length>n)throw TypeError(`version is longer than ${n} characters`);i("SemVer",e,t),this.options=t,this.loose=!!t.loose,this.includePrerelease=!!t.includePrerelease;const r=e.trim().match(t.loose?s[o.LOOSE]:s[o.FULL]);if(!r)throw TypeError(`Invalid Version: ${e}`);if(this.raw=e,this.major=+r[1],this.minor=+r[2],this.patch=+r[3],this.major>a||this.major<0)throw TypeError("Invalid major version");if(this.minor>a||this.minor<0)throw TypeError("Invalid minor version");if(this.patch>a||this.patch<0)throw TypeError("Invalid patch version");r[4]?this.prerelease=r[4].split(".").map(e=>{if(/^[0-9]+$/.test(e)){let t=+e;if(t>=0&&t<a)return t}return e}):this.prerelease=[],this.build=r[5]?r[5].split("."):[],this.format()}format(){return this.version=`${this.major}.${this.minor}.${this.patch}`,this.prerelease.length&&(this.version+=`-${this.prerelease.join(".")}`),this.version}toString(){return this.version}compare(e){if(i("SemVer.compare",this.version,this.options,e),!(e instanceof u)){if("string"==typeof e&&e===this.version)return 0;e=new u(e,this.options)}return e.version===this.version?0:this.compareMain(e)||this.comparePre(e)}compareMain(e){return(e instanceof u||(e=new u(e,this.options)),this.major<e.major)?-1:this.major>e.major?1:this.minor<e.minor?-1:this.minor>e.minor?1:this.patch<e.patch?-1:+(this.patch>e.patch)}comparePre(e){if(e instanceof u||(e=new u(e,this.options)),this.prerelease.length&&!e.prerelease.length)return -1;if(!this.prerelease.length&&e.prerelease.length)return 1;if(!this.prerelease.length&&!e.prerelease.length)return 0;let t=0;do{let r=this.prerelease[t],n=e.prerelease[t];if(i("prerelease compare",t,r,n),void 0===r&&void 0===n)return 0;if(void 0===n)return 1;if(void 0===r)return -1;else if(r===n)continue;else return d(r,n)}while(++t)}compareBuild(e){e instanceof u||(e=new u(e,this.options));let t=0;do{let r=this.build[t],n=e.build[t];if(i("build compare",t,r,n),void 0===r&&void 0===n)return 0;if(void 0===n)return 1;if(void 0===r)return -1;else if(r===n)continue;else return d(r,n)}while(++t)}inc(e,t,r){if(e.startsWith("pre")){if(!t&&!1===r)throw Error("invalid increment argument: identifier is empty");if(t){let e=`-${t}`.match(this.options.loose?s[o.PRERELEASELOOSE]:s[o.PRERELEASE]);if(!e||e[1]!==t)throw Error(`invalid identifier: ${t}`)}}switch(e){case"premajor":this.prerelease.length=0,this.patch=0,this.minor=0,this.major++,this.inc("pre",t,r);break;case"preminor":this.prerelease.length=0,this.patch=0,this.minor++,this.inc("pre",t,r);break;case"prepatch":this.prerelease.length=0,this.inc("patch",t,r),this.inc("pre",t,r);break;case"prerelease":0===this.prerelease.length&&this.inc("patch",t,r),this.inc("pre",t,r);break;case"release":if(0===this.prerelease.length)throw Error(`version ${this.raw} is not a prerelease`);this.prerelease.length=0;break;case"major":(0!==this.minor||0!==this.patch||0===this.prerelease.length)&&this.major++,this.minor=0,this.patch=0,this.prerelease=[];break;case"minor":(0!==this.patch||0===this.prerelease.length)&&this.minor++,this.patch=0,this.prerelease=[];break;case"patch":0===this.prerelease.length&&this.patch++,this.prerelease=[];break;case"pre":{let e=+!!Number(r);if(0===this.prerelease.length)this.prerelease=[e];else{let i=this.prerelease.length;for(;--i>=0;)"number"==typeof this.prerelease[i]&&(this.prerelease[i]++,i=-2);if(-1===i){if(t===this.prerelease.join(".")&&!1===r)throw Error("invalid increment argument: identifier already exists");this.prerelease.push(e)}}if(t){let i=[t,e];!1===r&&(i=[t]),((e,t)=>{let r=t.split(".");if(r.length>e.length)return!1;for(let t=0;t<r.length;t++)if(0!==d(e[t],r[t]))return!1;return!0})(this.prerelease,t)?isNaN(this.prerelease[t.split(".").length])&&(this.prerelease=i):this.prerelease=i}break}default:throw Error(`invalid increment argument: ${e}`)}return this.raw=this.format(),this.build.length&&(this.raw+=`+${this.build.join(".")}`),this}}t.exports=u},903076,(e,t,r)=>{"use strict";let i=e.r(59286);t.exports=(e,t,r=!1)=>{if(e instanceof i)return e;try{return new i(e,t)}catch(e){if(!r)return null;throw e}}},23633,(e,t,r)=>{"use strict";let i=e.r(903076);t.exports=(e,t)=>{let r=i(e,t);return r?r.version:null}},750762,(e,t,r)=>{"use strict";let i=e.r(903076);t.exports=(e,t)=>{let r=i(e.trim().replace(/^[=v]+/,""),t);return r?r.version:null}},314423,(e,t,r)=>{"use strict";let i=e.r(59286);t.exports=(e,t,r,n,a)=>{"string"==typeof r&&(a=n,n=r,r=void 0);try{return new i(e instanceof i?e.version:e,r).inc(t,n,a).version}catch(e){return null}}},434314,(e,t,r)=>{"use strict";let i=e.r(903076);t.exports=(e,t)=>{let r=i(e,null,!0),n=i(t,null,!0),a=r.compare(n);if(0===a)return null;let s=a>0,o=s?r:n,l=s?n:r,d=!!o.prerelease.length;if(l.prerelease.length&&!d){if(!l.patch&&!l.minor)return"major";if(0===l.compareMain(o))return l.minor&&!l.patch?"minor":"patch"}let u=d?"pre":"";return r.major!==n.major?u+"major":r.minor!==n.minor?u+"minor":r.patch!==n.patch?u+"patch":"prerelease"}},47168,(e,t,r)=>{"use strict";let i=e.r(59286);t.exports=(e,t)=>new i(e,t).major},230780,(e,t,r)=>{"use strict";let i=e.r(59286);t.exports=(e,t)=>new i(e,t).minor},902011,(e,t,r)=>{"use strict";let i=e.r(59286);t.exports=(e,t)=>new i(e,t).patch},173842,(e,t,r)=>{"use strict";let i=e.r(903076);t.exports=(e,t)=>{let r=i(e,t);return r&&r.prerelease.length?r.prerelease:null}},614431,(e,t,r)=>{"use strict";let i=e.r(59286);t.exports=(e,t,r)=>new i(e,r).compare(new i(t,r))},964665,(e,t,r)=>{"use strict";let i=e.r(614431);t.exports=(e,t,r)=>i(t,e,r)},542077,(e,t,r)=>{"use strict";let i=e.r(614431);t.exports=(e,t)=>i(e,t,!0)},497104,(e,t,r)=>{"use strict";let i=e.r(59286);t.exports=(e,t,r)=>{let n=new i(e,r),a=new i(t,r);return n.compare(a)||n.compareBuild(a)}},325431,(e,t,r)=>{"use strict";let i=e.r(497104);t.exports=(e,t)=>e.sort((e,r)=>i(e,r,t))},748099,(e,t,r)=>{"use strict";let i=e.r(497104);t.exports=(e,t)=>e.sort((e,r)=>i(r,e,t))},205636,(e,t,r)=>{"use strict";let i=e.r(614431);t.exports=(e,t,r)=>i(e,t,r)>0},597472,(e,t,r)=>{"use strict";let i=e.r(614431);t.exports=(e,t,r)=>0>i(e,t,r)},5318,(e,t,r)=>{"use strict";let i=e.r(614431);t.exports=(e,t,r)=>0===i(e,t,r)},526625,(e,t,r)=>{"use strict";let i=e.r(614431);t.exports=(e,t,r)=>0!==i(e,t,r)},687397,(e,t,r)=>{"use strict";let i=e.r(614431);t.exports=(e,t,r)=>i(e,t,r)>=0},390479,(e,t,r)=>{"use strict";let i=e.r(614431);t.exports=(e,t,r)=>0>=i(e,t,r)},861189,(e,t,r)=>{"use strict";let i=e.r(5318),n=e.r(526625),a=e.r(205636),s=e.r(687397),o=e.r(597472),l=e.r(390479);t.exports=(e,t,r,d)=>{switch(t){case"===":return"object"==typeof e&&(e=e.version),"object"==typeof r&&(r=r.version),e===r;case"!==":return"object"==typeof e&&(e=e.version),"object"==typeof r&&(r=r.version),e!==r;case"":case"=":case"==":return i(e,r,d);case"!=":return n(e,r,d);case">":return a(e,r,d);case">=":return s(e,r,d);case"<":return o(e,r,d);case"<=":return l(e,r,d);default:throw TypeError(`Invalid operator: ${t}`)}}},720887,(e,t,r)=>{"use strict";let i=e.r(59286),n=e.r(903076),{safeRe:a,t:s}=e.r(45345);t.exports=(e,t)=>{if(e instanceof i)return e;if("number"==typeof e&&(e=String(e)),"string"!=typeof e)return null;let r=null;if((t=t||{}).rtl){let i,n=t.includePrerelease?a[s.COERCERTLFULL]:a[s.COERCERTL];for(;(i=n.exec(e))&&(!r||r.index+r[0].length!==e.length);)r&&i.index+i[0].length===r.index+r[0].length||(r=i),n.lastIndex=i.index+i[1].length+i[2].length;n.lastIndex=-1}else r=e.match(t.includePrerelease?a[s.COERCEFULL]:a[s.COERCE]);if(null===r)return null;let o=r[2],l=r[3]||"0",d=r[4]||"0",u=t.includePrerelease&&r[5]?`-${r[5]}`:"",c=t.includePrerelease&&r[6]?`+${r[6]}`:"";return n(`${o}.${l}.${d}${u}${c}`,t)}},622290,(e,t,r)=>{"use strict";let i=e.r(903076),n=e.r(865708),a=e.r(59286),s=e=>e.startsWith("pre");t.exports=(e,t,r)=>{let o,l;if(!n.RELEASE_TYPES.includes(t))return null;let d=(o=e,l=r,i(o instanceof a?o.version:o,l));return d&&((e,t)=>{if(s(t))return e.version;switch(e.prerelease=[],t){case"major":e.minor=0,e.patch=0;break;case"minor":e.patch=0}return e.format()})(d,t)}},888150,(e,t,r)=>{"use strict";t.exports=class{constructor(){this.max=1e3,this.map=new Map}get(e){let t=this.map.get(e);if(void 0!==t)return this.map.delete(e),this.map.set(e,t),t}delete(e){return this.map.delete(e)}set(e,t){if(!this.delete(e)&&void 0!==t){if(this.map.size>=this.max){let e=this.map.keys().next().value;this.delete(e)}this.map.set(e,t)}return this}}},664287,(e,t,r)=>{"use strict";let i=/\s+/g;class n{constructor(e,t){if(t=s(t),e instanceof n)if(!!t.loose===e.loose&&!!t.includePrerelease===e.includePrerelease)return e;else return new n(e.raw,t);if(e instanceof o)return this.raw=e.value,this.set=[[e]],this.formatted=void 0,this;if(this.options=t,this.loose=!!t.loose,this.includePrerelease=!!t.includePrerelease,this.raw=e.trim().replace(i," "),this.set=this.raw.split("||").map(e=>this.parseRange(e.trim())).filter(e=>e.length),!this.set.length)throw TypeError(`Invalid SemVer Range: ${this.raw}`);if(this.set.length>1){const e=this.set[0];if(this.set=this.set.filter(e=>!v(e[0])),0===this.set.length)this.set=[e];else if(this.set.length>1){for(const e of this.set)if(1===e.length&&S(e[0])){this.set=[e];break}}}this.formatted=void 0}get range(){if(void 0===this.formatted){this.formatted="";for(let e=0;e<this.set.length;e++){e>0&&(this.formatted+="||");let t=this.set[e];for(let e=0;e<t.length;e++)e>0&&(this.formatted+=" "),this.formatted+=t[e].toString().trim()}}return this.formatted}format(){return this.range}toString(){return this.range}parseRange(e){e=e.replace(g,"");let t=((this.options.includePrerelease&&f)|(this.options.loose&&b))+":"+e,r=a.get(t);if(r)return r;let i=this.options.loose,n=i?u[p.HYPHENRANGELOOSE]:u[p.HYPHENRANGE];l("hyphen replace",e=e.replace(n,N(this.options.includePrerelease))),l("comparator trim",e=e.replace(u[p.COMPARATORTRIM],h)),l("tilde trim",e=e.replace(u[p.TILDETRIM],m)),l("caret trim",e=e.replace(u[p.CARETTRIM],y));let s=e.split(" ").map(e=>K(e,this.options)).join(" ").split(/\s+/).map(e=>C(e,this.options));i&&(s=s.filter(e=>(l("loose invalid filter",e,this.options),!!e.match(u[p.COMPARATORLOOSE])))),l("range list",s);let d=new Map;for(let e of s.map(e=>new o(e,this.options))){if(v(e))return[e];d.set(e.value,e)}d.size>1&&d.has("")&&d.delete("");let c=[...d.values()];return a.set(t,c),c}intersects(e,t){if(!(e instanceof n))throw TypeError("a Range is required");return this.set.some(r=>E(r,t)&&e.set.some(e=>E(e,t)&&r.every(r=>e.every(e=>r.intersects(e,t)))))}test(e){if(!e)return!1;if("string"==typeof e)try{e=new d(e,this.options)}catch(e){return!1}for(let t=0;t<this.set.length;t++)if(D(this.set[t],e,this.options))return!0;return!1}}t.exports=n;let a=new(e.r(888150)),s=e.r(113220),o=e.r(490917),l=e.r(973037),d=e.r(59286),{safeRe:u,src:c,t:p,comparatorTrimReplace:h,tildeTrimReplace:m,caretTrimReplace:y}=e.r(45345),{FLAG_INCLUDE_PRERELEASE:f,FLAG_LOOSE:b}=e.r(865708),g=RegExp(c[p.BUILD],"g"),v=e=>"<0.0.0-0"===e.value,S=e=>""===e.value,E=(e,t)=>{let r=!0,i=e.slice(),n=i.pop();for(;r&&i.length;)r=i.every(e=>n.intersects(e,t)),n=i.pop();return r},K=(e,t)=>(l("comp",e=e.replace(u[p.BUILD],""),t),l("caret",e=x(e,t)),l("tildes",e=w(e,t)),l("xrange",e=T(e,t)),l("stars",e=j(e,t)),e),I=e=>!e||"x"===e.toLowerCase()||"*"===e,w=(e,t)=>e.trim().split(/\s+/).map(e=>k(e,t)).join(" "),k=(e,t)=>{let r=t.loose?u[p.TILDELOOSE]:u[p.TILDE],i=t.includePrerelease?"-0":"";return e.replace(r,(t,r,n,a,s)=>{let o;return l("tilde",e,t,r,n,a,s),I(r)?o="":I(n)?o=`>=${r}.0.0${i} <${+r+1}.0.0-0`:I(a)?o=`>=${r}.${n}.0${i} <${r}.${+n+1}.0-0`:s?(l("replaceTilde pr",s),o=`>=${r}.${n}.${a}-${s} <${r}.${+n+1}.0-0`):o=`>=${r}.${n}.${a} <${r}.${+n+1}.0-0`,l("tilde return",o),o})},x=(e,t)=>e.trim().split(/\s+/).map(e=>_(e,t)).join(" "),_=(e,t)=>{l("caret",e,t);let r=t.loose?u[p.CARETLOOSE]:u[p.CARET],i=t.includePrerelease?"-0":"";return e.replace(r,(t,r,n,a,s)=>{let o;return l("caret",e,t,r,n,a,s),I(r)?o="":I(n)?o=`>=${r}.0.0${i} <${+r+1}.0.0-0`:I(a)?o="0"===r?`>=${r}.${n}.0${i} <${r}.${+n+1}.0-0`:`>=${r}.${n}.0${i} <${+r+1}.0.0-0`:s?(l("replaceCaret pr",s),o="0"===r?"0"===n?`>=${r}.${n}.${a}-${s} <${r}.${n}.${+a+1}-0`:`>=${r}.${n}.${a}-${s} <${r}.${+n+1}.0-0`:`>=${r}.${n}.${a}-${s} <${+r+1}.0.0-0`):(l("no pr"),o="0"===r?"0"===n?`>=${r}.${n}.${a} <${r}.${n}.${+a+1}-0`:`>=${r}.${n}.${a} <${r}.${+n+1}.0-0`:`>=${r}.${n}.${a} <${+r+1}.0.0-0`),l("caret return",o),o})},T=(e,t)=>(l("replaceXRanges",e,t),e.split(/\s+/).map(e=>A(e,t)).join(" ")),A=(e,t)=>{e=e.trim();let r=t.loose?u[p.XRANGELOOSE]:u[p.XRANGE];return e.replace(r,(r,i,n,a,s,o)=>{let d,u,c;if(l("xRange",e,r,i,n,a,s,o),d=n,u=a,c=s,I(d)&&!I(u)||I(u)&&c&&!I(c))return e;let p=I(n),h=p||I(a),m=h||I(s);return"="===i&&m&&(i=""),o=t.includePrerelease?"-0":"",p?r=">"===i||"<"===i?"<0.0.0-0":"*":i&&m?(h&&(a=0),s=0,">"===i?(i=">=",h?(n=+n+1,a=0):a=+a+1,s=0):"<="===i&&(i="<",h?n=+n+1:a=+a+1),"<"===i&&(o="-0"),r=`${i+n}.${a}.${s}${o}`):h?r=`>=${n}.0.0${o} <${+n+1}.0.0-0`:m&&(r=`>=${n}.${a}.0${o} <${n}.${+a+1}.0-0`),l("xRange return",r),r})},j=(e,t)=>(l("replaceStars",e,t),e.trim().replace(u[p.STAR],"")),C=(e,t)=>(l("replaceGTE0",e,t),e.trim().replace(u[t.includePrerelease?p.GTE0PRE:p.GTE0],"")),N=e=>(t,r,i,n,a,s,o,l,d,u,c,p)=>(r=I(i)?"":I(n)?`>=${i}.0.0${e?"-0":""}`:I(a)?`>=${i}.${n}.0${e?"-0":""}`:s?`>=${r}`:`>=${r}${e?"-0":""}`,l=I(d)?"":I(u)?`<${+d+1}.0.0-0`:I(c)?`<${d}.${+u+1}.0-0`:p?`<=${d}.${u}.${c}-${p}`:e?`<${d}.${u}.${+c+1}-0`:`<=${l}`,`${r} ${l}`.trim()),D=(e,t,r)=>{for(let r=0;r<e.length;r++)if(!e[r].test(t))return!1;if(t.prerelease.length&&!r.includePrerelease){for(let r=0;r<e.length;r++)if(l(e[r].semver),e[r].semver!==o.ANY&&e[r].semver.prerelease.length>0){let i=e[r].semver;if(i.major===t.major&&i.minor===t.minor&&i.patch===t.patch)return!0}return!1}return!0}},490917,(e,t,r)=>{"use strict";let i=Symbol("SemVer ANY");class n{static get ANY(){return i}constructor(e,t){if(t=a(t),e instanceof n)if(!!t.loose===e.loose)return e;else e=e.value;d("comparator",e=e.trim().split(/\s+/).join(" "),t),this.options=t,this.loose=!!t.loose,this.parse(e),this.semver===i?this.value="":this.value=this.operator+this.semver.version,d("comp",this)}parse(e){let t=this.options.loose?s[o.COMPARATORLOOSE]:s[o.COMPARATOR],r=e.match(t);if(!r)throw TypeError(`Invalid comparator: ${e}`);this.operator=void 0!==r[1]?r[1]:"","="===this.operator&&(this.operator=""),r[2]?this.semver=new u(r[2],this.options.loose):this.semver=i}toString(){return this.value}test(e){if(d("Comparator.test",e,this.options.loose),this.semver===i||e===i)return!0;if("string"==typeof e)try{e=new u(e,this.options)}catch(e){return!1}return l(e,this.operator,this.semver,this.options)}intersects(e,t){if(!(e instanceof n))throw TypeError("a Comparator is required");return""===this.operator?""===this.value||new c(e.value,t).test(this.value):""===e.operator?""===e.value||new c(this.value,t).test(e.semver):!((t=a(t)).includePrerelease&&("<0.0.0-0"===this.value||"<0.0.0-0"===e.value)||!t.includePrerelease&&(this.value.startsWith("<0.0.0")||e.value.startsWith("<0.0.0")))&&!!(this.operator.startsWith(">")&&e.operator.startsWith(">")||this.operator.startsWith("<")&&e.operator.startsWith("<")||this.semver.version===e.semver.version&&this.operator.includes("=")&&e.operator.includes("=")||l(this.semver,"<",e.semver,t)&&this.operator.startsWith(">")&&e.operator.startsWith("<")||l(this.semver,">",e.semver,t)&&this.operator.startsWith("<")&&e.operator.startsWith(">"))}}t.exports=n;let a=e.r(113220),{safeRe:s,t:o}=e.r(45345),l=e.r(861189),d=e.r(973037),u=e.r(59286),c=e.r(664287)},453300,(e,t,r)=>{"use strict";let i=e.r(664287);t.exports=(e,t,r)=>{try{t=new i(t,r)}catch(e){return!1}return t.test(e)}},738379,(e,t,r)=>{"use strict";let i=e.r(664287);t.exports=(e,t)=>new i(e,t).set.map(e=>e.map(e=>e.value).join(" ").trim().split(" "))},600139,(e,t,r)=>{"use strict";let i=e.r(59286),n=e.r(664287);t.exports=(e,t,r)=>{let a=null,s=null,o=null;try{o=new n(t,r)}catch(e){return null}return e.forEach(e=>{o.test(e)&&(!a||-1===s.compare(e))&&(s=new i(a=e,r))}),a}},881472,(e,t,r)=>{"use strict";let i=e.r(59286),n=e.r(664287);t.exports=(e,t,r)=>{let a=null,s=null,o=null;try{o=new n(t,r)}catch(e){return null}return e.forEach(e=>{o.test(e)&&(!a||1===s.compare(e))&&(s=new i(a=e,r))}),a}},911349,(e,t,r)=>{"use strict";let i=e.r(59286),n=e.r(664287),a=e.r(205636);t.exports=(e,t)=>{e=new n(e,t);let r=new i("0.0.0");if(e.test(r)||(r=new i("0.0.0-0"),e.test(r)))return r;r=null;for(let t=0;t<e.set.length;++t){let n=e.set[t],s=null;n.forEach(e=>{let t=new i(e.semver.version);switch(e.operator){case">":0===t.prerelease.length?t.patch++:t.prerelease.push(0),t.raw=t.format();case"":case">=":(!s||a(t,s))&&(s=t);break;case"<":case"<=":break;default:throw Error(`Unexpected operation: ${e.operator}`)}}),s&&(!r||a(r,s))&&(r=s)}return r&&e.test(r)?r:null}},133953,(e,t,r)=>{"use strict";let i=e.r(664287);t.exports=(e,t)=>{try{return new i(e,t).range||"*"}catch(e){return null}}},477419,(e,t,r)=>{"use strict";let i=e.r(59286),n=e.r(490917),{ANY:a}=n,s=e.r(664287),o=e.r(453300),l=e.r(205636),d=e.r(597472),u=e.r(390479),c=e.r(687397);t.exports=(e,t,r,p)=>{let h,m,y,f,b;switch(e=new i(e,p),t=new s(t,p),r){case">":h=l,m=u,y=d,f=">",b=">=";break;case"<":h=d,m=c,y=l,f="<",b="<=";break;default:throw TypeError('Must provide a hilo val of "<" or ">"')}if(o(e,t,p))return!1;for(let r=0;r<t.set.length;++r){let i=t.set[r],s=null,o=null;if(i.forEach(e=>{e.semver===a&&(e=new n(">=0.0.0")),s=s||e,o=o||e,h(e.semver,s.semver,p)?s=e:y(e.semver,o.semver,p)&&(o=e)}),s.operator===f||s.operator===b||(!o.operator||o.operator===f)&&m(e,o.semver)||o.operator===b&&y(e,o.semver))return!1}return!0}},430006,(e,t,r)=>{"use strict";let i=e.r(477419);t.exports=(e,t,r)=>i(e,t,">",r)},459729,(e,t,r)=>{"use strict";let i=e.r(477419);t.exports=(e,t,r)=>i(e,t,"<",r)},505161,(e,t,r)=>{"use strict";let i=e.r(664287);t.exports=(e,t,r)=>(e=new i(e,r),t=new i(t,r),e.intersects(t,r))},882151,(e,t,r)=>{"use strict";let i=e.r(453300),n=e.r(614431);t.exports=(e,t,r)=>{let a=[],s=null,o=null,l=e.sort((e,t)=>n(e,t,r));for(let e of l)i(e,t,r)?(o=e,s||(s=e)):(o&&a.push([s,o]),o=null,s=null);s&&a.push([s,null]);let d=[];for(let[e,t]of a)e===t?d.push(e):t||e!==l[0]?t?e===l[0]?d.push(`<=${t}`):d.push(`${e} - ${t}`):d.push(`>=${e}`):d.push("*");let u=d.join(" || "),c="string"==typeof t.raw?t.raw:String(t);return u.length<c.length?u:t}},957796,(e,t,r)=>{"use strict";let i=e.r(664287),n=e.r(490917),{ANY:a}=n,s=e.r(453300),o=e.r(614431),l=[new n(">=0.0.0-0")],d=[new n(">=0.0.0")],u=(e,t,r)=>{let i,n,u,h,m,y,f;if(e===t)return!0;if(1===e.length&&e[0].semver===a)if(1===t.length&&t[0].semver===a)return!0;else e=r.includePrerelease?l:d;if(1===t.length&&t[0].semver===a)if(r.includePrerelease)return!0;else t=d;let b=new Set;for(let t of e)">"===t.operator||">="===t.operator?i=c(i,t,r):"<"===t.operator||"<="===t.operator?n=p(n,t,r):b.add(t.semver);if(b.size>1)return null;if(i&&n&&((u=o(i.semver,n.semver,r))>0||0===u&&(">="!==i.operator||"<="!==n.operator)))return null;for(let e of b){if(i&&!s(e,String(i),r)||n&&!s(e,String(n),r))return null;for(let i of t)if(!s(e,String(i),r))return!1;return!0}let g=!!n&&!r.includePrerelease&&!!n.semver.prerelease.length&&n.semver,v=!!i&&!r.includePrerelease&&!!i.semver.prerelease.length&&i.semver;for(let e of(g&&1===g.prerelease.length&&"<"===n.operator&&0===g.prerelease[0]&&(g=!1),t)){if(f=f||">"===e.operator||">="===e.operator,y=y||"<"===e.operator||"<="===e.operator,i){if(v&&e.semver.prerelease&&e.semver.prerelease.length&&e.semver.major===v.major&&e.semver.minor===v.minor&&e.semver.patch===v.patch&&(v=!1),">"===e.operator||">="===e.operator){if((h=c(i,e,r))===e&&h!==i)return!1}else if(">="===i.operator&&!e.test(i.semver))return!1}if(n){if(g&&e.semver.prerelease&&e.semver.prerelease.length&&e.semver.major===g.major&&e.semver.minor===g.minor&&e.semver.patch===g.patch&&(g=!1),"<"===e.operator||"<="===e.operator){if((m=p(n,e,r))===e&&m!==n)return!1}else if("<="===n.operator&&!e.test(n.semver))return!1}if(!e.operator&&(n||i)&&0!==u)return!1}return(!i||!y||!!n||0===u)&&(!n||!f||!!i||0===u)&&!v&&!g&&!0},c=(e,t,r)=>{if(!e)return t;let i=o(e.semver,t.semver,r);return i>0?e:i<0||">"===t.operator&&">="===e.operator?t:e},p=(e,t,r)=>{if(!e)return t;let i=o(e.semver,t.semver,r);return i<0?e:i>0||"<"===t.operator&&"<="===e.operator?t:e};t.exports=(e,t,r={})=>{if(e===t)return!0;e=new i(e,r),t=new i(t,r);let n=!1;e:for(let i of e.set){for(let e of t.set){let t=u(i,e,r);if(n=n||null!==t,t)continue e}if(n)return!1}return!0}},212045,(e,t,r)=>{"use strict";let i=e.r(45345),n=e.r(865708),a=e.r(59286),s=e.r(987362),o=e.r(903076),l=e.r(23633),d=e.r(750762),u=e.r(314423),c=e.r(434314),p=e.r(47168),h=e.r(230780),m=e.r(902011),y=e.r(173842),f=e.r(614431),b=e.r(964665),g=e.r(542077),v=e.r(497104),S=e.r(325431),E=e.r(748099),K=e.r(205636),I=e.r(597472),w=e.r(5318),k=e.r(526625),x=e.r(687397),_=e.r(390479),T=e.r(861189),A=e.r(720887),j=e.r(622290),C=e.r(490917),N=e.r(664287),D=e.r(453300),O=e.r(738379),R=e.r(600139),P=e.r(881472),M=e.r(911349),L=e.r(133953),q=e.r(477419),J=e.r(430006),V=e.r(459729),F=e.r(505161);t.exports={parse:o,valid:l,clean:d,inc:u,diff:c,major:p,minor:h,patch:m,prerelease:y,compare:f,rcompare:b,compareLoose:g,compareBuild:v,sort:S,rsort:E,gt:K,lt:I,eq:w,neq:k,gte:x,lte:_,cmp:T,coerce:A,truncate:j,Comparator:C,Range:N,satisfies:D,toComparators:O,maxSatisfying:R,minSatisfying:P,minVersion:M,validRange:L,outside:q,gtr:J,ltr:V,intersects:F,simplifyRange:e.r(882151),subset:e.r(957796),SemVer:a,re:i.re,src:i.src,tokens:i.t,SEMVER_SPEC_VERSION:n.SEMVER_SPEC_VERSION,RELEASE_TYPES:n.RELEASE_TYPES,compareIdentifiers:s.compareIdentifiers,rcompareIdentifiers:s.rcompareIdentifiers}},508048,(e,t,r)=>{"use strict";let i=()=>"linux"===process.platform,n=null;t.exports={isLinux:i,getReport:()=>{if(!n)if(i()&&process.report){let e=process.report.excludeNetwork;process.report.excludeNetwork=!0,n=process.report.getReport(),process.report.excludeNetwork=e}else n={};return n}}},393512,(e,t,r)=>{"use strict";let i=e.r(522734);t.exports={LDD_PATH:"/usr/bin/ldd",SELF_PATH:"/proc/self/exe",readFileSync:e=>{let t=i.openSync(e,"r"),r=Buffer.alloc(2048),n=i.readSync(t,r,0,2048,0);return i.close(t,()=>{}),r.subarray(0,n)},readFile:e=>new Promise((t,r)=>{i.open(e,"r",(e,n)=>{if(e)r(e);else{let e=Buffer.alloc(2048);i.read(n,e,0,2048,0,(r,a)=>{t(e.subarray(0,a)),i.close(n,()=>{})})}})})}},794792,(e,t,r)=>{"use strict";t.exports={interpreterPath:e=>{if(e.length<64||0x7f454c46!==e.readUInt32BE(0)||2!==e.readUInt8(4)||1!==e.readUInt8(5))return null;let t=e.readUInt32LE(32),r=e.readUInt16LE(54),i=e.readUInt16LE(56);for(let n=0;n<i;n++){let i=t+n*r;if(3===e.readUInt32LE(i)){let t=e.readUInt32LE(i+8),r=e.readUInt32LE(i+32);return e.subarray(t,t+r).toString().replace(/\0.*$/g,"")}}return null}}},222857,(e,t,r)=>{"use strict";let i,n,a,s=e.r(233405),{isLinux:o,getReport:l}=e.r(508048),{LDD_PATH:d,SELF_PATH:u,readFile:c,readFileSync:p}=e.r(393512),{interpreterPath:h}=e.r(794792),m="getconf GNU_LIBC_VERSION 2>&1 || true; ldd --version 2>&1 || true",y="",f=()=>y||new Promise(e=>{s.exec(m,(t,r)=>{e(y=t?" ":r)})}),b=()=>{if(!y)try{y=s.execSync(m,{encoding:"utf8"})}catch(e){y=" "}return y},g="glibc",v=/LIBC[a-z0-9 \-).]*?(\d+\.\d+)/i,S="musl",E=e=>e.includes("libc.musl-")||e.includes("ld-musl-"),K=()=>{let e=l();return e.header&&e.header.glibcVersionRuntime?g:Array.isArray(e.sharedObjects)&&e.sharedObjects.some(E)?S:null},I=e=>{let[t,r]=e.split(/[\r\n]+/);return t&&t.includes(g)?g:r&&r.includes(S)?S:null},w=e=>{if(e){if(e.includes("/ld-musl-"))return S;else if(e.includes("/ld-linux-"))return g}return null},k=e=>(e=e.toString()).includes("musl")?S:e.includes("GNU C Library")?g:null,x=async()=>{if(void 0!==n)return n;n=null;try{let e=await c(d);n=k(e)}catch(e){}return n},_=async()=>{if(void 0!==i)return i;i=null;try{let e=await c(u),t=h(e);i=w(t)}catch(e){}return i},T=async()=>{let e=null;return o()&&((e=await _())||((e=await x())||(e=K()),e||(e=I(await f())))),e},A=()=>{let e=null;return o()&&((e=(()=>{if(void 0!==i)return i;i=null;try{let e=p(u),t=h(e);i=w(t)}catch(e){}return i})())||((e=(()=>{if(void 0!==n)return n;n=null;try{let e=p(d);n=k(e)}catch(e){}return n})())||(e=K()),e||(e=I(b())))),e},j=async()=>o()&&await T()!==g,C=async()=>{if(void 0!==a)return a;a=null;try{let e=(await c(d)).match(v);e&&(a=e[1])}catch(e){}return a},N=()=>{let e=l();return e.header&&e.header.glibcVersionRuntime?e.header.glibcVersionRuntime:null},D=e=>e.trim().split(/\s+/)[1],O=e=>{let[t,r,i]=e.split(/[\r\n]+/);return t&&t.includes(g)?D(t):r&&i&&r.includes(S)?D(i):null};t.exports={GLIBC:g,MUSL:S,family:T,familySync:A,isNonGlibcLinux:j,isNonGlibcLinuxSync:()=>o()&&A()!==g,version:async()=>{let e=null;return o()&&((e=await C())||(e=N()),e||(e=O(await f()))),e},versionSync:()=>{let e=null;return o()&&((e=(()=>{if(void 0!==a)return a;a=null;try{let e=p(d).match(v);e&&(a=e[1])}catch(e){}return a})())||(e=N()),e||(e=O(b()))),e}}},101633,(e,t,r)=>{var i=e.r(522734),n=e.r(814747),a=e.r(792509),s=e.r(446786),o="function"==typeof __webpack_require__?__non_webpack_require__:e.t,l=process.config&&process.config.variables||{},d=!!process.env.PREBUILDS_ONLY,u=process.versions,c=u.modules;(u.deno||process.isBun)&&(c="unsupported");var p=process.versions&&process.versions.electron||process.env.ELECTRON_RUN_AS_NODE?"electron":process.versions&&process.versions.nw?"node-webkit":"node",h=process.env.npm_config_arch||s.arch(),m=process.env.npm_config_platform||s.platform(),y=process.env.LIBC||(!function(t){if("linux"!==t)return!1;let{familySync:r,MUSL:i}=e.r(222857);return r()===i}(m)?"glibc":"musl"),f=process.env.ARM_VERSION||("arm64"===h?"8":l.arm_version)||"",b=(u.uv||"").split(".")[0];function g(e){return o(g.resolve(e))}function v(e){try{return i.readdirSync(e)}catch(e){return[]}}function S(e,t){var r=v(e).filter(t);return r[0]&&n.join(e,r[0])}function E(e){return/\.node$/.test(e)}function K(e){var t=e.split("-");if(2===t.length){var r=t[0],i=t[1].split("+");if(r&&i.length&&i.every(Boolean))return{name:e,platform:r,architectures:i}}}function I(e,t){return function(r){return null!=r&&r.platform===e&&r.architectures.includes(t)}}function w(e,t){return e.architectures.length-t.architectures.length}function k(e){var t=e.split("."),r=t.pop(),i={file:e,specificity:0};if("node"===r){for(var n=0;n<t.length;n++){var a=t[n];if("node"===a||"electron"===a||"node-webkit"===a)i.runtime=a;else if("napi"===a)i.napi=!0;else if("abi"===a.slice(0,3))i.abi=a.slice(3);else if("uv"===a.slice(0,2))i.uv=a.slice(2);else if("armv"===a.slice(0,4))i.armv=a.slice(4);else{if("glibc"!==a&&"musl"!==a)continue;i.libc=a}i.specificity++}return i}}function x(e,t){return function(r){var i;return null!=r&&(r.runtime===e||!!("node"===(i=r).runtime&&i.napi))&&(r.abi===t||!!r.napi)&&(!r.uv||r.uv===b)&&(!r.armv||r.armv===f)&&(!r.libc||r.libc===y)&&!0}}function _(e){return function(t,r){return t.runtime!==r.runtime?t.runtime===e?-1:1:t.abi!==r.abi?t.abi?-1:1:t.specificity!==r.specificity?t.specificity>r.specificity?-1:1:0}}t.exports=g,g.resolve=g.path=function(t){t=n.resolve(t||".");var r,i,s="";try{var l=(s=o(n.join(t,"package.json")).name).toUpperCase().replace(/-/g,"_");process.env[l+"_PREBUILD"]&&(t=process.env[l+"_PREBUILD"])}catch(e){r=e}if(!d){var u=S(n.join(t,"build/Release"),E);if(u)return u;var g=S(n.join(t,"build/Debug"),E);if(g)return g}var T=D(t);if(T)return T;var A=D(n.dirname(process.execPath));if(A)return A;var j=("@"==s[0]?"":"@"+s+"/")+s+"-"+m+"-"+h;try{var C=n.dirname(e.r(362562).createRequire(a.pathToFileURL(n.join(t,"package.json"))).resolve(j));return O(C)}catch(e){i=e}let N="No native build was found for "+["platform="+m,"arch="+h,"runtime="+p,"abi="+c,"uv="+b,f?"armv="+f:"","libc="+y,"node="+process.versions.node,process.versions.electron?"electron="+process.versions.electron:"","function"==typeof __webpack_require__?"webpack=true":""].filter(Boolean).join(" ")+"\n    attempted loading from: "+t+" and package: "+j+"\n";throw r&&(N+="Error finding package.json: "+r.message+"\n"),i&&(N+="Error resolving package: "+i.message+"\n"),Error(N);function D(e){var t=v(n.join(e,"prebuilds")).map(K).filter(I(m,h)).sort(w)[0];if(t)return O(n.join(e,"prebuilds",t.name))}function O(e){var t=v(e).map(k).filter(x(p,c)).sort(_(p))[0];if(t)return n.join(e,t.file)}},g.parseTags=k,g.matchTags=x,g.compareTags=_,g.parseTuple=K,g.matchTuple=I,g.compareTuples=w},130791,(e,t,r)=>{let i="function"==typeof __webpack_require__?__non_webpack_require__:e.t;"function"==typeof i.addon?t.exports=i.addon.bind(i):t.exports=e.r(101633)},914060,(e,t,r)=>{t.exports=e.r(130791)("/ROOT/node_modules/.pnpm/msgpackr-extract@3.0.4/node_modules/msgpackr-extract")},694760,(e,t,r)=>{t.exports=JSON.parse('{"acl":{"arity":-2,"flags":[],"keyStart":0,"keyStop":0,"step":0},"append":{"arity":3,"flags":["write","denyoom","fast"],"keyStart":1,"keyStop":1,"step":1},"asking":{"arity":1,"flags":["fast"],"keyStart":0,"keyStop":0,"step":0},"auth":{"arity":-2,"flags":["noscript","loading","stale","fast","no_auth","allow_busy"],"keyStart":0,"keyStop":0,"step":0},"bgrewriteaof":{"arity":1,"flags":["admin","noscript","no_async_loading"],"keyStart":0,"keyStop":0,"step":0},"bgsave":{"arity":-1,"flags":["admin","noscript","no_async_loading"],"keyStart":0,"keyStop":0,"step":0},"bitcount":{"arity":-2,"flags":["readonly"],"keyStart":1,"keyStop":1,"step":1},"bitfield":{"arity":-2,"flags":["write","denyoom"],"keyStart":1,"keyStop":1,"step":1},"bitfield_ro":{"arity":-2,"flags":["readonly","fast"],"keyStart":1,"keyStop":1,"step":1},"bitop":{"arity":-4,"flags":["write","denyoom"],"keyStart":2,"keyStop":-1,"step":1},"bitpos":{"arity":-3,"flags":["readonly"],"keyStart":1,"keyStop":1,"step":1},"blmove":{"arity":6,"flags":["write","denyoom","noscript","blocking"],"keyStart":1,"keyStop":2,"step":1},"blmpop":{"arity":-5,"flags":["write","blocking","movablekeys"],"keyStart":0,"keyStop":0,"step":0},"blpop":{"arity":-3,"flags":["write","noscript","blocking"],"keyStart":1,"keyStop":-2,"step":1},"brpop":{"arity":-3,"flags":["write","noscript","blocking"],"keyStart":1,"keyStop":-2,"step":1},"brpoplpush":{"arity":4,"flags":["write","denyoom","noscript","blocking"],"keyStart":1,"keyStop":2,"step":1},"bzmpop":{"arity":-5,"flags":["write","blocking","movablekeys"],"keyStart":0,"keyStop":0,"step":0},"bzpopmax":{"arity":-3,"flags":["write","noscript","blocking","fast"],"keyStart":1,"keyStop":-2,"step":1},"bzpopmin":{"arity":-3,"flags":["write","noscript","blocking","fast"],"keyStart":1,"keyStop":-2,"step":1},"client":{"arity":-2,"flags":[],"keyStart":0,"keyStop":0,"step":0},"cluster":{"arity":-2,"flags":[],"keyStart":0,"keyStop":0,"step":0},"command":{"arity":-1,"flags":["loading","stale"],"keyStart":0,"keyStop":0,"step":0},"config":{"arity":-2,"flags":[],"keyStart":0,"keyStop":0,"step":0},"copy":{"arity":-3,"flags":["write","denyoom"],"keyStart":1,"keyStop":2,"step":1},"dbsize":{"arity":1,"flags":["readonly","fast"],"keyStart":0,"keyStop":0,"step":0},"debug":{"arity":-2,"flags":["admin","noscript","loading","stale"],"keyStart":0,"keyStop":0,"step":0},"decr":{"arity":2,"flags":["write","denyoom","fast"],"keyStart":1,"keyStop":1,"step":1},"decrby":{"arity":3,"flags":["write","denyoom","fast"],"keyStart":1,"keyStop":1,"step":1},"del":{"arity":-2,"flags":["write"],"keyStart":1,"keyStop":-1,"step":1},"discard":{"arity":1,"flags":["noscript","loading","stale","fast","allow_busy"],"keyStart":0,"keyStop":0,"step":0},"dump":{"arity":2,"flags":["readonly"],"keyStart":1,"keyStop":1,"step":1},"echo":{"arity":2,"flags":["fast"],"keyStart":0,"keyStop":0,"step":0},"eval":{"arity":-3,"flags":["noscript","stale","skip_monitor","no_mandatory_keys","movablekeys"],"keyStart":0,"keyStop":0,"step":0},"eval_ro":{"arity":-3,"flags":["readonly","noscript","stale","skip_monitor","no_mandatory_keys","movablekeys"],"keyStart":0,"keyStop":0,"step":0},"evalsha":{"arity":-3,"flags":["noscript","stale","skip_monitor","no_mandatory_keys","movablekeys"],"keyStart":0,"keyStop":0,"step":0},"evalsha_ro":{"arity":-3,"flags":["readonly","noscript","stale","skip_monitor","no_mandatory_keys","movablekeys"],"keyStart":0,"keyStop":0,"step":0},"exec":{"arity":1,"flags":["noscript","loading","stale","skip_slowlog"],"keyStart":0,"keyStop":0,"step":0},"exists":{"arity":-2,"flags":["readonly","fast"],"keyStart":1,"keyStop":-1,"step":1},"expire":{"arity":-3,"flags":["write","fast"],"keyStart":1,"keyStop":1,"step":1},"expireat":{"arity":-3,"flags":["write","fast"],"keyStart":1,"keyStop":1,"step":1},"expiretime":{"arity":2,"flags":["readonly","fast"],"keyStart":1,"keyStop":1,"step":1},"failover":{"arity":-1,"flags":["admin","noscript","stale"],"keyStart":0,"keyStop":0,"step":0},"fcall":{"arity":-3,"flags":["noscript","stale","skip_monitor","no_mandatory_keys","movablekeys"],"keyStart":0,"keyStop":0,"step":0},"fcall_ro":{"arity":-3,"flags":["readonly","noscript","stale","skip_monitor","no_mandatory_keys","movablekeys"],"keyStart":0,"keyStop":0,"step":0},"flushall":{"arity":-1,"flags":["write"],"keyStart":0,"keyStop":0,"step":0},"flushdb":{"arity":-1,"flags":["write"],"keyStart":0,"keyStop":0,"step":0},"function":{"arity":-2,"flags":[],"keyStart":0,"keyStop":0,"step":0},"geoadd":{"arity":-5,"flags":["write","denyoom"],"keyStart":1,"keyStop":1,"step":1},"geodist":{"arity":-4,"flags":["readonly"],"keyStart":1,"keyStop":1,"step":1},"geohash":{"arity":-2,"flags":["readonly"],"keyStart":1,"keyStop":1,"step":1},"geopos":{"arity":-2,"flags":["readonly"],"keyStart":1,"keyStop":1,"step":1},"georadius":{"arity":-6,"flags":["write","denyoom","movablekeys"],"keyStart":1,"keyStop":1,"step":1},"georadius_ro":{"arity":-6,"flags":["readonly"],"keyStart":1,"keyStop":1,"step":1},"georadiusbymember":{"arity":-5,"flags":["write","denyoom","movablekeys"],"keyStart":1,"keyStop":1,"step":1},"georadiusbymember_ro":{"arity":-5,"flags":["readonly"],"keyStart":1,"keyStop":1,"step":1},"geosearch":{"arity":-7,"flags":["readonly"],"keyStart":1,"keyStop":1,"step":1},"geosearchstore":{"arity":-8,"flags":["write","denyoom"],"keyStart":1,"keyStop":2,"step":1},"get":{"arity":2,"flags":["readonly","fast"],"keyStart":1,"keyStop":1,"step":1},"getbit":{"arity":3,"flags":["readonly","fast"],"keyStart":1,"keyStop":1,"step":1},"getdel":{"arity":2,"flags":["write","fast"],"keyStart":1,"keyStop":1,"step":1},"getex":{"arity":-2,"flags":["write","fast"],"keyStart":1,"keyStop":1,"step":1},"getrange":{"arity":4,"flags":["readonly"],"keyStart":1,"keyStop":1,"step":1},"getset":{"arity":3,"flags":["write","denyoom","fast"],"keyStart":1,"keyStop":1,"step":1},"hdel":{"arity":-3,"flags":["write","fast"],"keyStart":1,"keyStop":1,"step":1},"hello":{"arity":-1,"flags":["noscript","loading","stale","fast","no_auth","allow_busy"],"keyStart":0,"keyStop":0,"step":0},"hexists":{"arity":3,"flags":["readonly","fast"],"keyStart":1,"keyStop":1,"step":1},"hexpire":{"arity":-6,"flags":["write","fast"],"keyStart":1,"keyStop":1,"step":1},"hexpireat":{"arity":-6,"flags":["write","fast"],"keyStart":1,"keyStop":1,"step":1},"hexpiretime":{"arity":-5,"flags":["readonly","fast"],"keyStart":1,"keyStop":1,"step":1},"hget":{"arity":3,"flags":["readonly","fast"],"keyStart":1,"keyStop":1,"step":1},"hgetall":{"arity":2,"flags":["readonly"],"keyStart":1,"keyStop":1,"step":1},"hgetdel":{"arity":-5,"flags":["write","fast"],"keyStart":1,"keyStop":1,"step":1},"hgetex":{"arity":-5,"flags":["write","fast"],"keyStart":1,"keyStop":1,"step":1},"hincrby":{"arity":4,"flags":["write","denyoom","fast"],"keyStart":1,"keyStop":1,"step":1},"hincrbyfloat":{"arity":4,"flags":["write","denyoom","fast"],"keyStart":1,"keyStop":1,"step":1},"hkeys":{"arity":2,"flags":["readonly"],"keyStart":1,"keyStop":1,"step":1},"hlen":{"arity":2,"flags":["readonly","fast"],"keyStart":1,"keyStop":1,"step":1},"hmget":{"arity":-3,"flags":["readonly","fast"],"keyStart":1,"keyStop":1,"step":1},"hmset":{"arity":-4,"flags":["write","denyoom","fast"],"keyStart":1,"keyStop":1,"step":1},"hpersist":{"arity":-5,"flags":["write","fast"],"keyStart":1,"keyStop":1,"step":1},"hpexpire":{"arity":-6,"flags":["write","fast"],"keyStart":1,"keyStop":1,"step":1},"hpexpireat":{"arity":-6,"flags":["write","fast"],"keyStart":1,"keyStop":1,"step":1},"hpexpiretime":{"arity":-5,"flags":["readonly","fast"],"keyStart":1,"keyStop":1,"step":1},"hpttl":{"arity":-5,"flags":["readonly","fast"],"keyStart":1,"keyStop":1,"step":1},"hrandfield":{"arity":-2,"flags":["readonly"],"keyStart":1,"keyStop":1,"step":1},"hscan":{"arity":-3,"flags":["readonly"],"keyStart":1,"keyStop":1,"step":1},"hset":{"arity":-4,"flags":["write","denyoom","fast"],"keyStart":1,"keyStop":1,"step":1},"hsetex":{"arity":-6,"flags":["write","denyoom","fast"],"keyStart":1,"keyStop":1,"step":1},"hsetnx":{"arity":4,"flags":["write","denyoom","fast"],"keyStart":1,"keyStop":1,"step":1},"hstrlen":{"arity":3,"flags":["readonly","fast"],"keyStart":1,"keyStop":1,"step":1},"httl":{"arity":-5,"flags":["readonly","fast"],"keyStart":1,"keyStop":1,"step":1},"hvals":{"arity":2,"flags":["readonly"],"keyStart":1,"keyStop":1,"step":1},"incr":{"arity":2,"flags":["write","denyoom","fast"],"keyStart":1,"keyStop":1,"step":1},"incrby":{"arity":3,"flags":["write","denyoom","fast"],"keyStart":1,"keyStop":1,"step":1},"incrbyfloat":{"arity":3,"flags":["write","denyoom","fast"],"keyStart":1,"keyStop":1,"step":1},"info":{"arity":-1,"flags":["loading","stale"],"keyStart":0,"keyStop":0,"step":0},"keys":{"arity":2,"flags":["readonly"],"keyStart":0,"keyStop":0,"step":0},"lastsave":{"arity":1,"flags":["loading","stale","fast"],"keyStart":0,"keyStop":0,"step":0},"latency":{"arity":-2,"flags":[],"keyStart":0,"keyStop":0,"step":0},"lcs":{"arity":-3,"flags":["readonly"],"keyStart":1,"keyStop":2,"step":1},"lindex":{"arity":3,"flags":["readonly"],"keyStart":1,"keyStop":1,"step":1},"linsert":{"arity":5,"flags":["write","denyoom"],"keyStart":1,"keyStop":1,"step":1},"llen":{"arity":2,"flags":["readonly","fast"],"keyStart":1,"keyStop":1,"step":1},"lmove":{"arity":5,"flags":["write","denyoom"],"keyStart":1,"keyStop":2,"step":1},"lmpop":{"arity":-4,"flags":["write","movablekeys"],"keyStart":0,"keyStop":0,"step":0},"lolwut":{"arity":-1,"flags":["readonly","fast"],"keyStart":0,"keyStop":0,"step":0},"lpop":{"arity":-2,"flags":["write","fast"],"keyStart":1,"keyStop":1,"step":1},"lpos":{"arity":-3,"flags":["readonly"],"keyStart":1,"keyStop":1,"step":1},"lpush":{"arity":-3,"flags":["write","denyoom","fast"],"keyStart":1,"keyStop":1,"step":1},"lpushx":{"arity":-3,"flags":["write","denyoom","fast"],"keyStart":1,"keyStop":1,"step":1},"lrange":{"arity":4,"flags":["readonly"],"keyStart":1,"keyStop":1,"step":1},"lrem":{"arity":4,"flags":["write"],"keyStart":1,"keyStop":1,"step":1},"lset":{"arity":4,"flags":["write","denyoom"],"keyStart":1,"keyStop":1,"step":1},"ltrim":{"arity":4,"flags":["write"],"keyStart":1,"keyStop":1,"step":1},"memory":{"arity":-2,"flags":[],"keyStart":0,"keyStop":0,"step":0},"mget":{"arity":-2,"flags":["readonly","fast"],"keyStart":1,"keyStop":-1,"step":1},"migrate":{"arity":-6,"flags":["write","movablekeys"],"keyStart":3,"keyStop":3,"step":1},"module":{"arity":-2,"flags":[],"keyStart":0,"keyStop":0,"step":0},"monitor":{"arity":1,"flags":["admin","noscript","loading","stale"],"keyStart":0,"keyStop":0,"step":0},"move":{"arity":3,"flags":["write","fast"],"keyStart":1,"keyStop":1,"step":1},"mset":{"arity":-3,"flags":["write","denyoom"],"keyStart":1,"keyStop":-1,"step":2},"msetnx":{"arity":-3,"flags":["write","denyoom"],"keyStart":1,"keyStop":-1,"step":2},"multi":{"arity":1,"flags":["noscript","loading","stale","fast","allow_busy"],"keyStart":0,"keyStop":0,"step":0},"object":{"arity":-2,"flags":[],"keyStart":0,"keyStop":0,"step":0},"persist":{"arity":2,"flags":["write","fast"],"keyStart":1,"keyStop":1,"step":1},"pexpire":{"arity":-3,"flags":["write","fast"],"keyStart":1,"keyStop":1,"step":1},"pexpireat":{"arity":-3,"flags":["write","fast"],"keyStart":1,"keyStop":1,"step":1},"pexpiretime":{"arity":2,"flags":["readonly","fast"],"keyStart":1,"keyStop":1,"step":1},"pfadd":{"arity":-2,"flags":["write","denyoom","fast"],"keyStart":1,"keyStop":1,"step":1},"pfcount":{"arity":-2,"flags":["readonly"],"keyStart":1,"keyStop":-1,"step":1},"pfdebug":{"arity":3,"flags":["write","denyoom","admin"],"keyStart":2,"keyStop":2,"step":1},"pfmerge":{"arity":-2,"flags":["write","denyoom"],"keyStart":1,"keyStop":-1,"step":1},"pfselftest":{"arity":1,"flags":["admin"],"keyStart":0,"keyStop":0,"step":0},"ping":{"arity":-1,"flags":["fast"],"keyStart":0,"keyStop":0,"step":0},"psetex":{"arity":4,"flags":["write","denyoom"],"keyStart":1,"keyStop":1,"step":1},"psubscribe":{"arity":-2,"flags":["pubsub","noscript","loading","stale"],"keyStart":0,"keyStop":0,"step":0},"psync":{"arity":-3,"flags":["admin","noscript","no_async_loading","no_multi"],"keyStart":0,"keyStop":0,"step":0},"pttl":{"arity":2,"flags":["readonly","fast"],"keyStart":1,"keyStop":1,"step":1},"publish":{"arity":3,"flags":["pubsub","loading","stale","fast"],"keyStart":0,"keyStop":0,"step":0},"pubsub":{"arity":-2,"flags":[],"keyStart":0,"keyStop":0,"step":0},"punsubscribe":{"arity":-1,"flags":["pubsub","noscript","loading","stale"],"keyStart":0,"keyStop":0,"step":0},"quit":{"arity":-1,"flags":["noscript","loading","stale","fast","no_auth","allow_busy"],"keyStart":0,"keyStop":0,"step":0},"randomkey":{"arity":1,"flags":["readonly"],"keyStart":0,"keyStop":0,"step":0},"readonly":{"arity":1,"flags":["loading","stale","fast"],"keyStart":0,"keyStop":0,"step":0},"readwrite":{"arity":1,"flags":["loading","stale","fast"],"keyStart":0,"keyStop":0,"step":0},"rename":{"arity":3,"flags":["write"],"keyStart":1,"keyStop":2,"step":1},"renamenx":{"arity":3,"flags":["write","fast"],"keyStart":1,"keyStop":2,"step":1},"replconf":{"arity":-1,"flags":["admin","noscript","loading","stale","allow_busy"],"keyStart":0,"keyStop":0,"step":0},"replicaof":{"arity":3,"flags":["admin","noscript","stale","no_async_loading"],"keyStart":0,"keyStop":0,"step":0},"reset":{"arity":1,"flags":["noscript","loading","stale","fast","no_auth","allow_busy"],"keyStart":0,"keyStop":0,"step":0},"restore":{"arity":-4,"flags":["write","denyoom"],"keyStart":1,"keyStop":1,"step":1},"restore-asking":{"arity":-4,"flags":["write","denyoom","asking"],"keyStart":1,"keyStop":1,"step":1},"role":{"arity":1,"flags":["noscript","loading","stale","fast"],"keyStart":0,"keyStop":0,"step":0},"rpop":{"arity":-2,"flags":["write","fast"],"keyStart":1,"keyStop":1,"step":1},"rpoplpush":{"arity":3,"flags":["write","denyoom"],"keyStart":1,"keyStop":2,"step":1},"rpush":{"arity":-3,"flags":["write","denyoom","fast"],"keyStart":1,"keyStop":1,"step":1},"rpushx":{"arity":-3,"flags":["write","denyoom","fast"],"keyStart":1,"keyStop":1,"step":1},"sadd":{"arity":-3,"flags":["write","denyoom","fast"],"keyStart":1,"keyStop":1,"step":1},"save":{"arity":1,"flags":["admin","noscript","no_async_loading","no_multi"],"keyStart":0,"keyStop":0,"step":0},"scan":{"arity":-2,"flags":["readonly"],"keyStart":0,"keyStop":0,"step":0},"scard":{"arity":2,"flags":["readonly","fast"],"keyStart":1,"keyStop":1,"step":1},"script":{"arity":-2,"flags":[],"keyStart":0,"keyStop":0,"step":0},"sdiff":{"arity":-2,"flags":["readonly"],"keyStart":1,"keyStop":-1,"step":1},"sdiffstore":{"arity":-3,"flags":["write","denyoom"],"keyStart":1,"keyStop":-1,"step":1},"select":{"arity":2,"flags":["loading","stale","fast"],"keyStart":0,"keyStop":0,"step":0},"set":{"arity":-3,"flags":["write","denyoom"],"keyStart":1,"keyStop":1,"step":1},"setbit":{"arity":4,"flags":["write","denyoom"],"keyStart":1,"keyStop":1,"step":1},"setex":{"arity":4,"flags":["write","denyoom"],"keyStart":1,"keyStop":1,"step":1},"setnx":{"arity":3,"flags":["write","denyoom","fast"],"keyStart":1,"keyStop":1,"step":1},"setrange":{"arity":4,"flags":["write","denyoom"],"keyStart":1,"keyStop":1,"step":1},"shutdown":{"arity":-1,"flags":["admin","noscript","loading","stale","no_multi","allow_busy"],"keyStart":0,"keyStop":0,"step":0},"sinter":{"arity":-2,"flags":["readonly"],"keyStart":1,"keyStop":-1,"step":1},"sintercard":{"arity":-3,"flags":["readonly","movablekeys"],"keyStart":0,"keyStop":0,"step":0},"sinterstore":{"arity":-3,"flags":["write","denyoom"],"keyStart":1,"keyStop":-1,"step":1},"sismember":{"arity":3,"flags":["readonly","fast"],"keyStart":1,"keyStop":1,"step":1},"slaveof":{"arity":3,"flags":["admin","noscript","stale","no_async_loading"],"keyStart":0,"keyStop":0,"step":0},"slowlog":{"arity":-2,"flags":[],"keyStart":0,"keyStop":0,"step":0},"smembers":{"arity":2,"flags":["readonly"],"keyStart":1,"keyStop":1,"step":1},"smismember":{"arity":-3,"flags":["readonly","fast"],"keyStart":1,"keyStop":1,"step":1},"smove":{"arity":4,"flags":["write","fast"],"keyStart":1,"keyStop":2,"step":1},"sort":{"arity":-2,"flags":["write","denyoom","movablekeys"],"keyStart":1,"keyStop":1,"step":1},"sort_ro":{"arity":-2,"flags":["readonly","movablekeys"],"keyStart":1,"keyStop":1,"step":1},"spop":{"arity":-2,"flags":["write","fast"],"keyStart":1,"keyStop":1,"step":1},"spublish":{"arity":3,"flags":["pubsub","loading","stale","fast"],"keyStart":1,"keyStop":1,"step":1},"srandmember":{"arity":-2,"flags":["readonly"],"keyStart":1,"keyStop":1,"step":1},"srem":{"arity":-3,"flags":["write","fast"],"keyStart":1,"keyStop":1,"step":1},"sscan":{"arity":-3,"flags":["readonly"],"keyStart":1,"keyStop":1,"step":1},"ssubscribe":{"arity":-2,"flags":["pubsub","noscript","loading","stale"],"keyStart":1,"keyStop":-1,"step":1},"strlen":{"arity":2,"flags":["readonly","fast"],"keyStart":1,"keyStop":1,"step":1},"subscribe":{"arity":-2,"flags":["pubsub","noscript","loading","stale"],"keyStart":0,"keyStop":0,"step":0},"substr":{"arity":4,"flags":["readonly"],"keyStart":1,"keyStop":1,"step":1},"sunion":{"arity":-2,"flags":["readonly"],"keyStart":1,"keyStop":-1,"step":1},"sunionstore":{"arity":-3,"flags":["write","denyoom"],"keyStart":1,"keyStop":-1,"step":1},"sunsubscribe":{"arity":-1,"flags":["pubsub","noscript","loading","stale"],"keyStart":1,"keyStop":-1,"step":1},"swapdb":{"arity":3,"flags":["write","fast"],"keyStart":0,"keyStop":0,"step":0},"sync":{"arity":1,"flags":["admin","noscript","no_async_loading","no_multi"],"keyStart":0,"keyStop":0,"step":0},"time":{"arity":1,"flags":["loading","stale","fast"],"keyStart":0,"keyStop":0,"step":0},"touch":{"arity":-2,"flags":["readonly","fast"],"keyStart":1,"keyStop":-1,"step":1},"ttl":{"arity":2,"flags":["readonly","fast"],"keyStart":1,"keyStop":1,"step":1},"type":{"arity":2,"flags":["readonly","fast"],"keyStart":1,"keyStop":1,"step":1},"unlink":{"arity":-2,"flags":["write","fast"],"keyStart":1,"keyStop":-1,"step":1},"unsubscribe":{"arity":-1,"flags":["pubsub","noscript","loading","stale"],"keyStart":0,"keyStop":0,"step":0},"unwatch":{"arity":1,"flags":["noscript","loading","stale","fast","allow_busy"],"keyStart":0,"keyStop":0,"step":0},"wait":{"arity":3,"flags":["noscript"],"keyStart":0,"keyStop":0,"step":0},"watch":{"arity":-2,"flags":["noscript","loading","stale","fast","allow_busy"],"keyStart":1,"keyStop":-1,"step":1},"xack":{"arity":-4,"flags":["write","fast"],"keyStart":1,"keyStop":1,"step":1},"xadd":{"arity":-5,"flags":["write","denyoom","fast"],"keyStart":1,"keyStop":1,"step":1},"xautoclaim":{"arity":-6,"flags":["write","fast"],"keyStart":1,"keyStop":1,"step":1},"xclaim":{"arity":-6,"flags":["write","fast"],"keyStart":1,"keyStop":1,"step":1},"xdel":{"arity":-3,"flags":["write","fast"],"keyStart":1,"keyStop":1,"step":1},"xdelex":{"arity":-5,"flags":["write","fast"],"keyStart":1,"keyStop":1,"step":1},"xgroup":{"arity":-2,"flags":[],"keyStart":0,"keyStop":0,"step":0},"xinfo":{"arity":-2,"flags":[],"keyStart":0,"keyStop":0,"step":0},"xlen":{"arity":2,"flags":["readonly","fast"],"keyStart":1,"keyStop":1,"step":1},"xpending":{"arity":-3,"flags":["readonly"],"keyStart":1,"keyStop":1,"step":1},"xrange":{"arity":-4,"flags":["readonly"],"keyStart":1,"keyStop":1,"step":1},"xread":{"arity":-4,"flags":["readonly","blocking","movablekeys"],"keyStart":0,"keyStop":0,"step":0},"xreadgroup":{"arity":-7,"flags":["write","blocking","movablekeys"],"keyStart":0,"keyStop":0,"step":0},"xrevrange":{"arity":-4,"flags":["readonly"],"keyStart":1,"keyStop":1,"step":1},"xsetid":{"arity":-3,"flags":["write","denyoom","fast"],"keyStart":1,"keyStop":1,"step":1},"xtrim":{"arity":-4,"flags":["write"],"keyStart":1,"keyStop":1,"step":1},"zadd":{"arity":-4,"flags":["write","denyoom","fast"],"keyStart":1,"keyStop":1,"step":1},"zcard":{"arity":2,"flags":["readonly","fast"],"keyStart":1,"keyStop":1,"step":1},"zcount":{"arity":4,"flags":["readonly","fast"],"keyStart":1,"keyStop":1,"step":1},"zdiff":{"arity":-3,"flags":["readonly","movablekeys"],"keyStart":0,"keyStop":0,"step":0},"zdiffstore":{"arity":-4,"flags":["write","denyoom","movablekeys"],"keyStart":1,"keyStop":1,"step":1},"zincrby":{"arity":4,"flags":["write","denyoom","fast"],"keyStart":1,"keyStop":1,"step":1},"zinter":{"arity":-3,"flags":["readonly","movablekeys"],"keyStart":0,"keyStop":0,"step":0},"zintercard":{"arity":-3,"flags":["readonly","movablekeys"],"keyStart":0,"keyStop":0,"step":0},"zinterstore":{"arity":-4,"flags":["write","denyoom","movablekeys"],"keyStart":1,"keyStop":1,"step":1},"zlexcount":{"arity":4,"flags":["readonly","fast"],"keyStart":1,"keyStop":1,"step":1},"zmpop":{"arity":-4,"flags":["write","movablekeys"],"keyStart":0,"keyStop":0,"step":0},"zmscore":{"arity":-3,"flags":["readonly","fast"],"keyStart":1,"keyStop":1,"step":1},"zpopmax":{"arity":-2,"flags":["write","fast"],"keyStart":1,"keyStop":1,"step":1},"zpopmin":{"arity":-2,"flags":["write","fast"],"keyStart":1,"keyStop":1,"step":1},"zrandmember":{"arity":-2,"flags":["readonly"],"keyStart":1,"keyStop":1,"step":1},"zrange":{"arity":-4,"flags":["readonly"],"keyStart":1,"keyStop":1,"step":1},"zrangebylex":{"arity":-4,"flags":["readonly"],"keyStart":1,"keyStop":1,"step":1},"zrangebyscore":{"arity":-4,"flags":["readonly"],"keyStart":1,"keyStop":1,"step":1},"zrangestore":{"arity":-5,"flags":["write","denyoom"],"keyStart":1,"keyStop":2,"step":1},"zrank":{"arity":3,"flags":["readonly","fast"],"keyStart":1,"keyStop":1,"step":1},"zrem":{"arity":-3,"flags":["write","fast"],"keyStart":1,"keyStop":1,"step":1},"zremrangebylex":{"arity":4,"flags":["write"],"keyStart":1,"keyStop":1,"step":1},"zremrangebyrank":{"arity":4,"flags":["write"],"keyStart":1,"keyStop":1,"step":1},"zremrangebyscore":{"arity":4,"flags":["write"],"keyStart":1,"keyStop":1,"step":1},"zrevrange":{"arity":-4,"flags":["readonly"],"keyStart":1,"keyStop":1,"step":1},"zrevrangebylex":{"arity":-4,"flags":["readonly"],"keyStart":1,"keyStop":1,"step":1},"zrevrangebyscore":{"arity":-4,"flags":["readonly"],"keyStart":1,"keyStop":1,"step":1},"zrevrank":{"arity":3,"flags":["readonly","fast"],"keyStart":1,"keyStop":1,"step":1},"zscan":{"arity":-3,"flags":["readonly"],"keyStart":1,"keyStop":1,"step":1},"zscore":{"arity":3,"flags":["readonly","fast"],"keyStart":1,"keyStop":1,"step":1},"zunion":{"arity":-3,"flags":["readonly","movablekeys"],"keyStart":0,"keyStop":0,"step":0},"zunionstore":{"arity":-4,"flags":["write","denyoom","movablekeys"],"keyStart":1,"keyStop":1,"step":1}}')},502830,(e,t,r)=>{"use strict";var i=e.e&&e.e.__importDefault||function(e){return e&&e.__esModule?e:{default:e}};Object.defineProperty(r,"__esModule",{value:!0}),r.getKeyIndexes=r.hasFlag=r.exists=r.list=void 0;let n=i(e.r(694760));r.list=Object.keys(n.default);let a={};function s(e){"string"!=typeof e&&(e=String(e));let t=e.indexOf("->");return -1===t?e.length:t}r.list.forEach(e=>{a[e]=n.default[e].flags.reduce(function(e,t){return e[t]=!0,e},{})}),r.exists=function(e,t){return e=(null==t?void 0:t.caseInsensitive)?String(e).toLowerCase():e,!!n.default[e]},r.hasFlag=function(e,t,r){if(!a[e=(null==r?void 0:r.nameCaseInsensitive)?String(e).toLowerCase():e])throw Error("Unknown command "+e);return!!a[e][t]},r.getKeyIndexes=function(e,t,r){e=(null==r?void 0:r.nameCaseInsensitive)?String(e).toLowerCase():e;let i=n.default[e];if(!i)throw Error("Unknown command "+e);if(!Array.isArray(t))throw Error("Expect args to be an array");let a=[],o=!!(r&&r.parseExternalKey),l=(e,t)=>{let r=[],i=Number(e[t]);for(let e=0;e<i;e++)r.push(e+t+1);return r},d=(e,t,r)=>{for(let i=t;i<e.length-1;i+=1)if(String(e[i]).toLowerCase()===r.toLowerCase())return i+1;return null};switch(e){case"zunionstore":case"zinterstore":case"zdiffstore":a.push(0,...l(t,1));break;case"eval":case"evalsha":case"eval_ro":case"evalsha_ro":case"fcall":case"fcall_ro":case"blmpop":case"bzmpop":a.push(...l(t,1));break;case"sintercard":case"lmpop":case"zunion":case"zinter":case"zmpop":case"zintercard":case"zdiff":a.push(...l(t,0));break;case"georadius":{a.push(0);let e=d(t,5,"STORE");e&&a.push(e);let r=d(t,5,"STOREDIST");r&&a.push(r);break}case"georadiusbymember":{a.push(0);let e=d(t,4,"STORE");e&&a.push(e);let r=d(t,4,"STOREDIST");r&&a.push(r);break}case"sort":case"sort_ro":a.push(0);for(let e=1;e<t.length-1;e++){let r=t[e];if("string"!=typeof r)continue;let i=r.toUpperCase();"GET"===i?(e+=1,"#"!==(r=t[e])&&(o?a.push([e,s(r)]):a.push(e))):"BY"===i?(e+=1,o?a.push([e,s(t[e])]):a.push(e)):"STORE"===i&&(e+=1,a.push(e))}break;case"migrate":if(""===t[2])for(let e=5;e<t.length-1;e++){let r=t[e];if("string"==typeof r&&"KEYS"===r.toUpperCase()){for(let r=e+1;r<t.length;r++)a.push(r);break}}else a.push(2);break;case"xreadgroup":case"xread":for(let r=3*("xread"!==e);r<t.length-1;r++)if("STREAMS"===String(t[r]).toUpperCase()){for(let e=r+1;e<=r+(t.length-1-r)/2;e++)a.push(e);break}break;default:if(i.step>0){let e=i.keyStart-1,r=i.keyStop>0?i.keyStop:t.length+i.keyStop+1;for(let t=e;t<r;t+=i.step)a.push(t)}}return a}},305023,(e,t,r)=>{"use strict";let i;function n(e,t){try{let e=i;return i=null,e.apply(this,arguments)}catch(e){return r.errorObj.e=e,r.errorObj}}Object.defineProperty(r,"__esModule",{value:!0}),r.tryCatch=r.errorObj=void 0,r.errorObj={e:{}},r.tryCatch=function(e){return i=e,n}},145594,(e,t,r)=>{"use strict";Object.defineProperty(r,"__esModule",{value:!0});let i=e.r(305023);function n(e){setTimeout(function(){throw e},0)}r.default=function(e,t,r){return"function"==typeof t&&e.then(e=>{let a;(a=void 0!==r&&Object(r).spread&&Array.isArray(e)?i.tryCatch(t).apply(void 0,[null].concat(e)):void 0===e?i.tryCatch(t)(null):i.tryCatch(t)(null,e))===i.errorObj&&n(a.e)},e=>{if(!e){let t=Error(e+"");Object.assign(t,{cause:e}),e=t}let r=i.tryCatch(t)(e);r===i.errorObj&&n(r.e)}),e}},629101,(e,t,r)=>{"use strict";let i=e.r(449719);class n extends Error{get name(){return this.constructor.name}}class a extends n{get name(){return this.constructor.name}}t.exports={RedisError:n,ParserError:class extends n{constructor(e,t,r){i(t),i.strictEqual(typeof r,"number");const n=Error.stackTraceLimit;Error.stackTraceLimit=2,super(e),Error.stackTraceLimit=n,this.offset=r,this.buffer=t}get name(){return this.constructor.name}},ReplyError:class extends n{constructor(e){const t=Error.stackTraceLimit;Error.stackTraceLimit=2,super(e),Error.stackTraceLimit=t}get name(){return this.constructor.name}},AbortError:a,InterruptError:class extends a{get name(){return this.constructor.name}}}},251884,(e,t,r)=>{"use strict";let i=e.r(449719),n=e.r(224361);function a(e){Object.defineProperty(this,"message",{value:e||"",configurable:!0,writable:!0}),Error.captureStackTrace(this,this.constructor)}function s(e,t,r){i(t),i.strictEqual(typeof r,"number"),Object.defineProperty(this,"message",{value:e||"",configurable:!0,writable:!0});let n=Error.stackTraceLimit;Error.stackTraceLimit=2,Error.captureStackTrace(this,this.constructor),Error.stackTraceLimit=n,this.offset=r,this.buffer=t}function o(e){Object.defineProperty(this,"message",{value:e||"",configurable:!0,writable:!0});let t=Error.stackTraceLimit;Error.stackTraceLimit=2,Error.captureStackTrace(this,this.constructor),Error.stackTraceLimit=t}function l(e){Object.defineProperty(this,"message",{value:e||"",configurable:!0,writable:!0}),Error.captureStackTrace(this,this.constructor)}function d(e){Object.defineProperty(this,"message",{value:e||"",configurable:!0,writable:!0}),Error.captureStackTrace(this,this.constructor)}n.inherits(a,Error),Object.defineProperty(a.prototype,"name",{value:"RedisError",configurable:!0,writable:!0}),n.inherits(s,a),Object.defineProperty(s.prototype,"name",{value:"ParserError",configurable:!0,writable:!0}),n.inherits(o,a),Object.defineProperty(o.prototype,"name",{value:"ReplyError",configurable:!0,writable:!0}),n.inherits(l,a),Object.defineProperty(l.prototype,"name",{value:"AbortError",configurable:!0,writable:!0}),n.inherits(d,l),Object.defineProperty(d.prototype,"name",{value:"InterruptError",configurable:!0,writable:!0}),t.exports={RedisError:a,ParserError:s,ReplyError:o,AbortError:l,InterruptError:d}},588275,(e,t,r)=>{"use strict";t.exports=55>process.version.charCodeAt(1)&&46===process.version.charCodeAt(2)?e.r(251884):e.r(629101)},408599,(e,t,r)=>{var i=[0,4129,8258,12387,16516,20645,24774,28903,33032,37161,41290,45419,49548,53677,57806,61935,4657,528,12915,8786,21173,17044,29431,25302,37689,33560,45947,41818,54205,50076,62463,58334,9314,13379,1056,5121,25830,29895,17572,21637,42346,46411,34088,38153,58862,62927,50604,54669,13907,9842,5649,1584,30423,26358,22165,18100,46939,42874,38681,34616,63455,59390,55197,51132,18628,22757,26758,30887,2112,6241,10242,14371,51660,55789,59790,63919,35144,39273,43274,47403,23285,19156,31415,27286,6769,2640,14899,10770,56317,52188,64447,60318,39801,35672,47931,43802,27814,31879,19684,23749,11298,15363,3168,7233,60846,64911,52716,56781,44330,48395,36200,40265,32407,28342,24277,20212,15891,11826,7761,3696,65439,61374,57309,53244,48923,44858,40793,36728,37256,33193,45514,41451,53516,49453,61774,57711,4224,161,12482,8419,20484,16421,28742,24679,33721,37784,41979,46042,49981,54044,58239,62302,689,4752,8947,13010,16949,21012,25207,29270,46570,42443,38312,34185,62830,58703,54572,50445,13538,9411,5280,1153,29798,25671,21540,17413,42971,47098,34713,38840,59231,63358,50973,55100,9939,14066,1681,5808,26199,30326,17941,22068,55628,51565,63758,59695,39368,35305,47498,43435,22596,18533,30726,26663,6336,2273,14466,10403,52093,56156,60223,64286,35833,39896,43963,48026,19061,23124,27191,31254,2801,6864,10931,14994,64814,60687,56684,52557,48554,44427,40424,36297,31782,27655,23652,19525,15522,11395,7392,3265,61215,65342,53085,57212,44955,49082,36825,40952,28183,32310,20053,24180,11923,16050,3793,7920],n=function(e){for(var t,r=0,i=0,n=[],a=e.length;r<a;r++)(t=e.charCodeAt(r))<128?n[i++]=t:(t<2048?n[i++]=t>>6|192:((64512&t)==55296&&r+1<e.length&&(64512&e.charCodeAt(r+1))==56320?(t=65536+((1023&t)<<10)+(1023&e.charCodeAt(++r)),n[i++]=t>>18|240,n[i++]=t>>12&63|128):n[i++]=t>>12|224,n[i++]=t>>6&63|128),n[i++]=63&t|128);return n},a=t.exports=function(e){for(var t,r=0,a=-1,s=0,o=0,l="string"==typeof e?n(e):e,d=l.length;r<d;){if(t=l[r++],-1===a)123===t&&(a=r);else if(125!==t)o=i[(t^o>>8)&255]^o<<8;else if(r-1!==a)return 16383&o;s=i[(t^s>>8)&255]^s<<8}return 16383&s};t.exports.generateMulti=function(e){for(var t=1,r=e.length,i=a(e[0]);t<r;)if(a(e[t++])!==i)return -1;return i}},137424,(e,t,r)=>{"use strict";Object.defineProperty(r,"__esModule",{value:!0}),r.parseBlockOption=r.parseSecondsArgument=void 0;let i=e=>{if("number"==typeof e)return e;if(Buffer.isBuffer(e))return i(e.toString());if("string"==typeof e){let t=Number(e);return Number.isFinite(t)?t:void 0}},n=e=>"string"==typeof e?e:Buffer.isBuffer(e)?e.toString():void 0;r.parseSecondsArgument=e=>{let t=i(e);if(void 0!==t)return t<=0?0:1e3*t},r.parseBlockOption=e=>{for(let t=0;t<e.length;t++){let r=n(e[t]);if(r&&"block"===r.toLowerCase()){let r=i(e[t+1]);if(void 0===r)return;if(r<=0)return 0;return r}}return null}},786820,(e,t,r)=>{"use strict";Object.defineProperty(r,"__esModule",{value:!0});let i=e.r(502830),n=e.r(408599),a=e.r(145594),s=e.r(124814),o=e.r(137424);class l{constructor(e,t=[],r={},i){if(this.name=e,this.inTransaction=!1,this.isResolved=!1,this.transformed=!1,this.replyEncoding=r.replyEncoding,this.errorStack=r.errorStack,this.args=t.flat(),this.callback=i,this.initPromise(),r.keyPrefix){const e=r.keyPrefix instanceof Buffer;let t=e?r.keyPrefix:null;this._iterateKeys(i=>i instanceof Buffer?(null===t&&(t=Buffer.from(r.keyPrefix)),Buffer.concat([t,i])):e?Buffer.concat([r.keyPrefix,Buffer.from(String(i))]):r.keyPrefix+i)}r.readOnly&&(this.isReadOnly=!0)}static checkFlag(e,t){return t=t.toLowerCase(),!!this.getFlagMap()[e][t]}static setArgumentTransformer(e,t){this._transformer.argument[e]=t}static setReplyTransformer(e,t){this._transformer.reply[e]=t}static getFlagMap(){return this.flagMap||(this.flagMap=Object.keys(l.FLAGS).reduce((e,t)=>(e[t]={},l.FLAGS[t].forEach(r=>{e[t][r]=!0}),e),{})),this.flagMap}getSlot(){if(void 0===this.slot){let e=this.getKeys()[0];this.slot=null==e?null:n(e)}return this.slot}getKeys(){return this._iterateKeys()}toWritable(e){let t,r="*"+(this.args.length+1)+"\r\n$"+Buffer.byteLength(this.name)+"\r\n"+this.name+"\r\n";if(this.bufferMode){let e=new c;e.push(r);for(let t=0;t<this.args.length;++t){let r=this.args[t];r instanceof Buffer?0===r.length?e.push("$0\r\n\r\n"):(e.push("$"+r.length+"\r\n"),e.push(r),e.push("\r\n")):e.push("$"+Buffer.byteLength(r)+"\r\n"+r+"\r\n")}t=e.toBuffer()}else{t=r;for(let e=0;e<this.args.length;++e){let r=this.args[e];t+="$"+Buffer.byteLength(r)+"\r\n"+r+"\r\n"}}return t}stringifyArguments(){for(let e=0;e<this.args.length;++e){let t=this.args[e];"string"==typeof t||(t instanceof Buffer?this.bufferMode=!0:this.args[e]=(0,s.toArg)(t))}}transformReply(e){this.replyEncoding&&(e=(0,s.convertBufferToString)(e,this.replyEncoding));let t=l._transformer.reply[this.name];return t&&(e=t(e)),e}setTimeout(e){this._commandTimeoutTimer||(this._commandTimeoutTimer=setTimeout(()=>{this.isResolved||this.reject(Error("Command timed out"))},e))}setBlockingTimeout(e){if(e<=0)return;this._blockingTimeoutTimer&&(clearTimeout(this._blockingTimeoutTimer),this._blockingTimeoutTimer=void 0);let t=Date.now();void 0===this._blockingDeadline&&(this._blockingDeadline=t+e);let r=this._blockingDeadline-t;r<=0?this.resolve(null):this._blockingTimeoutTimer=setTimeout(()=>{if(this.isResolved){this._blockingTimeoutTimer=void 0;return}this._blockingTimeoutTimer=void 0,this.resolve(null)},r)}extractBlockingTimeout(){let e=this.args;if(!e||0===e.length)return;let t=this.name.toLowerCase();return l.checkFlag("LAST_ARG_TIMEOUT_COMMANDS",t)?(0,o.parseSecondsArgument)(e[e.length-1]):l.checkFlag("FIRST_ARG_TIMEOUT_COMMANDS",t)?(0,o.parseSecondsArgument)(e[0]):l.checkFlag("BLOCK_OPTION_COMMANDS",t)?(0,o.parseBlockOption)(e):void 0}_clearTimers(){let e=this._commandTimeoutTimer;e&&(clearTimeout(e),delete this._commandTimeoutTimer);let t=this._blockingTimeoutTimer;t&&(clearTimeout(t),delete this._blockingTimeoutTimer)}initPromise(){let e=new Promise((e,t)=>{if(!this.transformed){this.transformed=!0;let e=l._transformer.argument[this.name];e&&(this.args=e(this.args)),this.stringifyArguments()}this.resolve=this._convertValue(e),this.reject=e=>{this._clearTimers(),this.errorStack?t((0,s.optimizeErrorStack)(e,this.errorStack.stack,"/ROOT/node_modules/.pnpm/ioredis@5.10.1/node_modules/ioredis/built")):t(e)}});this.promise=(0,a.default)(e,this.callback)}_iterateKeys(e=e=>e){if(void 0===this.keys&&(this.keys=[],(0,i.exists)(this.name,{caseInsensitive:!0})))for(let t of(0,i.getKeyIndexes)(this.name,this.args,{nameCaseInsensitive:!0}))this.args[t]=e(this.args[t]),this.keys.push(this.args[t]);return this.keys}_convertValue(e){return t=>{try{this._clearTimers(),e(this.transformReply(t)),this.isResolved=!0}catch(e){this.reject(e)}return this.promise}}}r.default=l,l.FLAGS={VALID_IN_SUBSCRIBER_MODE:["subscribe","psubscribe","unsubscribe","punsubscribe","ssubscribe","sunsubscribe","ping","quit"],VALID_IN_MONITOR_MODE:["monitor","auth"],ENTER_SUBSCRIBER_MODE:["subscribe","psubscribe","ssubscribe"],EXIT_SUBSCRIBER_MODE:["unsubscribe","punsubscribe","sunsubscribe"],WILL_DISCONNECT:["quit"],HANDSHAKE_COMMANDS:["auth","select","client","readonly","info"],IGNORE_RECONNECT_ON_ERROR:["client"],BLOCKING_COMMANDS:["blpop","brpop","brpoplpush","blmove","bzpopmin","bzpopmax","bzmpop","blmpop","xread","xreadgroup"],LAST_ARG_TIMEOUT_COMMANDS:["blpop","brpop","brpoplpush","blmove","bzpopmin","bzpopmax"],FIRST_ARG_TIMEOUT_COMMANDS:["bzmpop","blmpop"],BLOCK_OPTION_COMMANDS:["xread","xreadgroup"]},l._transformer={argument:{},reply:{}};let d=function(e){if(1===e.length){if(e[0]instanceof Map)return(0,s.convertMapToArray)(e[0]);if("object"==typeof e[0]&&null!==e[0])return(0,s.convertObjectToArray)(e[0])}return e},u=function(e){if(2===e.length){if(e[1]instanceof Map)return[e[0]].concat((0,s.convertMapToArray)(e[1]));if("object"==typeof e[1]&&null!==e[1])return[e[0]].concat((0,s.convertObjectToArray)(e[1]))}return e};l.setArgumentTransformer("mset",d),l.setArgumentTransformer("msetnx",d),l.setArgumentTransformer("hset",u),l.setArgumentTransformer("hmset",u),l.setReplyTransformer("hgetall",function(e){if(Array.isArray(e)){let t={};for(let r=0;r<e.length;r+=2){let i=e[r],n=e[r+1];i in t?Object.defineProperty(t,i,{value:n,configurable:!0,enumerable:!0,writable:!0}):t[i]=n}return t}return e});class c{constructor(){this.length=0,this.items=[]}push(e){this.length+=Buffer.byteLength(e),this.items.push(e)}toBuffer(){let e=Buffer.allocUnsafe(this.length),t=0;for(let r of this.items){let i=Buffer.byteLength(r);Buffer.isBuffer(r)?r.copy(e,t):e.write(r,t,i),t+=i}return e}}},358382,(e,t,r)=>{"use strict";Object.defineProperty(r,"__esModule",{value:!0});let i=e.r(588275);class n extends i.RedisError{constructor(e,t){super(e),this.lastNodeError=t,Error.captureStackTrace(this,this.constructor)}get name(){return this.constructor.name}}r.default=n,n.defaultMessage="Failed to refresh slots cache."},809780,(e,t,r)=>{"use strict";Object.defineProperty(r,"__esModule",{value:!0});let i=e.r(688947);class n extends i.Readable{constructor(e){super(e),this.opt=e,this._redisCursor="0",this._redisDrained=!1}_read(){if(this._redisDrained)return void this.push(null);let e=[this._redisCursor];this.opt.key&&e.unshift(this.opt.key),this.opt.match&&e.push("MATCH",this.opt.match),this.opt.type&&e.push("TYPE",this.opt.type),this.opt.count&&e.push("COUNT",String(this.opt.count)),this.opt.noValues&&e.push("NOVALUES"),this.opt.redis[this.opt.command](e,(e,t)=>{e?this.emit("error",e):(this._redisCursor=t[0]instanceof Buffer?t[0].toString():t[0],"0"===this._redisCursor&&(this._redisDrained=!0),this.push(t[1]))})}close(){this._redisDrained=!0}}r.default=n},274310,(e,t,r)=>{"use strict";Object.defineProperty(r,"__esModule",{value:!0}),r.executeWithAutoPipelining=r.getFirstValueInFlattenedArray=r.shouldUseAutoPipelining=r.notAllowedAutoPipelineCommands=r.kCallbacks=r.kExec=void 0;let i=e.r(341967),n=e.r(408599),a=e.r(145594),s=e.r(502830);function o(e){for(let t=0;t<e.length;t++){let r=e[t];if("string"==typeof r)return r;if(Array.isArray(r)||(0,i.isArguments)(r)){if(0===r.length)continue;return r[0]}let n=[r].flat();if(n.length>0)return n[0]}}r.kExec=Symbol("exec"),r.kCallbacks=Symbol("callbacks"),r.notAllowedAutoPipelineCommands=["auth","info","script","quit","cluster","pipeline","multi","subscribe","psubscribe","unsubscribe","unpsubscribe","select","client"],r.shouldUseAutoPipelining=function(e,t,i){return t&&e.options.enableAutoPipelining&&!e.isPipeline&&!r.notAllowedAutoPipelineCommands.includes(i)&&!e.options.autoPipeliningIgnoredCommands.includes(i)},r.getFirstValueInFlattenedArray=o,r.executeWithAutoPipelining=function e(t,l,d,u,c){if(t.isCluster&&!t.slots.length)return"wait"===t.status&&t.connect().catch(i.noop),(0,a.default)(new Promise(function(r,i){t.delayUntilReady(n=>{n?i(n):e(t,l,d,u,null).then(r,i)})}),c);let p=t.options.keyPrefix||"",h=t.isCluster?t.slots[n(`${p}${o(u)}`)].join(","):"main";if(t.isCluster&&"master"!==t.options.scaleReads&&(h+=(0,s.exists)(d)&&(0,s.hasFlag)(d,"readonly")?":read":":write"),!t._autoPipelines.has(h)){let e=t.pipeline();e[r.kExec]=!1,e[r.kCallbacks]=[],t._autoPipelines.set(h,e)}let m=t._autoPipelines.get(h);m[r.kExec]||(m[r.kExec]=!0,setImmediate(function e(t,i){if(t._runningAutoPipelines.has(i)||!t._autoPipelines.has(i))return;t._runningAutoPipelines.add(i);let n=t._autoPipelines.get(i);t._autoPipelines.delete(i);let a=n[r.kCallbacks];n[r.kCallbacks]=null,n.exec(function(r,n){if(t._runningAutoPipelines.delete(i),r)for(let e=0;e<a.length;e++)process.nextTick(a[e],r);else for(let e=0;e<a.length;e++)process.nextTick(a[e],...n[e]);t._autoPipelines.has(i)&&e(t,i)})},t,h));let y=new Promise(function(e,t){m[r.kCallbacks].push(function(r,i){r?t(r):e(i)}),"call"===l&&u.unshift(d),m[l](...u)});return(0,a.default)(y,c)}},320475,(e,t,r)=>{"use strict";Object.defineProperty(r,"__esModule",{value:!0});let i=e.r(254799),n=e.r(786820),a=e.r(145594);r.default=class{constructor(e,t=null,r="",a=!1){this.lua=e,this.numberOfKeys=t,this.keyPrefix=r,this.readOnly=a,this.sha=(0,i.createHash)("sha1").update(e).digest("hex");const s=this.sha,o=new WeakSet;this.Command=class extends n.default{toWritable(t){let r=this.reject;return this.reject=e=>{-1!==e.message.indexOf("NOSCRIPT")&&o.delete(t),r.call(this,e)},o.has(t)?"eval"===this.name&&(this.name="evalsha",this.args[0]=s):(o.add(t),this.name="eval",this.args[0]=e),super.toWritable(t)}}}execute(e,t,r,i){"number"==typeof this.numberOfKeys&&t.unshift(this.numberOfKeys),this.keyPrefix&&(r.keyPrefix=this.keyPrefix),this.readOnly&&(r.readOnly=!0);let n=new this.Command("evalsha",[this.sha,...t],r);return n.promise=n.promise.catch(i=>{if(-1===i.message.indexOf("NOSCRIPT"))throw i;let n=new this.Command("evalsha",[this.sha,...t],r);return(e.isPipeline?e.redis:e).sendCommand(n)}),(0,a.default)(n.promise,i),e.sendCommand(n)}}},31847,(e,t,r)=>{"use strict";Object.defineProperty(r,"__esModule",{value:!0});let i=e.r(502830),n=e.r(274310),a=e.r(786820),s=e.r(320475);class o{constructor(){this.options={},this.scriptsSet={},this.addedBuiltinSet=new Set}getBuiltinCommands(){return l.slice(0)}createBuiltinCommand(e){return{string:d(null,e,"utf8"),buffer:d(null,e,null)}}addBuiltinCommand(e){this.addedBuiltinSet.add(e),this[e]=d(e,e,"utf8"),this[e+"Buffer"]=d(e+"Buffer",e,null)}defineCommand(e,t){let r=new s.default(t.lua,t.numberOfKeys,this.options.keyPrefix,t.readOnly);this.scriptsSet[e]=r,this[e]=u(e,e,r,"utf8"),this[e+"Buffer"]=u(e+"Buffer",e,r,null)}sendCommand(e,t,r){throw Error('"sendCommand" is not implemented')}}let l=i.list.filter(e=>"monitor"!==e);function d(e,t,r){return void 0===r&&(r=t,t=null),function(...i){let s=t||i.shift(),o=i[i.length-1];"function"==typeof o?i.pop():o=void 0;let l={errorStack:this.options.showFriendlyErrorStack?Error():void 0,keyPrefix:this.options.keyPrefix,replyEncoding:r};return(0,n.shouldUseAutoPipelining)(this,e,s)?(0,n.executeWithAutoPipelining)(this,e,s,i,o):this.sendCommand(new a.default(s,i,l,o))}}function u(e,t,r,i){return function(...a){let s="function"==typeof a[a.length-1]?a.pop():void 0,o={replyEncoding:i};return(this.options.showFriendlyErrorStack&&(o.errorStack=Error()),(0,n.shouldUseAutoPipelining)(this,e,t))?(0,n.executeWithAutoPipelining)(this,e,t,a,s):r.execute(this,a,o,s)}}l.push("sentinel"),l.forEach(function(e){o.prototype[e]=d(e,e,"utf8"),o.prototype[e+"Buffer"]=d(e+"Buffer",e,null)}),o.prototype.call=d("call","utf8"),o.prototype.callBuffer=d("callBuffer",null),o.prototype.send_command=o.prototype.call,r.default=o},529400,(e,t,r)=>{"use strict";Object.defineProperty(r,"__esModule",{value:!0});let i=e.r(408599),n=e.r(502830),a=e.r(145594),s=e.r(224361),o=e.r(786820),l=e.r(124814),d=e.r(31847);class u extends d.default{constructor(e){super(),this.redis=e,this.isPipeline=!0,this.replyPending=0,this._queue=[],this._result=[],this._transactions=0,this._shaToScript={},this.isCluster="Cluster"===this.redis.constructor.name||this.redis.isCluster,this.options=e.options,Object.keys(e.scriptsSet).forEach(t=>{let r=e.scriptsSet[t];this._shaToScript[r.sha]=r,this[t]=e[t],this[t+"Buffer"]=e[t+"Buffer"]}),e.addedBuiltinSet.forEach(t=>{this[t]=e[t],this[t+"Buffer"]=e[t+"Buffer"]}),this.promise=new Promise((e,t)=>{this.resolve=e,this.reject=t});const t=this;Object.defineProperty(this,"length",{get:function(){return t._queue.length}})}fillResult(e,t){if("exec"===this._queue[t].name&&Array.isArray(e[1])){let r=e[1].length;for(let i=0;i<r;i++){if(e[1][i]instanceof Error)continue;let n=this._queue[t-(r-i)];try{e[1][i]=n.transformReply(e[1][i])}catch(t){e[1][i]=t}}}if(this._result[t]=e,--this.replyPending)return;if(this.isCluster){let e,t=!0;for(let r=0;r<this._result.length;++r){let i=this._result[r][0],a=this._queue[r];if(i){if("exec"===a.name&&"EXECABORT Transaction discarded because of previous errors."===i.message)continue;if(e){if(e.name!==i.name||e.message!==i.message){t=!1;break}}else e={name:i.name,message:i.message}}else if(!a.inTransaction&&!((0,n.exists)(a.name,{caseInsensitive:!0})&&(0,n.hasFlag)(a.name,"readonly",{nameCaseInsensitive:!0}))){t=!1;break}}if(e&&t){let t=this,r=e.message.split(" "),i=this._queue,n=!1;this._queue=[];for(let e=0;e<i.length;++e){if("ASK"===r[0]&&!n&&"asking"!==i[e].name&&(!i[e-1]||"asking"!==i[e-1].name)){let e=new o.default("asking");e.ignore=!0,this.sendCommand(e)}i[e].initPromise(),this.sendCommand(i[e]),n=i[e].inTransaction}let a=!0;void 0===this.leftRedirections&&(this.leftRedirections={});let s=function(){t.exec()},l=this.redis;if(l.handleError(e,this.leftRedirections,{moved:function(e,i){t.preferKey=i,l.slots[r[1]]?l.slots[r[1]][0]!==i&&(l.slots[r[1]]=[i]):l.slots[r[1]]=[i],l._groupsBySlot[r[1]]=l._groupsIds[l.slots[r[1]].join(";")],l.refreshSlotsCache(),t.exec()},ask:function(e,r){t.preferKey=r,t.exec()},tryagain:s,clusterDown:s,connectionClosed:s,maxRedirections:()=>{a=!1},defaults:()=>{a=!1}}),a)return}}let r=0;for(let e=0;e<this._queue.length-r;++e)this._queue[e+r].ignore&&(r+=1),this._result[e]=this._result[e+r];this.resolve(this._result.slice(0,this._result.length-r))}sendCommand(e){this._transactions>0&&(e.inTransaction=!0);let t=this._queue.length;return e.pipelineIndex=t,e.promise.then(e=>{this.fillResult([null,e],t)}).catch(e=>{this.fillResult([e],t)}),this._queue.push(e),this}addBatch(e){let t,r,i;for(let n=0;n<e.length;++n)r=(t=e[n])[0],i=t.slice(1),this[r].apply(this,i);return this}}r.default=u;let c=u.prototype.multi;u.prototype.multi=function(){return this._transactions+=1,c.apply(this,arguments)};let p=u.prototype.execBuffer;u.prototype.execBuffer=(0,s.deprecate)(function(){return this._transactions>0&&(this._transactions-=1),p.apply(this,arguments)},"Pipeline#execBuffer: Use Pipeline#exec instead"),u.prototype.exec=function(e){let t;if(this.isCluster&&!this.redis.slots.length)return"wait"===this.redis.status&&this.redis.connect().catch(l.noop),e&&!this.nodeifiedPromise&&(this.nodeifiedPromise=!0,(0,a.default)(this.promise,e)),this.redis.delayUntilReady(t=>{t?this.reject(t):this.exec(e)}),this.promise;if(this._transactions>0)return this._transactions-=1,p.apply(this,arguments);if(this.nodeifiedPromise||(this.nodeifiedPromise=!0,(0,a.default)(this.promise,e)),this._queue.length||this.resolve([]),this.isCluster){let e=[];for(let t=0;t<this._queue.length;t++){let r=this._queue[t].getKeys();if(r.length&&e.push(r[0]),r.length&&0>i.generateMulti(r))return this.reject(Error("All the keys in a pipeline command should belong to the same slot")),this.promise}if(e.length){if((t=function(e,t){let r=i(t[0]),n=e._groupsBySlot[r];for(let r=1;r<t.length;r++)if(e._groupsBySlot[i(t[r])]!==n)return -1;return r}(this.redis,e))<0)return this.reject(Error("All keys in the pipeline should belong to the same slots allocation group")),this.promise}else t=16384*Math.random()|0}let r=this;return function(){let e,i,n=r.replyPending=r._queue.length;r.isCluster&&(e={slot:t,redis:r.redis.connectionPool.nodes.all[r.preferKey]});let a="",s={isPipeline:!0,destination:r.isCluster?e:{redis:r.redis},write(e){"string"!=typeof e?(i||(i=[]),a&&(i.push(Buffer.from(a,"utf8")),a=""),i.push(e)):a+=e,--n||(i?(a&&i.push(Buffer.from(a,"utf8")),s.destination.redis.stream.write(Buffer.concat(i))):s.destination.redis.stream.write(a),n=r._queue.length,a="",i=void 0)}};for(let t=0;t<r._queue.length;++t)r.redis.sendCommand(r._queue[t],s,e);r.promise}(),this.promise}},275236,(e,t,r)=>{"use strict";Object.defineProperty(r,"__esModule",{value:!0}),r.addTransactionSupport=void 0;let i=e.r(124814),n=e.r(145594),a=e.r(529400);r.addTransactionSupport=function(e){e.pipeline=function(e){let t=new a.default(this);return Array.isArray(e)&&t.addBatch(e),t};let{multi:t}=e;e.multi=function(e,r){if(void 0!==r||Array.isArray(e)||(r=e,e=null),r&&!1===r.pipeline)return t.call(this);let s=new a.default(this);s.multi(),Array.isArray(e)&&s.addBatch(e);let o=s.exec;s.exec=function(e){if(this.isCluster&&!this.redis.slots.length)return"wait"===this.redis.status&&this.redis.connect().catch(i.noop),(0,n.default)(new Promise((e,t)=>{this.redis.delayUntilReady(r=>{r?t(r):this.exec(s).then(e,t)})}),e);if(this._transactions>0&&o.call(s),this.nodeifiedPromise)return o.call(s);let t=o.call(s);return(0,n.default)(t.then(function(e){let t=e[e.length-1];if(void 0===t)throw Error("Pipeline cannot be used to send any commands when the `exec()` has been called on it.");if(t[0]){t[0].previousErrors=[];for(let r=0;r<e.length-1;++r)e[r][0]&&t[0].previousErrors.push(e[r][0]);throw t[0]}return(0,i.wrapMultiResult)(t[1])}),e)};let{execBuffer:l}=s;return s.execBuffer=function(e){return this._transactions>0&&l.call(s),s.exec(e)},s};let{exec:r}=e;e.exec=function(e){return(0,n.default)(r.call(this).then(function(e){return Array.isArray(e)&&(e=(0,i.wrapMultiResult)(e)),e}),e)}}},191905,(e,t,r)=>{"use strict";Object.defineProperty(r,"__esModule",{value:!0}),r.default=function(e,t){Object.getOwnPropertyNames(t.prototype).forEach(r=>{Object.defineProperty(e.prototype,r,Object.getOwnPropertyDescriptor(t.prototype,r))})}},644290,(e,t,r)=>{"use strict";Object.defineProperty(r,"__esModule",{value:!0}),r.DEFAULT_CLUSTER_OPTIONS=void 0;let i=e.r(679594);r.DEFAULT_CLUSTER_OPTIONS={clusterRetryStrategy:e=>Math.min(100+2*e,2e3),enableOfflineQueue:!0,enableReadyCheck:!0,scaleReads:"master",maxRedirections:16,retryDelayOnMoved:0,retryDelayOnFailover:100,retryDelayOnClusterDown:100,retryDelayOnTryAgain:100,slotsRefreshTimeout:1e3,useSRVRecords:!1,resolveSrv:i.resolveSrv,dnsLookup:i.lookup,enableAutoPipelining:!1,autoPipeliningIgnoredCommands:[],shardedSubscribers:!1}},923239,(e,t,r)=>{"use strict";Object.defineProperty(r,"__esModule",{value:!0}),r.getConnectionName=r.weightSrvRecords=r.groupSrvRecords=r.getUniqueHostnamesFromOptions=r.normalizeNodeOptions=r.nodeKeyToRedisOptions=r.getNodeKey=void 0;let i=e.r(124814),n=e.r(504446);r.getNodeKey=function(e){return e.port=e.port||6379,e.host=e.host||"127.0.0.1",e.host+":"+e.port},r.nodeKeyToRedisOptions=function(e){let t=e.lastIndexOf(":");if(-1===t)throw Error(`Invalid node key ${e}`);return{host:e.slice(0,t),port:Number(e.slice(t+1))}},r.normalizeNodeOptions=function(e){return e.map(e=>{let t={};if("object"==typeof e)Object.assign(t,e);else if("string"==typeof e)Object.assign(t,(0,i.parseURL)(e));else if("number"==typeof e)t.port=e;else throw Error("Invalid argument "+e);return"string"==typeof t.port&&(t.port=parseInt(t.port,10)),delete t.db,t.port||(t.port=6379),t.host||(t.host="127.0.0.1"),(0,i.resolveTLSProfile)(t)})},r.getUniqueHostnamesFromOptions=function(e){let t={};return e.forEach(e=>{t[e.host]=!0}),Object.keys(t).filter(e=>!(0,n.isIP)(e))},r.groupSrvRecords=function(e){let t={};for(let r of e)t.hasOwnProperty(r.priority)?(t[r.priority].totalWeight+=r.weight,t[r.priority].records.push(r)):t[r.priority]={totalWeight:r.weight,records:[r]};return t},r.weightSrvRecords=function(e){if(1===e.records.length)return e.totalWeight=0,e.records.shift();let t=Math.floor(Math.random()*(e.totalWeight+e.records.length)),r=0;for(let[i,n]of e.records.entries())if((r+=1+n.weight)>t)return e.totalWeight-=n.weight,e.records.splice(i,1),n},r.getConnectionName=function(e,t){let r=`ioredis-cluster(${e})`;return t?`${r}:${t}`:r}},525454,(e,t,r)=>{"use strict";Object.defineProperty(r,"__esModule",{value:!0});let i=e.r(923239),n=e.r(124814),a=e.r(719788),s=(0,n.Debug)("cluster:subscriber");r.default=class{constructor(e,t,r=!1){this.connectionPool=e,this.emitter=t,this.isSharded=r,this.started=!1,this.subscriber=null,this.slotRange=[],this.onSubscriberEnd=()=>{this.started?(s("subscriber has disconnected, selecting a new one..."),this.selectSubscriber()):s("subscriber has disconnected, but ClusterSubscriber is not started, so not reconnecting.")},this.connectionPool.on("-node",(e,t)=>{this.started&&this.subscriber&&(0,i.getNodeKey)(this.subscriber.options)===t&&(s("subscriber has left, selecting a new one..."),this.selectSubscriber())}),this.connectionPool.on("+node",()=>{this.started&&!this.subscriber&&(s("a new node is discovered and there is no subscriber, selecting a new one..."),this.selectSubscriber())})}getInstance(){return this.subscriber}associateSlotRange(e){return this.isSharded&&(this.slotRange=e),this.slotRange}start(){this.started=!0,this.selectSubscriber(),s("started")}stop(){this.started=!1,this.subscriber&&(this.subscriber.disconnect(),this.subscriber=null)}isStarted(){return this.started}selectSubscriber(){let e=this.lastActiveSubscriber;e&&(e.off("end",this.onSubscriberEnd),e.disconnect()),this.subscriber&&(this.subscriber.off("end",this.onSubscriberEnd),this.subscriber.disconnect());let t=(0,n.sample)(this.connectionPool.getNodes());if(!t){s("selecting subscriber failed since there is no node discovered in the cluster yet"),this.subscriber=null;return}let{options:r}=t;s("selected a subscriber %s:%s",r.host,r.port);let o="subscriber";this.isSharded&&(o="ssubscriber"),this.subscriber=new a.default({port:r.port,host:r.host,username:r.username,password:r.password,enableReadyCheck:!0,connectionName:(0,i.getConnectionName)(o,r.connectionName),lazyConnect:!0,tls:r.tls,retryStrategy:null}),this.subscriber.on("error",n.noop),this.subscriber.on("moved",()=>{this.emitter.emit("forceRefresh")}),this.subscriber.once("end",this.onSubscriberEnd);let l={subscribe:[],psubscribe:[],ssubscribe:[]};if(e){let t=e.condition||e.prevCondition;t&&t.subscriber&&(l.subscribe=t.subscriber.channels("subscribe"),l.psubscribe=t.subscriber.channels("psubscribe"),l.ssubscribe=t.subscriber.channels("ssubscribe"))}if(l.subscribe.length||l.psubscribe.length||l.ssubscribe.length){let e=0;for(let t of["subscribe","psubscribe","ssubscribe"]){let r=l[t];if(0!=r.length)if(s("%s %d channels",t,r.length),"ssubscribe"===t)for(let i of r)e+=1,this.subscriber[t](i).then(()=>{--e||(this.lastActiveSubscriber=this.subscriber)}).catch(()=>{s("failed to ssubscribe to channel: %s",i)});else e+=1,this.subscriber[t](r).then(()=>{--e||(this.lastActiveSubscriber=this.subscriber)}).catch(()=>{s("failed to %s %d channels",t,r.length)})}}else this.lastActiveSubscriber=this.subscriber;for(let e of["message","messageBuffer"])this.subscriber.on(e,(t,r)=>{this.emitter.emit(e,t,r)});for(let e of["pmessage","pmessageBuffer"])this.subscriber.on(e,(t,r,i)=>{this.emitter.emit(e,t,r,i)});if(!0==this.isSharded)for(let e of["smessage","smessageBuffer"])this.subscriber.on(e,(t,r)=>{this.emitter.emit(e,t,r)})}}},988778,(e,t,r)=>{"use strict";Object.defineProperty(r,"__esModule",{value:!0});let i=e.r(427699),n=e.r(124814),a=e.r(923239),s=e.r(719788),o=(0,n.Debug)("cluster:connectionPool");class l extends i.EventEmitter{constructor(e){super(),this.redisOptions=e,this.nodes={all:{},master:{},slave:{}},this.specifiedOptions={}}getNodes(e="all"){let t=this.nodes[e];return Object.keys(t).map(e=>t[e])}getInstanceByKey(e){return this.nodes.all[e]}getSampleInstance(e){let t=Object.keys(this.nodes[e]),r=(0,n.sample)(t);return this.nodes[e][r]}addMasterNode(e){let t=(0,a.getNodeKey)(e.options),r=this.createRedisFromOptions(e,e.options.readOnly);return!e.options.readOnly&&(this.nodes.all[t]=r,this.nodes.master[t]=r,!0)}createRedisFromOptions(e,t){return new s.default((0,n.defaults)({retryStrategy:null,enableOfflineQueue:!0,readOnly:t},e,this.redisOptions,{lazyConnect:!0}))}findOrCreate(e,t=!1){let r,i=(0,a.getNodeKey)(e);return t=!!t,this.specifiedOptions[i]?Object.assign(e,this.specifiedOptions[i]):this.specifiedOptions[i]=e,this.nodes.all[i]?(r=this.nodes.all[i]).options.readOnly!==t&&(r.options.readOnly=t,o("Change role of %s to %s",i,t?"slave":"master"),r[t?"readonly":"readwrite"]().catch(n.noop),t?(delete this.nodes.master[i],this.nodes.slave[i]=r):(delete this.nodes.slave[i],this.nodes.master[i]=r)):(o("Connecting to %s as %s",i,t?"slave":"master"),r=this.createRedisFromOptions(e,t),this.nodes.all[i]=r,this.nodes[t?"slave":"master"][i]=r,r.once("end",()=>{this.removeNode(i),this.emit("-node",r,i),Object.keys(this.nodes.all).length||this.emit("drain")}),this.emit("+node",r,i),r.on("error",function(e){this.emit("nodeError",e,i)})),r}reset(e){o("Reset with %O",e);let t={};e.forEach(e=>{let r=(0,a.getNodeKey)(e);e.readOnly&&t[r]||(t[r]=e)}),Object.keys(this.nodes.all).forEach(e=>{t[e]||(o("Disconnect %s because the node does not hold any slot",e),this.nodes.all[e].disconnect(),this.removeNode(e))}),Object.keys(t).forEach(e=>{let r=t[e];this.findOrCreate(r,r.readOnly)})}removeNode(e){let{nodes:t}=this;t.all[e]&&(o("Remove %s from the pool",e),delete t.all[e]),delete t.master[e],delete t.slave[e]}}r.default=l},281787,(e,t,r)=>{"use strict";function i(e,t){var t=t||{};this._capacity=t.capacity,this._head=0,this._tail=0,Array.isArray(e)?this._fromArray(e):(this._capacityMask=3,this._list=[,,,,])}i.prototype.peekAt=function(e){var t=e;if(t===(0|t)){var r=this.size();if(!(t>=r)&&!(t<-r))return t<0&&(t+=r),t=this._head+t&this._capacityMask,this._list[t]}},i.prototype.get=function(e){return this.peekAt(e)},i.prototype.peek=function(){if(this._head!==this._tail)return this._list[this._head]},i.prototype.peekFront=function(){return this.peek()},i.prototype.peekBack=function(){return this.peekAt(-1)},Object.defineProperty(i.prototype,"length",{get:function(){return this.size()}}),i.prototype.size=function(){return this._head===this._tail?0:this._head<this._tail?this._tail-this._head:this._capacityMask+1-(this._head-this._tail)},i.prototype.unshift=function(e){if(0==arguments.length)return this.size();var t=this._list.length;return(this._head=this._head-1+t&this._capacityMask,this._list[this._head]=e,this._tail===this._head&&this._growArray(),this._capacity&&this.size()>this._capacity&&this.pop(),this._head<this._tail)?this._tail-this._head:this._capacityMask+1-(this._head-this._tail)},i.prototype.shift=function(){var e=this._head;if(e!==this._tail){var t=this._list[e];return this._list[e]=void 0,this._head=e+1&this._capacityMask,e<2&&this._tail>1e4&&this._tail<=this._list.length>>>2&&this._shrinkArray(),t}},i.prototype.push=function(e){if(0==arguments.length)return this.size();var t=this._tail;return(this._list[t]=e,this._tail=t+1&this._capacityMask,this._tail===this._head&&this._growArray(),this._capacity&&this.size()>this._capacity&&this.shift(),this._head<this._tail)?this._tail-this._head:this._capacityMask+1-(this._head-this._tail)},i.prototype.pop=function(){var e=this._tail;if(e!==this._head){var t=this._list.length;this._tail=e-1+t&this._capacityMask;var r=this._list[this._tail];return this._list[this._tail]=void 0,this._head<2&&e>1e4&&e<=t>>>2&&this._shrinkArray(),r}},i.prototype.removeOne=function(e){var t,r=e;if(r===(0|r)&&this._head!==this._tail){var i=this.size(),n=this._list.length;if(!(r>=i)&&!(r<-i)){r<0&&(r+=i),r=this._head+r&this._capacityMask;var a=this._list[r];if(e<i/2){for(t=e;t>0;t--)this._list[r]=this._list[r=r-1+n&this._capacityMask];this._list[r]=void 0,this._head=this._head+1+n&this._capacityMask}else{for(t=i-1-e;t>0;t--)this._list[r]=this._list[r=r+1+n&this._capacityMask];this._list[r]=void 0,this._tail=this._tail-1+n&this._capacityMask}return a}}},i.prototype.remove=function(e,t){var r,i,n=e,a=t;if(n===(0|n)&&this._head!==this._tail){var s=this.size(),o=this._list.length;if(!(n>=s)&&!(n<-s)&&!(t<1)){if(n<0&&(n+=s),1===t||!t)return(r=[,])[0]=this.removeOne(n),r;if(0===n&&n+t>=s)return r=this.toArray(),this.clear(),r;for(n+t>s&&(t=s-n),r=Array(t),i=0;i<t;i++)r[i]=this._list[this._head+n+i&this._capacityMask];if(n=this._head+n&this._capacityMask,e+t===s){for(this._tail=this._tail-t+o&this._capacityMask,i=t;i>0;i--)this._list[n=n+1+o&this._capacityMask]=void 0;return r}if(0===e){for(this._head=this._head+t+o&this._capacityMask,i=t-1;i>0;i--)this._list[n=n+1+o&this._capacityMask]=void 0;return r}if(n<s/2){for(this._head=this._head+e+t+o&this._capacityMask,i=e;i>0;i--)this.unshift(this._list[n=n-1+o&this._capacityMask]);for(n=this._head-1+o&this._capacityMask;a>0;)this._list[n=n-1+o&this._capacityMask]=void 0,a--;e<0&&(this._tail=n)}else{for(this._tail=n,n=n+t+o&this._capacityMask,i=s-(t+e);i>0;i--)this.push(this._list[n++]);for(n=this._tail;a>0;)this._list[n=n+1+o&this._capacityMask]=void 0,a--}return this._head<2&&this._tail>1e4&&this._tail<=o>>>2&&this._shrinkArray(),r}}},i.prototype.splice=function(e,t){var r=e;if(r===(0|r)){var i=this.size();if(r<0&&(r+=i),!(r>i))if(!(arguments.length>2))return this.remove(r,t);else{var n,a,s,o=arguments.length,l=this._list.length,d=2;if(!i||r<i/2){for(n=0,a=Array(r);n<r;n++)a[n]=this._list[this._head+n&this._capacityMask];for(0===t?(s=[],r>0&&(this._head=this._head+r+l&this._capacityMask)):(s=this.remove(r,t),this._head=this._head+r+l&this._capacityMask);o>d;)this.unshift(arguments[--o]);for(n=r;n>0;n--)this.unshift(a[n-1])}else{var u=(a=Array(i-(r+t))).length;for(n=0;n<u;n++)a[n]=this._list[this._head+r+t+n&this._capacityMask];for(0===t?(s=[],r!=i&&(this._tail=this._head+r+l&this._capacityMask)):(s=this.remove(r,t),this._tail=this._tail-u+l&this._capacityMask);d<o;)this.push(arguments[d++]);for(n=0;n<u;n++)this.push(a[n])}return s}}},i.prototype.clear=function(){this._list=Array(this._list.length),this._head=0,this._tail=0},i.prototype.isEmpty=function(){return this._head===this._tail},i.prototype.toArray=function(){return this._copyArray(!1)},i.prototype._fromArray=function(e){var t=e.length,r=this._nextPowerOf2(t);this._list=Array(r),this._capacityMask=r-1,this._tail=t;for(var i=0;i<t;i++)this._list[i]=e[i]},i.prototype._copyArray=function(e,t){var r,i=this._list,n=i.length,a=this.length;if((t|=a)==a&&this._head<this._tail)return this._list.slice(this._head,this._tail);var s=Array(t),o=0;if(e||this._head>this._tail){for(r=this._head;r<n;r++)s[o++]=i[r];for(r=0;r<this._tail;r++)s[o++]=i[r]}else for(r=this._head;r<this._tail;r++)s[o++]=i[r];return s},i.prototype._growArray=function(){if(0!=this._head){var e=this._copyArray(!0,this._list.length<<1);this._tail=this._list.length,this._head=0,this._list=e}else this._tail=this._list.length,this._list.length<<=1;this._capacityMask=this._capacityMask<<1|1},i.prototype._shrinkArray=function(){this._list.length>>>=1,this._capacityMask>>>=1},i.prototype._nextPowerOf2=function(e){return Math.max(1<<Math.log(e)/Math.log(2)+1,4)},t.exports=i},972215,(e,t,r)=>{"use strict";Object.defineProperty(r,"__esModule",{value:!0});let i=e.r(124814),n=e.r(281787),a=(0,i.Debug)("delayqueue");r.default=class{constructor(){this.queues={},this.timeouts={}}push(e,t,r){let i=r.callback||process.nextTick;this.queues[e]||(this.queues[e]=new n),this.queues[e].push(t),this.timeouts[e]||(this.timeouts[e]=setTimeout(()=>{i(()=>{this.timeouts[e]=null,this.execute(e)})},r.timeout))}execute(e){let t=this.queues[e];if(!t)return;let{length:r}=t;if(r)for(a("send %d commands in %s queue",r,e),this.queues[e]=null;t.length>0;)t.shift()()}}},727998,(e,t,r)=>{"use strict";Object.defineProperty(r,"__esModule",{value:!0});let i=e.r(923239),n=e.r(124814),a=e.r(719788),s=(0,n.Debug)("cluster:subscriberGroup:shardedSubscriber"),o="idle",l="starting",d="connected",u="stopping",c="ended",p={[o]:[l,u,c],[l]:[d,u,c],[d]:[u,c],[u]:[c],[c]:[]};r.default=class{constructor(e,t,r){var s;for(const l of(this.emitter=e,this.status=o,this.instance=null,this.connectPromise=null,this.messageListeners=new Map,this.onEnd=()=>{this.updateStatus(c),this.emitter.emit("-node",this.instance,this.nodeKey)},this.onError=e=>{this.emitter.emit("nodeError",e,this.nodeKey)},this.onMoved=()=>{this.emitter.emit("moved")},this.instance=new a.default((0,n.defaults)({enableReadyCheck:!1,enableOfflineQueue:!0,connectionName:(0,i.getConnectionName)("ssubscriber",t.connectionName),retryStrategy:null,lazyConnect:!0},t,r)),this.lazyConnect=null==(s=null==r?void 0:r.lazyConnect)||s,this.nodeKey=(0,i.getNodeKey)(t),this.instance.on("end",this.onEnd),this.instance.on("error",this.onError),this.instance.on("moved",this.onMoved),["smessage","smessageBuffer"])){const e=(...e)=>{this.emitter.emit(l,...e)};this.messageListeners.set(l,e),this.instance.on(l,e)}}async start(){if(this.connectPromise)return this.connectPromise;if(this.status!==l&&this.status!==d){if(this.status===c||!this.instance)throw Error(`Sharded subscriber ${this.nodeKey} cannot be restarted once ended.`);this.updateStatus(l),this.connectPromise=this.instance.connect();try{await this.connectPromise,this.updateStatus(d)}catch(e){throw this.updateStatus(c),e}finally{this.connectPromise=null}}}stop(){this.updateStatus(u),this.instance&&(this.instance.disconnect(),this.instance.removeAllListeners(),this.messageListeners.clear(),this.instance=null),this.updateStatus(c),s("stopped %s",this.nodeKey)}isStarted(){return[d,l].includes(this.status)}get subscriberStatus(){return this.status}isHealthy(){return(this.status===o||this.status===d||this.status===l)&&null!==this.instance}getInstance(){return this.instance}getNodeKey(){return this.nodeKey}isLazyConnect(){return this.lazyConnect}updateStatus(e){if(this.status!==e){if(!p[this.status].includes(e))return void s("Invalid status transition for %s: %s -> %s",this.nodeKey,this.status,e);this.status=e}}}},581097,(e,t,r)=>{"use strict";Object.defineProperty(r,"__esModule",{value:!0});let i=e.r(124814),n=e.r(923239),a=e.r(408599),s=e.r(727998),o=(0,i.Debug)("cluster:subscriberGroup");class l{constructor(e,t){this.subscriberGroupEmitter=e,this.options=t,this.shardedSubscribers=new Map,this.clusterSlots=[],this.subscriberToSlotsIndex=new Map,this.channels=new Map,this.failedAttemptsByNode=new Map,this.isResetting=!1,this.pendingReset=null,this.handleSubscriberConnectFailed=(e,t)=>{let r=(this.failedAttemptsByNode.get(t)||0)+1;this.failedAttemptsByNode.set(t,r);let i=Math.min(r,l.MAX_RETRY_ATTEMPTS),n=Math.min(l.BASE_BACKOFF_MS*2**i,l.MAX_BACKOFF_MS),a=Math.floor(.5*n*(Math.random()-.5)),s=Math.max(0,n+a);o("Failed to connect subscriber for %s. Refreshing slots in %dms",t,s),this.subscriberGroupEmitter.emit("subscriberConnectFailed",{delay:s,error:e})},this.handleSubscriberConnectSucceeded=e=>{this.failedAttemptsByNode.delete(e)}}getResponsibleSubscriber(e){let t=this.clusterSlots[e][0],r=this.shardedSubscribers.get(t);return r&&"idle"===r.subscriberStatus&&r.start().then(()=>{this.handleSubscriberConnectSucceeded(r.getNodeKey())}).catch(e=>{this.handleSubscriberConnectFailed(e,r.getNodeKey())}),r}addChannels(e){let t=a(e[0]);for(let r of e)if(a(r)!==t)return -1;let r=this.channels.get(t);return r?this.channels.set(t,r.concat(e)):this.channels.set(t,e),Array.from(this.channels.values()).reduce((e,t)=>e+t.length,0)}removeChannels(e){let t=a(e[0]);for(let r of e)if(a(r)!==t)return -1;let r=this.channels.get(t);if(r){let i=r.filter(t=>!e.includes(t));this.channels.set(t,i)}return Array.from(this.channels.values()).reduce((e,t)=>e+t.length,0)}stop(){for(let e of this.shardedSubscribers.values())e.stop();this.pendingReset=null,this.shardedSubscribers.clear(),this.subscriberToSlotsIndex.clear()}start(){let e=[];for(let t of this.shardedSubscribers.values())this.shouldStartSubscriber(t)&&(e.push(t.start().then(()=>{this.handleSubscriberConnectSucceeded(t.getNodeKey())}).catch(e=>{this.handleSubscriberConnectFailed(e,t.getNodeKey())})),this.subscriberGroupEmitter.emit("+subscriber"));return Promise.all(e)}async reset(e,t){if(this.isResetting){this.pendingReset={slots:e,nodes:t};return}this.isResetting=!0;try{let r=this._refreshSlots(e),i=this.hasUnhealthySubscribers();if(!r&&!i)return void o("No topology change detected or failed subscribers. Skipping reset.");for(let[e,t]of this.shardedSubscribers){if(this.subscriberToSlotsIndex.has(e)&&t.isHealthy()){o("Skipping deleting subscriber for %s",e);continue}o("Removing subscriber for %s",e),t.stop(),this.shardedSubscribers.delete(e),this.subscriberGroupEmitter.emit("-subscriber")}let a=[];for(let[e,r]of this.subscriberToSlotsIndex){let r=this.shardedSubscribers.get(e);if(r&&r.isHealthy()){o("Skipping creating new subscriber for %s",e),!r.isStarted()&&this.shouldStartSubscriber(r)&&a.push(r.start().then(()=>{this.handleSubscriberConnectSucceeded(e)}).catch(t=>{this.handleSubscriberConnectFailed(t,e)}));continue}r&&!r.isHealthy()&&(o("Replacing subscriber for %s",e),r.stop(),this.shardedSubscribers.delete(e),this.subscriberGroupEmitter.emit("-subscriber")),o("Creating new subscriber for %s",e);let i=t.find(t=>(0,n.getNodeKey)(t.options)===e);if(!i){o("Failed to find node for key %s",e);continue}let l=new s.default(this.subscriberGroupEmitter,i.options,this.options.redisOptions);this.shardedSubscribers.set(e,l),this.shouldStartSubscriber(l)&&a.push(l.start().then(()=>{this.handleSubscriberConnectSucceeded(e)}).catch(t=>{this.handleSubscriberConnectFailed(t,e)})),this.subscriberGroupEmitter.emit("+subscriber")}await Promise.all(a),this._resubscribe(),this.subscriberGroupEmitter.emit("subscribersReady")}finally{if(this.isResetting=!1,this.pendingReset){let{slots:e,nodes:t}=this.pendingReset;this.pendingReset=null,await this.reset(e,t)}}}_refreshSlots(e){if(this._slotsAreEqual(e)&&this.subscriberToSlotsIndex.size>0)return o("Nothing to refresh because the new cluster map is equal to the previous one."),!1;o("Refreshing the slots of the subscriber group."),this.subscriberToSlotsIndex=new Map;for(let t=0;t<e.length;t++){let r=e[t][0];this.subscriberToSlotsIndex.has(r)||this.subscriberToSlotsIndex.set(r,[]),this.subscriberToSlotsIndex.get(r).push(Number(t))}return this.clusterSlots=JSON.parse(JSON.stringify(e)),!0}_resubscribe(){this.shardedSubscribers&&this.shardedSubscribers.forEach((e,t)=>{let r=this.subscriberToSlotsIndex.get(t);r&&r.forEach(r=>{let i=e.getInstance(),n=this.channels.get(r);if(n&&n.length>0){if(!i||"end"===i.status)return;"ready"===i.status?i.ssubscribe(...n).catch(e=>{o("Failed to ssubscribe on node %s: %s",t,e)}):i.once("ready",()=>{i.ssubscribe(...n).catch(e=>{o("Failed to ssubscribe on node %s: %s",t,e)})})}})})}_slotsAreEqual(e){return void 0!==this.clusterSlots&&JSON.stringify(this.clusterSlots)===JSON.stringify(e)}hasUnhealthySubscribers(){let e=Array.from(this.shardedSubscribers.values()).some(e=>!e.isHealthy()),t=Array.from(this.subscriberToSlotsIndex.keys()).some(e=>!this.shardedSubscribers.has(e));return e||t}shouldStartSubscriber(e){if(e.isStarted())return!1;if(!e.isLazyConnect())return!0;let t=this.subscriberToSlotsIndex.get(e.getNodeKey());return!!t&&t.some(e=>{let t=this.channels.get(e);return!!(t&&t.length>0)})}}r.default=l,l.MAX_RETRY_ATTEMPTS=10,l.MAX_BACKOFF_MS=2e3,l.BASE_BACKOFF_MS=100},121695,(e,t,r)=>{"use strict";Object.defineProperty(r,"__esModule",{value:!0});let i=e.r(502830),n=e.r(427699),a=e.r(588275),s=e.r(145594),o=e.r(786820),l=e.r(358382),d=e.r(719788),u=e.r(809780),c=e.r(275236),p=e.r(124814),h=e.r(191905),m=e.r(31847),y=e.r(644290),f=e.r(525454),b=e.r(988778),g=e.r(972215),v=e.r(923239),S=e.r(281787),E=e.r(581097),K=(0,p.Debug)("cluster"),I=new WeakSet;class w extends m.default{constructor(e,t={}){if(super(),this.slots=[],this._groupsIds={},this._groupsBySlot=Array(16384),this.isCluster=!0,this.retryAttempts=0,this.delayQueue=new g.default,this.offlineQueue=new S,this.isRefreshing=!1,this._refreshSlotsCacheCallbacks=[],this._autoPipelines=new Map,this._runningAutoPipelines=new Set,this._readyDelayedCallbacks=[],this.connectionEpoch=0,n.EventEmitter.call(this),this.startupNodes=e,this.options=(0,p.defaults)({},t,y.DEFAULT_CLUSTER_OPTIONS,this.options),this.options.shardedSubscribers&&this.createShardedSubscriberGroup(),this.options.redisOptions&&this.options.redisOptions.keyPrefix&&!this.options.keyPrefix&&(this.options.keyPrefix=this.options.redisOptions.keyPrefix),"function"!=typeof this.options.scaleReads&&-1===["all","master","slave"].indexOf(this.options.scaleReads))throw Error('Invalid option scaleReads "'+this.options.scaleReads+'". Expected "all", "master", "slave" or a custom function');this.connectionPool=new b.default(this.options.redisOptions),this.connectionPool.on("-node",(e,t)=>{this.emit("-node",e)}),this.connectionPool.on("+node",e=>{this.emit("+node",e)}),this.connectionPool.on("drain",()=>{this.setStatus("close")}),this.connectionPool.on("nodeError",(e,t)=>{this.emit("node error",e,t)}),this.subscriber=new f.default(this.connectionPool,this),this.options.scripts&&Object.entries(this.options.scripts).forEach(([e,t])=>{this.defineCommand(e,t)}),this.options.lazyConnect?this.setStatus("wait"):this.connect().catch(e=>{K("connecting failed: %s",e)})}connect(){return new Promise((e,t)=>{if("connecting"===this.status||"connect"===this.status||"ready"===this.status)return void t(Error("Redis is already connecting/connected"));let r=++this.connectionEpoch;this.setStatus("connecting"),this.resolveStartupNodeHostnames().then(i=>{let n;if(this.connectionEpoch!==r){K("discard connecting after resolving startup nodes because epoch not match: %d != %d",r,this.connectionEpoch),t(new a.RedisError("Connection is discarded because a new connection is made"));return}if("connecting"!==this.status){K("discard connecting after resolving startup nodes because the status changed to %s",this.status),t(new a.RedisError("Connection is aborted"));return}this.connectionPool.reset(i),this.options.shardedSubscribers&&this.shardedSubscribers.reset(this.slots,this.connectionPool.getNodes("all")).catch(e=>{K("Error while starting subscribers: %s",e)});let s=()=>{this.setStatus("ready"),this.retryAttempts=0,this.executeOfflineCommands(),this.resetNodesRefreshInterval(),e()},o=()=>{this.invokeReadyDelayedCallbacks(void 0),this.removeListener("close",n),this.manuallyClosing=!1,this.setStatus("connect"),this.options.enableReadyCheck?this.readyCheck((e,t)=>{e||t?(K("Ready check failed (%s). Reconnecting...",e||t),"connect"===this.status&&this.disconnect(!0)):s()}):s()};n=()=>{let e=Error("None of startup nodes is available");this.removeListener("refresh",o),this.invokeReadyDelayedCallbacks(e),t(e)},this.once("refresh",o),this.once("close",n),this.once("close",this.handleCloseEvent.bind(this)),this.refreshSlotsCache(e=>{e&&e.message===l.default.defaultMessage&&(d.default.prototype.silentEmit.call(this,"error",e),this.connectionPool.reset([]))}),this.subscriber.start(),this.options.shardedSubscribers&&this.shardedSubscribers.start().catch(e=>{K("Error while starting subscribers: %s",e)})}).catch(e=>{this.setStatus("close"),this.handleCloseEvent(e),this.invokeReadyDelayedCallbacks(e),t(e)})})}disconnect(e=!1){let t=this.status;this.setStatus("disconnecting"),e||(this.manuallyClosing=!0),this.reconnectTimeout&&!e&&(clearTimeout(this.reconnectTimeout),this.reconnectTimeout=null,K("Canceled reconnecting attempts")),this.clearNodesRefreshInterval(),this.subscriber.stop(),this.options.shardedSubscribers&&this.shardedSubscribers.stop(),"wait"===t?(this.setStatus("close"),this.handleCloseEvent()):this.connectionPool.reset([])}quit(e){let t=this.status;if(this.setStatus("disconnecting"),this.manuallyClosing=!0,this.reconnectTimeout&&(clearTimeout(this.reconnectTimeout),this.reconnectTimeout=null),this.clearNodesRefreshInterval(),this.subscriber.stop(),this.options.shardedSubscribers&&this.shardedSubscribers.stop(),"wait"===t){let t=(0,s.default)(Promise.resolve("OK"),e);return setImmediate((function(){this.setStatus("close"),this.handleCloseEvent()}).bind(this)),t}return(0,s.default)(Promise.all(this.nodes().map(e=>e.quit().catch(e=>{if(e.message===p.CONNECTION_CLOSED_ERROR_MSG)return"OK";throw e}))).then(()=>"OK"),e)}duplicate(e=[],t={}){return new w(e.length>0?e:this.startupNodes.slice(0),Object.assign({},this.options,t))}nodes(e="all"){if("all"!==e&&"master"!==e&&"slave"!==e)throw Error('Invalid role "'+e+'". Expected "all", "master" or "slave"');return this.connectionPool.getNodes(e)}delayUntilReady(e){this._readyDelayedCallbacks.push(e)}get autoPipelineQueueSize(){let e=0;for(let t of this._autoPipelines.values())e+=t.length;return e}refreshSlotsCache(e){if(e&&this._refreshSlotsCacheCallbacks.push(e),this.isRefreshing)return;this.isRefreshing=!0;let t=this,r=e=>{for(let t of(this.isRefreshing=!1,this._refreshSlotsCacheCallbacks))t(e);this._refreshSlotsCacheCallbacks=[]},i=(0,p.shuffle)(this.connectionPool.getNodes()),n=null;!function e(a){if(a===i.length)return r(new l.default(l.default.defaultMessage,n));let s=i[a],o=`${s.options.host}:${s.options.port}`;K("getting slot cache from %s",o),t.getInfoFromNode(s,function(i){switch(t.status){case"close":case"end":return r(Error("Cluster is disconnected."));case"disconnecting":return r(Error("Cluster is disconnecting."))}i?(t.emit("node error",i,o),n=i,e(a+1)):(t.emit("refresh"),r())})}(0)}sendCommand(e,t,r){if("wait"===this.status&&this.connect().catch(p.noop),"end"===this.status)return e.reject(Error(p.CONNECTION_CLOSED_ERROR_MSG)),e.promise;let n=this.options.scaleReads;"master"!==n&&(e.isReadOnly||(0,i.exists)(e.name)&&(0,i.hasFlag)(e.name,"readonly")||(n="master"));let s=r?r.slot:e.getSlot(),l={},d=this;if(!r&&!I.has(e)){I.add(e);let t=e.reject;e.reject=function(r){let i=u.bind(null,!0);d.handleError(r,l,{moved:function(t,r){K("command %s is moved to %s",e.name,r),s=Number(t),d.slots[t]?d.slots[t][0]=r:d.slots[t]=[r],d._groupsBySlot[t]=d._groupsIds[d.slots[t].join(";")],d.connectionPool.findOrCreate(d.natMapper(r)),u(),K("refreshing slot caches... (triggered by MOVED error)"),d.refreshSlotsCache()},ask:function(t,r){K("command %s is required to ask %s:%s",e.name,r);let i=d.natMapper(r);d.connectionPool.findOrCreate(i),u(!1,`${i.host}:${i.port}`)},tryagain:i,clusterDown:i,connectionClosed:i,maxRedirections:function(r){t.call(e,r)},defaults:function(){t.call(e,r)}})}}function u(i,l){let u;if("end"===d.status)return void e.reject(new a.AbortError("Cluster is ended."));if("ready"===d.status||"cluster"===e.name){if(r&&r.redis)u=r.redis;else if(o.default.checkFlag("ENTER_SUBSCRIBER_MODE",e.name)||o.default.checkFlag("EXIT_SUBSCRIBER_MODE",e.name)){if(d.options.shardedSubscribers&&("ssubscribe"==e.name||"sunsubscribe"==e.name)){let t=d.shardedSubscribers.getResponsibleSubscriber(s);if(!t)return void e.reject(new a.AbortError(`No sharded subscriber for slot: ${s}`));let r=-1;"ssubscribe"==e.name&&(r=d.shardedSubscribers.addChannels(e.getKeys())),"sunsubscribe"==e.name&&(r=d.shardedSubscribers.removeChannels(e.getKeys())),-1!==r?u=t.getInstance():e.reject(new a.AbortError("Possible CROSSSLOT error: All channels must hash to the same slot"))}else u=d.subscriber.getInstance();if(!u)return void e.reject(new a.AbortError("No subscriber for the cluster"))}else{if(!i){if("number"==typeof s&&d.slots[s]){let t=d.slots[s];if("function"==typeof n){let r=t.map(function(e){return d.connectionPool.getInstanceByKey(e)});Array.isArray(u=n(r,e))&&(u=(0,p.sample)(u)),u||(u=r[0])}else{let e;e="all"===n?(0,p.sample)(t):"slave"===n&&t.length>1?(0,p.sample)(t,1):t[0],u=d.connectionPool.getInstanceByKey(e)}}l&&(u=d.connectionPool.getInstanceByKey(l)).asking()}u||(u=("function"==typeof n?null:d.connectionPool.getSampleInstance(n))||d.connectionPool.getSampleInstance("all"))}r&&!r.redis&&(r.redis=u)}u?u.sendCommand(e,t):d.options.enableOfflineQueue?d.offlineQueue.push({command:e,stream:t,node:r}):e.reject(Error("Cluster isn't ready and enableOfflineQueue options is false"))}return u(),e.promise}sscanStream(e,t){return this.createScanStream("sscan",{key:e,options:t})}sscanBufferStream(e,t){return this.createScanStream("sscanBuffer",{key:e,options:t})}hscanStream(e,t){return this.createScanStream("hscan",{key:e,options:t})}hscanBufferStream(e,t){return this.createScanStream("hscanBuffer",{key:e,options:t})}zscanStream(e,t){return this.createScanStream("zscan",{key:e,options:t})}zscanBufferStream(e,t){return this.createScanStream("zscanBuffer",{key:e,options:t})}handleError(e,t,r){if(void 0===t.value?t.value=this.options.maxRedirections:t.value-=1,t.value<=0)return void r.maxRedirections(Error("Too many Cluster redirections. Last error: "+e));let i=e.message.split(" ");if("MOVED"===i[0]){let e=this.options.retryDelayOnMoved;e&&"number"==typeof e?this.delayQueue.push("moved",r.moved.bind(null,i[1],i[2]),{timeout:e}):r.moved(i[1],i[2])}else"ASK"===i[0]?r.ask(i[1],i[2]):"TRYAGAIN"===i[0]?this.delayQueue.push("tryagain",r.tryagain,{timeout:this.options.retryDelayOnTryAgain}):"CLUSTERDOWN"===i[0]&&this.options.retryDelayOnClusterDown>0?this.delayQueue.push("clusterdown",r.connectionClosed,{timeout:this.options.retryDelayOnClusterDown,callback:this.refreshSlotsCache.bind(this)}):e.message===p.CONNECTION_CLOSED_ERROR_MSG&&this.options.retryDelayOnFailover>0&&"ready"===this.status?this.delayQueue.push("failover",r.connectionClosed,{timeout:this.options.retryDelayOnFailover,callback:this.refreshSlotsCache.bind(this)}):r.defaults()}resetOfflineQueue(){this.offlineQueue=new S}clearNodesRefreshInterval(){this.slotsTimer&&(clearTimeout(this.slotsTimer),this.slotsTimer=null)}resetNodesRefreshInterval(){if(this.slotsTimer||!this.options.slotsRefreshInterval)return;let e=()=>{this.slotsTimer=setTimeout(()=>{K('refreshing slot caches... (triggered by "slotsRefreshInterval" option)'),this.refreshSlotsCache(()=>{e()})},this.options.slotsRefreshInterval)};e()}setStatus(e){K("status: %s -> %s",this.status||"[empty]",e),this.status=e,process.nextTick(()=>{this.emit(e)})}handleCloseEvent(e){var t;let r;e&&K("closed because %s",e),this.manuallyClosing||"function"!=typeof this.options.clusterRetryStrategy||(r=this.options.clusterRetryStrategy.call(this,++this.retryAttempts,e)),"number"==typeof r?(this.setStatus("reconnecting"),this.reconnectTimeout=setTimeout(()=>{this.reconnectTimeout=null,K("Cluster is disconnected. Retrying after %dms",r),this.connect().catch(function(e){K("Got error %s when reconnecting. Ignoring...",e)})},r)):(this.options.shardedSubscribers&&(null==(t=this.subscriberGroupEmitter)||t.removeAllListeners()),this.setStatus("end"),this.flushQueue(Error("None of startup nodes is available")))}flushQueue(e){let t;for(;t=this.offlineQueue.shift();)t.command.reject(e)}executeOfflineCommands(){if(this.offlineQueue.length){let e;K("send %d commands in offline queue",this.offlineQueue.length);let t=this.offlineQueue;for(this.resetOfflineQueue();e=t.shift();)this.sendCommand(e.command,e.stream,e.node)}}natMapper(e){let t="string"==typeof e?e:`${e.host}:${e.port}`,r=null;return(this.options.natMap&&"function"==typeof this.options.natMap?r=this.options.natMap(t):this.options.natMap&&"object"==typeof this.options.natMap&&(r=this.options.natMap[t]),r)?(K("NAT mapping %s -> %O",t,r),Object.assign({},r)):"string"==typeof e?(0,v.nodeKeyToRedisOptions)(e):e}getInfoFromNode(e,t){if(!e)return t(Error("Node is disconnected"));let r=e.duplicate({enableOfflineQueue:!0,enableReadyCheck:!1,retryStrategy:null,connectionName:(0,v.getConnectionName)("refresher",this.options.redisOptions&&this.options.redisOptions.connectionName)});r.on("error",p.noop),r.cluster("SLOTS",(0,p.timeout)((e,i)=>{if(r.disconnect(),e)return K("error encountered running CLUSTER.SLOTS: %s",e),t(e);if("disconnecting"===this.status||"close"===this.status||"end"===this.status){K("ignore CLUSTER.SLOTS results (count: %d) since cluster status is %s",i.length,this.status),t();return}let n=[];K("cluster slots result count: %d",i.length);for(let e=0;e<i.length;++e){let t=i[e],r=t[0],a=t[1],s=[];for(let e=2;e<t.length;e++){if(!t[e][0])continue;let r=this.natMapper({host:t[e][0],port:t[e][1]});r.readOnly=2!==e,n.push(r),s.push(r.host+":"+r.port)}K("cluster slots result [%d]: slots %d~%d served by %s",e,r,a,s);for(let e=r;e<=a;e++)this.slots[e]=s}this._groupsIds=Object.create(null);let a=0;for(let e=0;e<16384;e++){let t=(this.slots[e]||[]).join(";");if(!t.length){this._groupsBySlot[e]=void 0;continue}this._groupsIds[t]||(this._groupsIds[t]=++a),this._groupsBySlot[e]=this._groupsIds[t]}this.connectionPool.reset(n),this.options.shardedSubscribers&&this.shardedSubscribers.reset(this.slots,this.connectionPool.getNodes("all")).catch(e=>{K("Error while starting subscribers: %s",e)}),t()},this.options.slotsRefreshTimeout))}invokeReadyDelayedCallbacks(e){for(let t of this._readyDelayedCallbacks)process.nextTick(t,e);this._readyDelayedCallbacks=[]}readyCheck(e){this.cluster("INFO",(t,r)=>{let i;if(t)return e(t);if("string"!=typeof r)return e();let n=r.split("\r\n");for(let e=0;e<n.length;++e){let t=n[e].split(":");if("cluster_state"===t[0]){i=t[1];break}}"fail"===i?(K("cluster state not ok (%s)",i),e(null,i)):e()})}resolveSrv(e){return new Promise((t,r)=>{this.options.resolveSrv(e,(e,i)=>{if(e)return r(e);let n=this,a=(0,v.groupSrvRecords)(i),s=Object.keys(a).sort((e,t)=>parseInt(e)-parseInt(t));!function e(i){if(!s.length)return r(i);let o=a[s[0]],l=(0,v.weightSrvRecords)(o);o.records.length||s.shift(),n.dnsLookup(l.name).then(e=>t({host:e,port:l.port}),e)}()})})}dnsLookup(e){return new Promise((t,r)=>{this.options.dnsLookup(e,(i,n)=>{i?(K("failed to resolve hostname %s to IP: %s",e,i.message),r(i)):(K("resolved hostname %s to IP %s",e,n),t(n))})})}async resolveStartupNodeHostnames(){if(!Array.isArray(this.startupNodes)||0===this.startupNodes.length)throw Error("`startupNodes` should contain at least one node.");let e=(0,v.normalizeNodeOptions)(this.startupNodes),t=(0,v.getUniqueHostnamesFromOptions)(e);if(0===t.length)return e;let r=await Promise.all(t.map((this.options.useSRVRecords?this.resolveSrv:this.dnsLookup).bind(this))),i=(0,p.zipMap)(t,r);return e.map(e=>{let t=i.get(e.host);return t?this.options.useSRVRecords?Object.assign({},e,t):Object.assign({},e,{host:t}):e})}createScanStream(e,{key:t,options:r={}}){return new u.default({objectMode:!0,key:t,redis:this,command:e,...r})}createShardedSubscriberGroup(){this.subscriberGroupEmitter=new n.EventEmitter,this.shardedSubscribers=new E.default(this.subscriberGroupEmitter,this.options);let e=e=>{e instanceof l.default&&this.disconnect(!0)};for(let t of(this.subscriberGroupEmitter.on("-node",(t,r)=>{this.emit("-node",t,r),this.refreshSlotsCache(e)}),this.subscriberGroupEmitter.on("subscriberConnectFailed",({delay:t,error:r})=>{this.emit("error",r),setTimeout(()=>{this.refreshSlotsCache(e)},t)}),this.subscriberGroupEmitter.on("moved",()=>{this.refreshSlotsCache(e)}),this.subscriberGroupEmitter.on("-subscriber",()=>{this.emit("-subscriber")}),this.subscriberGroupEmitter.on("+subscriber",()=>{this.emit("+subscriber")}),this.subscriberGroupEmitter.on("nodeError",(e,t)=>{this.emit("nodeError",e,t)}),this.subscriberGroupEmitter.on("subscribersReady",()=>{this.emit("subscribersReady")}),["smessage","smessageBuffer"]))this.subscriberGroupEmitter.on(t,(e,r,i)=>{this.emit(t,e,r,i)})}}(0,h.default)(w,n.EventEmitter),(0,c.addTransactionSupport)(w.prototype),r.default=w},407067,(e,t,r)=>{"use strict";Object.defineProperty(r,"__esModule",{value:!0});let i=(0,e.r(124814).Debug)("AbstractConnector");r.default=class{constructor(e){this.connecting=!1,this.disconnectTimeout=e}check(e){return!0}disconnect(){if(this.connecting=!1,this.stream){let e=this.stream,t=setTimeout(()=>{i("stream %s:%s still open, destroying it",e.remoteAddress,e.remotePort),e.destroy()},this.disconnectTimeout);e.on("close",()=>clearTimeout(t)),e.end()}}}},717209,(e,t,r)=>{"use strict";Object.defineProperty(r,"__esModule",{value:!0});let i=e.r(504446),n=e.r(755004),a=e.r(124814),s=e.r(407067);class o extends s.default{constructor(e){super(e.disconnectTimeout),this.options=e}connect(e){let t,{options:r}=this;return this.connecting=!0,"path"in r&&r.path?t={path:r.path}:(t={},"port"in r&&null!=r.port&&(t.port=r.port),"host"in r&&null!=r.host&&(t.host=r.host),"family"in r&&null!=r.family&&(t.family=r.family)),r.tls&&Object.assign(t,r.tls),new Promise((e,s)=>{process.nextTick(()=>{if(!this.connecting)return void s(Error(a.CONNECTION_CLOSED_ERROR_MSG));try{r.tls?this.stream=(0,n.connect)(t):this.stream=(0,i.createConnection)(t)}catch(e){s(e);return}this.stream.once("error",e=>{this.firstError=e}),e(this.stream)})})}}r.default=o},153251,(e,t,r)=>{"use strict";Object.defineProperty(r,"__esModule",{value:!0}),r.default=class{constructor(e){this.cursor=0,this.sentinels=e.slice(0)}next(){let e=this.cursor>=this.sentinels.length;return{done:e,value:e?void 0:this.sentinels[this.cursor++]}}reset(e){e&&this.sentinels.length>1&&1!==this.cursor&&this.sentinels.unshift(...this.sentinels.splice(this.cursor-1)),this.cursor=0}add(e){for(let r=0;r<this.sentinels.length;r++){var t;if(t=this.sentinels[r],(e.host||"127.0.0.1")===(t.host||"127.0.0.1")&&(e.port||26379)===(t.port||26379))return!1}return this.sentinels.push(e),!0}toString(){return`${JSON.stringify(this.sentinels)} @${this.cursor}`}}},890789,(e,t,r)=>{"use strict";Object.defineProperty(r,"__esModule",{value:!0}),r.FailoverDetector=void 0;let i=(0,e.r(124814).Debug)("FailoverDetector"),n="+switch-master";r.FailoverDetector=class{constructor(e,t){this.isDisconnected=!1,this.connector=e,this.sentinels=t}cleanup(){for(let e of(this.isDisconnected=!0,this.sentinels))e.client.disconnect()}async subscribe(){i("Starting FailoverDetector");let e=[];for(let t of this.sentinels){let r=t.client.subscribe(n).catch(e=>{i("Failed to subscribe to failover messages on sentinel %s:%s (%s)",t.address.host||"127.0.0.1",t.address.port||26739,e.message)});e.push(r),t.client.on("message",e=>{this.isDisconnected||e!==n||this.disconnect()})}await Promise.all(e)}disconnect(){this.isDisconnected=!0,i("Failover detected, disconnecting"),this.connector.disconnect()}}},829809,(e,t,r)=>{"use strict";Object.defineProperty(r,"__esModule",{value:!0}),r.SentinelIterator=void 0;let i=e.r(504446),n=e.r(124814),a=e.r(755004),s=e.r(153251);r.SentinelIterator=s.default;let o=e.r(407067),l=e.r(719788),d=e.r(890789),u=(0,n.Debug)("SentinelConnector");class c extends o.default{constructor(e){if(super(e.disconnectTimeout),this.options=e,this.emitter=null,this.failoverDetector=null,!this.options.sentinels.length)throw Error("Requires at least one sentinel to connect to.");if(!this.options.name)throw Error("Requires the name of master.");this.sentinelIterator=new s.default(this.options.sentinels)}check(e){let t=!e.role||this.options.role===e.role;return t||(u("role invalid, expected %s, but got %s",this.options.role,e.role),this.sentinelIterator.next(),this.sentinelIterator.next(),this.sentinelIterator.reset(!0)),t}disconnect(){super.disconnect(),this.failoverDetector&&this.failoverDetector.cleanup()}connect(e){let t;this.connecting=!0,this.retryAttempts=0;let r=async()=>{let s=this.sentinelIterator.next();if(s.done){this.sentinelIterator.reset(!1);let i="function"==typeof this.options.sentinelRetryStrategy?this.options.sentinelRetryStrategy(++this.retryAttempts):null,n="number"!=typeof i?"All sentinels are unreachable and retry is disabled.":`All sentinels are unreachable. Retrying from scratch after ${i}ms.`;t&&(n+=` Last error: ${t.message}`),u(n);let a=Error(n);if("number"==typeof i)return e("error",a),await new Promise(e=>setTimeout(e,i)),r();throw a}let o=null,l=null;try{o=await this.resolve(s.value)}catch(e){l=e}if(!this.connecting)throw Error(n.CONNECTION_CLOSED_ERROR_MSG);let d=s.value.host+":"+s.value.port;if(o)return u("resolved: %s:%s from sentinel %s",o.host,o.port,d),this.options.enableTLSForSentinelMode&&this.options.tls?(Object.assign(o,this.options.tls),this.stream=(0,a.connect)(o),this.stream.once("secureConnect",this.initFailoverDetector.bind(this))):(this.stream=(0,i.createConnection)(o),this.stream.once("connect",this.initFailoverDetector.bind(this))),this.stream.once("error",e=>{this.firstError=e}),this.stream;{let i=l?"failed to connect to sentinel "+d+" because "+l.message:"connected to sentinel "+d+" successfully, but got an invalid reply: "+o;return u(i),e("sentinelError",Error(i)),l&&(t=l),r()}};return r()}async updateSentinels(e){if(!this.options.updateSentinels)return;let t=await e.sentinel("sentinels",this.options.name);Array.isArray(t)&&(t.map(n.packObject).forEach(e=>{if(-1===(e.flags?e.flags.split(","):[]).indexOf("disconnected")&&e.ip&&e.port){let t=this.sentinelNatResolve(p(e));this.sentinelIterator.add(t)&&u("adding sentinel %s:%s",t.host,t.port)}}),u("Updated internal sentinels: %s",this.sentinelIterator))}async resolveMaster(e){let t=await e.sentinel("get-master-addr-by-name",this.options.name);return await this.updateSentinels(e),this.sentinelNatResolve(Array.isArray(t)?{host:t[0],port:Number(t[1])}:null)}async resolveSlave(e){let t=await e.sentinel("slaves",this.options.name);if(!Array.isArray(t))return null;let r=t.map(n.packObject).filter(e=>e.flags&&!e.flags.match(/(disconnected|s_down|o_down)/));return this.sentinelNatResolve(function(e,t){let r;if(0===e.length)return null;if("function"==typeof t)r=t(e);else if(null!==t&&"object"==typeof t){let i=Array.isArray(t)?t:[t];i.sort((e,t)=>(e.prio||(e.prio=1),t.prio||(t.prio=1),e.prio<t.prio)?-1:+(e.prio>t.prio));for(let t=0;t<i.length;t++){for(let n=0;n<e.length;n++){let a=e[n];if(a.ip===i[t].ip&&a.port===i[t].port){r=a;break}}if(r)break}}return r||(r=(0,n.sample)(e)),p(r)}(r,this.options.preferredSlaves))}sentinelNatResolve(e){if(!e||!this.options.natMap)return e;let t=`${e.host}:${e.port}`,r=e;return"function"==typeof this.options.natMap?r=this.options.natMap(t)||e:"object"==typeof this.options.natMap&&(r=this.options.natMap[t]||e),r}connectToSentinel(e,t){return new l.default({port:e.port||26379,host:e.host,username:this.options.sentinelUsername||null,password:this.options.sentinelPassword||null,family:e.family||("path"in this.options&&this.options.path?void 0:this.options.family),tls:this.options.sentinelTLS,retryStrategy:null,enableReadyCheck:!1,connectTimeout:this.options.connectTimeout,commandTimeout:this.options.sentinelCommandTimeout,...t})}async resolve(e){let t=this.connectToSentinel(e);t.on("error",h);try{if("slave"===this.options.role)return await this.resolveSlave(t);return await this.resolveMaster(t)}finally{t.disconnect()}}async initFailoverDetector(){var e;if(!this.options.failoverDetector)return;this.sentinelIterator.reset(!0);let t=[];for(;t.length<this.options.sentinelMaxConnections;){let{done:e,value:r}=this.sentinelIterator.next();if(e)break;let i=this.connectToSentinel(r,{lazyConnect:!0,retryStrategy:this.options.sentinelReconnectStrategy});i.on("reconnecting",()=>{var e;null==(e=this.emitter)||e.emit("sentinelReconnecting")}),t.push({address:r,client:i})}this.sentinelIterator.reset(!1),this.failoverDetector&&this.failoverDetector.cleanup(),this.failoverDetector=new d.FailoverDetector(this,t),await this.failoverDetector.subscribe(),null==(e=this.emitter)||e.emit("failoverSubscribed")}}function p(e){return{host:e.ip,port:Number(e.port)}}function h(){}r.default=c},948261,(e,t,r)=>{"use strict";Object.defineProperty(r,"__esModule",{value:!0}),r.SentinelConnector=r.StandaloneConnector=void 0,r.StandaloneConnector=e.r(717209).default,r.SentinelConnector=e.r(829809).default},761334,(e,t,r)=>{"use strict";Object.defineProperty(r,"__esModule",{value:!0});let i=e.r(588275);class n extends i.AbortError{constructor(e){super(`Reached the max retries per request limit (which is ${e}). Refer to "maxRetriesPerRequest" option for details.`),Error.captureStackTrace(this,this.constructor)}get name(){return this.constructor.name}}r.default=n},815461,(e,t,r)=>{"use strict";Object.defineProperty(r,"__esModule",{value:!0}),r.MaxRetriesPerRequestError=void 0,r.MaxRetriesPerRequestError=e.r(761334).default},852990,(e,t,r)=>{"use strict";let i=e.r(500874).Buffer,n=new(e.r(99348)).StringDecoder,a=e.r(588275),s=a.ReplyError,o=a.ParserError;var l=i.allocUnsafe(32768),d=0,u=null,c=0,p=0;function h(e){let t=e.offset,r=e.buffer,i=r.length-1;for(var n=t;n<i;)if(13===r[n++]){if(e.offset=n+1,!0===e.optionReturnBuffers)return e.buffer.slice(t,n-1);return e.buffer.toString("utf8",t,n-1)}}function m(e){let t=e.buffer.length-1;for(var r=e.offset,i=0;r<t;){let t=e.buffer[r++];if(13===t)return e.offset=r+1,i;i=10*i+(t-48)}}function y(e,t,r){e.arrayCache.push(t),e.arrayPos.push(r)}function f(e){let t=e.arrayCache.pop();var r=e.arrayPos.pop();if(e.arrayCache.length){let i=f(e);if(void 0===i)return void y(e,t,r);t[r++]=i}return b(e,t,r)}function b(e,t,r){let i=e.buffer.length;for(;r<t.length;){let n=e.offset;if(e.offset>=i)return void y(e,t,r);let a=g(e,e.buffer[e.offset++]);if(void 0===a){e.arrayCache.length||e.bufferCache.length||(e.offset=n),y(e,t,r);return}t[r]=a,r++}return t}function g(e,t){switch(t){case 36:let r=m(e);if(void 0===r)return;if(r<0)return null;let i=e.offset+r;if(i+2>e.buffer.length){e.bigStrSize=i+2,e.totalChunkSize=e.buffer.length,e.bufferCache.push(e.buffer);return}let n=e.offset;return(e.offset=i+2,!0===e.optionReturnBuffers)?e.buffer.slice(n,i):e.buffer.toString("utf8",n,i);case 43:return h(e);case 42:let a;return void 0===(a=m(e))?void 0:a<0?null:b(e,Array(a),0);case 58:return!0===e.optionStringNumbers?function(e){let t=e.buffer.length-1;var r=e.offset,i=0,n="";for(45===e.buffer[r]&&(n+="-",r++);r<t;){var a=e.buffer[r++];if(13===a)return e.offset=r+1,0!==i&&(n+=i),n;i>0x19999998?(n+=10*i+(a-48),i=0):48===a&&0===i?n+=0:i=10*i+(a-48)}}(e):function(e){let t=e.buffer.length-1;var r=e.offset,i=0,n=1;for(45===e.buffer[r]&&(n=-1,r++);r<t;){let t=e.buffer[r++];if(13===t)return e.offset=r+1,n*i;i=10*i+(t-48)}}(e);case 45:var l=h(e);if(void 0!==l)return!0===e.optionReturnBuffers&&(l=l.toString()),new s(l);return;default:let d;return d=new o("Protocol error, got "+JSON.stringify(String.fromCharCode(t))+" as reply type byte",JSON.stringify(e.buffer),e.offset),void(e.buffer=null,e.returnFatalError(d))}}function v(){if(l.length>51200)if(1===c||p>2*c){let e=Math.floor(l.length/10),t=e<d?d:e;d=0,l=l.slice(t,l.length)}else p++,c--;else clearInterval(u),c=0,p=0,u=null}t.exports=class{constructor(e){if(!e)throw TypeError("Options are mandatory.");if("function"!=typeof e.returnError||"function"!=typeof e.returnReply)throw TypeError("The returnReply and returnError options have to be functions.");this.setReturnBuffers(!!e.returnBuffers),this.setStringNumbers(!!e.stringNumbers),this.returnError=e.returnError,this.returnFatalError=e.returnFatalError||e.returnError,this.returnReply=e.returnReply,this.reset()}reset(){this.offset=0,this.buffer=null,this.bigStrSize=0,this.totalChunkSize=0,this.bufferCache=[],this.arrayCache=[],this.arrayPos=[]}setReturnBuffers(e){if("boolean"!=typeof e)throw TypeError("The returnBuffers argument has to be a boolean");this.optionReturnBuffers=e}setStringNumbers(e){if("boolean"!=typeof e)throw TypeError("The stringNumbers argument has to be a boolean");this.optionStringNumbers=e}execute(e){if(null===this.buffer)this.buffer=e,this.offset=0;else if(0===this.bigStrSize){let t=this.buffer.length,r=t-this.offset,n=i.allocUnsafe(r+e.length);if(this.buffer.copy(n,0,this.offset,t),e.copy(n,r,0,e.length),this.buffer=n,this.offset=0,this.arrayCache.length){let e=f(this);if(void 0===e)return;this.returnReply(e)}}else if(this.totalChunkSize+e.length>=this.bigStrSize){this.bufferCache.push(e);var t=this.optionReturnBuffers?function(e){let t=e.bufferCache,r=e.offset,n=e.bigStrSize-r-2;var a=t.length,s=e.bigStrSize-e.totalChunkSize;if(e.offset=s,s<=2){if(2===a)return t[0].slice(r,t[0].length+s-2);a--,s=t[t.length-2].length+s}l.length<n+d&&(d>0x6f00000&&(d=0x3200000),l=i.allocUnsafe(n*(n>0x4b00000?2:3)+d),d=0,c++,null===u&&(u=setInterval(v,50)));let o=d;t[0].copy(l,o,r,t[0].length),d+=t[0].length-r;for(var p=1;p<a-1;p++)t[p].copy(l,d),d+=t[p].length;return t[p].copy(l,d,0,s-2),d+=s-2,l.slice(o,d)}(this):function(e){let t=e.bufferCache,r=e.offset;var i=t.length,a=e.bigStrSize-e.totalChunkSize;if(e.offset=a,a<=2){if(2===i)return t[0].toString("utf8",r,t[0].length+a-2);i--,a=t[t.length-2].length+a}for(var s=n.write(t[0].slice(r)),o=1;o<i-1;o++)s+=n.write(t[o]);return s+n.end(t[o].slice(0,a-2))}(this);if(this.bigStrSize=0,this.bufferCache=[],this.buffer=e,this.arrayCache.length&&(this.arrayCache[0][this.arrayPos[0]++]=t,void 0===(t=f(this))))return;this.returnReply(t)}else{this.bufferCache.push(e),this.totalChunkSize+=e.length;return}for(;this.offset<this.buffer.length;){let e=this.offset,t=this.buffer[this.offset++],r=g(this,t);if(void 0===r){this.arrayCache.length||this.bufferCache.length||(this.offset=e);return}45===t?this.returnError(r):this.returnReply(r)}this.buffer=null}}},533655,(e,t,r)=>{"use strict";t.exports=e.r(852990)},585529,(e,t,r)=>{"use strict";function i(e){return"unsubscribe"===e?"subscribe":"punsubscribe"===e?"psubscribe":"sunsubscribe"===e?"ssubscribe":e}Object.defineProperty(r,"__esModule",{value:!0}),r.default=class{constructor(){this.set={subscribe:{},psubscribe:{},ssubscribe:{}}}add(e,t){this.set[i(e)][t]=!0}del(e,t){delete this.set[i(e)][t]}channels(e){return Object.keys(this.set[i(e)])}isEmpty(){return 0===this.channels("subscribe").length&&0===this.channels("psubscribe").length&&0===this.channels("ssubscribe").length}}},584895,(e,t,r)=>{"use strict";Object.defineProperty(r,"__esModule",{value:!0});let i=e.r(786820),n=e.r(124814),a=e.r(533655),s=e.r(585529),o=(0,n.Debug)("dataHandler");r.default=class{constructor(e,t){this.redis=e;const r=new a({stringNumbers:t.stringNumbers,returnBuffers:!0,returnError:e=>{this.returnError(e)},returnFatalError:e=>{this.returnFatalError(e)},returnReply:e=>{this.returnReply(e)}});e.stream.prependListener("data",e=>{r.execute(e)}),e.stream.resume()}returnFatalError(e){e.message+=". Please report this.",this.redis.recoverFromFatalError(e,e,{offlineQueue:!1})}returnError(e){let t=this.shiftCommand(e);if(t){if(e.command={name:t.command.name,args:t.command.args},"ssubscribe"==t.command.name&&e.message.includes("MOVED"))return void this.redis.emit("moved");this.redis.handleReconnection(e,t)}}returnReply(e){if(this.handleMonitorReply(e)||this.handleSubscriberReply(e))return;let t=this.shiftCommand(e);t&&(i.default.checkFlag("ENTER_SUBSCRIBER_MODE",t.command.name)?(this.redis.condition.subscriber=new s.default,this.redis.condition.subscriber.add(t.command.name,e[1].toString()),d(t.command,e[2])||this.redis.commandQueue.unshift(t)):i.default.checkFlag("EXIT_SUBSCRIBER_MODE",t.command.name)?u(t.command,e[2])||this.redis.commandQueue.unshift(t):t.command.resolve(e))}handleSubscriberReply(e){if(!this.redis.condition.subscriber)return!1;let t=Array.isArray(e)?e[0].toString():null;switch(o('receive reply "%s" in subscriber mode',t),t){case"message":this.redis.listeners("message").length>0&&this.redis.emit("message",e[1].toString(),e[2]?e[2].toString():""),this.redis.emit("messageBuffer",e[1],e[2]);break;case"pmessage":{let t=e[1].toString();this.redis.listeners("pmessage").length>0&&this.redis.emit("pmessage",t,e[2].toString(),e[3].toString()),this.redis.emit("pmessageBuffer",t,e[2],e[3]);break}case"smessage":this.redis.listeners("smessage").length>0&&this.redis.emit("smessage",e[1].toString(),e[2]?e[2].toString():""),this.redis.emit("smessageBuffer",e[1],e[2]);break;case"ssubscribe":case"subscribe":case"psubscribe":{let r=e[1].toString();this.redis.condition.subscriber.add(t,r);let i=this.shiftCommand(e);if(!i)return;d(i.command,e[2])||this.redis.commandQueue.unshift(i);break}case"sunsubscribe":case"unsubscribe":case"punsubscribe":{let r=e[1]?e[1].toString():null;r&&this.redis.condition.subscriber.del(t,r);let i=e[2];0===Number(i)&&(this.redis.condition.subscriber=!1);let n=this.shiftCommand(e);if(!n)return;u(n.command,i)||this.redis.commandQueue.unshift(n);break}default:{let t=this.shiftCommand(e);if(!t)return;t.command.resolve(e)}}return!0}handleMonitorReply(e){if("monitoring"!==this.redis.status)return!1;let t=e.toString();if("OK"===t)return!1;let r=t.indexOf(" "),i=t.slice(0,r),n=t.indexOf('"'),a=t.slice(n+1,-1).split('" "').map(e=>e.replace(/\\"/g,'"')),s=t.slice(r+2,n-2).split(" ");return this.redis.emit("monitor",i,a,s[1],s[0]),!0}shiftCommand(e){let t=this.redis.commandQueue.shift();if(!t){let t=Error("Command queue state error. If you can reproduce this, please report it."+(e instanceof Error?` Last error: ${e.message}`:` Last reply: ${e.toString()}`));return this.redis.emit("error",t),null}return t}};let l=new WeakMap;function d(e,t){let r=l.has(e)?l.get(e):e.args.length;return(r-=1)<=0?(e.resolve(t),l.delete(e),!0):(l.set(e,r),!1)}function u(e,t){let r=l.has(e)?l.get(e):e.args.length;return 0===r?0===Number(t)&&(l.delete(e),e.resolve(t),!0):(r-=1)<=0?(e.resolve(t),!0):(l.set(e,r),!1)}},158604,(e,t,r)=>{"use strict";Object.defineProperty(r,"__esModule",{value:!0}),r.readyHandler=r.errorHandler=r.closeHandler=r.connectHandler=void 0;let i=e.r(588275),n=e.r(786820),a=e.r(815461),s=e.r(124814),o=e.r(584895),l=(0,s.Debug)("connection");function d(e){let t=new i.AbortError("Command aborted due to connection close");return t.command={name:e.name,args:e.args},t}r.connectHandler=function(e){return function(){var t;e.setStatus("connect"),e.resetCommandQueue();let i=!1,{connectionEpoch:n}=e;e.condition.auth&&e.auth(e.condition.auth,function(t){n===e.connectionEpoch&&t&&(-1!==t.message.indexOf("no password is set")?console.warn("[WARN] Redis server does not require a password, but a password was supplied."):-1!==t.message.indexOf("without any password configured for the default user")?console.warn("[WARN] This Redis server's `default` user does not require a password, but a password was supplied"):-1!==t.message.indexOf("wrong number of arguments for 'auth' command")?console.warn("[ERROR] The server returned \"wrong number of arguments for 'auth' command\". You are probably passing both username and password to Redis version 5 or below. You should only pass the 'password' option for Redis version 5 and under."):(i=!0,e.recoverFromFatalError(t,t)))}),e.condition.select&&e.select(e.condition.select).catch(t=>{e.silentEmit("error",t)}),new o.default(e,{stringNumbers:e.options.stringNumbers});let a=[];e.options.connectionName&&(l("set the connection name [%s]",e.options.connectionName),a.push(e.client("setname",e.options.connectionName).catch(s.noop))),e.options.disableClientInfo||(l("set the client info"),a.push((0,s.getPackageMeta)().then(t=>e.client("SETINFO","LIB-VER",t.version).catch(s.noop)).catch(s.noop)),a.push(e.client("SETINFO","LIB-NAME",(null==(t=e.options)?void 0:t.clientInfoTag)?`ioredis(${e.options.clientInfoTag})`:"ioredis").catch(s.noop))),Promise.all(a).catch(s.noop).finally(()=>{e.options.enableReadyCheck||r.readyHandler(e)(),e.options.enableReadyCheck&&e._readyCheck(function(t,a){n===e.connectionEpoch&&(t?i||e.recoverFromFatalError(Error("Ready check failed: "+t.message),t):e.connector.check(a)?r.readyHandler(e)():e.disconnect(!0))})})}},r.closeHandler=function(e){return function(){let r=e.status;if(e.setStatus("close"),e.commandQueue.length&&function(e){var t;let r=0;for(let i=0;i<e.length;){let n=null==(t=e.peekAt(i))?void 0:t.command,a=n.pipelineIndex;if((void 0===a||0===a)&&(r=0),void 0!==a&&a!==r++){e.remove(i,1),n.reject(d(n));continue}i++}}(e.commandQueue),e.offlineQueue.length&&function(e){var t;for(let r=0;r<e.length;){let i=null==(t=e.peekAt(r))?void 0:t.command;if("multi"===i.name)break;if("exec"===i.name){e.remove(r,1),i.reject(d(i));break}i.inTransaction?(e.remove(r,1),i.reject(d(i))):r++}}(e.offlineQueue),"ready"===r&&(e.prevCondition||(e.prevCondition=e.condition),e.commandQueue.length&&(e.prevCommandQueue=e.commandQueue)),e.manuallyClosing)return e.manuallyClosing=!1,l("skip reconnecting since the connection is manually closed."),t();if("function"!=typeof e.options.retryStrategy)return l("skip reconnecting because `retryStrategy` is not a function"),t();let i=e.options.retryStrategy(++e.retryAttempts);if("number"!=typeof i)return l("skip reconnecting because `retryStrategy` doesn't return a number"),t();l("reconnect in %sms",i),e.setStatus("reconnecting",i),e.reconnectTimeout=setTimeout(function(){e.reconnectTimeout=null,e.connect().catch(s.noop)},i);let{maxRetriesPerRequest:n}=e.options;"number"==typeof n&&(n<0?l("maxRetriesPerRequest is negative, ignoring..."):0==e.retryAttempts%(n+1)&&(l("reach maxRetriesPerRequest limitation, flushing command queue..."),e.flushQueue(new a.MaxRetriesPerRequestError(n))))};function t(){e.setStatus("end"),e.flushQueue(Error(s.CONNECTION_CLOSED_ERROR_MSG))}},r.errorHandler=function(e){return function(t){l("error: %s",t),e.silentEmit("error",t)}},r.readyHandler=function(e){return function(){if(e.setStatus("ready"),e.retryAttempts=0,e.options.monitor){e.call("monitor").then(()=>e.setStatus("monitoring"),t=>e.emit("error",t));let{sendCommand:t}=e;e.sendCommand=function(r){return n.default.checkFlag("VALID_IN_MONITOR_MODE",r.name)?t.call(e,r):(r.reject(Error("Connection is in monitoring mode, can't process commands.")),r.promise)},e.once("close",function(){delete e.sendCommand});return}let t=e.prevCondition?e.prevCondition.select:e.condition.select;if(e.options.readOnly&&(l("set the connection to readonly mode"),e.readonly().catch(s.noop)),e.prevCondition){let r=e.prevCondition;if(e.prevCondition=null,r.subscriber&&e.options.autoResubscribe){e.condition.select!==t&&(l("connect to db [%d]",t),e.select(t));let i=r.subscriber.channels("subscribe");i.length&&(l("subscribe %d channels",i.length),e.subscribe(i));let n=r.subscriber.channels("psubscribe");n.length&&(l("psubscribe %d channels",n.length),e.psubscribe(n));let a=r.subscriber.channels("ssubscribe");if(a.length)for(let t of(l("ssubscribe %s",a.length),a))e.ssubscribe(t)}}if(e.prevCommandQueue)if(e.options.autoResendUnfulfilledCommands)for(l("resend %d unfulfilled commands",e.prevCommandQueue.length);e.prevCommandQueue.length>0;){let t=e.prevCommandQueue.shift();t.select!==e.condition.select&&"select"!==t.command.name&&e.select(t.select),e.sendCommand(t.command,t.stream)}else e.prevCommandQueue=null;if(e.offlineQueue.length){l("send %d commands in offline queue",e.offlineQueue.length);let t=e.offlineQueue;for(e.resetOfflineQueue();t.length>0;){let r=t.shift();r.select!==e.condition.select&&"select"!==r.command.name&&e.select(r.select),e.sendCommand(r.command,r.stream)}}e.condition.select!==t&&(l("connect to db [%d]",t),e.select(t))}}},149585,(e,t,r)=>{"use strict";Object.defineProperty(r,"__esModule",{value:!0}),r.DEFAULT_REDIS_OPTIONS=void 0,r.DEFAULT_REDIS_OPTIONS={port:6379,host:"localhost",family:0,connectTimeout:1e4,disconnectTimeout:2e3,retryStrategy:function(e){return Math.min(50*e,2e3)},keepAlive:0,noDelay:!0,connectionName:null,disableClientInfo:!1,clientInfoTag:void 0,sentinels:null,name:null,role:"master",sentinelRetryStrategy:function(e){return Math.min(10*e,1e3)},sentinelReconnectStrategy:function(){return 6e4},natMap:null,enableTLSForSentinelMode:!1,updateSentinels:!0,failoverDetector:!1,username:null,password:null,db:0,enableOfflineQueue:!0,enableReadyCheck:!0,autoResubscribe:!0,autoResendUnfulfilledCommands:!0,lazyConnect:!1,keyPrefix:"",reconnectOnError:null,readOnly:!1,stringNumbers:!1,maxRetriesPerRequest:20,maxLoadingRetryTime:1e4,enableAutoPipelining:!1,autoPipeliningIgnoredCommands:[],sentinelMaxConnections:10,blockingTimeoutGrace:100}},719788,(e,t,r)=>{"use strict";Object.defineProperty(r,"__esModule",{value:!0});let i=e.r(502830),n=e.r(427699),a=e.r(145594),s=e.r(121695),o=e.r(786820),l=e.r(948261),d=e.r(829809),u=e.r(158604),c=e.r(149585),p=e.r(809780),h=e.r(275236),m=e.r(124814),y=e.r(191905),f=e.r(31847),b=e.r(341967),g=e.r(281787),v=(0,m.Debug)("redis");class S extends f.default{constructor(e,t,r){if(super(),this.status="wait",this.isCluster=!1,this.reconnectTimeout=null,this.connectionEpoch=0,this.retryAttempts=0,this.manuallyClosing=!1,this._autoPipelines=new Map,this._runningAutoPipelines=new Set,this.parseOptions(e,t,r),n.EventEmitter.call(this),this.resetCommandQueue(),this.resetOfflineQueue(),this.options.Connector)this.connector=new this.options.Connector(this.options);else if(this.options.sentinels){const e=new d.default(this.options);e.emitter=this,this.connector=e}else this.connector=new l.StandaloneConnector(this.options);this.options.scripts&&Object.entries(this.options.scripts).forEach(([e,t])=>{this.defineCommand(e,t)}),this.options.lazyConnect?this.setStatus("wait"):this.connect().catch(b.noop)}static createClient(...e){return new S(...e)}get autoPipelineQueueSize(){let e=0;for(let t of this._autoPipelines.values())e+=t.length;return e}connect(e){let t=new Promise((e,t)=>{if("connecting"===this.status||"connect"===this.status||"ready"===this.status)return void t(Error("Redis is already connecting/connected"));this.connectionEpoch+=1,this.setStatus("connecting");let{options:r}=this;this.condition={select:r.db,auth:r.username?[r.username,r.password]:r.password,subscriber:!1};let i=this;(0,a.default)(this.connector.connect(function(e,t){i.silentEmit(e,t)}),function(n,a){if(n){i.flushQueue(n),i.silentEmit("error",n),t(n),i.setStatus("end");return}let s=r.tls?"secureConnect":"connect";if("sentinels"in r&&r.sentinels&&!r.enableTLSForSentinelMode&&(s="connect"),i.stream=a,r.noDelay&&a.setNoDelay(!0),"number"==typeof r.keepAlive&&(a.connecting?a.once(s,()=>{a.setKeepAlive(!0,r.keepAlive)}):a.setKeepAlive(!0,r.keepAlive)),a.connecting){if(a.once(s,u.connectHandler(i)),r.connectTimeout){let e=!1;a.setTimeout(r.connectTimeout,function(){if(e)return;a.setTimeout(0),a.destroy();let t=Error("connect ETIMEDOUT");t.errorno="ETIMEDOUT",t.code="ETIMEDOUT",t.syscall="connect",u.errorHandler(i)(t)}),a.once(s,function(){e=!0,a.setTimeout(0)})}}else if(a.destroyed){let e=i.connector.firstError;e&&process.nextTick(()=>{u.errorHandler(i)(e)}),process.nextTick(u.closeHandler(i))}else process.nextTick(u.connectHandler(i));a.destroyed||(a.once("error",u.errorHandler(i)),a.once("close",u.closeHandler(i)));let o=function(){i.removeListener("close",l),e()};var l=function(){i.removeListener("ready",o),t(Error(m.CONNECTION_CLOSED_ERROR_MSG))};i.once("ready",o),i.once("close",l)})});return(0,a.default)(t,e)}disconnect(e=!1){e||(this.manuallyClosing=!0),this.reconnectTimeout&&!e&&(clearTimeout(this.reconnectTimeout),this.reconnectTimeout=null),"wait"===this.status?u.closeHandler(this)():this.connector.disconnect()}end(){this.disconnect()}duplicate(e){return new S({...this.options,...e})}get mode(){var e;return this.options.monitor?"monitor":(null==(e=this.condition)?void 0:e.subscriber)?"subscriber":"normal"}monitor(e){let t=this.duplicate({monitor:!0,lazyConnect:!1});return(0,a.default)(new Promise(function(e,r){t.once("error",r),t.once("monitoring",function(){e(t)})}),e)}sendCommand(e,t){var r,n;if("wait"===this.status&&this.connect().catch(b.noop),"end"===this.status)return e.reject(Error(m.CONNECTION_CLOSED_ERROR_MSG)),e.promise;if((null==(r=this.condition)?void 0:r.subscriber)&&!o.default.checkFlag("VALID_IN_SUBSCRIBER_MODE",e.name))return e.reject(Error("Connection in subscriber mode, only subscriber commands may be used")),e.promise;"number"==typeof this.options.commandTimeout&&e.setTimeout(this.options.commandTimeout);let a=this.getBlockingTimeoutInMs(e),s="ready"===this.status||!t&&"connect"===this.status&&(0,i.exists)(e.name,{caseInsensitive:!0})&&((0,i.hasFlag)(e.name,"loading",{nameCaseInsensitive:!0})||o.default.checkFlag("HANDSHAKE_COMMANDS",e.name));if(this.stream&&this.stream.writable?this.stream._writableState&&this.stream._writableState.ended&&(s=!1):s=!1,s)v.enabled&&v("write command[%s]: %d -> %s(%o)",this._getDescription(),null==(n=this.condition)?void 0:n.select,e.name,e.args),t?"isPipeline"in t&&t.isPipeline?t.write(e.toWritable(t.destination.redis.stream)):t.write(e.toWritable(t)):this.stream.write(e.toWritable(this.stream)),this.commandQueue.push({command:e,stream:t,select:this.condition.select}),void 0!==a&&e.setBlockingTimeout(a),o.default.checkFlag("WILL_DISCONNECT",e.name)&&(this.manuallyClosing=!0),void 0!==this.options.socketTimeout&&void 0===this.socketTimeoutTimer&&this.setSocketTimeout();else{if(!this.options.enableOfflineQueue)return e.reject(Error("Stream isn't writeable and enableOfflineQueue options is false")),e.promise;if("quit"===e.name&&0===this.offlineQueue.length)return this.disconnect(),e.resolve(Buffer.from("OK")),e.promise;if(v.enabled&&v("queue command[%s]: %d -> %s(%o)",this._getDescription(),this.condition.select,e.name,e.args),this.offlineQueue.push({command:e,stream:t,select:this.condition.select}),o.default.checkFlag("BLOCKING_COMMANDS",e.name)){let t=this.getConfiguredBlockingTimeout();void 0!==t&&e.setBlockingTimeout(t)}}if("select"===e.name&&(0,m.isInt)(e.args[0])){let t=parseInt(e.args[0],10);this.condition.select!==t&&(this.condition.select=t,this.emit("select",t),v("switch to db [%d]",this.condition.select))}return e.promise}getBlockingTimeoutInMs(e){var t;if(!o.default.checkFlag("BLOCKING_COMMANDS",e.name))return;let r=this.getConfiguredBlockingTimeout();if(void 0===r)return;let i=e.extractBlockingTimeout();return"number"==typeof i?i>0?i+(null!=(t=this.options.blockingTimeoutGrace)?t:c.DEFAULT_REDIS_OPTIONS.blockingTimeoutGrace):r:null===i?r:void 0}getConfiguredBlockingTimeout(){if("number"==typeof this.options.blockingTimeout&&this.options.blockingTimeout>0)return this.options.blockingTimeout}setSocketTimeout(){this.socketTimeoutTimer=setTimeout(()=>{this.stream.destroy(Error(`Socket timeout. Expecting data, but didn't receive any in ${this.options.socketTimeout}ms.`)),this.socketTimeoutTimer=void 0},this.options.socketTimeout),this.stream.once("data",()=>{clearTimeout(this.socketTimeoutTimer),this.socketTimeoutTimer=void 0,0!==this.commandQueue.length&&this.setSocketTimeout()})}scanStream(e){return this.createScanStream("scan",{options:e})}scanBufferStream(e){return this.createScanStream("scanBuffer",{options:e})}sscanStream(e,t){return this.createScanStream("sscan",{key:e,options:t})}sscanBufferStream(e,t){return this.createScanStream("sscanBuffer",{key:e,options:t})}hscanStream(e,t){return this.createScanStream("hscan",{key:e,options:t})}hscanBufferStream(e,t){return this.createScanStream("hscanBuffer",{key:e,options:t})}zscanStream(e,t){return this.createScanStream("zscan",{key:e,options:t})}zscanBufferStream(e,t){return this.createScanStream("zscanBuffer",{key:e,options:t})}silentEmit(e,t){let r;if("error"!==e||(r=t,"end"!==this.status&&(!this.manuallyClosing||!(r instanceof Error)||r.message!==m.CONNECTION_CLOSED_ERROR_MSG&&"connect"!==r.syscall&&"read"!==r.syscall)))return this.listeners(e).length>0?this.emit.apply(this,arguments):(r&&r instanceof Error&&console.error("[ioredis] Unhandled error event:",r.stack),!1)}recoverFromFatalError(e,t,r){this.flushQueue(t,r),this.silentEmit("error",t),this.disconnect(!0)}handleReconnection(e,t){var r;let i=!1;switch(this.options.reconnectOnError&&!o.default.checkFlag("IGNORE_RECONNECT_ON_ERROR",t.command.name)&&(i=this.options.reconnectOnError(e)),i){case 1:case!0:"reconnecting"!==this.status&&this.disconnect(!0),t.command.reject(e);break;case 2:"reconnecting"!==this.status&&this.disconnect(!0),(null==(r=this.condition)?void 0:r.select)!==t.select&&"select"!==t.command.name&&this.select(t.select),this.sendCommand(t.command);break;default:t.command.reject(e)}}_getDescription(){let e;return e="path"in this.options&&this.options.path?this.options.path:this.stream&&this.stream.remoteAddress&&this.stream.remotePort?this.stream.remoteAddress+":"+this.stream.remotePort:"host"in this.options&&this.options.host?this.options.host+":"+this.options.port:"",this.options.connectionName&&(e+=` (${this.options.connectionName})`),e}resetCommandQueue(){this.commandQueue=new g}resetOfflineQueue(){this.offlineQueue=new g}parseOptions(...e){let t={},r=!1;for(let i=0;i<e.length;++i){let n=e[i];if(null!=n)if("object"==typeof n)(0,b.defaults)(t,n);else if("string"==typeof n)(0,b.defaults)(t,(0,m.parseURL)(n)),n.startsWith("rediss://")&&(r=!0);else if("number"==typeof n)t.port=n;else throw Error("Invalid argument "+n)}r&&(0,b.defaults)(t,{tls:!0}),(0,b.defaults)(t,S.defaultOptions),"string"==typeof t.port&&(t.port=parseInt(t.port,10)),"string"==typeof t.db&&(t.db=parseInt(t.db,10)),this.options=(0,m.resolveTLSProfile)(t)}setStatus(e,t){v.enabled&&v("status[%s]: %s -> %s",this._getDescription(),this.status||"[empty]",e),this.status=e,process.nextTick(this.emit.bind(this,e,t))}createScanStream(e,{key:t,options:r={}}){return new p.default({objectMode:!0,key:t,redis:this,command:e,...r})}flushQueue(e,t){let r;if((t=(0,b.defaults)({},t,{offlineQueue:!0,commandQueue:!0})).offlineQueue)for(;r=this.offlineQueue.shift();)r.command.reject(e);if(t.commandQueue&&this.commandQueue.length>0)for(this.stream&&this.stream.removeAllListeners("data");r=this.commandQueue.shift();)r.command.reject(e)}_readyCheck(e){let t=this;this.info(function(r,i){if(r)return r.message&&r.message.includes("NOPERM")?(console.warn(`Skipping the ready check because INFO command fails: "${r.message}". You can disable ready check with "enableReadyCheck". More: https://github.com/luin/ioredis/wiki/Disable-ready-check.`),e(null,{})):e(r);if("string"!=typeof i)return e(null,i);let n={},a=i.split("\r\n");for(let e=0;e<a.length;++e){let[t,...r]=a[e].split(":"),i=r.join(":");i&&(n[t]=i)}if(n.loading&&"0"!==n.loading){let r=1e3*(n.loading_eta_seconds||1),i=t.options.maxLoadingRetryTime&&t.options.maxLoadingRetryTime<r?t.options.maxLoadingRetryTime:r;v("Redis server still loading, trying again in "+i+"ms"),setTimeout(function(){t._readyCheck(e)},i)}else e(null,n)}).catch(b.noop)}}S.Cluster=s.default,S.Command=o.default,S.defaultOptions=c.DEFAULT_REDIS_OPTIONS,(0,y.default)(S,n.EventEmitter),(0,h.addTransactionSupport)(S.prototype),r.default=S},549107,(e,t,r)=>{"use strict";Object.defineProperty(r,"__esModule",{value:!0}),r.print=r.ReplyError=r.SentinelIterator=r.SentinelConnector=r.AbstractConnector=r.Pipeline=r.ScanStream=r.Command=r.Cluster=r.Redis=r.default=void 0,r=t.exports=e.r(719788).default;var i=e.r(719788);Object.defineProperty(r,"default",{enumerable:!0,get:function(){return i.default}});var n=e.r(719788);Object.defineProperty(r,"Redis",{enumerable:!0,get:function(){return n.default}});var a=e.r(121695);Object.defineProperty(r,"Cluster",{enumerable:!0,get:function(){return a.default}});var s=e.r(786820);Object.defineProperty(r,"Command",{enumerable:!0,get:function(){return s.default}});var o=e.r(809780);Object.defineProperty(r,"ScanStream",{enumerable:!0,get:function(){return o.default}});var l=e.r(529400);Object.defineProperty(r,"Pipeline",{enumerable:!0,get:function(){return l.default}});var d=e.r(407067);Object.defineProperty(r,"AbstractConnector",{enumerable:!0,get:function(){return d.default}});var u=e.r(829809);Object.defineProperty(r,"SentinelConnector",{enumerable:!0,get:function(){return u.default}}),Object.defineProperty(r,"SentinelIterator",{enumerable:!0,get:function(){return u.SentinelIterator}}),r.ReplyError=e.r(588275).ReplyError,Object.defineProperty(r,"Promise",{get:()=>(console.warn("ioredis v5 does not support plugging third-party Promise library anymore. Native Promise will be used."),Promise),set(e){console.warn("ioredis v5 does not support plugging third-party Promise library anymore. Native Promise will be used.")}}),r.print=function(e,t){e?console.log("Error: "+e):console.log("Reply: "+t)}},858012,(e,t,r)=>{"use strict";let i;Object.defineProperty(r,"__esModule",{value:!0});class n extends Error{}class a extends n{constructor(e){super(`Invalid DateTime: ${e.toMessage()}`)}}class s extends n{constructor(e){super(`Invalid Interval: ${e.toMessage()}`)}}class o extends n{constructor(e){super(`Invalid Duration: ${e.toMessage()}`)}}class l extends n{}class d extends n{constructor(e){super(`Invalid unit ${e}`)}}class u extends n{}class c extends n{constructor(){super("Zone is an abstract class")}}let p="numeric",h="short",m="long",y={year:p,month:p,day:p},f={year:p,month:h,day:p},b={year:p,month:h,day:p,weekday:h},g={year:p,month:m,day:p},v={year:p,month:m,day:p,weekday:m},S={hour:p,minute:p},E={hour:p,minute:p,second:p},K={hour:p,minute:p,second:p,timeZoneName:h},I={hour:p,minute:p,second:p,timeZoneName:m},w={hour:p,minute:p,hourCycle:"h23"},k={hour:p,minute:p,second:p,hourCycle:"h23"},x={hour:p,minute:p,second:p,hourCycle:"h23",timeZoneName:h},_={hour:p,minute:p,second:p,hourCycle:"h23",timeZoneName:m},T={year:p,month:p,day:p,hour:p,minute:p},A={year:p,month:p,day:p,hour:p,minute:p,second:p},j={year:p,month:h,day:p,hour:p,minute:p},C={year:p,month:h,day:p,hour:p,minute:p,second:p},N={year:p,month:h,day:p,weekday:h,hour:p,minute:p},D={year:p,month:m,day:p,hour:p,minute:p,timeZoneName:h},O={year:p,month:m,day:p,hour:p,minute:p,second:p,timeZoneName:h},R={year:p,month:m,day:p,weekday:m,hour:p,minute:p,timeZoneName:m},P={year:p,month:m,day:p,weekday:m,hour:p,minute:p,second:p,timeZoneName:m};class M{get type(){throw new c}get name(){throw new c}get ianaName(){return this.name}get isUniversal(){throw new c}offsetName(e,t){throw new c}formatOffset(e,t){throw new c}offset(e){throw new c}equals(e){throw new c}get isValid(){throw new c}}let L=null;class q extends M{static get instance(){return null===L&&(L=new q),L}get type(){return"system"}get name(){return new Intl.DateTimeFormat().resolvedOptions().timeZone}get isUniversal(){return!1}offsetName(e,{format:t,locale:r}){return e4(e,t,r)}formatOffset(e,t){return e9(this.offset(e),t)}offset(e){return-new Date(e).getTimezoneOffset()}equals(e){return"system"===e.type}get isValid(){return!0}}let J=new Map,V={year:0,month:1,day:2,era:3,hour:4,minute:5,second:6},F=new Map;class U extends M{static create(e){let t=F.get(e);return void 0===t&&F.set(e,t=new U(e)),t}static resetCache(){F.clear(),J.clear()}static isValidSpecifier(e){return this.isValidZone(e)}static isValidZone(e){if(!e)return!1;try{return new Intl.DateTimeFormat("en-US",{timeZone:e}).format(),!0}catch(e){return!1}}constructor(e){super(),this.zoneName=e,this.valid=U.isValidZone(e)}get type(){return"iana"}get name(){return this.zoneName}get isUniversal(){return!1}offsetName(e,{format:t,locale:r}){return e4(e,t,r,this.name)}formatOffset(e,t){return e9(this.offset(e),t)}offset(e){var t;let r;if(!this.valid)return NaN;let i=new Date(e);if(isNaN(i))return NaN;let n=(t=this.name,void 0===(r=J.get(t))&&(r=new Intl.DateTimeFormat("en-US",{hour12:!1,timeZone:t,year:"numeric",month:"2-digit",day:"2-digit",hour:"2-digit",minute:"2-digit",second:"2-digit",era:"short"}),J.set(t,r)),r),[a,s,o,l,d,u,c]=n.formatToParts?function(e,t){let r=e.formatToParts(t),i=[];for(let e=0;e<r.length;e++){let{type:t,value:n}=r[e],a=V[t];"era"===t?i[a]=n:eM(a)||(i[a]=parseInt(n,10))}return i}(n,i):function(e,t){let r=e.format(t).replace(/\u200E/g,""),[,i,n,a,s,o,l,d]=/(\d+)\/(\d+)\/(\d+) (AD|BC),? (\d+):(\d+):(\d+)/.exec(r);return[a,i,n,s,o,l,d]}(n,i);"BC"===l&&(a=-Math.abs(a)+1);let p=e0({year:a,month:s,day:o,hour:24===d?0:d,minute:u,second:c,millisecond:0}),h=+i,m=h%1e3;return(p-(h-=m>=0?m:1e3+m))/6e4}equals(e){return"iana"===e.type&&e.name===this.name}get isValid(){return this.valid}}let B={},G=new Map;function $(e,t={}){let r=JSON.stringify([e,t]),i=G.get(r);return void 0===i&&(i=new Intl.DateTimeFormat(e,t),G.set(r,i)),i}let Y=new Map,z=new Map,Q=null,W=new Map;function H(e){let t=W.get(e);return void 0===t&&(t=new Intl.DateTimeFormat(e).resolvedOptions(),W.set(e,t)),t}let Z=new Map;function X(e,t,r,i){let n=e.listingMode();return"error"===n?null:"en"===n?r(t):i(t)}class ee{constructor(e,t,r){this.padTo=r.padTo||0,this.floor=r.floor||!1;const{padTo:i,floor:n,...a}=r;if(!t||Object.keys(a).length>0){const t={useGrouping:!1,...r};r.padTo>0&&(t.minimumIntegerDigits=r.padTo),this.inf=function(e,t={}){let r=JSON.stringify([e,t]),i=Y.get(r);return void 0===i&&(i=new Intl.NumberFormat(e,t),Y.set(r,i)),i}(e,t)}}format(e){if(!this.inf)return e$(this.floor?Math.floor(e):eW(e,3),this.padTo);{let t=this.floor?Math.floor(e):e;return this.inf.format(t)}}}class et{constructor(e,t,r){let i;if(this.opts=r,this.originalZone=void 0,this.opts.timeZone)this.dt=e;else if("fixed"===e.zone.type){const t=-1*(e.offset/60),r=t>=0?`Etc/GMT+${t}`:`Etc/GMT${t}`;0!==e.offset&&U.create(r).valid?(i=r,this.dt=e):(i="UTC",this.dt=0===e.offset?e:e.setZone("UTC").plus({minutes:e.offset}),this.originalZone=e.zone)}else"system"===e.zone.type?this.dt=e:"iana"===e.zone.type?(this.dt=e,i=e.zone.name):(i="UTC",this.dt=e.setZone("UTC").plus({minutes:e.offset}),this.originalZone=e.zone);const n={...this.opts};n.timeZone=n.timeZone||i,this.dtf=$(t,n)}format(){return this.originalZone?this.formatToParts().map(({value:e})=>e).join(""):this.dtf.format(this.dt.toJSDate())}formatToParts(){let e=this.dtf.formatToParts(this.dt.toJSDate());return this.originalZone?e.map(e=>{if("timeZoneName"!==e.type)return e;{let t=this.originalZone.offsetName(this.dt.ts,{locale:this.dt.locale,format:this.opts.timeZoneName});return{...e,value:t}}}):e}resolvedOptions(){return this.dtf.resolvedOptions()}}class er{constructor(e,t,r){this.opts={style:"long",...r},!t&&eJ()&&(this.rtf=function(e,t={}){let{base:r,...i}=t,n=JSON.stringify([e,i]),a=z.get(n);return void 0===a&&(a=new Intl.RelativeTimeFormat(e,t),z.set(n,a)),a}(e,r))}format(e,t){return this.rtf?this.rtf.format(e,t):function(e,t,r="always",i=!1){let n={years:["year","yr."],quarters:["quarter","qtr."],months:["month","mo."],weeks:["week","wk."],days:["day","day","days"],hours:["hour","hr."],minutes:["minute","min."],seconds:["second","sec."]},a=-1===["hours","minutes","seconds"].indexOf(e);if("auto"===r&&a){let r="days"===e;switch(t){case 1:return r?"tomorrow":`next ${n[e][0]}`;case -1:return r?"yesterday":`last ${n[e][0]}`;case 0:return r?"today":`this ${n[e][0]}`}}let s=Object.is(t,-0)||t<0,o=Math.abs(t),l=1===o,d=n[e],u=i?l?d[1]:d[2]||d[1]:l?n[e][0]:e;return s?`${o} ${u} ago`:`in ${o} ${u}`}(t,e,this.opts.numeric,"long"!==this.opts.style)}formatToParts(e,t){return this.rtf?this.rtf.formatToParts(e,t):[]}}let ei={firstDay:1,minimalDays:4,weekend:[6,7]};class en{static fromOpts(e){return en.create(e.locale,e.numberingSystem,e.outputCalendar,e.weekSettings,e.defaultToEN)}static create(e,t,r,i,n=!1){let a=e||eK.defaultLocale;return new en(a||(n?"en-US":Q||(Q=new Intl.DateTimeFormat().resolvedOptions().locale)),t||eK.defaultNumberingSystem,r||eK.defaultOutputCalendar,eB(i)||eK.defaultWeekSettings,a)}static resetCache(){Q=null,G.clear(),Y.clear(),z.clear(),W.clear(),Z.clear()}static fromObject({locale:e,numberingSystem:t,outputCalendar:r,weekSettings:i}={}){return en.create(e,t,r,i)}constructor(e,t,r,i,n){const[a,s,o]=function(e){let t=e.indexOf("-x-");-1!==t&&(e=e.substring(0,t));let r=e.indexOf("-u-");if(-1===r)return[e];{let t,i;try{t=$(e).resolvedOptions(),i=e}catch(a){let n=e.substring(0,r);t=$(n).resolvedOptions(),i=n}let{numberingSystem:n,calendar:a}=t;return[i,n,a]}}(e);this.locale=a,this.numberingSystem=t||s||null,this.outputCalendar=r||o||null,this.weekSettings=i,this.intl=function(e,t,r){return(r||t)&&(e.includes("-u-")||(e+="-u"),r&&(e+=`-ca-${r}`),t&&(e+=`-nu-${t}`)),e}(this.locale,this.numberingSystem,this.outputCalendar),this.weekdaysCache={format:{},standalone:{}},this.monthsCache={format:{},standalone:{}},this.meridiemCache=null,this.eraCache={},this.specifiedLocale=n,this.fastNumbersCached=null}get fastNumbers(){return null==this.fastNumbersCached&&(this.fastNumbersCached=(!this.numberingSystem||"latn"===this.numberingSystem)&&("latn"===this.numberingSystem||!this.locale||this.locale.startsWith("en")||"latn"===H(this.locale).numberingSystem)),this.fastNumbersCached}listingMode(){let e=this.isEnglish(),t=(null===this.numberingSystem||"latn"===this.numberingSystem)&&(null===this.outputCalendar||"gregory"===this.outputCalendar);return e&&t?"en":"intl"}clone(e){return e&&0!==Object.getOwnPropertyNames(e).length?en.create(e.locale||this.specifiedLocale,e.numberingSystem||this.numberingSystem,e.outputCalendar||this.outputCalendar,eB(e.weekSettings)||this.weekSettings,e.defaultToEN||!1):this}redefaultToEN(e={}){return this.clone({...e,defaultToEN:!0})}redefaultToSystem(e={}){return this.clone({...e,defaultToEN:!1})}months(e,t=!1){return X(this,e,ti,()=>{let r="ja"===this.intl||this.intl.startsWith("ja-"),i=(t&=!r)?{month:e,day:"numeric"}:{month:e},n=t?"format":"standalone";if(!this.monthsCache[n][e]){let t=r?e=>this.dtFormatter(e,i).format():e=>this.extract(e,i,"month");this.monthsCache[n][e]=function(e){let t=[];for(let r=1;r<=12;r++){let i=rz.utc(2009,r,1);t.push(e(i))}return t}(t)}return this.monthsCache[n][e]})}weekdays(e,t=!1){return X(this,e,to,()=>{let r=t?{weekday:e,year:"numeric",month:"long",day:"numeric"}:{weekday:e},i=t?"format":"standalone";return this.weekdaysCache[i][e]||(this.weekdaysCache[i][e]=function(e){let t=[];for(let r=1;r<=7;r++){let i=rz.utc(2016,11,13+r);t.push(e(i))}return t}(e=>this.extract(e,r,"weekday"))),this.weekdaysCache[i][e]})}meridiems(){return X(this,void 0,()=>tl,()=>{if(!this.meridiemCache){let e={hour:"numeric",hourCycle:"h12"};this.meridiemCache=[rz.utc(2016,11,13,9),rz.utc(2016,11,13,19)].map(t=>this.extract(t,e,"dayperiod"))}return this.meridiemCache})}eras(e){return X(this,e,tp,()=>{let t={era:e};return this.eraCache[e]||(this.eraCache[e]=[rz.utc(-40,1,1),rz.utc(2017,1,1)].map(e=>this.extract(e,t,"era"))),this.eraCache[e]})}extract(e,t,r){let i=this.dtFormatter(e,t).formatToParts().find(e=>e.type.toLowerCase()===r);return i?i.value:null}numberFormatter(e={}){return new ee(this.intl,e.forceSimple||this.fastNumbers,e)}dtFormatter(e,t={}){return new et(e,this.intl,t)}relFormatter(e={}){return new er(this.intl,this.isEnglish(),e)}listFormatter(e={}){return function(e,t={}){let r=JSON.stringify([e,t]),i=B[r];return i||(i=new Intl.ListFormat(e,t),B[r]=i),i}(this.intl,e)}isEnglish(){return"en"===this.locale||"en-us"===this.locale.toLowerCase()||H(this.intl).locale.startsWith("en-us")}getWeekSettings(){if(this.weekSettings)return this.weekSettings;if(!eV())return ei;var e=this.locale;let t=Z.get(e);if(!t){let r=new Intl.Locale(e);"minimalDays"in(t="getWeekInfo"in r?r.getWeekInfo():r.weekInfo)||(t={...ei,...t}),Z.set(e,t)}return t}getStartOfWeek(){return this.getWeekSettings().firstDay}getMinDaysInFirstWeek(){return this.getWeekSettings().minimalDays}getWeekendDays(){return this.getWeekSettings().weekend}equals(e){return this.locale===e.locale&&this.numberingSystem===e.numberingSystem&&this.outputCalendar===e.outputCalendar}toString(){return`Locale(${this.locale}, ${this.numberingSystem}, ${this.outputCalendar})`}}let ea=null;class es extends M{static get utcInstance(){return null===ea&&(ea=new es(0)),ea}static instance(e){return 0===e?es.utcInstance:new es(e)}static parseSpecifier(e){if(e){let t=e.match(/^utc(?:([+-]\d{1,2})(?::(\d{2}))?)?$/i);if(t)return new es(e6(t[1],t[2]))}return null}constructor(e){super(),this.fixed=e}get type(){return"fixed"}get name(){return 0===this.fixed?"UTC":`UTC${e9(this.fixed,"narrow")}`}get ianaName(){return 0===this.fixed?"Etc/UTC":`Etc/GMT${e9(-this.fixed,"narrow")}`}offsetName(){return this.name}formatOffset(e,t){return e9(this.fixed,t)}get isUniversal(){return!0}offset(){return this.fixed}equals(e){return"fixed"===e.type&&e.fixed===this.fixed}get isValid(){return!0}}class eo extends M{constructor(e){super(),this.zoneName=e}get type(){return"invalid"}get name(){return this.zoneName}get isUniversal(){return!1}offsetName(){return null}formatOffset(){return""}offset(){return NaN}equals(){return!1}get isValid(){return!1}}function el(e,t){if(eM(e)||null===e)return t;if(e instanceof M)return e;if("string"==typeof e){let r=e.toLowerCase();return"default"===r?t:"local"===r||"system"===r?q.instance:"utc"===r||"gmt"===r?es.utcInstance:es.parseSpecifier(r)||U.create(e)}if(eL(e))return es.instance(e);if("object"==typeof e&&"offset"in e&&"function"==typeof e.offset)return e;else return new eo(e)}let ed={arab:"[٠-٩]",arabext:"[۰-۹]",bali:"[᭐-᭙]",beng:"[০-৯]",deva:"[०-९]",fullwide:"[０-９]",gujr:"[૦-૯]",hanidec:"[〇|一|二|三|四|五|六|七|八|九]",khmr:"[០-៩]",knda:"[೦-೯]",laoo:"[໐-໙]",limb:"[᥆-᥏]",mlym:"[൦-൯]",mong:"[᠐-᠙]",mymr:"[၀-၉]",orya:"[୦-୯]",tamldec:"[௦-௯]",telu:"[౦-౯]",thai:"[๐-๙]",tibt:"[༠-༩]",latn:"\\d"},eu={arab:[1632,1641],arabext:[1776,1785],bali:[6992,7001],beng:[2534,2543],deva:[2406,2415],fullwide:[65296,65303],gujr:[2790,2799],khmr:[6112,6121],knda:[3302,3311],laoo:[3792,3801],limb:[6470,6479],mlym:[3430,3439],mong:[6160,6169],mymr:[4160,4169],orya:[2918,2927],tamldec:[3046,3055],telu:[3174,3183],thai:[3664,3673],tibt:[3872,3881]},ec=ed.hanidec.replace(/[\[|\]]/g,"").split(""),ep=new Map;function eh({numberingSystem:e},t=""){let r=e||"latn",i=ep.get(r);void 0===i&&(i=new Map,ep.set(r,i));let n=i.get(t);return void 0===n&&(n=RegExp(`${ed[r]}${t}`),i.set(t,n)),n}let em=()=>Date.now(),ey="system",ef=null,eb=null,eg=null,ev=60,eS,eE=null;class eK{static get now(){return em}static set now(e){em=e}static set defaultZone(e){ey=e}static get defaultZone(){return el(ey,q.instance)}static get defaultLocale(){return ef}static set defaultLocale(e){ef=e}static get defaultNumberingSystem(){return eb}static set defaultNumberingSystem(e){eb=e}static get defaultOutputCalendar(){return eg}static set defaultOutputCalendar(e){eg=e}static get defaultWeekSettings(){return eE}static set defaultWeekSettings(e){eE=eB(e)}static get twoDigitCutoffYear(){return ev}static set twoDigitCutoffYear(e){ev=e%100}static get throwOnInvalid(){return eS}static set throwOnInvalid(e){eS=e}static resetCaches(){en.resetCache(),U.resetCache(),rz.resetCache(),ep.clear()}}class eI{constructor(e,t){this.reason=e,this.explanation=t}toMessage(){return this.explanation?`${this.reason}: ${this.explanation}`:this.reason}}let ew=[0,31,59,90,120,151,181,212,243,273,304,334],ek=[0,31,60,91,121,152,182,213,244,274,305,335];function ex(e,t){return new eI("unit out of range",`you specified ${t} (of type ${typeof t}) as a ${e}, which is invalid`)}function e_(e,t,r){let i=new Date(Date.UTC(e,t-1,r));e<100&&e>=0&&i.setUTCFullYear(i.getUTCFullYear()-1900);let n=i.getUTCDay();return 0===n?7:n}function eT(e,t){let r=eH(e)?ek:ew,i=r.findIndex(e=>e<t),n=t-r[i];return{month:i+1,day:n}}function eA(e,t){return(e-t+7)%7+1}function ej(e,t=4,r=1){let{year:i,month:n,day:a}=e,s=a+(eH(i)?ek:ew)[n-1],o=eA(e_(i,n,a),r),l=Math.floor((s-o+14-t)/7),d;return l<1?l=e2(d=i-1,t,r):l>e2(i,t,r)?(d=i+1,l=1):d=i,{weekYear:d,weekNumber:l,weekday:o,...e7(e)}}function eC(e,t=4,r=1){let{weekYear:i,weekNumber:n,weekday:a}=e,s=eA(e_(i,1,t),r),o=eZ(i),l=7*n+a-s-7+t,d;l<1?l+=eZ(d=i-1):l>o?(d=i+1,l-=eZ(i)):d=i;let{month:u,day:c}=eT(d,l);return{year:d,month:u,day:c,...e7(e)}}function eN(e){let{year:t,month:r,day:i}=e,n=i+(eH(t)?ek:ew)[r-1];return{year:t,ordinal:n,...e7(e)}}function eD(e){let{year:t,ordinal:r}=e,{month:i,day:n}=eT(t,r);return{year:t,month:i,day:n,...e7(e)}}function eO(e,t){if(!(!eM(e.localWeekday)||!eM(e.localWeekNumber)||!eM(e.localWeekYear)))return{minDaysInFirstWeek:4,startOfWeek:1};if(!eM(e.weekday)||!eM(e.weekNumber)||!eM(e.weekYear))throw new l("Cannot mix locale-based week fields with ISO-based week fields");return eM(e.localWeekday)||(e.weekday=e.localWeekday),eM(e.localWeekNumber)||(e.weekNumber=e.localWeekNumber),eM(e.localWeekYear)||(e.weekYear=e.localWeekYear),delete e.localWeekday,delete e.localWeekNumber,delete e.localWeekYear,{minDaysInFirstWeek:t.getMinDaysInFirstWeek(),startOfWeek:t.getStartOfWeek()}}function eR(e){let t=eq(e.year),r=eG(e.month,1,12),i=eG(e.day,1,eX(e.year,e.month));return t?r?!i&&ex("day",e.day):ex("month",e.month):ex("year",e.year)}function eP(e){let{hour:t,minute:r,second:i,millisecond:n}=e,a=eG(t,0,23)||24===t&&0===r&&0===i&&0===n,s=eG(r,0,59),o=eG(i,0,59),l=eG(n,0,999);return a?s?o?!l&&ex("millisecond",n):ex("second",i):ex("minute",r):ex("hour",t)}function eM(e){return void 0===e}function eL(e){return"number"==typeof e}function eq(e){return"number"==typeof e&&e%1==0}function eJ(){try{return"u">typeof Intl&&!!Intl.RelativeTimeFormat}catch(e){return!1}}function eV(){try{return"u">typeof Intl&&!!Intl.Locale&&("weekInfo"in Intl.Locale.prototype||"getWeekInfo"in Intl.Locale.prototype)}catch(e){return!1}}function eF(e,t,r){if(0!==e.length)return e.reduce((e,i)=>{let n=[t(i),i];return e&&r(e[0],n[0])===e[0]?e:n},null)[1]}function eU(e,t){return Object.prototype.hasOwnProperty.call(e,t)}function eB(e){if(null==e)return null;if("object"!=typeof e)throw new u("Week settings must be an object");if(!eG(e.firstDay,1,7)||!eG(e.minimalDays,1,7)||!Array.isArray(e.weekend)||e.weekend.some(e=>!eG(e,1,7)))throw new u("Invalid week settings");return{firstDay:e.firstDay,minimalDays:e.minimalDays,weekend:Array.from(e.weekend)}}function eG(e,t,r){return eq(e)&&e>=t&&e<=r}function e$(e,t=2){return e<0?"-"+(""+-e).padStart(t,"0"):(""+e).padStart(t,"0")}function eY(e){if(!eM(e)&&null!==e&&""!==e)return parseInt(e,10)}function ez(e){if(!eM(e)&&null!==e&&""!==e)return parseFloat(e)}function eQ(e){if(!eM(e)&&null!==e&&""!==e)return Math.floor(1e3*parseFloat("0."+e))}function eW(e,t,r="round"){let i=10**t;switch(r){case"expand":return e>0?Math.ceil(e*i)/i:Math.floor(e*i)/i;case"trunc":return Math.trunc(e*i)/i;case"round":return Math.round(e*i)/i;case"floor":return Math.floor(e*i)/i;case"ceil":return Math.ceil(e*i)/i;default:throw RangeError(`Value rounding ${r} is out of range`)}}function eH(e){return e%4==0&&(e%100!=0||e%400==0)}function eZ(e){return eH(e)?366:365}function eX(e,t){var r;let i=(r=t-1)-12*Math.floor(r/12)+1;return 2===i?eH(e+(t-i)/12)?29:28:[31,null,31,30,31,30,31,31,30,31,30,31][i-1]}function e0(e){let t=Date.UTC(e.year,e.month-1,e.day,e.hour,e.minute,e.second,e.millisecond);return e.year<100&&e.year>=0&&(t=new Date(t)).setUTCFullYear(e.year,e.month-1,e.day),+t}function e1(e,t,r){return-eA(e_(e,1,t),r)+t-1}function e2(e,t=4,r=1){let i=e1(e,t,r),n=e1(e+1,t,r);return(eZ(e)-i+n)/7}function e3(e){return e>99?e:e>eK.twoDigitCutoffYear?1900+e:2e3+e}function e4(e,t,r,i=null){let n=new Date(e),a={hourCycle:"h23",year:"numeric",month:"2-digit",day:"2-digit",hour:"2-digit",minute:"2-digit"};i&&(a.timeZone=i);let s={timeZoneName:t,...a},o=new Intl.DateTimeFormat(r,s).formatToParts(n).find(e=>"timezonename"===e.type.toLowerCase());return o?o.value:null}function e6(e,t){let r=parseInt(e,10);Number.isNaN(r)&&(r=0);let i=parseInt(t,10)||0,n=r<0||Object.is(r,-0)?-i:i;return 60*r+n}function e5(e){let t=Number(e);if("boolean"==typeof e||""===e||!Number.isFinite(t))throw new u(`Invalid unit value ${e}`);return t}function e8(e,t){let r={};for(let i in e)if(eU(e,i)){let n=e[i];if(null==n)continue;r[t(i)]=e5(n)}return r}function e9(e,t){let r=Math.trunc(Math.abs(e/60)),i=Math.trunc(Math.abs(e%60)),n=e>=0?"+":"-";switch(t){case"short":return`${n}${e$(r,2)}:${e$(i,2)}`;case"narrow":return`${n}${r}${i>0?`:${i}`:""}`;case"techie":return`${n}${e$(r,2)}${e$(i,2)}`;default:throw RangeError(`Value format ${t} is out of range for property format`)}}function e7(e){return["hour","minute","second","millisecond"].reduce((t,r)=>(t[r]=e[r],t),{})}let te=["January","February","March","April","May","June","July","August","September","October","November","December"],tt=["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"],tr=["J","F","M","A","M","J","J","A","S","O","N","D"];function ti(e){switch(e){case"narrow":return[...tr];case"short":return[...tt];case"long":return[...te];case"numeric":return["1","2","3","4","5","6","7","8","9","10","11","12"];case"2-digit":return["01","02","03","04","05","06","07","08","09","10","11","12"];default:return null}}let tn=["Monday","Tuesday","Wednesday","Thursday","Friday","Saturday","Sunday"],ta=["Mon","Tue","Wed","Thu","Fri","Sat","Sun"],ts=["M","T","W","T","F","S","S"];function to(e){switch(e){case"narrow":return[...ts];case"short":return[...ta];case"long":return[...tn];case"numeric":return["1","2","3","4","5","6","7"];default:return null}}let tl=["AM","PM"],td=["Before Christ","Anno Domini"],tu=["BC","AD"],tc=["B","A"];function tp(e){switch(e){case"narrow":return[...tc];case"short":return[...tu];case"long":return[...td];default:return null}}function th(e,t){let r="";for(let i of e)i.literal?r+=i.val:r+=t(i.val);return r}let tm={D:y,DD:f,DDD:g,DDDD:v,t:S,tt:E,ttt:K,tttt:I,T:w,TT:k,TTT:x,TTTT:_,f:T,ff:j,fff:D,ffff:R,F:A,FF:C,FFF:O,FFFF:P};class ty{static create(e,t={}){return new ty(e,t)}static parseFormat(e){let t=null,r="",i=!1,n=[];for(let a=0;a<e.length;a++){let s=e.charAt(a);"'"===s?((r.length>0||i)&&n.push({literal:i||/^\s+$/.test(r),val:""===r?"'":r}),t=null,r="",i=!i):i||s===t?r+=s:(r.length>0&&n.push({literal:/^\s+$/.test(r),val:r}),r=s,t=s)}return r.length>0&&n.push({literal:i||/^\s+$/.test(r),val:r}),n}static macroTokenToFormatOpts(e){return tm[e]}constructor(e,t){this.opts=t,this.loc=e,this.systemLoc=null}formatWithSystemDefault(e,t){return null===this.systemLoc&&(this.systemLoc=this.loc.redefaultToSystem()),this.systemLoc.dtFormatter(e,{...this.opts,...t}).format()}dtFormatter(e,t={}){return this.loc.dtFormatter(e,{...this.opts,...t})}formatDateTime(e,t){return this.dtFormatter(e,t).format()}formatDateTimeParts(e,t){return this.dtFormatter(e,t).formatToParts()}formatInterval(e,t){return this.dtFormatter(e.start,t).dtf.formatRange(e.start.toJSDate(),e.end.toJSDate())}resolvedOptions(e,t){return this.dtFormatter(e,t).resolvedOptions()}num(e,t=0,r){if(this.opts.forceSimple)return e$(e,t);let i={...this.opts};return t>0&&(i.padTo=t),r&&(i.signDisplay=r),this.loc.numberFormatter(i).format(e)}formatDateTimeFromString(e,t){let r="en"===this.loc.listingMode(),i=this.loc.outputCalendar&&"gregory"!==this.loc.outputCalendar,n=(t,r)=>this.loc.extract(e,t,r),a=t=>e.isOffsetFixed&&0===e.offset&&t.allowZ?"Z":e.isValid?e.zone.formatOffset(e.ts,t.format):"",s=(t,i)=>r?ti(t)[e.month-1]:n(i?{month:t}:{month:t,day:"numeric"},"month"),o=(t,i)=>r?to(t)[e.weekday-1]:n(i?{weekday:t}:{weekday:t,month:"long",day:"numeric"},"weekday"),l=t=>{let r=ty.macroTokenToFormatOpts(t);return r?this.formatWithSystemDefault(e,r):t},d=t=>r?tp(t)[e.year<0?0:1]:n({era:t},"era"),u=t=>{switch(t){case"S":return this.num(e.millisecond);case"u":case"SSS":return this.num(e.millisecond,3);case"s":return this.num(e.second);case"ss":return this.num(e.second,2);case"uu":return this.num(Math.floor(e.millisecond/10),2);case"uuu":return this.num(Math.floor(e.millisecond/100));case"m":return this.num(e.minute);case"mm":return this.num(e.minute,2);case"h":return this.num(e.hour%12==0?12:e.hour%12);case"hh":return this.num(e.hour%12==0?12:e.hour%12,2);case"H":return this.num(e.hour);case"HH":return this.num(e.hour,2);case"Z":return a({format:"narrow",allowZ:this.opts.allowZ});case"ZZ":return a({format:"short",allowZ:this.opts.allowZ});case"ZZZ":return a({format:"techie",allowZ:this.opts.allowZ});case"ZZZZ":return e.zone.offsetName(e.ts,{format:"short",locale:this.loc.locale});case"ZZZZZ":return e.zone.offsetName(e.ts,{format:"long",locale:this.loc.locale});case"z":return e.zoneName;case"a":return r?tl[e.hour<12?0:1]:n({hour:"numeric",hourCycle:"h12"},"dayperiod");case"d":return i?n({day:"numeric"},"day"):this.num(e.day);case"dd":return i?n({day:"2-digit"},"day"):this.num(e.day,2);case"c":case"E":return this.num(e.weekday);case"ccc":return o("short",!0);case"cccc":return o("long",!0);case"ccccc":return o("narrow",!0);case"EEE":return o("short",!1);case"EEEE":return o("long",!1);case"EEEEE":return o("narrow",!1);case"L":return i?n({month:"numeric",day:"numeric"},"month"):this.num(e.month);case"LL":return i?n({month:"2-digit",day:"numeric"},"month"):this.num(e.month,2);case"LLL":return s("short",!0);case"LLLL":return s("long",!0);case"LLLLL":return s("narrow",!0);case"M":return i?n({month:"numeric"},"month"):this.num(e.month);case"MM":return i?n({month:"2-digit"},"month"):this.num(e.month,2);case"MMM":return s("short",!1);case"MMMM":return s("long",!1);case"MMMMM":return s("narrow",!1);case"y":return i?n({year:"numeric"},"year"):this.num(e.year);case"yy":return i?n({year:"2-digit"},"year"):this.num(e.year.toString().slice(-2),2);case"yyyy":return i?n({year:"numeric"},"year"):this.num(e.year,4);case"yyyyyy":return i?n({year:"numeric"},"year"):this.num(e.year,6);case"G":return d("short");case"GG":return d("long");case"GGGGG":return d("narrow");case"kk":return this.num(e.weekYear.toString().slice(-2),2);case"kkkk":return this.num(e.weekYear,4);case"W":return this.num(e.weekNumber);case"WW":return this.num(e.weekNumber,2);case"n":return this.num(e.localWeekNumber);case"nn":return this.num(e.localWeekNumber,2);case"ii":return this.num(e.localWeekYear.toString().slice(-2),2);case"iiii":return this.num(e.localWeekYear,4);case"o":return this.num(e.ordinal);case"ooo":return this.num(e.ordinal,3);case"q":return this.num(e.quarter);case"qq":return this.num(e.quarter,2);case"X":return this.num(Math.floor(e.ts/1e3));case"x":return this.num(e.ts);default:return l(t)}};return th(ty.parseFormat(t),u)}formatDurationFromString(e,t){let r="negativeLargestOnly"===this.opts.signMode?-1:1,i=e=>{switch(e[0]){case"S":return"milliseconds";case"s":return"seconds";case"m":return"minutes";case"h":return"hours";case"d":return"days";case"w":return"weeks";case"M":return"months";case"y":return"years";default:return null}},n=(e,t)=>n=>{let a=i(n);if(!a)return n;{let i,s=t.isNegativeDuration&&a!==t.largestUnit?r:1;return i="negativeLargestOnly"===this.opts.signMode&&a!==t.largestUnit?"never":"all"===this.opts.signMode?"always":"auto",this.num(e.get(a)*s,n.length,i)}},a=ty.parseFormat(t),s=a.reduce((e,{literal:t,val:r})=>t?e:e.concat(r),[]),o=e.shiftTo(...s.map(i).filter(e=>e)),l={isNegativeDuration:o<0,largestUnit:Object.keys(o.values)[0]};return th(a,n(o,l))}}let tf=/[A-Za-z_+-]{1,256}(?::?\/[A-Za-z0-9_+-]{1,256}(?:\/[A-Za-z0-9_+-]{1,256})?)?/;function tb(...e){let t=e.reduce((e,t)=>e+t.source,"");return RegExp(`^${t}$`)}function tg(...e){return t=>e.reduce(([e,r,i],n)=>{let[a,s,o]=n(t,i);return[{...e,...a},s||r,o]},[{},null,1]).slice(0,2)}function tv(e,...t){if(null==e)return[null,null];for(let[r,i]of t){let t=r.exec(e);if(t)return i(t)}return[null,null]}function tS(...e){return(t,r)=>{let i,n={};for(i=0;i<e.length;i++)n[e[i]]=eY(t[r+i]);return[n,null,r+i]}}let tE=/(?:([Zz])|([+-]\d\d)(?::?(\d\d))?)/,tK=`(?:${tE.source}?(?:\\[(${tf.source})\\])?)?`,tI=/(\d\d)(?::?(\d\d)(?::?(\d\d)(?:[.,](\d{1,30}))?)?)?/,tw=RegExp(`${tI.source}${tK}`),tk=RegExp(`(?:[Tt]${tw.source})?`),tx=tS("weekYear","weekNumber","weekDay"),t_=tS("year","ordinal"),tT=RegExp(`${tI.source} ?(?:${tE.source}|(${tf.source}))?`),tA=RegExp(`(?: ${tT.source})?`);function tj(e,t,r){let i=e[t];return eM(i)?r:eY(i)}function tC(e,t){return[{hours:tj(e,t,0),minutes:tj(e,t+1,0),seconds:tj(e,t+2,0),milliseconds:eQ(e[t+3])},null,t+4]}function tN(e,t){let r=!e[t]&&!e[t+1],i=e6(e[t+1],e[t+2]);return[{},r?null:es.instance(i),t+3]}function tD(e,t){return[{},e[t]?U.create(e[t]):null,t+1]}let tO=RegExp(`^T?${tI.source}$`),tR=/^-?P(?:(?:(-?\d{1,20}(?:\.\d{1,20})?)Y)?(?:(-?\d{1,20}(?:\.\d{1,20})?)M)?(?:(-?\d{1,20}(?:\.\d{1,20})?)W)?(?:(-?\d{1,20}(?:\.\d{1,20})?)D)?(?:T(?:(-?\d{1,20}(?:\.\d{1,20})?)H)?(?:(-?\d{1,20}(?:\.\d{1,20})?)M)?(?:(-?\d{1,20})(?:[.,](-?\d{1,20}))?S)?)?)$/;function tP(e){let[t,r,i,n,a,s,o,l,d]=e,u="-"===t[0],c=l&&"-"===l[0],p=(e,t=!1)=>void 0!==e&&(t||e&&u)?-e:e;return[{years:p(ez(r)),months:p(ez(i)),weeks:p(ez(n)),days:p(ez(a)),hours:p(ez(s)),minutes:p(ez(o)),seconds:p(ez(l),"-0"===l),milliseconds:p(eQ(d),c)}]}let tM={GMT:0,EDT:-240,EST:-300,CDT:-300,CST:-360,MDT:-360,MST:-420,PDT:-420,PST:-480};function tL(e,t,r,i,n,a,s){let o={year:2===t.length?e3(eY(t)):eY(t),month:tt.indexOf(r)+1,day:eY(i),hour:eY(n),minute:eY(a)};return s&&(o.second=eY(s)),e&&(o.weekday=e.length>3?tn.indexOf(e)+1:ta.indexOf(e)+1),o}let tq=/^(?:(Mon|Tue|Wed|Thu|Fri|Sat|Sun),\s)?(\d{1,2})\s(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)\s(\d{2,4})\s(\d\d):(\d\d)(?::(\d\d))?\s(?:(UT|GMT|[ECMP][SD]T)|([Zz])|(?:([+-]\d\d)(\d\d)))$/;function tJ(e){let[,t,r,i,n,a,s,o,l,d,u,c]=e;return[tL(t,n,i,r,a,s,o),new es(l?tM[l]:d?0:e6(u,c))]}let tV=/^(Mon|Tue|Wed|Thu|Fri|Sat|Sun), (\d\d) (Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec) (\d{4}) (\d\d):(\d\d):(\d\d) GMT$/,tF=/^(Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday), (\d\d)-(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)-(\d\d) (\d\d):(\d\d):(\d\d) GMT$/,tU=/^(Mon|Tue|Wed|Thu|Fri|Sat|Sun) (Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec) ( \d|\d\d) (\d\d):(\d\d):(\d\d) (\d{4})$/;function tB(e){let[,t,r,i,n,a,s,o]=e;return[tL(t,n,i,r,a,s,o),es.utcInstance]}function tG(e){let[,t,r,i,n,a,s,o]=e;return[tL(t,o,r,i,n,a,s),es.utcInstance]}let t$=tb(/([+-]\d{6}|\d{4})(?:-?(\d\d)(?:-?(\d\d))?)?/,tk),tY=tb(/(\d{4})-?W(\d\d)(?:-?(\d))?/,tk),tz=tb(/(\d{4})-?(\d{3})/,tk),tQ=tb(tw),tW=tg(function(e,t){return[{year:tj(e,t),month:tj(e,t+1,1),day:tj(e,t+2,1)},null,t+3]},tC,tN,tD),tH=tg(tx,tC,tN,tD),tZ=tg(t_,tC,tN,tD),tX=tg(tC,tN,tD),t0=tg(tC),t1=tb(/(\d{4})-(\d\d)-(\d\d)/,tA),t2=tb(tT),t3=tg(tC,tN,tD),t4="Invalid Duration",t6={weeks:{days:7,hours:168,minutes:10080,seconds:604800,milliseconds:6048e5},days:{hours:24,minutes:1440,seconds:86400,milliseconds:864e5},hours:{minutes:60,seconds:3600,milliseconds:36e5},minutes:{seconds:60,milliseconds:6e4},seconds:{milliseconds:1e3}},t5={years:{quarters:4,months:12,weeks:52,days:365,hours:8760,minutes:525600,seconds:31536e3,milliseconds:31536e6},quarters:{months:3,weeks:13,days:91,hours:2184,minutes:131040,seconds:7862400,milliseconds:78624e5},months:{weeks:4,days:30,hours:720,minutes:43200,seconds:2592e3,milliseconds:2592e6},...t6},t8={years:{quarters:4,months:12,weeks:52.1775,days:365.2425,hours:8765.82,minutes:525949.2,seconds:0x1e18558,milliseconds:31556952e3},quarters:{months:3,weeks:13.044375,days:91.310625,hours:2191.455,minutes:131487.3,seconds:7889238,milliseconds:7889238e3},months:{weeks:30.436875/7,days:30.436875,hours:730.485,minutes:43829.1,seconds:2629746,milliseconds:2629746e3},...t6},t9=["years","quarters","months","weeks","days","hours","minutes","seconds","milliseconds"],t7=t9.slice(0).reverse();function re(e,t,r=!1){return new rn({values:r?t.values:{...e.values,...t.values||{}},loc:e.loc.clone(t.loc),conversionAccuracy:t.conversionAccuracy||e.conversionAccuracy,matrix:t.matrix||e.matrix})}function rt(e,t){var r;let i=null!=(r=t.milliseconds)?r:0;for(let r of t7.slice(1))t[r]&&(i+=t[r]*e[r].milliseconds);return i}function rr(e,t){let r=0>rt(e,t)?-1:1;t9.reduceRight((i,n)=>{if(eM(t[n]))return i;if(i){let a=t[i]*r,s=e[n][i],o=Math.floor(a/s);t[n]+=o*r,t[i]-=o*s*r}return n},null),t9.reduce((r,i)=>{if(eM(t[i]))return r;if(r){let n=t[r]%1;t[r]-=n,t[i]+=n*e[r][i]}return i},null)}function ri(e){let t={};for(let[r,i]of Object.entries(e))0!==i&&(t[r]=i);return t}class rn{constructor(e){const t="longterm"===e.conversionAccuracy;let r=t?t8:t5;e.matrix&&(r=e.matrix),this.values=e.values,this.loc=e.loc||en.create(),this.conversionAccuracy=t?"longterm":"casual",this.invalid=e.invalid||null,this.matrix=r,this.isLuxonDuration=!0}static fromMillis(e,t){return rn.fromObject({milliseconds:e},t)}static fromObject(e,t={}){if(null==e||"object"!=typeof e)throw new u(`Duration.fromObject: argument expected to be an object, got ${null===e?"null":typeof e}`);return new rn({values:e8(e,rn.normalizeUnit),loc:en.fromObject(t),conversionAccuracy:t.conversionAccuracy,matrix:t.matrix})}static fromDurationLike(e){if(eL(e))return rn.fromMillis(e);if(rn.isDuration(e))return e;if("object"==typeof e)return rn.fromObject(e);throw new u(`Unknown duration argument ${e} of type ${typeof e}`)}static fromISO(e,t){let[r]=tv(e,[tR,tP]);return r?rn.fromObject(r,t):rn.invalid("unparsable",`the input "${e}" can't be parsed as ISO 8601`)}static fromISOTime(e,t){let[r]=tv(e,[tO,t0]);return r?rn.fromObject(r,t):rn.invalid("unparsable",`the input "${e}" can't be parsed as ISO 8601`)}static invalid(e,t=null){if(!e)throw new u("need to specify a reason the Duration is invalid");let r=e instanceof eI?e:new eI(e,t);if(!eK.throwOnInvalid)return new rn({invalid:r});throw new o(r)}static normalizeUnit(e){let t={year:"years",years:"years",quarter:"quarters",quarters:"quarters",month:"months",months:"months",week:"weeks",weeks:"weeks",day:"days",days:"days",hour:"hours",hours:"hours",minute:"minutes",minutes:"minutes",second:"seconds",seconds:"seconds",millisecond:"milliseconds",milliseconds:"milliseconds"}[e?e.toLowerCase():e];if(!t)throw new d(e);return t}static isDuration(e){return e&&e.isLuxonDuration||!1}get locale(){return this.isValid?this.loc.locale:null}get numberingSystem(){return this.isValid?this.loc.numberingSystem:null}toFormat(e,t={}){let r={...t,floor:!1!==t.round&&!1!==t.floor};return this.isValid?ty.create(this.loc,r).formatDurationFromString(this,e):t4}toHuman(e={}){if(!this.isValid)return t4;let t=!1!==e.showZeros,r=t9.map(r=>{let i=this.values[r];return eM(i)||0===i&&!t?null:this.loc.numberFormatter({style:"unit",unitDisplay:"long",...e,unit:r.slice(0,-1)}).format(i)}).filter(e=>e);return this.loc.listFormatter({type:"conjunction",style:e.listStyle||"narrow",...e}).format(r)}toObject(){return this.isValid?{...this.values}:{}}toISO(){if(!this.isValid)return null;let e="P";return 0!==this.years&&(e+=this.years+"Y"),(0!==this.months||0!==this.quarters)&&(e+=this.months+3*this.quarters+"M"),0!==this.weeks&&(e+=this.weeks+"W"),0!==this.days&&(e+=this.days+"D"),(0!==this.hours||0!==this.minutes||0!==this.seconds||0!==this.milliseconds)&&(e+="T"),0!==this.hours&&(e+=this.hours+"H"),0!==this.minutes&&(e+=this.minutes+"M"),(0!==this.seconds||0!==this.milliseconds)&&(e+=eW(this.seconds+this.milliseconds/1e3,3)+"S"),"P"===e&&(e+="T0S"),e}toISOTime(e={}){if(!this.isValid)return null;let t=this.toMillis();return t<0||t>=864e5?null:(e={suppressMilliseconds:!1,suppressSeconds:!1,includePrefix:!1,format:"extended",...e,includeOffset:!1},rz.fromMillis(t,{zone:"UTC"}).toISOTime(e))}toJSON(){return this.toISO()}toString(){return this.toISO()}[Symbol.for("nodejs.util.inspect.custom")](){return this.isValid?`Duration { values: ${JSON.stringify(this.values)} }`:`Duration { Invalid, reason: ${this.invalidReason} }`}toMillis(){return this.isValid?rt(this.matrix,this.values):NaN}valueOf(){return this.toMillis()}plus(e){if(!this.isValid)return this;let t=rn.fromDurationLike(e),r={};for(let e of t9)(eU(t.values,e)||eU(this.values,e))&&(r[e]=t.get(e)+this.get(e));return re(this,{values:r},!0)}minus(e){if(!this.isValid)return this;let t=rn.fromDurationLike(e);return this.plus(t.negate())}mapUnits(e){if(!this.isValid)return this;let t={};for(let r of Object.keys(this.values))t[r]=e5(e(this.values[r],r));return re(this,{values:t},!0)}get(e){return this[rn.normalizeUnit(e)]}set(e){return this.isValid?re(this,{values:{...this.values,...e8(e,rn.normalizeUnit)}}):this}reconfigure({locale:e,numberingSystem:t,conversionAccuracy:r,matrix:i}={}){return re(this,{loc:this.loc.clone({locale:e,numberingSystem:t}),matrix:i,conversionAccuracy:r})}as(e){return this.isValid?this.shiftTo(e).get(e):NaN}normalize(){if(!this.isValid)return this;let e=this.toObject();return rr(this.matrix,e),re(this,{values:e},!0)}rescale(){return this.isValid?re(this,{values:ri(this.normalize().shiftToAll().toObject())},!0):this}shiftTo(...e){let t;if(!this.isValid||0===e.length)return this;e=e.map(e=>rn.normalizeUnit(e));let r={},i={},n=this.toObject();for(let a of t9)if(e.indexOf(a)>=0){t=a;let e=0;for(let t in i)e+=this.matrix[t][a]*i[t],i[t]=0;eL(n[a])&&(e+=n[a]);let s=Math.trunc(e);r[a]=s,i[a]=(1e3*e-1e3*s)/1e3}else eL(n[a])&&(i[a]=n[a]);for(let e in i)0!==i[e]&&(r[t]+=e===t?i[e]:i[e]/this.matrix[t][e]);return rr(this.matrix,r),re(this,{values:r},!0)}shiftToAll(){return this.isValid?this.shiftTo("years","months","weeks","days","hours","minutes","seconds","milliseconds"):this}negate(){if(!this.isValid)return this;let e={};for(let t of Object.keys(this.values))e[t]=0===this.values[t]?0:-this.values[t];return re(this,{values:e},!0)}removeZeros(){return this.isValid?re(this,{values:ri(this.values)},!0):this}get years(){return this.isValid?this.values.years||0:NaN}get quarters(){return this.isValid?this.values.quarters||0:NaN}get months(){return this.isValid?this.values.months||0:NaN}get weeks(){return this.isValid?this.values.weeks||0:NaN}get days(){return this.isValid?this.values.days||0:NaN}get hours(){return this.isValid?this.values.hours||0:NaN}get minutes(){return this.isValid?this.values.minutes||0:NaN}get seconds(){return this.isValid?this.values.seconds||0:NaN}get milliseconds(){return this.isValid?this.values.milliseconds||0:NaN}get isValid(){return null===this.invalid}get invalidReason(){return this.invalid?this.invalid.reason:null}get invalidExplanation(){return this.invalid?this.invalid.explanation:null}equals(e){if(!this.isValid||!e.isValid||!this.loc.equals(e.loc))return!1;for(let i of t9){var t,r;if(t=this.values[i],r=e.values[i],void 0===t||0===t?void 0!==r&&0!==r:t!==r)return!1}return!0}}let ra="Invalid Interval";class rs{constructor(e){this.s=e.start,this.e=e.end,this.invalid=e.invalid||null,this.isLuxonInterval=!0}static invalid(e,t=null){if(!e)throw new u("need to specify a reason the Interval is invalid");let r=e instanceof eI?e:new eI(e,t);if(!eK.throwOnInvalid)return new rs({invalid:r});throw new s(r)}static fromDateTimes(e,t){var r,i;let n=rQ(e),a=rQ(t),s=(r=n,i=a,r&&r.isValid?i&&i.isValid?i<r?rs.invalid("end before start",`The end of an interval must be after its start, but you had start=${r.toISO()} and end=${i.toISO()}`):null:rs.invalid("missing or invalid end"):rs.invalid("missing or invalid start"));return null==s?new rs({start:n,end:a}):s}static after(e,t){let r=rn.fromDurationLike(t),i=rQ(e);return rs.fromDateTimes(i,i.plus(r))}static before(e,t){let r=rn.fromDurationLike(t),i=rQ(e);return rs.fromDateTimes(i.minus(r),i)}static fromISO(e,t){let[r,i]=(e||"").split("/",2);if(r&&i){let e,n,a,s;try{n=(e=rz.fromISO(r,t)).isValid}catch(e){n=!1}try{s=(a=rz.fromISO(i,t)).isValid}catch(e){s=!1}if(n&&s)return rs.fromDateTimes(e,a);if(n){let r=rn.fromISO(i,t);if(r.isValid)return rs.after(e,r)}else if(s){let e=rn.fromISO(r,t);if(e.isValid)return rs.before(a,e)}}return rs.invalid("unparsable",`the input "${e}" can't be parsed as ISO 8601`)}static isInterval(e){return e&&e.isLuxonInterval||!1}get start(){return this.isValid?this.s:null}get end(){return this.isValid?this.e:null}get lastDateTime(){return this.isValid&&this.e?this.e.minus(1):null}get isValid(){return null===this.invalidReason}get invalidReason(){return this.invalid?this.invalid.reason:null}get invalidExplanation(){return this.invalid?this.invalid.explanation:null}length(e="milliseconds"){return this.isValid?this.toDuration(e).get(e):NaN}count(e="milliseconds",t){let r;if(!this.isValid)return NaN;let i=this.start.startOf(e,t);return Math.floor((r=(r=null!=t&&t.useLocaleWeeks?this.end.reconfigure({locale:i.locale}):this.end).startOf(e,t)).diff(i,e).get(e))+(r.valueOf()!==this.end.valueOf())}hasSame(e){return!!this.isValid&&(this.isEmpty()||this.e.minus(1).hasSame(this.s,e))}isEmpty(){return this.s.valueOf()===this.e.valueOf()}isAfter(e){return!!this.isValid&&this.s>e}isBefore(e){return!!this.isValid&&this.e<=e}contains(e){return!!this.isValid&&this.s<=e&&this.e>e}set({start:e,end:t}={}){return this.isValid?rs.fromDateTimes(e||this.s,t||this.e):this}splitAt(...e){if(!this.isValid)return[];let t=e.map(rQ).filter(e=>this.contains(e)).sort((e,t)=>e.toMillis()-t.toMillis()),r=[],{s:i}=this,n=0;for(;i<this.e;){let e=t[n]||this.e,a=+e>+this.e?this.e:e;r.push(rs.fromDateTimes(i,a)),i=a,n+=1}return r}splitBy(e){let t=rn.fromDurationLike(e);if(!this.isValid||!t.isValid||0===t.as("milliseconds"))return[];let{s:r}=this,i=1,n,a=[];for(;r<this.e;){let e=this.start.plus(t.mapUnits(e=>e*i));n=+e>+this.e?this.e:e,a.push(rs.fromDateTimes(r,n)),r=n,i+=1}return a}divideEqually(e){return this.isValid?this.splitBy(this.length()/e).slice(0,e):[]}overlaps(e){return this.e>e.s&&this.s<e.e}abutsStart(e){return!!this.isValid&&+this.e==+e.s}abutsEnd(e){return!!this.isValid&&+e.e==+this.s}engulfs(e){return!!this.isValid&&this.s<=e.s&&this.e>=e.e}equals(e){return!!this.isValid&&!!e.isValid&&this.s.equals(e.s)&&this.e.equals(e.e)}intersection(e){if(!this.isValid)return this;let t=this.s>e.s?this.s:e.s,r=this.e<e.e?this.e:e.e;return t>=r?null:rs.fromDateTimes(t,r)}union(e){if(!this.isValid)return this;let t=this.s<e.s?this.s:e.s,r=this.e>e.e?this.e:e.e;return rs.fromDateTimes(t,r)}static merge(e){let[t,r]=e.sort((e,t)=>e.s-t.s).reduce(([e,t],r)=>t?t.overlaps(r)||t.abutsStart(r)?[e,t.union(r)]:[e.concat([t]),r]:[e,r],[[],null]);return r&&t.push(r),t}static xor(e){let t=null,r=0,i=[],n=e.map(e=>[{time:e.s,type:"s"},{time:e.e,type:"e"}]);for(let e of Array.prototype.concat(...n).sort((e,t)=>e.time-t.time))1===(r+="s"===e.type?1:-1)?t=e.time:(t&&+t!=+e.time&&i.push(rs.fromDateTimes(t,e.time)),t=null);return rs.merge(i)}difference(...e){return rs.xor([this].concat(e)).map(e=>this.intersection(e)).filter(e=>e&&!e.isEmpty())}toString(){return this.isValid?`[${this.s.toISO()} – ${this.e.toISO()})`:ra}[Symbol.for("nodejs.util.inspect.custom")](){return this.isValid?`Interval { start: ${this.s.toISO()}, end: ${this.e.toISO()} }`:`Interval { Invalid, reason: ${this.invalidReason} }`}toLocaleString(e=y,t={}){return this.isValid?ty.create(this.s.loc.clone(t),e).formatInterval(this):ra}toISO(e){return this.isValid?`${this.s.toISO(e)}/${this.e.toISO(e)}`:ra}toISODate(){return this.isValid?`${this.s.toISODate()}/${this.e.toISODate()}`:ra}toISOTime(e){return this.isValid?`${this.s.toISOTime(e)}/${this.e.toISOTime(e)}`:ra}toFormat(e,{separator:t=" – "}={}){return this.isValid?`${this.s.toFormat(e)}${t}${this.e.toFormat(e)}`:ra}toDuration(e,t){return this.isValid?this.e.diff(this.s,e,t):rn.invalid(this.invalidReason)}mapEndpoints(e){return rs.fromDateTimes(e(this.s),e(this.e))}}class ro{static hasDST(e=eK.defaultZone){let t=rz.now().setZone(e).set({month:12});return!e.isUniversal&&t.offset!==t.set({month:6}).offset}static isValidIANAZone(e){return U.isValidZone(e)}static normalizeZone(e){return el(e,eK.defaultZone)}static getStartOfWeek({locale:e=null,locObj:t=null}={}){return(t||en.create(e)).getStartOfWeek()}static getMinimumDaysInFirstWeek({locale:e=null,locObj:t=null}={}){return(t||en.create(e)).getMinDaysInFirstWeek()}static getWeekendWeekdays({locale:e=null,locObj:t=null}={}){return(t||en.create(e)).getWeekendDays().slice()}static months(e="long",{locale:t=null,numberingSystem:r=null,locObj:i=null,outputCalendar:n="gregory"}={}){return(i||en.create(t,r,n)).months(e)}static monthsFormat(e="long",{locale:t=null,numberingSystem:r=null,locObj:i=null,outputCalendar:n="gregory"}={}){return(i||en.create(t,r,n)).months(e,!0)}static weekdays(e="long",{locale:t=null,numberingSystem:r=null,locObj:i=null}={}){return(i||en.create(t,r,null)).weekdays(e)}static weekdaysFormat(e="long",{locale:t=null,numberingSystem:r=null,locObj:i=null}={}){return(i||en.create(t,r,null)).weekdays(e,!0)}static meridiems({locale:e=null}={}){return en.create(e).meridiems()}static eras(e="short",{locale:t=null}={}){return en.create(t,null,"gregory").eras(e)}static features(){return{relative:eJ(),localeWeek:eV()}}}function rl(e,t){let r=e=>e.toUTC(0,{keepLocalTime:!0}).startOf("day").valueOf(),i=r(t)-r(e);return Math.floor(rn.fromMillis(i).as("days"))}function rd(e,t=e=>e){return{regex:e,deser:([e])=>t(function(e){let t=parseInt(e,10);if(!isNaN(t))return t;t="";for(let r=0;r<e.length;r++){let i=e.charCodeAt(r);if(-1!==e[r].search(ed.hanidec))t+=ec.indexOf(e[r]);else for(let e in eu){let[r,n]=eu[e];i>=r&&i<=n&&(t+=i-r)}}return parseInt(t,10)}(e))}}let ru=String.fromCharCode(160),rc=`[ ${ru}]`,rp=RegExp(rc,"g");function rh(e){return e.replace(/\./g,"\\.?").replace(rp,rc)}function rm(e){return e.replace(/\./g,"").replace(rp," ").toLowerCase()}function ry(e,t){return null===e?null:{regex:RegExp(e.map(rh).join("|")),deser:([r])=>e.findIndex(e=>rm(r)===rm(e))+t}}function rf(e,t){return{regex:e,deser:([,e,t])=>e6(e,t),groups:t}}function rb(e){return{regex:e,deser:([e])=>e}}let rg={year:{"2-digit":"yy",numeric:"yyyyy"},month:{numeric:"M","2-digit":"MM",short:"MMM",long:"MMMM"},day:{numeric:"d","2-digit":"dd"},weekday:{short:"EEE",long:"EEEE"},dayperiod:"a",dayPeriod:"a",hour12:{numeric:"h","2-digit":"hh"},hour24:{numeric:"H","2-digit":"HH"},minute:{numeric:"m","2-digit":"mm"},second:{numeric:"s","2-digit":"ss"},timeZoneName:{long:"ZZZZZ",short:"ZZZ"}},rv=null;function rS(e,t){return Array.prototype.concat(...e.map(e=>(function(e,t){if(e.literal)return e;let r=rI(ty.macroTokenToFormatOpts(e.val),t);return null==r||r.includes(void 0)?e:r})(e,t)))}class rE{constructor(e,t){if(this.locale=e,this.format=t,this.tokens=rS(ty.parseFormat(t),e),this.units=this.tokens.map(t=>{let r,i,n,a,s,o,l,d,u,c,p,h,m;return r=eh(e),i=eh(e,"{2}"),n=eh(e,"{3}"),a=eh(e,"{4}"),s=eh(e,"{6}"),o=eh(e,"{1,2}"),l=eh(e,"{1,3}"),d=eh(e,"{1,6}"),u=eh(e,"{1,9}"),c=eh(e,"{2,4}"),p=eh(e,"{4,6}"),h=e=>({regex:RegExp(e.val.replace(/[\-\[\]{}()*+?.,\\\^$|#\s]/g,"\\$&")),deser:([e])=>e,literal:!0}),(m=(m=>{if(t.literal)return h(m);switch(m.val){case"G":return ry(e.eras("short"),0);case"GG":return ry(e.eras("long"),0);case"y":return rd(d);case"yy":case"kk":return rd(c,e3);case"yyyy":case"kkkk":return rd(a);case"yyyyy":return rd(p);case"yyyyyy":return rd(s);case"M":case"L":case"d":case"H":case"h":case"m":case"q":case"s":case"W":return rd(o);case"MM":case"LL":case"dd":case"HH":case"hh":case"mm":case"qq":case"ss":case"WW":return rd(i);case"MMM":return ry(e.months("short",!0),1);case"MMMM":return ry(e.months("long",!0),1);case"LLL":return ry(e.months("short",!1),1);case"LLLL":return ry(e.months("long",!1),1);case"o":case"S":return rd(l);case"ooo":case"SSS":return rd(n);case"u":return rb(u);case"uu":return rb(o);case"uuu":case"E":case"c":return rd(r);case"a":return ry(e.meridiems(),0);case"EEE":return ry(e.weekdays("short",!1),1);case"EEEE":return ry(e.weekdays("long",!1),1);case"ccc":return ry(e.weekdays("short",!0),1);case"cccc":return ry(e.weekdays("long",!0),1);case"Z":case"ZZ":return rf(RegExp(`([+-]${o.source})(?::(${i.source}))?`),2);case"ZZZ":return rf(RegExp(`([+-]${o.source})(${i.source})?`),2);case"z":return rb(/[a-z_+-/]{1,256}?/i);case" ":return rb(/[^\S\n\r]/);default:return h(m)}})(t)||{invalidReason:"missing Intl.DateTimeFormat.formatToParts support"}).token=t,m}),this.disqualifyingUnit=this.units.find(e=>e.invalidReason),!this.disqualifyingUnit){const[e,t]=function(e){let t=e.map(e=>e.regex).reduce((e,t)=>`${e}(${t.source})`,"");return[`^${t}$`,e]}(this.units);this.regex=RegExp(e,"i"),this.handlers=t}}explainFromTokens(e){if(!this.isValid)return{input:e,tokens:this.tokens,invalidReason:this.invalidReason};{let t,r,[i,n]=function(e,t,r){let i=e.match(t);if(!i)return[i,{}];{let e={},t=1;for(let n in r)if(eU(r,n)){let a=r[n],s=a.groups?a.groups+1:1;!a.literal&&a.token&&(e[a.token.val[0]]=a.deser(i.slice(t,t+s))),t+=s}return[i,e]}}(e,this.regex,this.handlers),[a,s,o]=n?(r=null,eM(n.z)||(r=U.create(n.z)),eM(n.Z)||(r||(r=new es(n.Z)),t=n.Z),eM(n.q)||(n.M=(n.q-1)*3+1),eM(n.h)||(n.h<12&&1===n.a?n.h+=12:12===n.h&&0===n.a&&(n.h=0)),0===n.G&&n.y&&(n.y=-n.y),eM(n.u)||(n.S=eQ(n.u)),[Object.keys(n).reduce((e,t)=>{let r=(e=>{switch(e){case"S":return"millisecond";case"s":return"second";case"m":return"minute";case"h":case"H":return"hour";case"d":return"day";case"o":return"ordinal";case"L":case"M":return"month";case"y":return"year";case"E":case"c":return"weekday";case"W":return"weekNumber";case"k":return"weekYear";case"q":return"quarter";default:return null}})(t);return r&&(e[r]=n[t]),e},{}),r,t]):[null,null,void 0];if(eU(n,"a")&&eU(n,"H"))throw new l("Can't include meridiem when specifying 24-hour format");return{input:e,tokens:this.tokens,regex:this.regex,rawMatches:i,matches:n,result:a,zone:s,specificOffset:o}}}get isValid(){return!this.disqualifyingUnit}get invalidReason(){return this.disqualifyingUnit?this.disqualifyingUnit.invalidReason:null}}function rK(e,t,r){return new rE(e,r).explainFromTokens(t)}function rI(e,t){if(!e)return null;let r=ty.create(t,e).dtFormatter((rv||(rv=rz.fromMillis(0x16a2e5618e3)),rv)),i=r.formatToParts(),n=r.resolvedOptions();return i.map(t=>(function(e,t,r){let{type:i,value:n}=e;if("literal"===i){let e=/^\s+$/.test(n);return{literal:!e,val:e?" ":n}}let a=t[i],s=i;"hour"===i&&(s=null!=t.hour12?t.hour12?"hour12":"hour24":null!=t.hourCycle?"h11"===t.hourCycle||"h12"===t.hourCycle?"hour12":"hour24":r.hour12?"hour12":"hour24");let o=rg[s];if("object"==typeof o&&(o=o[a]),o)return{literal:!1,val:o}})(t,e,n))}let rw="Invalid DateTime";function rk(e){return new eI("unsupported zone",`the zone "${e.name}" is not supported`)}function rx(e){return null===e.weekData&&(e.weekData=ej(e.c)),e.weekData}function r_(e){return null===e.localWeekData&&(e.localWeekData=ej(e.c,e.loc.getMinDaysInFirstWeek(),e.loc.getStartOfWeek())),e.localWeekData}function rT(e,t){let r={ts:e.ts,zone:e.zone,c:e.c,o:e.o,loc:e.loc,invalid:e.invalid};return new rz({...r,...t,old:r})}function rA(e,t,r){let i=e-60*t*1e3,n=r.offset(i);if(t===n)return[i,t];i-=(n-t)*6e4;let a=r.offset(i);return n===a?[i,n]:[e-60*Math.min(n,a)*1e3,Math.max(n,a)]}function rj(e,t){let r=new Date(e+=60*t*1e3);return{year:r.getUTCFullYear(),month:r.getUTCMonth()+1,day:r.getUTCDate(),hour:r.getUTCHours(),minute:r.getUTCMinutes(),second:r.getUTCSeconds(),millisecond:r.getUTCMilliseconds()}}function rC(e,t){let r=e.o,i=e.c.year+Math.trunc(t.years),n=e.c.month+Math.trunc(t.months)+3*Math.trunc(t.quarters),a={...e.c,year:i,month:n,day:Math.min(e.c.day,eX(i,n))+Math.trunc(t.days)+7*Math.trunc(t.weeks)},s=rn.fromObject({years:t.years-Math.trunc(t.years),quarters:t.quarters-Math.trunc(t.quarters),months:t.months-Math.trunc(t.months),weeks:t.weeks-Math.trunc(t.weeks),days:t.days-Math.trunc(t.days),hours:t.hours,minutes:t.minutes,seconds:t.seconds,milliseconds:t.milliseconds}).as("milliseconds"),[o,l]=rA(e0(a),r,e.zone);return 0!==s&&(o+=s,l=e.zone.offset(o)),{ts:o,o:l}}function rN(e,t,r,i,n,a){let{setZone:s,zone:o}=r;if((!e||0===Object.keys(e).length)&&!t)return rz.invalid(new eI("unparsable",`the input "${n}" can't be parsed as ${i}`));{let i=rz.fromObject(e,{...r,zone:t||o,specificOffset:a});return s?i:i.setZone(o)}}function rD(e,t,r=!0){return e.isValid?ty.create(en.create("en-US"),{allowZ:r,forceSimple:!0}).formatDateTimeFromString(e,t):null}function rO(e,t,r){let i=e.c.year>9999||e.c.year<0,n="";if(i&&e.c.year>=0&&(n+="+"),n+=e$(e.c.year,i?6:4),"year"===r)return n;if(t){if(n+="-",n+=e$(e.c.month),"month"===r)return n;n+="-"}else if(n+=e$(e.c.month),"month"===r)return n;return n+e$(e.c.day)}function rR(e,t,r,i,n,a,s){let o=!r||0!==e.c.millisecond||0!==e.c.second,l="";switch(s){case"day":case"month":case"year":break;default:if(l+=e$(e.c.hour),"hour"===s)break;if(t){if(l+=":",l+=e$(e.c.minute),"minute"===s)break;o&&(l+=":",l+=e$(e.c.second))}else{if(l+=e$(e.c.minute),"minute"===s)break;o&&(l+=e$(e.c.second))}if("second"===s)break;o&&(!i||0!==e.c.millisecond)&&(l+=".",l+=e$(e.c.millisecond,3))}return n&&(e.isOffsetFixed&&0===e.offset&&!a?l+="Z":e.o<0?(l+="-",l+=e$(Math.trunc(-e.o/60)),l+=":",l+=e$(Math.trunc(-e.o%60))):(l+="+",l+=e$(Math.trunc(e.o/60)),l+=":",l+=e$(Math.trunc(e.o%60)))),a&&(l+="["+e.zone.ianaName+"]"),l}let rP={month:1,day:1,hour:0,minute:0,second:0,millisecond:0},rM={weekNumber:1,weekday:1,hour:0,minute:0,second:0,millisecond:0},rL={ordinal:1,hour:0,minute:0,second:0,millisecond:0},rq=["year","month","day","hour","minute","second","millisecond"],rJ=["weekYear","weekNumber","weekday","hour","minute","second","millisecond"],rV=["year","ordinal","hour","minute","second","millisecond"];function rF(e){let t={year:"year",years:"year",month:"month",months:"month",day:"day",days:"day",hour:"hour",hours:"hour",minute:"minute",minutes:"minute",quarter:"quarter",quarters:"quarter",second:"second",seconds:"second",millisecond:"millisecond",milliseconds:"millisecond",weekday:"weekday",weekdays:"weekday",weeknumber:"weekNumber",weeksnumber:"weekNumber",weeknumbers:"weekNumber",weekyear:"weekYear",weekyears:"weekYear",ordinal:"ordinal"}[e.toLowerCase()];if(!t)throw new d(e);return t}function rU(e){switch(e.toLowerCase()){case"localweekday":case"localweekdays":return"localWeekday";case"localweeknumber":case"localweeknumbers":return"localWeekNumber";case"localweekyear":case"localweekyears":return"localWeekYear";default:return rF(e)}}function rB(e,t){let r,n,a=el(t.zone,eK.defaultZone);if(!a.isValid)return rz.invalid(rk(a));let s=en.fromObject(t);if(eM(e.year))r=eK.now();else{for(let t of rq)eM(e[t])&&(e[t]=rP[t]);let t=eR(e)||eP(e);if(t)return rz.invalid(t);let s=function(e){if(void 0===i&&(i=eK.now()),"iana"!==e.type)return e.offset(i);let t=e.name,r=rY.get(t);return void 0===r&&(r=e.offset(i),rY.set(t,r)),r}(a);[r,n]=rA(e0(e),s,a)}return new rz({ts:r,zone:a,loc:s,o:n})}function rG(e,t,r){let i=!!eM(r.round)||r.round,n=eM(r.rounding)?"trunc":r.rounding,a=(e,a)=>(e=eW(e,i||r.calendary?0:2,r.calendary?"round":n),t.loc.clone(r).relFormatter(r).format(e,a)),s=i=>r.calendary?t.hasSame(e,i)?0:t.startOf(i).diff(e.startOf(i),i).get(i):t.diff(e,i).get(i);if(r.unit)return a(s(r.unit),r.unit);for(let e of r.units){let t=s(e);if(Math.abs(t)>=1)return a(t,e)}return a(e>t?-0:0,r.units[r.units.length-1])}function r$(e){let t={},r;return e.length>0&&"object"==typeof e[e.length-1]?(t=e[e.length-1],r=Array.from(e).slice(0,e.length-1)):r=Array.from(e),[t,r]}let rY=new Map;class rz{constructor(e){const t=e.zone||eK.defaultZone;let r=e.invalid||(Number.isNaN(e.ts)?new eI("invalid input"):null)||(t.isValid?null:rk(t));this.ts=eM(e.ts)?eK.now():e.ts;let i=null,n=null;if(!r)if(e.old&&e.old.ts===this.ts&&e.old.zone.equals(t))[i,n]=[e.old.c,e.old.o];else{const a=eL(e.o)&&!e.old?e.o:t.offset(this.ts);i=(r=Number.isNaN((i=rj(this.ts,a)).year)?new eI("invalid input"):null)?null:i,n=r?null:a}this._zone=t,this.loc=e.loc||en.create(),this.invalid=r,this.weekData=null,this.localWeekData=null,this.c=i,this.o=n,this.isLuxonDateTime=!0}static now(){return new rz({})}static local(){let[e,t]=r$(arguments),[r,i,n,a,s,o,l]=t;return rB({year:r,month:i,day:n,hour:a,minute:s,second:o,millisecond:l},e)}static utc(){let[e,t]=r$(arguments),[r,i,n,a,s,o,l]=t;return e.zone=es.utcInstance,rB({year:r,month:i,day:n,hour:a,minute:s,second:o,millisecond:l},e)}static fromJSDate(e,t={}){let r="[object Date]"===Object.prototype.toString.call(e)?e.valueOf():NaN;if(Number.isNaN(r))return rz.invalid("invalid input");let i=el(t.zone,eK.defaultZone);return i.isValid?new rz({ts:r,zone:i,loc:en.fromObject(t)}):rz.invalid(rk(i))}static fromMillis(e,t={}){if(eL(e))if(e<-864e13||e>864e13)return rz.invalid("Timestamp out of range");else return new rz({ts:e,zone:el(t.zone,eK.defaultZone),loc:en.fromObject(t)});throw new u(`fromMillis requires a numerical input, but received a ${typeof e} with value ${e}`)}static fromSeconds(e,t={}){if(eL(e))return new rz({ts:1e3*e,zone:el(t.zone,eK.defaultZone),loc:en.fromObject(t)});throw new u("fromSeconds requires a numerical input")}static fromObject(e,t={}){var r;let i,n;e=e||{};let a=el(t.zone,eK.defaultZone);if(!a.isValid)return rz.invalid(rk(a));let s=en.fromObject(t),o=e8(e,rU),{minDaysInFirstWeek:d,startOfWeek:u}=eO(o,s),c=eK.now(),p=eM(t.specificOffset)?a.offset(c):t.specificOffset,h=!eM(o.ordinal),m=!eM(o.year),y=!eM(o.month)||!eM(o.day),f=m||y,b=o.weekYear||o.weekNumber;if((f||h)&&b)throw new l("Can't mix weekYear/weekNumber units with year/month/day or ordinals");if(y&&h)throw new l("Can't mix ordinal dates with month/day");let g=b||o.weekday&&!f,v,S,E=rj(c,p);g?(v=rJ,S=rM,E=ej(E,d,u)):h?(v=rV,S=rL,E=eN(E)):(v=rq,S=rP);let K=!1;for(let e of v)eM(o[e])?K?o[e]=S[e]:o[e]=E[e]:K=!0;let I=(g?function(e,t=4,r=1){let i=eq(e.weekYear),n=eG(e.weekNumber,1,e2(e.weekYear,t,r)),a=eG(e.weekday,1,7);return i?n?!a&&ex("weekday",e.weekday):ex("week",e.weekNumber):ex("weekYear",e.weekYear)}(o,d,u):h?(i=eq(o.year),n=eG(o.ordinal,1,eZ(o.year)),i?!n&&ex("ordinal",o.ordinal):ex("year",o.year)):eR(o))||eP(o);if(I)return rz.invalid(I);let[w,k]=(r=g?eC(o,d,u):h?eD(o):o,rA(e0(r),p,a)),x=new rz({ts:w,zone:a,o:k,loc:s});return o.weekday&&f&&e.weekday!==x.weekday?rz.invalid("mismatched weekday",`you can't specify both a weekday of ${o.weekday} and a date of ${x.toISO()}`):x.isValid?x:rz.invalid(x.invalid)}static fromISO(e,t={}){let[r,i]=tv(e,[t$,tW],[tY,tH],[tz,tZ],[tQ,tX]);return rN(r,i,t,"ISO 8601",e)}static fromRFC2822(e,t={}){let[r,i]=tv(e.replace(/\([^()]*\)|[\n\t]/g," ").replace(/(\s\s+)/g," ").trim(),[tq,tJ]);return rN(r,i,t,"RFC 2822",e)}static fromHTTP(e,t={}){let[r,i]=tv(e,[tV,tB],[tF,tB],[tU,tG]);return rN(r,i,t,"HTTP",t)}static fromFormat(e,t,r={}){if(eM(e)||eM(t))throw new u("fromFormat requires an input string and a format");let{locale:i=null,numberingSystem:n=null}=r,[a,s,o,l]=function(e,t,r){let{result:i,zone:n,specificOffset:a,invalidReason:s}=rK(e,t,r);return[i,n,a,s]}(en.fromOpts({locale:i,numberingSystem:n,defaultToEN:!0}),e,t);return l?rz.invalid(l):rN(a,s,r,`format ${t}`,e,o)}static fromString(e,t,r={}){return rz.fromFormat(e,t,r)}static fromSQL(e,t={}){let[r,i]=tv(e,[t1,tW],[t2,t3]);return rN(r,i,t,"SQL",e)}static invalid(e,t=null){if(!e)throw new u("need to specify a reason the DateTime is invalid");let r=e instanceof eI?e:new eI(e,t);if(!eK.throwOnInvalid)return new rz({invalid:r});throw new a(r)}static isDateTime(e){return e&&e.isLuxonDateTime||!1}static parseFormatForOpts(e,t={}){let r=rI(e,en.fromObject(t));return r?r.map(e=>e?e.val:null).join(""):null}static expandFormat(e,t={}){return rS(ty.parseFormat(e),en.fromObject(t)).map(e=>e.val).join("")}static resetCache(){i=void 0,rY.clear()}get(e){return this[e]}get isValid(){return null===this.invalid}get invalidReason(){return this.invalid?this.invalid.reason:null}get invalidExplanation(){return this.invalid?this.invalid.explanation:null}get locale(){return this.isValid?this.loc.locale:null}get numberingSystem(){return this.isValid?this.loc.numberingSystem:null}get outputCalendar(){return this.isValid?this.loc.outputCalendar:null}get zone(){return this._zone}get zoneName(){return this.isValid?this.zone.name:null}get year(){return this.isValid?this.c.year:NaN}get quarter(){return this.isValid?Math.ceil(this.c.month/3):NaN}get month(){return this.isValid?this.c.month:NaN}get day(){return this.isValid?this.c.day:NaN}get hour(){return this.isValid?this.c.hour:NaN}get minute(){return this.isValid?this.c.minute:NaN}get second(){return this.isValid?this.c.second:NaN}get millisecond(){return this.isValid?this.c.millisecond:NaN}get weekYear(){return this.isValid?rx(this).weekYear:NaN}get weekNumber(){return this.isValid?rx(this).weekNumber:NaN}get weekday(){return this.isValid?rx(this).weekday:NaN}get isWeekend(){return this.isValid&&this.loc.getWeekendDays().includes(this.weekday)}get localWeekday(){return this.isValid?r_(this).weekday:NaN}get localWeekNumber(){return this.isValid?r_(this).weekNumber:NaN}get localWeekYear(){return this.isValid?r_(this).weekYear:NaN}get ordinal(){return this.isValid?eN(this.c).ordinal:NaN}get monthShort(){return this.isValid?ro.months("short",{locObj:this.loc})[this.month-1]:null}get monthLong(){return this.isValid?ro.months("long",{locObj:this.loc})[this.month-1]:null}get weekdayShort(){return this.isValid?ro.weekdays("short",{locObj:this.loc})[this.weekday-1]:null}get weekdayLong(){return this.isValid?ro.weekdays("long",{locObj:this.loc})[this.weekday-1]:null}get offset(){return this.isValid?+this.o:NaN}get offsetNameShort(){return this.isValid?this.zone.offsetName(this.ts,{format:"short",locale:this.locale}):null}get offsetNameLong(){return this.isValid?this.zone.offsetName(this.ts,{format:"long",locale:this.locale}):null}get isOffsetFixed(){return this.isValid?this.zone.isUniversal:null}get isInDST(){return!this.isOffsetFixed&&(this.offset>this.set({month:1,day:1}).offset||this.offset>this.set({month:5}).offset)}getPossibleOffsets(){if(!this.isValid||this.isOffsetFixed)return[this];let e=e0(this.c),t=this.zone.offset(e-864e5),r=this.zone.offset(e+864e5),i=this.zone.offset(e-6e4*t),n=this.zone.offset(e-6e4*r);if(i===n)return[this];let a=e-6e4*i,s=e-6e4*n,o=rj(a,i),l=rj(s,n);return o.hour===l.hour&&o.minute===l.minute&&o.second===l.second&&o.millisecond===l.millisecond?[rT(this,{ts:a}),rT(this,{ts:s})]:[this]}get isInLeapYear(){return eH(this.year)}get daysInMonth(){return eX(this.year,this.month)}get daysInYear(){return this.isValid?eZ(this.year):NaN}get weeksInWeekYear(){return this.isValid?e2(this.weekYear):NaN}get weeksInLocalWeekYear(){return this.isValid?e2(this.localWeekYear,this.loc.getMinDaysInFirstWeek(),this.loc.getStartOfWeek()):NaN}resolvedLocaleOptions(e={}){let{locale:t,numberingSystem:r,calendar:i}=ty.create(this.loc.clone(e),e).resolvedOptions(this);return{locale:t,numberingSystem:r,outputCalendar:i}}toUTC(e=0,t={}){return this.setZone(es.instance(e),t)}toLocal(){return this.setZone(eK.defaultZone)}setZone(e,{keepLocalTime:t=!1,keepCalendarTime:r=!1}={}){if((e=el(e,eK.defaultZone)).equals(this.zone))return this;{if(!e.isValid)return rz.invalid(rk(e));let n=this.ts;if(t||r){var i;let t=e.offset(this.ts),r=this.toObject();[n]=(i=e,rA(e0(r),t,i))}return rT(this,{ts:n,zone:e})}}reconfigure({locale:e,numberingSystem:t,outputCalendar:r}={}){return rT(this,{loc:this.loc.clone({locale:e,numberingSystem:t,outputCalendar:r})})}setLocale(e){return this.reconfigure({locale:e})}set(e){var t,r,i;let n;if(!this.isValid)return this;let a=e8(e,rU),{minDaysInFirstWeek:s,startOfWeek:o}=eO(a,this.loc),d=!eM(a.weekYear)||!eM(a.weekNumber)||!eM(a.weekday),u=!eM(a.ordinal),c=!eM(a.year),p=!eM(a.month)||!eM(a.day),h=a.weekYear||a.weekNumber;if((c||p||u)&&h)throw new l("Can't mix weekYear/weekNumber units with year/month/day or ordinals");if(p&&u)throw new l("Can't mix ordinal dates with month/day");d?n=eC({...ej(this.c,s,o),...a},s,o):eM(a.ordinal)?(n={...this.toObject(),...a},eM(a.day)&&(n.day=Math.min(eX(n.year,n.month),n.day))):n=eD({...eN(this.c),...a});let[m,y]=(t=n,r=this.o,i=this.zone,rA(e0(t),r,i));return rT(this,{ts:m,o:y})}plus(e){return this.isValid?rT(this,rC(this,rn.fromDurationLike(e))):this}minus(e){return this.isValid?rT(this,rC(this,rn.fromDurationLike(e).negate())):this}startOf(e,{useLocaleWeeks:t=!1}={}){if(!this.isValid)return this;let r={},i=rn.normalizeUnit(e);switch(i){case"years":r.month=1;case"quarters":case"months":r.day=1;case"weeks":case"days":r.hour=0;case"hours":r.minute=0;case"minutes":r.second=0;case"seconds":r.millisecond=0}if("weeks"===i)if(t){let e=this.loc.getStartOfWeek(),{weekday:t}=this;t<e&&(r.weekNumber=this.weekNumber-1),r.weekday=e}else r.weekday=1;return"quarters"===i&&(r.month=(Math.ceil(this.month/3)-1)*3+1),this.set(r)}endOf(e,t){return this.isValid?this.plus({[e]:1}).startOf(e,t).minus(1):this}toFormat(e,t={}){return this.isValid?ty.create(this.loc.redefaultToEN(t)).formatDateTimeFromString(this,e):rw}toLocaleString(e=y,t={}){return this.isValid?ty.create(this.loc.clone(t),e).formatDateTime(this):rw}toLocaleParts(e={}){return this.isValid?ty.create(this.loc.clone(e),e).formatDateTimeParts(this):[]}toISO({format:e="extended",suppressSeconds:t=!1,suppressMilliseconds:r=!1,includeOffset:i=!0,extendedZone:n=!1,precision:a="milliseconds"}={}){if(!this.isValid)return null;a=rF(a);let s="extended"===e,o=rO(this,s,a);return rq.indexOf(a)>=3&&(o+="T"),o+=rR(this,s,t,r,i,n,a)}toISODate({format:e="extended",precision:t="day"}={}){return this.isValid?rO(this,"extended"===e,rF(t)):null}toISOWeekDate(){return rD(this,"kkkk-'W'WW-c")}toISOTime({suppressMilliseconds:e=!1,suppressSeconds:t=!1,includeOffset:r=!0,includePrefix:i=!1,extendedZone:n=!1,format:a="extended",precision:s="milliseconds"}={}){return this.isValid?(s=rF(s),(i&&rq.indexOf(s)>=3?"T":"")+rR(this,"extended"===a,t,e,r,n,s)):null}toRFC2822(){return rD(this,"EEE, dd LLL yyyy HH:mm:ss ZZZ",!1)}toHTTP(){return rD(this.toUTC(),"EEE, dd LLL yyyy HH:mm:ss 'GMT'")}toSQLDate(){return this.isValid?rO(this,!0):null}toSQLTime({includeOffset:e=!0,includeZone:t=!1,includeOffsetSpace:r=!0}={}){let i="HH:mm:ss.SSS";return(t||e)&&(r&&(i+=" "),t?i+="z":e&&(i+="ZZ")),rD(this,i,!0)}toSQL(e={}){return this.isValid?`${this.toSQLDate()} ${this.toSQLTime(e)}`:null}toString(){return this.isValid?this.toISO():rw}[Symbol.for("nodejs.util.inspect.custom")](){return this.isValid?`DateTime { ts: ${this.toISO()}, zone: ${this.zone.name}, locale: ${this.locale} }`:`DateTime { Invalid, reason: ${this.invalidReason} }`}valueOf(){return this.toMillis()}toMillis(){return this.isValid?this.ts:NaN}toSeconds(){return this.isValid?this.ts/1e3:NaN}toUnixInteger(){return this.isValid?Math.floor(this.ts/1e3):NaN}toJSON(){return this.toISO()}toBSON(){return this.toJSDate()}toObject(e={}){if(!this.isValid)return{};let t={...this.c};return e.includeConfig&&(t.outputCalendar=this.outputCalendar,t.numberingSystem=this.loc.numberingSystem,t.locale=this.loc.locale),t}toJSDate(){return new Date(this.isValid?this.ts:NaN)}diff(e,t="milliseconds",r={}){if(!this.isValid||!e.isValid)return rn.invalid("created by diffing an invalid DateTime");let i={locale:this.locale,numberingSystem:this.numberingSystem,...r},n=(Array.isArray(t)?t:[t]).map(rn.normalizeUnit),a=e.valueOf()>this.valueOf(),s=function(e,t,r,i){let[n,a,s,o]=function(e,t,r){let i,n,a={},s=e;for(let[o,l]of[["years",(e,t)=>t.year-e.year],["quarters",(e,t)=>t.quarter-e.quarter+(t.year-e.year)*4],["months",(e,t)=>t.month-e.month+(t.year-e.year)*12],["weeks",(e,t)=>{let r=rl(e,t);return(r-r%7)/7}],["days",rl]])r.indexOf(o)>=0&&(i=o,a[o]=l(e,t),(n=s.plus(a))>t?(a[o]--,(e=s.plus(a))>t&&(n=e,a[o]--,e=s.plus(a))):e=n);return[e,a,n,i]}(e,t,r),l=t-n,d=r.filter(e=>["hours","minutes","seconds","milliseconds"].indexOf(e)>=0);0===d.length&&(s<t&&(s=n.plus({[o]:1})),s!==n&&(a[o]=(a[o]||0)+l/(s-n)));let u=rn.fromObject(a,i);return d.length>0?rn.fromMillis(l,i).shiftTo(...d).plus(u):u}(a?this:e,a?e:this,n,i);return a?s.negate():s}diffNow(e="milliseconds",t={}){return this.diff(rz.now(),e,t)}until(e){return this.isValid?rs.fromDateTimes(this,e):this}hasSame(e,t,r){if(!this.isValid)return!1;let i=e.valueOf(),n=this.setZone(e.zone,{keepLocalTime:!0});return n.startOf(t,r)<=i&&i<=n.endOf(t,r)}equals(e){return this.isValid&&e.isValid&&this.valueOf()===e.valueOf()&&this.zone.equals(e.zone)&&this.loc.equals(e.loc)}toRelative(e={}){if(!this.isValid)return null;let t=e.base||rz.fromObject({},{zone:this.zone}),r=e.padding?this<t?-e.padding:e.padding:0,i=["years","months","days","hours","minutes","seconds"],n=e.unit;return Array.isArray(e.unit)&&(i=e.unit,n=void 0),rG(t,this.plus(r),{...e,numeric:"always",units:i,unit:n})}toRelativeCalendar(e={}){return this.isValid?rG(e.base||rz.fromObject({},{zone:this.zone}),this,{...e,numeric:"auto",units:["years","months","days"],calendary:!0}):null}static min(...e){if(!e.every(rz.isDateTime))throw new u("min requires all arguments be DateTimes");return eF(e,e=>e.valueOf(),Math.min)}static max(...e){if(!e.every(rz.isDateTime))throw new u("max requires all arguments be DateTimes");return eF(e,e=>e.valueOf(),Math.max)}static fromFormatExplain(e,t,r={}){let{locale:i=null,numberingSystem:n=null}=r;return rK(en.fromOpts({locale:i,numberingSystem:n,defaultToEN:!0}),e,t)}static fromStringExplain(e,t,r={}){return rz.fromFormatExplain(e,t,r)}static buildFormatParser(e,t={}){let{locale:r=null,numberingSystem:i=null}=t;return new rE(en.fromOpts({locale:r,numberingSystem:i,defaultToEN:!0}),e)}static fromFormatParser(e,t,r={}){if(eM(e)||eM(t))throw new u("fromFormatParser requires an input string and a format parser");let{locale:i=null,numberingSystem:n=null}=r,a=en.fromOpts({locale:i,numberingSystem:n,defaultToEN:!0});if(!a.equals(t.locale))throw new u(`fromFormatParser called with a locale of ${a}, but the format parser was created for ${t.locale}`);let{result:s,zone:o,specificOffset:l,invalidReason:d}=t.explainFromTokens(e);return d?rz.invalid(d):rN(s,o,r,`format ${t.format}`,e,l)}static get DATE_SHORT(){return y}static get DATE_MED(){return f}static get DATE_MED_WITH_WEEKDAY(){return b}static get DATE_FULL(){return g}static get DATE_HUGE(){return v}static get TIME_SIMPLE(){return S}static get TIME_WITH_SECONDS(){return E}static get TIME_WITH_SHORT_OFFSET(){return K}static get TIME_WITH_LONG_OFFSET(){return I}static get TIME_24_SIMPLE(){return w}static get TIME_24_WITH_SECONDS(){return k}static get TIME_24_WITH_SHORT_OFFSET(){return x}static get TIME_24_WITH_LONG_OFFSET(){return _}static get DATETIME_SHORT(){return T}static get DATETIME_SHORT_WITH_SECONDS(){return A}static get DATETIME_MED(){return j}static get DATETIME_MED_WITH_SECONDS(){return C}static get DATETIME_MED_WITH_WEEKDAY(){return N}static get DATETIME_FULL(){return D}static get DATETIME_FULL_WITH_SECONDS(){return O}static get DATETIME_HUGE(){return R}static get DATETIME_HUGE_WITH_SECONDS(){return P}}function rQ(e){if(rz.isDateTime(e))return e;if(e&&e.valueOf&&eL(e.valueOf()))return rz.fromJSDate(e);if(e&&"object"==typeof e)return rz.fromObject(e);throw new u(`Unknown datetime argument: ${e}, of type ${typeof e}`)}r.DateTime=rz,r.Duration=rn,r.FixedOffsetZone=es,r.IANAZone=U,r.Info=ro,r.Interval=rs,r.InvalidZone=eo,r.Settings=eK,r.SystemZone=q,r.VERSION="3.7.2",r.Zone=M},558017,(e,t,r)=>{"use strict";var i=e.r(858012);function n(e,t){var r={zone:t};if(e?e instanceof n?this._date=e._date:e instanceof Date?this._date=i.DateTime.fromJSDate(e,r):"number"==typeof e?this._date=i.DateTime.fromMillis(e,r):"string"==typeof e&&(this._date=i.DateTime.fromISO(e,r),this._date.isValid||(this._date=i.DateTime.fromRFC2822(e,r)),this._date.isValid||(this._date=i.DateTime.fromSQL(e,r)),this._date.isValid||(this._date=i.DateTime.fromFormat(e,"EEE, d MMM yyyy HH:mm:ss",r))):this._date=i.DateTime.local(),!this._date||!this._date.isValid)throw Error("CronDate: unhandled timestamp: "+JSON.stringify(e));t&&t!==this._date.zoneName&&(this._date=this._date.setZone(t))}n.prototype.addYear=function(){this._date=this._date.plus({years:1})},n.prototype.addMonth=function(){this._date=this._date.plus({months:1}).startOf("month")},n.prototype.addDay=function(){this._date=this._date.plus({days:1}).startOf("day")},n.prototype.addHour=function(){var e=this._date;this._date=this._date.plus({hours:1}).startOf("hour"),this._date<=e&&(this._date=this._date.plus({hours:1}))},n.prototype.addMinute=function(){var e=this._date;this._date=this._date.plus({minutes:1}).startOf("minute"),this._date<e&&(this._date=this._date.plus({hours:1}))},n.prototype.addSecond=function(){var e=this._date;this._date=this._date.plus({seconds:1}).startOf("second"),this._date<e&&(this._date=this._date.plus({hours:1}))},n.prototype.subtractYear=function(){this._date=this._date.minus({years:1})},n.prototype.subtractMonth=function(){this._date=this._date.minus({months:1}).endOf("month").startOf("second")},n.prototype.subtractDay=function(){this._date=this._date.minus({days:1}).endOf("day").startOf("second")},n.prototype.subtractHour=function(){var e=this._date;this._date=this._date.minus({hours:1}).endOf("hour").startOf("second"),this._date>=e&&(this._date=this._date.minus({hours:1}))},n.prototype.subtractMinute=function(){var e=this._date;this._date=this._date.minus({minutes:1}).endOf("minute").startOf("second"),this._date>e&&(this._date=this._date.minus({hours:1}))},n.prototype.subtractSecond=function(){var e=this._date;this._date=this._date.minus({seconds:1}).startOf("second"),this._date>e&&(this._date=this._date.minus({hours:1}))},n.prototype.getDate=function(){return this._date.day},n.prototype.getFullYear=function(){return this._date.year},n.prototype.getDay=function(){var e=this._date.weekday;return 7==e?0:e},n.prototype.getMonth=function(){return this._date.month-1},n.prototype.getHours=function(){return this._date.hour},n.prototype.getMinutes=function(){return this._date.minute},n.prototype.getSeconds=function(){return this._date.second},n.prototype.getMilliseconds=function(){return this._date.millisecond},n.prototype.getTime=function(){return this._date.valueOf()},n.prototype.getUTCDate=function(){return this._getUTC().day},n.prototype.getUTCFullYear=function(){return this._getUTC().year},n.prototype.getUTCDay=function(){var e=this._getUTC().weekday;return 7==e?0:e},n.prototype.getUTCMonth=function(){return this._getUTC().month-1},n.prototype.getUTCHours=function(){return this._getUTC().hour},n.prototype.getUTCMinutes=function(){return this._getUTC().minute},n.prototype.getUTCSeconds=function(){return this._getUTC().second},n.prototype.toISOString=function(){return this._date.toUTC().toISO()},n.prototype.toJSON=function(){return this._date.toJSON()},n.prototype.setDate=function(e){this._date=this._date.set({day:e})},n.prototype.setFullYear=function(e){this._date=this._date.set({year:e})},n.prototype.setDay=function(e){this._date=this._date.set({weekday:e})},n.prototype.setMonth=function(e){this._date=this._date.set({month:e+1})},n.prototype.setHours=function(e){this._date=this._date.set({hour:e})},n.prototype.setMinutes=function(e){this._date=this._date.set({minute:e})},n.prototype.setSeconds=function(e){this._date=this._date.set({second:e})},n.prototype.setMilliseconds=function(e){this._date=this._date.set({millisecond:e})},n.prototype._getUTC=function(){return this._date.toUTC()},n.prototype.toString=function(){return this.toDate().toString()},n.prototype.toDate=function(){return this._date.toJSDate()},n.prototype.isLastDayOfMonth=function(){var e=this._date.plus({days:1}).startOf("day");return this._date.month!==e.month},n.prototype.isLastWeekdayOfMonth=function(){var e=this._date.plus({days:7}).startOf("day");return this._date.month!==e.month},t.exports=n},346895,(e,t,r)=>{"use strict";function i(e){return{start:e,count:1}}function n(e,t){e.end=t,e.step=t-e.start,e.count=2}function a(e,t,r){t&&(2===t.count?(e.push(i(t.start)),e.push(i(t.end))):e.push(t)),r&&e.push(r)}t.exports=function(e){for(var t=[],r=void 0,s=0;s<e.length;s++){var o=e[s];"number"!=typeof o?(a(t,r,i(o)),r=void 0):r?1===r.count?n(r,o):r.step===o-r.end?(r.count++,r.end=o):2===r.count?(t.push(i(r.start)),n(r=i(r.end),o)):(a(t,r),r=i(o)):r=i(o)}return a(t,r),t}},620029,(e,t,r)=>{"use strict";var i=e.r(346895);t.exports=function(e,t,r){var n=i(e);if(1===n.length){var a=n[0],s=a.step;if(1===s&&a.start===t&&a.end===r)return"*";if(1!==s&&a.start===t&&a.end===r-s+1)return"*/"+s}for(var o=[],l=0,d=n.length;l<d;++l){var u=n[l];if(1===u.count){o.push(u.start);continue}var s=u.step;if(1===u.step){o.push(u.start+"-"+u.end);continue}var c=0==u.start?u.count-1:u.count;u.step*c>u.end?o=o.concat(Array.from({length:u.end-u.start+1}).map(function(e,t){var r=u.start+t;return(r-u.start)%u.step==0?r:null}).filter(function(e){return null!=e})):u.end===r-u.step+1?o.push(u.start+"/"+u.step):o.push(u.start+"-"+u.end+"/"+u.step)}return o.join(",")}},633677,(e,t,r)=>{"use strict";var i=e.r(558017),n=e.r(620029);function a(e,t){this._options=t,this._utc=t.utc||!1,this._tz=this._utc?"UTC":t.tz,this._currentDate=new i(t.currentDate,this._tz),this._startDate=t.startDate?new i(t.startDate,this._tz):null,this._endDate=t.endDate?new i(t.endDate,this._tz):null,this._isIterator=t.iterator||!1,this._hasIterated=!1,this._nthDayOfWeek=t.nthDayOfWeek||0,this.fields=a._freezeFields(e)}a.map=["second","minute","hour","dayOfMonth","month","dayOfWeek"],a.predefined={"@yearly":"0 0 1 1 *","@monthly":"0 0 1 * *","@weekly":"0 0 * * 0","@daily":"0 0 * * *","@hourly":"0 * * * *"},a.constraints=[{min:0,max:59,chars:[]},{min:0,max:59,chars:[]},{min:0,max:23,chars:[]},{min:1,max:31,chars:["L"]},{min:1,max:12,chars:[]},{min:0,max:7,chars:["L"]}],a.daysInMonth=[31,29,31,30,31,30,31,31,30,31,30,31],a.aliases={month:{jan:1,feb:2,mar:3,apr:4,may:5,jun:6,jul:7,aug:8,sep:9,oct:10,nov:11,dec:12},dayOfWeek:{sun:0,mon:1,tue:2,wed:3,thu:4,fri:5,sat:6}},a.parseDefaults=["0","*","*","*","*","*"],a.standardValidCharacters=/^[,*\d/-]+$/,a.dayOfWeekValidCharacters=/^[?,*\dL#/-]+$/,a.dayOfMonthValidCharacters=/^[?,*\dL/-]+$/,a.validCharacters={second:a.standardValidCharacters,minute:a.standardValidCharacters,hour:a.standardValidCharacters,dayOfMonth:a.dayOfMonthValidCharacters,month:a.standardValidCharacters,dayOfWeek:a.dayOfWeekValidCharacters},a._isValidConstraintChar=function(e,t){return"string"==typeof t&&e.chars.some(function(e){return t.indexOf(e)>-1})},a._parseField=function(e,t,r){switch(e){case"month":case"dayOfWeek":var i=a.aliases[e];t=t.replace(/[a-z]{3}/gi,function(e){if(void 0!==i[e=e.toLowerCase()])return i[e];throw Error('Validation error, cannot resolve alias "'+e+'"')})}if(!a.validCharacters[e].test(t))throw Error("Invalid characters, got value: "+t);function n(e){var t=e.split("/");if(t.length>2)throw Error("Invalid repeat: "+e);return t.length>1?(t[0]==+t[0]&&(t=[t[0]+"-"+r.max,t[1]]),s(t[0],t[t.length-1])):s(e,1)}function s(t,i){var n=[],a=t.split("-");if(a.length>1){if(a.length<2)return+t;if(!a[0].length){if(!a[1].length)throw Error("Invalid range: "+t);return+t}var s=+a[0],o=+a[1];if(Number.isNaN(s)||Number.isNaN(o)||s<r.min||o>r.max)throw Error("Constraint error, got range "+s+"-"+o+" expected range "+r.min+"-"+r.max);if(s>o)throw Error("Invalid range: "+t);var l=+i;if(Number.isNaN(l)||l<=0)throw Error("Constraint error, cannot repeat at every "+l+" time.");"dayOfWeek"===e&&o%7==0&&n.push(0);for(var d=s;d<=o;d++)-1===n.indexOf(d)&&l>0&&l%i==0?(l=1,n.push(d)):l++;return n}return Number.isNaN(+t)?t:+t}return -1!==t.indexOf("*")?t=t.replace(/\*/g,r.min+"-"+r.max):-1!==t.indexOf("?")&&(t=t.replace(/\?/g,r.min+"-"+r.max)),function(t){var i=[];function s(t){if(t instanceof Array)for(var n=0,s=t.length;n<s;n++){var o=t[n];if(a._isValidConstraintChar(r,o)){i.push(o);continue}if("number"!=typeof o||Number.isNaN(o)||o<r.min||o>r.max)throw Error("Constraint error, got value "+o+" expected range "+r.min+"-"+r.max);i.push(o)}else{if(a._isValidConstraintChar(r,t))return void i.push(t);var l=+t;if(Number.isNaN(l)||l<r.min||l>r.max)throw Error("Constraint error, got value "+t+" expected range "+r.min+"-"+r.max);"dayOfWeek"===e&&(l%=7),i.push(l)}}var o=t.split(",");if(!o.every(function(e){return e.length>0}))throw Error("Invalid list value format");if(o.length>1)for(var l=0,d=o.length;l<d;l++)s(n(o[l]));else s(n(t));return i.sort(a._sortCompareFn),i}(t)},a._sortCompareFn=function(e,t){var r="number"==typeof e,i="number"==typeof t;return r&&i?e-t:!r&&i?1:r&&!i?-1:e.localeCompare(t)},a._handleMaxDaysInMonth=function(e){if(1===e.month.length){var t=a.daysInMonth[e.month[0]-1];if(e.dayOfMonth[0]>t)throw Error("Invalid explicit day of month definition");return e.dayOfMonth.filter(function(e){return"L"===e||e<=t}).sort(a._sortCompareFn)}},a._freezeFields=function(e){for(var t=0,r=a.map.length;t<r;++t){var i=a.map[t],n=e[i];e[i]=Object.freeze(n)}return Object.freeze(e)},a.prototype._applyTimezoneShift=function(e,t,r){if("Month"===r||"Day"===r){var i=e.getTime();e[t+r](),i===e.getTime()&&(0===e.getMinutes()&&0===e.getSeconds()?e.addHour():59===e.getMinutes()&&59===e.getSeconds()&&e.subtractHour())}else{var n=e.getHours();e[t+r]();var a=e.getHours(),s=a-n;2===s?24!==this.fields.hour.length&&(this._dstStart=a):0===s&&0===e.getMinutes()&&0===e.getSeconds()&&24!==this.fields.hour.length&&(this._dstEnd=a)}},a.prototype._findSchedule=function(e){function t(e,t){for(var r=0,i=t.length;r<i;r++)if(t[r]>=e)return t[r]===e;return t[0]===e}function r(e){return e.length>0&&e.some(function(e){return"string"==typeof e&&e.indexOf("L")>=0})}for(var n=(e=e||!1)?"subtract":"add",s=new i(this._currentDate,this._tz),o=this._startDate,l=this._endDate,d=s.getTime(),u=0;u<1e4;){if(u++,e){if(o&&s.getTime()-o.getTime()<0)throw Error("Out of the timespan range")}else if(l&&l.getTime()-s.getTime()<0)throw Error("Out of the timespan range");var c=t(s.getDate(),this.fields.dayOfMonth);r(this.fields.dayOfMonth)&&(c=c||s.isLastDayOfMonth());var p=t(s.getDay(),this.fields.dayOfWeek);r(this.fields.dayOfWeek)&&(p=p||this.fields.dayOfWeek.some(function(e){if(!r([e]))return!1;var t=Number.parseInt(e[0])%7;if(Number.isNaN(t))throw Error("Invalid last weekday of the month expression: "+e);return s.getDay()===t&&s.isLastWeekdayOfMonth()}));var h=this.fields.dayOfMonth.length>=a.daysInMonth[s.getMonth()],m=this.fields.dayOfWeek.length===a.constraints[5].max-a.constraints[5].min+1,y=s.getHours();if(!c&&(!p||m)||!h&&m&&!c||h&&!m&&!p||this._nthDayOfWeek>0&&!function(e,t){if(t<6){if(8>e.getDate()&&1===t)return!0;var r=e.getDate()%7?1:0;return Math.floor((e.getDate()-e.getDate()%7)/7)+r===t}return!1}(s,this._nthDayOfWeek)){this._applyTimezoneShift(s,n,"Day");continue}if(!t(s.getMonth()+1,this.fields.month)){this._applyTimezoneShift(s,n,"Month");continue}if(t(y,this.fields.hour)){if(this._dstEnd===y&&!e){this._dstEnd=null,this._applyTimezoneShift(s,"add","Hour");continue}}else if(this._dstStart!==y){this._dstStart=null,this._applyTimezoneShift(s,n,"Hour");continue}else if(!t(y-1,this.fields.hour)){s[n+"Hour"]();continue}if(!t(s.getMinutes(),this.fields.minute)){this._applyTimezoneShift(s,n,"Minute");continue}if(!t(s.getSeconds(),this.fields.second)){this._applyTimezoneShift(s,n,"Second");continue}if(d===s.getTime()){"add"===n||0===s.getMilliseconds()?this._applyTimezoneShift(s,n,"Second"):s.setMilliseconds(0);continue}break}if(u>=1e4)throw Error("Invalid expression, loop limit exceeded");return this._currentDate=new i(s,this._tz),this._hasIterated=!0,s},a.prototype.next=function(){var e=this._findSchedule();return this._isIterator?{value:e,done:!this.hasNext()}:e},a.prototype.prev=function(){var e=this._findSchedule(!0);return this._isIterator?{value:e,done:!this.hasPrev()}:e},a.prototype.hasNext=function(){var e=this._currentDate,t=this._hasIterated;try{return this._findSchedule(),!0}catch(e){return!1}finally{this._currentDate=e,this._hasIterated=t}},a.prototype.hasPrev=function(){var e=this._currentDate,t=this._hasIterated;try{return this._findSchedule(!0),!0}catch(e){return!1}finally{this._currentDate=e,this._hasIterated=t}},a.prototype.iterate=function(e,t){var r=[];if(e>=0)for(var i=0,n=e;i<n;i++)try{var a=this.next();r.push(a),t&&t(a,i)}catch(e){break}else for(var i=0,n=e;i>n;i--)try{var a=this.prev();r.push(a),t&&t(a,i)}catch(e){break}return r},a.prototype.reset=function(e){this._currentDate=new i(e||this._options.currentDate)},a.prototype.stringify=function(e){for(var t=[],r=+!e,i=a.map.length;r<i;++r){var s=a.map[r],o=this.fields[s],l=a.constraints[r];"dayOfMonth"===s&&1===this.fields.month.length?l={min:1,max:a.daysInMonth[this.fields.month[0]-1]}:"dayOfWeek"===s&&(l={min:0,max:6},o=7===o[o.length-1]?o.slice(0,-1):o),t.push(n(o,l.min,l.max))}return t.join(" ")},a.parse=function(e,t){var r=this;return"function"==typeof t&&(t={}),function(e,t){t||(t={}),void 0===t.currentDate&&(t.currentDate=new i(void 0,r._tz)),a.predefined[e]&&(e=a.predefined[e]);var n=[],s=(e+"").trim().split(/\s+/);if(s.length>6)throw Error("Invalid cron expression");for(var o=a.map.length-s.length,l=0,d=a.map.length;l<d;++l){var u=a.map[l],c=s[s.length>d?l:l-o];if(l<o||!c)n.push(a._parseField(u,a.parseDefaults[l],a.constraints[l]));else{var p="dayOfWeek"===u?function(e){var r=e.split("#");if(r.length>1){var i=+r[r.length-1];if(/,/.test(e))throw Error("Constraint error, invalid dayOfWeek `#` and `,` special characters are incompatible");if(/\//.test(e))throw Error("Constraint error, invalid dayOfWeek `#` and `/` special characters are incompatible");if(/-/.test(e))throw Error("Constraint error, invalid dayOfWeek `#` and `-` special characters are incompatible");if(r.length>2||Number.isNaN(i)||i<1||i>5)throw Error("Constraint error, invalid dayOfWeek occurrence number (#)");return t.nthDayOfWeek=i,r[0]}return e}(c):c;n.push(a._parseField(u,p,a.constraints[l]))}}for(var h={},l=0,d=a.map.length;l<d;l++)h[a.map[l]]=n[l];var m=a._handleMaxDaysInMonth(h);return h.dayOfMonth=m||h.dayOfMonth,new a(h,t)}(e,t)},a.fieldsToExpression=function(e,t){for(var r={},i=0,n=a.map.length;i<n;++i){var s=a.map[i],o=e[s];!function(e,t,r){if(!t)throw Error("Validation error, Field "+e+" is missing");if(0===t.length)throw Error("Validation error, Field "+e+" contains no values");for(var i=0,n=t.length;i<n;i++){var s=t[i];if(!a._isValidConstraintChar(r,s)&&("number"!=typeof s||Number.isNaN(s)||s<r.min||s>r.max))throw Error("Constraint error, got value "+s+" expected range "+r.min+"-"+r.max)}}(s,o,a.constraints[i]);for(var l=[],d=-1;++d<o.length;)l[d]=o[d];if((o=l.sort(a._sortCompareFn).filter(function(e,t,r){return!t||e!==r[t-1]})).length!==l.length)throw Error("Validation error, Field "+s+" contains duplicate values");r[s]=o}var u=a._handleMaxDaysInMonth(r);return r.dayOfMonth=u||r.dayOfMonth,new a(r,t||{})},t.exports=a},564373,(e,t,r)=>{"use strict";var i=e.r(633677);function n(){}n._parseEntry=function(e){var t=e.split(" ");if(6===t.length)return{interval:i.parse(e)};if(t.length>6)return{interval:i.parse(t.slice(0,6).join(" ")),command:t.slice(6,t.length)};throw Error("Invalid entry: "+e)},n.parseExpression=function(e,t){return i.parse(e,t)},n.fieldsToExpression=function(e,t){return i.fieldsToExpression(e,t)},n.parseString=function(e){for(var t=e.split("\n"),r={variables:{},expressions:[],errors:{}},i=0,a=t.length;i<a;i++){var s=t[i],o=null,l=s.trim();if(l.length>0)if(l.match(/^#/))continue;else if(o=l.match(/^(.*)=(.*)$/))r.variables[o[1]]=o[2];else{var d=null;try{d=n._parseEntry("0 "+l),r.expressions.push(d.interval)}catch(e){r.errors[l]=e}}}return r},n.parseFile=function(t,r){e.r(522734).readFile(t,function(e,t){return e?void r(e):r(null,n.parseString(t.toString()))})},t.exports=n},878156,342104,630586,e=>{"use strict";let t,r,i,n,a,s,o,l;class d{static normalize(e){return Number.isFinite(e)?{type:"fixed",delay:e}:e||void 0}static calculate(e,t,r,i,n){if(e)return(function(e,t){if(e.type in d.builtinStrategies)return d.builtinStrategies[e.type](e.delay,e.jitter);if(t)return t;throw Error(`Unknown backoff strategy ${e.type}.
      If a custom backoff strategy is used, specify it when the queue is created.`)})(e,n)(t,e.type,r,i)}}d.builtinStrategies={fixed:function(e,t=0){return function(){return t>0?Math.floor(Math.random()*e*t+e*(1-t)):e}},exponential:function(e,t=0){return function(r){if(!(t>0))return Math.round(Math.pow(2,r-1)*e);{let i=Math.round(Math.pow(2,r-1)*e);return Math.floor(Math.random()*i*t+i*(1-t))}}}};var u,c,p,h,m,y,f,b,g,v,S,E,K,I,w,k,x,_,T,A,j,C,N,D,O,R,P=e.i(233405),M=e.i(504446),L=e.i(37702);(u=v||(v={}))[u.Init=0]="Init",u[u.Start=1]="Start",u[u.Stop=2]="Stop",u[u.GetChildrenValuesResponse=3]="GetChildrenValuesResponse",u[u.GetIgnoredChildrenFailuresResponse=4]="GetIgnoredChildrenFailuresResponse",u[u.GetDependenciesCountResponse=5]="GetDependenciesCountResponse",u[u.MoveToWaitingChildrenResponse=6]="MoveToWaitingChildrenResponse",u[u.Cancel=7]="Cancel",u[u.GetDependenciesResponse=8]="GetDependenciesResponse",(c=S||(S={}))[c.JobNotExist=-1]="JobNotExist",c[c.JobLockNotExist=-2]="JobLockNotExist",c[c.JobNotInState=-3]="JobNotInState",c[c.JobPendingChildren=-4]="JobPendingChildren",c[c.ParentJobNotExist=-5]="ParentJobNotExist",c[c.JobLockMismatch=-6]="JobLockMismatch",c[c.ParentJobCannotBeReplaced=-7]="ParentJobCannotBeReplaced",c[c.JobBelongsToJobScheduler=-8]="JobBelongsToJobScheduler",c[c.JobHasFailedChildren=-9]="JobHasFailedChildren",c[c.SchedulerJobIdCollision=-10]="SchedulerJobIdCollision",c[c.SchedulerJobSlotsBusy=-11]="SchedulerJobSlotsBusy",(p=E||(E={}))[p.Completed=0]="Completed",p[p.Error=1]="Error",p[p.Failed=2]="Failed",p[p.InitFailed=3]="InitFailed",p[p.InitCompleted=4]="InitCompleted",p[p.Log=5]="Log",p[p.MoveToDelayed=6]="MoveToDelayed",p[p.MoveToWait=7]="MoveToWait",p[p.Progress=8]="Progress",p[p.Update=9]="Update",p[p.GetChildrenValues=10]="GetChildrenValues",p[p.GetIgnoredChildrenFailures=11]="GetIgnoredChildrenFailures",p[p.GetDependenciesCount=12]="GetDependenciesCount",p[p.MoveToWaitingChildren=13]="MoveToWaitingChildren",p[p.GetDependencies=14]="GetDependencies",(h=K||(K={}))[h.ONE_MINUTE=1]="ONE_MINUTE",h[h.FIVE_MINUTES=5]="FIVE_MINUTES",h[h.FIFTEEN_MINUTES=15]="FIFTEEN_MINUTES",h[h.THIRTY_MINUTES=30]="THIRTY_MINUTES",h[h.ONE_HOUR=60]="ONE_HOUR",h[h.ONE_WEEK=10080]="ONE_WEEK",h[h.TWO_WEEKS=20160]="TWO_WEEKS",h[h.ONE_MONTH=80640]="ONE_MONTH",(m=I||(I={})).QueueName="bullmq.queue.name",m.QueueOperation="bullmq.queue.operation",m.BulkCount="bullmq.job.bulk.count",m.BulkNames="bullmq.job.bulk.names",m.JobName="bullmq.job.name",m.JobId="bullmq.job.id",m.JobKey="bullmq.job.key",m.JobIds="bullmq.job.ids",m.JobAttemptsMade="bullmq.job.attempts.made",m.DeduplicationKey="bullmq.job.deduplication.key",m.JobOptions="bullmq.job.options",m.JobProgress="bullmq.job.progress",m.QueueDrainDelay="bullmq.queue.drain.delay",m.QueueGrace="bullmq.queue.grace",m.QueueCleanLimit="bullmq.queue.clean.limit",m.QueueRateLimit="bullmq.queue.rate.limit",m.JobType="bullmq.job.type",m.QueueOptions="bullmq.queue.options",m.QueueEventMaxLength="bullmq.queue.event.max.length",m.QueueJobsState="bullmq.queue.jobs.state",m.WorkerOptions="bullmq.worker.options",m.WorkerName="bullmq.worker.name",m.WorkerId="bullmq.worker.id",m.WorkerRateLimit="bullmq.worker.rate.limit",m.WorkerDoNotWaitActive="bullmq.worker.do.not.wait.active",m.WorkerForceClose="bullmq.worker.force.close",m.WorkerStalledJobs="bullmq.worker.stalled.jobs",m.WorkerFailedJobs="bullmq.worker.failed.jobs",m.WorkerJobsToExtendLocks="bullmq.worker.jobs.to.extend.locks",m.JobFinishedTimestamp="bullmq.job.finished.timestamp",m.JobAttemptFinishedTimestamp="bullmq.job.attempt_finished_timestamp",m.JobProcessedTimestamp="bullmq.job.processed.timestamp",m.JobResult="bullmq.job.result",m.JobFailedReason="bullmq.job.failed.reason",m.FlowName="bullmq.flow.name",m.JobSchedulerId="bullmq.job.scheduler.id",m.JobStatus="bullmq.job.status",(y=w||(w={})).QueueJobsCount="bullmq.queue.jobs",y.JobsCompleted="bullmq.jobs.completed",y.JobsFailed="bullmq.jobs.failed",y.JobsDelayed="bullmq.jobs.delayed",y.JobsRetried="bullmq.jobs.retried",y.JobsWaiting="bullmq.jobs.waiting",y.JobsWaitingChildren="bullmq.jobs.waiting_children",y.JobDuration="bullmq.job.duration",(f=k||(k={}))[f.INTERNAL=0]="INTERNAL",f[f.SERVER=1]="SERVER",f[f.CLIENT=2]="CLIENT",f[f.PRODUCER=3]="PRODUCER",f[f.CONSUMER=4]="CONSUMER";var q=e.i(427699);let J={1:"Uncaught Fatal Exception",2:"Unused",3:"Internal JavaScript Parse Error",4:"Internal JavaScript Evaluation Failure",5:"Fatal Error",6:"Non-function Internal Exception Handler",7:"Internal Exception Handler Run-Time Failure",8:"Unused",9:"Invalid Argument",10:"Internal JavaScript Run-Time Failure",12:"Invalid Debug Argument",13:"Unfinished Top-Level Await"};class V extends q.EventEmitter{constructor(e,t,r={useWorkerThreads:!1}){super(),this.mainFile=e,this.processFile=t,this.opts=r,this._exitCode=null,this._signalCode=null,this._killed=!1}get pid(){if(this.childProcess)return this.childProcess.pid;if(this.worker)return Math.abs(this.worker.threadId);throw Error("No child process or worker thread")}get exitCode(){return this._exitCode}get signalCode(){return this._signalCode}get killed(){return this.childProcess?this.childProcess.killed:this._killed}async init(){let e,t=await U(process.execArgv);this.opts.useWorkerThreads?this.worker=e=new L.Worker(this.mainFile,Object.assign({execArgv:t,stdin:!0,stdout:!0,stderr:!0},this.opts.workerThreadsOptions?this.opts.workerThreadsOptions:{})):this.childProcess=e=(0,P.fork)(this.mainFile,[],Object.assign({execArgv:t,stdio:"pipe"},this.opts.workerForkOptions?this.opts.workerForkOptions:{})),e.on("exit",(t,r)=>{this._exitCode=t,r=void 0===r?null:r,this._signalCode=r,this._killed=!0,this.emit("exit",t,r),e.removeAllListeners(),this.removeAllListeners()}),e.on("error",(...e)=>this.emit("error",...e)),e.on("message",(...e)=>this.emit("message",...e)),e.on("close",(...e)=>this.emit("close",...e)),e.stdout.pipe(process.stdout),e.stderr.pipe(process.stderr),await this.initChild()}async send(e){return new Promise((t,r)=>{this.childProcess?this.childProcess.send(e,e=>{e?r(e):t()}):this.worker?t(this.worker.postMessage(e)):t()})}killProcess(e="SIGKILL"){this.childProcess?this.childProcess.kill(e):this.worker&&this.worker.terminate()}async kill(e="SIGKILL",t){var r;if(this.hasProcessExited())return;let i=(r=this.childProcess||this.worker,new Promise(e=>{r.once("exit",()=>e())}));if(this.killProcess(e),void 0!==t&&(0===t||isFinite(t))){let e=setTimeout(()=>{this.hasProcessExited()||this.killProcess("SIGKILL")},t);await i,clearTimeout(e)}await i}async initChild(){let e=new Promise((e,t)=>{let r=n=>{if(Object.values(E).includes(n.cmd)){if(n.cmd===E.InitCompleted)e();else if(n.cmd===E.InitFailed){let e=Error();e.stack=n.err.stack,e.message=n.err.message,t(e)}this.off("message",r),this.off("close",i)}},i=(e,n)=>{e>128&&(e-=128);let a=J[e]||`Unknown exit code ${e}`;t(Error(`Error initializing child: ${a} and signal ${n}`)),this.off("message",r),this.off("close",i)};this.on("message",r),this.on("close",i)});await this.send({cmd:v.Init,value:this.processFile}),await e}hasProcessExited(){return!!(null!==this.exitCode||this.signalCode)}}let F=async()=>new Promise(e=>{let t=(0,M.createServer)();t.listen(0,()=>{let{port:r}=t.address();t.close(()=>e(r))})}),U=async e=>{let t=[],r=[];for(let i=0;i<e.length;i++){let n=e[i];if(-1===n.indexOf("--inspect"))t.push(n);else{let e=n.split("=")[0],t=await F();r.push(`${e}=${t}`)}}return t.concat(r)};var B=e.i(814747);class G{constructor({mainFile:e=B.join(process.cwd(),"dist/esm/classes/main.js"),useWorkerThreads:t,workerForkOptions:r,workerThreadsOptions:i}){this.retained={},this.free={},this.opts={mainFile:e,useWorkerThreads:t,workerForkOptions:r,workerThreadsOptions:i}}async retain(e){let t=this.getFree(e).pop();if(t)return this.retained[t.pid]=t,t;(t=new V(this.opts.mainFile,e,{useWorkerThreads:this.opts.useWorkerThreads,workerForkOptions:this.opts.workerForkOptions,workerThreadsOptions:this.opts.workerThreadsOptions})).on("exit",this.remove.bind(this,t));try{if(await t.init(),null!==t.exitCode||null!==t.signalCode)throw Error("Child exited before it could be retained");return this.retained[t.pid]=t,t}catch(e){throw console.error(e),this.release(t),e}}release(e){delete this.retained[e.pid],this.getFree(e.processFile).push(e)}remove(e){delete this.retained[e.pid];let t=this.getFree(e.processFile),r=t.indexOf(e);r>-1&&t.splice(r,1)}async kill(e,t="SIGKILL"){return this.remove(e),e.kill(t,3e4)}async clean(){let e=Object.values(this.retained).concat(this.getAllFree());this.retained={},this.free={},await Promise.all(e.map(e=>this.kill(e,"SIGTERM")))}getFree(e){return this.free[e]=this.free[e]||[]}getAllFree(){return Object.values(this.free).reduce((e,t)=>e.concat(t),[])}}var $=e.i(82903);t=globalThis.AbortController?globalThis.AbortController:$.AbortController;class Y extends t{}var z=e.i(254799),Q=e.i(124814);class W extends Error{constructor(e,t){super(null!=e?e:"Connection is closed"),this.cause=t,this.name="ConnectionClosedError",Object.setPrototypeOf(this,new.target.prototype)}}var H=e.i(212045);let Z={value:null};function X(e,t,r){try{return e.apply(t,r)}catch(e){return Z.value=e,Z}}function ee(e){let t={};for(let r=0;r<e.length;r+=2)t[e[r]]=e[r+1];return t}function et(e){let t=[];for(let r in e)Object.prototype.hasOwnProperty.call(e,r)&&void 0!==e[r]&&(t[t.length]=r,t[t.length]=e[r]);return t}function er(e,t){return new Promise(r=>{let i,n=()=>{null==t||t.signal.removeEventListener("abort",n),clearTimeout(i),r()};i=setTimeout(n,e),null==t||t.signal.addEventListener("abort",n)})}function ei(e,t){let r=e.getMaxListeners();e.setMaxListeners(r+t)}let en={de:"deduplication",fpof:"failParentOnFailure",cpof:"continueParentOnFailure",idof:"ignoreDependencyOnFailure",kl:"keepLogs",rdof:"removeDependencyOnFailure"},ea=Object.assign(Object.assign({},Object.entries(en).reduce((e,[t,r])=>(e[r]=t,e),{})),{debounce:"de"});function es(e){return!!e&&["connect","disconnect","duplicate"].every(t=>"function"==typeof e[t])}function eo(e){return es(e)&&!!e.isCluster}function el(e){if(e)return`${e.queue}:${e.id}`}let ed=/ERR unknown command ['`]\s*client\s*['`]/;function eu(e){if(e instanceof W)return!1;let{code:t,message:r}=e;return r!==Q.CONNECTION_CLOSED_ERROR_MSG&&!r.includes("ECONNREFUSED")&&"ECONNREFUSED"!==t}let ec=(e,t,r,i="redis")=>{if(r===i){let r=H.valid(H.coerce(e));return H.lt(r,t)}return!1},ep=e=>{let t={};for(let r of Object.entries(e))t[r[0]]=JSON.parse(r[1]);return t};async function eh(e,t,r,i,n,a,s){if(!e)return a();{let o,{tracer:l,contextManager:d}=e,u=d.active();s&&(o=d.fromMetadata(u,s));let c=n?`${i} ${n}`:i,p=l.startSpan(c,{kind:t},o);try{let e,n;return p.setAttributes({[I.QueueName]:r,[I.QueueOperation]:i}),e=t===k.CONSUMER&&o?p.setSpanOnContext(o):p.setSpanOnContext(u),2==a.length&&(n=d.getMetadata(e)),await d.with(e,()=>a(p,n))}catch(e){throw p.recordException(e),e}finally{p.end()}}}function em(){if("function"==typeof z.randomUUID)return(0,z.randomUUID)();let e=(0,z.randomBytes)(16);return e[6]=15&e[6]|64,e[8]=63&e[8]|128,[e.toString("hex",0,4),e.toString("hex",4,6),e.toString("hex",6,8),e.toString("hex",8,10),e.toString("hex",10,16)].join("-")}(b=x||(x={}))[b.Idle=0]="Idle",b[b.Started=1]="Started",b[b.Terminating=2]="Terminating",b[b.Errored=3]="Errored";function ey(e,t){var r={};for(var i in e)Object.prototype.hasOwnProperty.call(e,i)&&0>t.indexOf(i)&&(r[i]=e[i]);if(null!=e&&"function"==typeof Object.getOwnPropertySymbols)for(var n=0,i=Object.getOwnPropertySymbols(e);n<i.length;n++)0>t.indexOf(i[n])&&Object.prototype.propertyIsEnumerable.call(e,i[n])&&(r[i[n]]=e[i[n]]);return r}var ef=("function"==typeof SuppressedError&&SuppressedError,e.i(224361));try{_=new TextDecoder}catch(e){}var eb=0;let eg=[];var ev=eg,eS=0,eE={},eK=0,eI=0,ew=[],ek={useRecords:!1,mapsAsObjects:!0};class ex{}let e_=new ex;e_.name="MessagePack 0xC1";var eT=!1,eA=2;class ej{constructor(e){e&&(!1===e.useRecords&&void 0===e.mapsAsObjects&&(e.mapsAsObjects=!0),e.sequential&&!1!==e.trusted&&(e.trusted=!0,!e.structures&&!1!=e.useRecords&&(e.structures=[],e.maxSharedStructures||(e.maxSharedStructures=0))),e.structures?e.structures.sharedLength=e.structures.length:e.getStructures&&((e.structures=[]).uninitialized=!0,e.structures.sharedLength=0),e.int64AsNumber&&(e.int64AsType="number")),Object.assign(this,e)}unpack(e,t){if(T)return e6(()=>(e5(),this?this.unpack(e,t):ej.prototype.unpack.call(ek,e,t)));e.buffer||e.constructor!==ArrayBuffer||(e="u">typeof Buffer?Buffer.from(e):new Uint8Array(e)),"object"==typeof t?(A=t.end||e.length,eb=t.start||0):(eb=0,A=t>-1?t:e.length),eS=0,eI=0,C=null,ev=eg,N=null,T=e;try{O=e.dataView||(e.dataView=new DataView(e.buffer,e.byteOffset,e.byteLength))}catch(t){if(T=null,e instanceof Uint8Array)throw t;throw Error("Source must be a Uint8Array or Buffer but was a "+(e&&"object"==typeof e?e.constructor.name:typeof e))}return this instanceof ej?(eE=this,this.structures?j=this.structures:(!j||j.length>0)&&(j=[])):(eE=ek,(!j||j.length>0)&&(j=[])),eC(t)}unpackMultiple(e,t){let r,i=0;try{eT=!0;let n=e.length,a=this?this.unpack(e,n):e9.unpack(e,n);if(t){if(!1===t(a,i,eb))return;for(;eb<n;)if(i=eb,!1===t(eC(),i,eb))return}else{for(r=[a];eb<n;)i=eb,r.push(eC());return r}}catch(e){throw e.lastPosition=i,e.values=r,e}finally{eT=!1,e5()}}_mergeStructures(e,t){this._onLoadedStructures&&(e=this._onLoadedStructures(e)),Object.isFrozen(e=e||[])&&(e=e.map(e=>e.slice(0)));for(let t=0,r=e.length;t<r;t++){let r=e[t];r&&(r.isShared=!0,t>=32&&(r.highByte=t-32>>5))}for(let r in e.sharedLength=e.length,t||[])if(r>=0){let i=e[r],n=t[r];n&&(i&&((e.restoreStructures||(e.restoreStructures=[]))[r]=i),e[r]=n)}return this.structures=e}decode(e,t){return this.unpack(e,t)}}function eC(e){try{let t;if(!eE.trusted&&!eT){let e=j.sharedLength||0;e<j.length&&(j.length=e)}if(eE._readStruct&&T[eb]<64&&T[eb]>=32?(t=eE._readStruct(T,eb,A),T=null,!(e&&e.lazy)&&t&&(t=t.toJSON()),eb=A):t=eD(),N&&(eb=N.postBundlePosition,N=null),eT&&(j.restoreStructures=null),eb==A)j&&j.restoreStructures&&eN(),j=null,T=null,D&&(D=null);else if(eb>A)throw Error("Unexpected end of MessagePack data");else if(!eT){let e;try{e=JSON.stringify(t,(e,t)=>"bigint"==typeof t?`${t}n`:t).slice(0,100)}catch(t){e="(JSON view not available "+t+")"}throw Error("Data read, but end of buffer not reached "+e)}return t}catch(e){throw j&&j.restoreStructures&&eN(),e5(),(e instanceof RangeError||e.message.startsWith("Unexpected end of buffer")||eb>A)&&(e.incomplete=!0),e}}function eN(){for(let e in j.restoreStructures)j[e]=j.restoreStructures[e];j.restoreStructures=null}function eD(){let e=T[eb++];if(e<160)if(e<128)if(e<64)return e;else{let t=j[63&e]||eE.getStructures&&eM()[63&e];return t?(t.read||(t.read=eR(t,63&e)),t.read()):e}else if(e<144){if(e-=128,eE.mapsAsObjects){let t={};for(let r=0;r<e;r++){let e=eZ();"__proto__"===e&&(e="__proto_"),t[e]=eD()}return t}{let t=new Map;for(let r=0;r<e;r++)t.set(eD(),eD());return t}}else{let t=Array(e-=144);for(let r=0;r<e;r++)t[r]=eD();return eE.freezeData?Object.freeze(t):t}if(e<192){let t=e-160;if(eI>=eb)return C.slice(eb-eK,(eb+=t)-eK);if(0==eI&&A<140){let e=t<16?eY(t):e$(t);if(null!=e)return e}return eL(t)}{let t;switch(e){case 192:return null;case 193:if(N){if((t=eD())>0)return N[1].slice(N.position1,N.position1+=t);return N[0].slice(N.position0,N.position0-=t)}return e_;case 194:return!1;case 195:return!0;case 196:if(void 0===(t=T[eb++]))throw Error("Unexpected end of buffer");return eQ(t);case 197:return t=O.getUint16(eb),eb+=2,eQ(t);case 198:return t=O.getUint32(eb),eb+=4,eQ(t);case 199:return eW(T[eb++]);case 200:return t=O.getUint16(eb),eb+=2,eW(t);case 201:return t=O.getUint32(eb),eb+=4,eW(t);case 202:if(t=O.getFloat32(eb),eE.useFloat32>2){let e=e8[(127&T[eb])<<1|T[eb+1]>>7];return eb+=4,(e*t+(t>0?.5:-.5)|0)/e}return eb+=4,t;case 203:return t=O.getFloat64(eb),eb+=8,t;case 204:return T[eb++];case 205:return t=O.getUint16(eb),eb+=2,t;case 206:return t=O.getUint32(eb),eb+=4,t;case 207:return"number"===eE.int64AsType?t=0x100000000*O.getUint32(eb)+O.getUint32(eb+4):"string"===eE.int64AsType?t=O.getBigUint64(eb).toString():"auto"===eE.int64AsType?(t=O.getBigUint64(eb))<=BigInt(2)<<BigInt(52)&&(t=Number(t)):t=O.getBigUint64(eb),eb+=8,t;case 208:return O.getInt8(eb++);case 209:return t=O.getInt16(eb),eb+=2,t;case 210:return t=O.getInt32(eb),eb+=4,t;case 211:return"number"===eE.int64AsType?t=0x100000000*O.getInt32(eb)+O.getUint32(eb+4):"string"===eE.int64AsType?t=O.getBigInt64(eb).toString():"auto"===eE.int64AsType?(t=O.getBigInt64(eb))>=BigInt(-2)<<BigInt(52)&&t<=BigInt(2)<<BigInt(52)&&(t=Number(t)):t=O.getBigInt64(eb),eb+=8,t;case 212:if(114==(t=T[eb++]))return e0(63&T[eb++]);{let e=ew[t];if(e)if(e.read)return eb++,e.read(eD());else if(e.noBuffer)return eb++,e();else return e(T.subarray(eb,++eb));throw Error("Unknown extension "+t)}case 213:if(114==(t=T[eb]))return eb++,e0(63&T[eb++],T[eb++]);return eW(2);case 214:return eW(4);case 215:return eW(8);case 216:return eW(16);case 217:if(t=T[eb++],eI>=eb)return C.slice(eb-eK,(eb+=t)-eK);return eq(t);case 218:if(t=O.getUint16(eb),eb+=2,eI>=eb)return C.slice(eb-eK,(eb+=t)-eK);return eJ(t);case 219:if(t=O.getUint32(eb),eb+=4,eI>=eb)return C.slice(eb-eK,(eb+=t)-eK);return eV(t);case 220:return t=O.getUint16(eb),eb+=2,eU(t);case 221:return t=O.getUint32(eb),eb+=4,eU(t);case 222:return t=O.getUint16(eb),eb+=2,eB(t);case 223:return t=O.getUint32(eb),eb+=4,eB(t);default:if(e>=224)return e-256;if(void 0===e){let e=Error("Unexpected end of MessagePack data");throw e.incomplete=!0,e}throw Error("Unknown MessagePack token "+e)}}}let eO=/^[a-zA-Z_$][a-zA-Z\d_$]*$/;function eR(e,t){function r(){if(r.count++>eA){let i;try{i=e.read=Function("r","return function(){return "+(eE.freezeData?"Object.freeze":"")+"({"+e.map(e=>"__proto__"===e?"__proto_:r()":eO.test(e)?e+":r()":"["+JSON.stringify(e)+"]:r()").join(",")+"})}")(eD)}catch(e){return eA=1/0,r()}return e.read0=i,0===e.highByte&&(e.read=eP(t,e.read)),i()}let i={};for(let t=0,r=e.length;t<r;t++){let r=e[t];"__proto__"===r&&(r="__proto_"),i[r]=eD()}return eE.freezeData?Object.freeze(i):i}return(r.count=0,e.read0=r,0===e.highByte)?eP(t,r):r}let eP=(e,t)=>function(){let r=T[eb++];if(0===r)return t();let i=e<32?-(e+(r<<5)):e+(r<<5),n=j[i]||eM()[i];if(!n)throw Error("Record id is not defined for "+i);return n.read||(n.read=eR(n,e)),n.read()};function eM(){let e=e6(()=>(T=null,eE.getStructures()));return j=eE._mergeStructures(e,j)}var eL=eF,eq=eF,eJ=eF,eV=eF;function eF(e){let t;if(e<16&&(t=eY(e)))return t;if(e>64&&_)return _.decode(T.subarray(eb,eb+=e));let r=eb+e,i=[];for(t="";eb<r;){let e=T[eb++];if((128&e)==0)i.push(e);else if((224&e)==192){let t=(31&e)<<6|63&T[eb++];t<128?i.push(65533):i.push(t)}else if((240&e)==224){let t=(31&e)<<12|(63&T[eb++])<<6|63&T[eb++];t<2048||t>=55296&&t<=57343?i.push(65533):i.push(t)}else if((248&e)==240){let t=(7&e)<<18|(63&T[eb++])<<12|(63&T[eb++])<<6|63&T[eb++];t<65536||t>1114111?i.push(65533):(t>65535&&(t-=65536,i.push(t>>>10&1023|55296),t=56320|1023&t),i.push(t))}else i.push(65533);i.length>=4096&&(t+=eG.apply(String,i),i.length=0)}return i.length>0&&(t+=eG.apply(String,i)),t}function eU(e){let t=Array(e);for(let r=0;r<e;r++)t[r]=eD();return eE.freezeData?Object.freeze(t):t}function eB(e){if(eE.mapsAsObjects){let t={};for(let r=0;r<e;r++){let e=eZ();"__proto__"===e&&(e="__proto_"),t[e]=eD()}return t}{let t=new Map;for(let r=0;r<e;r++)t.set(eD(),eD());return t}}var eG=String.fromCharCode;function e$(e){let t=eb,r=Array(e);for(let i=0;i<e;i++){let e=T[eb++];if((128&e)>0){eb=t;return}r[i]=e}return eG.apply(String,r)}function eY(e){if(e<4)if(e<2)if(0===e)return"";else{let e=T[eb++];if((128&e)>1){eb-=1;return}return eG(e)}else{let t=T[eb++],r=T[eb++];if((128&t)>0||(128&r)>0){eb-=2;return}if(e<3)return eG(t,r);let i=T[eb++];if((128&i)>0){eb-=3;return}return eG(t,r,i)}{let t=T[eb++],r=T[eb++],i=T[eb++],n=T[eb++];if((128&t)>0||(128&r)>0||(128&i)>0||(128&n)>0){eb-=4;return}if(e<6)if(4===e)return eG(t,r,i,n);else{let e=T[eb++];if((128&e)>0){eb-=5;return}return eG(t,r,i,n,e)}if(e<8){let a=T[eb++],s=T[eb++];if((128&a)>0||(128&s)>0){eb-=6;return}if(e<7)return eG(t,r,i,n,a,s);let o=T[eb++];if((128&o)>0){eb-=7;return}return eG(t,r,i,n,a,s,o)}{let a=T[eb++],s=T[eb++],o=T[eb++],l=T[eb++];if((128&a)>0||(128&s)>0||(128&o)>0||(128&l)>0){eb-=8;return}if(e<10)if(8===e)return eG(t,r,i,n,a,s,o,l);else{let e=T[eb++];if((128&e)>0){eb-=9;return}return eG(t,r,i,n,a,s,o,l,e)}if(e<12){let d=T[eb++],u=T[eb++];if((128&d)>0||(128&u)>0){eb-=10;return}if(e<11)return eG(t,r,i,n,a,s,o,l,d,u);let c=T[eb++];if((128&c)>0){eb-=11;return}return eG(t,r,i,n,a,s,o,l,d,u,c)}{let d=T[eb++],u=T[eb++],c=T[eb++],p=T[eb++];if((128&d)>0||(128&u)>0||(128&c)>0||(128&p)>0){eb-=12;return}if(e<14)if(12===e)return eG(t,r,i,n,a,s,o,l,d,u,c,p);else{let e=T[eb++];if((128&e)>0){eb-=13;return}return eG(t,r,i,n,a,s,o,l,d,u,c,p,e)}{let h=T[eb++],m=T[eb++];if((128&h)>0||(128&m)>0){eb-=14;return}if(e<15)return eG(t,r,i,n,a,s,o,l,d,u,c,p,h,m);let y=T[eb++];if((128&y)>0){eb-=15;return}return eG(t,r,i,n,a,s,o,l,d,u,c,p,h,m,y)}}}}}function ez(){let e,t=T[eb++];if(t<192)e=t-160;else switch(t){case 217:e=T[eb++];break;case 218:e=O.getUint16(eb),eb+=2;break;case 219:e=O.getUint32(eb),eb+=4;break;default:throw Error("Expected string")}return eF(e)}function eQ(e){return eE.copyBuffers?Uint8Array.prototype.slice.call(T,eb,eb+=e):T.subarray(eb,eb+=e)}function eW(e){let t=T[eb++];if(ew[t]){let r;return ew[t](T.subarray(eb,r=eb+=e),e=>{eb=e;try{return eD()}finally{eb=r}})}throw Error("Unknown extension type "+t)}var eH=Array(4096);function eZ(){let e,t=T[eb++];if(!(t>=160)||!(t<192))return eb--,eX(eD());if(t-=160,eI>=eb)return C.slice(eb-eK,(eb+=t)-eK);if(!(0==eI&&A<180))return eL(t);let r=(t<<5^(t>1?O.getUint16(eb):t>0?T[eb]:0))&4095,i=eH[r],n=eb,a=eb+t-3,s=0;if(i&&i.bytes==t){for(;n<a;){if((e=O.getUint32(n))!=i[s++]){n=0x70000000;break}n+=4}for(a+=3;n<a;)if((e=T[n++])!=i[s++]){n=0x70000000;break}if(n===a)return eb=n,i.string;a-=3,n=eb}for(i=[],eH[r]=i,i.bytes=t;n<a;)e=O.getUint32(n),i.push(e),n+=4;for(a+=3;n<a;)e=T[n++],i.push(e);let o=t<16?eY(t):e$(t);return null!=o?i.string=o:i.string=eL(t)}function eX(e){if("string"==typeof e)return e;if("number"==typeof e||"boolean"==typeof e||"bigint"==typeof e)return e.toString();if(null==e)return e+"";if(eE.allowArraysInMapKeys&&Array.isArray(e)&&e.flat().every(e=>["string","number","boolean","bigint"].includes(typeof e)))return e.flat().toString();throw Error(`Invalid property type for record: ${typeof e}`)}let e0=(e,t)=>{let r=eD().map(eX),i=e;void 0!==t&&(e=e<32?-((t<<5)+e):(t<<5)+e,r.highByte=t);let n=j[e];return n&&(n.isShared||eT)&&((j.restoreStructures||(j.restoreStructures=[]))[e]=n),j[e]=r,r.read=eR(r,i),(r.read0||r.read)()};ew[0]=()=>{},ew[0].noBuffer=!0,ew[66]=e=>{let t=e.byteLength%8||8,r=BigInt(128&e[0]?e[0]-256:e[0]);for(let i=1;i<t;i++)r<<=BigInt(8),r+=BigInt(e[i]);if(e.byteLength!==t){let i=new DataView(e.buffer,e.byteOffset,e.byteLength),n=(e,t)=>{let r=t-e;if(r<=40){let r=i.getBigUint64(e);for(let n=e+8;n<t;n+=8)r<<=BigInt(64),r|=i.getBigUint64(n);return r}let a=e+(r>>4<<3),s=n(e,a),o=n(a,t);return s<<BigInt((t-a)*8)|o};r=r<<BigInt((i.byteLength-t)*8)|n(t,i.byteLength)}return r};let e1={Error,EvalError,RangeError,ReferenceError,SyntaxError,TypeError,URIError,AggregateError:"function"==typeof AggregateError?AggregateError:null};ew[101]=()=>{let e=eD();if(!e1[e[0]]){let t=Error(e[1],{cause:e[2]});return t.name=e[0],t}return e1[e[0]](e[1],{cause:e[2]})},ew[105]=e=>{let t;if(!1===eE.structuredClone)throw Error("Structured clone extension is disabled");let r=O.getUint32(eb-4);D||(D=new Map);let i=T[eb],n={target:t=i>=144&&i<160||220==i||221==i?[]:i>=128&&i<144||222==i||223==i?new Map:(i>=199&&i<=201||i>=212&&i<=216)&&115===T[eb+1]?new Set:{}};D.set(r,n);let a=eD();if(!n.used)return n.target=a;if(Object.assign(t,a),t instanceof Map)for(let[e,r]of a.entries())t.set(e,r);if(t instanceof Set)for(let e of Array.from(a))t.add(e);return t},ew[112]=e=>{if(!1===eE.structuredClone)throw Error("Structured clone extension is disabled");let t=O.getUint32(eb-4),r=D.get(t);return r.used=!0,r.target},ew[115]=()=>new Set(eD());let e2=["Int8","Uint8","Uint8Clamped","Int16","Uint16","Int32","Uint32","Float32","Float64","BigInt64","BigUint64"].map(e=>e+"Array"),e3="object"==typeof globalThis?globalThis:window;ew[116]=e=>{let t=e[0],r=Uint8Array.prototype.slice.call(e,1).buffer,i=e2[t];if(!i){if(16===t)return r;if(17===t)return new DataView(r);throw Error("Could not find typed array for code "+t)}return new e3[i](r)},ew[120]=()=>{let e=eD();return new RegExp(e[0],e[1])};let e4=[];function e6(e){eE&&eE._onSaveState&&eE._onSaveState();let t=A,r=eb,i=eS,n=eK,a=eI,s=C,o=ev,l=D,d=N,u=new Uint8Array(T.slice(0,A)),c=j,p=j.slice(0,j.length),h=eE,m=eT,y=e();return A=t,eb=r,eS=i,eK=n,eI=a,C=s,ev=o,D=l,N=d,T=u,eT=m,(j=c).splice(0,j.length,...p),eE=h,O=new DataView(T.buffer,T.byteOffset,T.byteLength),y}function e5(){T=null,D=null,j=null}ew[98]=e=>{let t=(e[0]<<24)+(e[1]<<16)+(e[2]<<8)+e[3],r=eb;return eb+=t-e.length,N=e4,(N=[ez(),ez()]).position0=0,N.position1=0,N.postBundlePosition=eb,eb=r,eD()},ew[255]=e=>4==e.length?new Date((0x1000000*e[0]+(e[1]<<16)+(e[2]<<8)+e[3])*1e3):8==e.length?new Date(((e[0]<<22)+(e[1]<<14)+(e[2]<<6)+(e[3]>>2))/1e6+((3&e[3])*0x100000000+0x1000000*e[4]+(e[5]<<16)+(e[6]<<8)+e[7])*1e3):12==e.length?new Date(((e[0]<<24)+(e[1]<<16)+(e[2]<<8)+e[3])/1e6+((128&e[4]?-0x1000000000000:0)+0x10000000000*e[6]+0x100000000*e[7]+0x1000000*e[8]+(e[9]<<16)+(e[10]<<8)+e[11])*1e3):new Date("invalid");let e8=Array(147);for(let e=0;e<256;e++)e8[e]=+("1e"+Math.floor(45.15-.30103*e));var e9=new ej({useRecords:!1});e9.unpack,e9.unpackMultiple,e9.unpack,new Uint8Array(new Float32Array(1).buffer,0,4),ej.SUPPORTS_STRUCT_HOOKS=!0;try{r=new TextEncoder}catch(e){}let e7="u">typeof Buffer,te=e7?function(e){return Buffer.allocUnsafeSlow(e)}:Uint8Array,tt=e7?Buffer:Uint8Array,tr=e7?0x100000000:0x7fd00000,ti=0,tn=null,ta=/[\u0080-\uFFFF]/,ts=Symbol("record-id");class to extends ej{constructor(e){let t,d,u,c;super(e),this.offset=0;let p=tt.prototype.utf8Write?function(e,t){return a.utf8Write(e,t,a.byteLength-t)}:!!r&&!!r.encodeInto&&function(e,t){return r.encodeInto(e,a.subarray(t)).written},h=this;e||(e={});let m=e&&e.sequential,y=e.structures||e.saveStructures,f=e.maxSharedStructures;if(null==f&&(f=32*!!y),f>8160)throw Error("Maximum maxSharedStructure is 8160");e.structuredClone&&void 0==e.moreTypes&&(this.moreTypes=!0);let b=e.maxOwnStructures;null==b&&(b=y?32:64),this.structures||!1==e.useRecords||(this.structures=[]);let g=f>32||b+f>64,v=f+64,S=f+b+64;if(S>8256)throw Error("Maximum maxSharedStructure + maxOwnStructure is 8192");let E=[],K=0,I=0;this.pack=this.encode=function(e,r){let i;if(a||(o=(a=new te(8192)).dataView||(a.dataView=new DataView(a.buffer,0,8192)),ti=0),(l=a.length-10)-ti<2048?(o=(a=new te(a.length)).dataView||(a.dataView=new DataView(a.buffer,0,a.length)),l=a.length-10,ti=0):ti=ti+7&0x7ffffff8,t=ti,r&tv&&(ti+=255&r),c=h.structuredClone?new Map:null,h.bundleStrings&&"string"!=typeof e?(tn=[]).size=1/0:tn=null,u=h.structures){u.uninitialized&&(u=h._mergeStructures(h.getStructures()));let e=u.sharedLength||0;if(e>f)throw Error("Shared structures is larger than maximum shared structures, try increasing maxSharedStructures to "+u.sharedLength);if(!u.transitions){u.transitions=Object.create(null);for(let t=0;t<e;t++){let e=u[t];if(!e)continue;let r,i=u.transitions;for(let t=0,n=e.length;t<n;t++){let n=e[t];(r=i[n])||(r=i[n]=Object.create(null)),i=r}i[ts]=t+64}this.lastNamedStructuresLength=e}m||(u.nextId=e+64)}d&&(d=!1);try{h._writeStruct&&e&&"object"==typeof e?e.constructor===Object?C(e):e.constructor===Map||Array.isArray(e)||n.some(t=>e instanceof t)?x(e):C(e.toJSON?e.toJSON():e):x(e);let i=tn;if(tn&&tc(t,x,0),c&&c.idsToInsert){let e=c.idsToInsert.sort((e,t)=>e.offset>t.offset?1:-1),r=e.length,n=-1;for(;i&&r>0;){let a=e[--r].offset+t;a<i.stringsPosition+t&&-1===n&&(n=0),a>i.position+t?n>=0&&(n+=6):(n>=0&&(o.setUint32(i.position+t,o.getUint32(i.position+t)+n),n=-1),i=i.previous,r++)}n>=0&&i&&o.setUint32(i.position+t,o.getUint32(i.position+t)+n),(ti+=6*e.length)>l&&N(ti),h.offset=ti;let s=function(e,t){let r,i=6*t.length,n=e.length-i;for(;r=t.pop();){let t=r.offset,a=r.id;e.copyWithin(t+i,t,n);let s=t+(i-=6);e[s++]=214,e[s++]=105,e[s++]=a>>24,e[s++]=a>>16&255,e[s++]=a>>8&255,e[s++]=255&a,n=t}return e}(a.subarray(t,ti),e);return c=null,s}if(h.offset=ti,r&tb)return a.start=t,a.end=ti,a;return a.subarray(t,ti)}catch(e){throw i=e,e}finally{if(u&&(w(),d&&h.saveStructures)){let n=u.sharedLength||0,s=a.subarray(t,ti),o=(h._prepareStructures||function(e,t){return e.isCompatible=e=>{let r=!e||(t.lastNamedStructuresLength||0)===e.length;return r||t._mergeStructures(e),r},e})(u,h);if(!i){if(!1===h.saveStructures(o,o.isCompatible))return u.uninitialized=!0,h.pack(e,r);return h.lastNamedStructuresLength=n,a.length>0x40000000&&(a=null),s}}a.length>0x40000000&&(a=null),r&tg&&(ti=t)}};const w=()=>{I<10&&I++;let e=u.sharedLength||0;if(u.length>e&&!m&&(u.length=e),K>1e4)u.transitions=null,I=0,K=0,E.length>0&&(E=[]);else if(E.length>0&&!m){for(let e=0,t=E.length;e<t;e++)E[e][ts]=0;E=[]}},k=e=>{var t=e.length;t<16?a[ti++]=144|t:t<65536?(a[ti++]=220,a[ti++]=t>>8,a[ti++]=255&t):(a[ti++]=221,o.setUint32(ti,t),ti+=4);for(let r=0;r<t;r++)x(e[r])},x=e=>{ti>l&&(a=N(ti));var r,s=typeof e;if("string"===s){let i,n=e.length;if(tn&&n>=4&&n<4096){if((tn.size+=n)>21760){let e,r,i=(tn[0]?3*tn[0].length+tn[1].length:0)+10;ti+i>l&&(a=N(ti+i)),tn.position?(r=tn,a[ti]=200,ti+=3,a[ti++]=98,e=ti-t,ti+=4,tc(t,x,0),o.setUint16(e+t-3,ti-t-e)):(a[ti++]=214,a[ti++]=98,e=ti-t,ti+=4),(tn=["",""]).previous=r,tn.size=0,tn.position=e}let r=ta.test(e);tn[+!r]+=e,a[ti++]=193,x(r?-n:n);return}i=n<32?1:n<256?2:n<65536?3:5;let s=3*n;if(ti+s>l&&(a=N(ti+s)),n<64||!p){let t,s,o,l=ti+i;for(t=0;t<n;t++)(s=e.charCodeAt(t))<128?a[l++]=s:(s<2048?a[l++]=s>>6|192:((64512&s)==55296&&(64512&(o=e.charCodeAt(t+1)))==56320?(s=65536+((1023&s)<<10)+(1023&o),t++,a[l++]=s>>18|240,a[l++]=s>>12&63|128):a[l++]=s>>12|224,a[l++]=s>>6&63|128),a[l++]=63&s|128);r=l-ti-i}else r=p(e,ti+i);r<32?a[ti++]=160|r:r<256?(i<2&&a.copyWithin(ti+2,ti+1,ti+1+r),a[ti++]=217,a[ti++]=r):r<65536?(i<3&&a.copyWithin(ti+3,ti+2,ti+2+r),a[ti++]=218,a[ti++]=r>>8,a[ti++]=255&r):(i<5&&a.copyWithin(ti+5,ti+3,ti+3+r),a[ti++]=219,o.setUint32(ti,r),ti+=4),ti+=r}else if("number"===s)if(e>>>0===e)e<32||e<128&&!1===this.useRecords||e<64&&!this._writeStruct?a[ti++]=e:e<256?(a[ti++]=204,a[ti++]=e):e<65536?(a[ti++]=205,a[ti++]=e>>8,a[ti++]=255&e):(a[ti++]=206,o.setUint32(ti,e),ti+=4);else if((0|e)===e)e>=-32?a[ti++]=256+e:e>=-128?(a[ti++]=208,a[ti++]=e+256):e>=-32768?(a[ti++]=209,o.setInt16(ti,e),ti+=2):(a[ti++]=210,o.setInt32(ti,e),ti+=4);else{let t;if((t=this.useFloat32)>0&&e<0x100000000&&e>=-0x80000000){let r;if(a[ti++]=202,o.setFloat32(ti,e),t<4||(0|(r=e*e8[(127&a[ti])<<1|a[ti+1]>>7]))===r){ti+=4;return}ti--}a[ti++]=203,o.setFloat64(ti,e),ti+=8}else if("object"===s||"function"===s)if(e){if(c){let r=c.get(e);if(r){r.id||(r.id=(c.idsToInsert||(c.idsToInsert=[])).push(r)),a[ti++]=214,a[ti++]=112,o.setUint32(ti,r.id),ti+=4;return}c.set(e,{offset:ti-t})}let d=e.constructor;if(d===Object)j(e);else if(d===Array)k(e);else if(d===Map)if(this.mapAsEmptyObject)a[ti++]=128;else for(let[t,i]of((r=e.size)<16?a[ti++]=128|r:r<65536?(a[ti++]=222,a[ti++]=r>>8,a[ti++]=255&r):(a[ti++]=223,o.setUint32(ti,r),ti+=4),e))x(t),x(i);else{for(let t=0,r=i.length;t<r;t++)if(e instanceof n[t]){let r,n=i[t];if(n.write){n.type&&(a[ti++]=212,a[ti++]=n.type,a[ti++]=0);let t=n.write.call(this,e);t===e?Array.isArray(e)?k(e):j(e):x(t);return}let s=a,d=o,u=ti;a=null;try{r=n.pack.call(this,e,e=>(a=s,s=null,(ti+=e)>l&&N(ti),{target:a,targetView:o,position:ti-e}),x)}finally{s&&(a=s,o=d,ti=u,l=a.length-10)}r&&(r.length+ti>l&&N(r.length+ti),ti=tu(r,a,ti,n.type));return}if(Array.isArray(e))k(e);else{if(e.toJSON){let t=e.toJSON();if(t!==e)return x(t)}if("function"===s)return x(this.writeFunction&&this.writeFunction(e));j(e)}}}else a[ti++]=192;else if("boolean"===s)a[ti++]=e?195:194;else if("bigint"===s){if(e<0x8000000000000000&&e>=-0x8000000000000000)a[ti++]=211,o.setBigInt64(ti,e);else if(e<0xffffffffffffffff&&e>0)a[ti++]=207,o.setBigUint64(ti,e);else if(this.largeBigIntToFloat)a[ti++]=203,o.setFloat64(ti,Number(e));else if(this.largeBigIntToString)return x(e.toString());else if(this.useBigIntExtension||this.moreTypes){let t,r=e<0?BigInt(-1):BigInt(0);if(e>>BigInt(65536)===r){let i=BigInt(0xffffffffffffffff)-BigInt(1),n=[];for(;n.push(e&i),e>>BigInt(63)!==r;)e>>=BigInt(64);(t=new Uint8Array(new BigUint64Array(n).buffer)).reverse()}else{let r=e<0,i=(r?~e:e).toString(16);if(i.length%2?i="0"+i:parseInt(i.charAt(0),16)>=8&&(i="00"+i),e7)t=Buffer.from(i,"hex");else{t=new Uint8Array(i.length/2);for(let e=0;e<t.length;e++)t[e]=parseInt(i.slice(2*e,2*e+2),16)}if(r)for(let e=0;e<t.length;e++)t[e]=~t[e]}t.length+ti>l&&N(t.length+ti),ti=tu(t,a,ti,66);return}else throw RangeError(e+" was too large to fit in MessagePack 64-bit integer format, use useBigIntExtension, or set largeBigIntToFloat to convert to float-64, or set largeBigIntToString to convert to string");ti+=8}else if("undefined"===s)this.encodeUndefinedAsNil?a[ti++]=192:(a[ti++]=212,a[ti++]=0,a[ti++]=0);else throw Error("Unknown type: "+s)},_=this.variableMapSize||this.coercibleKeyAsNumber||this.skipValues?e=>{let t,r;if(this.skipValues)for(let r in t=[],e)("function"!=typeof e.hasOwnProperty||e.hasOwnProperty(r))&&!this.skipValues.includes(e[r])&&t.push(r);else t=Object.keys(e);let i=t.length;if(i<16?a[ti++]=128|i:i<65536?(a[ti++]=222,a[ti++]=i>>8,a[ti++]=255&i):(a[ti++]=223,o.setUint32(ti,i),ti+=4),this.coercibleKeyAsNumber)for(let n=0;n<i;n++){let i=Number(r=t[n]);x(isNaN(i)?r:i),x(e[r])}else for(let n=0;n<i;n++)x(r=t[n]),x(e[r])}:e=>{a[ti++]=222;let r=ti-t;ti+=2;let i=0;for(let t in e)("function"!=typeof e.hasOwnProperty||e.hasOwnProperty(t))&&(x(t),x(e[t]),i++);if(i>65535)throw Error('Object is too large to serialize with fast 16-bit map size, use the "variableMapSize" option to serialize this object');a[r+++t]=i>>8,a[r+t]=255&i},T=!1===this.useRecords?_:e.progressiveRecords&&!g?e=>{let r,i,n=u.transitions||(u.transitions=Object.create(null)),s=ti++-t;for(let a in e)if("function"!=typeof e.hasOwnProperty||e.hasOwnProperty(a)){if(i=n[a])n=i;else{let o=Object.keys(e),l=n;n=u.transitions;let d=0;for(let e=0,t=o.length;e<t;e++){let t=o[e];!(i=n[t])&&(i=n[t]=Object.create(null),d++),n=i}s+t+1==ti?(ti--,D(n,o,d)):O(n,o,s,d),r=!0,n=l[a]}x(e[a])}if(!r){let r=n[ts];r?a[s+t]=r:O(n,Object.keys(e),s,0)}}:e=>{let t,r=u.transitions||(u.transitions=Object.create(null)),i=0;for(let n in e)("function"!=typeof e.hasOwnProperty||e.hasOwnProperty(n))&&(!(t=r[n])&&(t=r[n]=Object.create(null),i++),r=t);let n=r[ts];for(let t in n?n>=96&&g?(a[ti++]=(31&(n-=96))+96,a[ti++]=n>>5):a[ti++]=n:D(r,r.__keys__||Object.keys(e),i),e)("function"!=typeof e.hasOwnProperty||e.hasOwnProperty(t))&&x(e[t])},A="function"==typeof this.useRecords&&this.useRecords,j=A?e=>{A(e)?T(e):_(e)}:T,C=e=>{let r=h._writeStruct(e,a,t,ti,u,N,(e,t,r)=>{if(r)return d=!0;ti=t;let i=a;return(x(e),w(),i!==a)?{position:ti,targetView:o,target:a}:ti});if(0===r)return j(e);ti=r},N=e=>{let r;if(e>0x1000000){if(e-t>tr)throw Error("Packed buffer would be larger than maximum buffer size");r=Math.min(tr,4096*Math.round(Math.max((e-t)*(e>0x4000000?1.25:2),4194304)/4096))}else r=(Math.max(e-t<<2,a.length-1)>>12)+1<<12;let i=new te(r);return o=i.dataView||(i.dataView=new DataView(i.buffer,0,r)),e=Math.min(e,a.length),a.copy?a.copy(i,0,t,e):i.set(a.slice(t,e)),ti-=t,t=0,l=i.length-10,a=i},D=(e,t,r)=>{let i=u.nextId;i||(i=64),i<v&&this.shouldShareStructure&&!this.shouldShareStructure(t)?((i=u.nextOwnId)<S||(i=v),u.nextOwnId=i+1):(i>=S&&(i=v),u.nextId=i+1);let n=t.highByte=i>=96&&g?i-96>>5:-1;e[ts]=i,e.__keys__=t,u[i-64]=t,i<v?(t.isShared=!0,u.sharedLength=i-63,d=!0,n>=0?(a[ti++]=(31&i)+96,a[ti++]=n):a[ti++]=i):(n>=0?(a[ti++]=213,a[ti++]=114,a[ti++]=(31&i)+96,a[ti++]=n):(a[ti++]=212,a[ti++]=114,a[ti++]=i),r&&(K+=I*r),E.length>=b&&(E.shift()[ts]=0),E.push(e),x(t))},O=(e,r,i,n)=>{let o=a,d=ti,u=l,c=t;ti=0,t=0,(a=s)||(s=a=new te(8192)),l=a.length-10,D(e,r,n),s=a;let p=ti;if(a=o,ti=d,l=u,t=c,p>1){let e=ti+p-1;e>l&&N(e);let r=i+t;a.copyWithin(r+p,r+1,ti),a.set(s.slice(0,p),r),ti=e}else a[i+t]=s[0]}}useBuffer(e){(a=e).dataView||(a.dataView=new DataView(a.buffer,a.byteOffset,a.byteLength)),o=a.dataView,ti=0}set position(e){ti=e}get position(){return ti}clearSharedData(){this.structures&&(this.structures=[]),this.typedStructs&&(this.typedStructs=[])}}function tl(e,t,r,i){let n=e.byteLength;if(n+1<256){var{target:a,position:s}=r(4+n);a[s++]=199,a[s++]=n+1}else if(n+1<65536){var{target:a,position:s}=r(5+n);a[s++]=200,a[s++]=n+1>>8,a[s++]=n+1&255}else{var{target:a,position:s,targetView:o}=r(7+n);a[s++]=201,o.setUint32(s,n+1),s+=4}a[s++]=116,a[s++]=t,e.buffer||(e=new Uint8Array(e)),a.set(new Uint8Array(e.buffer,e.byteOffset,e.byteLength),s)}function td(e,t){let r=e.byteLength;if(r<256){var i,n,{target:i,position:n}=t(r+2);i[n++]=196,i[n++]=r}else if(r<65536){var{target:i,position:n}=t(r+3);i[n++]=197,i[n++]=r>>8,i[n++]=255&r}else{var{target:i,position:n,targetView:a}=t(r+5);i[n++]=198,a.setUint32(n,r),n+=4}i.set(e,n)}function tu(e,t,r,i){let n=e.length;switch(n){case 1:t[r++]=212;break;case 2:t[r++]=213;break;case 4:t[r++]=214;break;case 8:t[r++]=215;break;case 16:t[r++]=216;break;default:n<256?(t[r++]=199,t[r++]=n):(n<65536?(t[r++]=200,t[r++]=n>>8):(t[r++]=201,t[r++]=n>>24,t[r++]=n>>16&255,t[r++]=n>>8&255),t[r++]=255&n)}return t[r++]=i,t.set(e,r),r+=n}function tc(e,t,r){if(tn.length>0){o.setUint32(tn.position+e,ti+r-tn.position-e),tn.stringsPosition=ti-e;let i=tn;tn=null,t(i[0]),t(i[1])}}n=[Date,Set,Error,RegExp,ArrayBuffer,Object.getPrototypeOf(Uint8Array.prototype).constructor,DataView,ex],i=[{pack(e,t,r){let i=e.getTime()/1e3;if((this.useTimestamp32||0===e.getMilliseconds())&&i>=0&&i<0x100000000){let{target:e,targetView:r,position:n}=t(6);e[n++]=214,e[n++]=255,r.setUint32(n,i)}else if(i>0&&i<0x100000000){let{target:r,targetView:n,position:a}=t(10);r[a++]=215,r[a++]=255,n.setUint32(a,4e6*e.getMilliseconds()+(i/1e3/0x100000000|0)),n.setUint32(a+4,i)}else if(isNaN(i)){if(this.onInvalidDate)return t(0),r(this.onInvalidDate());let{target:e,targetView:i,position:n}=t(3);e[n++]=212,e[n++]=255,e[n++]=255}else{let{target:r,targetView:n,position:a}=t(15);r[a++]=199,r[a++]=12,r[a++]=255,n.setUint32(a,1e6*e.getMilliseconds()),n.setBigInt64(a+4,BigInt(Math.floor(i)))}}},{pack(e,t,r){if(this.setAsEmptyObject)return t(0),r({});let i=Array.from(e),{target:n,position:a}=t(3*!!this.moreTypes);this.moreTypes&&(n[a++]=212,n[a++]=115,n[a++]=0),r(i)}},{pack(e,t,r){let{target:i,position:n}=t(3*!!this.moreTypes);this.moreTypes&&(i[n++]=212,i[n++]=101,i[n++]=0),r([e.name,e.message,e.cause])}},{pack(e,t,r){let{target:i,position:n}=t(3*!!this.moreTypes);this.moreTypes&&(i[n++]=212,i[n++]=120,i[n++]=0),r([e.source,e.flags])}},{pack(e,t){this.moreTypes?tl(e,16,t):td(e7?Buffer.from(e):new Uint8Array(e),t)}},{pack(e,t){let r=e.constructor;r!==tt&&this.moreTypes?tl(e,e2.indexOf(r.name),t):td(e,t)}},{pack(e,t){this.moreTypes?tl(e,17,t):td(e7?Buffer.from(e):new Uint8Array(e),t)}},{pack(e,t){let{target:r,position:i}=t(1);r[i]=193}}],to.SUPPORTS_STRUCT_HOOKS=!0;let tp=new to({useRecords:!1});tp.pack,tp.pack;let{NEVER:th,ALWAYS:tm,DECIMAL_ROUND:ty,DECIMAL_FIT:tf}={NEVER:0,ALWAYS:1,DECIMAL_ROUND:3,DECIMAL_FIT:4},tb=512,tg=1024,tv=2048;var tS=e.i(688947);if(tS.Transform,tS.Transform,e.i(362562),void 0===process.env.MSGPACKR_NATIVE_ACCELERATION_DISABLED||"true"!==process.env.MSGPACKR_NATIVE_ACCELERATION_DISABLED.toLowerCase()){let t;try{(t=e.r(914060))&&function(e){function t(t){return function(r){let i=ev[eS++];if(null==i){if(N)return eF(r);let n=T.byteOffset,a=e(eb-t+n,A+n,T.buffer);if("string"==typeof a)i=a,ev=eg;else if(eS=1,eI=1,void 0===(i=(ev=a)[0]))throw Error("Unexpected end of buffer")}let n=i.length;return n<=r?(eb+=r,i):(C=i,eK=eb,eI=eb+n,eb+=r,i.slice(0,r))}}eL=t(1),eq=t(2),eJ=t(3),eV=t(5)}(t.extractStrings)}catch(e){}}let tE="5.79.3";class tK extends Error{constructor(e="bullmq:unrecoverable"){super(e),this.name=this.constructor.name,Object.setPrototypeOf(this,new.target.prototype)}}let tI=new to({useRecords:!1,encodeUndefinedAsNil:!0}).pack;class tw{constructor(e){this.queue=e,this.version=tE;const t=this.queue.keys;this.moveToFinishedKeys=[t.wait,t.active,t.prioritized,t.events,t.stalled,t.limiter,t.delayed,t.paused,t.meta,t.pc,void 0,void 0,void 0,void 0]}execCommand(e,t,r){let i=`${t}:${this.version}`;return e.runCommand(i,r)}async isJobInList(e,t){let r=await this.queue.client;return Number.isInteger(ec(this.queue.redisVersion,"6.0.6",this.queue.databaseType)?await this.execCommand(r,"isJobInList",[e,t]):await r.lpos(e,t))}addDelayedJobArgs(e,t,r){let i=this.queue.keys,n=[i.marker,i.meta,i.id,i.delayed,i.completed,i.events];return n.push(tI(r),e.data,t),n}addDelayedJob(e,t,r,i){let n=this.addDelayedJobArgs(t,r,i);return this.execCommand(e,"addDelayedJob",n)}addPrioritizedJobArgs(e,t,r){let i=this.queue.keys,n=[i.marker,i.meta,i.id,i.prioritized,i.delayed,i.completed,i.active,i.events,i.pc];return n.push(tI(r),e.data,t),n}addPrioritizedJob(e,t,r,i){let n=this.addPrioritizedJobArgs(t,r,i);return this.execCommand(e,"addPrioritizedJob",n)}addParentJobArgs(e,t,r){let i=this.queue.keys,n=[i.meta,i.id,i.delayed,i["waiting-children"],i.completed,i.events];return n.push(tI(r),e.data,t),n}addParentJob(e,t,r,i){let n=this.addParentJobArgs(t,r,i);return this.execCommand(e,"addParentJob",n)}addStandardJobArgs(e,t,r){let i=this.queue.keys,n=[i.wait,i.paused,i.meta,i.id,i.completed,i.delayed,i.active,i.events,i.marker];return n.push(tI(r),e.data,t),n}addStandardJob(e,t,r,i){let n=this.addStandardJobArgs(t,r,i);return this.execCommand(e,"addStandardJob",n)}async addJob(e,t,r,i,n={}){let a,s,o=this.queue.keys,l=t.parent,d=[o[""],void 0!==i?i:"",t.name,t.timestamp,t.parentKey||null,n.parentDependenciesKey||null,l,t.repeatJobKey,t.deduplicationId?`${o.de}:${t.deduplicationId}`:null];if(r.repeat){let e=Object.assign({},r.repeat);e.startDate&&(e.startDate=+new Date(e.startDate)),e.endDate&&(e.endDate=+new Date(e.endDate)),a=tI(Object.assign(Object.assign({},r),{repeat:e}))}else a=tI(r);if((s=n.addToWaitingChildren?await this.addParentJob(e,t,a,d):"number"==typeof r.delay&&r.delay>0?await this.addDelayedJob(e,t,a,d):r.priority?await this.addPrioritizedJob(e,t,a,d):await this.addStandardJob(e,t,a,d))<0)throw this.finishedErrors({code:s,parentKey:n.parentKey,command:"addJob"});return s}pauseArgs(e){let t="wait",r="paused";e||(t="paused",r="wait");let i=[t,r,"meta","prioritized"].map(e=>this.queue.toKey(e));return i.push(this.queue.keys.events,this.queue.keys.delayed,this.queue.keys.marker),i.concat([e?"paused":"resumed"])}async pause(e){let t=await this.queue.client,r=this.pauseArgs(e);return this.execCommand(t,"pause",r)}addRepeatableJobArgs(e,t,r,i){let n=this.queue.keys;return[n.repeat,n.delayed].concat([t,tI(r),i,e,n[""]])}async addRepeatableJob(e,t,r,i){let n=await this.queue.client,a=this.addRepeatableJobArgs(e,t,r,i);return this.execCommand(n,"addRepeatableJob",a)}async removeDeduplicationKey(e,t){let r=await this.queue.client,i=this.queue.keys,n=[`${i.de}:${e}`];return this.execCommand(r,"removeDeduplicationKey",n.concat([t]))}async addJobScheduler(e,t,r,i,n,a,s){let o=await this.queue.client,l=this.queue.keys,d=[l.repeat,l.delayed,l.wait,l.paused,l.meta,l.prioritized,l.marker,l.id,l.events,l.pc,l.active],u=[t,tI(n),e,r,tI(i),tI(a),Date.now(),l[""],s?this.queue.toKey(s):""],c=await this.execCommand(o,"addJobScheduler",d.concat(u));if("number"==typeof c&&c<0)throw this.finishedErrors({code:c,command:"addJobScheduler"});return c}async updateRepeatableJobMillis(e,t,r,i){let n=[this.queue.keys.repeat,r,t,i];return this.execCommand(e,"updateRepeatableJobMillis",n)}async updateJobSchedulerNextMillis(e,t,r,i,n){let a=await this.queue.client,s=this.queue.keys,o=[s.repeat,s.delayed,s.wait,s.paused,s.meta,s.prioritized,s.marker,s.id,s.events,s.pc,n?this.queue.toKey(n):"",s.active],l=[t,e,r,tI(i),Date.now(),s[""],n];return this.execCommand(a,"updateJobScheduler",o.concat(l))}removeRepeatableArgs(e,t,r){let i=this.queue.keys;return[i.repeat,i.delayed,i.events].concat([e,this.getRepeatConcatOptions(t,r),r,i[""]])}getRepeatConcatOptions(e,t){return t&&t.split(":").length>2?t:e}async removeRepeatable(e,t,r){let i=await this.queue.client,n=this.removeRepeatableArgs(e,t,r);return this.execCommand(i,"removeRepeatable",n)}async removeJobScheduler(e){let t=await this.queue.client,r=this.queue.keys,i=[r.repeat,r.delayed,r.events],n=[e,r[""]];return this.execCommand(t,"removeJobScheduler",i.concat(n))}removeArgs(e,t){let r=[e,"repeat"].map(e=>this.queue.toKey(e)),i=[e,+!!t,this.queue.toKey("")];return r.concat(i)}async remove(e,t){let r=await this.queue.client,i=this.removeArgs(e,t),n=await this.execCommand(r,"removeJob",i);if(n<0)throw this.finishedErrors({code:n,jobId:e,command:"removeJob"});return n}async removeUnprocessedChildren(e){let t=await this.queue.client,r=[this.queue.toKey(e),this.queue.keys.meta,this.queue.toKey(""),e];await this.execCommand(t,"removeUnprocessedChildren",r)}async extendLock(e,t,r,i){i=i||await this.queue.client;let n=[this.queue.toKey(e)+":lock",this.queue.keys.stalled,t,r,e];return this.execCommand(i,"extendLock",n)}async extendLocks(e,t,r){let i=await this.queue.client,n=[this.queue.keys.stalled,this.queue.toKey(""),tI(t),tI(e),r];return this.execCommand(i,"extendLocks",n)}async updateData(e,t){let r=await this.queue.client,i=[this.queue.toKey(e.id)],n=JSON.stringify(t),a=await this.execCommand(r,"updateData",i.concat([n]));if(a<0)throw this.finishedErrors({code:a,jobId:e.id,command:"updateData"})}async updateProgress(e,t){let r=await this.queue.client,i=[this.queue.toKey(e),this.queue.keys.events,this.queue.keys.meta],n=JSON.stringify(t),a=await this.execCommand(r,"updateProgress",i.concat([e,n]));if(a<0)throw this.finishedErrors({code:a,jobId:e,command:"updateProgress"})}async addLog(e,t,r){let i=await this.queue.client,n=[this.queue.toKey(e),this.queue.toKey(e)+":logs"],a=await this.execCommand(i,"addLog",n.concat([e,t,r||""]));if(a<0)throw this.finishedErrors({code:a,jobId:e,command:"addLog"});return a}moveToFinishedArgs(e,t,r,i,n,a,s,o=!0,l){var d,u,c,p,h,m,y;let f=this.queue.keys,b=this.queue.opts,g="completed"===n?b.removeOnComplete:b.removeOnFail,v=this.queue.toKey(`metrics:${n}`),S=this.moveToFinishedKeys;S[10]=f[n],S[11]=this.queue.toKey(null!=(d=e.id)?d:""),S[12]=v,S[13]=this.queue.keys.marker;let E=this.getKeepJobs(i,g),K=[e.id,s,r,void 0===t?"null":t,n,!o||this.queue.closing?0:1,f[""],tI({token:a,name:b.name,keepJobs:E,limiter:b.limiter,lockDuration:b.lockDuration,attempts:e.opts.attempts,maxMetricsSize:(null==(u=b.metrics)?void 0:u.maxDataPoints)?null==(c=b.metrics)?void 0:c.maxDataPoints:"",fpof:!!(null==(p=e.opts)?void 0:p.failParentOnFailure),cpof:!!(null==(h=e.opts)?void 0:h.continueParentOnFailure),idof:!!(null==(m=e.opts)?void 0:m.ignoreDependencyOnFailure),rdof:!!(null==(y=e.opts)?void 0:y.removeDependencyOnFailure)}),l?tI(et(l)):void 0];return S.concat(K)}getKeepJobs(e,t){return void 0===e?t||{count:e?0:-1}:"object"==typeof e?e:"number"==typeof e?{count:e}:{count:e?0:-1}}async moveToFinished(e,t){let r=await this.queue.client,i=await this.execCommand(r,"moveToFinished",t);if(i<0)throw this.finishedErrors({code:i,jobId:e,command:"moveToFinished",state:"active"});if(void 0!==i)return tk(i)}drainArgs(e){let t=this.queue.keys;return[t.wait,t.paused,t.delayed,t.prioritized,t.repeat].concat([t[""],e?"1":"0"])}async drain(e){let t=await this.queue.client,r=this.drainArgs(e);return this.execCommand(t,"drain",r)}removeChildDependencyArgs(e,t){return[this.queue.keys[""]].concat([this.queue.toKey(e),t])}async removeChildDependency(e,t){let r=await this.queue.client,i=this.removeChildDependencyArgs(e,t),n=await this.execCommand(r,"removeChildDependency",i);switch(n){case 0:return!0;case 1:return!1;default:throw this.finishedErrors({code:n,jobId:e,parentKey:t,command:"removeChildDependency"})}}getRangesArgs(e,t,r,i){let n=this.queue.keys,a=e.map(e=>"waiting"===e?"wait":e);return[n[""]].concat([t,r,i?"1":"0",...a])}async getRanges(e,t=0,r=1,i=!1){let n=await this.queue.client,a=this.getRangesArgs(e,t,r,i);return await this.execCommand(n,"getRanges",a)}getCountsArgs(e){let t=this.queue.keys,r=e.map(e=>"waiting"===e?"wait":e);return[t[""]].concat([...r])}async getCounts(e){let t=await this.queue.client,r=this.getCountsArgs(e);return await this.execCommand(t,"getCounts",r)}getCountsPerPriorityArgs(e){return[this.queue.keys.wait,this.queue.keys.paused,this.queue.keys.meta,this.queue.keys.prioritized].concat(e)}async getCountsPerPriority(e){let t=await this.queue.client,r=this.getCountsPerPriorityArgs(e);return await this.execCommand(t,"getCountsPerPriority",r)}getDependencyCountsArgs(e,t){return[`${e}:processed`,`${e}:dependencies`,`${e}:failed`,`${e}:unsuccessful`].map(e=>this.queue.toKey(e)).concat(t)}async getDependencyCounts(e,t){let r=await this.queue.client,i=this.getDependencyCountsArgs(e,t);return await this.execCommand(r,"getDependencyCounts",i)}moveToCompletedArgs(e,t,r,i,n=!1){let a=Date.now();return this.moveToFinishedArgs(e,t,"returnvalue",r,"completed",i,a,n)}moveToFailedArgs(e,t,r,i,n=!1,a){let s=Date.now();return this.moveToFinishedArgs(e,t,"failedReason",r,"failed",i,s,n,a)}async isFinished(e,t=!1){let r=await this.queue.client,i=["completed","failed",e].map(e=>this.queue.toKey(e));return this.execCommand(r,"isFinished",i.concat([e,t?"1":""]))}async getState(e){let t=await this.queue.client,r=["completed","failed","delayed","active","wait","paused","waiting-children","prioritized"].map(e=>this.queue.toKey(e));return ec(this.queue.redisVersion,"6.0.6",this.queue.databaseType)?this.execCommand(t,"getState",r.concat([e])):this.execCommand(t,"getStateV2",r.concat([e]))}async changeDelay(e,t){let r=await this.queue.client,i=this.changeDelayArgs(e,t),n=await this.execCommand(r,"changeDelay",i);if(n<0)throw this.finishedErrors({code:n,jobId:e,command:"changeDelay",state:"delayed"})}changeDelayArgs(e,t){let r=Date.now();return[this.queue.keys.delayed,this.queue.keys.meta,this.queue.keys.marker,this.queue.keys.events].concat([t,JSON.stringify(r),e,this.queue.toKey(e)])}async changePriority(e,t=0,r=!1){let i=await this.queue.client,n=this.changePriorityArgs(e,t,r),a=await this.execCommand(i,"changePriority",n);if(a<0)throw this.finishedErrors({code:a,jobId:e,command:"changePriority"})}changePriorityArgs(e,t=0,r=!1){return[this.queue.keys.wait,this.queue.keys.paused,this.queue.keys.meta,this.queue.keys.prioritized,this.queue.keys.active,this.queue.keys.pc,this.queue.keys.marker].concat([t,this.queue.toKey(""),e,+!!r])}moveToDelayedArgs(e,t,r,i,n={}){let a=this.queue.keys,s=this.queue.opts,o=[a.marker,a.active,a.prioritized,a.delayed,this.queue.toKey(e),a.events,a.meta,a.stalled,a.wait,a.limiter,a.paused,a.pc],l=n.fetchNext&&!this.queue.closing?1:0;return o.concat([this.queue.keys[""],t,e,r,i,n.skipAttempt?"1":"0",n.fieldsToUpdate?tI(et(n.fieldsToUpdate)):void 0,l,l?tI({token:r,lockDuration:s.lockDuration,limiter:s.limiter,name:s.name}):void 0])}moveToWaitingChildrenArgs(e,t,r){let i=Date.now(),n=el(r.child);return["active","waiting-children",e,`${e}:dependencies`,`${e}:unsuccessful`,"stalled","events"].map(e=>this.queue.toKey(e)).concat([t,null!=n?n:"",JSON.stringify(i),e,this.queue.toKey("")])}isMaxedArgs(){let e=this.queue.keys;return[e.meta,e.active]}async isMaxed(){let e=await this.queue.client,t=this.isMaxedArgs();return!!await this.execCommand(e,"isMaxed",t)}async moveToDelayed(e,t,r,i="0",n={}){let a=await this.queue.client,s=this.moveToDelayedArgs(e,t,i,r,n),o=await this.execCommand(a,"moveToDelayed",s);if(o<0)throw this.finishedErrors({code:o,jobId:e,command:"moveToDelayed",state:"active"});if(void 0!==o)return tk(o)}async moveToWaitingChildren(e,t,r={}){let i=await this.queue.client,n=this.moveToWaitingChildrenArgs(e,t,r),a=await this.execCommand(i,"moveToWaitingChildren",n);switch(a){case 0:return!0;case 1:return!1;default:throw this.finishedErrors({code:a,jobId:e,command:"moveToWaitingChildren",state:"active"})}}getRateLimitTtlArgs(e){return[this.queue.keys.limiter,this.queue.keys.meta].concat([null!=e?e:"0"])}async getRateLimitTtl(e){let t=await this.queue.client,r=this.getRateLimitTtlArgs(e);return this.execCommand(t,"getRateLimitTtl",r)}async cleanJobsInSet(e,t,r=0){let i=await this.queue.client;return this.execCommand(i,"cleanJobsInSet",[this.queue.toKey(e),this.queue.toKey("events"),this.queue.toKey("repeat"),this.queue.toKey(""),t,r,e])}getJobSchedulerArgs(e){return[this.queue.keys.repeat].concat([e])}async getJobScheduler(e){let t=await this.queue.client,r=this.getJobSchedulerArgs(e);return this.execCommand(t,"getJobScheduler",r)}retryJobArgs(e,t,r,i={}){return[this.queue.keys.active,this.queue.keys.wait,this.queue.keys.paused,this.queue.toKey(e),this.queue.keys.meta,this.queue.keys.events,this.queue.keys.delayed,this.queue.keys.prioritized,this.queue.keys.pc,this.queue.keys.marker,this.queue.keys.stalled].concat([this.queue.toKey(""),Date.now(),(t?"R":"L")+"PUSH",e,r,i.fieldsToUpdate?tI(et(i.fieldsToUpdate)):void 0])}async retryJob(e,t,r="0",i={}){let n=await this.queue.client,a=this.retryJobArgs(e,t,r,i),s=await this.execCommand(n,"retryJob",a);if(s<0)throw this.finishedErrors({code:s,jobId:e,command:"retryJob",state:"active"})}moveJobsToWaitArgs(e,t,r){return[this.queue.toKey(""),this.queue.keys.events,this.queue.toKey(e),this.queue.toKey("wait"),this.queue.toKey("paused"),this.queue.keys.meta,this.queue.keys.active,this.queue.keys.marker].concat([t,r,e])}async retryJobs(e="failed",t=1e3,r=new Date().getTime()){let i=await this.queue.client,n=this.moveJobsToWaitArgs(e,t,r);return this.execCommand(i,"moveJobsToWait",n)}async promoteJobs(e=1e3){let t=await this.queue.client,r=this.moveJobsToWaitArgs("delayed",e,Number.MAX_VALUE);return this.execCommand(t,"moveJobsToWait",r)}async reprocessJob(e,t,r={}){let i=await this.queue.client,n=[this.queue.toKey(e.id),this.queue.keys.events,this.queue.toKey(t),this.queue.keys.wait,this.queue.keys.meta,this.queue.keys.paused,this.queue.keys.active,this.queue.keys.marker],a=[e.id,(e.opts.lifo?"R":"L")+"PUSH","failed"===t?"failedReason":"returnvalue",t,r.resetAttemptsMade?"1":"0",r.resetAttemptsStarted?"1":"0"],s=await this.execCommand(i,"reprocessJob",n.concat(a));if(1!==s)throw this.finishedErrors({code:s,jobId:e.id,command:"reprocessJob",state:t})}async getMetrics(e,t=0,r=-1){let i=await this.queue.client,n=[this.queue.toKey(`metrics:${e}`),this.queue.toKey(`metrics:${e}:data`)];return await this.execCommand(i,"getMetrics",n.concat([t,r]))}async moveToActive(e,t,r){let i=this.queue.opts,n=this.queue.keys,a=[n.wait,n.active,n.prioritized,n.events,n.stalled,n.limiter,n.delayed,n.paused,n.meta,n.pc,n.marker],s=[n[""],Date.now(),tI({token:t,lockDuration:i.lockDuration,limiter:i.limiter,name:r})];return tk(await this.execCommand(e,"moveToActive",a.concat(s)))}async promote(e){let t=await this.queue.client,r=[this.queue.keys.delayed,this.queue.keys.wait,this.queue.keys.paused,this.queue.keys.meta,this.queue.keys.prioritized,this.queue.keys.active,this.queue.keys.pc,this.queue.keys.events,this.queue.keys.marker],i=[this.queue.toKey(""),e],n=await this.execCommand(t,"promote",r.concat(i));if(n<0)throw this.finishedErrors({code:n,jobId:e,command:"promote",state:"delayed"})}moveStalledJobsToWaitArgs(){let e=this.queue.opts;return[this.queue.keys.stalled,this.queue.keys.wait,this.queue.keys.active,this.queue.keys["stalled-check"],this.queue.keys.meta,this.queue.keys.paused,this.queue.keys.marker,this.queue.keys.events,this.queue.keys.repeat].concat([e.maxStalledCount,this.queue.toKey(""),Date.now(),e.stalledInterval])}async moveStalledJobsToWait(){let e=await this.queue.client,t=this.moveStalledJobsToWaitArgs();return this.execCommand(e,"moveStalledJobsToWait",t)}async moveJobFromActiveToWait(e,t="0"){let r=await this.queue.client,i=[this.queue.keys.active,this.queue.keys.wait,this.queue.keys.stalled,this.queue.keys.paused,this.queue.keys.meta,this.queue.keys.limiter,this.queue.keys.prioritized,this.queue.keys.marker,this.queue.keys.events],n=[e,t,this.queue.toKey(e)],a=await this.execCommand(r,"moveJobFromActiveToWait",i.concat(n));if(a<0)throw this.finishedErrors({code:a,jobId:e,command:"moveJobFromActiveToWait",state:"active"});return a}async obliterate(e){let t=await this.queue.client,r=[this.queue.keys.meta,this.queue.toKey("")],i=[e.count,e.force?"force":null],n=await this.execCommand(t,"obliterate",r.concat(i));if(n<0)switch(n){case -1:throw Error("Cannot obliterate non-paused queue");case -2:throw Error("Cannot obliterate queue with active jobs")}return n}async paginate(e,t){let r=await this.queue.client,i=[e],n=t.end>=0?t.end-t.start+1:1/0,a="0",s=0,o,l,d,u=[],c=[];do{let e=[t.start+u.length,t.end,a,s,5];t.fetchJobs&&e.push(1),[a,s,o,l,d]=await this.execCommand(r,"paginate",i.concat(e)),u=u.concat(o),d&&d.length&&(c=c.concat(d.map(ee)))}while("0"!=a&&u.length<n)if(!(u.length&&Array.isArray(u[0])))return{cursor:a,items:u.map(e=>({id:e})),total:l,jobs:c};{let e=[];for(let t=0;t<u.length;t++){let[r,i]=u[t];try{e.push({id:r,v:JSON.parse(i)})}catch(t){e.push({id:r,err:t.message})}}return{cursor:a,items:e,total:l,jobs:c}}}finishedErrors({code:e,jobId:t,parentKey:r,command:i,state:n}){let a;switch(e){case S.JobNotExist:a=Error(`Missing key for job ${t}. ${i}`);break;case S.JobLockNotExist:a=Error(`Missing lock for job ${t}. ${i}`);break;case S.JobNotInState:a=Error(`Job ${t} is not in the ${n} state. ${i}`);break;case S.JobPendingChildren:a=Error(`Job ${t} has pending dependencies. ${i}`);break;case S.ParentJobNotExist:a=Error(`Missing key for parent job ${r}. ${i}`);break;case S.JobLockMismatch:a=Error(`Lock mismatch for job ${t}. Cmd ${i} from ${n}`);break;case S.ParentJobCannotBeReplaced:a=Error(`The parent job ${r} cannot be replaced. ${i}`);break;case S.JobBelongsToJobScheduler:a=Error(`Job ${t} belongs to a job scheduler and cannot be removed directly. ${i}`);break;case S.JobHasFailedChildren:a=new tK(`Cannot complete job ${t} because it has at least one failed child. ${i}`);break;case S.SchedulerJobIdCollision:a=Error(`Cannot create job scheduler iteration - job ID already exists. ${i}`);break;case S.SchedulerJobSlotsBusy:a=Error(`Cannot create job scheduler iteration - current and next time slots already have jobs. ${i}`);break;default:a=Error(`Unknown code ${e} error for ${t}. ${i}`)}return a.code=e,a}async removeOrphanedJobs(e,t,r){let i=await this.queue.client,n=[this.queue.toKey(""),t.length,...t,r.length,...r,...e];return this.execCommand(i,"removeOrphanedJobs",n)}}function tk(e){if(e){let t=[null,e[1],e[2],e[3]];return e[0]&&(t[0]=ee(e[0])),t}return[]}let tx=e=>new tw({keys:e.keys,client:e.client,get redisVersion(){return e.redisVersion},toKey:e.toKey,opts:e.opts,closing:e.closing,databaseType:e.databaseType}),t_=(0,ef.debuglog)("bull");class tT{constructor(e,t,r,i={},n){this.queue=e,this.name=t,this.data=r,this.opts=i,this.id=n,this.progress=0,this.returnvalue=null,this.stacktrace=null,this.delay=0,this.priority=0,this.attemptsStarted=0,this.attemptsMade=0,this.stalledCounter=0;const a=this.opts,{repeatJobKey:s}=a,o=ey(a,["repeatJobKey"]);this.opts=Object.assign({attempts:0},o),this.delay=this.opts.delay,this.priority=this.opts.priority||0,this.repeatJobKey=s,this.timestamp=i.timestamp?i.timestamp:Date.now(),this.opts.backoff=d.normalize(i.backoff),this.parentKey=el(i.parent),i.parent&&(this.parent={id:i.parent.id,queueKey:i.parent.queue},i.failParentOnFailure&&(this.parent.fpof=!0),i.removeDependencyOnFailure&&(this.parent.rdof=!0),i.ignoreDependencyOnFailure&&(this.parent.idof=!0),i.continueParentOnFailure&&(this.parent.cpof=!0)),this.debounceId=i.debounce?i.debounce.id:void 0,this.deduplicationId=i.deduplication?i.deduplication.id:this.debounceId,this.toKey=e.toKey.bind(e),this.createScripts(),this.queueQualifiedName=e.qualifiedName}static async create(e,t,r,i){let n=await e.client,a=new this(e,t,r,i,i&&i.jobId);return a.id=await a.addJob(n,{parentKey:a.parentKey,parentDependenciesKey:a.parentKey?`${a.parentKey}:dependencies`:""}),a}static async createBulk(e,t){let r=await e.client,i=t.map(t=>{var r;return new this(e,t.name,t.data,t.opts,null==(r=t.opts)?void 0:r.jobId)}),n=r.pipeline();for(let e of i)e.addJob(n,{parentKey:e.parentKey,parentDependenciesKey:e.parentKey?`${e.parentKey}:dependencies`:""});let a=await n.exec();for(let e=0;e<a.length;++e){let[t,r]=a[e];if(t)throw t;i[e].id=r}return i}static fromJSON(e,t,r){let i=JSON.parse(t.data||"{}"),n=tT.optsFromJSON(t.opts),a=new this(e,t.name,i,n,t.id||r);return a.progress=JSON.parse(t.progress||"0"),a.delay=parseInt(t.delay),a.priority=parseInt(t.priority),a.timestamp=parseInt(t.timestamp),t.finishedOn&&(a.finishedOn=parseInt(t.finishedOn)),t.processedOn&&(a.processedOn=parseInt(t.processedOn)),t.rjk&&(a.repeatJobKey=t.rjk),t.deid&&(a.debounceId=t.deid,a.deduplicationId=t.deid),t.failedReason&&(a.failedReason=t.failedReason),a.attemptsStarted=parseInt(t.ats||"0"),a.attemptsMade=parseInt(t.attemptsMade||t.atm||"0"),a.stalledCounter=parseInt(t.stc||"0"),t.defa&&(a.deferredFailure=t.defa),a.stacktrace=function(e){if(!e)return[];let t=X(JSON.parse,JSON,[e]);return t!==Z&&t instanceof Array?t:[]}(t.stacktrace),"string"==typeof t.returnvalue&&(a.returnvalue=tA(t.returnvalue)),t.parentKey?a.parentKey=t.parentKey:a.parentKey=void 0,t.parent?a.parent=JSON.parse(t.parent):a.parent=void 0,t.pb&&(a.processedBy=t.pb),t.nrjid&&(a.nextRepeatableJobId=t.nrjid),a}createScripts(){this.scripts=tx(this.queue)}static optsFromJSON(e,t=en){let r=Object.entries(JSON.parse(e||"{}")),i={};for(let e of r){let[r,n]=e;t[r]?i[t[r]]=n:"tm"===r?i.telemetry=Object.assign(Object.assign({},i.telemetry),{metadata:n}):"omc"===r?i.telemetry=Object.assign(Object.assign({},i.telemetry),{omitContext:n}):i[r]=n}return i}static async fromId(e,t){if(t){let r=await e.client,i=await r.hgetall(e.toKey(t));return!function(e){for(let t in e)if(Object.prototype.hasOwnProperty.call(e,t))return!1;return!0}(i)?this.fromJSON(e,i,t):void 0}}static addJobLog(e,t,r,i){return e.scripts.addLog(t,r,i)}toJSON(){let{queue:e,scripts:t}=this;return ey(this,["queue","scripts"])}asJSON(){var e={id:this.id,name:this.name,data:JSON.stringify(void 0===this.data?{}:this.data),opts:tT.optsAsJSON(this.opts),parent:this.parent?Object.assign({},this.parent):void 0,parentKey:this.parentKey,progress:this.progress,attemptsMade:this.attemptsMade,attemptsStarted:this.attemptsStarted,stalledCounter:this.stalledCounter,finishedOn:this.finishedOn,processedOn:this.processedOn,timestamp:this.timestamp,failedReason:JSON.stringify(this.failedReason),stacktrace:JSON.stringify(this.stacktrace),debounceId:this.debounceId,deduplicationId:this.deduplicationId,repeatJobKey:this.repeatJobKey,returnvalue:JSON.stringify(this.returnvalue),nrjid:this.nextRepeatableJobId};let t={};for(let r in e)void 0!==e[r]&&(t[r]=e[r]);return t}static optsAsJSON(e={},t=ea){let r=Object.entries(e),i={};for(let[e,n]of r)void 0!==n&&(e in t?i[t[e]]=n:"telemetry"===e?(void 0!==n.metadata&&(i.tm=n.metadata),void 0!==n.omitContext&&(i.omc=n.omitContext)):i[e]=n);return i}asJSONSandbox(){return Object.assign(Object.assign({},this.asJSON()),{queueName:this.queueName,queueQualifiedName:this.queueQualifiedName,prefix:this.prefix})}updateData(e){return this.data=e,this.scripts.updateData(this,e)}async updateProgress(e){this.progress=e,await this.scripts.updateProgress(this.id,e),this.queue.emit("progress",this,e)}async log(e){return tT.addJobLog(this.queue,this.id,e,this.opts.keepLogs)}async removeChildDependency(){return!!await this.scripts.removeChildDependency(this.id,this.parentKey)&&(this.parent=void 0,this.parentKey=void 0,!0)}async clearLogs(e){let t=await this.queue.client,r=this.toKey(this.id)+":logs";e?await t.ltrim(r,-e,-1):await t.del(r)}async remove({removeChildren:e=!0}={}){await this.queue.waitUntilReady();let t=this.queue;if(await this.scripts.remove(this.id,e))t.emit("removed",this);else throw Error(`Job ${this.id} could not be removed because it is locked by another worker`)}async removeUnprocessedChildren(){let e=this.id;await this.scripts.removeUnprocessedChildren(e)}extendLock(e,t){return this.scripts.extendLock(this.id,e,t)}async moveToCompleted(e,t,r=!0){return this.queue.trace(k.INTERNAL,"complete",this.queue.name,async i=>{this.setSpanJobAttributes(i),await this.queue.waitUntilReady(),this.returnvalue=e||void 0;let n=X(JSON.stringify,JSON,[e]);if(n===Z)throw Z.value;let a=this.scripts.moveToCompletedArgs(this,n,this.opts.removeOnComplete,t,r),s=await this.scripts.moveToFinished(this.id,a);return this.finishedOn=a[this.scripts.moveToFinishedKeys.length+1],this.attemptsMade+=1,this.recordJobMetrics("completed"),s})}async moveToWait(e){let t=await this.scripts.moveJobFromActiveToWait(this.id,e);return this.recordJobMetrics("waiting"),t}async shouldRetryJob(e){if(!(this.attemptsMade+1<this.opts.attempts)||this.discarded||e instanceof tK||"UnrecoverableError"==e.name)return[!1,0];{let t=this.queue.opts,r=await d.calculate(this.opts.backoff,this.attemptsMade+1,e,this,t.settings&&t.settings.backoffStrategy);return[-1!=r,-1==r?0:r]}}async moveToFailed(e,t,r=!1){this.failedReason=null==e?void 0:e.message;let[i,n]=await this.shouldRetryJob(e);return this.queue.trace(k.INTERNAL,this.getSpanOperation(i,n),this.queue.name,async(a,s)=>{var o,l;let d,u,c;this.setSpanJobAttributes(a),(null==(l=null==(o=this.opts)?void 0:o.telemetry)?void 0:l.omitContext)||!s||(d=s),this.updateStacktrace(e);let p={failedReason:this.failedReason,stacktrace:JSON.stringify(this.stacktrace),tm:d};if(i)n?(u=await this.scripts.moveToDelayed(this.id,Date.now(),n,t,{fieldsToUpdate:p,fetchNext:r}),this.recordJobMetrics("delayed")):(u=await this.scripts.retryJob(this.id,this.opts.lifo,t,{fieldsToUpdate:p}),this.recordJobMetrics("retried"));else{let e=this.scripts.moveToFailedArgs(this,this.failedReason,this.opts.removeOnFail,t,r,p);u=await this.scripts.moveToFinished(this.id,e),c=e[this.scripts.moveToFinishedKeys.length+1],this.recordJobMetrics("failed")}return c&&"number"==typeof c&&(this.finishedOn=c),n&&"number"==typeof n&&(this.delay=n),this.attemptsMade+=1,u})}getSpanOperation(e,t){return e?t?"delay":"retry":"fail"}recordJobMetrics(e){var t,r;let i=null==(r=null==(t=this.queue.opts)?void 0:t.telemetry)?void 0:r.meter;if(!i)return;let n={[I.QueueName]:this.queue.name,[I.JobName]:this.name,[I.JobStatus]:e},a={completed:w.JobsCompleted,failed:w.JobsFailed,delayed:w.JobsDelayed,retried:w.JobsRetried,waiting:w.JobsWaiting,"waiting-children":w.JobsWaitingChildren}[e];if(i.createCounter(a,{description:`Number of jobs ${e}`,unit:"1"}).add(1,n),this.processedOn){let e=Date.now()-this.processedOn;i.createHistogram(w.JobDuration,{description:"Job processing duration",unit:"ms"}).record(e,n)}}isCompleted(){return this.isInZSet("completed")}isFailed(){return this.isInZSet("failed")}isDelayed(){return this.isInZSet("delayed")}isWaitingChildren(){return this.isInZSet("waiting-children")}isActive(){return this.isInList("active")}async isWaiting(){return await this.isInList("wait")||await this.isInList("paused")}get queueName(){return this.queue.name}get prefix(){return this.queue.opts.prefix}getState(){return this.scripts.getState(this.id)}async changeDelay(e){await this.scripts.changeDelay(this.id,e),this.delay=e}async changePriority(e){await this.scripts.changePriority(this.id,e.priority,e.lifo),this.priority=e.priority||0}async getChildrenValues(){let e=await this.queue.client,t=await e.hgetall(this.toKey(`${this.id}:processed`));if(t)return ep(t)}async getIgnoredChildrenFailures(){return(await this.queue.client).hgetall(this.toKey(`${this.id}:failed`))}async getFailedChildrenValues(){return(await this.queue.client).hgetall(this.toKey(`${this.id}:failed`))}async getDependencies(e={}){let t=(await this.queue.client).pipeline();if(e.processed||e.unprocessed||e.ignored||e.failed){let r,i,n,a,s,o,l,d,u={cursor:0,count:20},c=[];if(e.processed){c.push("processed");let r=Object.assign(Object.assign({},u),e.processed);t.hscan(this.toKey(`${this.id}:processed`),r.cursor,{COUNT:r.count})}if(e.unprocessed){c.push("unprocessed");let r=Object.assign(Object.assign({},u),e.unprocessed);t.sscan(this.toKey(`${this.id}:dependencies`),r.cursor,{COUNT:r.count})}if(e.ignored){c.push("ignored");let r=Object.assign(Object.assign({},u),e.ignored);t.hscan(this.toKey(`${this.id}:failed`),r.cursor,{COUNT:r.count})}if(e.failed){c.push("failed");let i=Object.assign(Object.assign({},u),e.failed);r=i.cursor+i.count,t.zrange(this.toKey(`${this.id}:unsuccessful`),i.cursor,i.count-1)}let p=await t.exec();return c.forEach((e,t)=>{switch(e){case"processed":{i=p[t][1][0];let e=p[t][1][1],r={};for(let t=0;t<e.length;++t)t%2&&(r[e[t-1]]=JSON.parse(e[t]));n=r;break}case"failed":o=p[t][1];break;case"ignored":{l=p[t][1][0];let e=p[t][1][1],r={};for(let t=0;t<e.length;++t)t%2&&(r[e[t-1]]=e[t]);d=r;break}case"unprocessed":a=p[t][1][0],s=p[t][1][1]}}),Object.assign(Object.assign(Object.assign(Object.assign({},i?{processed:n,nextProcessedCursor:Number(i)}:{}),l?{ignored:d,nextIgnoredCursor:Number(l)}:{}),r?{failed:o,nextFailedCursor:r}:{}),a?{unprocessed:s,nextUnprocessedCursor:Number(a)}:{})}{t.hgetall(this.toKey(`${this.id}:processed`)),t.smembers(this.toKey(`${this.id}:dependencies`)),t.hgetall(this.toKey(`${this.id}:failed`)),t.zrange(this.toKey(`${this.id}:unsuccessful`),0,-1);let[[e,r],[i,n],[a,s],[o,l]]=await t.exec();return{processed:ep(r),unprocessed:n,failed:l,ignored:s}}}async getDependenciesCount(e={}){let t=[];Object.entries(e).forEach(([e,r])=>{r&&t.push(e)});let r=t.length?t:["processed","unprocessed","ignored","failed"],i=await this.scripts.getDependencyCounts(this.id,r),n={};return i.forEach((e,t)=>{n[`${r[t]}`]=e||0}),n}async waitUntilFinished(e,t){await this.queue.waitUntilReady();let r=this.id;return new Promise(async(i,n)=>{let a;function s(e){u(),i(e.returnvalue)}function o(e){u(),n(Error(e.failedReason||e))}t&&(a=setTimeout(()=>o(`Job wait ${this.name} timed out before finishing, no finish notification arrived after ${t}ms (id=${r})`),t));let l=`completed:${r}`,d=`failed:${r}`;e.on(l,s),e.on(d,o),this.queue.on("closing",o);let u=()=>{clearInterval(a),e.removeListener(l,s),e.removeListener(d,o),this.queue.removeListener("closing",o)};await e.waitUntilReady();let[c,p]=await this.scripts.isFinished(r,!0);0!=c&&(-1==c||2==c?o({failedReason:p}):s({returnvalue:tA(p)}))})}async moveToDelayed(e,t){let r=Date.now(),i=e-r,n=i>0?i:0;await this.scripts.moveToDelayed(this.id,r,n,t,{skipAttempt:!0}),this.delay=n,this.recordJobMetrics("delayed")}async moveToWaitingChildren(e,t={}){let r=await this.scripts.moveToWaitingChildren(this.id,e,t);return r&&this.recordJobMetrics("waiting-children"),r}async promote(){let e=this.id;await this.scripts.promote(e),this.delay=0}async retry(e="failed",t={}){await this.scripts.reprocessJob(this,e,t),this.failedReason=null,this.finishedOn=null,this.processedOn=null,this.returnvalue=null,t.resetAttemptsMade&&(this.attemptsMade=0),t.resetAttemptsStarted&&(this.attemptsStarted=0)}discard(){this.discarded=!0}async isInZSet(e){let t=await this.queue.client;return null!==await t.zscore(this.queue.toKey(e),this.id)}async isInList(e){return this.scripts.isJobInList(this.queue.toKey(e),this.id)}addJob(e,t){let r=this.asJSON();return this.validateOptions(r),this.scripts.addJob(e,r,r.opts,this.id,t)}async removeDeduplicationKey(){return!!this.deduplicationId&&await this.scripts.removeDeduplicationKey(this.deduplicationId,this.id)>0}validateOptions(e){var t,r,i,n,a,s,o,l,d;if(this.opts.sizeLimit&&(d=e.data,Buffer.byteLength(d,"utf8")>this.opts.sizeLimit))throw Error(`The size of job ${this.name} exceeds the limit ${this.opts.sizeLimit} bytes`);if(this.opts.delay&&this.opts.repeat&&!(null==(t=this.opts.repeat)?void 0:t.count))throw Error("Delay and repeat options cannot be used together");let u=["removeDependencyOnFailure","failParentOnFailure","continueParentOnFailure","ignoreDependencyOnFailure"].filter(e=>this.opts[e]);if(u.length>1){let e=u.join(", ");throw Error(`The following options cannot be used together: ${e}`)}if(null==(r=this.opts)?void 0:r.jobId){if(`${parseInt(this.opts.jobId,10)}`===(null==(i=this.opts)?void 0:i.jobId))throw Error("Custom Id cannot be integers");if((null==(n=this.opts)?void 0:n.jobId.includes(":"))&&(null==(s=null==(a=this.opts)?void 0:a.jobId)?void 0:s.split(":").length)!==3)throw Error("Custom Id cannot contain :")}if(this.opts.priority){if(Math.trunc(this.opts.priority)!==this.opts.priority)throw Error("Priority should not be float");if(this.opts.priority>2097152)throw Error("Priority should be between 0 and 2097152")}if(this.opts.deduplication){if(!(null==(o=this.opts.deduplication)?void 0:o.id))throw Error("Deduplication id must be provided");if(this.parentKey)throw Error("Deduplication and parent options cannot be used together")}if(this.opts.debounce){if(!(null==(l=this.opts.debounce)?void 0:l.id))throw Error("Debounce id must be provided");if(this.parentKey)throw Error("Debounce and parent options cannot be used together")}if("object"==typeof this.opts.backoff&&"number"==typeof this.opts.backoff.jitter&&(this.opts.backoff.jitter<0||this.opts.backoff.jitter>1))throw Error("Jitter should be between 0 and 1")}updateStacktrace(e){this.stacktrace=this.stacktrace||[],(null==e?void 0:e.stack)&&(this.stacktrace.push(e.stack),0===this.opts.stackTraceLimit?this.stacktrace=[]:this.opts.stackTraceLimit&&(this.stacktrace=this.stacktrace.slice(-this.opts.stackTraceLimit)))}setSpanJobAttributes(e){null==e||e.setAttributes({[I.JobName]:this.name,[I.JobId]:this.id})}}function tA(e){let t=X(JSON.parse,JSON,[e]);if(t!==Z)return t;t_("corrupted returnvalue: "+e,t)}class tj{constructor(e="bull"){this.prefix=e}getKeys(e){let t={};return["","active","wait","waiting-children","paused","id","delayed","prioritized","stalled-check","completed","failed","stalled","repeat","limiter","meta","events","pc","marker","de"].forEach(r=>{t[r]=this.toKey(e,r)}),t}toKey(e,t){return`${this.getQueueQualifiedName(e)}:${t}`}getQueueQualifiedName(e){return`${this.prefix}:${e}`}}var tC=q,tN=e.i(549107);e.s([],989573),e.i(989573);let tD={name:"addDelayedJob",content:`--[[
  Adds a delayed job to the queue by doing the following:
    - Increases the job counter if needed.
    - Creates a new job key with the job data.
    - computes timestamp.
    - adds to delayed zset.
    - Emits a global event 'delayed' if the job is delayed.
    Input:
      KEYS[1] 'marker',
      KEYS[2] 'meta'
      KEYS[3] 'id'
      KEYS[4] 'delayed'
      KEYS[5] 'completed'
      KEYS[6] events stream key
      ARGV[1] msgpacked arguments array
            [1]  key prefix,
            [2]  custom id (use custom instead of one generated automatically)
            [3]  name
            [4]  timestamp
            [5]  parentKey?
            [6]  parent dependencies key.
            [7]  parent? {id, queueKey}
            [8]  repeat job key
            [9] deduplication key
      ARGV[2] Json stringified job data
      ARGV[3] msgpacked options
      Output:
        jobId  - OK
        -5     - Missing parent key
]]
local metaKey = KEYS[2]
local idKey = KEYS[3]
local delayedKey = KEYS[4]
local completedKey = KEYS[5]
local eventsKey = KEYS[6]
local jobId
local jobIdKey
local rcall = redis.call
local args = cmsgpack.unpack(ARGV[1])
local data = ARGV[2]
local parentKey = args[5]
local parent = args[7]
local repeatJobKey = args[8]
local deduplicationKey = args[9]
local parentData
-- Includes
--[[
  Adds a delayed job to the queue by doing the following:
    - Creates a new job key with the job data.
    - adds to delayed zset.
    - Emits a global event 'delayed' if the job is delayed.
]]
-- Includes
--[[
  Add delay marker if needed.
]]
-- Includes
--[[
  Function to return the next delayed job timestamp.
]]
local function getNextDelayedTimestamp(delayedKey)
  local result = rcall("ZRANGE", delayedKey, 0, 0, "WITHSCORES")
  if #result then
    local nextTimestamp = tonumber(result[2])
    if nextTimestamp ~= nil then
      return nextTimestamp / 0x1000
    end
  end
end
local function addDelayMarkerIfNeeded(markerKey, delayedKey)
  local nextTimestamp = getNextDelayedTimestamp(delayedKey)
  if nextTimestamp ~= nil then
    -- Replace the score of the marker with the newest known
    -- next timestamp.
    rcall("ZADD", markerKey, nextTimestamp, "1")
  end
end
--[[
  Bake in the job id first 12 bits into the timestamp
  to guarantee correct execution order of delayed jobs
  (up to 4096 jobs per given timestamp or 4096 jobs apart per timestamp)
  WARNING: Jobs that are so far apart that they wrap around will cause FIFO to fail
]]
local function getDelayedScore(delayedKey, timestamp, delay)
  local delayedTimestamp = (delay > 0 and (tonumber(timestamp) + delay)) or tonumber(timestamp)
  local minScore = delayedTimestamp * 0x1000
  local maxScore = (delayedTimestamp + 1 ) * 0x1000 - 1
  local result = rcall("ZREVRANGEBYSCORE", delayedKey, maxScore,
    minScore, "WITHSCORES","LIMIT", 0, 1)
  if #result then
    local currentMaxScore = tonumber(result[2])
    if currentMaxScore ~= nil then
      if currentMaxScore >= maxScore then
        return maxScore, delayedTimestamp
      else
        return currentMaxScore + 1, delayedTimestamp
      end
    end
  end
  return minScore, delayedTimestamp
end
local function addDelayedJob(jobId, delayedKey, eventsKey, timestamp,
  maxEvents, markerKey, delay)
  local score, delayedTimestamp = getDelayedScore(delayedKey, timestamp, tonumber(delay))
  rcall("ZADD", delayedKey, score, jobId)
  rcall("XADD", eventsKey, "MAXLEN", "~", maxEvents, "*", "event", "delayed",
    "jobId", jobId, "delay", delayedTimestamp)
  -- mark that a delayed job is available
  addDelayMarkerIfNeeded(markerKey, delayedKey)
end
--[[
  Function to debounce a job.
]]
-- Includes
--[[
  Function to deduplicate a job.
]]
--[[
  Function to set the deduplication key for a job.
  Uses TTL from deduplication opts if provided.
]]
local function setDeduplicationKey(deduplicationKey, jobId, deduplicationOpts)
    local ttl = deduplicationOpts and deduplicationOpts['ttl']
    if ttl and ttl > 0 then
        rcall('SET', deduplicationKey, jobId, 'PX', ttl)
    else
        rcall('SET', deduplicationKey, jobId)
    end
end
--[[
  Function to store a deduplicated next job if the existing job is active
  and keepLastIfActive is set. When the active job finishes, the stored
  proto-job is used to create a real job in the queue.
  Returns true if the proto-job was stored, false otherwise.
]]
--[[
  Function to check if an item belongs to a list.
]]
local function checkItemInList(list, item)
  for _, v in pairs(list) do
    if v == item then
      return 1
    end
  end
  return nil
end
local function storeDeduplicatedNextJob(deduplicationOpts, currentDebounceJobId, prefix,
    deduplicationId, jobName, jobData, fullOpts, eventsKey, maxEvents, jobId,
    parentKey, parentData, parentDependenciesKey, repeatJobKey)
    if deduplicationOpts['keepLastIfActive'] and currentDebounceJobId then
        local activeKey = prefix .. "active"
        local activeItems = rcall('LRANGE', activeKey, 0, -1)
        if checkItemInList(activeItems, currentDebounceJobId) then
            local deduplicationNextKey = prefix .. "dn:" .. deduplicationId
            local fields = {'name', jobName, 'data', jobData, 'opts', cjson.encode(fullOpts),
                'jid', jobId}
            if parentKey then
                fields[#fields+1] = 'pk'
                fields[#fields+1] = parentKey
            end
            if parentData then
                fields[#fields+1] = 'pd'
                fields[#fields+1] = parentData
            end
            if parentDependenciesKey then
                fields[#fields+1] = 'pdk'
                fields[#fields+1] = parentDependenciesKey
            end
            if repeatJobKey then
                fields[#fields+1] = 'rjk'
                fields[#fields+1] = repeatJobKey
            end
            rcall('DEL', deduplicationNextKey)
            rcall('HSET', deduplicationNextKey, unpack(fields))
            -- Ensure the dedup key does not expire while the job is active,
            -- so subsequent adds always hit the dedup path and never bypass
            -- the active-check because of a TTL expiry.
            local deduplicationKey = prefix .. "de:" .. deduplicationId
            rcall('PERSIST', deduplicationKey)
            -- TODO remove debounced event in next breaking change
            rcall("XADD", eventsKey, "MAXLEN", "~", maxEvents, "*", "event", "debounced", "jobId",
                currentDebounceJobId, "debounceId", deduplicationId)
            rcall("XADD", eventsKey, "MAXLEN", "~", maxEvents, "*", "event", "deduplicated", "jobId",
                currentDebounceJobId, "deduplicationId", deduplicationId, "deduplicatedJobId", jobId)
            return true
        end
    end
    return false
end
local function deduplicateJobWithoutReplace(deduplicationId, deduplicationOpts, jobId, deduplicationKey,
    eventsKey, maxEvents, prefix, jobName, jobData, fullOpts,
    parentKey, parentData, parentDependenciesKey, repeatJobKey)
    local ttl = deduplicationOpts['ttl']
    local deduplicationKeyExists
    if ttl and ttl > 0 then
        if deduplicationOpts['extend'] then
            local currentDebounceJobId = rcall('GET', deduplicationKey)
            if currentDebounceJobId then
                if storeDeduplicatedNextJob(deduplicationOpts, currentDebounceJobId, prefix,
                    deduplicationId, jobName, jobData, fullOpts, eventsKey, maxEvents, jobId,
                    parentKey, parentData, parentDependenciesKey, repeatJobKey) then
                    return currentDebounceJobId
                end
                if deduplicationOpts['keepLastIfActive'] then
                    rcall('SET', deduplicationKey, currentDebounceJobId)
                else
                    setDeduplicationKey(deduplicationKey, currentDebounceJobId, deduplicationOpts)
                end
                rcall("XADD", eventsKey, "MAXLEN", "~", maxEvents, "*", "event", "debounced",
                    "jobId", currentDebounceJobId, "debounceId", deduplicationId)
                rcall("XADD", eventsKey, "MAXLEN", "~", maxEvents, "*", "event", "deduplicated", "jobId",
                    currentDebounceJobId, "deduplicationId", deduplicationId, "deduplicatedJobId", jobId)
                return currentDebounceJobId
            else
                if deduplicationOpts['keepLastIfActive'] then
                    rcall('SET', deduplicationKey, jobId)
                else
                    setDeduplicationKey(deduplicationKey, jobId, deduplicationOpts)
                end
                return
            end
        else
            if deduplicationOpts['keepLastIfActive'] then
                deduplicationKeyExists = not rcall('SET', deduplicationKey, jobId, 'NX')
            else
                deduplicationKeyExists = not rcall('SET', deduplicationKey, jobId, 'PX', ttl, 'NX')
            end
        end
    else
        deduplicationKeyExists = not rcall('SET', deduplicationKey, jobId, 'NX')
    end
    if deduplicationKeyExists then
        local currentDebounceJobId = rcall('GET', deduplicationKey)
        if storeDeduplicatedNextJob(deduplicationOpts, currentDebounceJobId, prefix,
            deduplicationId, jobName, jobData, fullOpts, eventsKey, maxEvents, jobId,
            parentKey, parentData, parentDependenciesKey, repeatJobKey) then
            return currentDebounceJobId
        end
        -- TODO remove debounced event in next breaking change
        rcall("XADD", eventsKey, "MAXLEN", "~", maxEvents, "*", "event", "debounced", "jobId",
            currentDebounceJobId, "debounceId", deduplicationId)
        rcall("XADD", eventsKey, "MAXLEN", "~", maxEvents, "*", "event", "deduplicated", "jobId",
            currentDebounceJobId, "deduplicationId", deduplicationId, "deduplicatedJobId", jobId)
        return currentDebounceJobId
    end
end
--[[
  Function to remove job keys.
]]
local function removeJobKeys(jobKey)
  return rcall("DEL", jobKey, jobKey .. ':logs', jobKey .. ':dependencies',
    jobKey .. ':processed', jobKey .. ':failed', jobKey .. ':unsuccessful')
end
local function removeDelayedJob(delayedKey, deduplicationKey, eventsKey, maxEvents, currentDeduplicatedJobId,
    jobId, deduplicationId, prefix)
    if rcall("ZREM", delayedKey, currentDeduplicatedJobId) > 0 then
        removeJobKeys(prefix .. currentDeduplicatedJobId)
        rcall("XADD", eventsKey, "*", "event", "removed", "jobId", currentDeduplicatedJobId,
            "prev", "delayed")
        -- TODO remove debounced event in next breaking change
        rcall("XADD", eventsKey, "MAXLEN", "~", maxEvents, "*", "event", "debounced", "jobId",
            jobId, "debounceId", deduplicationId)
        rcall("XADD", eventsKey, "MAXLEN", "~", maxEvents, "*", "event", "deduplicated", "jobId",
            jobId, "deduplicationId", deduplicationId, "deduplicatedJobId", currentDeduplicatedJobId)
        return true
    end
    return false
end
local function deduplicateJob(deduplicationOpts, jobId, delayedKey, deduplicationKey, eventsKey, maxEvents,
    prefix, jobName, jobData, fullOpts, parentKey, parentData, parentDependenciesKey, repeatJobKey)
    local deduplicationId = deduplicationOpts and deduplicationOpts['id']
    if deduplicationId then
        if deduplicationOpts['replace'] then
            local currentDebounceJobId = rcall('GET', deduplicationKey)
            if currentDebounceJobId then
                local isRemoved = removeDelayedJob(delayedKey, deduplicationKey, eventsKey, maxEvents,
                    currentDebounceJobId, jobId, deduplicationId, prefix)
                if isRemoved then
                    if deduplicationOpts['keepLastIfActive'] then
                        rcall('SET', deduplicationKey, jobId)
                    else
                        local ttl = deduplicationOpts['ttl']
                        if not deduplicationOpts['extend'] and ttl and ttl > 0 then
                            rcall('SET', deduplicationKey, jobId, 'KEEPTTL')
                        else
                            setDeduplicationKey(deduplicationKey, jobId, deduplicationOpts)
                        end
                    end
                    return
                else
                    storeDeduplicatedNextJob(deduplicationOpts, currentDebounceJobId, prefix,
                        deduplicationId, jobName, jobData, fullOpts, eventsKey, maxEvents, jobId,
                        parentKey, parentData, parentDependenciesKey, repeatJobKey)
                    return currentDebounceJobId
                end
            else
                if deduplicationOpts['keepLastIfActive'] then
                    rcall('SET', deduplicationKey, jobId)
                else
                    setDeduplicationKey(deduplicationKey, jobId, deduplicationOpts)
                end
                return
            end
        else
            return deduplicateJobWithoutReplace(deduplicationId, deduplicationOpts,
                jobId, deduplicationKey, eventsKey, maxEvents, prefix, jobName, jobData, fullOpts,
                parentKey, parentData, parentDependenciesKey, repeatJobKey)
        end
    end
end
--[[
  Function to get max events value or set by default 10000.
]]
local function getOrSetMaxEvents(metaKey)
  local maxEvents = rcall("HGET", metaKey, "opts.maxLenEvents")
  if not maxEvents then
    maxEvents = 10000
    rcall("HSET", metaKey, "opts.maxLenEvents", maxEvents)
  end
  return maxEvents
end
--[[
  Function to handle the case when job is duplicated.
]]
-- Includes
--[[
    This function is used to update the parent's dependencies if the job
    is already completed and about to be ignored. The parent must get its
    dependencies updated to avoid the parent job being stuck forever in 
    the waiting-children state.
]]
-- Includes
--[[
  Validate and move or add dependencies to parent.
]]
-- Includes
--[[
  Validate and move parent to a wait status (waiting, delayed or prioritized)
  if no pending dependencies.
]]
-- Includes
--[[
  Validate and move parent to a wait status (waiting, delayed or prioritized) if needed.
]]
-- Includes
--[[
  Move parent to a wait status (wait, prioritized or delayed)
]]
-- Includes
--[[
  Function to add job in target list and add marker if needed.
]]
-- Includes
--[[
  Add marker if needed when a job is available.
]]
local function addBaseMarkerIfNeeded(markerKey, isPausedOrMaxed)
  if not isPausedOrMaxed then
    rcall("ZADD", markerKey, 0, "0")
  end  
end
local function addJobInTargetList(targetKey, markerKey, pushCmd, isPausedOrMaxed, jobId)
  rcall(pushCmd, targetKey, jobId)
  addBaseMarkerIfNeeded(markerKey, isPausedOrMaxed)
end
--[[
  Function to add job considering priority.
]]
-- Includes
--[[
  Function to get priority score.
]]
local function getPriorityScore(priority, priorityCounterKey)
  local prioCounter = rcall("INCR", priorityCounterKey)
  return priority * 0x100000000 + prioCounter % 0x100000000
end
local function addJobWithPriority(markerKey, prioritizedKey, priority, jobId, priorityCounterKey,
  isPausedOrMaxed)
  local score = getPriorityScore(priority, priorityCounterKey)
  rcall("ZADD", prioritizedKey, score, jobId)
  addBaseMarkerIfNeeded(markerKey, isPausedOrMaxed)
end
--[[
  Function to check if queue is paused or maxed
  (since an empty list and !EXISTS are not really the same).
]]
local function isQueuePausedOrMaxed(queueMetaKey, activeKey)
  local queueAttributes = rcall("HMGET", queueMetaKey, "paused", "concurrency")
  if queueAttributes[1] then
    return true
  else
    if queueAttributes[2] then
      local activeCount = rcall("LLEN", activeKey)
      return activeCount >= tonumber(queueAttributes[2])
    end
  end
  return false
end
--[[
  Function to check for the meta.paused key to decide if we are paused or not
  (since an empty list and !EXISTS are not really the same).
]]
local function getTargetQueueList(queueMetaKey, activeKey, waitKey, pausedKey)
  local queueAttributes = rcall("HMGET", queueMetaKey, "paused", "concurrency", "max", "duration")
  if queueAttributes[1] then
    return pausedKey, true, queueAttributes[3], queueAttributes[4]
  else
    if queueAttributes[2] then
      local activeCount = rcall("LLEN", activeKey)
      if activeCount >= tonumber(queueAttributes[2]) then
        return waitKey, true, queueAttributes[3], queueAttributes[4]
      else
        return waitKey, false, queueAttributes[3], queueAttributes[4]
      end
    end
  end
  return waitKey, false, queueAttributes[3], queueAttributes[4]
end
local function moveParentToWait(parentQueueKey, parentKey, parentId, timestamp)
    local parentWaitKey = parentQueueKey .. ":wait"
    local parentPausedKey = parentQueueKey .. ":paused"
    local parentActiveKey = parentQueueKey .. ":active"
    local parentMetaKey = parentQueueKey .. ":meta"
    local parentMarkerKey = parentQueueKey .. ":marker"
    local jobAttributes = rcall("HMGET", parentKey, "priority", "delay")
    local priority = tonumber(jobAttributes[1]) or 0
    local delay = tonumber(jobAttributes[2]) or 0
    if delay > 0 then
        local delayedTimestamp = tonumber(timestamp) + delay
        local score = delayedTimestamp * 0x1000
        local parentDelayedKey = parentQueueKey .. ":delayed"
        rcall("ZADD", parentDelayedKey, score, parentId)
        rcall("XADD", parentQueueKey .. ":events", "*", "event", "delayed", "jobId", parentId, "delay",
            delayedTimestamp)
        addDelayMarkerIfNeeded(parentMarkerKey, parentDelayedKey)
    else
        if priority == 0 then
            local parentTarget, isParentPausedOrMaxed = getTargetQueueList(parentMetaKey, parentActiveKey,
                parentWaitKey, parentPausedKey)
            addJobInTargetList(parentTarget, parentMarkerKey, "RPUSH", isParentPausedOrMaxed, parentId)
        else
            local isPausedOrMaxed = isQueuePausedOrMaxed(parentMetaKey, parentActiveKey)
            addJobWithPriority(parentMarkerKey, parentQueueKey .. ":prioritized", priority, parentId,
                parentQueueKey .. ":pc", isPausedOrMaxed)
        end
        rcall("XADD", parentQueueKey .. ":events", "*", "event", "waiting", "jobId", parentId, "prev",
            "waiting-children")
    end
end
local function moveParentToWaitIfNeeded(parentQueueKey, parentKey, parentId, timestamp)
  if rcall("EXISTS", parentKey) == 1 then
    local parentWaitingChildrenKey = parentQueueKey .. ":waiting-children"
    if rcall("ZSCORE", parentWaitingChildrenKey, parentId) then    
      rcall("ZREM", parentWaitingChildrenKey, parentId)
      moveParentToWait(parentQueueKey, parentKey, parentId, timestamp)
    end
  end
end
local function moveParentToWaitIfNoPendingDependencies(parentQueueKey, parentDependenciesKey, parentKey,
  parentId, timestamp)
  local doNotHavePendingDependencies = rcall("SCARD", parentDependenciesKey) == 0
  if doNotHavePendingDependencies then
    moveParentToWaitIfNeeded(parentQueueKey, parentKey, parentId, timestamp)
  end
end
local function updateParentDepsIfNeeded(parentKey, parentQueueKey, parentDependenciesKey,
  parentId, jobIdKey, returnvalue, timestamp )
  local processedSet = parentKey .. ":processed"
  rcall("HSET", processedSet, jobIdKey, returnvalue)
  moveParentToWaitIfNoPendingDependencies(parentQueueKey, parentDependenciesKey, parentKey, parentId, timestamp)
end
local function updateExistingJobsParent(parentKey, parent, parentData,
                                        parentDependenciesKey, completedKey,
                                        jobIdKey, jobId, timestamp)
    if parentKey ~= nil then
        if rcall("ZSCORE", completedKey, jobId) then
            local returnvalue = rcall("HGET", jobIdKey, "returnvalue")
            updateParentDepsIfNeeded(parentKey, parent['queueKey'],
                                     parentDependenciesKey, parent['id'],
                                     jobIdKey, returnvalue, timestamp)
        else
            if parentDependenciesKey ~= nil then
                rcall("SADD", parentDependenciesKey, jobIdKey)
            end
        end
        rcall("HMSET", jobIdKey, "parentKey", parentKey, "parent", parentData)
    end
end
local function handleDuplicatedJob(jobKey, jobId, currentParentKey, currentParent,
  parentData, parentDependenciesKey, completedKey, eventsKey, maxEvents, timestamp)
  local existedParentKey = rcall("HGET", jobKey, "parentKey")
  if not existedParentKey or existedParentKey == currentParentKey then
    updateExistingJobsParent(currentParentKey, currentParent, parentData,
      parentDependenciesKey, completedKey, jobKey,
      jobId, timestamp)
  else
    if currentParentKey ~= nil and currentParentKey ~= existedParentKey
      and (rcall("EXISTS", existedParentKey) == 1) then
      return -7
    end
  end
  rcall("XADD", eventsKey, "MAXLEN", "~", maxEvents, "*", "event",
    "duplicated", "jobId", jobId)
  return jobId .. "" -- convert to string
end
--[[
  Function to store a job
]]
local function storeJob(eventsKey, jobIdKey, jobId, name, data, opts, timestamp,
                        parentKey, parentData, repeatJobKey)
    local jsonOpts = cjson.encode(opts)
    local delay = opts['delay'] or 0
    local priority = opts['priority'] or 0
    local debounceId = opts['de'] and opts['de']['id']
    local optionalValues = {}
    if parentKey ~= nil then
        table.insert(optionalValues, "parentKey")
        table.insert(optionalValues, parentKey)
        table.insert(optionalValues, "parent")
        table.insert(optionalValues, parentData)
    end
    if repeatJobKey then
        table.insert(optionalValues, "rjk")
        table.insert(optionalValues, repeatJobKey)
    end
    if debounceId then
        table.insert(optionalValues, "deid")
        table.insert(optionalValues, debounceId)
    end
    rcall("HMSET", jobIdKey, "name", name, "data", data, "opts", jsonOpts,
          "timestamp", timestamp, "delay", delay, "priority", priority,
          unpack(optionalValues))
    rcall("XADD", eventsKey, "*", "event", "added", "jobId", jobId, "name", name)
    return delay, priority
end
if parentKey ~= nil then
    if rcall("EXISTS", parentKey) ~= 1 then return -5 end
    parentData = cjson.encode(parent)
end
local jobCounter = rcall("INCR", idKey)
local maxEvents = getOrSetMaxEvents(metaKey)
local opts = cmsgpack.unpack(ARGV[3])
local parentDependenciesKey = args[6]
local timestamp = args[4]
if args[2] == "" then
    jobId = jobCounter
    jobIdKey = args[1] .. jobId
else
    jobId = args[2]
    jobIdKey = args[1] .. jobId
    if rcall("EXISTS", jobIdKey) == 1 then
        return handleDuplicatedJob(jobIdKey, jobId, parentKey, parent,
            parentData, parentDependenciesKey, completedKey, eventsKey,
            maxEvents, timestamp)
    end
end
local deduplicationJobId = deduplicateJob(opts['de'], jobId, delayedKey, deduplicationKey,
  eventsKey, maxEvents, args[1], args[3], ARGV[2], opts,
  parentKey, parentData, parentDependenciesKey, repeatJobKey)
if deduplicationJobId then
  return deduplicationJobId
end
local delay, priority = storeJob(eventsKey, jobIdKey, jobId, args[3], ARGV[2],
    opts, timestamp, parentKey, parentData, repeatJobKey)
addDelayedJob(jobId, delayedKey, eventsKey, timestamp, maxEvents, KEYS[1], delay)
-- Check if this job is a child of another job, if so add it to the parents dependencies
if parentDependenciesKey ~= nil then
    rcall("SADD", parentDependenciesKey, jobIdKey)
end
return jobId .. "" -- convert to string
`,keys:6};e.s(["addDelayedJob",0,tD],728936),e.i(728936);let tO={name:"addJobScheduler",content:`--[[
  Adds a job scheduler, i.e. a job factory that creates jobs based on a given schedule (repeat options).
    Input:
      KEYS[1]  'repeat' key
      KEYS[2]  'delayed' key
      KEYS[3]  'wait' key
      KEYS[4]  'paused' key
      KEYS[5]  'meta' key
      KEYS[6]  'prioritized' key
      KEYS[7]  'marker' key
      KEYS[8]  'id' key
      KEYS[9]  'events' key
      KEYS[10] 'pc' priority counter
      KEYS[11] 'active' key
      ARGV[1] next milliseconds
      ARGV[2] msgpacked options
            [1]  name
            [2]  tz?
            [3]  pattern?
            [4]  endDate?
            [5]  every?
      ARGV[3] jobs scheduler id
      ARGV[4] Json stringified template data
      ARGV[5] mspacked template opts
      ARGV[6] msgpacked delayed opts
      ARGV[7] timestamp
      ARGV[8] prefix key
      ARGV[9] producer key
      Output:
        repeatableKey  - OK
]] local rcall = redis.call
local repeatKey = KEYS[1]
local delayedKey = KEYS[2]
local waitKey = KEYS[3]
local pausedKey = KEYS[4]
local metaKey = KEYS[5]
local prioritizedKey = KEYS[6]
local eventsKey = KEYS[9]
local nextMillis = ARGV[1]
local jobSchedulerId = ARGV[3]
local templateOpts = cmsgpack.unpack(ARGV[5])
local now = tonumber(ARGV[7])
local prefixKey = ARGV[8]
local jobOpts = cmsgpack.unpack(ARGV[6])
-- Includes
--[[
  Add delay marker if needed.
]]
-- Includes
--[[
  Shared helper to store a job and enqueue it into the appropriate list/set.
  Handles delayed, prioritized, and standard (LIFO/FIFO) jobs.
  Emits the appropriate event after enqueuing ("delayed" or "waiting").
  Returns delay, priority from storeJob.
]]
-- Includes
--[[
  Adds a delayed job to the queue by doing the following:
    - Creates a new job key with the job data.
    - adds to delayed zset.
    - Emits a global event 'delayed' if the job is delayed.
]]
-- Includes
--[[
  Add delay marker if needed.
]]
-- Includes
--[[
  Function to return the next delayed job timestamp.
]]
local function getNextDelayedTimestamp(delayedKey)
  local result = rcall("ZRANGE", delayedKey, 0, 0, "WITHSCORES")
  if #result then
    local nextTimestamp = tonumber(result[2])
    if nextTimestamp ~= nil then
      return nextTimestamp / 0x1000
    end
  end
end
local function addDelayMarkerIfNeeded(markerKey, delayedKey)
  local nextTimestamp = getNextDelayedTimestamp(delayedKey)
  if nextTimestamp ~= nil then
    -- Replace the score of the marker with the newest known
    -- next timestamp.
    rcall("ZADD", markerKey, nextTimestamp, "1")
  end
end
--[[
  Bake in the job id first 12 bits into the timestamp
  to guarantee correct execution order of delayed jobs
  (up to 4096 jobs per given timestamp or 4096 jobs apart per timestamp)
  WARNING: Jobs that are so far apart that they wrap around will cause FIFO to fail
]]
local function getDelayedScore(delayedKey, timestamp, delay)
  local delayedTimestamp = (delay > 0 and (tonumber(timestamp) + delay)) or tonumber(timestamp)
  local minScore = delayedTimestamp * 0x1000
  local maxScore = (delayedTimestamp + 1 ) * 0x1000 - 1
  local result = rcall("ZREVRANGEBYSCORE", delayedKey, maxScore,
    minScore, "WITHSCORES","LIMIT", 0, 1)
  if #result then
    local currentMaxScore = tonumber(result[2])
    if currentMaxScore ~= nil then
      if currentMaxScore >= maxScore then
        return maxScore, delayedTimestamp
      else
        return currentMaxScore + 1, delayedTimestamp
      end
    end
  end
  return minScore, delayedTimestamp
end
local function addDelayedJob(jobId, delayedKey, eventsKey, timestamp,
  maxEvents, markerKey, delay)
  local score, delayedTimestamp = getDelayedScore(delayedKey, timestamp, tonumber(delay))
  rcall("ZADD", delayedKey, score, jobId)
  rcall("XADD", eventsKey, "MAXLEN", "~", maxEvents, "*", "event", "delayed",
    "jobId", jobId, "delay", delayedTimestamp)
  -- mark that a delayed job is available
  addDelayMarkerIfNeeded(markerKey, delayedKey)
end
--[[
  Function to add job in target list and add marker if needed.
]]
-- Includes
--[[
  Add marker if needed when a job is available.
]]
local function addBaseMarkerIfNeeded(markerKey, isPausedOrMaxed)
  if not isPausedOrMaxed then
    rcall("ZADD", markerKey, 0, "0")
  end  
end
local function addJobInTargetList(targetKey, markerKey, pushCmd, isPausedOrMaxed, jobId)
  rcall(pushCmd, targetKey, jobId)
  addBaseMarkerIfNeeded(markerKey, isPausedOrMaxed)
end
--[[
  Function to add job considering priority.
]]
-- Includes
--[[
  Function to get priority score.
]]
local function getPriorityScore(priority, priorityCounterKey)
  local prioCounter = rcall("INCR", priorityCounterKey)
  return priority * 0x100000000 + prioCounter % 0x100000000
end
local function addJobWithPriority(markerKey, prioritizedKey, priority, jobId, priorityCounterKey,
  isPausedOrMaxed)
  local score = getPriorityScore(priority, priorityCounterKey)
  rcall("ZADD", prioritizedKey, score, jobId)
  addBaseMarkerIfNeeded(markerKey, isPausedOrMaxed)
end
--[[
  Function to check for the meta.paused key to decide if we are paused or not
  (since an empty list and !EXISTS are not really the same).
]]
local function getTargetQueueList(queueMetaKey, activeKey, waitKey, pausedKey)
  local queueAttributes = rcall("HMGET", queueMetaKey, "paused", "concurrency", "max", "duration")
  if queueAttributes[1] then
    return pausedKey, true, queueAttributes[3], queueAttributes[4]
  else
    if queueAttributes[2] then
      local activeCount = rcall("LLEN", activeKey)
      if activeCount >= tonumber(queueAttributes[2]) then
        return waitKey, true, queueAttributes[3], queueAttributes[4]
      else
        return waitKey, false, queueAttributes[3], queueAttributes[4]
      end
    end
  end
  return waitKey, false, queueAttributes[3], queueAttributes[4]
end
--[[
  Function to store a job
]]
local function storeJob(eventsKey, jobIdKey, jobId, name, data, opts, timestamp,
                        parentKey, parentData, repeatJobKey)
    local jsonOpts = cjson.encode(opts)
    local delay = opts['delay'] or 0
    local priority = opts['priority'] or 0
    local debounceId = opts['de'] and opts['de']['id']
    local optionalValues = {}
    if parentKey ~= nil then
        table.insert(optionalValues, "parentKey")
        table.insert(optionalValues, parentKey)
        table.insert(optionalValues, "parent")
        table.insert(optionalValues, parentData)
    end
    if repeatJobKey then
        table.insert(optionalValues, "rjk")
        table.insert(optionalValues, repeatJobKey)
    end
    if debounceId then
        table.insert(optionalValues, "deid")
        table.insert(optionalValues, debounceId)
    end
    rcall("HMSET", jobIdKey, "name", name, "data", data, "opts", jsonOpts,
          "timestamp", timestamp, "delay", delay, "priority", priority,
          unpack(optionalValues))
    rcall("XADD", eventsKey, "*", "event", "added", "jobId", jobId, "name", name)
    return delay, priority
end
local function storeAndEnqueueJob(eventsKey, jobIdKey, jobId, name, data, opts,
    timestamp, parentKey, parentData, repeatJobKey, maxEvents,
    waitKey, pausedKey, activeKey, metaKey, prioritizedKey,
    priorityCounterKey, delayedKey, markerKey)
  local delay, priority = storeJob(eventsKey, jobIdKey, jobId, name, data,
      opts, timestamp, parentKey, parentData, repeatJobKey)
  if delay ~= 0 and delayedKey then
    addDelayedJob(jobId, delayedKey, eventsKey, timestamp, maxEvents, markerKey, delay)
  else
    local target, isPausedOrMaxed = getTargetQueueList(metaKey, activeKey, waitKey, pausedKey)
    if priority > 0 then
      addJobWithPriority(markerKey, prioritizedKey, priority, jobId,
          priorityCounterKey, isPausedOrMaxed)
    else
      local pushCmd = opts['lifo'] and 'RPUSH' or 'LPUSH'
      addJobInTargetList(target, markerKey, pushCmd, isPausedOrMaxed, jobId)
    end
    rcall("XADD", eventsKey, "MAXLEN", "~", maxEvents, "*", "event", "waiting",
        "jobId", jobId)
  end
  return delay, priority
end
local function addJobFromScheduler(jobKey, jobId, opts, waitKey, pausedKey, activeKey, metaKey, 
  prioritizedKey, priorityCounter, delayedKey, markerKey, eventsKey, name, maxEvents, timestamp,
  data, jobSchedulerId, repeatDelay)
  opts['delay'] = repeatDelay
  opts['jobId'] = jobId
  storeAndEnqueueJob(eventsKey, jobKey, jobId, name, data, opts,
      timestamp, nil, nil, jobSchedulerId, maxEvents,
      waitKey, pausedKey, activeKey, metaKey, prioritizedKey,
      priorityCounter, delayedKey, markerKey)
end
--[[
  Function to get max events value or set by default 10000.
]]
local function getOrSetMaxEvents(metaKey)
  local maxEvents = rcall("HGET", metaKey, "opts.maxLenEvents")
  if not maxEvents then
    maxEvents = 10000
    rcall("HSET", metaKey, "opts.maxLenEvents", maxEvents)
  end
  return maxEvents
end
--[[
  Function to check for the meta.paused key to decide if we are paused or not
  (since an empty list and !EXISTS are not really the same).
]]
local function isQueuePaused(queueMetaKey)
  return rcall("HEXISTS", queueMetaKey, "paused") == 1
end
--[[
  Function to remove job.
]]
-- Includes
--[[
  Function to remove deduplication key if needed
  when a job is being removed.
]]
local function removeDeduplicationKeyIfNeededOnRemoval(prefixKey,
  jobId, deduplicationId)
  if deduplicationId then
    local deduplicationKey = prefixKey .. "de:" .. deduplicationId
    local currentJobId = rcall('GET', deduplicationKey)
    if currentJobId and currentJobId == jobId then
      rcall("DEL", deduplicationKey)
      -- Also clean up any pending dedup-next data for this dedup ID
      rcall("DEL", prefixKey .. "dn:" .. deduplicationId)
      return 1
    end
  end
end
--[[
  Function to remove job keys.
]]
local function removeJobKeys(jobKey)
  return rcall("DEL", jobKey, jobKey .. ':logs', jobKey .. ':dependencies',
    jobKey .. ':processed', jobKey .. ':failed', jobKey .. ':unsuccessful')
end
--[[
  Check if this job has a parent. If so we will just remove it from
  the parent child list, but if it is the last child we should move the parent to "wait/paused"
  which requires code from "moveToFinished"
]]
-- Includes
--[[
  Functions to destructure job key.
  Just a bit of warning, these functions may be a bit slow and affect performance significantly.
]]
local getJobIdFromKey = function (jobKey)
  return string.match(jobKey, ".*:(.*)")
end
local getJobKeyPrefix = function (jobKey, jobId)
  return string.sub(jobKey, 0, #jobKey - #jobId)
end
local function _moveParentToWait(parentPrefix, parentId, emitEvent)
  local parentTarget, isPausedOrMaxed = getTargetQueueList(parentPrefix .. "meta", parentPrefix .. "active",
    parentPrefix .. "wait", parentPrefix .. "paused")
  addJobInTargetList(parentTarget, parentPrefix .. "marker", "RPUSH", isPausedOrMaxed, parentId)
  if emitEvent then
    local parentEventStream = parentPrefix .. "events"
    rcall("XADD", parentEventStream, "*", "event", "waiting", "jobId", parentId, "prev", "waiting-children")
  end
end
local function removeParentDependencyKey(jobKey, hard, parentKey, baseKey, debounceId)
  if parentKey then
    local parentDependenciesKey = parentKey .. ":dependencies"
    local result = rcall("SREM", parentDependenciesKey, jobKey)
    if result > 0 then
      local pendingDependencies = rcall("SCARD", parentDependenciesKey)
      if pendingDependencies == 0 then
        local parentId = getJobIdFromKey(parentKey)
        local parentPrefix = getJobKeyPrefix(parentKey, parentId)
        local numRemovedElements = rcall("ZREM", parentPrefix .. "waiting-children", parentId)
        if numRemovedElements == 1 then
          if hard then -- remove parent in same queue
            if parentPrefix == baseKey then
              removeParentDependencyKey(parentKey, hard, nil, baseKey, nil)
              removeJobKeys(parentKey)
              if debounceId then
                rcall("DEL", parentPrefix .. "de:" .. debounceId)
              end
            else
              _moveParentToWait(parentPrefix, parentId)
            end
          else
            _moveParentToWait(parentPrefix, parentId, true)
          end
        end
      end
      return true
    end
  else
    local parentAttributes = rcall("HMGET", jobKey, "parentKey", "deid")
    local missedParentKey = parentAttributes[1]
    if( (type(missedParentKey) == "string") and missedParentKey ~= ""
      and (rcall("EXISTS", missedParentKey) == 1)) then
      local parentDependenciesKey = missedParentKey .. ":dependencies"
      local result = rcall("SREM", parentDependenciesKey, jobKey)
      if result > 0 then
        local pendingDependencies = rcall("SCARD", parentDependenciesKey)
        if pendingDependencies == 0 then
          local parentId = getJobIdFromKey(missedParentKey)
          local parentPrefix = getJobKeyPrefix(missedParentKey, parentId)
          local numRemovedElements = rcall("ZREM", parentPrefix .. "waiting-children", parentId)
          if numRemovedElements == 1 then
            if hard then
              if parentPrefix == baseKey then
                removeParentDependencyKey(missedParentKey, hard, nil, baseKey, nil)
                removeJobKeys(missedParentKey)
                if parentAttributes[2] then
                  rcall("DEL", parentPrefix .. "de:" .. parentAttributes[2])
                end
              else
                _moveParentToWait(parentPrefix, parentId)
              end
            else
              _moveParentToWait(parentPrefix, parentId, true)
            end
          end
        end
        return true
      end
    end
  end
  return false
end
local function removeJob(jobId, hard, baseKey, shouldRemoveDeduplicationKey)
  local jobKey = baseKey .. jobId
  removeParentDependencyKey(jobKey, hard, nil, baseKey)
  if shouldRemoveDeduplicationKey then
    local deduplicationId = rcall("HGET", jobKey, "deid")
    removeDeduplicationKeyIfNeededOnRemoval(baseKey, jobId, deduplicationId)
  end
  removeJobKeys(jobKey)
end
--[[
  Function to store a job scheduler
]]
local function storeJobScheduler(schedulerId, schedulerKey, repeatKey, nextMillis, opts,
  templateData, templateOpts)
  rcall("ZADD", repeatKey, nextMillis, schedulerId)
  local optionalValues = {}
  if opts['tz'] then
    table.insert(optionalValues, "tz")
    table.insert(optionalValues, opts['tz'])
  end
  if opts['limit'] then
    table.insert(optionalValues, "limit")
    table.insert(optionalValues, opts['limit'])
  end
  if opts['pattern'] then
    table.insert(optionalValues, "pattern")
    table.insert(optionalValues, opts['pattern'])
  end
  if opts['startDate'] then
    table.insert(optionalValues, "startDate")
    table.insert(optionalValues, opts['startDate'])
  end
  if opts['endDate'] then
    table.insert(optionalValues, "endDate")
    table.insert(optionalValues, opts['endDate'])
  end
  if opts['every'] then
    table.insert(optionalValues, "every")
    table.insert(optionalValues, opts['every'])
  end
  if opts['offset'] then
    table.insert(optionalValues, "offset")
    table.insert(optionalValues, opts['offset'])
  else
    local offset = rcall("HGET", schedulerKey, "offset")
    if offset then
      table.insert(optionalValues, "offset")
      table.insert(optionalValues, tonumber(offset))
    end
  end
  local jsonTemplateOpts = cjson.encode(templateOpts)
  if jsonTemplateOpts and jsonTemplateOpts ~= '{}' then
    table.insert(optionalValues, "opts")
    table.insert(optionalValues, jsonTemplateOpts)
  end
  if templateData and templateData ~= '{}' then
    table.insert(optionalValues, "data")
    table.insert(optionalValues, templateData)
  end
  table.insert(optionalValues, "ic")
  table.insert(optionalValues, rcall("HGET", schedulerKey, "ic") or 1)
  rcall("DEL", schedulerKey) -- remove all attributes and then re-insert new ones
  rcall("HMSET", schedulerKey, "name", opts['name'], unpack(optionalValues))
end
local function getJobSchedulerEveryNextMillis(prevMillis, every, now, offset, startDate)
    local nextMillis
    if not prevMillis then
        if startDate then
            -- Assuming startDate is passed as milliseconds from JavaScript
            nextMillis = tonumber(startDate)
            nextMillis = nextMillis > now and nextMillis or now
        else
            nextMillis = now
            -- For the first iteration with no startDate and an explicit
            -- offset, align nextMillis to the next offset slot strictly
            -- after now. Without this the user-supplied offset is
            -- recorded but ignored, and the first job fires at now
            -- instead of the next aligned timestamp (issue #3705).
            if offset and offset > 0 then
                local aligned = math.floor(nextMillis / every) * every + offset
                if aligned <= nextMillis then
                    aligned = aligned + every
                end
                nextMillis = aligned
            end
        end
    else
        nextMillis = prevMillis + every
        -- check if we may have missed some iterations
        if nextMillis < now then
            nextMillis = math.floor(now / every) * every + every + (offset or 0)
        end
    end
    if not offset or offset == 0 then
        local timeSlot = math.floor(nextMillis / every) * every;
        offset = nextMillis - timeSlot;
    end
    -- Return a tuple nextMillis, offset
    return math.floor(nextMillis), math.floor(offset)
end
-- If we are overriding a repeatable job we must delete the delayed job for
-- the next iteration.
local schedulerKey = repeatKey .. ":" .. jobSchedulerId
local maxEvents = getOrSetMaxEvents(metaKey)
local templateData = ARGV[4]
local prevMillis = rcall("ZSCORE", repeatKey, jobSchedulerId)
if prevMillis then
    prevMillis = tonumber(prevMillis)
end
local schedulerOpts = cmsgpack.unpack(ARGV[2])
local every = schedulerOpts['every']
-- For backwards compatibility we also check the offset from the job itself.
-- could be removed in future major versions.
local jobOffset = jobOpts['repeat'] and jobOpts['repeat']['offset'] or 0
local offset = schedulerOpts['offset'] or jobOffset or 0
local newOffset = offset
local updatedEvery = false
if every then
    -- if we changed the 'every' value we need to reset millis to nil
    local millis = prevMillis
    if prevMillis then
        local prevEvery = tonumber(rcall("HGET", schedulerKey, "every"))
        if prevEvery ~= every then
            millis = nil
            updatedEvery = true
        end
    end
    local startDate = schedulerOpts['startDate']
    nextMillis, newOffset = getJobSchedulerEveryNextMillis(millis, every, now, offset, startDate)
end
local function removeJobFromScheduler(prefixKey, delayedKey, prioritizedKey, waitKey, pausedKey, jobId, metaKey,
    eventsKey)
    if rcall("ZSCORE", delayedKey, jobId) then
        removeJob(jobId, true, prefixKey, true --[[remove debounce key]] )
        rcall("ZREM", delayedKey, jobId)
        return true
    elseif rcall("ZSCORE", prioritizedKey, jobId) then
        removeJob(jobId, true, prefixKey, true --[[remove debounce key]] )
        rcall("ZREM", prioritizedKey, jobId)
        return true
    else
        local pausedOrWaitKey = waitKey
        if isQueuePaused(metaKey) then
            pausedOrWaitKey = pausedKey
        end
        if rcall("LREM", pausedOrWaitKey, 1, jobId) > 0 then
            removeJob(jobId, true, prefixKey, true --[[remove debounce key]] )
            return true
        end
    end
    return false
end
local removedPrevJob = false
if prevMillis then
    local currentJobId = "repeat:" .. jobSchedulerId .. ":" .. prevMillis
    local currentJobKey = schedulerKey .. ":" .. prevMillis
    -- In theory it should always exist the currentJobKey if there is a prevMillis unless something has
    -- gone really wrong.
    if rcall("EXISTS", currentJobKey) == 1 then
        removedPrevJob = removeJobFromScheduler(prefixKey, delayedKey, prioritizedKey, waitKey, pausedKey, currentJobId,
            metaKey, eventsKey)
    end
end
if removedPrevJob then
    -- The jobs has been removed and we want to replace it, so lets use the same millis.
    if every and not updatedEvery then
        nextMillis = prevMillis
    end
else
    -- Special case where no job was removed, and we need to add the next iteration.
    schedulerOpts['offset'] = newOffset
end
-- Check for job ID collision with existing jobs (in any state)
local jobId = "repeat:" .. jobSchedulerId .. ":" .. nextMillis
local jobKey = prefixKey .. jobId
-- If there's already a job with this ID, in a state 
-- that is not updatable (active, completed, failed) we must 
-- handle the collision
local hasCollision = false
if rcall("EXISTS", jobKey) == 1 then
    if every then
        -- For 'every' case: try next time slot to avoid collision
        local nextSlotMillis = nextMillis + every
        local nextSlotJobId = "repeat:" .. jobSchedulerId .. ":" .. nextSlotMillis
        local nextSlotJobKey = prefixKey .. nextSlotJobId
        if rcall("EXISTS", nextSlotJobKey) == 0 then
            -- Next slot is free, use it
            nextMillis = nextSlotMillis
            jobId = nextSlotJobId
        else
            -- Next slot also has a job, return error code
            return -11 -- SchedulerJobSlotsBusy
        end
    else
        hasCollision = true
    end
end
local delay = nextMillis - now
-- Fast Clamp delay to minimum of 0
if delay < 0 then
    delay = 0
end
local nextJobKey = schedulerKey .. ":" .. nextMillis
if not hasCollision or removedPrevJob then
    -- jobId already calculated above during collision check
    storeJobScheduler(jobSchedulerId, schedulerKey, repeatKey, nextMillis, schedulerOpts, templateData, templateOpts)
    rcall("INCR", KEYS[8])
    addJobFromScheduler(nextJobKey, jobId, jobOpts, waitKey, pausedKey, KEYS[11], metaKey, prioritizedKey, KEYS[10],
        delayedKey, KEYS[7], eventsKey, schedulerOpts['name'], maxEvents, now, templateData, jobSchedulerId, delay)
elseif hasCollision then
    -- For 'pattern' case: return error code
    return -10 -- SchedulerJobIdCollision
end
if ARGV[9] ~= "" then
    rcall("HSET", ARGV[9], "nrjid", jobId)
end
return {jobId .. "", delay}
`,keys:11};e.s(["addJobScheduler",0,tO],827017),e.i(827017);let tR={name:"addLog",content:`--[[
  Add job log
  Input:
    KEYS[1] job id key
    KEYS[2] job logs key
    ARGV[1] id
    ARGV[2] log
    ARGV[3] keepLogs
  Output:
    -1 - Missing job.
]]
local rcall = redis.call
if rcall("EXISTS", KEYS[1]) == 1 then -- // Make sure job exists
  local logCount = rcall("RPUSH", KEYS[2], ARGV[2])
  if ARGV[3] ~= '' then
    local keepLogs = tonumber(ARGV[3])
    rcall("LTRIM", KEYS[2], -keepLogs, -1)
    return math.min(keepLogs, logCount)
  end
  return logCount
else
  return -1
end
`,keys:2};e.s(["addLog",0,tR],383288),e.i(383288);let tP={name:"addParentJob",content:`--[[
  Adds a parent job to the queue by doing the following:
    - Increases the job counter if needed.
    - Creates a new job key with the job data.
    - adds the job to the waiting-children zset
    Input:
      KEYS[1] 'meta'
      KEYS[2] 'id'
      KEYS[3] 'delayed'
      KEYS[4] 'waiting-children'
      KEYS[5] 'completed'
      KEYS[6] events stream key
      ARGV[1] msgpacked arguments array
            [1]  key prefix,
            [2]  custom id (will not generate one automatically)
            [3]  name
            [4]  timestamp
            [5]  parentKey?
            [6]  parent dependencies key.
            [7]  parent? {id, queueKey}
            [8]  repeat job key
            [9] deduplication key
      ARGV[2] Json stringified job data
      ARGV[3] msgpacked options
      Output:
        jobId  - OK
        -5     - Missing parent key
]]
local metaKey = KEYS[1]
local idKey = KEYS[2]
local delayedKey = KEYS[3]
local completedKey = KEYS[5]
local eventsKey = KEYS[6]
local jobId
local jobIdKey
local rcall = redis.call
local args = cmsgpack.unpack(ARGV[1])
local data = ARGV[2]
local opts = cmsgpack.unpack(ARGV[3])
local parentKey = args[5]
local parent = args[7]
local repeatJobKey = args[8]
local deduplicationKey = args[9]
local parentData
-- Includes
--[[
  Function to deduplicate a job.
]]
--[[
  Function to set the deduplication key for a job.
  Uses TTL from deduplication opts if provided.
]]
local function setDeduplicationKey(deduplicationKey, jobId, deduplicationOpts)
    local ttl = deduplicationOpts and deduplicationOpts['ttl']
    if ttl and ttl > 0 then
        rcall('SET', deduplicationKey, jobId, 'PX', ttl)
    else
        rcall('SET', deduplicationKey, jobId)
    end
end
--[[
  Function to store a deduplicated next job if the existing job is active
  and keepLastIfActive is set. When the active job finishes, the stored
  proto-job is used to create a real job in the queue.
  Returns true if the proto-job was stored, false otherwise.
]]
--[[
  Function to check if an item belongs to a list.
]]
local function checkItemInList(list, item)
  for _, v in pairs(list) do
    if v == item then
      return 1
    end
  end
  return nil
end
local function storeDeduplicatedNextJob(deduplicationOpts, currentDebounceJobId, prefix,
    deduplicationId, jobName, jobData, fullOpts, eventsKey, maxEvents, jobId,
    parentKey, parentData, parentDependenciesKey, repeatJobKey)
    if deduplicationOpts['keepLastIfActive'] and currentDebounceJobId then
        local activeKey = prefix .. "active"
        local activeItems = rcall('LRANGE', activeKey, 0, -1)
        if checkItemInList(activeItems, currentDebounceJobId) then
            local deduplicationNextKey = prefix .. "dn:" .. deduplicationId
            local fields = {'name', jobName, 'data', jobData, 'opts', cjson.encode(fullOpts),
                'jid', jobId}
            if parentKey then
                fields[#fields+1] = 'pk'
                fields[#fields+1] = parentKey
            end
            if parentData then
                fields[#fields+1] = 'pd'
                fields[#fields+1] = parentData
            end
            if parentDependenciesKey then
                fields[#fields+1] = 'pdk'
                fields[#fields+1] = parentDependenciesKey
            end
            if repeatJobKey then
                fields[#fields+1] = 'rjk'
                fields[#fields+1] = repeatJobKey
            end
            rcall('DEL', deduplicationNextKey)
            rcall('HSET', deduplicationNextKey, unpack(fields))
            -- Ensure the dedup key does not expire while the job is active,
            -- so subsequent adds always hit the dedup path and never bypass
            -- the active-check because of a TTL expiry.
            local deduplicationKey = prefix .. "de:" .. deduplicationId
            rcall('PERSIST', deduplicationKey)
            -- TODO remove debounced event in next breaking change
            rcall("XADD", eventsKey, "MAXLEN", "~", maxEvents, "*", "event", "debounced", "jobId",
                currentDebounceJobId, "debounceId", deduplicationId)
            rcall("XADD", eventsKey, "MAXLEN", "~", maxEvents, "*", "event", "deduplicated", "jobId",
                currentDebounceJobId, "deduplicationId", deduplicationId, "deduplicatedJobId", jobId)
            return true
        end
    end
    return false
end
local function deduplicateJobWithoutReplace(deduplicationId, deduplicationOpts, jobId, deduplicationKey,
    eventsKey, maxEvents, prefix, jobName, jobData, fullOpts,
    parentKey, parentData, parentDependenciesKey, repeatJobKey)
    local ttl = deduplicationOpts['ttl']
    local deduplicationKeyExists
    if ttl and ttl > 0 then
        if deduplicationOpts['extend'] then
            local currentDebounceJobId = rcall('GET', deduplicationKey)
            if currentDebounceJobId then
                if storeDeduplicatedNextJob(deduplicationOpts, currentDebounceJobId, prefix,
                    deduplicationId, jobName, jobData, fullOpts, eventsKey, maxEvents, jobId,
                    parentKey, parentData, parentDependenciesKey, repeatJobKey) then
                    return currentDebounceJobId
                end
                if deduplicationOpts['keepLastIfActive'] then
                    rcall('SET', deduplicationKey, currentDebounceJobId)
                else
                    setDeduplicationKey(deduplicationKey, currentDebounceJobId, deduplicationOpts)
                end
                rcall("XADD", eventsKey, "MAXLEN", "~", maxEvents, "*", "event", "debounced",
                    "jobId", currentDebounceJobId, "debounceId", deduplicationId)
                rcall("XADD", eventsKey, "MAXLEN", "~", maxEvents, "*", "event", "deduplicated", "jobId",
                    currentDebounceJobId, "deduplicationId", deduplicationId, "deduplicatedJobId", jobId)
                return currentDebounceJobId
            else
                if deduplicationOpts['keepLastIfActive'] then
                    rcall('SET', deduplicationKey, jobId)
                else
                    setDeduplicationKey(deduplicationKey, jobId, deduplicationOpts)
                end
                return
            end
        else
            if deduplicationOpts['keepLastIfActive'] then
                deduplicationKeyExists = not rcall('SET', deduplicationKey, jobId, 'NX')
            else
                deduplicationKeyExists = not rcall('SET', deduplicationKey, jobId, 'PX', ttl, 'NX')
            end
        end
    else
        deduplicationKeyExists = not rcall('SET', deduplicationKey, jobId, 'NX')
    end
    if deduplicationKeyExists then
        local currentDebounceJobId = rcall('GET', deduplicationKey)
        if storeDeduplicatedNextJob(deduplicationOpts, currentDebounceJobId, prefix,
            deduplicationId, jobName, jobData, fullOpts, eventsKey, maxEvents, jobId,
            parentKey, parentData, parentDependenciesKey, repeatJobKey) then
            return currentDebounceJobId
        end
        -- TODO remove debounced event in next breaking change
        rcall("XADD", eventsKey, "MAXLEN", "~", maxEvents, "*", "event", "debounced", "jobId",
            currentDebounceJobId, "debounceId", deduplicationId)
        rcall("XADD", eventsKey, "MAXLEN", "~", maxEvents, "*", "event", "deduplicated", "jobId",
            currentDebounceJobId, "deduplicationId", deduplicationId, "deduplicatedJobId", jobId)
        return currentDebounceJobId
    end
end
--[[
  Function to get max events value or set by default 10000.
]]
local function getOrSetMaxEvents(metaKey)
  local maxEvents = rcall("HGET", metaKey, "opts.maxLenEvents")
  if not maxEvents then
    maxEvents = 10000
    rcall("HSET", metaKey, "opts.maxLenEvents", maxEvents)
  end
  return maxEvents
end
--[[
  Function to handle the case when job is duplicated.
]]
-- Includes
--[[
    This function is used to update the parent's dependencies if the job
    is already completed and about to be ignored. The parent must get its
    dependencies updated to avoid the parent job being stuck forever in 
    the waiting-children state.
]]
-- Includes
--[[
  Validate and move or add dependencies to parent.
]]
-- Includes
--[[
  Validate and move parent to a wait status (waiting, delayed or prioritized)
  if no pending dependencies.
]]
-- Includes
--[[
  Validate and move parent to a wait status (waiting, delayed or prioritized) if needed.
]]
-- Includes
--[[
  Move parent to a wait status (wait, prioritized or delayed)
]]
-- Includes
--[[
  Add delay marker if needed.
]]
-- Includes
--[[
  Function to return the next delayed job timestamp.
]]
local function getNextDelayedTimestamp(delayedKey)
  local result = rcall("ZRANGE", delayedKey, 0, 0, "WITHSCORES")
  if #result then
    local nextTimestamp = tonumber(result[2])
    if nextTimestamp ~= nil then
      return nextTimestamp / 0x1000
    end
  end
end
local function addDelayMarkerIfNeeded(markerKey, delayedKey)
  local nextTimestamp = getNextDelayedTimestamp(delayedKey)
  if nextTimestamp ~= nil then
    -- Replace the score of the marker with the newest known
    -- next timestamp.
    rcall("ZADD", markerKey, nextTimestamp, "1")
  end
end
--[[
  Function to add job in target list and add marker if needed.
]]
-- Includes
--[[
  Add marker if needed when a job is available.
]]
local function addBaseMarkerIfNeeded(markerKey, isPausedOrMaxed)
  if not isPausedOrMaxed then
    rcall("ZADD", markerKey, 0, "0")
  end  
end
local function addJobInTargetList(targetKey, markerKey, pushCmd, isPausedOrMaxed, jobId)
  rcall(pushCmd, targetKey, jobId)
  addBaseMarkerIfNeeded(markerKey, isPausedOrMaxed)
end
--[[
  Function to add job considering priority.
]]
-- Includes
--[[
  Function to get priority score.
]]
local function getPriorityScore(priority, priorityCounterKey)
  local prioCounter = rcall("INCR", priorityCounterKey)
  return priority * 0x100000000 + prioCounter % 0x100000000
end
local function addJobWithPriority(markerKey, prioritizedKey, priority, jobId, priorityCounterKey,
  isPausedOrMaxed)
  local score = getPriorityScore(priority, priorityCounterKey)
  rcall("ZADD", prioritizedKey, score, jobId)
  addBaseMarkerIfNeeded(markerKey, isPausedOrMaxed)
end
--[[
  Function to check if queue is paused or maxed
  (since an empty list and !EXISTS are not really the same).
]]
local function isQueuePausedOrMaxed(queueMetaKey, activeKey)
  local queueAttributes = rcall("HMGET", queueMetaKey, "paused", "concurrency")
  if queueAttributes[1] then
    return true
  else
    if queueAttributes[2] then
      local activeCount = rcall("LLEN", activeKey)
      return activeCount >= tonumber(queueAttributes[2])
    end
  end
  return false
end
--[[
  Function to check for the meta.paused key to decide if we are paused or not
  (since an empty list and !EXISTS are not really the same).
]]
local function getTargetQueueList(queueMetaKey, activeKey, waitKey, pausedKey)
  local queueAttributes = rcall("HMGET", queueMetaKey, "paused", "concurrency", "max", "duration")
  if queueAttributes[1] then
    return pausedKey, true, queueAttributes[3], queueAttributes[4]
  else
    if queueAttributes[2] then
      local activeCount = rcall("LLEN", activeKey)
      if activeCount >= tonumber(queueAttributes[2]) then
        return waitKey, true, queueAttributes[3], queueAttributes[4]
      else
        return waitKey, false, queueAttributes[3], queueAttributes[4]
      end
    end
  end
  return waitKey, false, queueAttributes[3], queueAttributes[4]
end
local function moveParentToWait(parentQueueKey, parentKey, parentId, timestamp)
    local parentWaitKey = parentQueueKey .. ":wait"
    local parentPausedKey = parentQueueKey .. ":paused"
    local parentActiveKey = parentQueueKey .. ":active"
    local parentMetaKey = parentQueueKey .. ":meta"
    local parentMarkerKey = parentQueueKey .. ":marker"
    local jobAttributes = rcall("HMGET", parentKey, "priority", "delay")
    local priority = tonumber(jobAttributes[1]) or 0
    local delay = tonumber(jobAttributes[2]) or 0
    if delay > 0 then
        local delayedTimestamp = tonumber(timestamp) + delay
        local score = delayedTimestamp * 0x1000
        local parentDelayedKey = parentQueueKey .. ":delayed"
        rcall("ZADD", parentDelayedKey, score, parentId)
        rcall("XADD", parentQueueKey .. ":events", "*", "event", "delayed", "jobId", parentId, "delay",
            delayedTimestamp)
        addDelayMarkerIfNeeded(parentMarkerKey, parentDelayedKey)
    else
        if priority == 0 then
            local parentTarget, isParentPausedOrMaxed = getTargetQueueList(parentMetaKey, parentActiveKey,
                parentWaitKey, parentPausedKey)
            addJobInTargetList(parentTarget, parentMarkerKey, "RPUSH", isParentPausedOrMaxed, parentId)
        else
            local isPausedOrMaxed = isQueuePausedOrMaxed(parentMetaKey, parentActiveKey)
            addJobWithPriority(parentMarkerKey, parentQueueKey .. ":prioritized", priority, parentId,
                parentQueueKey .. ":pc", isPausedOrMaxed)
        end
        rcall("XADD", parentQueueKey .. ":events", "*", "event", "waiting", "jobId", parentId, "prev",
            "waiting-children")
    end
end
local function moveParentToWaitIfNeeded(parentQueueKey, parentKey, parentId, timestamp)
  if rcall("EXISTS", parentKey) == 1 then
    local parentWaitingChildrenKey = parentQueueKey .. ":waiting-children"
    if rcall("ZSCORE", parentWaitingChildrenKey, parentId) then    
      rcall("ZREM", parentWaitingChildrenKey, parentId)
      moveParentToWait(parentQueueKey, parentKey, parentId, timestamp)
    end
  end
end
local function moveParentToWaitIfNoPendingDependencies(parentQueueKey, parentDependenciesKey, parentKey,
  parentId, timestamp)
  local doNotHavePendingDependencies = rcall("SCARD", parentDependenciesKey) == 0
  if doNotHavePendingDependencies then
    moveParentToWaitIfNeeded(parentQueueKey, parentKey, parentId, timestamp)
  end
end
local function updateParentDepsIfNeeded(parentKey, parentQueueKey, parentDependenciesKey,
  parentId, jobIdKey, returnvalue, timestamp )
  local processedSet = parentKey .. ":processed"
  rcall("HSET", processedSet, jobIdKey, returnvalue)
  moveParentToWaitIfNoPendingDependencies(parentQueueKey, parentDependenciesKey, parentKey, parentId, timestamp)
end
local function updateExistingJobsParent(parentKey, parent, parentData,
                                        parentDependenciesKey, completedKey,
                                        jobIdKey, jobId, timestamp)
    if parentKey ~= nil then
        if rcall("ZSCORE", completedKey, jobId) then
            local returnvalue = rcall("HGET", jobIdKey, "returnvalue")
            updateParentDepsIfNeeded(parentKey, parent['queueKey'],
                                     parentDependenciesKey, parent['id'],
                                     jobIdKey, returnvalue, timestamp)
        else
            if parentDependenciesKey ~= nil then
                rcall("SADD", parentDependenciesKey, jobIdKey)
            end
        end
        rcall("HMSET", jobIdKey, "parentKey", parentKey, "parent", parentData)
    end
end
local function handleDuplicatedJob(jobKey, jobId, currentParentKey, currentParent,
  parentData, parentDependenciesKey, completedKey, eventsKey, maxEvents, timestamp)
  local existedParentKey = rcall("HGET", jobKey, "parentKey")
  if not existedParentKey or existedParentKey == currentParentKey then
    updateExistingJobsParent(currentParentKey, currentParent, parentData,
      parentDependenciesKey, completedKey, jobKey,
      jobId, timestamp)
  else
    if currentParentKey ~= nil and currentParentKey ~= existedParentKey
      and (rcall("EXISTS", existedParentKey) == 1) then
      return -7
    end
  end
  rcall("XADD", eventsKey, "MAXLEN", "~", maxEvents, "*", "event",
    "duplicated", "jobId", jobId)
  return jobId .. "" -- convert to string
end
--[[
  Function to store a job
]]
local function storeJob(eventsKey, jobIdKey, jobId, name, data, opts, timestamp,
                        parentKey, parentData, repeatJobKey)
    local jsonOpts = cjson.encode(opts)
    local delay = opts['delay'] or 0
    local priority = opts['priority'] or 0
    local debounceId = opts['de'] and opts['de']['id']
    local optionalValues = {}
    if parentKey ~= nil then
        table.insert(optionalValues, "parentKey")
        table.insert(optionalValues, parentKey)
        table.insert(optionalValues, "parent")
        table.insert(optionalValues, parentData)
    end
    if repeatJobKey then
        table.insert(optionalValues, "rjk")
        table.insert(optionalValues, repeatJobKey)
    end
    if debounceId then
        table.insert(optionalValues, "deid")
        table.insert(optionalValues, debounceId)
    end
    rcall("HMSET", jobIdKey, "name", name, "data", data, "opts", jsonOpts,
          "timestamp", timestamp, "delay", delay, "priority", priority,
          unpack(optionalValues))
    rcall("XADD", eventsKey, "*", "event", "added", "jobId", jobId, "name", name)
    return delay, priority
end
if parentKey ~= nil then
    if rcall("EXISTS", parentKey) ~= 1 then return -5 end
    parentData = cjson.encode(parent)
end
local jobCounter = rcall("INCR", idKey)
local maxEvents = getOrSetMaxEvents(metaKey)
local parentDependenciesKey = args[6]
local timestamp = args[4]
if args[2] == "" then
    jobId = jobCounter
    jobIdKey = args[1] .. jobId
else
    jobId = args[2]
    jobIdKey = args[1] .. jobId
    if rcall("EXISTS", jobIdKey) == 1 then
        return handleDuplicatedJob(jobIdKey, jobId, parentKey, parent,
            parentData, parentDependenciesKey, completedKey, eventsKey,
            maxEvents, timestamp)
    end
end
local deduplicationId = opts['de'] and opts['de']['id']
if deduplicationId then
    local deduplicationJobId = deduplicateJobWithoutReplace(deduplicationId, opts['de'],
        jobId, deduplicationKey, eventsKey, maxEvents, args[1], args[3], ARGV[2], opts,
        parentKey, parentData, parentDependenciesKey, repeatJobKey)
    if deduplicationJobId then
        return deduplicationJobId
    end
end
-- Store the job.
storeJob(eventsKey, jobIdKey, jobId, args[3], ARGV[2], opts, timestamp,
         parentKey, parentData, repeatJobKey)
local waitChildrenKey = KEYS[4]
rcall("ZADD", waitChildrenKey, timestamp, jobId)
rcall("XADD", eventsKey, "MAXLEN", "~", maxEvents, "*", "event",
      "waiting-children", "jobId", jobId)
-- Check if this job is a child of another job, if so add it to the parents dependencies
if parentDependenciesKey ~= nil then
    rcall("SADD", parentDependenciesKey, jobIdKey)
end
return jobId .. "" -- convert to string
`,keys:6};e.s(["addParentJob",0,tP],414011),e.i(414011);let tM={name:"addPrioritizedJob",content:`--[[
  Adds a prioritized job to the queue by doing the following:
    - Increases the job counter if needed.
    - Creates a new job key with the job data.
    - Adds the job to the "added" list so that workers gets notified.
    Input:
      KEYS[1] 'marker',
      KEYS[2] 'meta'
      KEYS[3] 'id'
      KEYS[4] 'prioritized'
      KEYS[5] 'delayed'
      KEYS[6] 'completed'
      KEYS[7] 'active'
      KEYS[8] events stream key
      KEYS[9] 'pc' priority counter
      ARGV[1] msgpacked arguments array
            [1]  key prefix,
            [2]  custom id (will not generate one automatically)
            [3]  name
            [4]  timestamp
            [5]  parentKey?
            [6]  parent dependencies key.
            [7]  parent? {id, queueKey}
            [8]  repeat job key
            [9] deduplication key
      ARGV[2] Json stringified job data
      ARGV[3] msgpacked options
      Output:
        jobId  - OK
        -5     - Missing parent key
]] 
local metaKey = KEYS[2]
local idKey = KEYS[3]
local priorityKey = KEYS[4]
local completedKey = KEYS[6]
local activeKey = KEYS[7]
local eventsKey = KEYS[8]
local priorityCounterKey = KEYS[9]
local jobId
local jobIdKey
local rcall = redis.call
local args = cmsgpack.unpack(ARGV[1])
local data = ARGV[2]
local opts = cmsgpack.unpack(ARGV[3])
local parentKey = args[5]
local parent = args[7]
local repeatJobKey = args[8]
local deduplicationKey = args[9]
local parentData
-- Includes
--[[
  Function to add job considering priority.
]]
-- Includes
--[[
  Add marker if needed when a job is available.
]]
local function addBaseMarkerIfNeeded(markerKey, isPausedOrMaxed)
  if not isPausedOrMaxed then
    rcall("ZADD", markerKey, 0, "0")
  end  
end
--[[
  Function to get priority score.
]]
local function getPriorityScore(priority, priorityCounterKey)
  local prioCounter = rcall("INCR", priorityCounterKey)
  return priority * 0x100000000 + prioCounter % 0x100000000
end
local function addJobWithPriority(markerKey, prioritizedKey, priority, jobId, priorityCounterKey,
  isPausedOrMaxed)
  local score = getPriorityScore(priority, priorityCounterKey)
  rcall("ZADD", prioritizedKey, score, jobId)
  addBaseMarkerIfNeeded(markerKey, isPausedOrMaxed)
end
--[[
  Function to debounce a job.
]]
-- Includes
--[[
  Function to deduplicate a job.
]]
--[[
  Function to set the deduplication key for a job.
  Uses TTL from deduplication opts if provided.
]]
local function setDeduplicationKey(deduplicationKey, jobId, deduplicationOpts)
    local ttl = deduplicationOpts and deduplicationOpts['ttl']
    if ttl and ttl > 0 then
        rcall('SET', deduplicationKey, jobId, 'PX', ttl)
    else
        rcall('SET', deduplicationKey, jobId)
    end
end
--[[
  Function to store a deduplicated next job if the existing job is active
  and keepLastIfActive is set. When the active job finishes, the stored
  proto-job is used to create a real job in the queue.
  Returns true if the proto-job was stored, false otherwise.
]]
--[[
  Function to check if an item belongs to a list.
]]
local function checkItemInList(list, item)
  for _, v in pairs(list) do
    if v == item then
      return 1
    end
  end
  return nil
end
local function storeDeduplicatedNextJob(deduplicationOpts, currentDebounceJobId, prefix,
    deduplicationId, jobName, jobData, fullOpts, eventsKey, maxEvents, jobId,
    parentKey, parentData, parentDependenciesKey, repeatJobKey)
    if deduplicationOpts['keepLastIfActive'] and currentDebounceJobId then
        local activeKey = prefix .. "active"
        local activeItems = rcall('LRANGE', activeKey, 0, -1)
        if checkItemInList(activeItems, currentDebounceJobId) then
            local deduplicationNextKey = prefix .. "dn:" .. deduplicationId
            local fields = {'name', jobName, 'data', jobData, 'opts', cjson.encode(fullOpts),
                'jid', jobId}
            if parentKey then
                fields[#fields+1] = 'pk'
                fields[#fields+1] = parentKey
            end
            if parentData then
                fields[#fields+1] = 'pd'
                fields[#fields+1] = parentData
            end
            if parentDependenciesKey then
                fields[#fields+1] = 'pdk'
                fields[#fields+1] = parentDependenciesKey
            end
            if repeatJobKey then
                fields[#fields+1] = 'rjk'
                fields[#fields+1] = repeatJobKey
            end
            rcall('DEL', deduplicationNextKey)
            rcall('HSET', deduplicationNextKey, unpack(fields))
            -- Ensure the dedup key does not expire while the job is active,
            -- so subsequent adds always hit the dedup path and never bypass
            -- the active-check because of a TTL expiry.
            local deduplicationKey = prefix .. "de:" .. deduplicationId
            rcall('PERSIST', deduplicationKey)
            -- TODO remove debounced event in next breaking change
            rcall("XADD", eventsKey, "MAXLEN", "~", maxEvents, "*", "event", "debounced", "jobId",
                currentDebounceJobId, "debounceId", deduplicationId)
            rcall("XADD", eventsKey, "MAXLEN", "~", maxEvents, "*", "event", "deduplicated", "jobId",
                currentDebounceJobId, "deduplicationId", deduplicationId, "deduplicatedJobId", jobId)
            return true
        end
    end
    return false
end
local function deduplicateJobWithoutReplace(deduplicationId, deduplicationOpts, jobId, deduplicationKey,
    eventsKey, maxEvents, prefix, jobName, jobData, fullOpts,
    parentKey, parentData, parentDependenciesKey, repeatJobKey)
    local ttl = deduplicationOpts['ttl']
    local deduplicationKeyExists
    if ttl and ttl > 0 then
        if deduplicationOpts['extend'] then
            local currentDebounceJobId = rcall('GET', deduplicationKey)
            if currentDebounceJobId then
                if storeDeduplicatedNextJob(deduplicationOpts, currentDebounceJobId, prefix,
                    deduplicationId, jobName, jobData, fullOpts, eventsKey, maxEvents, jobId,
                    parentKey, parentData, parentDependenciesKey, repeatJobKey) then
                    return currentDebounceJobId
                end
                if deduplicationOpts['keepLastIfActive'] then
                    rcall('SET', deduplicationKey, currentDebounceJobId)
                else
                    setDeduplicationKey(deduplicationKey, currentDebounceJobId, deduplicationOpts)
                end
                rcall("XADD", eventsKey, "MAXLEN", "~", maxEvents, "*", "event", "debounced",
                    "jobId", currentDebounceJobId, "debounceId", deduplicationId)
                rcall("XADD", eventsKey, "MAXLEN", "~", maxEvents, "*", "event", "deduplicated", "jobId",
                    currentDebounceJobId, "deduplicationId", deduplicationId, "deduplicatedJobId", jobId)
                return currentDebounceJobId
            else
                if deduplicationOpts['keepLastIfActive'] then
                    rcall('SET', deduplicationKey, jobId)
                else
                    setDeduplicationKey(deduplicationKey, jobId, deduplicationOpts)
                end
                return
            end
        else
            if deduplicationOpts['keepLastIfActive'] then
                deduplicationKeyExists = not rcall('SET', deduplicationKey, jobId, 'NX')
            else
                deduplicationKeyExists = not rcall('SET', deduplicationKey, jobId, 'PX', ttl, 'NX')
            end
        end
    else
        deduplicationKeyExists = not rcall('SET', deduplicationKey, jobId, 'NX')
    end
    if deduplicationKeyExists then
        local currentDebounceJobId = rcall('GET', deduplicationKey)
        if storeDeduplicatedNextJob(deduplicationOpts, currentDebounceJobId, prefix,
            deduplicationId, jobName, jobData, fullOpts, eventsKey, maxEvents, jobId,
            parentKey, parentData, parentDependenciesKey, repeatJobKey) then
            return currentDebounceJobId
        end
        -- TODO remove debounced event in next breaking change
        rcall("XADD", eventsKey, "MAXLEN", "~", maxEvents, "*", "event", "debounced", "jobId",
            currentDebounceJobId, "debounceId", deduplicationId)
        rcall("XADD", eventsKey, "MAXLEN", "~", maxEvents, "*", "event", "deduplicated", "jobId",
            currentDebounceJobId, "deduplicationId", deduplicationId, "deduplicatedJobId", jobId)
        return currentDebounceJobId
    end
end
--[[
  Function to remove job keys.
]]
local function removeJobKeys(jobKey)
  return rcall("DEL", jobKey, jobKey .. ':logs', jobKey .. ':dependencies',
    jobKey .. ':processed', jobKey .. ':failed', jobKey .. ':unsuccessful')
end
local function removeDelayedJob(delayedKey, deduplicationKey, eventsKey, maxEvents, currentDeduplicatedJobId,
    jobId, deduplicationId, prefix)
    if rcall("ZREM", delayedKey, currentDeduplicatedJobId) > 0 then
        removeJobKeys(prefix .. currentDeduplicatedJobId)
        rcall("XADD", eventsKey, "*", "event", "removed", "jobId", currentDeduplicatedJobId,
            "prev", "delayed")
        -- TODO remove debounced event in next breaking change
        rcall("XADD", eventsKey, "MAXLEN", "~", maxEvents, "*", "event", "debounced", "jobId",
            jobId, "debounceId", deduplicationId)
        rcall("XADD", eventsKey, "MAXLEN", "~", maxEvents, "*", "event", "deduplicated", "jobId",
            jobId, "deduplicationId", deduplicationId, "deduplicatedJobId", currentDeduplicatedJobId)
        return true
    end
    return false
end
local function deduplicateJob(deduplicationOpts, jobId, delayedKey, deduplicationKey, eventsKey, maxEvents,
    prefix, jobName, jobData, fullOpts, parentKey, parentData, parentDependenciesKey, repeatJobKey)
    local deduplicationId = deduplicationOpts and deduplicationOpts['id']
    if deduplicationId then
        if deduplicationOpts['replace'] then
            local currentDebounceJobId = rcall('GET', deduplicationKey)
            if currentDebounceJobId then
                local isRemoved = removeDelayedJob(delayedKey, deduplicationKey, eventsKey, maxEvents,
                    currentDebounceJobId, jobId, deduplicationId, prefix)
                if isRemoved then
                    if deduplicationOpts['keepLastIfActive'] then
                        rcall('SET', deduplicationKey, jobId)
                    else
                        local ttl = deduplicationOpts['ttl']
                        if not deduplicationOpts['extend'] and ttl and ttl > 0 then
                            rcall('SET', deduplicationKey, jobId, 'KEEPTTL')
                        else
                            setDeduplicationKey(deduplicationKey, jobId, deduplicationOpts)
                        end
                    end
                    return
                else
                    storeDeduplicatedNextJob(deduplicationOpts, currentDebounceJobId, prefix,
                        deduplicationId, jobName, jobData, fullOpts, eventsKey, maxEvents, jobId,
                        parentKey, parentData, parentDependenciesKey, repeatJobKey)
                    return currentDebounceJobId
                end
            else
                if deduplicationOpts['keepLastIfActive'] then
                    rcall('SET', deduplicationKey, jobId)
                else
                    setDeduplicationKey(deduplicationKey, jobId, deduplicationOpts)
                end
                return
            end
        else
            return deduplicateJobWithoutReplace(deduplicationId, deduplicationOpts,
                jobId, deduplicationKey, eventsKey, maxEvents, prefix, jobName, jobData, fullOpts,
                parentKey, parentData, parentDependenciesKey, repeatJobKey)
        end
    end
end
--[[
  Function to store a job
]]
local function storeJob(eventsKey, jobIdKey, jobId, name, data, opts, timestamp,
                        parentKey, parentData, repeatJobKey)
    local jsonOpts = cjson.encode(opts)
    local delay = opts['delay'] or 0
    local priority = opts['priority'] or 0
    local debounceId = opts['de'] and opts['de']['id']
    local optionalValues = {}
    if parentKey ~= nil then
        table.insert(optionalValues, "parentKey")
        table.insert(optionalValues, parentKey)
        table.insert(optionalValues, "parent")
        table.insert(optionalValues, parentData)
    end
    if repeatJobKey then
        table.insert(optionalValues, "rjk")
        table.insert(optionalValues, repeatJobKey)
    end
    if debounceId then
        table.insert(optionalValues, "deid")
        table.insert(optionalValues, debounceId)
    end
    rcall("HMSET", jobIdKey, "name", name, "data", data, "opts", jsonOpts,
          "timestamp", timestamp, "delay", delay, "priority", priority,
          unpack(optionalValues))
    rcall("XADD", eventsKey, "*", "event", "added", "jobId", jobId, "name", name)
    return delay, priority
end
--[[
  Function to get max events value or set by default 10000.
]]
local function getOrSetMaxEvents(metaKey)
  local maxEvents = rcall("HGET", metaKey, "opts.maxLenEvents")
  if not maxEvents then
    maxEvents = 10000
    rcall("HSET", metaKey, "opts.maxLenEvents", maxEvents)
  end
  return maxEvents
end
--[[
  Function to handle the case when job is duplicated.
]]
-- Includes
--[[
    This function is used to update the parent's dependencies if the job
    is already completed and about to be ignored. The parent must get its
    dependencies updated to avoid the parent job being stuck forever in 
    the waiting-children state.
]]
-- Includes
--[[
  Validate and move or add dependencies to parent.
]]
-- Includes
--[[
  Validate and move parent to a wait status (waiting, delayed or prioritized)
  if no pending dependencies.
]]
-- Includes
--[[
  Validate and move parent to a wait status (waiting, delayed or prioritized) if needed.
]]
-- Includes
--[[
  Move parent to a wait status (wait, prioritized or delayed)
]]
-- Includes
--[[
  Add delay marker if needed.
]]
-- Includes
--[[
  Function to return the next delayed job timestamp.
]]
local function getNextDelayedTimestamp(delayedKey)
  local result = rcall("ZRANGE", delayedKey, 0, 0, "WITHSCORES")
  if #result then
    local nextTimestamp = tonumber(result[2])
    if nextTimestamp ~= nil then
      return nextTimestamp / 0x1000
    end
  end
end
local function addDelayMarkerIfNeeded(markerKey, delayedKey)
  local nextTimestamp = getNextDelayedTimestamp(delayedKey)
  if nextTimestamp ~= nil then
    -- Replace the score of the marker with the newest known
    -- next timestamp.
    rcall("ZADD", markerKey, nextTimestamp, "1")
  end
end
--[[
  Function to add job in target list and add marker if needed.
]]
-- Includes
local function addJobInTargetList(targetKey, markerKey, pushCmd, isPausedOrMaxed, jobId)
  rcall(pushCmd, targetKey, jobId)
  addBaseMarkerIfNeeded(markerKey, isPausedOrMaxed)
end
--[[
  Function to check if queue is paused or maxed
  (since an empty list and !EXISTS are not really the same).
]]
local function isQueuePausedOrMaxed(queueMetaKey, activeKey)
  local queueAttributes = rcall("HMGET", queueMetaKey, "paused", "concurrency")
  if queueAttributes[1] then
    return true
  else
    if queueAttributes[2] then
      local activeCount = rcall("LLEN", activeKey)
      return activeCount >= tonumber(queueAttributes[2])
    end
  end
  return false
end
--[[
  Function to check for the meta.paused key to decide if we are paused or not
  (since an empty list and !EXISTS are not really the same).
]]
local function getTargetQueueList(queueMetaKey, activeKey, waitKey, pausedKey)
  local queueAttributes = rcall("HMGET", queueMetaKey, "paused", "concurrency", "max", "duration")
  if queueAttributes[1] then
    return pausedKey, true, queueAttributes[3], queueAttributes[4]
  else
    if queueAttributes[2] then
      local activeCount = rcall("LLEN", activeKey)
      if activeCount >= tonumber(queueAttributes[2]) then
        return waitKey, true, queueAttributes[3], queueAttributes[4]
      else
        return waitKey, false, queueAttributes[3], queueAttributes[4]
      end
    end
  end
  return waitKey, false, queueAttributes[3], queueAttributes[4]
end
local function moveParentToWait(parentQueueKey, parentKey, parentId, timestamp)
    local parentWaitKey = parentQueueKey .. ":wait"
    local parentPausedKey = parentQueueKey .. ":paused"
    local parentActiveKey = parentQueueKey .. ":active"
    local parentMetaKey = parentQueueKey .. ":meta"
    local parentMarkerKey = parentQueueKey .. ":marker"
    local jobAttributes = rcall("HMGET", parentKey, "priority", "delay")
    local priority = tonumber(jobAttributes[1]) or 0
    local delay = tonumber(jobAttributes[2]) or 0
    if delay > 0 then
        local delayedTimestamp = tonumber(timestamp) + delay
        local score = delayedTimestamp * 0x1000
        local parentDelayedKey = parentQueueKey .. ":delayed"
        rcall("ZADD", parentDelayedKey, score, parentId)
        rcall("XADD", parentQueueKey .. ":events", "*", "event", "delayed", "jobId", parentId, "delay",
            delayedTimestamp)
        addDelayMarkerIfNeeded(parentMarkerKey, parentDelayedKey)
    else
        if priority == 0 then
            local parentTarget, isParentPausedOrMaxed = getTargetQueueList(parentMetaKey, parentActiveKey,
                parentWaitKey, parentPausedKey)
            addJobInTargetList(parentTarget, parentMarkerKey, "RPUSH", isParentPausedOrMaxed, parentId)
        else
            local isPausedOrMaxed = isQueuePausedOrMaxed(parentMetaKey, parentActiveKey)
            addJobWithPriority(parentMarkerKey, parentQueueKey .. ":prioritized", priority, parentId,
                parentQueueKey .. ":pc", isPausedOrMaxed)
        end
        rcall("XADD", parentQueueKey .. ":events", "*", "event", "waiting", "jobId", parentId, "prev",
            "waiting-children")
    end
end
local function moveParentToWaitIfNeeded(parentQueueKey, parentKey, parentId, timestamp)
  if rcall("EXISTS", parentKey) == 1 then
    local parentWaitingChildrenKey = parentQueueKey .. ":waiting-children"
    if rcall("ZSCORE", parentWaitingChildrenKey, parentId) then    
      rcall("ZREM", parentWaitingChildrenKey, parentId)
      moveParentToWait(parentQueueKey, parentKey, parentId, timestamp)
    end
  end
end
local function moveParentToWaitIfNoPendingDependencies(parentQueueKey, parentDependenciesKey, parentKey,
  parentId, timestamp)
  local doNotHavePendingDependencies = rcall("SCARD", parentDependenciesKey) == 0
  if doNotHavePendingDependencies then
    moveParentToWaitIfNeeded(parentQueueKey, parentKey, parentId, timestamp)
  end
end
local function updateParentDepsIfNeeded(parentKey, parentQueueKey, parentDependenciesKey,
  parentId, jobIdKey, returnvalue, timestamp )
  local processedSet = parentKey .. ":processed"
  rcall("HSET", processedSet, jobIdKey, returnvalue)
  moveParentToWaitIfNoPendingDependencies(parentQueueKey, parentDependenciesKey, parentKey, parentId, timestamp)
end
local function updateExistingJobsParent(parentKey, parent, parentData,
                                        parentDependenciesKey, completedKey,
                                        jobIdKey, jobId, timestamp)
    if parentKey ~= nil then
        if rcall("ZSCORE", completedKey, jobId) then
            local returnvalue = rcall("HGET", jobIdKey, "returnvalue")
            updateParentDepsIfNeeded(parentKey, parent['queueKey'],
                                     parentDependenciesKey, parent['id'],
                                     jobIdKey, returnvalue, timestamp)
        else
            if parentDependenciesKey ~= nil then
                rcall("SADD", parentDependenciesKey, jobIdKey)
            end
        end
        rcall("HMSET", jobIdKey, "parentKey", parentKey, "parent", parentData)
    end
end
local function handleDuplicatedJob(jobKey, jobId, currentParentKey, currentParent,
  parentData, parentDependenciesKey, completedKey, eventsKey, maxEvents, timestamp)
  local existedParentKey = rcall("HGET", jobKey, "parentKey")
  if not existedParentKey or existedParentKey == currentParentKey then
    updateExistingJobsParent(currentParentKey, currentParent, parentData,
      parentDependenciesKey, completedKey, jobKey,
      jobId, timestamp)
  else
    if currentParentKey ~= nil and currentParentKey ~= existedParentKey
      and (rcall("EXISTS", existedParentKey) == 1) then
      return -7
    end
  end
  rcall("XADD", eventsKey, "MAXLEN", "~", maxEvents, "*", "event",
    "duplicated", "jobId", jobId)
  return jobId .. "" -- convert to string
end
if parentKey ~= nil then
    if rcall("EXISTS", parentKey) ~= 1 then return -5 end
    parentData = cjson.encode(parent)
end
local jobCounter = rcall("INCR", idKey)
local maxEvents = getOrSetMaxEvents(metaKey)
local parentDependenciesKey = args[6]
local timestamp = args[4]
if args[2] == "" then
    jobId = jobCounter
    jobIdKey = args[1] .. jobId
else
    jobId = args[2]
    jobIdKey = args[1] .. jobId
    if rcall("EXISTS", jobIdKey) == 1 then
        return handleDuplicatedJob(jobIdKey, jobId, parentKey, parent,
            parentData, parentDependenciesKey, completedKey, eventsKey,
            maxEvents, timestamp)
    end
end
local deduplicationJobId = deduplicateJob(opts['de'], jobId, KEYS[5],
  deduplicationKey, eventsKey, maxEvents, args[1], args[3], ARGV[2], opts,
  parentKey, parentData, parentDependenciesKey, repeatJobKey)
if deduplicationJobId then
  return deduplicationJobId
end
-- Store the job.
local delay, priority = storeJob(eventsKey, jobIdKey, jobId, args[3], ARGV[2],
                                 opts, timestamp, parentKey, parentData,
                                 repeatJobKey)
-- Add the job to the prioritized set
local isPausedOrMaxed = isQueuePausedOrMaxed(metaKey, activeKey)
addJobWithPriority( KEYS[1], priorityKey, priority, jobId, priorityCounterKey, isPausedOrMaxed)
-- Emit waiting event
rcall("XADD", eventsKey, "MAXLEN", "~", maxEvents, "*", "event", "waiting",
      "jobId", jobId)
-- Check if this job is a child of another job, if so add it to the parents dependencies
if parentDependenciesKey ~= nil then
    rcall("SADD", parentDependenciesKey, jobIdKey)
end
return jobId .. "" -- convert to string
`,keys:9};e.s(["addPrioritizedJob",0,tM],231833),e.i(231833);let tL={name:"addRepeatableJob",content:`--[[
  Adds a repeatable job
    Input:
      KEYS[1] 'repeat' key
      KEYS[2] 'delayed' key
      ARGV[1] next milliseconds
      ARGV[2] msgpacked options
            [1]  name
            [2]  tz?
            [3]  pattern?
            [4]  endDate?
            [5]  every?
      ARGV[3] legacy custom key TODO: remove this logic in next breaking change
      ARGV[4] custom key
      ARGV[5] prefix key
      Output:
        repeatableKey  - OK
]]
local rcall = redis.call
local repeatKey = KEYS[1]
local delayedKey = KEYS[2]
local nextMillis = ARGV[1]
local legacyCustomKey = ARGV[3]
local customKey = ARGV[4]
local prefixKey = ARGV[5]
-- Includes
--[[
  Function to remove job.
]]
-- Includes
--[[
  Function to remove deduplication key if needed
  when a job is being removed.
]]
local function removeDeduplicationKeyIfNeededOnRemoval(prefixKey,
  jobId, deduplicationId)
  if deduplicationId then
    local deduplicationKey = prefixKey .. "de:" .. deduplicationId
    local currentJobId = rcall('GET', deduplicationKey)
    if currentJobId and currentJobId == jobId then
      rcall("DEL", deduplicationKey)
      -- Also clean up any pending dedup-next data for this dedup ID
      rcall("DEL", prefixKey .. "dn:" .. deduplicationId)
      return 1
    end
  end
end
--[[
  Function to remove job keys.
]]
local function removeJobKeys(jobKey)
  return rcall("DEL", jobKey, jobKey .. ':logs', jobKey .. ':dependencies',
    jobKey .. ':processed', jobKey .. ':failed', jobKey .. ':unsuccessful')
end
--[[
  Check if this job has a parent. If so we will just remove it from
  the parent child list, but if it is the last child we should move the parent to "wait/paused"
  which requires code from "moveToFinished"
]]
-- Includes
--[[
  Function to add job in target list and add marker if needed.
]]
-- Includes
--[[
  Add marker if needed when a job is available.
]]
local function addBaseMarkerIfNeeded(markerKey, isPausedOrMaxed)
  if not isPausedOrMaxed then
    rcall("ZADD", markerKey, 0, "0")
  end  
end
local function addJobInTargetList(targetKey, markerKey, pushCmd, isPausedOrMaxed, jobId)
  rcall(pushCmd, targetKey, jobId)
  addBaseMarkerIfNeeded(markerKey, isPausedOrMaxed)
end
--[[
  Functions to destructure job key.
  Just a bit of warning, these functions may be a bit slow and affect performance significantly.
]]
local getJobIdFromKey = function (jobKey)
  return string.match(jobKey, ".*:(.*)")
end
local getJobKeyPrefix = function (jobKey, jobId)
  return string.sub(jobKey, 0, #jobKey - #jobId)
end
--[[
  Function to check for the meta.paused key to decide if we are paused or not
  (since an empty list and !EXISTS are not really the same).
]]
local function getTargetQueueList(queueMetaKey, activeKey, waitKey, pausedKey)
  local queueAttributes = rcall("HMGET", queueMetaKey, "paused", "concurrency", "max", "duration")
  if queueAttributes[1] then
    return pausedKey, true, queueAttributes[3], queueAttributes[4]
  else
    if queueAttributes[2] then
      local activeCount = rcall("LLEN", activeKey)
      if activeCount >= tonumber(queueAttributes[2]) then
        return waitKey, true, queueAttributes[3], queueAttributes[4]
      else
        return waitKey, false, queueAttributes[3], queueAttributes[4]
      end
    end
  end
  return waitKey, false, queueAttributes[3], queueAttributes[4]
end
local function _moveParentToWait(parentPrefix, parentId, emitEvent)
  local parentTarget, isPausedOrMaxed = getTargetQueueList(parentPrefix .. "meta", parentPrefix .. "active",
    parentPrefix .. "wait", parentPrefix .. "paused")
  addJobInTargetList(parentTarget, parentPrefix .. "marker", "RPUSH", isPausedOrMaxed, parentId)
  if emitEvent then
    local parentEventStream = parentPrefix .. "events"
    rcall("XADD", parentEventStream, "*", "event", "waiting", "jobId", parentId, "prev", "waiting-children")
  end
end
local function removeParentDependencyKey(jobKey, hard, parentKey, baseKey, debounceId)
  if parentKey then
    local parentDependenciesKey = parentKey .. ":dependencies"
    local result = rcall("SREM", parentDependenciesKey, jobKey)
    if result > 0 then
      local pendingDependencies = rcall("SCARD", parentDependenciesKey)
      if pendingDependencies == 0 then
        local parentId = getJobIdFromKey(parentKey)
        local parentPrefix = getJobKeyPrefix(parentKey, parentId)
        local numRemovedElements = rcall("ZREM", parentPrefix .. "waiting-children", parentId)
        if numRemovedElements == 1 then
          if hard then -- remove parent in same queue
            if parentPrefix == baseKey then
              removeParentDependencyKey(parentKey, hard, nil, baseKey, nil)
              removeJobKeys(parentKey)
              if debounceId then
                rcall("DEL", parentPrefix .. "de:" .. debounceId)
              end
            else
              _moveParentToWait(parentPrefix, parentId)
            end
          else
            _moveParentToWait(parentPrefix, parentId, true)
          end
        end
      end
      return true
    end
  else
    local parentAttributes = rcall("HMGET", jobKey, "parentKey", "deid")
    local missedParentKey = parentAttributes[1]
    if( (type(missedParentKey) == "string") and missedParentKey ~= ""
      and (rcall("EXISTS", missedParentKey) == 1)) then
      local parentDependenciesKey = missedParentKey .. ":dependencies"
      local result = rcall("SREM", parentDependenciesKey, jobKey)
      if result > 0 then
        local pendingDependencies = rcall("SCARD", parentDependenciesKey)
        if pendingDependencies == 0 then
          local parentId = getJobIdFromKey(missedParentKey)
          local parentPrefix = getJobKeyPrefix(missedParentKey, parentId)
          local numRemovedElements = rcall("ZREM", parentPrefix .. "waiting-children", parentId)
          if numRemovedElements == 1 then
            if hard then
              if parentPrefix == baseKey then
                removeParentDependencyKey(missedParentKey, hard, nil, baseKey, nil)
                removeJobKeys(missedParentKey)
                if parentAttributes[2] then
                  rcall("DEL", parentPrefix .. "de:" .. parentAttributes[2])
                end
              else
                _moveParentToWait(parentPrefix, parentId)
              end
            else
              _moveParentToWait(parentPrefix, parentId, true)
            end
          end
        end
        return true
      end
    end
  end
  return false
end
local function removeJob(jobId, hard, baseKey, shouldRemoveDeduplicationKey)
  local jobKey = baseKey .. jobId
  removeParentDependencyKey(jobKey, hard, nil, baseKey)
  if shouldRemoveDeduplicationKey then
    local deduplicationId = rcall("HGET", jobKey, "deid")
    removeDeduplicationKeyIfNeededOnRemoval(baseKey, jobId, deduplicationId)
  end
  removeJobKeys(jobKey)
end
local function storeRepeatableJob(repeatKey, customKey, nextMillis, rawOpts)
  rcall("ZADD", repeatKey, nextMillis, customKey)
  local opts = cmsgpack.unpack(rawOpts)
  local optionalValues = {}
  if opts['tz'] then
    table.insert(optionalValues, "tz")
    table.insert(optionalValues, opts['tz'])
  end
  if opts['pattern'] then
    table.insert(optionalValues, "pattern")
    table.insert(optionalValues, opts['pattern'])
  end
  if opts['endDate'] then
    table.insert(optionalValues, "endDate")
    table.insert(optionalValues, opts['endDate'])
  end
  if opts['every'] then
    table.insert(optionalValues, "every")
    table.insert(optionalValues, opts['every'])
  end
  rcall("HMSET", repeatKey .. ":" .. customKey, "name", opts['name'],
    unpack(optionalValues))
  return customKey
end
-- If we are overriding a repeatable job we must delete the delayed job for
-- the next iteration.
local prevMillis = rcall("ZSCORE", repeatKey, customKey)
if prevMillis then
  local delayedJobId =  "repeat:" .. customKey .. ":" .. prevMillis
  local nextDelayedJobId =  repeatKey .. ":" .. customKey .. ":" .. nextMillis
  if rcall("ZSCORE", delayedKey, delayedJobId)
   and rcall("EXISTS", nextDelayedJobId) ~= 1 then
    removeJob(delayedJobId, true, prefixKey, true --[[remove debounce key]])
    rcall("ZREM", delayedKey, delayedJobId)
  end
end
-- Keep backwards compatibility with old repeatable jobs (<= 3.0.0)
if rcall("ZSCORE", repeatKey, legacyCustomKey) ~= false then
  return storeRepeatableJob(repeatKey, legacyCustomKey, nextMillis, ARGV[2])
end
return storeRepeatableJob(repeatKey, customKey, nextMillis, ARGV[2])
`,keys:2};e.s(["addRepeatableJob",0,tL],651114),e.i(651114);let tq={name:"addStandardJob",content:`--[[
  Adds a job to the queue by doing the following:
    - Increases the job counter if needed.
    - Creates a new job key with the job data.
    - if delayed:
      - computes timestamp.
      - adds to delayed zset.
      - Emits a global event 'delayed' if the job is delayed.
    - if not delayed
      - Adds the jobId to the wait/paused list in one of three ways:
         - LIFO
         - FIFO
         - prioritized.
      - Adds the job to the "added" list so that workers gets notified.
    Input:
      KEYS[1] 'wait',
      KEYS[2] 'paused'
      KEYS[3] 'meta'
      KEYS[4] 'id'
      KEYS[5] 'completed'
      KEYS[6] 'delayed'
      KEYS[7] 'active'
      KEYS[8] events stream key
      KEYS[9] marker key
      ARGV[1] msgpacked arguments array
            [1]  key prefix,
            [2]  custom id (will not generate one automatically)
            [3]  name
            [4]  timestamp
            [5]  parentKey?
            [6]  parent dependencies key.
            [7]  parent? {id, queueKey}
            [8]  repeat job key
            [9] deduplication key
      ARGV[2] Json stringified job data
      ARGV[3] msgpacked options
      Output:
        jobId  - OK
        -5     - Missing parent key
]]
local eventsKey = KEYS[8]
local jobId
local jobIdKey
local rcall = redis.call
local args = cmsgpack.unpack(ARGV[1])
local data = ARGV[2]
local opts = cmsgpack.unpack(ARGV[3])
local parentKey = args[5]
local parent = args[7]
local repeatJobKey = args[8]
local deduplicationKey = args[9]
local parentData
-- Includes
--[[
  Function to add job in target list and add marker if needed.
]]
-- Includes
--[[
  Add marker if needed when a job is available.
]]
local function addBaseMarkerIfNeeded(markerKey, isPausedOrMaxed)
  if not isPausedOrMaxed then
    rcall("ZADD", markerKey, 0, "0")
  end  
end
local function addJobInTargetList(targetKey, markerKey, pushCmd, isPausedOrMaxed, jobId)
  rcall(pushCmd, targetKey, jobId)
  addBaseMarkerIfNeeded(markerKey, isPausedOrMaxed)
end
--[[
  Function to debounce a job.
]]
-- Includes
--[[
  Function to deduplicate a job.
]]
--[[
  Function to set the deduplication key for a job.
  Uses TTL from deduplication opts if provided.
]]
local function setDeduplicationKey(deduplicationKey, jobId, deduplicationOpts)
    local ttl = deduplicationOpts and deduplicationOpts['ttl']
    if ttl and ttl > 0 then
        rcall('SET', deduplicationKey, jobId, 'PX', ttl)
    else
        rcall('SET', deduplicationKey, jobId)
    end
end
--[[
  Function to store a deduplicated next job if the existing job is active
  and keepLastIfActive is set. When the active job finishes, the stored
  proto-job is used to create a real job in the queue.
  Returns true if the proto-job was stored, false otherwise.
]]
--[[
  Function to check if an item belongs to a list.
]]
local function checkItemInList(list, item)
  for _, v in pairs(list) do
    if v == item then
      return 1
    end
  end
  return nil
end
local function storeDeduplicatedNextJob(deduplicationOpts, currentDebounceJobId, prefix,
    deduplicationId, jobName, jobData, fullOpts, eventsKey, maxEvents, jobId,
    parentKey, parentData, parentDependenciesKey, repeatJobKey)
    if deduplicationOpts['keepLastIfActive'] and currentDebounceJobId then
        local activeKey = prefix .. "active"
        local activeItems = rcall('LRANGE', activeKey, 0, -1)
        if checkItemInList(activeItems, currentDebounceJobId) then
            local deduplicationNextKey = prefix .. "dn:" .. deduplicationId
            local fields = {'name', jobName, 'data', jobData, 'opts', cjson.encode(fullOpts),
                'jid', jobId}
            if parentKey then
                fields[#fields+1] = 'pk'
                fields[#fields+1] = parentKey
            end
            if parentData then
                fields[#fields+1] = 'pd'
                fields[#fields+1] = parentData
            end
            if parentDependenciesKey then
                fields[#fields+1] = 'pdk'
                fields[#fields+1] = parentDependenciesKey
            end
            if repeatJobKey then
                fields[#fields+1] = 'rjk'
                fields[#fields+1] = repeatJobKey
            end
            rcall('DEL', deduplicationNextKey)
            rcall('HSET', deduplicationNextKey, unpack(fields))
            -- Ensure the dedup key does not expire while the job is active,
            -- so subsequent adds always hit the dedup path and never bypass
            -- the active-check because of a TTL expiry.
            local deduplicationKey = prefix .. "de:" .. deduplicationId
            rcall('PERSIST', deduplicationKey)
            -- TODO remove debounced event in next breaking change
            rcall("XADD", eventsKey, "MAXLEN", "~", maxEvents, "*", "event", "debounced", "jobId",
                currentDebounceJobId, "debounceId", deduplicationId)
            rcall("XADD", eventsKey, "MAXLEN", "~", maxEvents, "*", "event", "deduplicated", "jobId",
                currentDebounceJobId, "deduplicationId", deduplicationId, "deduplicatedJobId", jobId)
            return true
        end
    end
    return false
end
local function deduplicateJobWithoutReplace(deduplicationId, deduplicationOpts, jobId, deduplicationKey,
    eventsKey, maxEvents, prefix, jobName, jobData, fullOpts,
    parentKey, parentData, parentDependenciesKey, repeatJobKey)
    local ttl = deduplicationOpts['ttl']
    local deduplicationKeyExists
    if ttl and ttl > 0 then
        if deduplicationOpts['extend'] then
            local currentDebounceJobId = rcall('GET', deduplicationKey)
            if currentDebounceJobId then
                if storeDeduplicatedNextJob(deduplicationOpts, currentDebounceJobId, prefix,
                    deduplicationId, jobName, jobData, fullOpts, eventsKey, maxEvents, jobId,
                    parentKey, parentData, parentDependenciesKey, repeatJobKey) then
                    return currentDebounceJobId
                end
                if deduplicationOpts['keepLastIfActive'] then
                    rcall('SET', deduplicationKey, currentDebounceJobId)
                else
                    setDeduplicationKey(deduplicationKey, currentDebounceJobId, deduplicationOpts)
                end
                rcall("XADD", eventsKey, "MAXLEN", "~", maxEvents, "*", "event", "debounced",
                    "jobId", currentDebounceJobId, "debounceId", deduplicationId)
                rcall("XADD", eventsKey, "MAXLEN", "~", maxEvents, "*", "event", "deduplicated", "jobId",
                    currentDebounceJobId, "deduplicationId", deduplicationId, "deduplicatedJobId", jobId)
                return currentDebounceJobId
            else
                if deduplicationOpts['keepLastIfActive'] then
                    rcall('SET', deduplicationKey, jobId)
                else
                    setDeduplicationKey(deduplicationKey, jobId, deduplicationOpts)
                end
                return
            end
        else
            if deduplicationOpts['keepLastIfActive'] then
                deduplicationKeyExists = not rcall('SET', deduplicationKey, jobId, 'NX')
            else
                deduplicationKeyExists = not rcall('SET', deduplicationKey, jobId, 'PX', ttl, 'NX')
            end
        end
    else
        deduplicationKeyExists = not rcall('SET', deduplicationKey, jobId, 'NX')
    end
    if deduplicationKeyExists then
        local currentDebounceJobId = rcall('GET', deduplicationKey)
        if storeDeduplicatedNextJob(deduplicationOpts, currentDebounceJobId, prefix,
            deduplicationId, jobName, jobData, fullOpts, eventsKey, maxEvents, jobId,
            parentKey, parentData, parentDependenciesKey, repeatJobKey) then
            return currentDebounceJobId
        end
        -- TODO remove debounced event in next breaking change
        rcall("XADD", eventsKey, "MAXLEN", "~", maxEvents, "*", "event", "debounced", "jobId",
            currentDebounceJobId, "debounceId", deduplicationId)
        rcall("XADD", eventsKey, "MAXLEN", "~", maxEvents, "*", "event", "deduplicated", "jobId",
            currentDebounceJobId, "deduplicationId", deduplicationId, "deduplicatedJobId", jobId)
        return currentDebounceJobId
    end
end
--[[
  Function to remove job keys.
]]
local function removeJobKeys(jobKey)
  return rcall("DEL", jobKey, jobKey .. ':logs', jobKey .. ':dependencies',
    jobKey .. ':processed', jobKey .. ':failed', jobKey .. ':unsuccessful')
end
local function removeDelayedJob(delayedKey, deduplicationKey, eventsKey, maxEvents, currentDeduplicatedJobId,
    jobId, deduplicationId, prefix)
    if rcall("ZREM", delayedKey, currentDeduplicatedJobId) > 0 then
        removeJobKeys(prefix .. currentDeduplicatedJobId)
        rcall("XADD", eventsKey, "*", "event", "removed", "jobId", currentDeduplicatedJobId,
            "prev", "delayed")
        -- TODO remove debounced event in next breaking change
        rcall("XADD", eventsKey, "MAXLEN", "~", maxEvents, "*", "event", "debounced", "jobId",
            jobId, "debounceId", deduplicationId)
        rcall("XADD", eventsKey, "MAXLEN", "~", maxEvents, "*", "event", "deduplicated", "jobId",
            jobId, "deduplicationId", deduplicationId, "deduplicatedJobId", currentDeduplicatedJobId)
        return true
    end
    return false
end
local function deduplicateJob(deduplicationOpts, jobId, delayedKey, deduplicationKey, eventsKey, maxEvents,
    prefix, jobName, jobData, fullOpts, parentKey, parentData, parentDependenciesKey, repeatJobKey)
    local deduplicationId = deduplicationOpts and deduplicationOpts['id']
    if deduplicationId then
        if deduplicationOpts['replace'] then
            local currentDebounceJobId = rcall('GET', deduplicationKey)
            if currentDebounceJobId then
                local isRemoved = removeDelayedJob(delayedKey, deduplicationKey, eventsKey, maxEvents,
                    currentDebounceJobId, jobId, deduplicationId, prefix)
                if isRemoved then
                    if deduplicationOpts['keepLastIfActive'] then
                        rcall('SET', deduplicationKey, jobId)
                    else
                        local ttl = deduplicationOpts['ttl']
                        if not deduplicationOpts['extend'] and ttl and ttl > 0 then
                            rcall('SET', deduplicationKey, jobId, 'KEEPTTL')
                        else
                            setDeduplicationKey(deduplicationKey, jobId, deduplicationOpts)
                        end
                    end
                    return
                else
                    storeDeduplicatedNextJob(deduplicationOpts, currentDebounceJobId, prefix,
                        deduplicationId, jobName, jobData, fullOpts, eventsKey, maxEvents, jobId,
                        parentKey, parentData, parentDependenciesKey, repeatJobKey)
                    return currentDebounceJobId
                end
            else
                if deduplicationOpts['keepLastIfActive'] then
                    rcall('SET', deduplicationKey, jobId)
                else
                    setDeduplicationKey(deduplicationKey, jobId, deduplicationOpts)
                end
                return
            end
        else
            return deduplicateJobWithoutReplace(deduplicationId, deduplicationOpts,
                jobId, deduplicationKey, eventsKey, maxEvents, prefix, jobName, jobData, fullOpts,
                parentKey, parentData, parentDependenciesKey, repeatJobKey)
        end
    end
end
--[[
  Function to get max events value or set by default 10000.
]]
local function getOrSetMaxEvents(metaKey)
  local maxEvents = rcall("HGET", metaKey, "opts.maxLenEvents")
  if not maxEvents then
    maxEvents = 10000
    rcall("HSET", metaKey, "opts.maxLenEvents", maxEvents)
  end
  return maxEvents
end
--[[
  Function to check for the meta.paused key to decide if we are paused or not
  (since an empty list and !EXISTS are not really the same).
]]
local function getTargetQueueList(queueMetaKey, activeKey, waitKey, pausedKey)
  local queueAttributes = rcall("HMGET", queueMetaKey, "paused", "concurrency", "max", "duration")
  if queueAttributes[1] then
    return pausedKey, true, queueAttributes[3], queueAttributes[4]
  else
    if queueAttributes[2] then
      local activeCount = rcall("LLEN", activeKey)
      if activeCount >= tonumber(queueAttributes[2]) then
        return waitKey, true, queueAttributes[3], queueAttributes[4]
      else
        return waitKey, false, queueAttributes[3], queueAttributes[4]
      end
    end
  end
  return waitKey, false, queueAttributes[3], queueAttributes[4]
end
--[[
  Function to handle the case when job is duplicated.
]]
-- Includes
--[[
    This function is used to update the parent's dependencies if the job
    is already completed and about to be ignored. The parent must get its
    dependencies updated to avoid the parent job being stuck forever in 
    the waiting-children state.
]]
-- Includes
--[[
  Validate and move or add dependencies to parent.
]]
-- Includes
--[[
  Validate and move parent to a wait status (waiting, delayed or prioritized)
  if no pending dependencies.
]]
-- Includes
--[[
  Validate and move parent to a wait status (waiting, delayed or prioritized) if needed.
]]
-- Includes
--[[
  Move parent to a wait status (wait, prioritized or delayed)
]]
-- Includes
--[[
  Add delay marker if needed.
]]
-- Includes
--[[
  Function to return the next delayed job timestamp.
]]
local function getNextDelayedTimestamp(delayedKey)
  local result = rcall("ZRANGE", delayedKey, 0, 0, "WITHSCORES")
  if #result then
    local nextTimestamp = tonumber(result[2])
    if nextTimestamp ~= nil then
      return nextTimestamp / 0x1000
    end
  end
end
local function addDelayMarkerIfNeeded(markerKey, delayedKey)
  local nextTimestamp = getNextDelayedTimestamp(delayedKey)
  if nextTimestamp ~= nil then
    -- Replace the score of the marker with the newest known
    -- next timestamp.
    rcall("ZADD", markerKey, nextTimestamp, "1")
  end
end
--[[
  Function to add job considering priority.
]]
-- Includes
--[[
  Function to get priority score.
]]
local function getPriorityScore(priority, priorityCounterKey)
  local prioCounter = rcall("INCR", priorityCounterKey)
  return priority * 0x100000000 + prioCounter % 0x100000000
end
local function addJobWithPriority(markerKey, prioritizedKey, priority, jobId, priorityCounterKey,
  isPausedOrMaxed)
  local score = getPriorityScore(priority, priorityCounterKey)
  rcall("ZADD", prioritizedKey, score, jobId)
  addBaseMarkerIfNeeded(markerKey, isPausedOrMaxed)
end
--[[
  Function to check if queue is paused or maxed
  (since an empty list and !EXISTS are not really the same).
]]
local function isQueuePausedOrMaxed(queueMetaKey, activeKey)
  local queueAttributes = rcall("HMGET", queueMetaKey, "paused", "concurrency")
  if queueAttributes[1] then
    return true
  else
    if queueAttributes[2] then
      local activeCount = rcall("LLEN", activeKey)
      return activeCount >= tonumber(queueAttributes[2])
    end
  end
  return false
end
local function moveParentToWait(parentQueueKey, parentKey, parentId, timestamp)
    local parentWaitKey = parentQueueKey .. ":wait"
    local parentPausedKey = parentQueueKey .. ":paused"
    local parentActiveKey = parentQueueKey .. ":active"
    local parentMetaKey = parentQueueKey .. ":meta"
    local parentMarkerKey = parentQueueKey .. ":marker"
    local jobAttributes = rcall("HMGET", parentKey, "priority", "delay")
    local priority = tonumber(jobAttributes[1]) or 0
    local delay = tonumber(jobAttributes[2]) or 0
    if delay > 0 then
        local delayedTimestamp = tonumber(timestamp) + delay
        local score = delayedTimestamp * 0x1000
        local parentDelayedKey = parentQueueKey .. ":delayed"
        rcall("ZADD", parentDelayedKey, score, parentId)
        rcall("XADD", parentQueueKey .. ":events", "*", "event", "delayed", "jobId", parentId, "delay",
            delayedTimestamp)
        addDelayMarkerIfNeeded(parentMarkerKey, parentDelayedKey)
    else
        if priority == 0 then
            local parentTarget, isParentPausedOrMaxed = getTargetQueueList(parentMetaKey, parentActiveKey,
                parentWaitKey, parentPausedKey)
            addJobInTargetList(parentTarget, parentMarkerKey, "RPUSH", isParentPausedOrMaxed, parentId)
        else
            local isPausedOrMaxed = isQueuePausedOrMaxed(parentMetaKey, parentActiveKey)
            addJobWithPriority(parentMarkerKey, parentQueueKey .. ":prioritized", priority, parentId,
                parentQueueKey .. ":pc", isPausedOrMaxed)
        end
        rcall("XADD", parentQueueKey .. ":events", "*", "event", "waiting", "jobId", parentId, "prev",
            "waiting-children")
    end
end
local function moveParentToWaitIfNeeded(parentQueueKey, parentKey, parentId, timestamp)
  if rcall("EXISTS", parentKey) == 1 then
    local parentWaitingChildrenKey = parentQueueKey .. ":waiting-children"
    if rcall("ZSCORE", parentWaitingChildrenKey, parentId) then    
      rcall("ZREM", parentWaitingChildrenKey, parentId)
      moveParentToWait(parentQueueKey, parentKey, parentId, timestamp)
    end
  end
end
local function moveParentToWaitIfNoPendingDependencies(parentQueueKey, parentDependenciesKey, parentKey,
  parentId, timestamp)
  local doNotHavePendingDependencies = rcall("SCARD", parentDependenciesKey) == 0
  if doNotHavePendingDependencies then
    moveParentToWaitIfNeeded(parentQueueKey, parentKey, parentId, timestamp)
  end
end
local function updateParentDepsIfNeeded(parentKey, parentQueueKey, parentDependenciesKey,
  parentId, jobIdKey, returnvalue, timestamp )
  local processedSet = parentKey .. ":processed"
  rcall("HSET", processedSet, jobIdKey, returnvalue)
  moveParentToWaitIfNoPendingDependencies(parentQueueKey, parentDependenciesKey, parentKey, parentId, timestamp)
end
local function updateExistingJobsParent(parentKey, parent, parentData,
                                        parentDependenciesKey, completedKey,
                                        jobIdKey, jobId, timestamp)
    if parentKey ~= nil then
        if rcall("ZSCORE", completedKey, jobId) then
            local returnvalue = rcall("HGET", jobIdKey, "returnvalue")
            updateParentDepsIfNeeded(parentKey, parent['queueKey'],
                                     parentDependenciesKey, parent['id'],
                                     jobIdKey, returnvalue, timestamp)
        else
            if parentDependenciesKey ~= nil then
                rcall("SADD", parentDependenciesKey, jobIdKey)
            end
        end
        rcall("HMSET", jobIdKey, "parentKey", parentKey, "parent", parentData)
    end
end
local function handleDuplicatedJob(jobKey, jobId, currentParentKey, currentParent,
  parentData, parentDependenciesKey, completedKey, eventsKey, maxEvents, timestamp)
  local existedParentKey = rcall("HGET", jobKey, "parentKey")
  if not existedParentKey or existedParentKey == currentParentKey then
    updateExistingJobsParent(currentParentKey, currentParent, parentData,
      parentDependenciesKey, completedKey, jobKey,
      jobId, timestamp)
  else
    if currentParentKey ~= nil and currentParentKey ~= existedParentKey
      and (rcall("EXISTS", existedParentKey) == 1) then
      return -7
    end
  end
  rcall("XADD", eventsKey, "MAXLEN", "~", maxEvents, "*", "event",
    "duplicated", "jobId", jobId)
  return jobId .. "" -- convert to string
end
--[[
  Function to store a job
]]
local function storeJob(eventsKey, jobIdKey, jobId, name, data, opts, timestamp,
                        parentKey, parentData, repeatJobKey)
    local jsonOpts = cjson.encode(opts)
    local delay = opts['delay'] or 0
    local priority = opts['priority'] or 0
    local debounceId = opts['de'] and opts['de']['id']
    local optionalValues = {}
    if parentKey ~= nil then
        table.insert(optionalValues, "parentKey")
        table.insert(optionalValues, parentKey)
        table.insert(optionalValues, "parent")
        table.insert(optionalValues, parentData)
    end
    if repeatJobKey then
        table.insert(optionalValues, "rjk")
        table.insert(optionalValues, repeatJobKey)
    end
    if debounceId then
        table.insert(optionalValues, "deid")
        table.insert(optionalValues, debounceId)
    end
    rcall("HMSET", jobIdKey, "name", name, "data", data, "opts", jsonOpts,
          "timestamp", timestamp, "delay", delay, "priority", priority,
          unpack(optionalValues))
    rcall("XADD", eventsKey, "*", "event", "added", "jobId", jobId, "name", name)
    return delay, priority
end
if parentKey ~= nil then
    if rcall("EXISTS", parentKey) ~= 1 then return -5 end
    parentData = cjson.encode(parent)
end
local jobCounter = rcall("INCR", KEYS[4])
local metaKey = KEYS[3]
local maxEvents = getOrSetMaxEvents(metaKey)
local parentDependenciesKey = args[6]
local timestamp = args[4]
if args[2] == "" then
    jobId = jobCounter
    jobIdKey = args[1] .. jobId
else
    jobId = args[2]
    jobIdKey = args[1] .. jobId
    if rcall("EXISTS", jobIdKey) == 1 then
        return handleDuplicatedJob(jobIdKey, jobId, parentKey, parent,
            parentData, parentDependenciesKey, KEYS[5], eventsKey,
            maxEvents, timestamp)
    end
end
local deduplicationJobId = deduplicateJob(opts['de'], jobId, KEYS[6],
  deduplicationKey, eventsKey, maxEvents, args[1], args[3], ARGV[2], opts,
  parentKey, parentData, parentDependenciesKey, repeatJobKey)
if deduplicationJobId then
  return deduplicationJobId
end
-- Store the job.
storeJob(eventsKey, jobIdKey, jobId, args[3], ARGV[2], opts, timestamp,
         parentKey, parentData, repeatJobKey)
local target, isPausedOrMaxed = getTargetQueueList(metaKey, KEYS[7], KEYS[1], KEYS[2])
-- LIFO or FIFO
local pushCmd = opts['lifo'] and 'RPUSH' or 'LPUSH'
addJobInTargetList(target, KEYS[9], pushCmd, isPausedOrMaxed, jobId)
-- Emit waiting event
rcall("XADD", eventsKey, "MAXLEN", "~", maxEvents, "*", "event", "waiting",
      "jobId", jobId)
-- Check if this job is a child of another job, if so add it to the parents dependencies
if parentDependenciesKey ~= nil then
    rcall("SADD", parentDependenciesKey, jobIdKey)
end
return jobId .. "" -- convert to string
`,keys:9};e.s(["addStandardJob",0,tq],515405),e.i(515405);let tJ={name:"changeDelay",content:`--[[
  Change job delay when it is in delayed set.
  Input:
    KEYS[1] delayed key
    KEYS[2] meta key
    KEYS[3] marker key
    KEYS[4] events stream
    ARGV[1] delay
    ARGV[2] timestamp
    ARGV[3] the id of the job
    ARGV[4] job key
  Output:
    0 - OK
   -1 - Missing job.
   -3 - Job not in delayed set.
  Events:
    - delayed key.
]]
local rcall = redis.call
-- Includes
--[[
  Add delay marker if needed.
]]
-- Includes
--[[
  Function to return the next delayed job timestamp.
]]
local function getNextDelayedTimestamp(delayedKey)
  local result = rcall("ZRANGE", delayedKey, 0, 0, "WITHSCORES")
  if #result then
    local nextTimestamp = tonumber(result[2])
    if nextTimestamp ~= nil then
      return nextTimestamp / 0x1000
    end
  end
end
local function addDelayMarkerIfNeeded(markerKey, delayedKey)
  local nextTimestamp = getNextDelayedTimestamp(delayedKey)
  if nextTimestamp ~= nil then
    -- Replace the score of the marker with the newest known
    -- next timestamp.
    rcall("ZADD", markerKey, nextTimestamp, "1")
  end
end
--[[
  Bake in the job id first 12 bits into the timestamp
  to guarantee correct execution order of delayed jobs
  (up to 4096 jobs per given timestamp or 4096 jobs apart per timestamp)
  WARNING: Jobs that are so far apart that they wrap around will cause FIFO to fail
]]
local function getDelayedScore(delayedKey, timestamp, delay)
  local delayedTimestamp = (delay > 0 and (tonumber(timestamp) + delay)) or tonumber(timestamp)
  local minScore = delayedTimestamp * 0x1000
  local maxScore = (delayedTimestamp + 1 ) * 0x1000 - 1
  local result = rcall("ZREVRANGEBYSCORE", delayedKey, maxScore,
    minScore, "WITHSCORES","LIMIT", 0, 1)
  if #result then
    local currentMaxScore = tonumber(result[2])
    if currentMaxScore ~= nil then
      if currentMaxScore >= maxScore then
        return maxScore, delayedTimestamp
      else
        return currentMaxScore + 1, delayedTimestamp
      end
    end
  end
  return minScore, delayedTimestamp
end
--[[
  Function to get max events value or set by default 10000.
]]
local function getOrSetMaxEvents(metaKey)
  local maxEvents = rcall("HGET", metaKey, "opts.maxLenEvents")
  if not maxEvents then
    maxEvents = 10000
    rcall("HSET", metaKey, "opts.maxLenEvents", maxEvents)
  end
  return maxEvents
end
if rcall("EXISTS", ARGV[4]) == 1 then
  local jobId = ARGV[3]
  local delay = tonumber(ARGV[1])
  local score, delayedTimestamp = getDelayedScore(KEYS[1], ARGV[2], delay)
  local numRemovedElements = rcall("ZREM", KEYS[1], jobId)
  if numRemovedElements < 1 then
    return -3
  end
  rcall("HSET", ARGV[4], "delay", delay)
  rcall("ZADD", KEYS[1], score, jobId)
  local maxEvents = getOrSetMaxEvents(KEYS[2])
  rcall("XADD", KEYS[4], "MAXLEN", "~", maxEvents, "*", "event", "delayed",
    "jobId", jobId, "delay", delayedTimestamp)
  -- mark that a delayed job is available
  addDelayMarkerIfNeeded(KEYS[3], KEYS[1])
  return 0
else
  return -1
end`,keys:4};e.s(["changeDelay",0,tJ],649516),e.i(649516);let tV={name:"changePriority",content:`--[[
  Change job priority
  Input:
    KEYS[1] 'wait',
    KEYS[2] 'paused'
    KEYS[3] 'meta'
    KEYS[4] 'prioritized'
    KEYS[5] 'active'
    KEYS[6] 'pc' priority counter
    KEYS[7] 'marker'
    ARGV[1] priority value
    ARGV[2] prefix key
    ARGV[3] job id
    ARGV[4] lifo
    Output:
       0  - OK
      -1  - Missing job
]]
local jobId = ARGV[3]
local jobKey = ARGV[2] .. jobId
local priority = tonumber(ARGV[1])
local rcall = redis.call
-- Includes
--[[
  Function to add job in target list and add marker if needed.
]]
-- Includes
--[[
  Add marker if needed when a job is available.
]]
local function addBaseMarkerIfNeeded(markerKey, isPausedOrMaxed)
  if not isPausedOrMaxed then
    rcall("ZADD", markerKey, 0, "0")
  end  
end
local function addJobInTargetList(targetKey, markerKey, pushCmd, isPausedOrMaxed, jobId)
  rcall(pushCmd, targetKey, jobId)
  addBaseMarkerIfNeeded(markerKey, isPausedOrMaxed)
end
--[[
  Function to add job considering priority.
]]
-- Includes
--[[
  Function to get priority score.
]]
local function getPriorityScore(priority, priorityCounterKey)
  local prioCounter = rcall("INCR", priorityCounterKey)
  return priority * 0x100000000 + prioCounter % 0x100000000
end
local function addJobWithPriority(markerKey, prioritizedKey, priority, jobId, priorityCounterKey,
  isPausedOrMaxed)
  local score = getPriorityScore(priority, priorityCounterKey)
  rcall("ZADD", prioritizedKey, score, jobId)
  addBaseMarkerIfNeeded(markerKey, isPausedOrMaxed)
end
--[[
  Function to check for the meta.paused key to decide if we are paused or not
  (since an empty list and !EXISTS are not really the same).
]]
local function getTargetQueueList(queueMetaKey, activeKey, waitKey, pausedKey)
  local queueAttributes = rcall("HMGET", queueMetaKey, "paused", "concurrency", "max", "duration")
  if queueAttributes[1] then
    return pausedKey, true, queueAttributes[3], queueAttributes[4]
  else
    if queueAttributes[2] then
      local activeCount = rcall("LLEN", activeKey)
      if activeCount >= tonumber(queueAttributes[2]) then
        return waitKey, true, queueAttributes[3], queueAttributes[4]
      else
        return waitKey, false, queueAttributes[3], queueAttributes[4]
      end
    end
  end
  return waitKey, false, queueAttributes[3], queueAttributes[4]
end
--[[
  Function to push back job considering priority in front of same prioritized jobs.
]]
local function pushBackJobWithPriority(prioritizedKey, priority, jobId)
  -- in order to put it at front of same prioritized jobs
  -- we consider prioritized counter as 0
  local score = priority * 0x100000000
  rcall("ZADD", prioritizedKey, score, jobId)
end
local function reAddJobWithNewPriority( prioritizedKey, markerKey, targetKey,
    priorityCounter, lifo, priority, jobId, isPausedOrMaxed)
    if priority == 0 then
        local pushCmd = lifo and 'RPUSH' or 'LPUSH'
        addJobInTargetList(targetKey, markerKey, pushCmd, isPausedOrMaxed, jobId)
    else
        if lifo then
            pushBackJobWithPriority(prioritizedKey, priority, jobId)
        else
            addJobWithPriority(markerKey, prioritizedKey, priority, jobId,
                priorityCounter, isPausedOrMaxed)
        end
    end
end
if rcall("EXISTS", jobKey) == 1 then
    local metaKey = KEYS[3]
    local target, isPausedOrMaxed = getTargetQueueList(metaKey, KEYS[5], KEYS[1], KEYS[2])
    local prioritizedKey = KEYS[4]
    local priorityCounterKey = KEYS[6]
    local markerKey = KEYS[7]
    -- Re-add with the new priority
    if rcall("ZREM", prioritizedKey, jobId) > 0 then
        reAddJobWithNewPriority( prioritizedKey, markerKey, target,
            priorityCounterKey, ARGV[4] == '1', priority, jobId, isPausedOrMaxed)
    elseif rcall("LREM", target, -1, jobId) > 0 then
        reAddJobWithNewPriority( prioritizedKey, markerKey, target,
            priorityCounterKey, ARGV[4] == '1', priority, jobId, isPausedOrMaxed)
    end
    rcall("HSET", jobKey, "priority", priority)
    return 0
else
    return -1
end
`,keys:7};e.s(["changePriority",0,tV],914487),e.i(914487);let tF={name:"cleanJobsInSet",content:`--[[
  Remove jobs from the specific set.
  Input:
    KEYS[1]  set key,
    KEYS[2]  events stream key
    KEYS[3]  repeat key
    ARGV[1]  jobKey prefix
    ARGV[2]  timestamp
    ARGV[3]  limit the number of jobs to be removed. 0 is unlimited
    ARGV[4]  set name, can be any of 'wait', 'active', 'paused', 'delayed', 'completed', or 'failed'
]]
local rcall = redis.call
local repeatKey = KEYS[3]
local rangeStart = 0
local rangeEnd = -1
local limit = tonumber(ARGV[3])
-- If we're only deleting _n_ items, avoid retrieving all items
-- for faster performance
--
-- Start from the tail of the list, since that's where oldest elements
-- are generally added for FIFO lists
if limit > 0 then
  rangeStart = -1 - limit + 1
  rangeEnd = -1
end
-- Includes
--[[
  Function to clean job list.
  Returns jobIds and deleted count number.
]]
-- Includes
--[[
  Function to get the latest saved timestamp.
]]
local function getTimestamp(jobKey, attributes)
  if #attributes == 1 then
    return rcall("HGET", jobKey, attributes[1])
  end
  local jobTs
  for _, ts in ipairs(rcall("HMGET", jobKey, unpack(attributes))) do
    if (ts) then
      jobTs = ts
      break
    end
  end
  return jobTs
end
--[[
  Function to check if the job belongs to a job scheduler and
  current delayed job matches with jobId
]]
local function isJobSchedulerJob(jobId, jobKey, jobSchedulersKey)
  local repeatJobKey = rcall("HGET", jobKey, "rjk")
  if repeatJobKey  then
    local prevMillis = rcall("ZSCORE", jobSchedulersKey, repeatJobKey)
    if prevMillis then
      local currentDelayedJobId = "repeat:" .. repeatJobKey .. ":" .. prevMillis
      return jobId == currentDelayedJobId
    end
  end
  return false
end
--[[
  Function to remove job.
]]
-- Includes
--[[
  Function to remove deduplication key if needed
  when a job is being removed.
]]
local function removeDeduplicationKeyIfNeededOnRemoval(prefixKey,
  jobId, deduplicationId)
  if deduplicationId then
    local deduplicationKey = prefixKey .. "de:" .. deduplicationId
    local currentJobId = rcall('GET', deduplicationKey)
    if currentJobId and currentJobId == jobId then
      rcall("DEL", deduplicationKey)
      -- Also clean up any pending dedup-next data for this dedup ID
      rcall("DEL", prefixKey .. "dn:" .. deduplicationId)
      return 1
    end
  end
end
--[[
  Function to remove job keys.
]]
local function removeJobKeys(jobKey)
  return rcall("DEL", jobKey, jobKey .. ':logs', jobKey .. ':dependencies',
    jobKey .. ':processed', jobKey .. ':failed', jobKey .. ':unsuccessful')
end
--[[
  Check if this job has a parent. If so we will just remove it from
  the parent child list, but if it is the last child we should move the parent to "wait/paused"
  which requires code from "moveToFinished"
]]
-- Includes
--[[
  Function to add job in target list and add marker if needed.
]]
-- Includes
--[[
  Add marker if needed when a job is available.
]]
local function addBaseMarkerIfNeeded(markerKey, isPausedOrMaxed)
  if not isPausedOrMaxed then
    rcall("ZADD", markerKey, 0, "0")
  end  
end
local function addJobInTargetList(targetKey, markerKey, pushCmd, isPausedOrMaxed, jobId)
  rcall(pushCmd, targetKey, jobId)
  addBaseMarkerIfNeeded(markerKey, isPausedOrMaxed)
end
--[[
  Functions to destructure job key.
  Just a bit of warning, these functions may be a bit slow and affect performance significantly.
]]
local getJobIdFromKey = function (jobKey)
  return string.match(jobKey, ".*:(.*)")
end
local getJobKeyPrefix = function (jobKey, jobId)
  return string.sub(jobKey, 0, #jobKey - #jobId)
end
--[[
  Function to check for the meta.paused key to decide if we are paused or not
  (since an empty list and !EXISTS are not really the same).
]]
local function getTargetQueueList(queueMetaKey, activeKey, waitKey, pausedKey)
  local queueAttributes = rcall("HMGET", queueMetaKey, "paused", "concurrency", "max", "duration")
  if queueAttributes[1] then
    return pausedKey, true, queueAttributes[3], queueAttributes[4]
  else
    if queueAttributes[2] then
      local activeCount = rcall("LLEN", activeKey)
      if activeCount >= tonumber(queueAttributes[2]) then
        return waitKey, true, queueAttributes[3], queueAttributes[4]
      else
        return waitKey, false, queueAttributes[3], queueAttributes[4]
      end
    end
  end
  return waitKey, false, queueAttributes[3], queueAttributes[4]
end
local function _moveParentToWait(parentPrefix, parentId, emitEvent)
  local parentTarget, isPausedOrMaxed = getTargetQueueList(parentPrefix .. "meta", parentPrefix .. "active",
    parentPrefix .. "wait", parentPrefix .. "paused")
  addJobInTargetList(parentTarget, parentPrefix .. "marker", "RPUSH", isPausedOrMaxed, parentId)
  if emitEvent then
    local parentEventStream = parentPrefix .. "events"
    rcall("XADD", parentEventStream, "*", "event", "waiting", "jobId", parentId, "prev", "waiting-children")
  end
end
local function removeParentDependencyKey(jobKey, hard, parentKey, baseKey, debounceId)
  if parentKey then
    local parentDependenciesKey = parentKey .. ":dependencies"
    local result = rcall("SREM", parentDependenciesKey, jobKey)
    if result > 0 then
      local pendingDependencies = rcall("SCARD", parentDependenciesKey)
      if pendingDependencies == 0 then
        local parentId = getJobIdFromKey(parentKey)
        local parentPrefix = getJobKeyPrefix(parentKey, parentId)
        local numRemovedElements = rcall("ZREM", parentPrefix .. "waiting-children", parentId)
        if numRemovedElements == 1 then
          if hard then -- remove parent in same queue
            if parentPrefix == baseKey then
              removeParentDependencyKey(parentKey, hard, nil, baseKey, nil)
              removeJobKeys(parentKey)
              if debounceId then
                rcall("DEL", parentPrefix .. "de:" .. debounceId)
              end
            else
              _moveParentToWait(parentPrefix, parentId)
            end
          else
            _moveParentToWait(parentPrefix, parentId, true)
          end
        end
      end
      return true
    end
  else
    local parentAttributes = rcall("HMGET", jobKey, "parentKey", "deid")
    local missedParentKey = parentAttributes[1]
    if( (type(missedParentKey) == "string") and missedParentKey ~= ""
      and (rcall("EXISTS", missedParentKey) == 1)) then
      local parentDependenciesKey = missedParentKey .. ":dependencies"
      local result = rcall("SREM", parentDependenciesKey, jobKey)
      if result > 0 then
        local pendingDependencies = rcall("SCARD", parentDependenciesKey)
        if pendingDependencies == 0 then
          local parentId = getJobIdFromKey(missedParentKey)
          local parentPrefix = getJobKeyPrefix(missedParentKey, parentId)
          local numRemovedElements = rcall("ZREM", parentPrefix .. "waiting-children", parentId)
          if numRemovedElements == 1 then
            if hard then
              if parentPrefix == baseKey then
                removeParentDependencyKey(missedParentKey, hard, nil, baseKey, nil)
                removeJobKeys(missedParentKey)
                if parentAttributes[2] then
                  rcall("DEL", parentPrefix .. "de:" .. parentAttributes[2])
                end
              else
                _moveParentToWait(parentPrefix, parentId)
              end
            else
              _moveParentToWait(parentPrefix, parentId, true)
            end
          end
        end
        return true
      end
    end
  end
  return false
end
local function removeJob(jobId, hard, baseKey, shouldRemoveDeduplicationKey)
  local jobKey = baseKey .. jobId
  removeParentDependencyKey(jobKey, hard, nil, baseKey)
  if shouldRemoveDeduplicationKey then
    local deduplicationId = rcall("HGET", jobKey, "deid")
    removeDeduplicationKeyIfNeededOnRemoval(baseKey, jobId, deduplicationId)
  end
  removeJobKeys(jobKey)
end
local function cleanList(listKey, jobKeyPrefix, rangeStart, rangeEnd,
  timestamp, isWaiting, jobSchedulersKey)
  local jobs = rcall("LRANGE", listKey, rangeStart, rangeEnd)
  local deleted = {}
  local deletedCount = 0
  local jobTS
  local deletionMarker = ''
  local jobIdsLen = #jobs
  for i, job in ipairs(jobs) do
    if limit > 0 and deletedCount >= limit then
      break
    end
    local jobKey = jobKeyPrefix .. job
    if (isWaiting or rcall("EXISTS", jobKey .. ":lock") == 0) and
      not isJobSchedulerJob(job, jobKey, jobSchedulersKey) then
      -- Find the right timestamp of the job to compare to maxTimestamp:
      -- * finishedOn says when the job was completed, but it isn't set unless the job has actually completed
      -- * processedOn represents when the job was last attempted, but it doesn't get populated until
      --   the job is first tried
      -- * timestamp is the original job submission time
      -- Fetch all three of these (in that order) and use the first one that is set so that we'll leave jobs
      -- that have been active within the grace period:
      jobTS = getTimestamp(jobKey, {"finishedOn", "processedOn", "timestamp"})
      if (not jobTS or jobTS <= timestamp) then
        -- replace the entry with a deletion marker; the actual deletion will
        -- occur at the end of the script
        rcall("LSET", listKey, rangeEnd - jobIdsLen + i, deletionMarker)
        removeJob(job, true, jobKeyPrefix, true --[[remove debounce key]])
        deletedCount = deletedCount + 1
        table.insert(deleted, job)
      end
    end
  end
  rcall("LREM", listKey, 0, deletionMarker)
  return {deleted, deletedCount}
end
--[[
  Function to clean job set.
  Returns jobIds and deleted count number.
]] 
-- Includes
--[[
  Function to loop in batches.
  Just a bit of warning, some commands as ZREM
  could receive a maximum of 7000 parameters per call.
]]
local function batches(n, batchSize)
  local i = 0
  return function()
    local from = i * batchSize + 1
    i = i + 1
    if (from <= n) then
      local to = math.min(from + batchSize - 1, n)
      return from, to
    end
  end
end
--[[
  We use ZRANGEBYSCORE to make the case where we're deleting a limited number
  of items in a sorted set only run a single iteration. If we simply used
  ZRANGE, we may take a long time traversing through jobs that are within the
  grace period.
]]
local function getJobsInZset(zsetKey, rangeEnd, limit)
  if limit > 0 then
    return rcall("ZRANGEBYSCORE", zsetKey, 0, rangeEnd, "LIMIT", 0, limit)
  else
    return rcall("ZRANGEBYSCORE", zsetKey, 0, rangeEnd)
  end
end
local function cleanSet(
    setKey,
    jobKeyPrefix,
    rangeEnd,
    timestamp,
    limit,
    attributes,
    isFinished,
    jobSchedulersKey)
    local jobs = getJobsInZset(setKey, rangeEnd, limit)
    local deleted = {}
    local deletedCount = 0
    local jobTS
    for i, job in ipairs(jobs) do
        if limit > 0 and deletedCount >= limit then
            break
        end
        local jobKey = jobKeyPrefix .. job
        -- Extract a Job Scheduler Id from jobId ("repeat:job-scheduler-id:millis") 
        -- and check if it is in the scheduled jobs
        if not (jobSchedulersKey and isJobSchedulerJob(job, jobKey, jobSchedulersKey)) then
            if isFinished then
                removeJob(job, true, jobKeyPrefix, true --[[remove debounce key]] )
                deletedCount = deletedCount + 1
                table.insert(deleted, job)
            else
                -- * finishedOn says when the job was completed, but it isn't set unless the job has actually completed
                jobTS = getTimestamp(jobKey, attributes)
                if (not jobTS or jobTS <= timestamp) then
                    removeJob(job, true, jobKeyPrefix, true --[[remove debounce key]] )
                    deletedCount = deletedCount + 1
                    table.insert(deleted, job)
                end
            end
        end
    end
    if (#deleted > 0) then
        for from, to in batches(#deleted, 7000) do
            rcall("ZREM", setKey, unpack(deleted, from, to))
        end
    end
    return {deleted, deletedCount}
end
local result
if ARGV[4] == "active" then
  result = cleanList(KEYS[1], ARGV[1], rangeStart, rangeEnd, ARGV[2], false --[[ hasFinished ]],
                      repeatKey)
elseif ARGV[4] == "delayed" then
  rangeEnd = "+inf"
  result = cleanSet(KEYS[1], ARGV[1], rangeEnd, ARGV[2], limit,
                    {"processedOn", "timestamp"}, false  --[[ hasFinished ]], repeatKey)
elseif ARGV[4] == "prioritized" then
  rangeEnd = "+inf"
  result = cleanSet(KEYS[1], ARGV[1], rangeEnd, ARGV[2], limit,
                    {"timestamp"}, false  --[[ hasFinished ]], repeatKey)
elseif ARGV[4] == "wait" or ARGV[4] == "paused" then
  result = cleanList(KEYS[1], ARGV[1], rangeStart, rangeEnd, ARGV[2], true --[[ hasFinished ]],
                      repeatKey)
else
  rangeEnd = ARGV[2]
  -- No need to pass repeat key as in that moment job won't be related to a job scheduler
  result = cleanSet(KEYS[1], ARGV[1], rangeEnd, ARGV[2], limit,
                    {"finishedOn"}, true  --[[ hasFinished ]])
end
rcall("XADD", KEYS[2], "*", "event", "cleaned", "count", result[2])
return result[1]
`,keys:3};e.s(["cleanJobsInSet",0,tF],588608),e.i(588608);let tU={name:"drain",content:`--[[
  Drains the queue, removes all jobs that are waiting
  or delayed, but not active, completed or failed
  Input:
    KEYS[1] 'wait',
    KEYS[2] 'paused'
    KEYS[3] 'delayed'
    KEYS[4] 'prioritized'
    KEYS[5] 'jobschedulers' (repeat)
    ARGV[1]  queue key prefix
    ARGV[2]  should clean delayed jobs
]]
local rcall = redis.call
local queueBaseKey = ARGV[1]
--[[
  Functions to remove jobs.
]]
-- Includes
--[[
  Function to filter out jobs to ignore from a table.
]]
local function filterOutJobsToIgnore(jobs, jobsToIgnore)
  local filteredJobs = {}
  for i = 1, #jobs do
    if not jobsToIgnore[jobs[i]] then
      table.insert(filteredJobs, jobs[i])
    end
  end
  return filteredJobs
end
--[[
  Functions to remove jobs.
]]
-- Includes
--[[
  Function to remove job.
]]
-- Includes
--[[
  Function to remove deduplication key if needed
  when a job is being removed.
]]
local function removeDeduplicationKeyIfNeededOnRemoval(prefixKey,
  jobId, deduplicationId)
  if deduplicationId then
    local deduplicationKey = prefixKey .. "de:" .. deduplicationId
    local currentJobId = rcall('GET', deduplicationKey)
    if currentJobId and currentJobId == jobId then
      rcall("DEL", deduplicationKey)
      -- Also clean up any pending dedup-next data for this dedup ID
      rcall("DEL", prefixKey .. "dn:" .. deduplicationId)
      return 1
    end
  end
end
--[[
  Function to remove job keys.
]]
local function removeJobKeys(jobKey)
  return rcall("DEL", jobKey, jobKey .. ':logs', jobKey .. ':dependencies',
    jobKey .. ':processed', jobKey .. ':failed', jobKey .. ':unsuccessful')
end
--[[
  Check if this job has a parent. If so we will just remove it from
  the parent child list, but if it is the last child we should move the parent to "wait/paused"
  which requires code from "moveToFinished"
]]
-- Includes
--[[
  Function to add job in target list and add marker if needed.
]]
-- Includes
--[[
  Add marker if needed when a job is available.
]]
local function addBaseMarkerIfNeeded(markerKey, isPausedOrMaxed)
  if not isPausedOrMaxed then
    rcall("ZADD", markerKey, 0, "0")
  end  
end
local function addJobInTargetList(targetKey, markerKey, pushCmd, isPausedOrMaxed, jobId)
  rcall(pushCmd, targetKey, jobId)
  addBaseMarkerIfNeeded(markerKey, isPausedOrMaxed)
end
--[[
  Functions to destructure job key.
  Just a bit of warning, these functions may be a bit slow and affect performance significantly.
]]
local getJobIdFromKey = function (jobKey)
  return string.match(jobKey, ".*:(.*)")
end
local getJobKeyPrefix = function (jobKey, jobId)
  return string.sub(jobKey, 0, #jobKey - #jobId)
end
--[[
  Function to check for the meta.paused key to decide if we are paused or not
  (since an empty list and !EXISTS are not really the same).
]]
local function getTargetQueueList(queueMetaKey, activeKey, waitKey, pausedKey)
  local queueAttributes = rcall("HMGET", queueMetaKey, "paused", "concurrency", "max", "duration")
  if queueAttributes[1] then
    return pausedKey, true, queueAttributes[3], queueAttributes[4]
  else
    if queueAttributes[2] then
      local activeCount = rcall("LLEN", activeKey)
      if activeCount >= tonumber(queueAttributes[2]) then
        return waitKey, true, queueAttributes[3], queueAttributes[4]
      else
        return waitKey, false, queueAttributes[3], queueAttributes[4]
      end
    end
  end
  return waitKey, false, queueAttributes[3], queueAttributes[4]
end
local function _moveParentToWait(parentPrefix, parentId, emitEvent)
  local parentTarget, isPausedOrMaxed = getTargetQueueList(parentPrefix .. "meta", parentPrefix .. "active",
    parentPrefix .. "wait", parentPrefix .. "paused")
  addJobInTargetList(parentTarget, parentPrefix .. "marker", "RPUSH", isPausedOrMaxed, parentId)
  if emitEvent then
    local parentEventStream = parentPrefix .. "events"
    rcall("XADD", parentEventStream, "*", "event", "waiting", "jobId", parentId, "prev", "waiting-children")
  end
end
local function removeParentDependencyKey(jobKey, hard, parentKey, baseKey, debounceId)
  if parentKey then
    local parentDependenciesKey = parentKey .. ":dependencies"
    local result = rcall("SREM", parentDependenciesKey, jobKey)
    if result > 0 then
      local pendingDependencies = rcall("SCARD", parentDependenciesKey)
      if pendingDependencies == 0 then
        local parentId = getJobIdFromKey(parentKey)
        local parentPrefix = getJobKeyPrefix(parentKey, parentId)
        local numRemovedElements = rcall("ZREM", parentPrefix .. "waiting-children", parentId)
        if numRemovedElements == 1 then
          if hard then -- remove parent in same queue
            if parentPrefix == baseKey then
              removeParentDependencyKey(parentKey, hard, nil, baseKey, nil)
              removeJobKeys(parentKey)
              if debounceId then
                rcall("DEL", parentPrefix .. "de:" .. debounceId)
              end
            else
              _moveParentToWait(parentPrefix, parentId)
            end
          else
            _moveParentToWait(parentPrefix, parentId, true)
          end
        end
      end
      return true
    end
  else
    local parentAttributes = rcall("HMGET", jobKey, "parentKey", "deid")
    local missedParentKey = parentAttributes[1]
    if( (type(missedParentKey) == "string") and missedParentKey ~= ""
      and (rcall("EXISTS", missedParentKey) == 1)) then
      local parentDependenciesKey = missedParentKey .. ":dependencies"
      local result = rcall("SREM", parentDependenciesKey, jobKey)
      if result > 0 then
        local pendingDependencies = rcall("SCARD", parentDependenciesKey)
        if pendingDependencies == 0 then
          local parentId = getJobIdFromKey(missedParentKey)
          local parentPrefix = getJobKeyPrefix(missedParentKey, parentId)
          local numRemovedElements = rcall("ZREM", parentPrefix .. "waiting-children", parentId)
          if numRemovedElements == 1 then
            if hard then
              if parentPrefix == baseKey then
                removeParentDependencyKey(missedParentKey, hard, nil, baseKey, nil)
                removeJobKeys(missedParentKey)
                if parentAttributes[2] then
                  rcall("DEL", parentPrefix .. "de:" .. parentAttributes[2])
                end
              else
                _moveParentToWait(parentPrefix, parentId)
              end
            else
              _moveParentToWait(parentPrefix, parentId, true)
            end
          end
        end
        return true
      end
    end
  end
  return false
end
local function removeJob(jobId, hard, baseKey, shouldRemoveDeduplicationKey)
  local jobKey = baseKey .. jobId
  removeParentDependencyKey(jobKey, hard, nil, baseKey)
  if shouldRemoveDeduplicationKey then
    local deduplicationId = rcall("HGET", jobKey, "deid")
    removeDeduplicationKeyIfNeededOnRemoval(baseKey, jobId, deduplicationId)
  end
  removeJobKeys(jobKey)
end
local function removeJobs(keys, hard, baseKey, max)
  for i, key in ipairs(keys) do
    removeJob(key, hard, baseKey, true --[[remove debounce key]])
  end
  return max - #keys
end
local function getListItems(keyName, max)
  return rcall('LRANGE', keyName, 0, max - 1)
end
local function removeListJobs(keyName, hard, baseKey, max, jobsToIgnore)
  local jobs = getListItems(keyName, max)
  if jobsToIgnore then
    jobs = filterOutJobsToIgnore(jobs, jobsToIgnore)
  end
  local count = removeJobs(jobs, hard, baseKey, max)
  rcall("LTRIM", keyName, #jobs, -1)
  return count
end
-- Includes
--[[
  Function to loop in batches.
  Just a bit of warning, some commands as ZREM
  could receive a maximum of 7000 parameters per call.
]]
local function batches(n, batchSize)
  local i = 0
  return function()
    local from = i * batchSize + 1
    i = i + 1
    if (from <= n) then
      local to = math.min(from + batchSize - 1, n)
      return from, to
    end
  end
end
--[[
  Function to get ZSet items.
]]
local function getZSetItems(keyName, max)
  return rcall('ZRANGE', keyName, 0, max - 1)
end
local function removeZSetJobs(keyName, hard, baseKey, max, jobsToIgnore)
  local jobs = getZSetItems(keyName, max)
  if jobsToIgnore then
    jobs = filterOutJobsToIgnore(jobs, jobsToIgnore)
  end
  local count = removeJobs(jobs, hard, baseKey, max)
  if(#jobs > 0) then
    for from, to in batches(#jobs, 7000) do
      rcall("ZREM", keyName, unpack(jobs, from, to))
    end
  end
  return count
end
-- We must not remove delayed jobs if they are associated to a job scheduler.
local scheduledJobs = {}
local jobSchedulers = rcall("ZRANGE", KEYS[5], 0, -1, "WITHSCORES")
-- For every job scheduler, get the current delayed job id.
for i = 1, #jobSchedulers, 2 do
    local jobSchedulerId = jobSchedulers[i]
    local jobSchedulerMillis = jobSchedulers[i + 1]
    local delayedJobId = "repeat:" .. jobSchedulerId .. ":" .. jobSchedulerMillis
    scheduledJobs[delayedJobId] = true
end
removeListJobs(KEYS[1], true, queueBaseKey, 0, scheduledJobs) -- wait
removeListJobs(KEYS[2], true, queueBaseKey, 0, scheduledJobs) -- paused
if ARGV[2] == "1" then
  removeZSetJobs(KEYS[3], true, queueBaseKey, 0, scheduledJobs) -- delayed
end
removeZSetJobs(KEYS[4], true, queueBaseKey, 0, scheduledJobs) -- prioritized
`,keys:5};e.s(["drain",0,tU],990304),e.i(990304);let tB={name:"extendLock",content:`--[[
  Extend lock and removes the job from the stalled set.
  Input:
    KEYS[1] 'lock',
    KEYS[2] 'stalled'
    ARGV[1]  token
    ARGV[2]  lock duration in milliseconds
    ARGV[3]  jobid
  Output:
    "1" if lock extended successfully.
]]
local rcall = redis.call
if rcall("GET", KEYS[1]) == ARGV[1] then
  --   if rcall("SET", KEYS[1], ARGV[1], "PX", ARGV[2], "XX") then
  if rcall("SET", KEYS[1], ARGV[1], "PX", ARGV[2]) then
    rcall("SREM", KEYS[2], ARGV[3])
    return 1
  end
end
return 0
`,keys:2};e.s(["extendLock",0,tB],883366),e.i(883366);let tG={name:"extendLocks",content:`--[[
  Extend locks for multiple jobs and remove them from the stalled set if successful.
  Return the list of job IDs for which the operation failed.
  KEYS[1] = stalled key
  ARGV[1] = baseKey
  ARGV[2] = tokens
  ARGV[3] = jobIds
  ARGV[4] = lockDuration (ms)
  Output:
    An array of failed job IDs. If empty, all succeeded.
]]
local rcall = redis.call
local stalledKey = KEYS[1]
local baseKey = ARGV[1]
local tokens = cmsgpack.unpack(ARGV[2])
local jobIds = cmsgpack.unpack(ARGV[3])
local lockDuration = ARGV[4]
local jobCount = #jobIds
local failedJobs = {}
for i = 1, jobCount, 1 do
    local lockKey = baseKey .. jobIds[i] .. ':lock'
    local jobId = jobIds[i]
    local token = tokens[i]
    local currentToken = rcall("GET", lockKey)
    if currentToken then
        if currentToken == token then
            local setResult = rcall("SET", lockKey, token, "PX", lockDuration)
            if setResult then
                rcall("SREM", stalledKey, jobId)
            else
                table.insert(failedJobs, jobId)
            end
        else
            table.insert(failedJobs, jobId)
        end
    else
        table.insert(failedJobs, jobId)
    end
end
return failedJobs
`,keys:1};e.s(["extendLocks",0,tG],442227),e.i(442227);let t$={name:"getCounts",content:`--[[
  Get counts per provided states
    Input:
      KEYS[1]    'prefix'
      ARGV[1...] types
]]
local rcall = redis.call;
local prefix = KEYS[1]
local results = {}
for i = 1, #ARGV do
  local stateKey = prefix .. ARGV[i]
  if ARGV[i] == "wait" or ARGV[i] == "paused" then
    -- Markers in waitlist DEPRECATED in v5: Remove in v6.
    local marker = rcall("LINDEX", stateKey, -1)
    if marker and string.sub(marker, 1, 2) == "0:" then
      local count = rcall("LLEN", stateKey)
      if count > 1 then
        rcall("RPOP", stateKey)
        results[#results+1] = count-1
      else
        results[#results+1] = 0
      end
    else
      results[#results+1] = rcall("LLEN", stateKey)
    end
  elseif ARGV[i] == "active" then
    results[#results+1] = rcall("LLEN", stateKey)
  else
    results[#results+1] = rcall("ZCARD", stateKey)
  end
end
return results
`,keys:1};e.s(["getCounts",0,t$],866174),e.i(866174);let tY={name:"getCountsPerPriority",content:`--[[
  Get counts per provided states
    Input:
      KEYS[1] wait key
      KEYS[2] paused key
      KEYS[3] meta key
      KEYS[4] prioritized key
      ARGV[1...] priorities
]]
local rcall = redis.call
local results = {}
local waitKey = KEYS[1]
local pausedKey = KEYS[2]
local prioritizedKey = KEYS[4]
-- Includes
--[[
  Function to check for the meta.paused key to decide if we are paused or not
  (since an empty list and !EXISTS are not really the same).
]]
local function isQueuePaused(queueMetaKey)
  return rcall("HEXISTS", queueMetaKey, "paused") == 1
end
for i = 1, #ARGV do
  local priority = tonumber(ARGV[i])
  if priority == 0 then
    if isQueuePaused(KEYS[3]) then
      results[#results+1] = rcall("LLEN", pausedKey)
    else
      results[#results+1] = rcall("LLEN", waitKey)
    end
  else
    results[#results+1] = rcall("ZCOUNT", prioritizedKey,
      priority * 0x100000000, (priority + 1)  * 0x100000000 - 1)
  end
end
return results
`,keys:4};e.s(["getCountsPerPriority",0,tY],720774),e.i(720774);let tz={name:"getDependencyCounts",content:`--[[
  Get counts per child states
    Input:
      KEYS[1]    processed key
      KEYS[2]    unprocessed key
      KEYS[3]    ignored key
      KEYS[4]    failed key
      ARGV[1...] types
]]
local rcall = redis.call;
local processedKey = KEYS[1]
local unprocessedKey = KEYS[2]
local ignoredKey = KEYS[3]
local failedKey = KEYS[4]
local results = {}
for i = 1, #ARGV do
  if ARGV[i] == "processed" then
    results[#results+1] = rcall("HLEN", processedKey)
  elseif ARGV[i] == "unprocessed" then
    results[#results+1] = rcall("SCARD", unprocessedKey)
  elseif ARGV[i] == "ignored" then
    results[#results+1] = rcall("HLEN", ignoredKey)
  else
    results[#results+1] = rcall("ZCARD", failedKey)
  end
end
return results
`,keys:4};e.s(["getDependencyCounts",0,tz],809984),e.i(809984);let tQ={name:"getJobScheduler",content:`--[[
  Get job scheduler record.
  Input:
    KEYS[1] 'repeat' key
    ARGV[1] id
]]
local rcall = redis.call
local jobSchedulerKey = KEYS[1] .. ":" .. ARGV[1]
local score = rcall("ZSCORE", KEYS[1], ARGV[1])
if score then
  return {rcall("HGETALL", jobSchedulerKey), score} -- get job data
end
return {nil, nil}
`,keys:1};e.s(["getJobScheduler",0,tQ],443954),e.i(443954);let tW={name:"getMetrics",content:`--[[
  Get metrics
  Input:
    KEYS[1] 'metrics' key
    KEYS[2] 'metrics data' key
    ARGV[1] start index
    ARGV[2] end index
]]
local rcall = redis.call;
local metricsKey = KEYS[1]
local dataKey = KEYS[2]
local metrics = rcall("HMGET", metricsKey, "count", "prevTS", "prevCount")
local data = rcall("LRANGE", dataKey, tonumber(ARGV[1]), tonumber(ARGV[2]))
local numPoints = rcall("LLEN", dataKey)
return {metrics, data, numPoints}
`,keys:2};e.s(["getMetrics",0,tW],72237),e.i(72237);let tH={name:"getRanges",content:`--[[
  Get job ids per provided states
    Input:
      KEYS[1]    'prefix'
      ARGV[1]    start
      ARGV[2]    end
      ARGV[3]    asc
      ARGV[4...] types
]]
local rcall = redis.call
local prefix = KEYS[1]
local rangeStart = tonumber(ARGV[1])
local rangeEnd = tonumber(ARGV[2])
local asc = ARGV[3]
local results = {}
local function getRangeInList(listKey, asc, rangeStart, rangeEnd, results)
  if asc == "1" then
    local modifiedRangeStart
    local modifiedRangeEnd
    if rangeStart == -1 then
      modifiedRangeStart = 0
    else
      modifiedRangeStart = -(rangeStart + 1)
    end
    if rangeEnd == -1 then
      modifiedRangeEnd = 0
    else
      modifiedRangeEnd = -(rangeEnd + 1)
    end
    results[#results+1] = rcall("LRANGE", listKey,
      modifiedRangeEnd,
      modifiedRangeStart)
  else
    results[#results+1] = rcall("LRANGE", listKey, rangeStart, rangeEnd)
  end
end
for i = 4, #ARGV do
  local stateKey = prefix .. ARGV[i]
  if ARGV[i] == "wait" or ARGV[i] == "paused" then
    -- Markers in waitlist DEPRECATED in v5: Remove in v6.
    local marker = rcall("LINDEX", stateKey, -1)
    if marker and string.sub(marker, 1, 2) == "0:" then
      local count = rcall("LLEN", stateKey)
      if count > 1 then
        rcall("RPOP", stateKey)
        getRangeInList(stateKey, asc, rangeStart, rangeEnd, results)
      else
        results[#results+1] = {}
      end
    else
      getRangeInList(stateKey, asc, rangeStart, rangeEnd, results)
    end
  elseif ARGV[i] == "active" then
    getRangeInList(stateKey, asc, rangeStart, rangeEnd, results)
  else
    if asc == "1" then
      results[#results+1] = rcall("ZRANGE", stateKey, rangeStart, rangeEnd)
    else
      results[#results+1] = rcall("ZREVRANGE", stateKey, rangeStart, rangeEnd)
    end
  end
end
return results
`,keys:1};e.s(["getRanges",0,tH],264724),e.i(264724);let tZ={name:"getRateLimitTtl",content:`--[[
  Get rate limit ttl
    Input:
      KEYS[1] 'limiter'
      KEYS[2] 'meta'
      ARGV[1] maxJobs
]]
local rcall = redis.call
-- Includes
--[[
  Function to get current rate limit ttl.
]]
local function getRateLimitTTL(maxJobs, rateLimiterKey)
  if maxJobs and maxJobs <= tonumber(rcall("GET", rateLimiterKey) or 0) then
    local pttl = rcall("PTTL", rateLimiterKey)
    if pttl == 0 then
      rcall("DEL", rateLimiterKey)
    end
    if pttl > 0 then
      return pttl
    end
  end
  return 0
end
local rateLimiterKey = KEYS[1]
if ARGV[1] ~= "0" then
  return getRateLimitTTL(tonumber(ARGV[1]), rateLimiterKey)
else
  local rateLimitMax = rcall("HGET", KEYS[2], "max")
  if rateLimitMax then
    return getRateLimitTTL(tonumber(rateLimitMax), rateLimiterKey)
  end
  return rcall("PTTL", rateLimiterKey)
end
`,keys:2};e.s(["getRateLimitTtl",0,tZ],791340),e.i(791340);let tX={name:"getState",content:`--[[
  Get a job state
  Input: 
    KEYS[1] 'completed' key,
    KEYS[2] 'failed' key
    KEYS[3] 'delayed' key
    KEYS[4] 'active' key
    KEYS[5] 'wait' key
    KEYS[6] 'paused' key
    KEYS[7] 'waiting-children' key
    KEYS[8] 'prioritized' key
    ARGV[1] job id
  Output:
    'completed'
    'failed'
    'delayed'
    'active'
    'prioritized'
    'waiting'
    'waiting-children'
    'unknown'
]]
local rcall = redis.call
if rcall("ZSCORE", KEYS[1], ARGV[1]) then
  return "completed"
end
if rcall("ZSCORE", KEYS[2], ARGV[1]) then
  return "failed"
end
if rcall("ZSCORE", KEYS[3], ARGV[1]) then
  return "delayed"
end
if rcall("ZSCORE", KEYS[8], ARGV[1]) then
  return "prioritized"
end
-- Includes
--[[
  Function to check if an item belongs to a list.
]]
local function checkItemInList(list, item)
  for _, v in pairs(list) do
    if v == item then
      return 1
    end
  end
  return nil
end
local active_items = rcall("LRANGE", KEYS[4] , 0, -1)
if checkItemInList(active_items, ARGV[1]) ~= nil then
  return "active"
end
local wait_items = rcall("LRANGE", KEYS[5] , 0, -1)
if checkItemInList(wait_items, ARGV[1]) ~= nil then
  return "waiting"
end
local paused_items = rcall("LRANGE", KEYS[6] , 0, -1)
if checkItemInList(paused_items, ARGV[1]) ~= nil then
  return "waiting"
end
if rcall("ZSCORE", KEYS[7], ARGV[1]) then
  return "waiting-children"
end
return "unknown"
`,keys:8};e.s(["getState",0,tX],918245),e.i(918245);let t0={name:"getStateV2",content:`--[[
  Get a job state
  Input: 
    KEYS[1] 'completed' key,
    KEYS[2] 'failed' key
    KEYS[3] 'delayed' key
    KEYS[4] 'active' key
    KEYS[5] 'wait' key
    KEYS[6] 'paused' key
    KEYS[7] 'waiting-children' key
    KEYS[8] 'prioritized' key
    ARGV[1] job id
  Output:
    'completed'
    'failed'
    'delayed'
    'active'
    'waiting'
    'waiting-children'
    'unknown'
]]
local rcall = redis.call
if rcall("ZSCORE", KEYS[1], ARGV[1]) then
  return "completed"
end
if rcall("ZSCORE", KEYS[2], ARGV[1]) then
  return "failed"
end
if rcall("ZSCORE", KEYS[3], ARGV[1]) then
  return "delayed"
end
if rcall("ZSCORE", KEYS[8], ARGV[1]) then
  return "prioritized"
end
if rcall("LPOS", KEYS[4] , ARGV[1]) then
  return "active"
end
if rcall("LPOS", KEYS[5] , ARGV[1]) then
  return "waiting"
end
if rcall("LPOS", KEYS[6] , ARGV[1]) then
  return "waiting"
end
if rcall("ZSCORE", KEYS[7] , ARGV[1]) then
  return "waiting-children"
end
return "unknown"
`,keys:8};e.s(["getStateV2",0,t0],444447),e.i(444447);let t1={name:"isFinished",content:`--[[
  Checks if a job is finished (.i.e. is in the completed or failed set)
  Input: 
    KEYS[1] completed key
    KEYS[2] failed key
    KEYS[3] job key
    ARGV[1] job id
    ARGV[2] return value?
  Output:
    0 - Not finished.
    1 - Completed.
    2 - Failed.
   -1 - Missing job. 
]]
local rcall = redis.call
if rcall("EXISTS", KEYS[3]) ~= 1 then
  if ARGV[2] == "1" then
    return {-1,"Missing key for job " .. KEYS[3] .. ". isFinished"}
  end  
  return -1
end
if rcall("ZSCORE", KEYS[1], ARGV[1]) then
  if ARGV[2] == "1" then
    local returnValue = rcall("HGET", KEYS[3], "returnvalue")
    return {1,returnValue}
  end
  return 1
end
if rcall("ZSCORE", KEYS[2], ARGV[1]) then
  if ARGV[2] == "1" then
    local failedReason = rcall("HGET", KEYS[3], "failedReason")
    return {2,failedReason}
  end
  return 2
end
if ARGV[2] == "1" then
  return {0}
end
return 0
`,keys:3};e.s(["isFinished",0,t1],81950),e.i(81950);let t2={name:"isJobInList",content:`--[[
  Checks if job is in a given list.
  Input:
    KEYS[1]
    ARGV[1]
  Output:
    1 if element found in the list.
]]
-- Includes
--[[
  Function to check if an item belongs to a list.
]]
local function checkItemInList(list, item)
  for _, v in pairs(list) do
    if v == item then
      return 1
    end
  end
  return nil
end
local items = redis.call("LRANGE", KEYS[1] , 0, -1)
return checkItemInList(items, ARGV[1])
`,keys:1};e.s(["isJobInList",0,t2],900396),e.i(900396);let t3={name:"isMaxed",content:`--[[
  Checks if queue is maxed.
  Input:
    KEYS[1] meta key
    KEYS[2] active key
  Output:
    1 if element found in the list.
]]
local rcall = redis.call
-- Includes
--[[
  Function to check if queue is maxed or not.
]]
local function isQueueMaxed(queueMetaKey, activeKey)
  local maxConcurrency = rcall("HGET", queueMetaKey, "concurrency")
  if maxConcurrency then
    local activeCount = rcall("LLEN", activeKey)
    if activeCount >= tonumber(maxConcurrency) then
      return true
    end
  end
  return false
end
return isQueueMaxed(KEYS[1], KEYS[2])
`,keys:2};e.s(["isMaxed",0,t3],702623),e.i(702623);let t4={name:"moveJobFromActiveToWait",content:`--[[
  Function to move job from active state to wait.
  Input:
    KEYS[1]  active key
    KEYS[2]  wait key
    KEYS[3]  stalled key
    KEYS[4]  paused key
    KEYS[5]  meta key
    KEYS[6]  limiter key
    KEYS[7]  prioritized key
    KEYS[8]  marker key
    KEYS[9]  event key
    ARGV[1] job id
    ARGV[2] lock token
    ARGV[3] job id key
]]
local rcall = redis.call
-- Includes
--[[
  Function to add job in target list and add marker if needed.
]]
-- Includes
--[[
  Add marker if needed when a job is available.
]]
local function addBaseMarkerIfNeeded(markerKey, isPausedOrMaxed)
  if not isPausedOrMaxed then
    rcall("ZADD", markerKey, 0, "0")
  end  
end
local function addJobInTargetList(targetKey, markerKey, pushCmd, isPausedOrMaxed, jobId)
  rcall(pushCmd, targetKey, jobId)
  addBaseMarkerIfNeeded(markerKey, isPausedOrMaxed)
end
--[[
  Function to push back job considering priority in front of same prioritized jobs.
]]
local function pushBackJobWithPriority(prioritizedKey, priority, jobId)
  -- in order to put it at front of same prioritized jobs
  -- we consider prioritized counter as 0
  local score = priority * 0x100000000
  rcall("ZADD", prioritizedKey, score, jobId)
end
--[[
  Function to get max events value or set by default 10000.
]]
local function getOrSetMaxEvents(metaKey)
  local maxEvents = rcall("HGET", metaKey, "opts.maxLenEvents")
  if not maxEvents then
    maxEvents = 10000
    rcall("HSET", metaKey, "opts.maxLenEvents", maxEvents)
  end
  return maxEvents
end
--[[
  Function to check for the meta.paused key to decide if we are paused or not
  (since an empty list and !EXISTS are not really the same).
]]
local function getTargetQueueList(queueMetaKey, activeKey, waitKey, pausedKey)
  local queueAttributes = rcall("HMGET", queueMetaKey, "paused", "concurrency", "max", "duration")
  if queueAttributes[1] then
    return pausedKey, true, queueAttributes[3], queueAttributes[4]
  else
    if queueAttributes[2] then
      local activeCount = rcall("LLEN", activeKey)
      if activeCount >= tonumber(queueAttributes[2]) then
        return waitKey, true, queueAttributes[3], queueAttributes[4]
      else
        return waitKey, false, queueAttributes[3], queueAttributes[4]
      end
    end
  end
  return waitKey, false, queueAttributes[3], queueAttributes[4]
end
local function removeLock(jobKey, stalledKey, token, jobId)
  if token ~= "0" then
    local lockKey = jobKey .. ':lock'
    local lockToken = rcall("GET", lockKey)
    if lockToken == token then
      rcall("DEL", lockKey)
      rcall("SREM", stalledKey, jobId)
    else
      if lockToken then
        -- Lock exists but token does not match
        return -6
      else
        -- Lock is missing completely
        return -2
      end
    end
  end
  return 0
end
local jobId = ARGV[1]
local token = ARGV[2]
local jobKey = ARGV[3]
if rcall("EXISTS", jobKey) == 0 then
  return -1
end
local errorCode = removeLock(jobKey, KEYS[3], token, jobId)
if errorCode < 0 then
  return errorCode
end
local metaKey = KEYS[5]
local removed = rcall("LREM", KEYS[1], 1, jobId)
if removed > 0 then
  local target, isPausedOrMaxed = getTargetQueueList(metaKey, KEYS[1], KEYS[2], KEYS[4])
  local priority = tonumber(rcall("HGET", ARGV[3], "priority")) or 0
  if priority > 0 then
    pushBackJobWithPriority(KEYS[7], priority, jobId)
  else
    addJobInTargetList(target, KEYS[8], "RPUSH", isPausedOrMaxed, jobId)
  end
  local maxEvents = getOrSetMaxEvents(metaKey)
  -- Emit waiting event
  rcall("XADD", KEYS[9], "MAXLEN", "~", maxEvents, "*", "event", "waiting",
    "jobId", jobId, "prev", "active")
end
local pttl = rcall("PTTL", KEYS[6])
if pttl > 0 then
  return pttl
else
  return 0
end
`,keys:9};e.s(["moveJobFromActiveToWait",0,t4],831593),e.i(831593);let t6={name:"moveJobsToWait",content:`--[[
  Move completed, failed or delayed jobs to wait.
  Note: Does not support jobs with priorities.
  Input:
    KEYS[1] base key
    KEYS[2] events stream
    KEYS[3] state key (failed, completed, delayed)
    KEYS[4] 'wait'
    KEYS[5] 'paused'
    KEYS[6] 'meta'
    KEYS[7] 'active'
    KEYS[8] 'marker'
    ARGV[1] count
    ARGV[2] timestamp
    ARGV[3] prev state
  Output:
    1  means the operation is not completed
    0  means the operation is completed
]]
local maxCount = tonumber(ARGV[1])
local timestamp = tonumber(ARGV[2])
local rcall = redis.call;
-- Includes
--[[
  Add marker if needed when a job is available.
]]
local function addBaseMarkerIfNeeded(markerKey, isPausedOrMaxed)
  if not isPausedOrMaxed then
    rcall("ZADD", markerKey, 0, "0")
  end  
end
--[[
  Function to loop in batches.
  Just a bit of warning, some commands as ZREM
  could receive a maximum of 7000 parameters per call.
]]
local function batches(n, batchSize)
  local i = 0
  return function()
    local from = i * batchSize + 1
    i = i + 1
    if (from <= n) then
      local to = math.min(from + batchSize - 1, n)
      return from, to
    end
  end
end
--[[
  Function to get max events value or set by default 10000.
]]
local function getOrSetMaxEvents(metaKey)
  local maxEvents = rcall("HGET", metaKey, "opts.maxLenEvents")
  if not maxEvents then
    maxEvents = 10000
    rcall("HSET", metaKey, "opts.maxLenEvents", maxEvents)
  end
  return maxEvents
end
--[[
  Function to check for the meta.paused key to decide if we are paused or not
  (since an empty list and !EXISTS are not really the same).
]]
local function getTargetQueueList(queueMetaKey, activeKey, waitKey, pausedKey)
  local queueAttributes = rcall("HMGET", queueMetaKey, "paused", "concurrency", "max", "duration")
  if queueAttributes[1] then
    return pausedKey, true, queueAttributes[3], queueAttributes[4]
  else
    if queueAttributes[2] then
      local activeCount = rcall("LLEN", activeKey)
      if activeCount >= tonumber(queueAttributes[2]) then
        return waitKey, true, queueAttributes[3], queueAttributes[4]
      else
        return waitKey, false, queueAttributes[3], queueAttributes[4]
      end
    end
  end
  return waitKey, false, queueAttributes[3], queueAttributes[4]
end
local metaKey = KEYS[6]
local target, isPausedOrMaxed = getTargetQueueList(metaKey, KEYS[7], KEYS[4], KEYS[5])
local jobs = rcall('ZRANGEBYSCORE', KEYS[3], 0, timestamp, 'LIMIT', 0, maxCount)
if (#jobs > 0) then
    if ARGV[3] == "failed" then
        for i, key in ipairs(jobs) do
            local jobKey = KEYS[1] .. key
            rcall("HDEL", jobKey, "finishedOn", "processedOn", "failedReason")
        end
    elseif ARGV[3] == "completed" then
        for i, key in ipairs(jobs) do
            local jobKey = KEYS[1] .. key
            rcall("HDEL", jobKey, "finishedOn", "processedOn", "returnvalue")
        end
    end
    local maxEvents = getOrSetMaxEvents(metaKey)
    for i, key in ipairs(jobs) do
        -- Emit waiting event
        rcall("XADD", KEYS[2], "MAXLEN", "~", maxEvents, "*", "event",
              "waiting", "jobId", key, "prev", ARGV[3]);
    end
    for from, to in batches(#jobs, 7000) do
        rcall("ZREM", KEYS[3], unpack(jobs, from, to))
        rcall("LPUSH", target, unpack(jobs, from, to))
    end
    addBaseMarkerIfNeeded(KEYS[8], isPausedOrMaxed)
end
maxCount = maxCount - #jobs
if (maxCount <= 0) then return 1 end
return 0
`,keys:8};e.s(["moveJobsToWait",0,t6],36301),e.i(36301);let t5={name:"moveStalledJobsToWait",content:`--[[
  Move stalled jobs to wait.
    Input:
      KEYS[1] 'stalled' (SET)
      KEYS[2] 'wait',   (LIST)
      KEYS[3] 'active', (LIST)
      KEYS[4] 'stalled-check', (KEY)
      KEYS[5] 'meta', (KEY)
      KEYS[6] 'paused', (LIST)
      KEYS[7] 'marker'
      KEYS[8] 'event stream' (STREAM)
      KEYS[9] 'repeat' key
      ARGV[1]  Max stalled job count
      ARGV[2]  queue.toKey('')
      ARGV[3]  timestamp
      ARGV[4]  max check time
    Events:
      'stalled' with stalled job id.
]]
local rcall = redis.call
-- Includes
--[[
  Function to add job in target list and add marker if needed.
]]
-- Includes
--[[
  Add marker if needed when a job is available.
]]
local function addBaseMarkerIfNeeded(markerKey, isPausedOrMaxed)
  if not isPausedOrMaxed then
    rcall("ZADD", markerKey, 0, "0")
  end  
end
local function addJobInTargetList(targetKey, markerKey, pushCmd, isPausedOrMaxed, jobId)
  rcall(pushCmd, targetKey, jobId)
  addBaseMarkerIfNeeded(markerKey, isPausedOrMaxed)
end
--[[
  Function to loop in batches.
  Just a bit of warning, some commands as ZREM
  could receive a maximum of 7000 parameters per call.
]]
local function batches(n, batchSize)
  local i = 0
  return function()
    local from = i * batchSize + 1
    i = i + 1
    if (from <= n) then
      local to = math.min(from + batchSize - 1, n)
      return from, to
    end
  end
end
--[[
  Function to move job to wait to be picked up by a waiting worker.
]]
-- Includes
--[[
  Function to check for the meta.paused key to decide if we are paused or not
  (since an empty list and !EXISTS are not really the same).
]]
local function getTargetQueueList(queueMetaKey, activeKey, waitKey, pausedKey)
  local queueAttributes = rcall("HMGET", queueMetaKey, "paused", "concurrency", "max", "duration")
  if queueAttributes[1] then
    return pausedKey, true, queueAttributes[3], queueAttributes[4]
  else
    if queueAttributes[2] then
      local activeCount = rcall("LLEN", activeKey)
      if activeCount >= tonumber(queueAttributes[2]) then
        return waitKey, true, queueAttributes[3], queueAttributes[4]
      else
        return waitKey, false, queueAttributes[3], queueAttributes[4]
      end
    end
  end
  return waitKey, false, queueAttributes[3], queueAttributes[4]
end
local function moveJobToWait(metaKey, activeKey, waitKey, pausedKey, markerKey, eventStreamKey,
  jobId, pushCmd)
  local target, isPausedOrMaxed = getTargetQueueList(metaKey, activeKey, waitKey, pausedKey)
  addJobInTargetList(target, markerKey, pushCmd, isPausedOrMaxed, jobId)
  rcall("XADD", eventStreamKey, "*", "event", "waiting", "jobId", jobId, 'prev', 'active')
end
--[[
  Function to trim events, default 10000.
]]
-- Includes
--[[
  Function to get max events value or set by default 10000.
]]
local function getOrSetMaxEvents(metaKey)
  local maxEvents = rcall("HGET", metaKey, "opts.maxLenEvents")
  if not maxEvents then
    maxEvents = 10000
    rcall("HSET", metaKey, "opts.maxLenEvents", maxEvents)
  end
  return maxEvents
end
local function trimEvents(metaKey, eventStreamKey)
  local maxEvents = getOrSetMaxEvents(metaKey)
  if maxEvents then
    rcall("XTRIM", eventStreamKey, "MAXLEN", "~", maxEvents)
  else
    rcall("XTRIM", eventStreamKey, "MAXLEN", "~", 10000)
  end
end
local stalledKey = KEYS[1]
local waitKey = KEYS[2]
local activeKey = KEYS[3]
local stalledCheckKey = KEYS[4]
local metaKey = KEYS[5]
local pausedKey = KEYS[6]
local markerKey = KEYS[7]
local eventStreamKey = KEYS[8]
local repeatKey = KEYS[9]
local maxStalledJobCount = tonumber(ARGV[1])
local queueKeyPrefix = ARGV[2]
local timestamp = ARGV[3]
local maxCheckTime = ARGV[4]
if rcall("EXISTS", stalledCheckKey) == 1 then
    return {}
end
rcall("SET", stalledCheckKey, timestamp, "PX", maxCheckTime)
-- Trim events before emitting them to avoid trimming events emitted in this script
trimEvents(metaKey, eventStreamKey)
-- Move all stalled jobs to wait
local stalling = rcall('SMEMBERS', stalledKey)
local stalled = {}
if (#stalling > 0) then
    rcall('DEL', stalledKey)
    -- Remove from active list
    for i, jobId in ipairs(stalling) do
        -- Markers in waitlist DEPRECATED in v5: Remove in v6.
        if string.sub(jobId, 1, 2) == "0:" then
            -- If the jobId is a delay marker ID we just remove it.
            rcall("LREM", activeKey, 1, jobId)
        else
            local jobKey = queueKeyPrefix .. jobId
            -- Check that the lock is also missing, then we can handle this job as really stalled.
            if (rcall("EXISTS", jobKey .. ":lock") == 0) then
                --  Remove from the active queue.
                local removed = rcall("LREM", activeKey, 1, jobId)
                if (removed > 0) then
                    -- If this job has been stalled too many times, such as if it crashes the worker, then fail it.
                    local stalledCount = rcall("HINCRBY", jobKey, "stc", 1)
                    -- Check if this is a repeatable job by looking at job options
                    local jobSchedulerId = rcall("HGET", jobKey, "rjk")
                    local isRepeatableJob = false
                    if jobSchedulerId then
                        local schedulerKey = repeatKey .. ":" .. jobSchedulerId
                        if rcall("EXISTS", schedulerKey) == 1 then
                            isRepeatableJob = true
                        else
                            -- TODO: remove this check in v6, as it is only needed for legacy repeatable jobs
                            -- that stored the scheduler id in the job key but did not create the scheduler hash key
                            local prevMillis = rcall("ZSCORE", repeatKey, jobSchedulerId)
                            if prevMillis then
                                isRepeatableJob = true
                            end
                        end
                    end
                    -- Only fail job if it exceeds stall limit AND is not a repeatable job
                    if stalledCount > maxStalledJobCount and not isRepeatableJob then
                        local failedReason = "job stalled more than allowable limit"
                        rcall("HSET", jobKey, "defa", failedReason)
                    end
                    moveJobToWait(metaKey, activeKey, waitKey, pausedKey, markerKey, eventStreamKey, jobId,
                        "RPUSH")
                    -- Emit the stalled event
                    rcall("XADD", eventStreamKey, "*", "event", "stalled", "jobId", jobId)
                    table.insert(stalled, jobId)
                end
            end
        end
    end
end
-- Mark potentially stalled jobs
local active = rcall('LRANGE', activeKey, 0, -1)
if (#active > 0) then
    for from, to in batches(#active, 7000) do
        rcall('SADD', stalledKey, unpack(active, from, to))
    end
end
return stalled
`,keys:9};e.s(["moveStalledJobsToWait",0,t5],20364),e.i(20364);let t8={name:"moveToActive",content:`--[[
  Move next job to be processed to active, lock it and fetch its data. The job
  may be delayed, in that case we need to move it to the delayed set instead.
  This operation guarantees that the worker owns the job during the lock
  expiration time. The worker is responsible of keeping the lock fresh
  so that no other worker picks this job again.
  Input:
    KEYS[1] wait key
    KEYS[2] active key
    KEYS[3] prioritized key
    KEYS[4] stream events key
    KEYS[5] stalled key
    -- Rate limiting
    KEYS[6] rate limiter key
    KEYS[7] delayed key
    -- Delayed jobs
    KEYS[8] paused key
    KEYS[9] meta key
    KEYS[10] pc priority counter
    -- Marker
    KEYS[11] marker key
    -- Arguments
    ARGV[1] key prefix
    ARGV[2] timestamp
    ARGV[3] opts
    opts - token - lock token
    opts - lockDuration
    opts - limiter
    opts - name - worker name
]]
local rcall = redis.call
local waitKey = KEYS[1]
local activeKey = KEYS[2]
local eventStreamKey = KEYS[4]
local rateLimiterKey = KEYS[6]
local delayedKey = KEYS[7]
local opts = cmsgpack.unpack(ARGV[3])
-- Includes
--[[
  Function to return the next delayed job timestamp.
]]
local function getNextDelayedTimestamp(delayedKey)
  local result = rcall("ZRANGE", delayedKey, 0, 0, "WITHSCORES")
  if #result then
    local nextTimestamp = tonumber(result[2])
    if nextTimestamp ~= nil then
      return nextTimestamp / 0x1000
    end
  end
end
--[[
  Function to get current rate limit ttl.
]]
local function getRateLimitTTL(maxJobs, rateLimiterKey)
  if maxJobs and maxJobs <= tonumber(rcall("GET", rateLimiterKey) or 0) then
    local pttl = rcall("PTTL", rateLimiterKey)
    if pttl == 0 then
      rcall("DEL", rateLimiterKey)
    end
    if pttl > 0 then
      return pttl
    end
  end
  return 0
end
--[[
  Function to check for the meta.paused key to decide if we are paused or not
  (since an empty list and !EXISTS are not really the same).
]]
local function getTargetQueueList(queueMetaKey, activeKey, waitKey, pausedKey)
  local queueAttributes = rcall("HMGET", queueMetaKey, "paused", "concurrency", "max", "duration")
  if queueAttributes[1] then
    return pausedKey, true, queueAttributes[3], queueAttributes[4]
  else
    if queueAttributes[2] then
      local activeCount = rcall("LLEN", activeKey)
      if activeCount >= tonumber(queueAttributes[2]) then
        return waitKey, true, queueAttributes[3], queueAttributes[4]
      else
        return waitKey, false, queueAttributes[3], queueAttributes[4]
      end
    end
  end
  return waitKey, false, queueAttributes[3], queueAttributes[4]
end
--[[
  Function to move job from prioritized state to active.
]]
local function moveJobFromPrioritizedToActive(priorityKey, activeKey, priorityCounterKey)
  local prioritizedJob = rcall("ZPOPMIN", priorityKey)
  if #prioritizedJob > 0 then
    rcall("LPUSH", activeKey, prioritizedJob[1])
    return prioritizedJob[1]
  else
    rcall("DEL", priorityCounterKey)
  end
end
--[[
  Function to move job from wait state to active.
  Input:
    opts - token - lock token
    opts - lockDuration
    opts - limiter
]]
-- Includes
--[[
  Add marker if needed when a job is available.
]]
local function addBaseMarkerIfNeeded(markerKey, isPausedOrMaxed)
  if not isPausedOrMaxed then
    rcall("ZADD", markerKey, 0, "0")
  end  
end
local function prepareJobForProcessing(keyPrefix, rateLimiterKey, eventStreamKey,
    jobId, processedOn, maxJobs, limiterDuration, markerKey, opts)
  local jobKey = keyPrefix .. jobId
  -- Check if we need to perform rate limiting.
  if maxJobs then
    local jobCounter = tonumber(rcall("INCR", rateLimiterKey))
    if jobCounter == 1 then
      local integerDuration = math.floor(math.abs(limiterDuration))
      rcall("PEXPIRE", rateLimiterKey, integerDuration)
    end
  end
  -- get a lock
  if opts['token'] ~= "0" then
    local lockKey = jobKey .. ':lock'
    rcall("SET", lockKey, opts['token'], "PX", opts['lockDuration'])
  end
  local optionalValues = {}
  if opts['name'] then
    -- Set "processedBy" field to the worker name
    table.insert(optionalValues, "pb")
    table.insert(optionalValues, opts['name'])
  end
  rcall("XADD", eventStreamKey, "*", "event", "active", "jobId", jobId, "prev", "waiting")
  rcall("HMSET", jobKey, "processedOn", processedOn, unpack(optionalValues))
  rcall("HINCRBY", jobKey, "ats", 1)
  addBaseMarkerIfNeeded(markerKey, false)
  -- rate limit delay must be 0 in this case to prevent adding more delay
  -- when job that is moved to active needs to be processed
  return {rcall("HGETALL", jobKey), jobId, 0, 0} -- get job data
end
--[[
  Updates the delay set, by moving delayed jobs that should
  be processed now to "wait".
     Events:
      'waiting'
]]
-- Includes
--[[
  Function to add job in target list and add marker if needed.
]]
-- Includes
local function addJobInTargetList(targetKey, markerKey, pushCmd, isPausedOrMaxed, jobId)
  rcall(pushCmd, targetKey, jobId)
  addBaseMarkerIfNeeded(markerKey, isPausedOrMaxed)
end
--[[
  Function to add job considering priority.
]]
-- Includes
--[[
  Function to get priority score.
]]
local function getPriorityScore(priority, priorityCounterKey)
  local prioCounter = rcall("INCR", priorityCounterKey)
  return priority * 0x100000000 + prioCounter % 0x100000000
end
local function addJobWithPriority(markerKey, prioritizedKey, priority, jobId, priorityCounterKey,
  isPausedOrMaxed)
  local score = getPriorityScore(priority, priorityCounterKey)
  rcall("ZADD", prioritizedKey, score, jobId)
  addBaseMarkerIfNeeded(markerKey, isPausedOrMaxed)
end
-- Try to get as much as 1000 jobs at once
local function promoteDelayedJobs(delayedKey, markerKey, targetKey, prioritizedKey,
                                  eventStreamKey, prefix, timestamp, priorityCounterKey, isPaused)
    local jobs = rcall("ZRANGEBYSCORE", delayedKey, 0, (timestamp + 1) * 0x1000 - 1, "LIMIT", 0, 1000)
    if (#jobs > 0) then
        rcall("ZREM", delayedKey, unpack(jobs))
        for _, jobId in ipairs(jobs) do
            local jobKey = prefix .. jobId
            local priority =
                tonumber(rcall("HGET", jobKey, "priority")) or 0
            if priority == 0 then
                -- LIFO or FIFO
                rcall("LPUSH", targetKey, jobId)
            else
                local score = getPriorityScore(priority, priorityCounterKey)
                rcall("ZADD", prioritizedKey, score, jobId)
            end
            -- Emit waiting event
            rcall("XADD", eventStreamKey, "*", "event", "waiting", "jobId",
                  jobId, "prev", "delayed")
            rcall("HSET", jobKey, "delay", 0)
        end
        addBaseMarkerIfNeeded(markerKey, isPaused)
    end
end
local target, isPausedOrMaxed, rateLimitMax, rateLimitDuration = getTargetQueueList(KEYS[9],
    activeKey, waitKey, KEYS[8])
-- Check if there are delayed jobs that we can move to wait.
local markerKey = KEYS[11]
promoteDelayedJobs(delayedKey, markerKey, target, KEYS[3], eventStreamKey, ARGV[1],
                   ARGV[2], KEYS[10], isPausedOrMaxed)
local maxJobs = tonumber(rateLimitMax or (opts['limiter'] and opts['limiter']['max']))
local expireTime = getRateLimitTTL(maxJobs, rateLimiterKey)
-- Check if we are rate limited first.
if expireTime > 0 then return {0, 0, expireTime, 0} end
-- paused or maxed queue
if isPausedOrMaxed then return {0, 0, 0, 0} end
local limiterDuration = (opts['limiter'] and opts['limiter']['duration']) or rateLimitDuration
-- no job ID, try non-blocking move from wait to active
local jobId = rcall("RPOPLPUSH", waitKey, activeKey)
-- Markers in waitlist DEPRECATED in v5: Will be completely removed in v6.
if jobId and string.sub(jobId, 1, 2) == "0:" then
    rcall("LREM", activeKey, 1, jobId)
    jobId = rcall("RPOPLPUSH", waitKey, activeKey)
end
if jobId then
    return prepareJobForProcessing(ARGV[1], rateLimiterKey, eventStreamKey, jobId, ARGV[2],
                                   maxJobs, limiterDuration, markerKey, opts)
else
    jobId = moveJobFromPrioritizedToActive(KEYS[3], activeKey, KEYS[10])
    if jobId then
        return prepareJobForProcessing(ARGV[1], rateLimiterKey, eventStreamKey, jobId, ARGV[2],
                                       maxJobs, limiterDuration, markerKey, opts)
    end
end
-- Return the timestamp for the next delayed job if any.
local nextTimestamp = getNextDelayedTimestamp(delayedKey)
if nextTimestamp ~= nil then return {0, 0, 0, nextTimestamp} end
return {0, 0, 0, 0}
`,keys:11};e.s(["moveToActive",0,t8],875229),e.i(875229);let t9={name:"moveToDelayed",content:`--[[
  Moves job from active to delayed set.
  Input:
    KEYS[1] marker key
    KEYS[2] active key
    KEYS[3] prioritized key
    KEYS[4] delayed key
    KEYS[5] job key
    KEYS[6] events stream
    KEYS[7] meta key
    KEYS[8] stalled key
    KEYS[9] wait key
    KEYS[10] rate limiter key
    KEYS[11] paused key
    KEYS[12] pc priority counter
    ARGV[1] key prefix
    ARGV[2] timestamp
    ARGV[3] the id of the job
    ARGV[4] queue token
    ARGV[5] delay value
    ARGV[6] skip attempt
    ARGV[7] optional job fields to update
    ARGV[8] fetch next?
    ARGV[9] opts
  Output:
    0 - OK
   -1 - Missing job.
   -3 - Job not in active set.
  Events:
    - delayed key.
]]
local rcall = redis.call
-- Includes
--[[
  Add delay marker if needed.
]]
-- Includes
--[[
  Function to return the next delayed job timestamp.
]]
local function getNextDelayedTimestamp(delayedKey)
  local result = rcall("ZRANGE", delayedKey, 0, 0, "WITHSCORES")
  if #result then
    local nextTimestamp = tonumber(result[2])
    if nextTimestamp ~= nil then
      return nextTimestamp / 0x1000
    end
  end
end
local function addDelayMarkerIfNeeded(markerKey, delayedKey)
  local nextTimestamp = getNextDelayedTimestamp(delayedKey)
  if nextTimestamp ~= nil then
    -- Replace the score of the marker with the newest known
    -- next timestamp.
    rcall("ZADD", markerKey, nextTimestamp, "1")
  end
end
--[[
  Function to fetch the next job to process.
  Tries to get the next job to avoid an extra roundtrip if the queue is
  not closing and not rate limited.
  Input:
    waitKey - wait list key
    activeKey - active list key
    prioritizedKey - prioritized sorted set key
    eventStreamKey - event stream key
    rateLimiterKey - rate limiter key
    delayedKey - delayed sorted set key
    pausedKey - paused list key
    metaKey - meta hash key
    pcKey - priority counter key
    markerKey - marker key
    prefix - keys prefix
    timestamp - current timestamp
    opts - options table:
      token (required) - lock token used when locking jobs
      lockDuration (required) - lock duration for acquired jobs
      limiter (optional) - rate limiter options table (e.g. { max = number })
]]
-- Includes
--[[
  Function to get current rate limit ttl.
]]
local function getRateLimitTTL(maxJobs, rateLimiterKey)
  if maxJobs and maxJobs <= tonumber(rcall("GET", rateLimiterKey) or 0) then
    local pttl = rcall("PTTL", rateLimiterKey)
    if pttl == 0 then
      rcall("DEL", rateLimiterKey)
    end
    if pttl > 0 then
      return pttl
    end
  end
  return 0
end
--[[
  Function to check for the meta.paused key to decide if we are paused or not
  (since an empty list and !EXISTS are not really the same).
]]
local function getTargetQueueList(queueMetaKey, activeKey, waitKey, pausedKey)
  local queueAttributes = rcall("HMGET", queueMetaKey, "paused", "concurrency", "max", "duration")
  if queueAttributes[1] then
    return pausedKey, true, queueAttributes[3], queueAttributes[4]
  else
    if queueAttributes[2] then
      local activeCount = rcall("LLEN", activeKey)
      if activeCount >= tonumber(queueAttributes[2]) then
        return waitKey, true, queueAttributes[3], queueAttributes[4]
      else
        return waitKey, false, queueAttributes[3], queueAttributes[4]
      end
    end
  end
  return waitKey, false, queueAttributes[3], queueAttributes[4]
end
--[[
  Function to move job from prioritized state to active.
]]
local function moveJobFromPrioritizedToActive(priorityKey, activeKey, priorityCounterKey)
  local prioritizedJob = rcall("ZPOPMIN", priorityKey)
  if #prioritizedJob > 0 then
    rcall("LPUSH", activeKey, prioritizedJob[1])
    return prioritizedJob[1]
  else
    rcall("DEL", priorityCounterKey)
  end
end
--[[
  Function to move job from wait state to active.
  Input:
    opts - token - lock token
    opts - lockDuration
    opts - limiter
]]
-- Includes
--[[
  Add marker if needed when a job is available.
]]
local function addBaseMarkerIfNeeded(markerKey, isPausedOrMaxed)
  if not isPausedOrMaxed then
    rcall("ZADD", markerKey, 0, "0")
  end  
end
local function prepareJobForProcessing(keyPrefix, rateLimiterKey, eventStreamKey,
    jobId, processedOn, maxJobs, limiterDuration, markerKey, opts)
  local jobKey = keyPrefix .. jobId
  -- Check if we need to perform rate limiting.
  if maxJobs then
    local jobCounter = tonumber(rcall("INCR", rateLimiterKey))
    if jobCounter == 1 then
      local integerDuration = math.floor(math.abs(limiterDuration))
      rcall("PEXPIRE", rateLimiterKey, integerDuration)
    end
  end
  -- get a lock
  if opts['token'] ~= "0" then
    local lockKey = jobKey .. ':lock'
    rcall("SET", lockKey, opts['token'], "PX", opts['lockDuration'])
  end
  local optionalValues = {}
  if opts['name'] then
    -- Set "processedBy" field to the worker name
    table.insert(optionalValues, "pb")
    table.insert(optionalValues, opts['name'])
  end
  rcall("XADD", eventStreamKey, "*", "event", "active", "jobId", jobId, "prev", "waiting")
  rcall("HMSET", jobKey, "processedOn", processedOn, unpack(optionalValues))
  rcall("HINCRBY", jobKey, "ats", 1)
  addBaseMarkerIfNeeded(markerKey, false)
  -- rate limit delay must be 0 in this case to prevent adding more delay
  -- when job that is moved to active needs to be processed
  return {rcall("HGETALL", jobKey), jobId, 0, 0} -- get job data
end
--[[
  Updates the delay set, by moving delayed jobs that should
  be processed now to "wait".
     Events:
      'waiting'
]]
-- Includes
--[[
  Function to add job in target list and add marker if needed.
]]
-- Includes
local function addJobInTargetList(targetKey, markerKey, pushCmd, isPausedOrMaxed, jobId)
  rcall(pushCmd, targetKey, jobId)
  addBaseMarkerIfNeeded(markerKey, isPausedOrMaxed)
end
--[[
  Function to add job considering priority.
]]
-- Includes
--[[
  Function to get priority score.
]]
local function getPriorityScore(priority, priorityCounterKey)
  local prioCounter = rcall("INCR", priorityCounterKey)
  return priority * 0x100000000 + prioCounter % 0x100000000
end
local function addJobWithPriority(markerKey, prioritizedKey, priority, jobId, priorityCounterKey,
  isPausedOrMaxed)
  local score = getPriorityScore(priority, priorityCounterKey)
  rcall("ZADD", prioritizedKey, score, jobId)
  addBaseMarkerIfNeeded(markerKey, isPausedOrMaxed)
end
-- Try to get as much as 1000 jobs at once
local function promoteDelayedJobs(delayedKey, markerKey, targetKey, prioritizedKey,
                                  eventStreamKey, prefix, timestamp, priorityCounterKey, isPaused)
    local jobs = rcall("ZRANGEBYSCORE", delayedKey, 0, (timestamp + 1) * 0x1000 - 1, "LIMIT", 0, 1000)
    if (#jobs > 0) then
        rcall("ZREM", delayedKey, unpack(jobs))
        for _, jobId in ipairs(jobs) do
            local jobKey = prefix .. jobId
            local priority =
                tonumber(rcall("HGET", jobKey, "priority")) or 0
            if priority == 0 then
                -- LIFO or FIFO
                rcall("LPUSH", targetKey, jobId)
            else
                local score = getPriorityScore(priority, priorityCounterKey)
                rcall("ZADD", prioritizedKey, score, jobId)
            end
            -- Emit waiting event
            rcall("XADD", eventStreamKey, "*", "event", "waiting", "jobId",
                  jobId, "prev", "delayed")
            rcall("HSET", jobKey, "delay", 0)
        end
        addBaseMarkerIfNeeded(markerKey, isPaused)
    end
end
local function fetchNextJob(waitKey, activeKey, prioritizedKey, eventStreamKey,
    rateLimiterKey, delayedKey, pausedKey, metaKey, pcKey, markerKey, prefix,
    timestamp, opts)
    local target, isPausedOrMaxed, rateLimitMax, rateLimitDuration =
        getTargetQueueList(metaKey, activeKey, waitKey, pausedKey)
    -- Check if there are delayed jobs that can be promoted
    promoteDelayedJobs(delayedKey, markerKey, target, prioritizedKey,
        eventStreamKey, prefix, timestamp, pcKey, isPausedOrMaxed)
    local maxJobs = tonumber(rateLimitMax or (opts['limiter'] and opts['limiter']['max']))
    -- Check if we are rate limited first.
    local expireTime = getRateLimitTTL(maxJobs, rateLimiterKey)
    if expireTime > 0 then
        return {0, 0, expireTime, 0}
    end
    -- paused or maxed queue
    if isPausedOrMaxed then
        return {0, 0, 0, 0}
    end
    local limiterDuration = (opts['limiter'] and opts['limiter']['duration']) or rateLimitDuration
    local jobId = rcall("RPOPLPUSH", waitKey, activeKey)
    if jobId then
        -- Markers in waitlist DEPRECATED in v5: Remove in v6.
        if string.sub(jobId, 1, 2) == "0:" then
            rcall("LREM", activeKey, 1, jobId)
            -- If jobId is special ID 0:delay (delay greater than 0), then there is no job to process
            -- but if ID is 0:0, then there is at least 1 prioritized job to process
            if jobId == "0:0" then
                jobId = moveJobFromPrioritizedToActive(prioritizedKey, activeKey, pcKey)
                return prepareJobForProcessing(prefix, rateLimiterKey,
                    eventStreamKey, jobId, timestamp, maxJobs,
                    limiterDuration, markerKey, opts)
            end
        else
            return prepareJobForProcessing(prefix, rateLimiterKey,
                eventStreamKey, jobId, timestamp, maxJobs,
                limiterDuration, markerKey, opts)
        end
    else
        jobId = moveJobFromPrioritizedToActive(prioritizedKey, activeKey, pcKey)
        if jobId then
            return prepareJobForProcessing(prefix, rateLimiterKey,
                eventStreamKey, jobId, timestamp, maxJobs,
                limiterDuration, markerKey, opts)
        end
    end
    -- Return the timestamp for the next delayed job if any.
    local nextTimestamp = getNextDelayedTimestamp(delayedKey)
    if nextTimestamp ~= nil then
        -- The result is guaranteed to be positive, since the
        -- ZRANGEBYSCORE command would have return a job otherwise.
        return {0, 0, 0, nextTimestamp}
    end
end
--[[
  Bake in the job id first 12 bits into the timestamp
  to guarantee correct execution order of delayed jobs
  (up to 4096 jobs per given timestamp or 4096 jobs apart per timestamp)
  WARNING: Jobs that are so far apart that they wrap around will cause FIFO to fail
]]
local function getDelayedScore(delayedKey, timestamp, delay)
  local delayedTimestamp = (delay > 0 and (tonumber(timestamp) + delay)) or tonumber(timestamp)
  local minScore = delayedTimestamp * 0x1000
  local maxScore = (delayedTimestamp + 1 ) * 0x1000 - 1
  local result = rcall("ZREVRANGEBYSCORE", delayedKey, maxScore,
    minScore, "WITHSCORES","LIMIT", 0, 1)
  if #result then
    local currentMaxScore = tonumber(result[2])
    if currentMaxScore ~= nil then
      if currentMaxScore >= maxScore then
        return maxScore, delayedTimestamp
      else
        return currentMaxScore + 1, delayedTimestamp
      end
    end
  end
  return minScore, delayedTimestamp
end
--[[
  Function to get max events value or set by default 10000.
]]
local function getOrSetMaxEvents(metaKey)
  local maxEvents = rcall("HGET", metaKey, "opts.maxLenEvents")
  if not maxEvents then
    maxEvents = 10000
    rcall("HSET", metaKey, "opts.maxLenEvents", maxEvents)
  end
  return maxEvents
end
local function removeLock(jobKey, stalledKey, token, jobId)
  if token ~= "0" then
    local lockKey = jobKey .. ':lock'
    local lockToken = rcall("GET", lockKey)
    if lockToken == token then
      rcall("DEL", lockKey)
      rcall("SREM", stalledKey, jobId)
    else
      if lockToken then
        -- Lock exists but token does not match
        return -6
      else
        -- Lock is missing completely
        return -2
      end
    end
  end
  return 0
end
--[[
  Function to update a bunch of fields in a job.
]]
local function updateJobFields(jobKey, msgpackedFields)
  if msgpackedFields and #msgpackedFields > 0 then
    local fieldsToUpdate = cmsgpack.unpack(msgpackedFields)
    if fieldsToUpdate then
      rcall("HMSET", jobKey, unpack(fieldsToUpdate))
    end
  end
end
local jobKey = KEYS[5]
local markerKey = KEYS[1]
local metaKey = KEYS[7]
local token = ARGV[4] 
if rcall("EXISTS", jobKey) == 1 then
    local errorCode = removeLock(jobKey, KEYS[8], token, ARGV[3])
    if errorCode < 0 then
        return errorCode
    end
    updateJobFields(jobKey, ARGV[7])
    local delayedKey = KEYS[4]
    local jobId = ARGV[3]
    local delay = tonumber(ARGV[5])
    local numRemovedElements = rcall("LREM", KEYS[2], -1, jobId)
    if numRemovedElements < 1 then return -3 end
    local score, delayedTimestamp = getDelayedScore(delayedKey, ARGV[2], delay)
    if ARGV[6] == "0" then
        rcall("HINCRBY", jobKey, "atm", 1)
    end
    rcall("HSET", jobKey, "delay", ARGV[5])
    local maxEvents = getOrSetMaxEvents(metaKey)
    rcall("ZADD", delayedKey, score, jobId)
    rcall("XADD", KEYS[6], "MAXLEN", "~", maxEvents, "*", "event", "delayed",
          "jobId", jobId, "delay", delayedTimestamp)
    -- Try to get next job to avoid an extra roundtrip if the queue is not closing,
    -- and not rate limited.
    if (ARGV[8] == "1") then
        local opts = cmsgpack.unpack(ARGV[9])
        local result = fetchNextJob(KEYS[9], KEYS[2], KEYS[3], KEYS[6],
            KEYS[10], KEYS[4], KEYS[11], metaKey, KEYS[12], markerKey,
            ARGV[1], ARGV[2], opts)
        if result and type(result[1]) == "table" then
            return result
        end
    end
    -- Check if we need to push a marker job to wake up sleeping workers.
    addDelayMarkerIfNeeded(markerKey, delayedKey)
    return 0
else
    return -1
end
`,keys:12};e.s(["moveToDelayed",0,t9],700675),e.i(700675);let t7={name:"moveToFinished",content:`--[[
  Move job from active to a finished status (completed or failed)
  A job can only be moved to completed if it was active.
  The job must be locked before it can be moved to a finished status,
  and the lock must be released in this script.
    Input:
      KEYS[1] wait key
      KEYS[2] active key
      KEYS[3] prioritized key
      KEYS[4] event stream key
      KEYS[5] stalled key
      -- Rate limiting
      KEYS[6] rate limiter key
      KEYS[7] delayed key
      KEYS[8] paused key
      KEYS[9] meta key
      KEYS[10] pc priority counter
      KEYS[11] completed/failed key
      KEYS[12] jobId key
      KEYS[13] metrics key
      KEYS[14] marker key
      ARGV[1]  jobId
      ARGV[2]  timestamp
      ARGV[3]  msg property returnvalue / failedReason
      ARGV[4]  return value / failed reason
      ARGV[5]  target (completed/failed)
      ARGV[6]  fetch next?
      ARGV[7]  keys prefix
      ARGV[8]  opts
      ARGV[9]  job fields to update
      opts - token - lock token
      opts - keepJobs
      opts - lockDuration - lock duration in milliseconds
      opts - attempts max attempts
      opts - maxMetricsSize
      opts - fpof - fail parent on fail
      opts - cpof - continue parent on fail
      opts - idof - ignore dependency on fail
      opts - rdof - remove dependency on fail
      opts - name - worker name
    Output:
      0 OK
      -1 Missing key.
      -2 Missing lock.
      -3 Job not in active set
      -4 Job has pending children
      -6 Lock is not owned by this client
      -9 Job has failed children
    Events:
      'completed/failed'
]]
local rcall = redis.call
--- Includes
--[[
  Functions to collect metrics based on a current and previous count of jobs.
  Granularity is fixed at 1 minute.
]]
--[[
  Function to loop in batches.
  Just a bit of warning, some commands as ZREM
  could receive a maximum of 7000 parameters per call.
]]
local function batches(n, batchSize)
  local i = 0
  return function()
    local from = i * batchSize + 1
    i = i + 1
    if (from <= n) then
      local to = math.min(from + batchSize - 1, n)
      return from, to
    end
  end
end
local function collectMetrics(metaKey, dataPointsList, maxDataPoints,
                                 timestamp)
    -- Increment current count
    local count = rcall("HINCRBY", metaKey, "count", 1) - 1
    -- Compute how many data points we need to add to the list, N.
    local prevTS = rcall("HGET", metaKey, "prevTS")
    if not prevTS then
        -- If prevTS is nil, set it to the current timestamp
        rcall("HSET", metaKey, "prevTS", timestamp, "prevCount", 0)
        return
    end
    local N = math.min(math.floor(timestamp / 60000) - math.floor(prevTS / 60000), tonumber(maxDataPoints))
    if N > 0 then
        local delta = count - rcall("HGET", metaKey, "prevCount")
        -- If N > 1, add N-1 zeros to the list
        if N > 1 then
            local points = {}
            points[1] = delta
            for i = 2, N do
                points[i] = 0
            end
            for from, to in batches(#points, 7000) do
                rcall("LPUSH", dataPointsList, unpack(points, from, to))
            end
        else
            -- LPUSH delta to the list
            rcall("LPUSH", dataPointsList, delta)
        end
        -- LTRIM to keep list to its max size
        rcall("LTRIM", dataPointsList, 0, maxDataPoints - 1)
        -- update prev count with current count
        rcall("HSET", metaKey, "prevCount", count, "prevTS", timestamp)
    end
end
--[[
  Function to fetch the next job to process.
  Tries to get the next job to avoid an extra roundtrip if the queue is
  not closing and not rate limited.
  Input:
    waitKey - wait list key
    activeKey - active list key
    prioritizedKey - prioritized sorted set key
    eventStreamKey - event stream key
    rateLimiterKey - rate limiter key
    delayedKey - delayed sorted set key
    pausedKey - paused list key
    metaKey - meta hash key
    pcKey - priority counter key
    markerKey - marker key
    prefix - keys prefix
    timestamp - current timestamp
    opts - options table:
      token (required) - lock token used when locking jobs
      lockDuration (required) - lock duration for acquired jobs
      limiter (optional) - rate limiter options table (e.g. { max = number })
]]
-- Includes
--[[
  Function to return the next delayed job timestamp.
]]
local function getNextDelayedTimestamp(delayedKey)
  local result = rcall("ZRANGE", delayedKey, 0, 0, "WITHSCORES")
  if #result then
    local nextTimestamp = tonumber(result[2])
    if nextTimestamp ~= nil then
      return nextTimestamp / 0x1000
    end
  end
end
--[[
  Function to get current rate limit ttl.
]]
local function getRateLimitTTL(maxJobs, rateLimiterKey)
  if maxJobs and maxJobs <= tonumber(rcall("GET", rateLimiterKey) or 0) then
    local pttl = rcall("PTTL", rateLimiterKey)
    if pttl == 0 then
      rcall("DEL", rateLimiterKey)
    end
    if pttl > 0 then
      return pttl
    end
  end
  return 0
end
--[[
  Function to check for the meta.paused key to decide if we are paused or not
  (since an empty list and !EXISTS are not really the same).
]]
local function getTargetQueueList(queueMetaKey, activeKey, waitKey, pausedKey)
  local queueAttributes = rcall("HMGET", queueMetaKey, "paused", "concurrency", "max", "duration")
  if queueAttributes[1] then
    return pausedKey, true, queueAttributes[3], queueAttributes[4]
  else
    if queueAttributes[2] then
      local activeCount = rcall("LLEN", activeKey)
      if activeCount >= tonumber(queueAttributes[2]) then
        return waitKey, true, queueAttributes[3], queueAttributes[4]
      else
        return waitKey, false, queueAttributes[3], queueAttributes[4]
      end
    end
  end
  return waitKey, false, queueAttributes[3], queueAttributes[4]
end
--[[
  Function to move job from prioritized state to active.
]]
local function moveJobFromPrioritizedToActive(priorityKey, activeKey, priorityCounterKey)
  local prioritizedJob = rcall("ZPOPMIN", priorityKey)
  if #prioritizedJob > 0 then
    rcall("LPUSH", activeKey, prioritizedJob[1])
    return prioritizedJob[1]
  else
    rcall("DEL", priorityCounterKey)
  end
end
--[[
  Function to move job from wait state to active.
  Input:
    opts - token - lock token
    opts - lockDuration
    opts - limiter
]]
-- Includes
--[[
  Add marker if needed when a job is available.
]]
local function addBaseMarkerIfNeeded(markerKey, isPausedOrMaxed)
  if not isPausedOrMaxed then
    rcall("ZADD", markerKey, 0, "0")
  end  
end
local function prepareJobForProcessing(keyPrefix, rateLimiterKey, eventStreamKey,
    jobId, processedOn, maxJobs, limiterDuration, markerKey, opts)
  local jobKey = keyPrefix .. jobId
  -- Check if we need to perform rate limiting.
  if maxJobs then
    local jobCounter = tonumber(rcall("INCR", rateLimiterKey))
    if jobCounter == 1 then
      local integerDuration = math.floor(math.abs(limiterDuration))
      rcall("PEXPIRE", rateLimiterKey, integerDuration)
    end
  end
  -- get a lock
  if opts['token'] ~= "0" then
    local lockKey = jobKey .. ':lock'
    rcall("SET", lockKey, opts['token'], "PX", opts['lockDuration'])
  end
  local optionalValues = {}
  if opts['name'] then
    -- Set "processedBy" field to the worker name
    table.insert(optionalValues, "pb")
    table.insert(optionalValues, opts['name'])
  end
  rcall("XADD", eventStreamKey, "*", "event", "active", "jobId", jobId, "prev", "waiting")
  rcall("HMSET", jobKey, "processedOn", processedOn, unpack(optionalValues))
  rcall("HINCRBY", jobKey, "ats", 1)
  addBaseMarkerIfNeeded(markerKey, false)
  -- rate limit delay must be 0 in this case to prevent adding more delay
  -- when job that is moved to active needs to be processed
  return {rcall("HGETALL", jobKey), jobId, 0, 0} -- get job data
end
--[[
  Updates the delay set, by moving delayed jobs that should
  be processed now to "wait".
     Events:
      'waiting'
]]
-- Includes
--[[
  Function to add job in target list and add marker if needed.
]]
-- Includes
local function addJobInTargetList(targetKey, markerKey, pushCmd, isPausedOrMaxed, jobId)
  rcall(pushCmd, targetKey, jobId)
  addBaseMarkerIfNeeded(markerKey, isPausedOrMaxed)
end
--[[
  Function to add job considering priority.
]]
-- Includes
--[[
  Function to get priority score.
]]
local function getPriorityScore(priority, priorityCounterKey)
  local prioCounter = rcall("INCR", priorityCounterKey)
  return priority * 0x100000000 + prioCounter % 0x100000000
end
local function addJobWithPriority(markerKey, prioritizedKey, priority, jobId, priorityCounterKey,
  isPausedOrMaxed)
  local score = getPriorityScore(priority, priorityCounterKey)
  rcall("ZADD", prioritizedKey, score, jobId)
  addBaseMarkerIfNeeded(markerKey, isPausedOrMaxed)
end
-- Try to get as much as 1000 jobs at once
local function promoteDelayedJobs(delayedKey, markerKey, targetKey, prioritizedKey,
                                  eventStreamKey, prefix, timestamp, priorityCounterKey, isPaused)
    local jobs = rcall("ZRANGEBYSCORE", delayedKey, 0, (timestamp + 1) * 0x1000 - 1, "LIMIT", 0, 1000)
    if (#jobs > 0) then
        rcall("ZREM", delayedKey, unpack(jobs))
        for _, jobId in ipairs(jobs) do
            local jobKey = prefix .. jobId
            local priority =
                tonumber(rcall("HGET", jobKey, "priority")) or 0
            if priority == 0 then
                -- LIFO or FIFO
                rcall("LPUSH", targetKey, jobId)
            else
                local score = getPriorityScore(priority, priorityCounterKey)
                rcall("ZADD", prioritizedKey, score, jobId)
            end
            -- Emit waiting event
            rcall("XADD", eventStreamKey, "*", "event", "waiting", "jobId",
                  jobId, "prev", "delayed")
            rcall("HSET", jobKey, "delay", 0)
        end
        addBaseMarkerIfNeeded(markerKey, isPaused)
    end
end
local function fetchNextJob(waitKey, activeKey, prioritizedKey, eventStreamKey,
    rateLimiterKey, delayedKey, pausedKey, metaKey, pcKey, markerKey, prefix,
    timestamp, opts)
    local target, isPausedOrMaxed, rateLimitMax, rateLimitDuration =
        getTargetQueueList(metaKey, activeKey, waitKey, pausedKey)
    -- Check if there are delayed jobs that can be promoted
    promoteDelayedJobs(delayedKey, markerKey, target, prioritizedKey,
        eventStreamKey, prefix, timestamp, pcKey, isPausedOrMaxed)
    local maxJobs = tonumber(rateLimitMax or (opts['limiter'] and opts['limiter']['max']))
    -- Check if we are rate limited first.
    local expireTime = getRateLimitTTL(maxJobs, rateLimiterKey)
    if expireTime > 0 then
        return {0, 0, expireTime, 0}
    end
    -- paused or maxed queue
    if isPausedOrMaxed then
        return {0, 0, 0, 0}
    end
    local limiterDuration = (opts['limiter'] and opts['limiter']['duration']) or rateLimitDuration
    local jobId = rcall("RPOPLPUSH", waitKey, activeKey)
    if jobId then
        -- Markers in waitlist DEPRECATED in v5: Remove in v6.
        if string.sub(jobId, 1, 2) == "0:" then
            rcall("LREM", activeKey, 1, jobId)
            -- If jobId is special ID 0:delay (delay greater than 0), then there is no job to process
            -- but if ID is 0:0, then there is at least 1 prioritized job to process
            if jobId == "0:0" then
                jobId = moveJobFromPrioritizedToActive(prioritizedKey, activeKey, pcKey)
                return prepareJobForProcessing(prefix, rateLimiterKey,
                    eventStreamKey, jobId, timestamp, maxJobs,
                    limiterDuration, markerKey, opts)
            end
        else
            return prepareJobForProcessing(prefix, rateLimiterKey,
                eventStreamKey, jobId, timestamp, maxJobs,
                limiterDuration, markerKey, opts)
        end
    else
        jobId = moveJobFromPrioritizedToActive(prioritizedKey, activeKey, pcKey)
        if jobId then
            return prepareJobForProcessing(prefix, rateLimiterKey,
                eventStreamKey, jobId, timestamp, maxJobs,
                limiterDuration, markerKey, opts)
        end
    end
    -- Return the timestamp for the next delayed job if any.
    local nextTimestamp = getNextDelayedTimestamp(delayedKey)
    if nextTimestamp ~= nil then
        -- The result is guaranteed to be positive, since the
        -- ZRANGEBYSCORE command would have return a job otherwise.
        return {0, 0, 0, nextTimestamp}
    end
end
--[[
  Function to recursively move from waitingChildren to failed.
]]
-- Includes
--[[
  Validate and move parent to a wait status (waiting, delayed or prioritized)
  if no pending dependencies.
]]
-- Includes
--[[
  Validate and move parent to a wait status (waiting, delayed or prioritized) if needed.
]]
-- Includes
--[[
  Move parent to a wait status (wait, prioritized or delayed)
]]
-- Includes
--[[
  Add delay marker if needed.
]]
-- Includes
local function addDelayMarkerIfNeeded(markerKey, delayedKey)
  local nextTimestamp = getNextDelayedTimestamp(delayedKey)
  if nextTimestamp ~= nil then
    -- Replace the score of the marker with the newest known
    -- next timestamp.
    rcall("ZADD", markerKey, nextTimestamp, "1")
  end
end
--[[
  Function to check if queue is paused or maxed
  (since an empty list and !EXISTS are not really the same).
]]
local function isQueuePausedOrMaxed(queueMetaKey, activeKey)
  local queueAttributes = rcall("HMGET", queueMetaKey, "paused", "concurrency")
  if queueAttributes[1] then
    return true
  else
    if queueAttributes[2] then
      local activeCount = rcall("LLEN", activeKey)
      return activeCount >= tonumber(queueAttributes[2])
    end
  end
  return false
end
local function moveParentToWait(parentQueueKey, parentKey, parentId, timestamp)
    local parentWaitKey = parentQueueKey .. ":wait"
    local parentPausedKey = parentQueueKey .. ":paused"
    local parentActiveKey = parentQueueKey .. ":active"
    local parentMetaKey = parentQueueKey .. ":meta"
    local parentMarkerKey = parentQueueKey .. ":marker"
    local jobAttributes = rcall("HMGET", parentKey, "priority", "delay")
    local priority = tonumber(jobAttributes[1]) or 0
    local delay = tonumber(jobAttributes[2]) or 0
    if delay > 0 then
        local delayedTimestamp = tonumber(timestamp) + delay
        local score = delayedTimestamp * 0x1000
        local parentDelayedKey = parentQueueKey .. ":delayed"
        rcall("ZADD", parentDelayedKey, score, parentId)
        rcall("XADD", parentQueueKey .. ":events", "*", "event", "delayed", "jobId", parentId, "delay",
            delayedTimestamp)
        addDelayMarkerIfNeeded(parentMarkerKey, parentDelayedKey)
    else
        if priority == 0 then
            local parentTarget, isParentPausedOrMaxed = getTargetQueueList(parentMetaKey, parentActiveKey,
                parentWaitKey, parentPausedKey)
            addJobInTargetList(parentTarget, parentMarkerKey, "RPUSH", isParentPausedOrMaxed, parentId)
        else
            local isPausedOrMaxed = isQueuePausedOrMaxed(parentMetaKey, parentActiveKey)
            addJobWithPriority(parentMarkerKey, parentQueueKey .. ":prioritized", priority, parentId,
                parentQueueKey .. ":pc", isPausedOrMaxed)
        end
        rcall("XADD", parentQueueKey .. ":events", "*", "event", "waiting", "jobId", parentId, "prev",
            "waiting-children")
    end
end
local function moveParentToWaitIfNeeded(parentQueueKey, parentKey, parentId, timestamp)
  if rcall("EXISTS", parentKey) == 1 then
    local parentWaitingChildrenKey = parentQueueKey .. ":waiting-children"
    if rcall("ZSCORE", parentWaitingChildrenKey, parentId) then    
      rcall("ZREM", parentWaitingChildrenKey, parentId)
      moveParentToWait(parentQueueKey, parentKey, parentId, timestamp)
    end
  end
end
local function moveParentToWaitIfNoPendingDependencies(parentQueueKey, parentDependenciesKey, parentKey,
  parentId, timestamp)
  local doNotHavePendingDependencies = rcall("SCARD", parentDependenciesKey) == 0
  if doNotHavePendingDependencies then
    moveParentToWaitIfNeeded(parentQueueKey, parentKey, parentId, timestamp)
  end
end
local handleChildFailureAndMoveParentToWait = function (parentQueueKey, parentKey, parentId, jobIdKey, timestamp)
  if rcall("EXISTS", parentKey) == 1 then
    local parentWaitingChildrenKey = parentQueueKey .. ":waiting-children"
    local parentDelayedKey = parentQueueKey .. ":delayed"
    local parentWaitingChildrenOrDelayedKey
    if rcall("ZSCORE", parentWaitingChildrenKey, parentId) then
      parentWaitingChildrenOrDelayedKey = parentWaitingChildrenKey
    elseif rcall("ZSCORE", parentDelayedKey, parentId) then
      parentWaitingChildrenOrDelayedKey = parentDelayedKey
      rcall("HSET", parentKey, "delay", 0)
    end
    if parentWaitingChildrenOrDelayedKey then
      rcall("ZREM", parentWaitingChildrenOrDelayedKey, parentId)
      local deferredFailure = "child " .. jobIdKey .. " failed"
      rcall("HSET", parentKey, "defa", deferredFailure)
      moveParentToWait(parentQueueKey, parentKey, parentId, timestamp)
    else
      if not rcall("ZSCORE", parentQueueKey .. ":failed", parentId) then
        local deferredFailure = "child " .. jobIdKey .. " failed"
        rcall("HSET", parentKey, "defa", deferredFailure)
      end
    end
  end
end
local moveChildFromDependenciesIfNeeded = function (rawParentData, childKey, failedReason, timestamp)
  if rawParentData then
    local parentData = cjson.decode(rawParentData)
    local parentKey = parentData['queueKey'] .. ':' .. parentData['id']
    local parentDependenciesChildrenKey = parentKey .. ":dependencies"
    if parentData['fpof'] then
      if rcall("SREM", parentDependenciesChildrenKey, childKey) == 1 then
        local parentUnsuccessfulChildrenKey = parentKey .. ":unsuccessful"
        rcall("ZADD", parentUnsuccessfulChildrenKey, timestamp, childKey)
        handleChildFailureAndMoveParentToWait(
          parentData['queueKey'],
          parentKey,
          parentData['id'],
          childKey,
          timestamp
        )
      end
    elseif parentData['cpof'] then
      if rcall("SREM", parentDependenciesChildrenKey, childKey) == 1 then
        local parentFailedChildrenKey = parentKey .. ":failed"
        rcall("HSET", parentFailedChildrenKey, childKey, failedReason)
        moveParentToWaitIfNeeded(parentData['queueKey'], parentKey, parentData['id'], timestamp)
      end
    elseif parentData['idof'] or parentData['rdof'] then
      if rcall("SREM", parentDependenciesChildrenKey, childKey) == 1 then
        moveParentToWaitIfNoPendingDependencies(parentData['queueKey'], parentDependenciesChildrenKey,
          parentKey, parentData['id'], timestamp)
        if parentData['idof'] then
          local parentFailedChildrenKey = parentKey .. ":failed"
          rcall("HSET", parentFailedChildrenKey, childKey, failedReason)
        end
      end
    end
  end
end
--[[
  Function to remove deduplication key if needed
  when a job is moved to completed or failed states.
]]
local function removeDeduplicationKeyIfNeededOnFinalization(prefixKey,
  deduplicationId, jobId)
  if deduplicationId then
    local deduplicationKey = prefixKey .. "de:" .. deduplicationId
    local pttl = rcall("PTTL", deduplicationKey)
    if pttl == 0 then
      return rcall("DEL", deduplicationKey)
    end
    if pttl == -1 then
      local currentJobId = rcall('GET', deduplicationKey)
      if currentJobId and currentJobId == jobId then
        return rcall("DEL", deduplicationKey)
      end
    end
  end
end
--[[
  Function to remove job keys.
]]
local function removeJobKeys(jobKey)
  return rcall("DEL", jobKey, jobKey .. ':logs', jobKey .. ':dependencies',
    jobKey .. ':processed', jobKey .. ':failed', jobKey .. ':unsuccessful')
end
--[[
  Functions to remove jobs by max age.
]]
-- Includes
--[[
  Function to remove job.
]]
-- Includes
--[[
  Function to remove deduplication key if needed
  when a job is being removed.
]]
local function removeDeduplicationKeyIfNeededOnRemoval(prefixKey,
  jobId, deduplicationId)
  if deduplicationId then
    local deduplicationKey = prefixKey .. "de:" .. deduplicationId
    local currentJobId = rcall('GET', deduplicationKey)
    if currentJobId and currentJobId == jobId then
      rcall("DEL", deduplicationKey)
      -- Also clean up any pending dedup-next data for this dedup ID
      rcall("DEL", prefixKey .. "dn:" .. deduplicationId)
      return 1
    end
  end
end
--[[
  Check if this job has a parent. If so we will just remove it from
  the parent child list, but if it is the last child we should move the parent to "wait/paused"
  which requires code from "moveToFinished"
]]
-- Includes
--[[
  Functions to destructure job key.
  Just a bit of warning, these functions may be a bit slow and affect performance significantly.
]]
local getJobIdFromKey = function (jobKey)
  return string.match(jobKey, ".*:(.*)")
end
local getJobKeyPrefix = function (jobKey, jobId)
  return string.sub(jobKey, 0, #jobKey - #jobId)
end
local function _moveParentToWait(parentPrefix, parentId, emitEvent)
  local parentTarget, isPausedOrMaxed = getTargetQueueList(parentPrefix .. "meta", parentPrefix .. "active",
    parentPrefix .. "wait", parentPrefix .. "paused")
  addJobInTargetList(parentTarget, parentPrefix .. "marker", "RPUSH", isPausedOrMaxed, parentId)
  if emitEvent then
    local parentEventStream = parentPrefix .. "events"
    rcall("XADD", parentEventStream, "*", "event", "waiting", "jobId", parentId, "prev", "waiting-children")
  end
end
local function removeParentDependencyKey(jobKey, hard, parentKey, baseKey, debounceId)
  if parentKey then
    local parentDependenciesKey = parentKey .. ":dependencies"
    local result = rcall("SREM", parentDependenciesKey, jobKey)
    if result > 0 then
      local pendingDependencies = rcall("SCARD", parentDependenciesKey)
      if pendingDependencies == 0 then
        local parentId = getJobIdFromKey(parentKey)
        local parentPrefix = getJobKeyPrefix(parentKey, parentId)
        local numRemovedElements = rcall("ZREM", parentPrefix .. "waiting-children", parentId)
        if numRemovedElements == 1 then
          if hard then -- remove parent in same queue
            if parentPrefix == baseKey then
              removeParentDependencyKey(parentKey, hard, nil, baseKey, nil)
              removeJobKeys(parentKey)
              if debounceId then
                rcall("DEL", parentPrefix .. "de:" .. debounceId)
              end
            else
              _moveParentToWait(parentPrefix, parentId)
            end
          else
            _moveParentToWait(parentPrefix, parentId, true)
          end
        end
      end
      return true
    end
  else
    local parentAttributes = rcall("HMGET", jobKey, "parentKey", "deid")
    local missedParentKey = parentAttributes[1]
    if( (type(missedParentKey) == "string") and missedParentKey ~= ""
      and (rcall("EXISTS", missedParentKey) == 1)) then
      local parentDependenciesKey = missedParentKey .. ":dependencies"
      local result = rcall("SREM", parentDependenciesKey, jobKey)
      if result > 0 then
        local pendingDependencies = rcall("SCARD", parentDependenciesKey)
        if pendingDependencies == 0 then
          local parentId = getJobIdFromKey(missedParentKey)
          local parentPrefix = getJobKeyPrefix(missedParentKey, parentId)
          local numRemovedElements = rcall("ZREM", parentPrefix .. "waiting-children", parentId)
          if numRemovedElements == 1 then
            if hard then
              if parentPrefix == baseKey then
                removeParentDependencyKey(missedParentKey, hard, nil, baseKey, nil)
                removeJobKeys(missedParentKey)
                if parentAttributes[2] then
                  rcall("DEL", parentPrefix .. "de:" .. parentAttributes[2])
                end
              else
                _moveParentToWait(parentPrefix, parentId)
              end
            else
              _moveParentToWait(parentPrefix, parentId, true)
            end
          end
        end
        return true
      end
    end
  end
  return false
end
local function removeJob(jobId, hard, baseKey, shouldRemoveDeduplicationKey)
  local jobKey = baseKey .. jobId
  removeParentDependencyKey(jobKey, hard, nil, baseKey)
  if shouldRemoveDeduplicationKey then
    local deduplicationId = rcall("HGET", jobKey, "deid")
    removeDeduplicationKeyIfNeededOnRemoval(baseKey, jobId, deduplicationId)
  end
  removeJobKeys(jobKey)
end
local function removeJobsByMaxAge(timestamp, maxAge, targetSet, prefix, maxLimit)
  local start = timestamp - maxAge * 1000
  local jobIds = rcall("ZREVRANGEBYSCORE", targetSet, start, "-inf", "LIMIT", 0, maxLimit)
  for i, jobId in ipairs(jobIds) do
    removeJob(jobId, false, prefix, false --[[remove debounce key]])
  end
  if #jobIds > 0 then
    if #jobIds < maxLimit then
      rcall("ZREMRANGEBYSCORE", targetSet, "-inf", start)
    else
      for from, to in batches(#jobIds, 7000) do
        rcall("ZREM", targetSet, unpack(jobIds, from, to))
      end
    end
  end
end
--[[
  Functions to remove jobs by max count.
]]
-- Includes
local function removeJobsByMaxCount(maxCount, targetSet, prefix)
  local start = maxCount
  local jobIds = rcall("ZREVRANGE", targetSet, start, -1)
  for i, jobId in ipairs(jobIds) do
    removeJob(jobId, false, prefix, false --[[remove debounce key]])
  end
  rcall("ZREMRANGEBYRANK", targetSet, 0, -(maxCount + 1))
end
local function removeLock(jobKey, stalledKey, token, jobId)
  if token ~= "0" then
    local lockKey = jobKey .. ':lock'
    local lockToken = rcall("GET", lockKey)
    if lockToken == token then
      rcall("DEL", lockKey)
      rcall("SREM", stalledKey, jobId)
    else
      if lockToken then
        -- Lock exists but token does not match
        return -6
      else
        -- Lock is missing completely
        return -2
      end
    end
  end
  return 0
end
--[[
  Function to create a new job from stored dedup-next data
  when a deduplicated job with keepLastIfActive finishes.
  At most one next job is created per deduplication ID.
  Multiple triggers while active overwrite the dedup-next data,
  so only the latest data is used.
]]
-- Includes
--[[
  Function to get max events value or set by default 10000.
]]
local function getOrSetMaxEvents(metaKey)
  local maxEvents = rcall("HGET", metaKey, "opts.maxLenEvents")
  if not maxEvents then
    maxEvents = 10000
    rcall("HSET", metaKey, "opts.maxLenEvents", maxEvents)
  end
  return maxEvents
end
--[[
  Function to set the deduplication key for a job.
  Uses TTL from deduplication opts if provided.
]]
local function setDeduplicationKey(deduplicationKey, jobId, deduplicationOpts)
    local ttl = deduplicationOpts and deduplicationOpts['ttl']
    if ttl and ttl > 0 then
        rcall('SET', deduplicationKey, jobId, 'PX', ttl)
    else
        rcall('SET', deduplicationKey, jobId)
    end
end
--[[
  Shared helper to store a job and enqueue it into the appropriate list/set.
  Handles delayed, prioritized, and standard (LIFO/FIFO) jobs.
  Emits the appropriate event after enqueuing ("delayed" or "waiting").
  Returns delay, priority from storeJob.
]]
-- Includes
--[[
  Adds a delayed job to the queue by doing the following:
    - Creates a new job key with the job data.
    - adds to delayed zset.
    - Emits a global event 'delayed' if the job is delayed.
]]
-- Includes
--[[
  Bake in the job id first 12 bits into the timestamp
  to guarantee correct execution order of delayed jobs
  (up to 4096 jobs per given timestamp or 4096 jobs apart per timestamp)
  WARNING: Jobs that are so far apart that they wrap around will cause FIFO to fail
]]
local function getDelayedScore(delayedKey, timestamp, delay)
  local delayedTimestamp = (delay > 0 and (tonumber(timestamp) + delay)) or tonumber(timestamp)
  local minScore = delayedTimestamp * 0x1000
  local maxScore = (delayedTimestamp + 1 ) * 0x1000 - 1
  local result = rcall("ZREVRANGEBYSCORE", delayedKey, maxScore,
    minScore, "WITHSCORES","LIMIT", 0, 1)
  if #result then
    local currentMaxScore = tonumber(result[2])
    if currentMaxScore ~= nil then
      if currentMaxScore >= maxScore then
        return maxScore, delayedTimestamp
      else
        return currentMaxScore + 1, delayedTimestamp
      end
    end
  end
  return minScore, delayedTimestamp
end
local function addDelayedJob(jobId, delayedKey, eventsKey, timestamp,
  maxEvents, markerKey, delay)
  local score, delayedTimestamp = getDelayedScore(delayedKey, timestamp, tonumber(delay))
  rcall("ZADD", delayedKey, score, jobId)
  rcall("XADD", eventsKey, "MAXLEN", "~", maxEvents, "*", "event", "delayed",
    "jobId", jobId, "delay", delayedTimestamp)
  -- mark that a delayed job is available
  addDelayMarkerIfNeeded(markerKey, delayedKey)
end
--[[
  Function to store a job
]]
local function storeJob(eventsKey, jobIdKey, jobId, name, data, opts, timestamp,
                        parentKey, parentData, repeatJobKey)
    local jsonOpts = cjson.encode(opts)
    local delay = opts['delay'] or 0
    local priority = opts['priority'] or 0
    local debounceId = opts['de'] and opts['de']['id']
    local optionalValues = {}
    if parentKey ~= nil then
        table.insert(optionalValues, "parentKey")
        table.insert(optionalValues, parentKey)
        table.insert(optionalValues, "parent")
        table.insert(optionalValues, parentData)
    end
    if repeatJobKey then
        table.insert(optionalValues, "rjk")
        table.insert(optionalValues, repeatJobKey)
    end
    if debounceId then
        table.insert(optionalValues, "deid")
        table.insert(optionalValues, debounceId)
    end
    rcall("HMSET", jobIdKey, "name", name, "data", data, "opts", jsonOpts,
          "timestamp", timestamp, "delay", delay, "priority", priority,
          unpack(optionalValues))
    rcall("XADD", eventsKey, "*", "event", "added", "jobId", jobId, "name", name)
    return delay, priority
end
local function storeAndEnqueueJob(eventsKey, jobIdKey, jobId, name, data, opts,
    timestamp, parentKey, parentData, repeatJobKey, maxEvents,
    waitKey, pausedKey, activeKey, metaKey, prioritizedKey,
    priorityCounterKey, delayedKey, markerKey)
  local delay, priority = storeJob(eventsKey, jobIdKey, jobId, name, data,
      opts, timestamp, parentKey, parentData, repeatJobKey)
  if delay ~= 0 and delayedKey then
    addDelayedJob(jobId, delayedKey, eventsKey, timestamp, maxEvents, markerKey, delay)
  else
    local target, isPausedOrMaxed = getTargetQueueList(metaKey, activeKey, waitKey, pausedKey)
    if priority > 0 then
      addJobWithPriority(markerKey, prioritizedKey, priority, jobId,
          priorityCounterKey, isPausedOrMaxed)
    else
      local pushCmd = opts['lifo'] and 'RPUSH' or 'LPUSH'
      addJobInTargetList(target, markerKey, pushCmd, isPausedOrMaxed, jobId)
    end
    rcall("XADD", eventsKey, "MAXLEN", "~", maxEvents, "*", "event", "waiting",
        "jobId", jobId)
  end
  return delay, priority
end
local function requeueDeduplicatedJob(prefix, deduplicationId, eventStreamKey,
    metaKey, activeKey, waitKey, pausedKey, markerKey, prioritizedKey,
    priorityCounterKey, delayedKey, timestamp)
  local deduplicationNextKey = prefix .. "dn:" .. deduplicationId
  if rcall("EXISTS", deduplicationNextKey) == 1 then
    local nextData = rcall("HMGET", deduplicationNextKey,
        "name", "data", "opts", "pk", "pd", "pdk", "rjk", "jid")
    -- Always increment the counter to keep it monotonic
    local nextId = rcall("INCR", prefix .. "id") .. ""
    local storedJobId = nextData[8] -- index 8 = "jid" (8th field in the HMGET call above)
    local newJobId
    if storedJobId then
      newJobId = storedJobId
    else
      newJobId = nextId
    end
    local newJobIdKey = prefix .. newJobId
    local newOpts = cjson.decode(nextData[3])
    local deduplicationKey = prefix .. "de:" .. deduplicationId
    local parentKey = nextData[4] or nil
    local parentData = nextData[5] or nil
    local parentDependenciesKey = nextData[6] or nil
    local repeatJobKey = nextData[7] or nil
    -- Set dedup key for the new job (without TTL when keepLastIfActive,
    -- so the key outlives the job's active duration)
    local deOpts = newOpts['de']
    if deOpts and deOpts['keepLastIfActive'] then
      rcall('SET', deduplicationKey, newJobId)
    else
      setDeduplicationKey(deduplicationKey, newJobId, deOpts)
    end
    -- Store and enqueue using the shared helper (handles priority/lifo/delayed)
    local maxEvents = getOrSetMaxEvents(metaKey)
    storeAndEnqueueJob(eventStreamKey, newJobIdKey, newJobId, nextData[1], nextData[2],
        newOpts, timestamp, parentKey, parentData, repeatJobKey, maxEvents,
        waitKey, pausedKey, activeKey, metaKey, prioritizedKey,
        priorityCounterKey, delayedKey, markerKey)
    -- Register as child dependency if the job has a parent
    if parentDependenciesKey then
      rcall("SADD", parentDependenciesKey, newJobIdKey)
    end
    -- Only delete the dedup-next hash after the job is fully created,
    -- so that if any step above errors, the data is not permanently lost.
    rcall("DEL", deduplicationNextKey)
  end
end
--[[
  Function to trim events, default 10000.
]]
-- Includes
local function trimEvents(metaKey, eventStreamKey)
  local maxEvents = getOrSetMaxEvents(metaKey)
  if maxEvents then
    rcall("XTRIM", eventStreamKey, "MAXLEN", "~", maxEvents)
  else
    rcall("XTRIM", eventStreamKey, "MAXLEN", "~", 10000)
  end
end
--[[
  Validate and move or add dependencies to parent.
]]
-- Includes
local function updateParentDepsIfNeeded(parentKey, parentQueueKey, parentDependenciesKey,
  parentId, jobIdKey, returnvalue, timestamp )
  local processedSet = parentKey .. ":processed"
  rcall("HSET", processedSet, jobIdKey, returnvalue)
  moveParentToWaitIfNoPendingDependencies(parentQueueKey, parentDependenciesKey, parentKey, parentId, timestamp)
end
--[[
  Function to update a bunch of fields in a job.
]]
local function updateJobFields(jobKey, msgpackedFields)
  if msgpackedFields and #msgpackedFields > 0 then
    local fieldsToUpdate = cmsgpack.unpack(msgpackedFields)
    if fieldsToUpdate then
      rcall("HMSET", jobKey, unpack(fieldsToUpdate))
    end
  end
end
local jobIdKey = KEYS[12]
if rcall("EXISTS", jobIdKey) == 1 then -- Make sure job exists
    -- Make sure it does not have pending dependencies
    -- It must happen before removing lock
    if ARGV[5] == "completed" then
        if rcall("SCARD", jobIdKey .. ":dependencies") ~= 0 then
            return -4
        end
        if rcall("ZCARD", jobIdKey .. ":unsuccessful") ~= 0 then
            return -9
        end
    end
    local opts = cmsgpack.unpack(ARGV[8])
    local token = opts['token']
    local errorCode = removeLock(jobIdKey, KEYS[5], token, ARGV[1])
    if errorCode < 0 then
        return errorCode
    end
    updateJobFields(jobIdKey, ARGV[9]);
    local attempts = opts['attempts']
    local maxMetricsSize = opts['maxMetricsSize']
    local maxCount = opts['keepJobs']['count']
    local maxAge = opts['keepJobs']['age']
    local maxLimit = opts['keepJobs']['limit'] or 1000
    local jobAttributes = rcall("HMGET", jobIdKey, "parentKey", "parent", "deid")
    local parentKey = jobAttributes[1] or ""
    local parentId = ""
    local parentQueueKey = ""
    if jobAttributes[2] then -- TODO: need to revisit this logic if it's still needed
        local jsonDecodedParent = cjson.decode(jobAttributes[2])
        parentId = jsonDecodedParent['id']
        parentQueueKey = jsonDecodedParent['queueKey']
    end
    local jobId = ARGV[1]
    local timestamp = ARGV[2]
    -- Remove from active list (if not active we shall return error)
    local numRemovedElements = rcall("LREM", KEYS[2], -1, jobId)
    if (numRemovedElements < 1) then
        return -3
    end
    local eventStreamKey = KEYS[4]
    local metaKey = KEYS[9]
    -- Trim events before emitting them to avoid trimming events emitted in this script
    trimEvents(metaKey, eventStreamKey)
    local prefix = ARGV[7]
    removeDeduplicationKeyIfNeededOnFinalization(prefix, jobAttributes[3], jobId)
    -- Check if there is requeue data for this dedup ID (keepLastIfActive mode)
    if jobAttributes[3] then
      requeueDeduplicatedJob(prefix, jobAttributes[3], eventStreamKey,
          metaKey, KEYS[2], KEYS[1], KEYS[8], KEYS[14], KEYS[3], KEYS[10],
          KEYS[7], timestamp)
    end
    -- If job has a parent we need to
    -- 1) remove this job id from parents dependencies
    -- 2) move the job Id to parent "processed" set
    -- 3) push the results into parent "results" list
    -- 4) if parent's dependencies is empty, then move parent to "wait/paused". Note it may be a different queue!.
    if parentId == "" and parentKey ~= "" then
        parentId = getJobIdFromKey(parentKey)
        parentQueueKey = getJobKeyPrefix(parentKey, ":" .. parentId)
    end
    if parentId ~= "" then
        if ARGV[5] == "completed" then
            local dependenciesSet = parentKey .. ":dependencies"
            if rcall("SREM", dependenciesSet, jobIdKey) == 1 then
                updateParentDepsIfNeeded(parentKey, parentQueueKey, dependenciesSet, parentId, jobIdKey, ARGV[4],
                    timestamp)
            end
        else
            moveChildFromDependenciesIfNeeded(jobAttributes[2], jobIdKey, ARGV[4], timestamp)
        end
    end
    local attemptsMade = rcall("HINCRBY", jobIdKey, "atm", 1)
    -- Remove job?
    if maxCount ~= 0 then
        local targetSet = KEYS[11]
        -- Add to complete/failed set
        rcall("ZADD", targetSet, timestamp, jobId)
        rcall("HSET", jobIdKey, ARGV[3], ARGV[4], "finishedOn", timestamp)
        -- "returnvalue" / "failedReason" and "finishedOn"
        if ARGV[5] == "failed" then
            rcall("HDEL", jobIdKey, "defa")
        end
        -- Remove old jobs?
        if maxAge ~= nil then
            removeJobsByMaxAge(timestamp, maxAge, targetSet, prefix, maxLimit)
        end
        if maxCount ~= nil and maxCount > 0 then
            removeJobsByMaxCount(maxCount, targetSet, prefix)
        end
    else
        removeJobKeys(jobIdKey)
        if parentKey ~= "" then
            -- TODO: when a child is removed when finished, result or failure in parent
            -- must not be deleted, those value references should be deleted when the parent
            -- is deleted
            removeParentDependencyKey(jobIdKey, false, parentKey, jobAttributes[3])
        end
    end
    rcall("XADD", eventStreamKey, "*", "event", ARGV[5], "jobId", jobId, ARGV[3], ARGV[4], "prev", "active")
    if ARGV[5] == "failed" then
        if tonumber(attemptsMade) >= tonumber(attempts) then
            rcall("XADD", eventStreamKey, "*", "event", "retries-exhausted", "jobId", jobId, "attemptsMade",
                attemptsMade)
        end
    end
    -- Collect metrics
    if maxMetricsSize ~= "" then
        collectMetrics(KEYS[13], KEYS[13] .. ':data', maxMetricsSize, timestamp)
    end
    -- Try to get next job to avoid an extra roundtrip if the queue is not closing,
    -- and not rate limited.
    if (ARGV[6] == "1") then
        local result = fetchNextJob(KEYS[1], KEYS[2], KEYS[3], eventStreamKey,
            KEYS[6], KEYS[7], KEYS[8], metaKey, KEYS[10], KEYS[14], prefix,
            timestamp, opts)
        if result then
            return result
        end
    end
    local waitLen = rcall("LLEN", KEYS[1])
    if waitLen == 0 then
        local activeLen = rcall("LLEN", KEYS[2])
        if activeLen == 0 then
            local prioritizedLen = rcall("ZCARD", KEYS[3])
            if prioritizedLen == 0 then
                rcall("XADD", eventStreamKey, "*", "event", "drained")
            end
        end
    end
    return 0
else
    return -1
end
`,keys:14};e.s(["moveToFinished",0,t7],775967),e.i(775967);let re={name:"moveToWaitingChildren",content:`--[[
  Moves job from active to waiting children set.
  Input:
    KEYS[1] active key
    KEYS[2] wait-children key
    KEYS[3] job key
    KEYS[4] job dependencies key
    KEYS[5] job unsuccessful key
    KEYS[6] stalled key
    KEYS[7] events key
    ARGV[1] token
    ARGV[2] child key
    ARGV[3] timestamp
    ARGV[4] jobId
    ARGV[5] prefix
  Output:
    0 - OK
    1 - There are not pending dependencies.
   -1 - Missing job.
   -2 - Missing lock
   -3 - Job not in active set
   -9 - Job has failed children
]]
local rcall = redis.call
local activeKey = KEYS[1]
local waitingChildrenKey = KEYS[2]
local jobKey = KEYS[3]
local jobDependenciesKey = KEYS[4]
local jobUnsuccessfulKey = KEYS[5]
local stalledKey = KEYS[6]
local eventStreamKey = KEYS[7]
local token = ARGV[1]
local timestamp = ARGV[3]
local jobId = ARGV[4]
--- Includes
local function removeLock(jobKey, stalledKey, token, jobId)
  if token ~= "0" then
    local lockKey = jobKey .. ':lock'
    local lockToken = rcall("GET", lockKey)
    if lockToken == token then
      rcall("DEL", lockKey)
      rcall("SREM", stalledKey, jobId)
    else
      if lockToken then
        -- Lock exists but token does not match
        return -6
      else
        -- Lock is missing completely
        return -2
      end
    end
  end
  return 0
end
local function removeJobFromActive(activeKey, stalledKey, jobKey, jobId,
    token)
  local errorCode = removeLock(jobKey, stalledKey, token, jobId)
  if errorCode < 0 then
    return errorCode
  end
  local numRemovedElements = rcall("LREM", activeKey, -1, jobId)
  if numRemovedElements < 1 then
    return -3
  end
  return 0
end
local function moveToWaitingChildren(activeKey, waitingChildrenKey, stalledKey, eventStreamKey,
    jobKey, jobId, timestamp, token)
  local errorCode = removeJobFromActive(activeKey, stalledKey, jobKey, jobId, token)
  if errorCode < 0 then
    return errorCode
  end
  local score = tonumber(timestamp)
  rcall("ZADD", waitingChildrenKey, score, jobId)
  rcall("XADD", eventStreamKey, "*", "event", "waiting-children", "jobId", jobId, 'prev', 'active')
  return 0
end
if rcall("EXISTS", jobKey) == 1 then
  if rcall("ZCARD", jobUnsuccessfulKey) ~= 0 then
    return -9
  else
    if ARGV[2] ~= "" then
      if rcall("SISMEMBER", jobDependenciesKey, ARGV[2]) ~= 0 then
        return moveToWaitingChildren(activeKey, waitingChildrenKey, stalledKey, eventStreamKey,
          jobKey, jobId, timestamp, token)
      end
      return 1
    else
      if rcall("SCARD", jobDependenciesKey) ~= 0 then 
        return moveToWaitingChildren(activeKey, waitingChildrenKey, stalledKey, eventStreamKey,
          jobKey, jobId, timestamp, token)
      end
      return 1
    end    
  end
end
return -1
`,keys:7};e.s(["moveToWaitingChildren",0,re],786637),e.i(786637);let rt={name:"obliterate",content:`--[[
  Completely obliterates a queue and all of its contents
  This command completely destroys a queue including all of its jobs, current or past 
  leaving no trace of its existence. Since this script needs to iterate to find all the job
  keys, consider that this call may be slow for very large queues.
  The queue needs to be "paused" or it will return an error
  If the queue has currently active jobs then the script by default will return error,
  however this behaviour can be overridden using the 'force' option.
  Input:
    KEYS[1] meta
    KEYS[2] base
    ARGV[1] count
    ARGV[2] force
]]
local maxCount = tonumber(ARGV[1])
local baseKey = KEYS[2]
local rcall = redis.call
-- Includes
--[[
  Functions to remove jobs.
]]
-- Includes
--[[
  Function to remove job.
]]
-- Includes
--[[
  Function to remove deduplication key if needed
  when a job is being removed.
]]
local function removeDeduplicationKeyIfNeededOnRemoval(prefixKey,
  jobId, deduplicationId)
  if deduplicationId then
    local deduplicationKey = prefixKey .. "de:" .. deduplicationId
    local currentJobId = rcall('GET', deduplicationKey)
    if currentJobId and currentJobId == jobId then
      rcall("DEL", deduplicationKey)
      -- Also clean up any pending dedup-next data for this dedup ID
      rcall("DEL", prefixKey .. "dn:" .. deduplicationId)
      return 1
    end
  end
end
--[[
  Function to remove job keys.
]]
local function removeJobKeys(jobKey)
  return rcall("DEL", jobKey, jobKey .. ':logs', jobKey .. ':dependencies',
    jobKey .. ':processed', jobKey .. ':failed', jobKey .. ':unsuccessful')
end
--[[
  Check if this job has a parent. If so we will just remove it from
  the parent child list, but if it is the last child we should move the parent to "wait/paused"
  which requires code from "moveToFinished"
]]
-- Includes
--[[
  Function to add job in target list and add marker if needed.
]]
-- Includes
--[[
  Add marker if needed when a job is available.
]]
local function addBaseMarkerIfNeeded(markerKey, isPausedOrMaxed)
  if not isPausedOrMaxed then
    rcall("ZADD", markerKey, 0, "0")
  end  
end
local function addJobInTargetList(targetKey, markerKey, pushCmd, isPausedOrMaxed, jobId)
  rcall(pushCmd, targetKey, jobId)
  addBaseMarkerIfNeeded(markerKey, isPausedOrMaxed)
end
--[[
  Functions to destructure job key.
  Just a bit of warning, these functions may be a bit slow and affect performance significantly.
]]
local getJobIdFromKey = function (jobKey)
  return string.match(jobKey, ".*:(.*)")
end
local getJobKeyPrefix = function (jobKey, jobId)
  return string.sub(jobKey, 0, #jobKey - #jobId)
end
--[[
  Function to check for the meta.paused key to decide if we are paused or not
  (since an empty list and !EXISTS are not really the same).
]]
local function getTargetQueueList(queueMetaKey, activeKey, waitKey, pausedKey)
  local queueAttributes = rcall("HMGET", queueMetaKey, "paused", "concurrency", "max", "duration")
  if queueAttributes[1] then
    return pausedKey, true, queueAttributes[3], queueAttributes[4]
  else
    if queueAttributes[2] then
      local activeCount = rcall("LLEN", activeKey)
      if activeCount >= tonumber(queueAttributes[2]) then
        return waitKey, true, queueAttributes[3], queueAttributes[4]
      else
        return waitKey, false, queueAttributes[3], queueAttributes[4]
      end
    end
  end
  return waitKey, false, queueAttributes[3], queueAttributes[4]
end
local function _moveParentToWait(parentPrefix, parentId, emitEvent)
  local parentTarget, isPausedOrMaxed = getTargetQueueList(parentPrefix .. "meta", parentPrefix .. "active",
    parentPrefix .. "wait", parentPrefix .. "paused")
  addJobInTargetList(parentTarget, parentPrefix .. "marker", "RPUSH", isPausedOrMaxed, parentId)
  if emitEvent then
    local parentEventStream = parentPrefix .. "events"
    rcall("XADD", parentEventStream, "*", "event", "waiting", "jobId", parentId, "prev", "waiting-children")
  end
end
local function removeParentDependencyKey(jobKey, hard, parentKey, baseKey, debounceId)
  if parentKey then
    local parentDependenciesKey = parentKey .. ":dependencies"
    local result = rcall("SREM", parentDependenciesKey, jobKey)
    if result > 0 then
      local pendingDependencies = rcall("SCARD", parentDependenciesKey)
      if pendingDependencies == 0 then
        local parentId = getJobIdFromKey(parentKey)
        local parentPrefix = getJobKeyPrefix(parentKey, parentId)
        local numRemovedElements = rcall("ZREM", parentPrefix .. "waiting-children", parentId)
        if numRemovedElements == 1 then
          if hard then -- remove parent in same queue
            if parentPrefix == baseKey then
              removeParentDependencyKey(parentKey, hard, nil, baseKey, nil)
              removeJobKeys(parentKey)
              if debounceId then
                rcall("DEL", parentPrefix .. "de:" .. debounceId)
              end
            else
              _moveParentToWait(parentPrefix, parentId)
            end
          else
            _moveParentToWait(parentPrefix, parentId, true)
          end
        end
      end
      return true
    end
  else
    local parentAttributes = rcall("HMGET", jobKey, "parentKey", "deid")
    local missedParentKey = parentAttributes[1]
    if( (type(missedParentKey) == "string") and missedParentKey ~= ""
      and (rcall("EXISTS", missedParentKey) == 1)) then
      local parentDependenciesKey = missedParentKey .. ":dependencies"
      local result = rcall("SREM", parentDependenciesKey, jobKey)
      if result > 0 then
        local pendingDependencies = rcall("SCARD", parentDependenciesKey)
        if pendingDependencies == 0 then
          local parentId = getJobIdFromKey(missedParentKey)
          local parentPrefix = getJobKeyPrefix(missedParentKey, parentId)
          local numRemovedElements = rcall("ZREM", parentPrefix .. "waiting-children", parentId)
          if numRemovedElements == 1 then
            if hard then
              if parentPrefix == baseKey then
                removeParentDependencyKey(missedParentKey, hard, nil, baseKey, nil)
                removeJobKeys(missedParentKey)
                if parentAttributes[2] then
                  rcall("DEL", parentPrefix .. "de:" .. parentAttributes[2])
                end
              else
                _moveParentToWait(parentPrefix, parentId)
              end
            else
              _moveParentToWait(parentPrefix, parentId, true)
            end
          end
        end
        return true
      end
    end
  end
  return false
end
local function removeJob(jobId, hard, baseKey, shouldRemoveDeduplicationKey)
  local jobKey = baseKey .. jobId
  removeParentDependencyKey(jobKey, hard, nil, baseKey)
  if shouldRemoveDeduplicationKey then
    local deduplicationId = rcall("HGET", jobKey, "deid")
    removeDeduplicationKeyIfNeededOnRemoval(baseKey, jobId, deduplicationId)
  end
  removeJobKeys(jobKey)
end
local function removeJobs(keys, hard, baseKey, max)
  for i, key in ipairs(keys) do
    removeJob(key, hard, baseKey, true --[[remove debounce key]])
  end
  return max - #keys
end
--[[
  Functions to remove jobs.
]]
-- Includes
--[[
  Function to filter out jobs to ignore from a table.
]]
local function filterOutJobsToIgnore(jobs, jobsToIgnore)
  local filteredJobs = {}
  for i = 1, #jobs do
    if not jobsToIgnore[jobs[i]] then
      table.insert(filteredJobs, jobs[i])
    end
  end
  return filteredJobs
end
local function getListItems(keyName, max)
  return rcall('LRANGE', keyName, 0, max - 1)
end
local function removeListJobs(keyName, hard, baseKey, max, jobsToIgnore)
  local jobs = getListItems(keyName, max)
  if jobsToIgnore then
    jobs = filterOutJobsToIgnore(jobs, jobsToIgnore)
  end
  local count = removeJobs(jobs, hard, baseKey, max)
  rcall("LTRIM", keyName, #jobs, -1)
  return count
end
-- Includes
--[[
  Function to loop in batches.
  Just a bit of warning, some commands as ZREM
  could receive a maximum of 7000 parameters per call.
]]
local function batches(n, batchSize)
  local i = 0
  return function()
    local from = i * batchSize + 1
    i = i + 1
    if (from <= n) then
      local to = math.min(from + batchSize - 1, n)
      return from, to
    end
  end
end
--[[
  Function to get ZSet items.
]]
local function getZSetItems(keyName, max)
  return rcall('ZRANGE', keyName, 0, max - 1)
end
local function removeZSetJobs(keyName, hard, baseKey, max, jobsToIgnore)
  local jobs = getZSetItems(keyName, max)
  if jobsToIgnore then
    jobs = filterOutJobsToIgnore(jobs, jobsToIgnore)
  end
  local count = removeJobs(jobs, hard, baseKey, max)
  if(#jobs > 0) then
    for from, to in batches(#jobs, 7000) do
      rcall("ZREM", keyName, unpack(jobs, from, to))
    end
  end
  return count
end
local function removeLockKeys(keys)
  for i, key in ipairs(keys) do
    rcall("DEL", baseKey .. key .. ':lock')
  end
end
-- 1) Check if paused, if not return with error.
if rcall("HEXISTS", KEYS[1], "paused") ~= 1 then
  return -1 -- Error, NotPaused
end
-- 2) Check if there are active jobs, if there are and not "force" return error.
local activeKey = baseKey .. 'active'
local activeJobs = getListItems(activeKey, maxCount)
if (#activeJobs > 0) then
  if(ARGV[2] == "") then 
    return -2 -- Error, ExistActiveJobs
  end
end
removeLockKeys(activeJobs)
maxCount = removeJobs(activeJobs, true, baseKey, maxCount)
rcall("LTRIM", activeKey, #activeJobs, -1)
if(maxCount <= 0) then
  return 1
end
local delayedKey = baseKey .. 'delayed'
maxCount = removeZSetJobs(delayedKey, true, baseKey, maxCount)
if(maxCount <= 0) then
  return 1
end
local repeatKey = baseKey .. 'repeat'
local repeatJobsIds = getZSetItems(repeatKey, maxCount)
for i, key in ipairs(repeatJobsIds) do
  local jobKey = repeatKey .. ":" .. key
  rcall("DEL", jobKey)
end
if(#repeatJobsIds > 0) then
  for from, to in batches(#repeatJobsIds, 7000) do
    rcall("ZREM", repeatKey, unpack(repeatJobsIds, from, to))
  end
end
maxCount = maxCount - #repeatJobsIds
if(maxCount <= 0) then
  return 1
end
local completedKey = baseKey .. 'completed'
maxCount = removeZSetJobs(completedKey, true, baseKey, maxCount)
if(maxCount <= 0) then
  return 1
end
local pausedKey = baseKey .. 'paused'
maxCount = removeListJobs(pausedKey, true, baseKey, maxCount)
if(maxCount <= 0) then
  return 1
end
local prioritizedKey = baseKey .. 'prioritized'
maxCount = removeZSetJobs(prioritizedKey, true, baseKey, maxCount)
if(maxCount <= 0) then
  return 1
end
local failedKey = baseKey .. 'failed'
maxCount = removeZSetJobs(failedKey, true, baseKey, maxCount)
if(maxCount <= 0) then
  return 1
end
if(maxCount > 0) then
  rcall("DEL",
    baseKey .. 'events',
    baseKey .. 'delay',
    baseKey .. 'stalled-check',
    baseKey .. 'stalled',
    baseKey .. 'id',
    baseKey .. 'pc',
    baseKey .. 'marker',
    baseKey .. 'meta',
    baseKey .. 'metrics:completed',
    baseKey .. 'metrics:completed:data',
    baseKey .. 'metrics:failed',
    baseKey .. 'metrics:failed:data')
  return 0
else
  return 1
end
`,keys:2};e.s(["obliterate",0,rt],19602),e.i(19602);let rr={name:"paginate",content:`--[[
    Paginate a set or hash
    Input:
      KEYS[1] key pointing to the set or hash to be paginated.
      ARGV[1]  page start offset
      ARGV[2]  page end offset (-1 for all the elements)
      ARGV[3]  cursor
      ARGV[4]  offset
      ARGV[5]  max iterations
      ARGV[6]  fetch jobs?
    Output:
      [cursor, offset, items, numItems]
]]
local rcall = redis.call
-- Includes
--[[
  Function to achieve pagination for a set or hash.
  This function simulates pagination in the most efficient way possible
  for a set using sscan or hscan.
  The main limitation is that sets are not order preserving, so the
  pagination is not stable. This means that if the set is modified
  between pages, the same element may appear in different pages.
]] -- Maximum number of elements to be returned by sscan per iteration.
local maxCount = 100
-- Finds the cursor, and returns the first elements available for the requested page.
local function findPage(key, command, pageStart, pageSize, cursor, offset,
                        maxIterations, fetchJobs)
    local items = {}
    local jobs = {}
    local iterations = 0
    repeat
        -- Iterate over the set using sscan/hscan.
        local result = rcall(command, key, cursor, "COUNT", maxCount)
        cursor = result[1]
        local members = result[2]
        local step = 1
        if command == "HSCAN" then
            step = 2
        end
        if #members == 0 then
            -- If the result is empty, we can return the result.
            return cursor, offset, items, jobs
        end
        local chunkStart = offset
        local chunkEnd = offset + #members / step
        local pageEnd = pageStart + pageSize
        if chunkEnd < pageStart then
            -- If the chunk is before the page, we can skip it.
            offset = chunkEnd
        elseif chunkStart > pageEnd then
            -- If the chunk is after the page, we can return the result.
            return cursor, offset, items, jobs
        else
            -- If the chunk is overlapping the page, we need to add the elements to the result.
            for i = 1, #members, step do
                if offset >= pageEnd then
                    return cursor, offset, items, jobs
                end
                if offset >= pageStart then
                    local index = #items + 1
                    if fetchJobs ~= nil then
                        jobs[#jobs+1] = rcall("HGETALL", members[i])
                    end
                    if step == 2 then
                        items[index] = {members[i], members[i + 1]}
                    else
                        items[index] = members[i]
                    end
                end
                offset = offset + 1
            end
        end
        iterations = iterations + 1
    until cursor == "0" or iterations >= maxIterations
    return cursor, offset, items, jobs
end
local key = KEYS[1]
local scanCommand = "SSCAN"
local countCommand = "SCARD"
local type = rcall("TYPE", key)["ok"]
if type == "none" then
    return {0, 0, {}, 0}
elseif type == "hash" then
    scanCommand = "HSCAN"
    countCommand = "HLEN"
elseif type ~= "set" then
    return
        redis.error_reply("Pagination is only supported for sets and hashes.")
end
local numItems = rcall(countCommand, key)
local startOffset = tonumber(ARGV[1])
local endOffset = tonumber(ARGV[2])
if endOffset == -1 then 
  endOffset = numItems
end
local pageSize = (endOffset - startOffset) + 1
local cursor, offset, items, jobs = findPage(key, scanCommand, startOffset,
                                       pageSize, ARGV[3], tonumber(ARGV[4]),
                                       tonumber(ARGV[5]), ARGV[6])
return {cursor, offset, items, numItems, jobs}
`,keys:1};e.s(["paginate",0,rr],145580),e.i(145580);let ri={name:"pause",content:`--[[
  Pauses or resumes a queue globally.
  Input:
    KEYS[1] 'wait' or 'paused'
    KEYS[2] 'paused' or 'wait'
    KEYS[3] 'meta'
    KEYS[4] 'prioritized'
    KEYS[5] events stream key
    KEYS[6] 'delayed'
    KEYS[7] 'marker'
    ARGV[1] 'paused' or 'resumed'
  Event:
    publish paused or resumed event.
]]
local rcall = redis.call
-- Includes
--[[
  Add delay marker if needed.
]]
-- Includes
--[[
  Function to return the next delayed job timestamp.
]]
local function getNextDelayedTimestamp(delayedKey)
  local result = rcall("ZRANGE", delayedKey, 0, 0, "WITHSCORES")
  if #result then
    local nextTimestamp = tonumber(result[2])
    if nextTimestamp ~= nil then
      return nextTimestamp / 0x1000
    end
  end
end
local function addDelayMarkerIfNeeded(markerKey, delayedKey)
  local nextTimestamp = getNextDelayedTimestamp(delayedKey)
  if nextTimestamp ~= nil then
    -- Replace the score of the marker with the newest known
    -- next timestamp.
    rcall("ZADD", markerKey, nextTimestamp, "1")
  end
end
local markerKey = KEYS[7]
local hasJobs = rcall("EXISTS", KEYS[1]) == 1
--TODO: check this logic to be reused when changing a delay
if hasJobs then rcall("RENAME", KEYS[1], KEYS[2]) end
if ARGV[1] == "paused" then
    rcall("HSET", KEYS[3], "paused", 1)
    rcall("DEL", markerKey)
else
    rcall("HDEL", KEYS[3], "paused")
    if hasJobs or rcall("ZCARD", KEYS[4]) > 0 then
        -- Add marker if there are waiting or priority jobs
        rcall("ZADD", markerKey, 0, "0")
    else
        addDelayMarkerIfNeeded(markerKey, KEYS[6])
    end
end
rcall("XADD", KEYS[5], "*", "event", ARGV[1]);
`,keys:7};e.s(["pause",0,ri],826254),e.i(826254);let rn={name:"promote",content:`--[[
  Promotes a job that is currently "delayed" to the "waiting" state
    Input:
      KEYS[1] 'delayed'
      KEYS[2] 'wait'
      KEYS[3] 'paused'
      KEYS[4] 'meta'
      KEYS[5] 'prioritized'
      KEYS[6] 'active'
      KEYS[7] 'pc' priority counter
      KEYS[8] 'event stream'
      KEYS[9] 'marker'
      ARGV[1]  queue.toKey('')
      ARGV[2]  jobId
    Output:
       0 - OK
      -3 - Job not in delayed zset.
    Events:
      'waiting'
]]
local rcall = redis.call
local jobId = ARGV[2]
-- Includes
--[[
  Function to add job in target list and add marker if needed.
]]
-- Includes
--[[
  Add marker if needed when a job is available.
]]
local function addBaseMarkerIfNeeded(markerKey, isPausedOrMaxed)
  if not isPausedOrMaxed then
    rcall("ZADD", markerKey, 0, "0")
  end  
end
local function addJobInTargetList(targetKey, markerKey, pushCmd, isPausedOrMaxed, jobId)
  rcall(pushCmd, targetKey, jobId)
  addBaseMarkerIfNeeded(markerKey, isPausedOrMaxed)
end
--[[
  Function to add job considering priority.
]]
-- Includes
--[[
  Function to get priority score.
]]
local function getPriorityScore(priority, priorityCounterKey)
  local prioCounter = rcall("INCR", priorityCounterKey)
  return priority * 0x100000000 + prioCounter % 0x100000000
end
local function addJobWithPriority(markerKey, prioritizedKey, priority, jobId, priorityCounterKey,
  isPausedOrMaxed)
  local score = getPriorityScore(priority, priorityCounterKey)
  rcall("ZADD", prioritizedKey, score, jobId)
  addBaseMarkerIfNeeded(markerKey, isPausedOrMaxed)
end
--[[
  Function to check for the meta.paused key to decide if we are paused or not
  (since an empty list and !EXISTS are not really the same).
]]
local function getTargetQueueList(queueMetaKey, activeKey, waitKey, pausedKey)
  local queueAttributes = rcall("HMGET", queueMetaKey, "paused", "concurrency", "max", "duration")
  if queueAttributes[1] then
    return pausedKey, true, queueAttributes[3], queueAttributes[4]
  else
    if queueAttributes[2] then
      local activeCount = rcall("LLEN", activeKey)
      if activeCount >= tonumber(queueAttributes[2]) then
        return waitKey, true, queueAttributes[3], queueAttributes[4]
      else
        return waitKey, false, queueAttributes[3], queueAttributes[4]
      end
    end
  end
  return waitKey, false, queueAttributes[3], queueAttributes[4]
end
if rcall("ZREM", KEYS[1], jobId) == 1 then
    local jobKey = ARGV[1] .. jobId
    local priority = tonumber(rcall("HGET", jobKey, "priority")) or 0
    local metaKey = KEYS[4]
    local markerKey = KEYS[9]
    -- Remove delayed "marker" from the wait list if there is any.
    -- Since we are adding a job we do not need the marker anymore.
    -- Markers in waitlist DEPRECATED in v5: Remove in v6.
    local target, isPausedOrMaxed = getTargetQueueList(metaKey, KEYS[6], KEYS[2], KEYS[3])
    local marker = rcall("LINDEX", target, 0)
    if marker and string.sub(marker, 1, 2) == "0:" then rcall("LPOP", target) end
    if priority == 0 then
        -- LIFO or FIFO
        addJobInTargetList(target, markerKey, "LPUSH", isPausedOrMaxed, jobId)
    else
        addJobWithPriority(markerKey, KEYS[5], priority, jobId, KEYS[7], isPausedOrMaxed)
    end
    rcall("XADD", KEYS[8], "*", "event", "waiting", "jobId", jobId, "prev",
          "delayed");
    rcall("HSET", jobKey, "delay", 0)
    return 0
else
    return -3
end
`,keys:9};e.s(["promote",0,rn],329807),e.i(329807);let ra={name:"releaseLock",content:`--[[
  Release lock
    Input:
      KEYS[1] 'lock',
      ARGV[1]  token
      ARGV[2]  lock duration in milliseconds
    Output:
      "OK" if lock extended successfully.
]]
local rcall = redis.call
if rcall("GET", KEYS[1]) == ARGV[1] then
  return rcall("DEL", KEYS[1])
else
  return 0
end
`,keys:1};e.s(["releaseLock",0,ra],104150),e.i(104150);let rs={name:"removeChildDependency",content:`--[[
  Break parent-child dependency by removing
  child reference from parent
  Input:
    KEYS[1] 'key' prefix,
    ARGV[1] job key
    ARGV[2] parent key
    Output:
       0  - OK
       1  - There is not relationship.
      -1  - Missing job key
      -5  - Missing parent key
]]
local rcall = redis.call
local jobKey = ARGV[1]
local parentKey = ARGV[2]
-- Includes
--[[
  Check if this job has a parent. If so we will just remove it from
  the parent child list, but if it is the last child we should move the parent to "wait/paused"
  which requires code from "moveToFinished"
]]
-- Includes
--[[
  Function to add job in target list and add marker if needed.
]]
-- Includes
--[[
  Add marker if needed when a job is available.
]]
local function addBaseMarkerIfNeeded(markerKey, isPausedOrMaxed)
  if not isPausedOrMaxed then
    rcall("ZADD", markerKey, 0, "0")
  end  
end
local function addJobInTargetList(targetKey, markerKey, pushCmd, isPausedOrMaxed, jobId)
  rcall(pushCmd, targetKey, jobId)
  addBaseMarkerIfNeeded(markerKey, isPausedOrMaxed)
end
--[[
  Functions to destructure job key.
  Just a bit of warning, these functions may be a bit slow and affect performance significantly.
]]
local getJobIdFromKey = function (jobKey)
  return string.match(jobKey, ".*:(.*)")
end
local getJobKeyPrefix = function (jobKey, jobId)
  return string.sub(jobKey, 0, #jobKey - #jobId)
end
--[[
  Function to check for the meta.paused key to decide if we are paused or not
  (since an empty list and !EXISTS are not really the same).
]]
local function getTargetQueueList(queueMetaKey, activeKey, waitKey, pausedKey)
  local queueAttributes = rcall("HMGET", queueMetaKey, "paused", "concurrency", "max", "duration")
  if queueAttributes[1] then
    return pausedKey, true, queueAttributes[3], queueAttributes[4]
  else
    if queueAttributes[2] then
      local activeCount = rcall("LLEN", activeKey)
      if activeCount >= tonumber(queueAttributes[2]) then
        return waitKey, true, queueAttributes[3], queueAttributes[4]
      else
        return waitKey, false, queueAttributes[3], queueAttributes[4]
      end
    end
  end
  return waitKey, false, queueAttributes[3], queueAttributes[4]
end
--[[
  Function to remove job keys.
]]
local function removeJobKeys(jobKey)
  return rcall("DEL", jobKey, jobKey .. ':logs', jobKey .. ':dependencies',
    jobKey .. ':processed', jobKey .. ':failed', jobKey .. ':unsuccessful')
end
local function _moveParentToWait(parentPrefix, parentId, emitEvent)
  local parentTarget, isPausedOrMaxed = getTargetQueueList(parentPrefix .. "meta", parentPrefix .. "active",
    parentPrefix .. "wait", parentPrefix .. "paused")
  addJobInTargetList(parentTarget, parentPrefix .. "marker", "RPUSH", isPausedOrMaxed, parentId)
  if emitEvent then
    local parentEventStream = parentPrefix .. "events"
    rcall("XADD", parentEventStream, "*", "event", "waiting", "jobId", parentId, "prev", "waiting-children")
  end
end
local function removeParentDependencyKey(jobKey, hard, parentKey, baseKey, debounceId)
  if parentKey then
    local parentDependenciesKey = parentKey .. ":dependencies"
    local result = rcall("SREM", parentDependenciesKey, jobKey)
    if result > 0 then
      local pendingDependencies = rcall("SCARD", parentDependenciesKey)
      if pendingDependencies == 0 then
        local parentId = getJobIdFromKey(parentKey)
        local parentPrefix = getJobKeyPrefix(parentKey, parentId)
        local numRemovedElements = rcall("ZREM", parentPrefix .. "waiting-children", parentId)
        if numRemovedElements == 1 then
          if hard then -- remove parent in same queue
            if parentPrefix == baseKey then
              removeParentDependencyKey(parentKey, hard, nil, baseKey, nil)
              removeJobKeys(parentKey)
              if debounceId then
                rcall("DEL", parentPrefix .. "de:" .. debounceId)
              end
            else
              _moveParentToWait(parentPrefix, parentId)
            end
          else
            _moveParentToWait(parentPrefix, parentId, true)
          end
        end
      end
      return true
    end
  else
    local parentAttributes = rcall("HMGET", jobKey, "parentKey", "deid")
    local missedParentKey = parentAttributes[1]
    if( (type(missedParentKey) == "string") and missedParentKey ~= ""
      and (rcall("EXISTS", missedParentKey) == 1)) then
      local parentDependenciesKey = missedParentKey .. ":dependencies"
      local result = rcall("SREM", parentDependenciesKey, jobKey)
      if result > 0 then
        local pendingDependencies = rcall("SCARD", parentDependenciesKey)
        if pendingDependencies == 0 then
          local parentId = getJobIdFromKey(missedParentKey)
          local parentPrefix = getJobKeyPrefix(missedParentKey, parentId)
          local numRemovedElements = rcall("ZREM", parentPrefix .. "waiting-children", parentId)
          if numRemovedElements == 1 then
            if hard then
              if parentPrefix == baseKey then
                removeParentDependencyKey(missedParentKey, hard, nil, baseKey, nil)
                removeJobKeys(missedParentKey)
                if parentAttributes[2] then
                  rcall("DEL", parentPrefix .. "de:" .. parentAttributes[2])
                end
              else
                _moveParentToWait(parentPrefix, parentId)
              end
            else
              _moveParentToWait(parentPrefix, parentId, true)
            end
          end
        end
        return true
      end
    end
  end
  return false
end
if rcall("EXISTS", jobKey) ~= 1 then return -1 end
if rcall("EXISTS", parentKey) ~= 1 then return -5 end
if removeParentDependencyKey(jobKey, false, parentKey, KEYS[1], nil) then
  rcall("HDEL", jobKey, "parentKey", "parent")
  return 0
else
  return 1
end`,keys:1};e.s(["removeChildDependency",0,rs],502644),e.i(502644);let ro={name:"removeDeduplicationKey",content:`--[[
  Remove deduplication key if it matches the job id.
  Input:
    KEYS[1] deduplication key
    ARGV[1] job id
  Output:
    0 - false
    1 - true
]]
local rcall = redis.call
local deduplicationKey = KEYS[1]
local jobId = ARGV[1]
local currentJobId = rcall('GET', deduplicationKey)
if currentJobId and currentJobId == jobId then
  return rcall("DEL", deduplicationKey)
end
return 0
`,keys:1};e.s(["removeDeduplicationKey",0,ro],436916),e.i(436916);let rl={name:"removeJob",content:`--[[
    Remove a job from all the statuses it may be in as well as all its data.
    In order to be able to remove a job, it cannot be active.
    Input:
      KEYS[1] jobKey
      KEYS[2] repeat key
      ARGV[1] jobId
      ARGV[2] remove children
      ARGV[3] queue prefix
    Events:
      'removed'
]]
local rcall = redis.call
-- Includes
--[[
  Function to check if the job belongs to a job scheduler and
  current delayed job matches with jobId
]]
local function isJobSchedulerJob(jobId, jobKey, jobSchedulersKey)
  local repeatJobKey = rcall("HGET", jobKey, "rjk")
  if repeatJobKey  then
    local prevMillis = rcall("ZSCORE", jobSchedulersKey, repeatJobKey)
    if prevMillis then
      local currentDelayedJobId = "repeat:" .. repeatJobKey .. ":" .. prevMillis
      return jobId == currentDelayedJobId
    end
  end
  return false
end
--[[
  Function to recursively check if there are no locks
  on the jobs to be removed.
  returns:
    boolean
]]
--[[
  Functions to destructure job key.
  Just a bit of warning, these functions may be a bit slow and affect performance significantly.
]]
local getJobIdFromKey = function (jobKey)
  return string.match(jobKey, ".*:(.*)")
end
local getJobKeyPrefix = function (jobKey, jobId)
  return string.sub(jobKey, 0, #jobKey - #jobId)
end
local function isLocked( prefix, jobId, removeChildren)
  local jobKey = prefix .. jobId;
  -- Check if this job is locked
  local lockKey = jobKey .. ':lock'
  local lock = rcall("GET", lockKey)
  if not lock then
    if removeChildren == "1" then
      local dependencies = rcall("SMEMBERS", jobKey .. ":dependencies")
      if (#dependencies > 0) then
        for i, childJobKey in ipairs(dependencies) do
          -- We need to get the jobId for this job.
          local childJobId = getJobIdFromKey(childJobKey)
          local childJobPrefix = getJobKeyPrefix(childJobKey, childJobId)
          local result = isLocked( childJobPrefix, childJobId, removeChildren )
          if result then
            return true
          end
        end
      end
    end
    return false
  end
  return true
end
--[[
    Remove a job from all the statuses it may be in as well as all its data,
    including its children. Active children can be ignored.
    Events:
      'removed'
]]
local rcall = redis.call
-- Includes
--[[
  Function to get max events value or set by default 10000.
]]
local function getOrSetMaxEvents(metaKey)
  local maxEvents = rcall("HGET", metaKey, "opts.maxLenEvents")
  if not maxEvents then
    maxEvents = 10000
    rcall("HSET", metaKey, "opts.maxLenEvents", maxEvents)
  end
  return maxEvents
end
--[[
  Function to remove deduplication key if needed
  when a job is being removed.
]]
local function removeDeduplicationKeyIfNeededOnRemoval(prefixKey,
  jobId, deduplicationId)
  if deduplicationId then
    local deduplicationKey = prefixKey .. "de:" .. deduplicationId
    local currentJobId = rcall('GET', deduplicationKey)
    if currentJobId and currentJobId == jobId then
      rcall("DEL", deduplicationKey)
      -- Also clean up any pending dedup-next data for this dedup ID
      rcall("DEL", prefixKey .. "dn:" .. deduplicationId)
      return 1
    end
  end
end
--[[
  Function to remove from any state.
  returns:
    prev state
]]
local function removeJobFromAnyState( prefix, jobId)
  -- We start with the ZSCORE checks, since they have O(1) complexity
  if rcall("ZSCORE", prefix .. "completed", jobId) then
    rcall("ZREM", prefix .. "completed", jobId)
    return "completed"
  elseif rcall("ZSCORE", prefix .. "waiting-children", jobId) then
    rcall("ZREM", prefix .. "waiting-children", jobId)
    return "waiting-children"
  elseif rcall("ZSCORE", prefix .. "delayed", jobId) then
    rcall("ZREM", prefix .. "delayed", jobId)
    return "delayed"
  elseif rcall("ZSCORE", prefix .. "failed", jobId) then
    rcall("ZREM", prefix .. "failed", jobId)
    return "failed"
  elseif rcall("ZSCORE", prefix .. "prioritized", jobId) then
    rcall("ZREM", prefix .. "prioritized", jobId)
    return "prioritized"
  -- We remove only 1 element from the list, since we assume they are not added multiple times
  elseif rcall("LREM", prefix .. "wait", 1, jobId) == 1 then
    return "wait"
  elseif rcall("LREM", prefix .. "paused", 1, jobId) == 1 then
    return "paused"
  elseif rcall("LREM", prefix .. "active", 1, jobId) == 1 then
    return "active"
  end
  return "unknown"
end
--[[
  Function to remove job keys.
]]
local function removeJobKeys(jobKey)
  return rcall("DEL", jobKey, jobKey .. ':logs', jobKey .. ':dependencies',
    jobKey .. ':processed', jobKey .. ':failed', jobKey .. ':unsuccessful')
end
--[[
  Check if this job has a parent. If so we will just remove it from
  the parent child list, but if it is the last child we should move the parent to "wait/paused"
  which requires code from "moveToFinished"
]]
-- Includes
--[[
  Function to add job in target list and add marker if needed.
]]
-- Includes
--[[
  Add marker if needed when a job is available.
]]
local function addBaseMarkerIfNeeded(markerKey, isPausedOrMaxed)
  if not isPausedOrMaxed then
    rcall("ZADD", markerKey, 0, "0")
  end  
end
local function addJobInTargetList(targetKey, markerKey, pushCmd, isPausedOrMaxed, jobId)
  rcall(pushCmd, targetKey, jobId)
  addBaseMarkerIfNeeded(markerKey, isPausedOrMaxed)
end
--[[
  Function to check for the meta.paused key to decide if we are paused or not
  (since an empty list and !EXISTS are not really the same).
]]
local function getTargetQueueList(queueMetaKey, activeKey, waitKey, pausedKey)
  local queueAttributes = rcall("HMGET", queueMetaKey, "paused", "concurrency", "max", "duration")
  if queueAttributes[1] then
    return pausedKey, true, queueAttributes[3], queueAttributes[4]
  else
    if queueAttributes[2] then
      local activeCount = rcall("LLEN", activeKey)
      if activeCount >= tonumber(queueAttributes[2]) then
        return waitKey, true, queueAttributes[3], queueAttributes[4]
      else
        return waitKey, false, queueAttributes[3], queueAttributes[4]
      end
    end
  end
  return waitKey, false, queueAttributes[3], queueAttributes[4]
end
local function _moveParentToWait(parentPrefix, parentId, emitEvent)
  local parentTarget, isPausedOrMaxed = getTargetQueueList(parentPrefix .. "meta", parentPrefix .. "active",
    parentPrefix .. "wait", parentPrefix .. "paused")
  addJobInTargetList(parentTarget, parentPrefix .. "marker", "RPUSH", isPausedOrMaxed, parentId)
  if emitEvent then
    local parentEventStream = parentPrefix .. "events"
    rcall("XADD", parentEventStream, "*", "event", "waiting", "jobId", parentId, "prev", "waiting-children")
  end
end
local function removeParentDependencyKey(jobKey, hard, parentKey, baseKey, debounceId)
  if parentKey then
    local parentDependenciesKey = parentKey .. ":dependencies"
    local result = rcall("SREM", parentDependenciesKey, jobKey)
    if result > 0 then
      local pendingDependencies = rcall("SCARD", parentDependenciesKey)
      if pendingDependencies == 0 then
        local parentId = getJobIdFromKey(parentKey)
        local parentPrefix = getJobKeyPrefix(parentKey, parentId)
        local numRemovedElements = rcall("ZREM", parentPrefix .. "waiting-children", parentId)
        if numRemovedElements == 1 then
          if hard then -- remove parent in same queue
            if parentPrefix == baseKey then
              removeParentDependencyKey(parentKey, hard, nil, baseKey, nil)
              removeJobKeys(parentKey)
              if debounceId then
                rcall("DEL", parentPrefix .. "de:" .. debounceId)
              end
            else
              _moveParentToWait(parentPrefix, parentId)
            end
          else
            _moveParentToWait(parentPrefix, parentId, true)
          end
        end
      end
      return true
    end
  else
    local parentAttributes = rcall("HMGET", jobKey, "parentKey", "deid")
    local missedParentKey = parentAttributes[1]
    if( (type(missedParentKey) == "string") and missedParentKey ~= ""
      and (rcall("EXISTS", missedParentKey) == 1)) then
      local parentDependenciesKey = missedParentKey .. ":dependencies"
      local result = rcall("SREM", parentDependenciesKey, jobKey)
      if result > 0 then
        local pendingDependencies = rcall("SCARD", parentDependenciesKey)
        if pendingDependencies == 0 then
          local parentId = getJobIdFromKey(missedParentKey)
          local parentPrefix = getJobKeyPrefix(missedParentKey, parentId)
          local numRemovedElements = rcall("ZREM", parentPrefix .. "waiting-children", parentId)
          if numRemovedElements == 1 then
            if hard then
              if parentPrefix == baseKey then
                removeParentDependencyKey(missedParentKey, hard, nil, baseKey, nil)
                removeJobKeys(missedParentKey)
                if parentAttributes[2] then
                  rcall("DEL", parentPrefix .. "de:" .. parentAttributes[2])
                end
              else
                _moveParentToWait(parentPrefix, parentId)
              end
            else
              _moveParentToWait(parentPrefix, parentId, true)
            end
          end
        end
        return true
      end
    end
  end
  return false
end
local removeJobChildren
local removeJobWithChildren
removeJobChildren = function(prefix, jobKey, options)
    -- Check if this job has children
    -- If so, we are going to try to remove the children recursively in a depth-first way
    -- because if some job is locked, we must exit with an error.
    if not options.ignoreProcessed then
        local processed = rcall("HGETALL", jobKey .. ":processed")
        if #processed > 0 then
            for i = 1, #processed, 2 do
                local childJobId = getJobIdFromKey(processed[i])
                local childJobPrefix = getJobKeyPrefix(processed[i], childJobId)
                removeJobWithChildren(childJobPrefix, childJobId, jobKey, options)
            end
        end
        local failed = rcall("HGETALL", jobKey .. ":failed")
        if #failed > 0 then
            for i = 1, #failed, 2 do
                local childJobId = getJobIdFromKey(failed[i])
                local childJobPrefix = getJobKeyPrefix(failed[i], childJobId)
                removeJobWithChildren(childJobPrefix, childJobId, jobKey, options)
            end
        end
        local unsuccessful = rcall("ZRANGE", jobKey .. ":unsuccessful", 0, -1)
        if #unsuccessful > 0 then
            for i = 1, #unsuccessful, 1 do
                local childJobId = getJobIdFromKey(unsuccessful[i])
                local childJobPrefix = getJobKeyPrefix(unsuccessful[i], childJobId)
                removeJobWithChildren(childJobPrefix, childJobId, jobKey, options)
            end
        end
    end
    local dependencies = rcall("SMEMBERS", jobKey .. ":dependencies")
    if #dependencies > 0 then
        for i, childJobKey in ipairs(dependencies) do
            local childJobId = getJobIdFromKey(childJobKey)
            local childJobPrefix = getJobKeyPrefix(childJobKey, childJobId)
            removeJobWithChildren(childJobPrefix, childJobId, jobKey, options)
        end
    end
end
removeJobWithChildren = function(prefix, jobId, parentKey, options)
    local jobKey = prefix .. jobId
    if options.ignoreLocked then
        if isLocked(prefix, jobId) then
            return
        end
    end
    -- Check if job is in the failed zset
    local failedSet = prefix .. "failed"
    if not (options.ignoreProcessed and rcall("ZSCORE", failedSet, jobId)) then
        removeParentDependencyKey(jobKey, false, parentKey, nil)
        if options.removeChildren then
            removeJobChildren(prefix, jobKey, options)
        end
        local prev = removeJobFromAnyState(prefix, jobId)
        local deduplicationId = rcall("HGET", jobKey, "deid")
        removeDeduplicationKeyIfNeededOnRemoval(prefix, jobId, deduplicationId)
        if removeJobKeys(jobKey) > 0 then
            local metaKey = prefix .. "meta"
            local maxEvents = getOrSetMaxEvents(metaKey)
            rcall("XADD", prefix .. "events", "MAXLEN", "~", maxEvents, "*", "event", "removed",
                "jobId", jobId, "prev", prev)
        end
    end
end
local jobId = ARGV[1]
local shouldRemoveChildren = ARGV[2]
local prefix = ARGV[3]
local jobKey = KEYS[1]
local repeatKey = KEYS[2]
if isJobSchedulerJob(jobId, jobKey, repeatKey) then
    return -8
end
if not isLocked(prefix, jobId, shouldRemoveChildren) then
    local options = {
        removeChildren = shouldRemoveChildren == "1",
        ignoreProcessed = false,
        ignoreLocked = false
    }
    removeJobWithChildren(prefix, jobId, nil, options)
    return 1
end
return 0
`,keys:2};e.s(["removeJob",0,rl],928053),e.i(928053);let rd={name:"removeJobScheduler",content:`--[[
  Removes a job scheduler and its next scheduled job.
  Input:
    KEYS[1] job schedulers key
    KEYS[2] delayed jobs key
    KEYS[3] events key
    ARGV[1] job scheduler id
    ARGV[2] prefix key
  Output:
    0 - OK
    1 - Missing repeat job
  Events:
    'removed'
]]
local rcall = redis.call
-- Includes
--[[
  Function to remove job keys.
]]
local function removeJobKeys(jobKey)
  return rcall("DEL", jobKey, jobKey .. ':logs', jobKey .. ':dependencies',
    jobKey .. ':processed', jobKey .. ':failed', jobKey .. ':unsuccessful')
end
local jobSchedulerId = ARGV[1]
local prefix = ARGV[2]
local millis = rcall("ZSCORE", KEYS[1], jobSchedulerId)
if millis then
  -- Delete next programmed job.
  local delayedJobId = "repeat:" .. jobSchedulerId .. ":" .. millis
  if(rcall("ZREM", KEYS[2], delayedJobId) == 1) then
    removeJobKeys(prefix .. delayedJobId)
    rcall("XADD", KEYS[3], "*", "event", "removed", "jobId", delayedJobId, "prev", "delayed")
  end
end
if(rcall("ZREM", KEYS[1], jobSchedulerId) == 1) then
  rcall("DEL", KEYS[1] .. ":" .. jobSchedulerId)
  return 0
end
return 1
`,keys:3};e.s(["removeJobScheduler",0,rd],257538),e.i(257538);let ru={name:"removeOrphanedJobs",content:`--[[
  Removes orphaned job keys that exist in Redis but are not referenced
  in any queue state set. Checks each candidate atomically.
  Input:
    KEYS[1]  base prefix key including trailing colon (e.g. bull:queueName:)
    ARGV[1]  number of state key suffixes
    ARGV[2 .. 1+N]  state key suffixes (e.g. active, wait, completed, ...)
    ARGV[2+N]  number of job sub-key suffixes
    ARGV[3+N .. 2+N+M]  job sub-key suffixes (e.g. logs, dependencies, ...)
    ARGV[3+N+M .. end]  candidate job IDs to check
  Output:
    number of removed jobs
]]
local rcall = redis.call
local basePrefix = KEYS[1]
-- Parse state key suffixes and cache their full key names + types.
local stateKeyCount = tonumber(ARGV[1])
local stateKeys = {}
local stateKeyTypes = {}
for i = 1, stateKeyCount do
  local fullKey = basePrefix .. ARGV[1 + i]
  stateKeys[i] = fullKey
  stateKeyTypes[i] = rcall('TYPE', fullKey)['ok']
end
-- Parse job sub-key suffixes.
local subKeyCountIdx = 2 + stateKeyCount
local subKeyCount = tonumber(ARGV[subKeyCountIdx])
local subKeySuffixes = {}
for i = 1, subKeyCount do
  subKeySuffixes[i] = ARGV[subKeyCountIdx + i]
end
-- Process candidate job IDs.
local candidateStart = subKeyCountIdx + subKeyCount + 1
local removedCount = 0
for c = candidateStart, #ARGV do
  local jobId = ARGV[c]
  local found = false
  for i = 1, stateKeyCount do
    local kt = stateKeyTypes[i]
    if kt == 'list' then
      if rcall('LPOS', stateKeys[i], jobId) then
        found = true
        break
      end
    elseif kt == 'zset' then
      if rcall('ZSCORE', stateKeys[i], jobId) then
        found = true
        break
      end
    elseif kt == 'set' then
      if rcall('SISMEMBER', stateKeys[i], jobId) == 1 then
        found = true
        break
      end
    end
  end
  if not found then
    local jobKey = basePrefix .. jobId
    local keysToDelete = { jobKey }
    for _, suffix in ipairs(subKeySuffixes) do
      keysToDelete[#keysToDelete + 1] = jobKey .. ':' .. suffix
    end
    rcall('DEL', unpack(keysToDelete))
    removedCount = removedCount + 1
  end
end
return removedCount
`,keys:1};e.s(["removeOrphanedJobs",0,ru],186156),e.i(186156);let rc={name:"removeRepeatable",content:`--[[
  Removes a repeatable job
  Input:
    KEYS[1] repeat jobs key
    KEYS[2] delayed jobs key
    KEYS[3] events key
    ARGV[1] old repeat job id
    ARGV[2] options concat
    ARGV[3] repeat job key
    ARGV[4] prefix key
  Output:
    0 - OK
    1 - Missing repeat job
  Events:
    'removed'
]]
local rcall = redis.call
local millis = rcall("ZSCORE", KEYS[1], ARGV[2])
-- Includes
--[[
  Function to remove job keys.
]]
local function removeJobKeys(jobKey)
  return rcall("DEL", jobKey, jobKey .. ':logs', jobKey .. ':dependencies',
    jobKey .. ':processed', jobKey .. ':failed', jobKey .. ':unsuccessful')
end
-- legacy removal TODO: remove in next breaking change
if millis then
  -- Delete next programmed job.
  local repeatJobId = ARGV[1] .. millis
  if(rcall("ZREM", KEYS[2], repeatJobId) == 1) then
    removeJobKeys(ARGV[4] .. repeatJobId)
    rcall("XADD", KEYS[3], "*", "event", "removed", "jobId", repeatJobId, "prev", "delayed");
  end
end
if(rcall("ZREM", KEYS[1], ARGV[2]) == 1) then
  return 0
end
-- new removal
millis = rcall("ZSCORE", KEYS[1], ARGV[3])
if millis then
  -- Delete next programmed job.
  local repeatJobId = "repeat:" .. ARGV[3] .. ":" .. millis
  if(rcall("ZREM", KEYS[2], repeatJobId) == 1) then
    removeJobKeys(ARGV[4] .. repeatJobId)
    rcall("XADD", KEYS[3], "*", "event", "removed", "jobId", repeatJobId, "prev", "delayed")
  end
end
if(rcall("ZREM", KEYS[1], ARGV[3]) == 1) then
  rcall("DEL", KEYS[1] .. ":" .. ARGV[3])
  return 0
end
return 1
`,keys:3};e.s(["removeRepeatable",0,rc],847681),e.i(847681);let rp={name:"removeUnprocessedChildren",content:`--[[
    Remove a job from all the statuses it may be in as well as all its data.
    In order to be able to remove a job, it cannot be active.
    Input:
      KEYS[1] jobKey
      KEYS[2] meta key
      ARGV[1] prefix
      ARGV[2] jobId
    Events:
      'removed' for every children removed
]]
-- Includes
--[[
    Remove a job from all the statuses it may be in as well as all its data,
    including its children. Active children can be ignored.
    Events:
      'removed'
]]
local rcall = redis.call
-- Includes
--[[
  Functions to destructure job key.
  Just a bit of warning, these functions may be a bit slow and affect performance significantly.
]]
local getJobIdFromKey = function (jobKey)
  return string.match(jobKey, ".*:(.*)")
end
local getJobKeyPrefix = function (jobKey, jobId)
  return string.sub(jobKey, 0, #jobKey - #jobId)
end
--[[
  Function to get max events value or set by default 10000.
]]
local function getOrSetMaxEvents(metaKey)
  local maxEvents = rcall("HGET", metaKey, "opts.maxLenEvents")
  if not maxEvents then
    maxEvents = 10000
    rcall("HSET", metaKey, "opts.maxLenEvents", maxEvents)
  end
  return maxEvents
end
--[[
  Function to check if the job belongs to a job scheduler and
  current delayed job matches with jobId
]]
local function isJobSchedulerJob(jobId, jobKey, jobSchedulersKey)
  local repeatJobKey = rcall("HGET", jobKey, "rjk")
  if repeatJobKey  then
    local prevMillis = rcall("ZSCORE", jobSchedulersKey, repeatJobKey)
    if prevMillis then
      local currentDelayedJobId = "repeat:" .. repeatJobKey .. ":" .. prevMillis
      return jobId == currentDelayedJobId
    end
  end
  return false
end
--[[
  Function to remove deduplication key if needed
  when a job is being removed.
]]
local function removeDeduplicationKeyIfNeededOnRemoval(prefixKey,
  jobId, deduplicationId)
  if deduplicationId then
    local deduplicationKey = prefixKey .. "de:" .. deduplicationId
    local currentJobId = rcall('GET', deduplicationKey)
    if currentJobId and currentJobId == jobId then
      rcall("DEL", deduplicationKey)
      -- Also clean up any pending dedup-next data for this dedup ID
      rcall("DEL", prefixKey .. "dn:" .. deduplicationId)
      return 1
    end
  end
end
--[[
  Function to remove from any state.
  returns:
    prev state
]]
local function removeJobFromAnyState( prefix, jobId)
  -- We start with the ZSCORE checks, since they have O(1) complexity
  if rcall("ZSCORE", prefix .. "completed", jobId) then
    rcall("ZREM", prefix .. "completed", jobId)
    return "completed"
  elseif rcall("ZSCORE", prefix .. "waiting-children", jobId) then
    rcall("ZREM", prefix .. "waiting-children", jobId)
    return "waiting-children"
  elseif rcall("ZSCORE", prefix .. "delayed", jobId) then
    rcall("ZREM", prefix .. "delayed", jobId)
    return "delayed"
  elseif rcall("ZSCORE", prefix .. "failed", jobId) then
    rcall("ZREM", prefix .. "failed", jobId)
    return "failed"
  elseif rcall("ZSCORE", prefix .. "prioritized", jobId) then
    rcall("ZREM", prefix .. "prioritized", jobId)
    return "prioritized"
  -- We remove only 1 element from the list, since we assume they are not added multiple times
  elseif rcall("LREM", prefix .. "wait", 1, jobId) == 1 then
    return "wait"
  elseif rcall("LREM", prefix .. "paused", 1, jobId) == 1 then
    return "paused"
  elseif rcall("LREM", prefix .. "active", 1, jobId) == 1 then
    return "active"
  end
  return "unknown"
end
--[[
  Function to remove job keys.
]]
local function removeJobKeys(jobKey)
  return rcall("DEL", jobKey, jobKey .. ':logs', jobKey .. ':dependencies',
    jobKey .. ':processed', jobKey .. ':failed', jobKey .. ':unsuccessful')
end
--[[
  Check if this job has a parent. If so we will just remove it from
  the parent child list, but if it is the last child we should move the parent to "wait/paused"
  which requires code from "moveToFinished"
]]
-- Includes
--[[
  Function to add job in target list and add marker if needed.
]]
-- Includes
--[[
  Add marker if needed when a job is available.
]]
local function addBaseMarkerIfNeeded(markerKey, isPausedOrMaxed)
  if not isPausedOrMaxed then
    rcall("ZADD", markerKey, 0, "0")
  end  
end
local function addJobInTargetList(targetKey, markerKey, pushCmd, isPausedOrMaxed, jobId)
  rcall(pushCmd, targetKey, jobId)
  addBaseMarkerIfNeeded(markerKey, isPausedOrMaxed)
end
--[[
  Function to check for the meta.paused key to decide if we are paused or not
  (since an empty list and !EXISTS are not really the same).
]]
local function getTargetQueueList(queueMetaKey, activeKey, waitKey, pausedKey)
  local queueAttributes = rcall("HMGET", queueMetaKey, "paused", "concurrency", "max", "duration")
  if queueAttributes[1] then
    return pausedKey, true, queueAttributes[3], queueAttributes[4]
  else
    if queueAttributes[2] then
      local activeCount = rcall("LLEN", activeKey)
      if activeCount >= tonumber(queueAttributes[2]) then
        return waitKey, true, queueAttributes[3], queueAttributes[4]
      else
        return waitKey, false, queueAttributes[3], queueAttributes[4]
      end
    end
  end
  return waitKey, false, queueAttributes[3], queueAttributes[4]
end
local function _moveParentToWait(parentPrefix, parentId, emitEvent)
  local parentTarget, isPausedOrMaxed = getTargetQueueList(parentPrefix .. "meta", parentPrefix .. "active",
    parentPrefix .. "wait", parentPrefix .. "paused")
  addJobInTargetList(parentTarget, parentPrefix .. "marker", "RPUSH", isPausedOrMaxed, parentId)
  if emitEvent then
    local parentEventStream = parentPrefix .. "events"
    rcall("XADD", parentEventStream, "*", "event", "waiting", "jobId", parentId, "prev", "waiting-children")
  end
end
local function removeParentDependencyKey(jobKey, hard, parentKey, baseKey, debounceId)
  if parentKey then
    local parentDependenciesKey = parentKey .. ":dependencies"
    local result = rcall("SREM", parentDependenciesKey, jobKey)
    if result > 0 then
      local pendingDependencies = rcall("SCARD", parentDependenciesKey)
      if pendingDependencies == 0 then
        local parentId = getJobIdFromKey(parentKey)
        local parentPrefix = getJobKeyPrefix(parentKey, parentId)
        local numRemovedElements = rcall("ZREM", parentPrefix .. "waiting-children", parentId)
        if numRemovedElements == 1 then
          if hard then -- remove parent in same queue
            if parentPrefix == baseKey then
              removeParentDependencyKey(parentKey, hard, nil, baseKey, nil)
              removeJobKeys(parentKey)
              if debounceId then
                rcall("DEL", parentPrefix .. "de:" .. debounceId)
              end
            else
              _moveParentToWait(parentPrefix, parentId)
            end
          else
            _moveParentToWait(parentPrefix, parentId, true)
          end
        end
      end
      return true
    end
  else
    local parentAttributes = rcall("HMGET", jobKey, "parentKey", "deid")
    local missedParentKey = parentAttributes[1]
    if( (type(missedParentKey) == "string") and missedParentKey ~= ""
      and (rcall("EXISTS", missedParentKey) == 1)) then
      local parentDependenciesKey = missedParentKey .. ":dependencies"
      local result = rcall("SREM", parentDependenciesKey, jobKey)
      if result > 0 then
        local pendingDependencies = rcall("SCARD", parentDependenciesKey)
        if pendingDependencies == 0 then
          local parentId = getJobIdFromKey(missedParentKey)
          local parentPrefix = getJobKeyPrefix(missedParentKey, parentId)
          local numRemovedElements = rcall("ZREM", parentPrefix .. "waiting-children", parentId)
          if numRemovedElements == 1 then
            if hard then
              if parentPrefix == baseKey then
                removeParentDependencyKey(missedParentKey, hard, nil, baseKey, nil)
                removeJobKeys(missedParentKey)
                if parentAttributes[2] then
                  rcall("DEL", parentPrefix .. "de:" .. parentAttributes[2])
                end
              else
                _moveParentToWait(parentPrefix, parentId)
              end
            else
              _moveParentToWait(parentPrefix, parentId, true)
            end
          end
        end
        return true
      end
    end
  end
  return false
end
--[[
  Function to recursively check if there are no locks
  on the jobs to be removed.
  returns:
    boolean
]]
local function isLocked( prefix, jobId, removeChildren)
  local jobKey = prefix .. jobId;
  -- Check if this job is locked
  local lockKey = jobKey .. ':lock'
  local lock = rcall("GET", lockKey)
  if not lock then
    if removeChildren == "1" then
      local dependencies = rcall("SMEMBERS", jobKey .. ":dependencies")
      if (#dependencies > 0) then
        for i, childJobKey in ipairs(dependencies) do
          -- We need to get the jobId for this job.
          local childJobId = getJobIdFromKey(childJobKey)
          local childJobPrefix = getJobKeyPrefix(childJobKey, childJobId)
          local result = isLocked( childJobPrefix, childJobId, removeChildren )
          if result then
            return true
          end
        end
      end
    end
    return false
  end
  return true
end
local removeJobChildren
local removeJobWithChildren
removeJobChildren = function(prefix, jobKey, options)
    -- Check if this job has children
    -- If so, we are going to try to remove the children recursively in a depth-first way
    -- because if some job is locked, we must exit with an error.
    if not options.ignoreProcessed then
        local processed = rcall("HGETALL", jobKey .. ":processed")
        if #processed > 0 then
            for i = 1, #processed, 2 do
                local childJobId = getJobIdFromKey(processed[i])
                local childJobPrefix = getJobKeyPrefix(processed[i], childJobId)
                removeJobWithChildren(childJobPrefix, childJobId, jobKey, options)
            end
        end
        local failed = rcall("HGETALL", jobKey .. ":failed")
        if #failed > 0 then
            for i = 1, #failed, 2 do
                local childJobId = getJobIdFromKey(failed[i])
                local childJobPrefix = getJobKeyPrefix(failed[i], childJobId)
                removeJobWithChildren(childJobPrefix, childJobId, jobKey, options)
            end
        end
        local unsuccessful = rcall("ZRANGE", jobKey .. ":unsuccessful", 0, -1)
        if #unsuccessful > 0 then
            for i = 1, #unsuccessful, 1 do
                local childJobId = getJobIdFromKey(unsuccessful[i])
                local childJobPrefix = getJobKeyPrefix(unsuccessful[i], childJobId)
                removeJobWithChildren(childJobPrefix, childJobId, jobKey, options)
            end
        end
    end
    local dependencies = rcall("SMEMBERS", jobKey .. ":dependencies")
    if #dependencies > 0 then
        for i, childJobKey in ipairs(dependencies) do
            local childJobId = getJobIdFromKey(childJobKey)
            local childJobPrefix = getJobKeyPrefix(childJobKey, childJobId)
            removeJobWithChildren(childJobPrefix, childJobId, jobKey, options)
        end
    end
end
removeJobWithChildren = function(prefix, jobId, parentKey, options)
    local jobKey = prefix .. jobId
    if options.ignoreLocked then
        if isLocked(prefix, jobId) then
            return
        end
    end
    -- Check if job is in the failed zset
    local failedSet = prefix .. "failed"
    if not (options.ignoreProcessed and rcall("ZSCORE", failedSet, jobId)) then
        removeParentDependencyKey(jobKey, false, parentKey, nil)
        if options.removeChildren then
            removeJobChildren(prefix, jobKey, options)
        end
        local prev = removeJobFromAnyState(prefix, jobId)
        local deduplicationId = rcall("HGET", jobKey, "deid")
        removeDeduplicationKeyIfNeededOnRemoval(prefix, jobId, deduplicationId)
        if removeJobKeys(jobKey) > 0 then
            local metaKey = prefix .. "meta"
            local maxEvents = getOrSetMaxEvents(metaKey)
            rcall("XADD", prefix .. "events", "MAXLEN", "~", maxEvents, "*", "event", "removed",
                "jobId", jobId, "prev", prev)
        end
    end
end
local prefix = ARGV[1]
local jobId = ARGV[2]
local jobKey = KEYS[1]
local metaKey = KEYS[2]
local options = {
  removeChildren = "1",
  ignoreProcessed = true,
  ignoreLocked = true
}
removeJobChildren(prefix, jobKey, options) 
`,keys:2};e.s(["removeUnprocessedChildren",0,rp],449274),e.i(449274);let rh={name:"reprocessJob",content:`--[[
  Attempts to reprocess a job
  Input:
    KEYS[1] job key
    KEYS[2] events stream
    KEYS[3] job state
    KEYS[4] wait key
    KEYS[5] meta
    KEYS[6] paused key
    KEYS[7] active key
    KEYS[8] marker key
    ARGV[1] job.id
    ARGV[2] (job.opts.lifo ? 'R' : 'L') + 'PUSH'
    ARGV[3] propVal - failedReason/returnvalue
    ARGV[4] prev state - failed/completed
    ARGV[5] reset attemptsMade - "1" or "0"
    ARGV[6] reset attemptsStarted - "1" or "0"
  Output:
     1 means the operation was a success
    -1 means the job does not exist
    -3 means the job was not found in the expected set.
]]
local rcall = redis.call;
-- Includes
--[[
  Function to add job in target list and add marker if needed.
]]
-- Includes
--[[
  Add marker if needed when a job is available.
]]
local function addBaseMarkerIfNeeded(markerKey, isPausedOrMaxed)
  if not isPausedOrMaxed then
    rcall("ZADD", markerKey, 0, "0")
  end  
end
local function addJobInTargetList(targetKey, markerKey, pushCmd, isPausedOrMaxed, jobId)
  rcall(pushCmd, targetKey, jobId)
  addBaseMarkerIfNeeded(markerKey, isPausedOrMaxed)
end
--[[
  Function to get max events value or set by default 10000.
]]
local function getOrSetMaxEvents(metaKey)
  local maxEvents = rcall("HGET", metaKey, "opts.maxLenEvents")
  if not maxEvents then
    maxEvents = 10000
    rcall("HSET", metaKey, "opts.maxLenEvents", maxEvents)
  end
  return maxEvents
end
--[[
  Function to check for the meta.paused key to decide if we are paused or not
  (since an empty list and !EXISTS are not really the same).
]]
local function getTargetQueueList(queueMetaKey, activeKey, waitKey, pausedKey)
  local queueAttributes = rcall("HMGET", queueMetaKey, "paused", "concurrency", "max", "duration")
  if queueAttributes[1] then
    return pausedKey, true, queueAttributes[3], queueAttributes[4]
  else
    if queueAttributes[2] then
      local activeCount = rcall("LLEN", activeKey)
      if activeCount >= tonumber(queueAttributes[2]) then
        return waitKey, true, queueAttributes[3], queueAttributes[4]
      else
        return waitKey, false, queueAttributes[3], queueAttributes[4]
      end
    end
  end
  return waitKey, false, queueAttributes[3], queueAttributes[4]
end
local jobKey = KEYS[1]
if rcall("EXISTS", jobKey) == 1 then
  local jobId = ARGV[1]
  if (rcall("ZREM", KEYS[3], jobId) == 1) then
    local attributesToRemove = {}
    if ARGV[5] == "1" then
      table.insert(attributesToRemove, "atm")
    end
    if ARGV[6] == "1" then
      table.insert(attributesToRemove, "ats")
    end
    rcall("HDEL", jobKey, "finishedOn", "processedOn", ARGV[3], unpack(attributesToRemove))
    local target, isPausedOrMaxed = getTargetQueueList(KEYS[5], KEYS[7], KEYS[4], KEYS[6])
    addJobInTargetList(target, KEYS[8], ARGV[2], isPausedOrMaxed, jobId)
    local parentKey = rcall("HGET", jobKey, "parentKey")
    if parentKey and rcall("EXISTS", parentKey) == 1 then
      if ARGV[4] == "failed" then
        if rcall("ZREM", parentKey .. ":unsuccessful", jobKey) == 1 or
          rcall("HDEL", parentKey .. ":failed", jobKey) == 1 then
          rcall("SADD", parentKey .. ":dependencies", jobKey)
        end
      else
        if rcall("HDEL", parentKey .. ":processed", jobKey) == 1 then
          rcall("SADD", parentKey .. ":dependencies", jobKey)
        end
      end
    end
    local maxEvents = getOrSetMaxEvents(KEYS[5])
    -- Emit waiting event
    rcall("XADD", KEYS[2], "MAXLEN", "~", maxEvents, "*", "event", "waiting",
      "jobId", jobId, "prev", ARGV[4]);
    return 1
  else
    return -3
  end
else
  return -1
end
`,keys:8};e.s(["reprocessJob",0,rh],716760),e.i(716760);let rm={name:"retryJob",content:`--[[
  Retries a failed job by moving it back to the wait queue.
    Input:
      KEYS[1]  'active',
      KEYS[2]  'wait'
      KEYS[3]  'paused'
      KEYS[4]  job key
      KEYS[5]  'meta'
      KEYS[6]  events stream
      KEYS[7]  delayed key
      KEYS[8]  prioritized key
      KEYS[9]  'pc' priority counter
      KEYS[10] 'marker'
      KEYS[11] 'stalled'
      ARGV[1]  key prefix
      ARGV[2]  timestamp
      ARGV[3]  pushCmd
      ARGV[4]  jobId
      ARGV[5]  token
      ARGV[6]  optional job fields to update
    Events:
      'waiting'
    Output:
     0  - OK
     -1 - Missing key
     -2 - Missing lock
     -3 - Job not in active set
]]
local rcall = redis.call
-- Includes
--[[
  Function to add job in target list and add marker if needed.
]]
-- Includes
--[[
  Add marker if needed when a job is available.
]]
local function addBaseMarkerIfNeeded(markerKey, isPausedOrMaxed)
  if not isPausedOrMaxed then
    rcall("ZADD", markerKey, 0, "0")
  end  
end
local function addJobInTargetList(targetKey, markerKey, pushCmd, isPausedOrMaxed, jobId)
  rcall(pushCmd, targetKey, jobId)
  addBaseMarkerIfNeeded(markerKey, isPausedOrMaxed)
end
--[[
  Function to add job considering priority.
]]
-- Includes
--[[
  Function to get priority score.
]]
local function getPriorityScore(priority, priorityCounterKey)
  local prioCounter = rcall("INCR", priorityCounterKey)
  return priority * 0x100000000 + prioCounter % 0x100000000
end
local function addJobWithPriority(markerKey, prioritizedKey, priority, jobId, priorityCounterKey,
  isPausedOrMaxed)
  local score = getPriorityScore(priority, priorityCounterKey)
  rcall("ZADD", prioritizedKey, score, jobId)
  addBaseMarkerIfNeeded(markerKey, isPausedOrMaxed)
end
--[[
  Function to get max events value or set by default 10000.
]]
local function getOrSetMaxEvents(metaKey)
  local maxEvents = rcall("HGET", metaKey, "opts.maxLenEvents")
  if not maxEvents then
    maxEvents = 10000
    rcall("HSET", metaKey, "opts.maxLenEvents", maxEvents)
  end
  return maxEvents
end
--[[
  Function to check for the meta.paused key to decide if we are paused or not
  (since an empty list and !EXISTS are not really the same).
]]
local function getTargetQueueList(queueMetaKey, activeKey, waitKey, pausedKey)
  local queueAttributes = rcall("HMGET", queueMetaKey, "paused", "concurrency", "max", "duration")
  if queueAttributes[1] then
    return pausedKey, true, queueAttributes[3], queueAttributes[4]
  else
    if queueAttributes[2] then
      local activeCount = rcall("LLEN", activeKey)
      if activeCount >= tonumber(queueAttributes[2]) then
        return waitKey, true, queueAttributes[3], queueAttributes[4]
      else
        return waitKey, false, queueAttributes[3], queueAttributes[4]
      end
    end
  end
  return waitKey, false, queueAttributes[3], queueAttributes[4]
end
--[[
  Function to check if queue is paused or maxed
  (since an empty list and !EXISTS are not really the same).
]]
local function isQueuePausedOrMaxed(queueMetaKey, activeKey)
  local queueAttributes = rcall("HMGET", queueMetaKey, "paused", "concurrency")
  if queueAttributes[1] then
    return true
  else
    if queueAttributes[2] then
      local activeCount = rcall("LLEN", activeKey)
      return activeCount >= tonumber(queueAttributes[2])
    end
  end
  return false
end
--[[
  Updates the delay set, by moving delayed jobs that should
  be processed now to "wait".
     Events:
      'waiting'
]]
-- Includes
-- Try to get as much as 1000 jobs at once
local function promoteDelayedJobs(delayedKey, markerKey, targetKey, prioritizedKey,
                                  eventStreamKey, prefix, timestamp, priorityCounterKey, isPaused)
    local jobs = rcall("ZRANGEBYSCORE", delayedKey, 0, (timestamp + 1) * 0x1000 - 1, "LIMIT", 0, 1000)
    if (#jobs > 0) then
        rcall("ZREM", delayedKey, unpack(jobs))
        for _, jobId in ipairs(jobs) do
            local jobKey = prefix .. jobId
            local priority =
                tonumber(rcall("HGET", jobKey, "priority")) or 0
            if priority == 0 then
                -- LIFO or FIFO
                rcall("LPUSH", targetKey, jobId)
            else
                local score = getPriorityScore(priority, priorityCounterKey)
                rcall("ZADD", prioritizedKey, score, jobId)
            end
            -- Emit waiting event
            rcall("XADD", eventStreamKey, "*", "event", "waiting", "jobId",
                  jobId, "prev", "delayed")
            rcall("HSET", jobKey, "delay", 0)
        end
        addBaseMarkerIfNeeded(markerKey, isPaused)
    end
end
local function removeLock(jobKey, stalledKey, token, jobId)
  if token ~= "0" then
    local lockKey = jobKey .. ':lock'
    local lockToken = rcall("GET", lockKey)
    if lockToken == token then
      rcall("DEL", lockKey)
      rcall("SREM", stalledKey, jobId)
    else
      if lockToken then
        -- Lock exists but token does not match
        return -6
      else
        -- Lock is missing completely
        return -2
      end
    end
  end
  return 0
end
--[[
  Function to update a bunch of fields in a job.
]]
local function updateJobFields(jobKey, msgpackedFields)
  if msgpackedFields and #msgpackedFields > 0 then
    local fieldsToUpdate = cmsgpack.unpack(msgpackedFields)
    if fieldsToUpdate then
      rcall("HMSET", jobKey, unpack(fieldsToUpdate))
    end
  end
end
local target, isPausedOrMaxed = getTargetQueueList(KEYS[5], KEYS[1], KEYS[2], KEYS[3])
local markerKey = KEYS[10]
-- Check if there are delayed jobs that we can move to wait.
-- test example: when there are delayed jobs between retries
promoteDelayedJobs(KEYS[7], markerKey, target, KEYS[8], KEYS[6], ARGV[1], ARGV[2], KEYS[9], isPausedOrMaxed)
local jobKey = KEYS[4]
if rcall("EXISTS", jobKey) == 1 then
  local errorCode = removeLock(jobKey, KEYS[11], ARGV[5], ARGV[4]) 
  if errorCode < 0 then
    return errorCode
  end
  updateJobFields(jobKey, ARGV[6])
  local numRemovedElements = rcall("LREM", KEYS[1], -1, ARGV[4])
  if (numRemovedElements < 1) then return -3 end
  local priority = tonumber(rcall("HGET", jobKey, "priority")) or 0
  --need to re-evaluate after removing job from active
  isPausedOrMaxed = isQueuePausedOrMaxed(KEYS[5], KEYS[1])
  -- Standard or priority add
  if priority == 0 then
    addJobInTargetList(target, markerKey, ARGV[3], isPausedOrMaxed, ARGV[4])
  else
    addJobWithPriority(markerKey, KEYS[8], priority, ARGV[4], KEYS[9], isPausedOrMaxed)
  end
  rcall("HINCRBY", jobKey, "atm", 1)
  local maxEvents = getOrSetMaxEvents(KEYS[5])
  -- Emit waiting event
  rcall("XADD", KEYS[6], "MAXLEN", "~", maxEvents, "*", "event", "waiting",
    "jobId", ARGV[4], "prev", "active")
  return 0
else
  return -1
end
`,keys:11};e.s(["retryJob",0,rm],479574),e.i(479574);let ry={name:"saveStacktrace",content:`--[[
  Save stacktrace and failedReason.
  Input:
    KEYS[1] job key
    ARGV[1]  stacktrace
    ARGV[2]  failedReason
  Output:
     0 - OK
    -1 - Missing key
]]
local rcall = redis.call
if rcall("EXISTS", KEYS[1]) == 1 then
  rcall("HMSET", KEYS[1], "stacktrace", ARGV[1], "failedReason", ARGV[2])
  return 0
else
  return -1
end
`,keys:1};e.s(["saveStacktrace",0,ry],433863),e.i(433863);let rf={name:"updateData",content:`--[[
  Update job data
  Input:
    KEYS[1] Job id key
    ARGV[1] data
  Output:
    0 - OK
   -1 - Missing job.
]]
local rcall = redis.call
if rcall("EXISTS",KEYS[1]) == 1 then -- // Make sure job exists
  rcall("HSET", KEYS[1], "data", ARGV[1])
  return 0
else
  return -1
end
`,keys:1};e.s(["updateData",0,rf],335720),e.i(335720);let rb={name:"updateJobScheduler",content:`--[[
  Updates a job scheduler and adds next delayed job
  Input:
    KEYS[1]  'repeat' key
    KEYS[2]  'delayed'
    KEYS[3]  'wait' key
    KEYS[4]  'paused' key
    KEYS[5]  'meta'
    KEYS[6]  'prioritized' key
    KEYS[7]  'marker',
    KEYS[8]  'id'
    KEYS[9]  events stream key
    KEYS[10] 'pc' priority counter
    KEYS[11] producer key
    KEYS[12] 'active' key
    ARGV[1] next milliseconds
    ARGV[2] jobs scheduler id
    ARGV[3] Json stringified delayed data
    ARGV[4] msgpacked delayed opts
    ARGV[5] timestamp
    ARGV[6] prefix key
    ARGV[7] producer id
    Output:
      next delayed job id  - OK
]] local rcall = redis.call
local repeatKey = KEYS[1]
local delayedKey = KEYS[2]
local waitKey = KEYS[3]
local pausedKey = KEYS[4]
local metaKey = KEYS[5]
local prioritizedKey = KEYS[6]
local nextMillis = tonumber(ARGV[1])
local jobSchedulerId = ARGV[2]
local timestamp = tonumber(ARGV[5])
local prefixKey = ARGV[6]
local producerId = ARGV[7]
local jobOpts = cmsgpack.unpack(ARGV[4])
-- Includes
--[[
  Add delay marker if needed.
]]
-- Includes
--[[
  Shared helper to store a job and enqueue it into the appropriate list/set.
  Handles delayed, prioritized, and standard (LIFO/FIFO) jobs.
  Emits the appropriate event after enqueuing ("delayed" or "waiting").
  Returns delay, priority from storeJob.
]]
-- Includes
--[[
  Adds a delayed job to the queue by doing the following:
    - Creates a new job key with the job data.
    - adds to delayed zset.
    - Emits a global event 'delayed' if the job is delayed.
]]
-- Includes
--[[
  Add delay marker if needed.
]]
-- Includes
--[[
  Function to return the next delayed job timestamp.
]]
local function getNextDelayedTimestamp(delayedKey)
  local result = rcall("ZRANGE", delayedKey, 0, 0, "WITHSCORES")
  if #result then
    local nextTimestamp = tonumber(result[2])
    if nextTimestamp ~= nil then
      return nextTimestamp / 0x1000
    end
  end
end
local function addDelayMarkerIfNeeded(markerKey, delayedKey)
  local nextTimestamp = getNextDelayedTimestamp(delayedKey)
  if nextTimestamp ~= nil then
    -- Replace the score of the marker with the newest known
    -- next timestamp.
    rcall("ZADD", markerKey, nextTimestamp, "1")
  end
end
--[[
  Bake in the job id first 12 bits into the timestamp
  to guarantee correct execution order of delayed jobs
  (up to 4096 jobs per given timestamp or 4096 jobs apart per timestamp)
  WARNING: Jobs that are so far apart that they wrap around will cause FIFO to fail
]]
local function getDelayedScore(delayedKey, timestamp, delay)
  local delayedTimestamp = (delay > 0 and (tonumber(timestamp) + delay)) or tonumber(timestamp)
  local minScore = delayedTimestamp * 0x1000
  local maxScore = (delayedTimestamp + 1 ) * 0x1000 - 1
  local result = rcall("ZREVRANGEBYSCORE", delayedKey, maxScore,
    minScore, "WITHSCORES","LIMIT", 0, 1)
  if #result then
    local currentMaxScore = tonumber(result[2])
    if currentMaxScore ~= nil then
      if currentMaxScore >= maxScore then
        return maxScore, delayedTimestamp
      else
        return currentMaxScore + 1, delayedTimestamp
      end
    end
  end
  return minScore, delayedTimestamp
end
local function addDelayedJob(jobId, delayedKey, eventsKey, timestamp,
  maxEvents, markerKey, delay)
  local score, delayedTimestamp = getDelayedScore(delayedKey, timestamp, tonumber(delay))
  rcall("ZADD", delayedKey, score, jobId)
  rcall("XADD", eventsKey, "MAXLEN", "~", maxEvents, "*", "event", "delayed",
    "jobId", jobId, "delay", delayedTimestamp)
  -- mark that a delayed job is available
  addDelayMarkerIfNeeded(markerKey, delayedKey)
end
--[[
  Function to add job in target list and add marker if needed.
]]
-- Includes
--[[
  Add marker if needed when a job is available.
]]
local function addBaseMarkerIfNeeded(markerKey, isPausedOrMaxed)
  if not isPausedOrMaxed then
    rcall("ZADD", markerKey, 0, "0")
  end  
end
local function addJobInTargetList(targetKey, markerKey, pushCmd, isPausedOrMaxed, jobId)
  rcall(pushCmd, targetKey, jobId)
  addBaseMarkerIfNeeded(markerKey, isPausedOrMaxed)
end
--[[
  Function to add job considering priority.
]]
-- Includes
--[[
  Function to get priority score.
]]
local function getPriorityScore(priority, priorityCounterKey)
  local prioCounter = rcall("INCR", priorityCounterKey)
  return priority * 0x100000000 + prioCounter % 0x100000000
end
local function addJobWithPriority(markerKey, prioritizedKey, priority, jobId, priorityCounterKey,
  isPausedOrMaxed)
  local score = getPriorityScore(priority, priorityCounterKey)
  rcall("ZADD", prioritizedKey, score, jobId)
  addBaseMarkerIfNeeded(markerKey, isPausedOrMaxed)
end
--[[
  Function to check for the meta.paused key to decide if we are paused or not
  (since an empty list and !EXISTS are not really the same).
]]
local function getTargetQueueList(queueMetaKey, activeKey, waitKey, pausedKey)
  local queueAttributes = rcall("HMGET", queueMetaKey, "paused", "concurrency", "max", "duration")
  if queueAttributes[1] then
    return pausedKey, true, queueAttributes[3], queueAttributes[4]
  else
    if queueAttributes[2] then
      local activeCount = rcall("LLEN", activeKey)
      if activeCount >= tonumber(queueAttributes[2]) then
        return waitKey, true, queueAttributes[3], queueAttributes[4]
      else
        return waitKey, false, queueAttributes[3], queueAttributes[4]
      end
    end
  end
  return waitKey, false, queueAttributes[3], queueAttributes[4]
end
--[[
  Function to store a job
]]
local function storeJob(eventsKey, jobIdKey, jobId, name, data, opts, timestamp,
                        parentKey, parentData, repeatJobKey)
    local jsonOpts = cjson.encode(opts)
    local delay = opts['delay'] or 0
    local priority = opts['priority'] or 0
    local debounceId = opts['de'] and opts['de']['id']
    local optionalValues = {}
    if parentKey ~= nil then
        table.insert(optionalValues, "parentKey")
        table.insert(optionalValues, parentKey)
        table.insert(optionalValues, "parent")
        table.insert(optionalValues, parentData)
    end
    if repeatJobKey then
        table.insert(optionalValues, "rjk")
        table.insert(optionalValues, repeatJobKey)
    end
    if debounceId then
        table.insert(optionalValues, "deid")
        table.insert(optionalValues, debounceId)
    end
    rcall("HMSET", jobIdKey, "name", name, "data", data, "opts", jsonOpts,
          "timestamp", timestamp, "delay", delay, "priority", priority,
          unpack(optionalValues))
    rcall("XADD", eventsKey, "*", "event", "added", "jobId", jobId, "name", name)
    return delay, priority
end
local function storeAndEnqueueJob(eventsKey, jobIdKey, jobId, name, data, opts,
    timestamp, parentKey, parentData, repeatJobKey, maxEvents,
    waitKey, pausedKey, activeKey, metaKey, prioritizedKey,
    priorityCounterKey, delayedKey, markerKey)
  local delay, priority = storeJob(eventsKey, jobIdKey, jobId, name, data,
      opts, timestamp, parentKey, parentData, repeatJobKey)
  if delay ~= 0 and delayedKey then
    addDelayedJob(jobId, delayedKey, eventsKey, timestamp, maxEvents, markerKey, delay)
  else
    local target, isPausedOrMaxed = getTargetQueueList(metaKey, activeKey, waitKey, pausedKey)
    if priority > 0 then
      addJobWithPriority(markerKey, prioritizedKey, priority, jobId,
          priorityCounterKey, isPausedOrMaxed)
    else
      local pushCmd = opts['lifo'] and 'RPUSH' or 'LPUSH'
      addJobInTargetList(target, markerKey, pushCmd, isPausedOrMaxed, jobId)
    end
    rcall("XADD", eventsKey, "MAXLEN", "~", maxEvents, "*", "event", "waiting",
        "jobId", jobId)
  end
  return delay, priority
end
local function addJobFromScheduler(jobKey, jobId, opts, waitKey, pausedKey, activeKey, metaKey, 
  prioritizedKey, priorityCounter, delayedKey, markerKey, eventsKey, name, maxEvents, timestamp,
  data, jobSchedulerId, repeatDelay)
  opts['delay'] = repeatDelay
  opts['jobId'] = jobId
  storeAndEnqueueJob(eventsKey, jobKey, jobId, name, data, opts,
      timestamp, nil, nil, jobSchedulerId, maxEvents,
      waitKey, pausedKey, activeKey, metaKey, prioritizedKey,
      priorityCounter, delayedKey, markerKey)
end
--[[
  Function to get max events value or set by default 10000.
]]
local function getOrSetMaxEvents(metaKey)
  local maxEvents = rcall("HGET", metaKey, "opts.maxLenEvents")
  if not maxEvents then
    maxEvents = 10000
    rcall("HSET", metaKey, "opts.maxLenEvents", maxEvents)
  end
  return maxEvents
end
local function getJobSchedulerEveryNextMillis(prevMillis, every, now, offset, startDate)
    local nextMillis
    if not prevMillis then
        if startDate then
            -- Assuming startDate is passed as milliseconds from JavaScript
            nextMillis = tonumber(startDate)
            nextMillis = nextMillis > now and nextMillis or now
        else
            nextMillis = now
            -- For the first iteration with no startDate and an explicit
            -- offset, align nextMillis to the next offset slot strictly
            -- after now. Without this the user-supplied offset is
            -- recorded but ignored, and the first job fires at now
            -- instead of the next aligned timestamp (issue #3705).
            if offset and offset > 0 then
                local aligned = math.floor(nextMillis / every) * every + offset
                if aligned <= nextMillis then
                    aligned = aligned + every
                end
                nextMillis = aligned
            end
        end
    else
        nextMillis = prevMillis + every
        -- check if we may have missed some iterations
        if nextMillis < now then
            nextMillis = math.floor(now / every) * every + every + (offset or 0)
        end
    end
    if not offset or offset == 0 then
        local timeSlot = math.floor(nextMillis / every) * every;
        offset = nextMillis - timeSlot;
    end
    -- Return a tuple nextMillis, offset
    return math.floor(nextMillis), math.floor(offset)
end
local prevMillis = rcall("ZSCORE", repeatKey, jobSchedulerId)
-- Validate that scheduler exists.
-- If it does not exist we should not iterate anymore.
if prevMillis then
    prevMillis = tonumber(prevMillis)
    local schedulerKey = repeatKey .. ":" .. jobSchedulerId
    local schedulerAttributes = rcall("HMGET", schedulerKey, "name", "data", "every", "startDate", "offset")
    local every = tonumber(schedulerAttributes[3])
    local now = tonumber(timestamp)
    -- If every is not found in scheduler attributes, try to get it from job options
    if not every and jobOpts['repeat'] and jobOpts['repeat']['every'] then
        every = tonumber(jobOpts['repeat']['every'])
    end
    if every then
        local startDate = schedulerAttributes[4]
        local jobOptsOffset = jobOpts['repeat'] and jobOpts['repeat']['offset'] or 0
        local offset = schedulerAttributes[5] or jobOptsOffset or 0
        local newOffset
        nextMillis, newOffset = getJobSchedulerEveryNextMillis(prevMillis, every, now, offset, startDate)
        if not offset then
            rcall("HSET", schedulerKey, "offset", newOffset)
            jobOpts['repeat']['offset'] = newOffset
        end
    end
    local nextDelayedJobId = "repeat:" .. jobSchedulerId .. ":" .. nextMillis
    local nextDelayedJobKey = schedulerKey .. ":" .. nextMillis
    local currentDelayedJobId = "repeat:" .. jobSchedulerId .. ":" .. prevMillis
    if producerId == currentDelayedJobId then
        local eventsKey = KEYS[9]
        local maxEvents = getOrSetMaxEvents(metaKey)
        if rcall("EXISTS", nextDelayedJobKey) ~= 1 then
            rcall("ZADD", repeatKey, nextMillis, jobSchedulerId)
            rcall("HINCRBY", schedulerKey, "ic", 1)
            rcall("INCR", KEYS[8])
            -- TODO: remove this workaround in next breaking change,
            -- all job-schedulers must save job data
            local templateData = schedulerAttributes[2] or ARGV[3]
            if templateData and templateData ~= '{}' then
                rcall("HSET", schedulerKey, "data", templateData)
            end
            local delay = nextMillis - now
            -- Fast Clamp delay to minimum of 0
            if delay < 0 then
                delay = 0
            end
            jobOpts["delay"] = delay
            addJobFromScheduler(nextDelayedJobKey, nextDelayedJobId, jobOpts, waitKey, pausedKey, KEYS[12], metaKey,
                prioritizedKey, KEYS[10], delayedKey, KEYS[7], eventsKey, schedulerAttributes[1], maxEvents, ARGV[5],
                templateData or '{}', jobSchedulerId, delay)
            -- TODO: remove this workaround in next breaking change
            if KEYS[11] ~= "" then
                rcall("HSET", KEYS[11], "nrjid", nextDelayedJobId)
            end
            return nextDelayedJobId .. "" -- convert to string
        else
            rcall("XADD", eventsKey, "MAXLEN", "~", maxEvents, "*", "event", "duplicated", "jobId", nextDelayedJobId)
        end
    end
end
`,keys:12};e.s(["updateJobScheduler",0,rb],790894),e.i(790894);let rg={name:"updateProgress",content:`--[[
  Update job progress
  Input:
    KEYS[1] Job id key
    KEYS[2] event stream key
    KEYS[3] meta key
    ARGV[1] id
    ARGV[2] progress
  Output:
     0 - OK
    -1 - Missing job.
  Event:
    progress(jobId, progress)
]]
local rcall = redis.call
-- Includes
--[[
  Function to get max events value or set by default 10000.
]]
local function getOrSetMaxEvents(metaKey)
  local maxEvents = rcall("HGET", metaKey, "opts.maxLenEvents")
  if not maxEvents then
    maxEvents = 10000
    rcall("HSET", metaKey, "opts.maxLenEvents", maxEvents)
  end
  return maxEvents
end
if rcall("EXISTS", KEYS[1]) == 1 then -- // Make sure job exists
    local maxEvents = getOrSetMaxEvents(KEYS[3])
    rcall("HSET", KEYS[1], "progress", ARGV[2])
    rcall("XADD", KEYS[2], "MAXLEN", "~", maxEvents, "*", "event", "progress",
          "jobId", ARGV[1], "data", ARGV[2]);
    return 0
else
    return -1
end
`,keys:3};e.s(["updateProgress",0,rg],917295),e.i(917295);let rv={name:"updateRepeatableJobMillis",content:`--[[
  Adds a repeatable job
    Input:
      KEYS[1] 'repeat' key
      ARGV[1] next milliseconds
      ARGV[2] custom key
      ARGV[3] legacy custom key TODO: remove this logic in next breaking change
      Output:
        repeatableKey  - OK
]]
local rcall = redis.call
local repeatKey = KEYS[1]
local nextMillis = ARGV[1]
local customKey = ARGV[2]
local legacyCustomKey = ARGV[3]
if rcall("ZSCORE", repeatKey, customKey) then
    rcall("ZADD", repeatKey, nextMillis, customKey)
    return customKey
elseif rcall("ZSCORE", repeatKey, legacyCustomKey) ~= false then
    rcall("ZADD", repeatKey, nextMillis, legacyCustomKey)
    return legacyCustomKey
end
return ''
`,keys:1};e.s(["updateRepeatableJobMillis",0,rv],587079),e.i(587079),e.s(["addDelayedJob",0,tD,"addJobScheduler",0,tO,"addLog",0,tR,"addParentJob",0,tP,"addPrioritizedJob",0,tM,"addRepeatableJob",0,tL,"addStandardJob",0,tq,"changeDelay",0,tJ,"changePriority",0,tV,"cleanJobsInSet",0,tF,"drain",0,tU,"extendLock",0,tB,"extendLocks",0,tG,"getCounts",0,t$,"getCountsPerPriority",0,tY,"getDependencyCounts",0,tz,"getJobScheduler",0,tQ,"getMetrics",0,tW,"getRanges",0,tH,"getRateLimitTtl",0,tZ,"getState",0,tX,"getStateV2",0,t0,"isFinished",0,t1,"isJobInList",0,t2,"isMaxed",0,t3,"moveJobFromActiveToWait",0,t4,"moveJobsToWait",0,t6,"moveStalledJobsToWait",0,t5,"moveToActive",0,t8,"moveToDelayed",0,t9,"moveToFinished",0,t7,"moveToWaitingChildren",0,re,"obliterate",0,rt,"paginate",0,rr,"pause",0,ri,"promote",0,rn,"releaseLock",0,ra,"removeChildDependency",0,rs,"removeDeduplicationKey",0,ro,"removeJob",0,rl,"removeJobScheduler",0,rd,"removeOrphanedJobs",0,ru,"removeRepeatable",0,rc,"removeUnprocessedChildren",0,rp,"reprocessJob",0,rh,"retryJob",0,rm,"saveStacktrace",0,ry,"updateData",0,rf,"updateJobScheduler",0,rb,"updateProgress",0,rg,"updateRepeatableJobMillis",0,rv],984295);var rS=e.i(984295);let rE=new WeakMap;function rK(e){if(!0===e.__bullmq_iredis)return e;let t=rE.get(e);if(t)return t;let r=!0===e.isCluster,i=new Map,n=Object.create(null);n.__bullmq_iredis=!0,n.isCluster=r,n.runCommand=(t,r)=>e[t](r),n.pipeline=(...t)=>rI(e.pipeline(...t)),n.multi=(...t)=>rI(e.multi(...t)),"function"==typeof e.duplicate&&(n.duplicate=t=>{var i;if(r){let r=(null==(i=e.options)?void 0:i.redisOptions)||{},n=t?Object.assign(Object.assign({},r),t):r;return rK(e.duplicate(void 0,{redisOptions:n}))}return rK(e.duplicate(t))}),n.hset=(t,r,...i)=>{if("string"==typeof r)return e.hset(t,r,...i);let n=[t];for(let[e,t]of Object.entries(r))n.push(e,t);return e.hset(...n)},n.set=(t,r,i,...n)=>{if("string"==typeof i||null==i)return e.set(t,r,...null!=i?[i,...n]:[]);let a=[t,r];return null!=i.PX?a.push("PX",i.PX):null!=i.EX&&a.push("EX",i.EX),e.set(...a)},n.zrange=(t,r,i,n,...a)=>"string"==typeof n?e.zrange(t,r,i,n,...a):(null==n?void 0:n.WITHSCORES)?e.zrange(t,r,i,"WITHSCORES"):e.zrange(t,r,i),n.zrevrange=(t,r,i,n,...a)=>"string"==typeof n?e.zrevrange(t,r,i,n,...a):(null==n?void 0:n.WITHSCORES)?e.zrevrange(t,r,i,"WITHSCORES"):e.zrevrange(t,r,i),n.xadd=(t,r,i,...n)=>{if("string"==typeof i)return e.xadd(t,r,i,...n);let a=n[0],s=[t];for(let[e,t]of((null==a?void 0:a.MAXLEN)!=null&&(s.push("MAXLEN"),!1!==a.approximate&&s.push("~"),s.push(a.MAXLEN)),s.push(r),Object.entries(i)))s.push(e,t);return e.xadd(...s)},n.xread=(t,...r)=>{if("string"==typeof t)return e.xread(t,...r);let i=r[0],n=[];for(let e of((null==i?void 0:i.BLOCK)!=null&&n.push("BLOCK",i.BLOCK),(null==i?void 0:i.COUNT)!=null&&n.push("COUNT",i.COUNT),n.push("STREAMS"),t))n.push(e.key);for(let e of t)n.push(e.id);return e.xread(...n)},n.xtrim=(t,r,i,...n)=>{if("string"==typeof i||0===n.length)return e.xtrim(t,r,i,...n);let a=n[0],s=[t,r];return(null==a?void 0:a.approximate)!==!1&&s.push("~"),s.push(i),e.xtrim(...s)},n.clientSetName=t=>e.client("SETNAME",t),n.clientList=()=>e.client("LIST"),n.scan=(t,...r)=>{if(0===r.length||"string"==typeof r[0]||"function"==typeof r[0])return e.scan(t,...r);let i=r[0],n=[t];return(null==i?void 0:i.MATCH)!=null&&n.push("MATCH",i.MATCH),(null==i?void 0:i.COUNT)!=null&&n.push("COUNT",i.COUNT),e.scan(...n)};let a=new Proxy(e,{get(e,t){if(t in n)return n[t];let r=Reflect.get(e,t,e);if("function"!=typeof r)return r;if(Object.prototype.hasOwnProperty.call(e,t))return r.bind(e);let a=i.get(t);if(void 0!==a)return a;let s=r.bind(e);return i.set(t,s),s},set:(e,t,r)=>t in n?(n[t]=r,!0):(i.delete(t),Reflect.set(e,t,r)),deleteProperty:(e,t)=>!(t in n)&&(i.delete(t),Reflect.deleteProperty(e,t)),has:(e,t)=>t in n||Reflect.has(e,t)});return rE.set(e,a),a}function rI(e){e.runCommand=function(t,r){return e[t](r),e};let t=e.hset.bind(e);e.hset=function(r,i){let n=[r];for(let[e,t]of Object.entries(i))n.push(e,t);return t(...n),e};let r=e.hscan.bind(e);e.hscan=function(t,i,n){return(null==n?void 0:n.COUNT)!=null?r(t,i,"COUNT",n.COUNT):r(t,i),e};let i=e.sscan.bind(e);return e.sscan=function(t,r,n){return(null==n?void 0:n.COUNT)!=null?i(t,r,"COUNT",n.COUNT):i(t,r),e},e}function rw(e){return!!e&&"object"==typeof e&&(!0===e.__bullmq_iredis||"function"==typeof e.runCommand&&"function"==typeof e.defineCommand&&"function"==typeof e.pipeline&&"function"==typeof e.multi&&"function"==typeof e.duplicate&&"function"==typeof e.scanStream&&"function"==typeof e.connect&&"function"==typeof e.disconnect&&"function"==typeof e.on&&"string"==typeof e.status&&"boolean"==typeof e.isCluster)}let rk=Symbol("bullmqClusterReconnectPromise"),rx=Symbol("bullmqClusterPatchedForBlocking"),r_=Symbol("bullmqClusterOriginalBzpopmin"),rT=Symbol("bullmqClusterWrappedBzpopmin"),rA=Symbol("bullmqClusterPatchRefCount"),rj=Symbol("bullmqClusterClosingRefCount");class rC extends tC.EventEmitter{constructor(e,t){if(super(),this.extraOptions=t,this.capabilities={canDoubleTimeout:!1,canBlockFor1Ms:!0},this.status="initializing",this.dbType="redis",this.packageVersion=tE,this.disabledBlockingClusterReconnect=!1,this.extraOptions=Object.assign({shared:!1,blocking:!0,skipVersionCheck:!1,skipWaitingForReady:!1,clusterReconnectTimeoutMs:3e4},t),es(e)){if(this._client=rw(e)?e:rK(e),this._client.options.keyPrefix)throw Error("BullMQ: ioredis does not support ioredis prefixes, use the prefix option instead.");this._client.isCluster?this.opts=this._client.options.redisOptions:this.opts=this._client.options,this.checkBlockingOptions("BullMQ: Your redis options maxRetriesPerRequest must be null.",this.opts,!0)}else this.checkBlockingOptions("BullMQ: WARNING! Your redis options maxRetriesPerRequest must be null and will be overridden by BullMQ.",e),this.opts=Object.assign({port:6379,host:"127.0.0.1",retryStrategy:function(e){return Math.max(Math.min(Math.exp(e),2e4),1e3)}},e),this.extraOptions.blocking&&(this.opts.maxRetriesPerRequest=null);this.skipVersionCheck=(null==t?void 0:t.skipVersionCheck)||!!(this.opts&&this.opts.skipVersionCheck),this.handleClientError=e=>{this.emit("error",e)},this.handleClientClose=()=>{this.emit("close")},this.handleClientReady=()=>{this.emit("ready")},this.initializing=this.init(),this.initializing.catch(e=>this.emit("error",e))}checkBlockingOptions(e,t,r=!1){if(this.extraOptions.blocking&&t&&t.maxRetriesPerRequest)if(r)throw Error(e);else console.error(e)}static async waitUntilReady(e){let t,r,i;if("ready"!==e.status&&!("connect"===e.status&&eo(e))){if("wait"===e.status)return e.connect();if("end"===e.status)throw new W(Q.CONNECTION_CLOSED_ERROR_MSG);try{await new Promise((n,a)=>{let s;i=e=>{s=e},t=()=>{n()},r=()=>{"end"!==e.status?a(s||new W(Q.CONNECTION_CLOSED_ERROR_MSG)):s?a(s):n()},ei(e,3),e.once("ready",t),e.on("end",r),e.once("error",i)})}finally{e.removeListener("end",r),e.removeListener("error",i),e.removeListener("ready",t),ei(e,-3)}}}get client(){return this.initializing}loadCommands(e,t){let r=t||rS;for(let t in r){let i=`${r[t].name}:${e}`;this._client[i]||this._client.defineCommand(i,{numberOfKeys:r[t].keys,lua:r[t].content})}}async init(){if(!this._client)if(rC.clientFactory)this._client=rC.clientFactory(this.opts);else{let e=this.opts,{url:t}=e,r=ey(e,["url"]),i=t?new tN.default(t,r):new tN.default(r);this._client=rK(i)}if(ei(this._client,3),this._client.on("error",this.handleClientError),this._client.on("close",this.handleClientClose),this._client.on("ready",this.handleClientReady),this.patchBlockingClusterClient(),this.extraOptions.skipWaitingForReady||await rC.waitUntilReady(this._client),this.loadCommands(this.packageVersion),"end"!==this._client.status){let e=await this.getRedisVersionAndType();if(this.version=e.version,this.dbType=e.databaseType,!0!==this.skipVersionCheck&&!this.closing){if(ec(this.version,rC.minimumVersion,this.dbType))throw Error(`Redis version needs to be greater or equal than ${rC.minimumVersion} Current: ${this.version}`);ec(this.version,rC.recommendedMinimumVersion,this.dbType)&&console.warn(`It is highly recommended to use a minimum Redis version of ${rC.recommendedMinimumVersion}
             Current: ${this.version}`)}this.capabilities={canDoubleTimeout:!ec(this.version,"6.0.0",this.dbType),canBlockFor1Ms:!ec(this.version,"7.0.8",this.dbType)},this.status="ready"}return this._client}patchBlockingClusterClient(){var e;let t=this._client;if(!this.extraOptions.blocking||!eo(t)||"function"!=typeof t.bzpopmin)return;let r=null!=(e=this.extraOptions.clusterReconnectTimeoutMs)?e:3e4;if(t[rA]=(t[rA]||0)+1,this.patchedBlockingClusterClient=t,t[rx])return;let i=t.bzpopmin,n=async(...e)=>{await rC.reconnectClusterIfNeeded(t,r);try{return await i.apply(t,e)}catch(e){if(rC.shouldReconnectClusterAfterError(t,e))try{await rC.reconnectCluster(t,r)}catch(e){}throw e}};t[r_]=i,t[rT]=n,t[rx]=!0,t.bzpopmin=n}disableBlockingClusterReconnect(){let e=this.patchedBlockingClusterClient;e&&!this.disabledBlockingClusterReconnect&&(e[rj]=(e[rj]||0)+1,this.disabledBlockingClusterReconnect=!0)}releaseBlockingClusterClientPatch(){let e=this.patchedBlockingClusterClient;if(!e)return;if(this.disabledBlockingClusterReconnect){let t=(e[rj]||1)-1;t>0?e[rj]=t:delete e[rj],this.disabledBlockingClusterReconnect=!1}let t=(e[rA]||1)-1;if(t>0){e[rA]=t,this.patchedBlockingClusterClient=void 0;return}e[r_]&&e.bzpopmin===e[rT]&&(e.bzpopmin=e[r_]),delete e[rA],delete e[rj],delete e[r_],delete e[rT],delete e[rx],this.patchedBlockingClusterClient=void 0}static isClusterWithEmptyNodes(e){return"function"==typeof e.nodes&&0===e.nodes().length}static isReconnectingDisabled(e){let t=e[rA]||0,r=e[rj]||0;return 0===t||r>=t||"end"===e.status||"closing"===e.status}static async reconnectClusterIfNeeded(e,t){!rC.isReconnectingDisabled(e)&&rC.isClusterWithEmptyNodes(e)&&await rC.reconnectCluster(e,t)}static shouldReconnectClusterAfterError(e,t){var r,i;if(rC.isReconnectingDisabled(e))return!1;let n=[t.message,null==(r=t.cause)?void 0:r.message,null==(i=t.lastNodeError)?void 0:i.message].join(" ");return rC.isClusterWithEmptyNodes(e)||/Command timed out|Failed to refresh slots cache/i.test(n)}static async reconnectCluster(e,t){rC.isReconnectingDisabled(e)||(e[rk]||(e[rk]=rC.connectClusterWithTimeout(e,t).finally(()=>{e[rk]=null})),await e[rk])}static async connectClusterWithTimeout(e,t){let r;e.disconnect(!1);try{await Promise.race([e.connect(),new Promise((e,i)=>{var n;null==(n=(r=setTimeout(()=>{i(new W(`BullMQ: cluster reconnect timed out after ${t}ms`))},t)).unref)||n.call(r)})])}finally{r&&clearTimeout(r)}}async disconnect(e=!0){let t=await this.client;if("end"!==t.status){let r,i;if(!e)return t.disconnect();let n=new Promise((e,n)=>{ei(t,2),t.once("end",e),t.once("error",n),r=e,i=n});t.disconnect();try{await n}finally{ei(t,-2),t.removeListener("end",r),t.removeListener("error",i)}}}async reconnect(){return(await this.client).connect()}async close(e=!1){var t;if(!this.closing){let r=this.status;this.status="closing",this.closing=!0,this.disableBlockingClusterReconnect();try{"ready"===r&&await this.initializing,this.extraOptions.shared||("initializing"==r||e?(this._client.disconnect(),null==(t=this.initializing)||t.catch(()=>{})):await this._client.quit(),this._client.status="end")}catch(e){if(eu(e))throw e}finally{this.releaseBlockingClusterClientPatch(),this._client.off("error",this.handleClientError),this._client.off("close",this.handleClientClose),this._client.off("ready",this.handleClientReady),ei(this._client,-3),this.removeAllListeners(),this.status="closed"}}}async getRedisVersionAndType(){let e;if(this.skipVersionCheck)return{version:rC.minimumVersion,databaseType:"redis"};let t=await this._client.info(),r="redis_version:",i="maxmemory_policy:",n=t.split(/\r?\n/),a="redis";for(let t=0;t<n.length;t++){let s=n[t];if(s.includes("dragonfly_version:")||s.includes("server:Dragonfly")?(a="dragonfly",0===s.indexOf("dragonfly_version:")&&(e=s.substr(18))):s.includes("valkey_version:")||s.includes("server:Valkey")?(a="valkey",0===s.indexOf("valkey_version:")&&(e=s.substr(15))):0===s.indexOf(r)&&(e=s.substr(r.length),"redis"===a&&(a="redis")),0===s.indexOf(i)){let e=s.substr(i.length);"noeviction"!==e&&console.warn(`IMPORTANT! Eviction policy is ${e}. It should be "noeviction"`)}}if(!e){for(let t of n)if(t.includes("version:")){let r=t.split(":");if(r.length>=2){e=r[1];break}}}return{version:e||rC.minimumVersion,databaseType:a}}get redisVersion(){return this.version}get databaseType(){return this.dbType}}rC.minimumVersion="5.0.0",rC.recommendedMinimumVersion="6.2.0",q.EventEmitter;var rN=q;function rD(e){return 1===e.length&&Array.isArray(e[0])?e[0]:e}function rO(e){return(null==e?void 0:e.message)==="Disconnects client"||(null==e?void 0:e.message)==="The client is closed"||(null==e?void 0:e.message)==="Connection is closed."}class rR extends rN.EventEmitter{get status(){return this.statusOverride?this.statusOverride:this.raw.isReady?"ready":this.raw.isOpen?"connect":this.hasConnected?"end":"wait"}set status(e){if("end"===e&&(this.destroying=!0,this.raw.isOpen))try{this.raw.quit().catch(()=>{})}catch(e){}this.statusOverride=e}get options(){var e;return null!=(e=this.raw.options)?e:{}}set options(e){}constructor(e){super(),this.raw=e,this.scripts=new Map,this.hasConnected=!1,this.destroying=!1,this.isCluster=!1,e.on("ready",()=>{this.hasConnected=!0,this.connectionName?this.raw.clientSetName(this.connectionName).then(()=>this.emit("ready"),()=>this.emit("ready")):this.emit("ready")}),e.on("error",e=>{this.destroying&&rO(e)||this.emit("error",e)}),e.on("end",()=>this.emit("close")),e.on("reconnecting",()=>this.emit("reconnecting")),e.isOpen||(this.connectPromise=e.connect().then(()=>{this.connectPromise=void 0},e=>{this.connectPromise=void 0}))}async connect(){return this.connectPromise?this.connectPromise:this.raw.isOpen?void(!this.raw.isReady&&await new Promise((e,t)=>{let r=()=>{a(),e()},i=e=>{a(),t(e)},n=()=>{a(),t(Error("Connection ended before ready event"))},a=()=>{this.off("ready",r),this.off("error",i),this.off("end",n)};this.once("ready",r),this.once("error",i),this.once("end",n)})):(this.connectPromise=this.raw.connect().then(()=>{this.connectPromise=void 0},e=>{throw this.connectPromise=void 0,e}),this.connectPromise)}disconnect(e=!1){this.destroying=!0,e||(this.statusOverride="end");try{this.raw.isOpen&&this.raw.destroy()}catch(e){}this.emit("close"),e?(this.statusOverride=void 0,this.emit("reconnecting"),this.connect().catch(e=>{rO(e)||this.emit("error",e)}).finally(()=>{this.destroying=!1})):this.emit("end")}async quit(){if(this.destroying||"end"===this.statusOverride)return setImmediate(()=>{this.emit("end"),this.emit("close")}),"OK";this.destroying=!0;try{if(this.raw.isOpen)try{await this.raw.quit()}catch(e){}}catch(e){}return this.statusOverride="end",setImmediate(()=>{this.emit("end"),this.emit("close")}),"OK"}duplicate(...e){let t=new rR(this.raw.duplicate());for(let[e,r]of this.scripts)t.scripts.set(e,r),t[e]=(...r)=>t.runCommand(e,r);let r=e[0];return r&&"object"==typeof r&&r.connectionName&&(t.connectionName=r.connectionName),t}defineCommand(e,t){let r=(0,z.createHash)("sha1").update(t.lua).digest("hex");this.scripts.set(e,{sha:r,lua:t.lua,numberOfKeys:t.numberOfKeys}),this[e]=(...t)=>this.runCommand(e,t),this.raw.scriptLoad(t.lua).catch(()=>{})}async runCommand(e,t){var r,i;let n=this.scripts.get(e);if(!n)throw Error(`BullMQ: unknown command "${e}"`);let a=rD(t),{sha:s,lua:o,numberOfKeys:l}=n,d=a.slice(0,l).map(String),u=a.slice(l).map(e=>Buffer.isBuffer(e)?e:null==e?"":String(e));try{return await this.raw.evalSha(s,{keys:d,arguments:u})}catch(e){if(this.destroying&&rO(e))return null;if(rO(e))throw new W(e.message,e);if(null==(i=null==(r=null==e?void 0:e.message)?void 0:r.includes)?void 0:i.call(r,"NOSCRIPT"))try{return await this.raw.eval(o,{keys:d,arguments:u})}catch(e){if(this.destroying&&rO(e))return null;if(rO(e))throw new W(e.message,e);throw e}throw e}}multi(){return new rP(this.raw.multi(),this.scripts)}pipeline(){return this.multi()}async hgetall(e){let t=await this.raw.hGetAll(e);return null!=t?t:{}}async hget(e,t){var r;return null!=(r=await this.raw.hGet(e,t))?r:null}async hmget(e,...t){return(await this.raw.hmGet(e,t)).map(e=>null!=e?e:null)}async hset(e,t,...r){if("object"==typeof t)return await this.raw.hSet(e,t);let i={};i[t]=String(r[0]);for(let e=1;e<r.length;e+=2)i[String(r[e])]=String(r[e+1]);return await this.raw.hSet(e,i)}async hdel(e,...t){return await this.raw.hDel(e,t)}async hexists(e,t){return+!!await this.raw.hExists(e,t)}async get(e){var t;return null!=(t=await this.raw.get(e))?t:null}async set(e,t,r){let i={};return(null==r?void 0:r.PX)!=null?i.PX=r.PX:(null==r?void 0:r.EX)!=null&&(i.EX=r.EX),await this.raw.set(e,String(t),i)}async del(...e){return 0===e.length?0:await this.raw.del(e)}async zrange(e,t,r,i){if(null==i?void 0:i.WITHSCORES){let i=await this.raw.zRangeWithScores(e,t,r),n=[];for(let e of i)n.push(e.value,String(e.score));return n}return await this.raw.zRange(e,t,r)}async zrevrange(e,t,r,i){if(null==i?void 0:i.WITHSCORES){let i=await this.raw.zRangeWithScores(e,t,r,{REV:!0}),n=[];for(let e of i)n.push(e.value,String(e.score));return n}return await this.raw.zRange(e,t,r,{REV:!0})}async zcard(e){return await this.raw.zCard(e)}async zscore(e,t){let r=await this.raw.zScore(e,t);return null!=r?String(r):null}async lrange(e,t,r){return await this.raw.lRange(e,t,r)}async llen(e){return await this.raw.lLen(e)}async ltrim(e,t,r){return await this.raw.lTrim(e,t,r),"OK"}async lpos(e,t){var r;return null!=(r=await this.raw.lPos(e,t))?r:null}async smembers(e){return await this.raw.sMembers(e)}async xadd(e,t,r,i){let n={};(null==i?void 0:i.MAXLEN)!=null&&(n.TRIM={strategy:"MAXLEN",threshold:i.MAXLEN,strategyModifier:!1===i.approximate?void 0:"~"});let a={};for(let[e,t]of Object.entries(r))a[e]=String(t);return await this.raw.xAdd(e,t,a,n)}async xread(e,t){let r,i={};(null==t?void 0:t.BLOCK)!=null&&(i.BLOCK=t.BLOCK),(null==t?void 0:t.COUNT)!=null&&(i.COUNT=t.COUNT);let n=e.map(e=>({key:e.key,id:e.id}));try{r=await this.raw.xRead(n,i)}catch(e){if(this.destroying&&rO(e))return null;if(rO(e))throw new W(e.message,e);throw e}return r?r.map(e=>[e.name,e.messages.map(e=>[e.id,Object.entries(e.message).flat()])]):null}async xtrim(e,t,r,i){let n=(null==i?void 0:i.approximate)===!1?void 0:"~";return await this.raw.xTrim(e,t,r,{strategyModifier:n})}async bzpopmin(e,t){let r;try{r=await this.raw.bzPopMin(e,t)}catch(e){if(this.destroying&&rO(e))return null;if(rO(e))throw new W(e.message,e);throw e}return r?[r.key,r.value,String(r.score)]:null}async info(){return await this.raw.info()}async clientSetName(e){return await this.raw.clientSetName(e)}async clientList(){return await this.raw.sendCommand(["CLIENT","LIST"])}async scan(e,t){let r={};(null==t?void 0:t.MATCH)&&(r.MATCH=t.MATCH),(null==t?void 0:t.COUNT)&&(r.COUNT=t.COUNT);let i=await this.raw.scan(String(e),r);return[String(i.cursor),i.keys]}scanStream(e){let t=this.raw,r=this.connectPromise,i={};e.match&&(i.MATCH=e.match),e.count&&(i.COUNT=e.count);let n=new tS.Readable({objectMode:!0,async read(){var e,a,s,o;try{r&&await r;try{for(var l,d=!0,u=function(e){if(!Symbol.asyncIterator)throw TypeError("Symbol.asyncIterator is not defined.");var t,r=e[Symbol.asyncIterator];return r?r.call(e):(e=function(e){var t="function"==typeof Symbol&&Symbol.iterator,r=t&&e[t],i=0;if(r)return r.call(e);if(e&&"number"==typeof e.length)return{next:function(){return e&&i>=e.length&&(e=void 0),{value:e&&e[i++],done:!e}}};throw TypeError(t?"Object is not iterable.":"Symbol.iterator is not defined.")}(e),t={},i("next"),i("throw"),i("return"),t[Symbol.asyncIterator]=function(){return this},t);function i(r){t[r]=e[r]&&function(t){return new Promise(function(i,n){var a,s,o,l;a=i,s=n,o=(t=e[r](t)).done,l=t.value,Promise.resolve(l).then(function(e){a({value:e,done:o})},s)})}}}(t.scanIterator(i));!(e=(l=await u.next()).done);d=!0)if(o=l.value,d=!1,!n.push(Array.isArray(o)?o:[o]))return}catch(e){a={error:e}}finally{try{!d&&!e&&(s=u.return)&&await s.call(u)}finally{if(a)throw a.error}}n.push(null)}catch(e){n.destroy(e)}}});return n}async keys(e){return await this.raw.keys(e)}async exists(...e){return 0===e.length?0:await this.raw.exists(e)}async zadd(e,...t){let r=[];for(let e=0;e<t.length;e+=2)r.push({score:Number(t[e]),value:String(t[e+1])});return await this.raw.zAdd(e,r)}async zrem(e,...t){return await this.raw.zRem(e,t)}async xlen(e){return await this.raw.xLen(e)}async xrevrange(e,t,r,...i){let n={};return"COUNT"===i[0]&&(n.COUNT=Number(i[1])),(await this.raw.xRevRange(e,t,r,n)).map(e=>[e.id,Object.entries(e.message).flat()])}async sadd(e,...t){return await this.raw.sAdd(e,t.map(String))}async scard(e){return await this.raw.sCard(e)}async lpush(e,...t){return await this.raw.lPush(e,t)}async rpop(e){return await this.raw.rPop(e)}async incr(e){return await this.raw.incr(e)}async incrby(e,t){return await this.raw.incrBy(e,t)}async flushall(){return await this.raw.flushAll()}}class rP{constructor(e,t){this.raw=e,this.scripts=t,this.transformers=[]}addIdentityTransformer(){this.transformers.push(e=>e)}hgetall(e){return this.raw.hGetAll(e),this.addIdentityTransformer(),this}hset(e,t){return this.raw.hSet(e,t),this.addIdentityTransformer(),this}hscan(e,t,r){let i={};return(null==r?void 0:r.COUNT)!=null&&(i.COUNT=r.COUNT),this.raw.hScan(e,String(t),i),this.transformers.push(e=>{if(!e)return["0",[]];let t=[];for(let r of e.entries||[])t.push(r.field,r.value);return[String(e.cursor),t]}),this}smembers(e){return this.raw.sMembers(e),this.addIdentityTransformer(),this}sscan(e,t,r){let i={};return(null==r?void 0:r.COUNT)!=null&&(i.COUNT=r.COUNT),this.raw.sScan(e,String(t),i),this.transformers.push(e=>e?[String(e.cursor),e.members||[]]:["0",[]]),this}zrange(e,t,r){return this.raw.zRange(e,t,r),this.addIdentityTransformer(),this}lrange(e,t,r){return this.raw.lRange(e,t,r),this.addIdentityTransformer(),this}llen(e){return this.raw.lLen(e),this.addIdentityTransformer(),this}del(...e){return e.length>0&&(this.raw.del(e),this.addIdentityTransformer()),this}runCommand(e,t){let r=this.scripts.get(e);if(!r)throw Error(`BullMQ: unknown command "${e}" in transaction`);let i=rD(t),{sha:n,lua:a,numberOfKeys:s}=r,o=i.slice(0,s).map(String),l=i.slice(s).map(e=>Buffer.isBuffer(e)?e:null==e?"":String(e));return this.raw.evalSha(n,{keys:o,arguments:l}),this.addIdentityTransformer(),this}async exec(){let e=await this.raw.exec();return e?e.map((e,t)=>{if(e instanceof Error)return[e,null];let r=this.transformers[t];return[null,r?r(e):e]}):null}}var rM=q;function rL(e){return 1===e.length&&Array.isArray(e[0])?e[0]:e}function rq(e){return null==e?[]:Array.isArray(e)?e.map(String):e instanceof Set?Array.from(e,e=>String(e)):[]}class rJ extends rM.EventEmitter{get status(){return this.statusOverride?this.statusOverride:this.closed?"end":this.raw.connected?"ready":this.hasConnected?"end":"wait"}set status(e){"end"===e&&(this.closing=!0,this.closed=!0),this.statusOverride=e}get options(){return{}}set options(e){}constructor(e,t){super(),this.raw=e,this.scripts=new Map,this.loadedScriptShas=new Set,this.hasConnected=!1,this.closed=!1,this.closing=!1,this.reconnecting=!1,this.reconnectTimer=null,this.reconnectAttempts=0,this.maxReconnectDelay=2e4,this.isCluster=!1,this._setupCallbacks(),(null==t?void 0:t.lazyConnect)||this.connect().catch(()=>{})}_setupCallbacks(){this.raw.onconnect=()=>{this.hasConnected=!0,this.closed=!1,this.closing=!1,this.reconnecting=!1,this.reconnectAttempts=0,this.statusOverride=void 0,this.loadedScriptShas.clear(),this.connectionName?this.clientSetName(this.connectionName).then(()=>this.emit("ready"),()=>this.emit("ready")):this.emit("ready")},this.raw.onclose=e=>{if(this.closing){this.closed=!0,this.emit("close"),this.emit("end");return}this.closed=!0,this.emit("close"),e&&this.emit("error",e),this._scheduleReconnect()}}_scheduleReconnect(){if(this.closing||this.reconnecting)return;this.reconnecting=!0,this.reconnectAttempts++;let e=Math.max(Math.min(100*Math.exp(this.reconnectAttempts),this.maxReconnectDelay),1e3);this.reconnectTimer=setTimeout(async()=>{if(this.reconnectTimer=null,this.closing){this.reconnecting=!1;return}try{let e=new this.raw.constructor(this.raw.url);this.raw=e,this.closed=!1,this.connecting=void 0,this._setupCallbacks(),await e.connect()}catch(e){this.reconnecting=!1,this.closing||this._scheduleReconnect()}},e)}async connect(){if(this.raw.connected){this.hasConnected=!0,this.closed=!1,this.closing=!1,this.statusOverride=void 0;return}if(!this.connecting){if(this.closed=!1,this.closing=!1,this.statusOverride=void 0,this.hasConnected&&!this.raw.connected){let e=this.raw.constructor;this.raw=new e(this.raw.url),this._setupCallbacks()}this.connecting=this.raw.connect().then(()=>{this.hasConnected=!0,this.closed=!1,this.closing=!1,this.statusOverride=void 0}).finally(()=>{this.connecting=void 0})}await this.connecting}_closeRaw(){this.reconnectTimer&&(clearTimeout(this.reconnectTimer),this.reconnectTimer=null),this.reconnecting=!1;let e=this.raw;e.onconnect=()=>{},e.onclose=()=>{},e.onerror=()=>{},e.connected&&setImmediate(()=>{try{e.connected&&e.close()}catch(e){}})}disconnect(e){if(!this.closed||e)if(e){this.closed=!0,this.statusOverride=void 0;let e=this.raw;e.onclose=()=>{},e.connected&&setImmediate(()=>{try{e.connected&&e.close()}catch(e){}}),this.emit("close"),this._scheduleReconnect()}else this.closing=!0,this.closed=!0,this.statusOverride="end",this._closeRaw(),this.emit("close"),this.emit("end")}async quit(){return this.closed?setImmediate(()=>{this.emit("end"),this.emit("close")}):(this.closing=!0,this.closed=!0,this.statusOverride="end",this._closeRaw(),setImmediate(()=>{this.emit("end"),this.emit("close")})),"OK"}duplicate(...e){let t=new rJ(new this.raw.constructor(this.raw.url));for(let[e,r]of this.scripts)t.scripts.set(e,r),t[e]=(...r)=>t.runCommand(e,r);let r=e[0];return r&&"object"==typeof r&&r.connectionName&&(t.connectionName=r.connectionName),t}defineCommand(e,t){let r=(0,z.createHash)("sha1").update(t.lua).digest("hex");this.scripts.set(e,{sha:r,lua:t.lua,numberOfKeys:t.numberOfKeys}),this[e]=(...t)=>this.runCommand(e,t)}async runCommand(e,t){let r=this.scripts.get(e);if(!r)throw Error(`BullMQ: unknown command "${e}"`);let i=rL(t),{sha:n,lua:a,numberOfKeys:s}=r,o=i.slice(0,s).map(String),l=i.slice(s).map(e=>Buffer.isBuffer(e)?e:null==e?"":String(e)),d=[n,String(o.length),...o,...l];return(async()=>{var e,t;try{let e=await this.sendCommand("EVALSHA",d);return this.loadedScriptShas.add(n),e}catch(r){if(null==(t=null==(e=null==r?void 0:r.message)?void 0:e.includes)?void 0:t.call(e,"NOSCRIPT")){let e=[a,String(o.length),...o,...l],t=await this.sendCommand("EVAL",e);return this.loadedScriptShas.add(n),t}throw r}})()}async ensureScriptsLoaded(e){let t=[],r=new Set;for(let i of e)this.loadedScriptShas.has(i.sha)||r.has(i.sha)||(r.add(i.sha),t.push(i));0!==t.length&&await Promise.all(t.map(async e=>{await this.sendCommand("SCRIPT",["LOAD",e.lua]),this.loadedScriptShas.add(e.sha)}))}sendCommand(e,t){return this.closing||this.closed?Promise.reject(new W("Connection is closed")):this.raw.send(e,t).catch(e=>{var t;let r;if("Socket closed unexpectedly"===(r=null!=(t=null==e?void 0:e.message)?t:"")||r.startsWith("Connection closed")||"Connection is closed."===r||"Connection has failed"===r)return Promise.reject(new W(this.closing||this.closed?"Connection is closed":e.message,e));throw e})}multi(){return new rV(this.raw,this.scripts,!0,this)}pipeline(){return new rV(this.raw,this.scripts,!1,this)}async hgetall(e){let t=await this.sendCommand("HGETALL",[e]);if(!t||Array.isArray(t)&&0===t.length)return{};if(Array.isArray(t)){let e={};for(let r=0;r<t.length;r+=2)e[String(t[r])]=String(t[r+1]);return e}return t}async hget(e,t){let r=await this.sendCommand("HGET",[e,t]);return null!=r?r:null}async hmget(e,...t){return(await this.sendCommand("HMGET",[e,...t])||[]).map(e=>null!=e?e:null)}async hset(e,t,...r){let i;if("object"==typeof t)for(let[r,n]of(i=[e],Object.entries(t)))i.push(r,String(n));else{i=[e,t,String(r[0])];for(let e=1;e<r.length;e+=2)i.push(String(r[e]),String(r[e+1]))}return await this.sendCommand("HSET",i)}async hdel(e,...t){return await this.sendCommand("HDEL",[e,...t])}async hexists(e,t){let r=await this.sendCommand("HEXISTS",[e,t]);return+(!0===r||1===r)}async get(e){let t=await this.sendCommand("GET",[e]);return null!=t?t:null}async set(e,t,r){let i=[e,String(t)];return(null==r?void 0:r.PX)!=null?i.push("PX",String(r.PX)):(null==r?void 0:r.EX)!=null&&i.push("EX",String(r.EX)),await this.sendCommand("SET",i)}async del(...e){return 0===e.length?0:await this.sendCommand("DEL",e)}async zrange(e,t,r,i){let n=[e,String(t),String(r)];(null==i?void 0:i.WITHSCORES)&&n.push("WITHSCORES");let a=await this.sendCommand("ZRANGE",n);return a?(null==i?void 0:i.WITHSCORES)&&a.length>0&&Array.isArray(a[0])?a.flatMap(e=>[String(e[0]),String(e[1])]):a.map(String):[]}async zrevrange(e,t,r,i){let n=[e,String(t),String(r)];(null==i?void 0:i.WITHSCORES)&&n.push("WITHSCORES"),n.push("REV");let a=await this.sendCommand("ZRANGE",n);return a?(null==i?void 0:i.WITHSCORES)&&a.length>0&&Array.isArray(a[0])?a.flatMap(e=>[String(e[0]),String(e[1])]):a.map(String):[]}async zcard(e){return await this.sendCommand("ZCARD",[e])}async zscore(e,t){let r=await this.sendCommand("ZSCORE",[e,t]);return null!=r?String(r):null}async lrange(e,t,r){return(await this.sendCommand("LRANGE",[e,String(t),String(r)])||[]).map(String)}async llen(e){return await this.sendCommand("LLEN",[e])}async ltrim(e,t,r){return await this.sendCommand("LTRIM",[e,String(t),String(r)]),"OK"}async lpos(e,t){let r=await this.sendCommand("LPOS",[e,t]);return null!=r?r:null}async smembers(e){return rq(await this.sendCommand("SMEMBERS",[e]))}async xadd(e,t,r,i){let n=[e];for(let[e,a]of((null==i?void 0:i.MAXLEN)!=null&&(n.push("MAXLEN"),!1!==i.approximate&&n.push("~"),n.push(String(i.MAXLEN))),n.push(t),Object.entries(r)))n.push(e,String(a));return await this.raw.send("XADD",n)}async xread(e,t){let r,i=[];for(let r of((null==t?void 0:t.COUNT)!=null&&i.push("COUNT",String(t.COUNT)),(null==t?void 0:t.BLOCK)!=null&&i.push("BLOCK",String(t.BLOCK)),i.push("STREAMS"),e))i.push(r.key);for(let t of e)i.push(t.id);try{r=await this.sendCommand("XREAD",i)}catch(e){if(this.closing)return null;throw e}return r?Array.isArray(r)?r.map(e=>[String(e[0]),(e[1]||[]).map(e=>[String(e[0]),(e[1]||[]).map(String)])]):Object.entries(r).map(([e,t])=>[e,(t||[]).map(e=>[String(e[0]),(e[1]||[]).map(String)])]):null}async xtrim(e,t,r,i){let n=[e,t];return(null==i?void 0:i.approximate)!==!1&&n.push("~"),n.push(String(r)),await this.sendCommand("XTRIM",n)}async bzpopmin(e,t){let r;try{r=await this.sendCommand("BZPOPMIN",[e,String(t)])}catch(e){if(this.closing)return null;throw e}return r&&0!==r.length?[String(r[0]),String(r[1]),String(r[2])]:null}async info(){return await this.sendCommand("INFO",[])}async clientSetName(e){return await this.sendCommand("CLIENT",["SETNAME",e])}async clientList(){return await this.sendCommand("CLIENT",["LIST"])}async scan(e,t){let r=[String(e)];(null==t?void 0:t.MATCH)&&r.push("MATCH",t.MATCH),(null==t?void 0:t.COUNT)&&r.push("COUNT",String(t.COUNT));let i=await this.sendCommand("SCAN",r),n=i[1];return[String(i[0]),Array.isArray(n)?n.map(String):[]]}scanStream(e){let t=this,r="0",i=!1,n=new tS.Readable({objectMode:!0,async read(){if(i&&"0"===r)return void n.push(null);i=!0;try{for(;;){let[i,a]=await t.scan(r,{MATCH:e.match,COUNT:e.count});if(r=i,a.length>0){n.push(a),"0"===r&&n.push(null);return}if("0"===r)return void n.push(null)}}catch(e){n.destroy(e)}}});return n}async keys(e){return(await this.sendCommand("KEYS",[e])||[]).map(String)}async exists(...e){if(0===e.length)return 0;let t=await this.sendCommand("EXISTS",e);return"boolean"==typeof t?+!!t:t}async zadd(e,...t){let r=[e];for(let e=0;e<t.length;e+=2)r.push(String(t[e]),String(t[e+1]));return await this.sendCommand("ZADD",r)}async zrem(e,...t){return await this.sendCommand("ZREM",[e,...t])}async xlen(e){return await this.sendCommand("XLEN",[e])}async xrevrange(e,t,r,...i){let n=[e,t,r];"COUNT"===i[0]&&n.push("COUNT",String(i[1]));let a=await this.sendCommand("XREVRANGE",n);return a?a.map(e=>[String(e[0]),(e[1]||[]).map(String)]):[]}async sadd(e,...t){return await this.sendCommand("SADD",[e,...t.map(String)])}async scard(e){return await this.sendCommand("SCARD",[e])}async lpush(e,...t){return await this.sendCommand("LPUSH",[e,...t])}async rpop(e){let t=await this.sendCommand("RPOP",[e]);return null!=t?t:null}async incr(e){return await this.sendCommand("INCR",[e])}async incrby(e,t){return await this.sendCommand("INCRBY",[e,String(t)])}async flushall(){return await this.sendCommand("FLUSHALL",[])}}class rV{constructor(e,t,r,i){this.raw=e,this.scripts=t,this.transactional=r,this.adapter=i,this.commands=[],this.transformers=[],this.scriptsToLoad=[]}addCommand(e,t,r){this.commands.push({cmd:e,args:t}),this.transformers.push(r||(e=>e))}hgetall(e){return this.addCommand("HGETALL",[e],e=>{if(!e||Array.isArray(e)&&0===e.length)return{};if(Array.isArray(e)){let t={};for(let r=0;r<e.length;r+=2)t[String(e[r])]=String(e[r+1]);return t}return e}),this}hset(e,t){let r=[e];for(let[e,i]of Object.entries(t))r.push(e,String(i));return this.addCommand("HSET",r),this}hscan(e,t,r){let i=[e,String(t)];return(null==r?void 0:r.COUNT)!=null&&i.push("COUNT",String(r.COUNT)),this.addCommand("HSCAN",i,e=>e&&Array.isArray(e)?[String(e[0]),rq(e[1])]:["0",[]]),this}smembers(e){return this.addCommand("SMEMBERS",[e],e=>rq(e)),this}sscan(e,t,r){let i=[e,String(t)];return(null==r?void 0:r.COUNT)!=null&&i.push("COUNT",String(r.COUNT)),this.addCommand("SSCAN",i,e=>e&&Array.isArray(e)?[String(e[0]),rq(e[1])]:["0",[]]),this}zrange(e,t,r){return this.addCommand("ZRANGE",[e,String(t),String(r)],e=>Array.isArray(e)?e.map(String):[]),this}lrange(e,t,r){return this.addCommand("LRANGE",[e,String(t),String(r)],e=>Array.isArray(e)?e.map(String):[]),this}llen(e){return this.addCommand("LLEN",[e]),this}del(...e){return e.length>0&&this.addCommand("DEL",e),this}runCommand(e,t){let r=this.scripts.get(e);if(!r)throw Error(`BullMQ: unknown command "${e}" in transaction`);let i=rL(t),{sha:n,numberOfKeys:a}=r,s=i.slice(0,a).map(String),o=i.slice(a).map(e=>Buffer.isBuffer(e)?e:null==e?"":String(e));return this.scriptsToLoad.push(r),this.addCommand("EVALSHA",[n,String(s.length),...s,...o]),this}async exec(){if(0===this.commands.length)return[];if(this.scriptsToLoad.length>0&&await this.adapter.ensureScriptsLoaded(this.scriptsToLoad),!this.transactional)return(await Promise.allSettled(this.commands.map(({cmd:e,args:t})=>this.adapter.sendCommand(e,t)))).map((e,t)=>{if("rejected"===e.status)return[e.reason,null];let r=this.transformers[t];return[null,r?r(e.value):e.value]});let e=e=>{};try{for(let{cmd:t,args:r}of(this.raw.send("MULTI",[]).catch(e),this.commands))this.raw.send(t,r).catch(e);let t=await this.raw.send("EXEC",[]);if(!t)return null;return t.map((e,t)=>{if(e instanceof Error)return[e,null];let r=this.transformers[t],i=r?r(e):e;return[null,i]})}catch(e){try{await this.raw.send("DISCARD",[])}catch(e){}throw e}}}var rF=e.i(564373),rU=q;class rB extends rU.EventEmitter{constructor(e,t={connection:{}},r=rC,i=!1){if(super(),this.name=e,this.opts=t,this.closed=!1,this.hasBlockingConnection=!1,this.hasBlockingConnection=i,this.opts=Object.assign({prefix:"bull"},t),!e)throw Error("Queue name must be provided");if(e.includes(":"))throw Error("Queue name cannot contain :");this.connection=new r(t.connection,{shared:es(t.connection),blocking:i,skipVersionCheck:t.skipVersionCheck,skipWaitingForReady:t.skipWaitingForReady}),this.connection.on("error",e=>this.emit("error",e)),this.connection.on("close",()=>{this.closing||this.emit("ioredis:close")});const n=new tj(t.prefix);this.qualifiedName=n.getQueueQualifiedName(e),this.keys=n.getKeys(e),this.toKey=t=>n.toKey(e,t),this.createScripts()}get client(){return this.connection.client}createScripts(){this.scripts=tx(this)}get redisVersion(){return this.connection.redisVersion}get databaseType(){return this.connection.databaseType}get Job(){return tT}emit(e,...t){try{return super.emit(e,...t)}catch(e){try{return super.emit("error",e)}catch(e){return console.error(e),!1}}}waitUntilReady(){return this.client}base64Name(){return Buffer.from(this.name).toString("base64")}clientName(e=""){let t=this.base64Name();return`${this.opts.prefix}:${t}${e}`}async close(){this.closing||(this.closing=this.connection.close()),await this.closing,this.closed=!0}disconnect(){return this.connection.disconnect()}async checkConnectionError(e,t=5e3){try{return await e()}catch(e){if(eu(e)&&this.emit("error",e),this.closing||!t)return;await er(t)}}trace(e,t,r,i,n){return eh(this.opts.telemetry,e,this.name,t,r,i,n)}}class rG extends rB{constructor(e,t,r){super(e,t,r),this.repeatStrategy=t.settings&&t.settings.repeatStrategy||r$}async upsertJobScheduler(e,t,r,i,n,{override:a,producerId:s}){let o,{every:l,limit:d,pattern:u,offset:c}=t;if(u&&l)throw Error("Both .pattern and .every options are defined for this repeatable job");if(!u&&!l)throw Error("Either .pattern or .every options must be defined for this repeatable job");if(t.immediately&&t.startDate)throw Error("Both .immediately and .startDate options are defined for this repeatable job");t.immediately&&t.every&&console.warn("Using option immediately with every does not affect the job's schedule. Job will run immediately anyway.");let p=t.count?t.count+1:1;if(void 0!==t.limit&&p>t.limit)return;let h=Date.now(),{endDate:m}=t;if(m&&h>new Date(m).getTime())return;let y=n.prevMillis||0;h=y<h?h:y;let{immediately:f}=t,b=ey(t,["immediately"]),g=l&&c?c:null;if(u&&(o=await this.repeatStrategy(h,t,r))<h&&(o=h),o||l)return this.trace(k.PRODUCER,"add",`${this.name}.${r}`,async(c,y)=>{var f,v;let S=n.telemetry;if(y){let e=null==(f=n.telemetry)?void 0:f.omitContext,t=(null==(v=n.telemetry)?void 0:v.metadata)||!e&&y;(t||e)&&(S={metadata:t,omitContext:e})}let E=this.getNextJobOpts(o,e,Object.assign(Object.assign({},n),{repeat:b,telemetry:S}),p,g);if(a){o<h&&(o=h);let[a,p]=await this.scripts.addJobScheduler(e,o,JSON.stringify(void 0===i?{}:i),tT.optsAsJSON(n),{name:r,startDate:t.startDate?new Date(t.startDate).getTime():void 0,endDate:m?new Date(m).getTime():void 0,tz:t.tz,pattern:u,every:l,limit:d,offset:g},tT.optsAsJSON(E),s),y="string"==typeof p?parseInt(p,10):p,f=new this.Job(this,r,i,Object.assign(Object.assign({},E),{delay:y}),a);return f.id=a,null==c||c.setAttributes({[I.JobSchedulerId]:e,[I.JobId]:f.id}),f}{let t=await this.scripts.updateJobSchedulerNextMillis(e,o,JSON.stringify(void 0===i?{}:i),tT.optsAsJSON(E),s);if(t){let n=new this.Job(this,r,i,E,t);return n.id=t,null==c||c.setAttributes({[I.JobSchedulerId]:e,[I.JobId]:n.id}),n}}})}getNextJobOpts(e,t,r,i,n){var a,s;let o=this.getSchedulerNextJobId({jobSchedulerId:t,nextMillis:e}),l=Date.now(),d=e+n-l,u=Object.assign(Object.assign({},r),{jobId:o,delay:d<0?0:d,timestamp:l,prevMillis:e,repeatJobKey:t});return u.repeat=Object.assign(Object.assign({},r.repeat),{offset:n,count:i,startDate:(null==(a=r.repeat)?void 0:a.startDate)?new Date(r.repeat.startDate).getTime():void 0,endDate:(null==(s=r.repeat)?void 0:s.endDate)?new Date(r.repeat.endDate).getTime():void 0}),u}async removeJobScheduler(e){return this.scripts.removeJobScheduler(e)}async getSchedulerData(e,t,r){let i=await e.hgetall(this.toKey("repeat:"+t));return this.transformSchedulerData(t,i,r)}transformSchedulerData(e,t,r){if(t&&Object.keys(t).length>0){let i={key:e,name:t.name,next:r};return t.ic&&(i.iterationCount=parseInt(t.ic)),t.limit&&(i.limit=parseInt(t.limit)),t.startDate&&(i.startDate=parseInt(t.startDate)),t.endDate&&(i.endDate=parseInt(t.endDate)),t.tz&&(i.tz=t.tz),t.pattern&&(i.pattern=t.pattern),t.every&&(i.every=parseInt(t.every)),t.offset&&(i.offset=parseInt(t.offset)),(t.data||t.opts)&&(i.template=this.getTemplateFromJSON(t.data,t.opts)),i}if(e.includes(":"))return this.keyToData(e,r)}keyToData(e,t){let r=e.split(":"),i=r.slice(4).join(":")||null;return{key:e,name:r[0],id:r[1]||null,endDate:parseInt(r[2])||null,tz:r[3]||null,pattern:i,next:t}}async isJobScheduler(e){let t=await this.client;return 1===await t.hexists(`${this.keys.repeat}:${e}`,"ic")}async getScheduler(e){let[t,r]=await this.scripts.getJobScheduler(e);return this.transformSchedulerData(e,t?ee(t):null,r?parseInt(r):null)}getTemplateFromJSON(e,t){let r={};return e&&(r.data=JSON.parse(e)),t&&(r.opts=tT.optsFromJSON(t)),r}async getJobSchedulers(e=0,t=-1,r=!1){let i=await this.client,n=this.keys.repeat,a=r?await i.zrange(n,e,t,{WITHSCORES:!0}):await i.zrevrange(n,e,t,{WITHSCORES:!0}),s=[];for(let e=0;e<a.length;e+=2)s.push(this.getSchedulerData(i,a[e],parseInt(a[e+1])));return Promise.all(s)}async getSchedulersCount(){let e=this.keys.repeat;return(await this.client).zcard(e)}getSchedulerNextJobId({nextMillis:e,jobSchedulerId:t}){return`repeat:${t}:${e}`}}let r$=(e,t)=>{let{pattern:r}=t,i=new Date(e),n=t.startDate&&new Date(t.startDate),a=(0,rF.parseExpression)(r,Object.assign(Object.assign({},t),{currentDate:n>i?n:i}));try{if(t.immediately)return new Date().getTime();return a.next().getTime()}catch(e){}};class rY{constructor(e,t){this.worker=e,this.opts=t,this.trackedJobs=new Map,this.closed=!1}start(){!this.closed&&this.opts.lockRenewTime>0&&this.startLockExtenderTimer()}async extendLocks(e){await this.worker.trace(k.INTERNAL,"extendLocks",this.worker.name,async t=>{null==t||t.setAttributes({[I.WorkerId]:this.opts.workerId,[I.WorkerName]:this.opts.workerName,[I.WorkerJobsToExtendLocks]:e});try{let t=e.map(e=>{var t;return(null==(t=this.trackedJobs.get(e))?void 0:t.token)||""}),r=await this.worker.extendJobLocks(e,t,this.opts.lockDuration);if(r.length>0)for(let e of(this.worker.emit("lockRenewalFailed",r),r))this.worker.emit("error",Error(`could not renew lock for job ${e}`));let i=e.filter(e=>!r.includes(e));i.length>0&&this.worker.emit("locksRenewed",{count:i.length,jobIds:i})}catch(e){this.worker.emit("error",e)}})}startLockExtenderTimer(){clearTimeout(this.lockRenewalTimer),this.closed||(this.lockRenewalTimer=setTimeout(async()=>{let e=Date.now(),t=[];for(let r of this.trackedJobs.keys()){let{ts:i,token:n,abortController:a}=this.trackedJobs.get(r);if(!i){this.trackedJobs.set(r,{token:n,ts:e,abortController:a});continue}i+this.opts.lockRenewTime/2<e&&(this.trackedJobs.set(r,{token:n,ts:e,abortController:a}),t.push(r))}t.length&&await this.extendLocks(t),this.startLockExtenderTimer()},this.opts.lockRenewTime/2))}async close(){this.closed||(this.closed=!0,this.lockRenewalTimer&&(clearTimeout(this.lockRenewalTimer),this.lockRenewalTimer=void 0),this.trackedJobs.clear())}trackJob(e,t,r,i=!1){let n=i?new Y:void 0;return!this.closed&&e&&this.trackedJobs.set(e,{token:t,ts:r,abortController:n}),n}untrackJob(e){this.trackedJobs.delete(e)}getActiveJobCount(){return this.trackedJobs.size}isRunning(){return!this.closed&&void 0!==this.lockRenewalTimer}cancelJob(e,t){let r=this.trackedJobs.get(e);return null!=r&&!!r.abortController&&(r.abortController.abort(t),!0)}cancelAllJobs(e){for(let t of this.trackedJobs.values())t.abortController&&t.abortController.abort(e)}getTrackedJobIds(){return Array.from(this.trackedJobs.keys())}}function rz(e){return String(e).replace(/\\/g,"\\\\").replace(/"/g,'\\"').replace(/\n/g,"\\n")}class rQ extends rB{getJob(e){return this.Job.fromId(this,e)}commandByType(e,t,r){return e.map(e=>{e="waiting"===e?"wait":e;let i=this.toKey(e);switch(e){case"completed":case"failed":case"delayed":case"prioritized":case"repeat":case"waiting-children":return r(i,t?"zcard":"zrange");case"active":case"wait":case"paused":return r(i,t?"llen":"lrange")}})}sanitizeJobTypes(e){let t="string"==typeof e?[e]:e;if(Array.isArray(t)&&t.length>0){let e=[...t];return -1!==e.indexOf("waiting")&&e.push("paused"),[...new Set(e)]}return["active","completed","delayed","failed","paused","prioritized","waiting","waiting-children"]}async count(){return await this.getJobCountByTypes("waiting","paused","delayed","prioritized","waiting-children")}async getRateLimitTtl(e){return this.scripts.getRateLimitTtl(e)}async getDebounceJobId(e){return(await this.client).get(`${this.keys.de}:${e}`)}async getDeduplicationJobId(e){return(await this.client).get(`${this.keys.de}:${e}`)}async getGlobalConcurrency(){let e=await this.client,t=await e.hget(this.keys.meta,"concurrency");return t?Number(t):null}async getGlobalRateLimit(){let e=await this.client,[t,r]=await e.hmget(this.keys.meta,"max","duration");return t&&r?{max:Number(t),duration:Number(r)}:null}async getJobCountByTypes(...e){return Object.values(await this.getJobCounts(...e)).reduce((e,t)=>e+t,0)}async getJobCounts(...e){let t=this.sanitizeJobTypes(e),r=await this.scripts.getCounts(t),i={};return r.forEach((e,r)=>{i[t[r]]=e||0}),i}async recordJobCountsMetric(...e){var t;let r=await this.getJobCounts(...e),i=null==(t=this.opts.telemetry)?void 0:t.meter;if(i&&"function"==typeof i.createGauge){let e=i.createGauge(w.QueueJobsCount,{description:"Number of jobs in the queue by state",unit:"{jobs}"});for(let[t,i]of Object.entries(r))e.record(i,{[I.QueueName]:this.name,[I.QueueJobsState]:t})}return r}getJobState(e){return this.scripts.getState(e)}async getMeta(){let e=await this.client,t=await e.hgetall(this.keys.meta),{concurrency:r,max:i,duration:n,paused:a,"opts.maxLenEvents":s}=t,o=ey(t,["concurrency","max","duration","paused","opts.maxLenEvents"]);return r&&(o.concurrency=Number(r)),s&&(o.maxLenEvents=Number(s)),i&&(o.max=Number(i)),n&&(o.duration=Number(n)),o.paused="1"===a,o}getCompletedCount(){return this.getJobCountByTypes("completed")}getFailedCount(){return this.getJobCountByTypes("failed")}getDelayedCount(){return this.getJobCountByTypes("delayed")}getActiveCount(){return this.getJobCountByTypes("active")}getPrioritizedCount(){return this.getJobCountByTypes("prioritized")}async getCountsPerPriority(e){let t=[...new Set(e)],r=await this.scripts.getCountsPerPriority(t),i={};return r.forEach((e,r)=>{i[`${t[r]}`]=e||0}),i}getWaitingCount(){return this.getJobCountByTypes("waiting")}getWaitingChildrenCount(){return this.getJobCountByTypes("waiting-children")}getWaiting(e=0,t=-1){return this.getJobs(["waiting"],e,t,!0)}getWaitingChildren(e=0,t=-1){return this.getJobs(["waiting-children"],e,t,!0)}getActive(e=0,t=-1){return this.getJobs(["active"],e,t,!0)}getDelayed(e=0,t=-1){return this.getJobs(["delayed"],e,t,!0)}getPrioritized(e=0,t=-1){return this.getJobs(["prioritized"],e,t,!0)}getCompleted(e=0,t=-1){return this.getJobs(["completed"],e,t,!1)}getFailed(e=0,t=-1){return this.getJobs(["failed"],e,t,!1)}async getDependencies(e,t,r,i){let n=this.toKey("processed"==t?`${e}:processed`:`${e}:dependencies`),{items:a,total:s,jobs:o}=await this.scripts.paginate(n,{start:r,end:i,fetchJobs:!0});return{items:a,jobs:o,total:s}}async getRanges(e,t=0,r=1,i=!1){let n=[];this.commandByType(e,!1,(e,t)=>{switch(t){case"lrange":n.push("lrange");break;case"zrange":n.push("zrange")}});let a=await this.scripts.getRanges(e,t,r,i),s=[];return a.forEach((e,t)=>{let r=e||[];s=i&&"lrange"===n[t]?s.concat(r.reverse()):s.concat(r)}),[...new Set(s)]}async getJobs(e,t=0,r=-1,i=!1){let n=this.sanitizeJobTypes(e);return Promise.all((await this.getRanges(n,t,r,i)).map(e=>this.Job.fromId(this,e)))}async getJobLogs(e,t=0,r=-1,i=!0){let n=(await this.client).multi(),a=this.toKey(e+":logs");i?n.lrange(a,t,r):n.lrange(a,-(r+1),-(t+1)),n.llen(a);let s=await n.exec();return i||s[0][1].reverse(),{logs:s[0][1],count:s[1][1]}}async baseGetClients(e){let t=await this.client;try{if(t.isCluster&&"function"==typeof t.nodes){let r=t.nodes(),i=[];for(let t=0;t<r.length;t++){let n=r[t],a="function"==typeof n.clientList?await n.clientList():await n.client("LIST"),s=this.parseClientList(a,e);i.push(s)}return i.reduce((e,t)=>e.length>t.length?e:t,[])}{let r=await t.clientList();return this.parseClientList(r,e)}}catch(e){if(!ed.test(e.message))throw e;return[{name:"GCP does not support client list"}]}}getWorkers(){let e=`${this.clientName()}`,t=`${this.clientName()}:w:`;return this.baseGetClients(r=>r&&(r===e||r.startsWith(t)))}async getWorkersCount(){return(await this.getWorkers()).length}async getQueueEvents(){let e=`${this.clientName()}:qe`;return this.baseGetClients(t=>t===e)}async getMetrics(e,t=0,r=-1){let[i,n,a]=await this.scripts.getMetrics(e,t,r);return{meta:{count:parseInt(i[0]||"0",10),prevTS:parseInt(i[1]||"0",10),prevCount:parseInt(i[2]||"0",10)},data:n.map(e=>+e||0),count:a}}parseClientList(e,t){let r=e.split(/\r?\n/),i=[];return r.forEach(e=>{let r={};e.split(" ").forEach(function(e){let t=e.indexOf("="),i=e.substring(0,t),n=e.substring(t+1);r[i]=n});let n=r.name;t(n)&&(r.name=this.name,r.rawname=n,i.push(r))}),i}async exportPrometheusMetrics(e){let t=await this.getJobCounts(),r=[];r.push("# HELP bullmq_job_count Number of jobs in the queue by state"),r.push("# TYPE bullmq_job_count gauge");let i=rz(this.name),n=e?Object.keys(e).reduce((t,r)=>`${t}, ${r}="${rz(e[r])}"`,""):"";for(let[e,a]of Object.entries(t))r.push(`bullmq_job_count{queue="${i}", state="${e}"${n}} ${a}`);let[a,s]=await Promise.all([this.getMetrics("completed"),this.getMetrics("failed")]);return r.push("# HELP bullmq_job_completed_total Total number of completed jobs"),r.push("# TYPE bullmq_job_completed_total counter"),r.push(`bullmq_job_completed_total{queue="${i}"${n}} ${a.meta.count}`),r.push("# HELP bullmq_job_failed_total Total number of failed jobs"),r.push("# TYPE bullmq_job_failed_total counter"),r.push(`bullmq_job_failed_total{queue="${i}"${n}} ${s.meta.count}`),r.join("\n")}}class rW extends rB{constructor(e,t,r){super(e,t,r),this.repeatStrategy=t.settings&&t.settings.repeatStrategy||rZ,this.repeatKeyHashAlgorithm=t.settings&&t.settings.repeatKeyHashAlgorithm||"md5"}async updateRepeatableJob(e,t,r,{override:i}){var n;let a=Object.assign({},r.repeat);null!=a.pattern||(a.pattern=a.cron),delete a.cron;let s=a.count?a.count+1:1;if(void 0!==a.limit&&s>a.limit)return;let o=Date.now(),{endDate:l}=a;if(l&&o>new Date(l).getTime())return;let d=r.prevMillis||0;o=d<o?o:d;let u=await this.repeatStrategy(o,a,e),{every:c,pattern:p}=a,h=!!((c||p)&&a.immediately),m=h&&c?o-u:void 0;if(u){let o;!d&&r.jobId&&(a.jobId=r.jobId);let y=rH(e,a),f=null!=(n=r.repeat.key)?n:this.hash(y);if(i)o=await this.scripts.addRepeatableJob(f,u,{name:e,endDate:l?new Date(l).getTime():void 0,tz:a.tz,pattern:p,every:c},y);else{let e=await this.client;o=await this.scripts.updateRepeatableJobMillis(e,f,u,y)}let{immediately:b}=a,g=ey(a,["immediately"]);return this.createNextJob(e,u,o,Object.assign(Object.assign({},r),{repeat:Object.assign({offset:m},g)}),t,s,h)}}async createNextJob(e,t,r,i,n,a,s){let o=this.getRepeatJobKey(e,t,r,n),l=Date.now(),d=t+(i.repeat.offset?i.repeat.offset:0)-l,u=Object.assign(Object.assign({},i),{jobId:o,delay:d<0||s?0:d,timestamp:l,prevMillis:t,repeatJobKey:r});return u.repeat=Object.assign(Object.assign({},i.repeat),{count:a}),this.Job.create(this,e,n,u)}getRepeatJobKey(e,t,r,i){return r.split(":").length>2?this.getRepeatJobId({name:e,nextMillis:t,namespace:this.hash(r),jobId:null==i?void 0:i.id}):this.getRepeatDelayedJobId({customKey:r,nextMillis:t})}async removeRepeatable(e,t,r){var i;let n=rH(e,Object.assign(Object.assign({},t),{jobId:r})),a=null!=(i=t.key)?i:this.hash(n),s=this.getRepeatJobId({name:e,nextMillis:"",namespace:this.hash(n),jobId:null!=r?r:t.jobId,key:t.key});return this.scripts.removeRepeatable(s,n,a)}async removeRepeatableByKey(e){let t=this.keyToData(e),r=this.getRepeatJobId({name:t.name,nextMillis:"",namespace:this.hash(e),jobId:t.id});return this.scripts.removeRepeatable(r,"",e)}async getRepeatableData(e,t,r){let i=await e.hgetall(this.toKey("repeat:"+t));return i?{key:t,name:i.name,endDate:parseInt(i.endDate)||null,tz:i.tz||null,pattern:i.pattern||null,every:i.every||null,next:r}:this.keyToData(t,r)}keyToData(e,t){let r=e.split(":"),i=r.slice(4).join(":")||null;return{key:e,name:r[0],id:r[1]||null,endDate:parseInt(r[2])||null,tz:r[3]||null,pattern:i,next:t}}async getRepeatableJobs(e=0,t=-1,r=!1){let i=await this.client,n=this.keys.repeat,a=r?await i.zrange(n,e,t,{WITHSCORES:!0}):await i.zrevrange(n,e,t,{WITHSCORES:!0}),s=[];for(let e=0;e<a.length;e+=2)s.push(this.getRepeatableData(i,a[e],parseInt(a[e+1])));return Promise.all(s)}async getRepeatableCount(){return(await this.client).zcard(this.toKey("repeat"))}hash(e){return(0,z.createHash)(this.repeatKeyHashAlgorithm).update(e).digest("hex")}getRepeatDelayedJobId({nextMillis:e,customKey:t}){return`repeat:${t}:${e}`}getRepeatJobId({name:e,nextMillis:t,namespace:r,jobId:i,key:n}){let a=null!=n?n:this.hash(`${e}${i||""}${r}`);return`repeat:${a}:${t}`}}function rH(e,t){let r=t.endDate?new Date(t.endDate).getTime():"",i=t.tz||"",n=t.pattern||String(t.every)||"",a=t.jobId?t.jobId:"";return`${e}:${a}:${r}:${i}:${n}`}let rZ=(e,t)=>{let r=t.pattern;if(r&&t.every)throw Error("Both .pattern and .every options are defined for this repeatable job");if(t.every)return Math.floor(e/t.every)*t.every+(t.immediately?0:t.every);let i=new Date(t.startDate&&new Date(t.startDate)>new Date(e)?t.startDate:e),n=(0,rF.parseExpression)(r,Object.assign(Object.assign({},t),{currentDate:i}));try{if(t.immediately)return new Date().getTime();return n.next().getTime()}catch(e){}};e.s(["Queue",0,class extends rQ{constructor(e,t,r){var i;super(e,Object.assign({},t),r),this.token=em(),this.libName="bullmq",this.jobsOpts=null!=(i=null==t?void 0:t.defaultJobOptions)?i:{},this.waitUntilReady().then(e=>{if(!this.closing&&!(null==t?void 0:t.skipMetasUpdate))return e.hset(this.keys.meta,this.metaValues)}).catch(e=>{})}emit(e,...t){return super.emit(e,...t)}off(e,t){return super.off(e,t),this}on(e,t){return super.on(e,t),this}once(e,t){return super.once(e,t),this}get defaultJobOptions(){return Object.assign({},this.jobsOpts)}get metaValues(){var e,t,r,i;return{"opts.maxLenEvents":null!=(i=null==(r=null==(t=null==(e=this.opts)?void 0:e.streams)?void 0:t.events)?void 0:r.maxLen)?i:1e4,version:`${this.libName}:${tE}`}}async getVersion(){let e=await this.client;return await e.hget(this.keys.meta,"version")}get repeat(){return new Promise(async e=>{this._repeat||(this._repeat=new rW(this.name,Object.assign(Object.assign({},this.opts),{connection:await this.client})),this._repeat.on("error",this.emit.bind(this,"error"))),e(this._repeat)})}get jobScheduler(){return new Promise(async e=>{this._jobScheduler||(this._jobScheduler=new rG(this.name,Object.assign(Object.assign({},this.opts),{connection:await this.client})),this._jobScheduler.on("error",this.emit.bind(this,"error"))),e(this._jobScheduler)})}async setGlobalConcurrency(e){return(await this.client).hset(this.keys.meta,{concurrency:e})}async setGlobalRateLimit(e,t){return(await this.client).hset(this.keys.meta,{max:e,duration:t})}async removeGlobalConcurrency(){return(await this.client).hdel(this.keys.meta,"concurrency")}async removeGlobalRateLimit(){return(await this.client).hdel(this.keys.meta,"max","duration")}async add(e,t,r){return this.trace(k.PRODUCER,"add",`${this.name}.${e}`,async(i,n)=>{var a;!n||(null==(a=null==r?void 0:r.telemetry)?void 0:a.omitContext)||(r=Object.assign(Object.assign({},r),{telemetry:{metadata:n}}));let s=await this.addJob(e,t,r);return null==i||i.setAttributes({[I.JobName]:e,[I.JobId]:s.id}),s})}async addJob(e,t,r){if(r&&r.repeat){if(r.repeat.endDate&&+new Date(r.repeat.endDate)<Date.now())throw Error("End date must be greater than current timestamp");return(await this.repeat).updateRepeatableJob(e,t,Object.assign(Object.assign({},this.jobsOpts),r),{override:!0})}{let i=null==r?void 0:r.jobId;if("0"==i||(null==i?void 0:i.startsWith("0:")))throw Error("JobId cannot be '0' or start with 0:");let n=Object.assign(Object.assign(Object.assign({},this.jobsOpts),r),{jobId:i}),a=await this.Job.create(this,e,t,n);return this.emit("waiting",a),a}}async addBulk(e){return this.trace(k.PRODUCER,"addBulk",this.name,async(t,r)=>(t&&t.setAttributes({[I.BulkNames]:e.map(e=>e.name),[I.BulkCount]:e.length}),await this.Job.createBulk(this,e.map(e=>{var t,i,n,a,s,o;let l=null==(t=e.opts)?void 0:t.telemetry;if(r){let t=null==(n=null==(i=e.opts)?void 0:i.telemetry)?void 0:n.omitContext,o=(null==(s=null==(a=e.opts)?void 0:a.telemetry)?void 0:s.metadata)||!t&&r;(o||t)&&(l={metadata:o,omitContext:t})}let d=Object.assign(Object.assign(Object.assign({},this.jobsOpts),e.opts),{jobId:null==(o=e.opts)?void 0:o.jobId,telemetry:l});return{name:e.name,data:e.data,opts:d}}))))}async upsertJobScheduler(e,t,r){var i,n;if(t.endDate&&+new Date(t.endDate)<Date.now())throw Error("End date must be greater than current timestamp");return(await this.jobScheduler).upsertJobScheduler(e,t,null!=(i=null==r?void 0:r.name)?i:e,null!=(n=null==r?void 0:r.data)?n:{},Object.assign(Object.assign({},this.jobsOpts),null==r?void 0:r.opts),{override:!0})}async pause(){await this.trace(k.INTERNAL,"pause",this.name,async()=>{await this.scripts.pause(!0),this.emit("paused")})}async close(){await this.trace(k.INTERNAL,"close",this.name,async()=>{!this.closing&&this._repeat&&await this._repeat.close(),await super.close()})}async rateLimit(e){await this.trace(k.INTERNAL,"rateLimit",this.name,async t=>{null==t||t.setAttributes({[I.QueueRateLimit]:e}),await this.client.then(t=>t.set(this.keys.limiter,Number.MAX_SAFE_INTEGER,{PX:e}))})}async resume(){await this.trace(k.INTERNAL,"resume",this.name,async()=>{await this.scripts.pause(!1),this.emit("resumed")})}async isPaused(){let e=await this.client;return 1===await e.hexists(this.keys.meta,"paused")}isMaxed(){return this.scripts.isMaxed()}async getRepeatableJobs(e,t,r){return(await this.repeat).getRepeatableJobs(e,t,r)}async getJobScheduler(e){return(await this.jobScheduler).getScheduler(e)}async getJobSchedulers(e,t,r){return(await this.jobScheduler).getJobSchedulers(e,t,r)}async getJobSchedulersCount(){return(await this.jobScheduler).getSchedulersCount()}async removeRepeatable(e,t,r){return this.trace(k.INTERNAL,"removeRepeatable",`${this.name}.${e}`,async i=>{null==i||i.setAttributes({[I.JobName]:e,[I.JobId]:r});let n=await this.repeat;return!await n.removeRepeatable(e,t,r)})}async removeJobScheduler(e){let t=await this.jobScheduler;return!await t.removeJobScheduler(e)}async removeDebounceKey(e){return this.trace(k.INTERNAL,"removeDebounceKey",`${this.name}`,async t=>{null==t||t.setAttributes({[I.JobKey]:e});let r=await this.client;return await r.del(`${this.keys.de}:${e}`)})}async removeDeduplicationKey(e){return this.trace(k.INTERNAL,"removeDeduplicationKey",`${this.name}`,async t=>(null==t||t.setAttributes({[I.DeduplicationKey]:e}),(await this.client).del(`${this.keys.de}:${e}`)))}async removeRateLimitKey(){return(await this.client).del(this.keys.limiter)}async removeRepeatableByKey(e){return this.trace(k.INTERNAL,"removeRepeatableByKey",`${this.name}`,async t=>{null==t||t.setAttributes({[I.JobKey]:e});let r=await this.repeat;return!await r.removeRepeatableByKey(e)})}async remove(e,{removeChildren:t=!0}={}){return this.trace(k.INTERNAL,"remove",this.name,async r=>{null==r||r.setAttributes({[I.JobId]:e,[I.JobOptions]:JSON.stringify({removeChildren:t})});let i=await this.scripts.remove(e,t);return 1===i&&this.emit("removed",e),i})}async updateJobProgress(e,t){await this.trace(k.INTERNAL,"updateJobProgress",this.name,async r=>{null==r||r.setAttributes({[I.JobId]:e,[I.JobProgress]:JSON.stringify(t)}),await this.scripts.updateProgress(e,t),this.emit("progress",e,t)})}async addJobLog(e,t,r){return tT.addJobLog(this,e,t,r)}async drain(e=!1){await this.trace(k.INTERNAL,"drain",this.name,async t=>{null==t||t.setAttributes({[I.QueueDrainDelay]:e}),await this.scripts.drain(e)})}async clean(e,t,r="completed"){return this.trace(k.INTERNAL,"clean",this.name,async i=>{let n=t||1/0,a=Math.min(1e4,n),s=Date.now()-e,o=0,l=[],d="waiting"===r?"wait":r;for(;o<n;){let e=await this.scripts.cleanJobsInSet(d,s,a);if(this.emit("cleaned",e,d),o+=e.length,l.push(...e),e.length<a)break}return null==i||i.setAttributes({[I.QueueGrace]:e,[I.JobType]:r,[I.QueueCleanLimit]:n,[I.JobIds]:l}),l})}async obliterate(e){await this.trace(k.INTERNAL,"obliterate",this.name,async()=>{await this.pause();let t=0;do t=await this.scripts.obliterate(Object.assign({force:!1,count:1e3},e));while(t)})}async retryJobs(e={}){await this.trace(k.PRODUCER,"retryJobs",this.name,async t=>{null==t||t.setAttributes({[I.QueueOptions]:JSON.stringify(e)});let r=0;do r=await this.scripts.retryJobs(e.state,e.count,e.timestamp);while(r)})}async promoteJobs(e={}){await this.trace(k.INTERNAL,"promoteJobs",this.name,async t=>{null==t||t.setAttributes({[I.QueueOptions]:JSON.stringify(e)});let r=0;do r=await this.scripts.promoteJobs(e.count);while(r)})}async trimEvents(e){return this.trace(k.INTERNAL,"trimEvents",this.name,async t=>{null==t||t.setAttributes({[I.QueueEventMaxLength]:e});let r=await this.client;return await r.xtrim(this.keys.events,"MAXLEN",e,{approximate:!0})})}async removeDeprecatedPriorityKey(){return(await this.client).del(this.toKey("priority"))}async removeOrphanedJobs(e=1e3,t=0){let r=await this.client,i=new Set(Object.keys(this.keys)),n=Object.keys(this.keys).filter(e=>""!==e),a=["logs","dependencies","processed","failed","unsuccessful","lock"],s=this.qualifiedName+":",o=s+"*",l=0,d="0";do{let[u,c]=await r.scan(d,{MATCH:o,COUNT:e});d=u;let p=new Set;for(let e of c){let t=e.slice(s.length);if(i.has(t))continue;let r=t.indexOf(":");if(-1!==r){let e=t.slice(0,r);if(i.has(e))continue}let n=-1===r?t:t.slice(0,r);if(-1!==r){let e=t.slice(r+1);if(!a.includes(e))continue}p.add(n)}if(0===p.size)continue;if(l+=await this.scripts.removeOrphanedJobs([...p],n,a)||0,t>0&&l>=t)break}while("0"!==d)return l}}],342104);var rX=e.i(522734),r0=e.i(792509);class r1{constructor(e){this.value=void 0,this.next=null,this.value=e}}class r2{constructor(){this.length=0,this.head=null,this.tail=null}push(e){let t=new r1(e);return this.length?this.tail.next=t:this.head=t,this.tail=t,this.length+=1,t}shift(){if(!this.length)return null;{let e=this.head;return this.head=this.head.next,this.length-=1,e}}}class r3{constructor(e=!1){this.ignoreErrors=e,this.queue=new r2,this.pending=new Set,this.newPromise()}add(e){this.pending.add(e),e.then(t=>{this.pending.delete(e),0===this.queue.length&&this.resolvePromise(t),this.queue.push(t)}).catch(t=>{this.ignoreErrors&&this.queue.push(void 0),this.pending.delete(e),this.rejectPromise(t)})}async waitAll(){await Promise.all(this.pending)}numTotal(){return this.pending.size+this.queue.length}numPending(){return this.pending.size}numQueued(){return this.queue.length}resolvePromise(e){this.resolve(e),this.newPromise()}rejectPromise(e){this.reject(e),this.newPromise()}newPromise(){this.nextPromise=new Promise((e,t)=>{this.resolve=e,this.reject=t})}async wait(){return this.nextPromise}async fetch(){var e;if(0!==this.pending.size||0!==this.queue.length){for(;0===this.queue.length;)try{await this.wait()}catch(e){this.ignoreErrors||console.error("Unexpected Error in AsyncFifoQueue",e)}return null==(e=this.queue.shift())?void 0:e.value}}}class r4 extends Error{constructor(e="bullmq:movedToDelayed"){super(e),this.name=this.constructor.name,Object.setPrototypeOf(this,new.target.prototype)}}let r6="bullmq:rateLimitExceeded";class r5 extends Error{constructor(e=r6){super(e),this.name=this.constructor.name,Object.setPrototypeOf(this,new.target.prototype)}}class r8 extends Error{constructor(e="bullmq:movedToWaitingChildren"){super(e),this.name=this.constructor.name,Object.setPrototypeOf(this,new.target.prototype)}}class r9 extends Error{constructor(e="bullmq:movedToWait"){super(e),this.name=this.constructor.name,Object.setPrototypeOf(this,new.target.prototype)}}e.s(["Worker",0,class extends rB{static RateLimitError(){return new r5}constructor(e,t,r,i){if(super(e,Object.assign(Object.assign({drainDelay:5,concurrency:1,lockDuration:3e4,maximumRateLimitDelay:3e4,maxStalledCount:1,stalledInterval:3e4,autorun:!0,runRetryDelay:15e3},r),{blockingConnection:!0}),i),this.abortDelayController=null,this.blockUntil=0,this.drained=!1,this.limitUntil=0,this.processorAcceptsSignal=!1,this.stalledCheckerRunning=!1,this.waiting=null,this.running=!1,this.mainLoopRunning=null,!r||!r.connection)throw Error("Worker requires a connection");if("number"!=typeof this.opts.maxStalledCount||this.opts.maxStalledCount<0)throw Error("maxStalledCount must be greater or equal than 0");if("number"==typeof this.opts.maxStartedAttempts&&this.opts.maxStartedAttempts<0)throw Error("maxStartedAttempts must be greater or equal than 0");if("number"!=typeof this.opts.stalledInterval||this.opts.stalledInterval<=0)throw Error("stalledInterval must be greater than 0");if("number"!=typeof this.opts.drainDelay||this.opts.drainDelay<=0)throw Error("drainDelay must be greater than 0");if(this.concurrency=this.opts.concurrency,this.opts.lockRenewTime=this.opts.lockRenewTime||this.opts.lockDuration/2,this.id=em(),this.createLockManager(),t){if("function"==typeof t)this.processFn=t,this.processorAcceptsSignal=t.length>=3;else{if(t instanceof r0.URL){if(!rX.existsSync(t))throw Error(`URL ${t} does not exist in the local file system`);t=t.href}else{const e=t+([".js",".ts",".flow",".cjs",".mjs"].includes(B.extname(t))?"":".js");if(!rX.existsSync(e))throw Error(`File ${e} does not exist`)}const e=B.dirname(module.filename||"/ROOT/node_modules/.pnpm/bullmq@5.79.3/node_modules/bullmq/dist/esm/classes/worker.js"),r=B.join(e,"main-worker.js"),i=B.join(e,"main.js");let n=this.opts.useWorkerThreads?r:i;try{rX.statSync(n)}catch(t){const e=this.opts.useWorkerThreads?"main-worker.js":"main.js";n=B.join(process.cwd(),`dist/cjs/classes/${e}`),rX.statSync(n)}this.childPool=new G({mainFile:n,useWorkerThreads:this.opts.useWorkerThreads,workerForkOptions:this.opts.workerForkOptions,workerThreadsOptions:this.opts.workerThreadsOptions}),this.createSandbox(t),this.processorAcceptsSignal=!0}this.opts.autorun&&this.run().catch(e=>this.emit("error",e))}const n=this.clientName()+(this.opts.name?`:w:${this.opts.name}`:"");this.blockingConnection=new rC(es(r.connection)?(rw(r.connection)?r.connection:rK(r.connection)).duplicate({connectionName:n}):Object.assign(Object.assign({},r.connection),{connectionName:n}),{shared:!1,blocking:!0,skipVersionCheck:r.skipVersionCheck}),this.blockingConnection.on("error",e=>this.emit("error",e)),this.blockingConnection.on("ready",()=>setTimeout(()=>this.emit("ready"),0))}createLockManager(){this.lockManager=new rY(this,{lockRenewTime:this.opts.lockRenewTime,lockDuration:this.opts.lockDuration,workerId:this.id,workerName:this.opts.name})}createSandbox(e){let t;this.processFn=(t=this.childPool,async function(r,i,n){let a,s,o,l;try{let d=new Promise((d,u)=>{(async()=>{try{o=(e,t)=>{u(Error("Unexpected exit code: "+e+" signal: "+t))},(a=await t.retain(e)).on("exit",o),s=async e=>{var t,i,n,s,o;try{switch(e.cmd){case E.Completed:d(e.value);break;case E.Failed:case E.Error:{let t=Error();Object.assign(t,e.value),u(t);break}case E.Progress:await r.updateProgress(e.value);break;case E.Log:await r.log(e.value);break;case E.MoveToDelayed:await r.moveToDelayed(null==(t=e.value)?void 0:t.timestamp,null==(i=e.value)?void 0:i.token);break;case E.MoveToWait:await r.moveToWait(null==(n=e.value)?void 0:n.token);break;case E.MoveToWaitingChildren:{let t=await r.moveToWaitingChildren(null==(s=e.value)?void 0:s.token,null==(o=e.value)?void 0:o.opts);a.send({requestId:e.requestId,cmd:v.MoveToWaitingChildrenResponse,value:t})}break;case E.Update:await r.updateData(e.value);break;case E.GetChildrenValues:{let t=await r.getChildrenValues();a.send({requestId:e.requestId,cmd:v.GetChildrenValuesResponse,value:t})}break;case E.GetIgnoredChildrenFailures:{let t=await r.getIgnoredChildrenFailures();a.send({requestId:e.requestId,cmd:v.GetIgnoredChildrenFailuresResponse,value:t})}break;case E.GetDependenciesCount:{let t=await r.getDependenciesCount(e.value);a.send({requestId:e.requestId,cmd:v.GetDependenciesCountResponse,value:t})}break;case E.GetDependencies:{let t=await r.getDependencies(e.value);a.send({requestId:e.requestId,cmd:v.GetDependenciesResponse,value:t})}}}catch(e){u(e)}},a.on("message",s),a.send({cmd:v.Start,job:r.asJSONSandbox(),token:i}),n&&(l=()=>{try{a.send({cmd:v.Cancel,value:n.reason})}catch(e){}},n.aborted?l():n.addEventListener("abort",l,{once:!0}))}catch(e){u(e)}})()});return await d,d}finally{n&&l&&n.removeEventListener("abort",l),a&&(a.off("message",s),a.off("exit",o),null===a.exitCode&&null===a.signalCode&&t.release(a))}}).bind(this)}async extendJobLocks(e,t,r){return this.scripts.extendLocks(e,t,r)}emit(e,...t){return super.emit(e,...t)}off(e,t){return super.off(e,t),this}on(e,t){return super.on(e,t),this}once(e,t){return super.once(e,t),this}callProcessJob(e,t,r){return this.processFn(e,t,r)}createJob(e,t){return this.Job.fromJSON(this,e,t)}async waitUntilReady(){return await super.waitUntilReady(),this.blockingConnection.client}cancelJob(e,t){return this.lockManager.cancelJob(e,t)}cancelAllJobs(e){this.lockManager.cancelAllJobs(e)}set concurrency(e){if("number"!=typeof e||e<1||!isFinite(e))throw Error("concurrency must be a finite number greater than 0");this._concurrency=e}get concurrency(){return this._concurrency}get repeat(){return new Promise(async e=>{if(!this._repeat){let e=await this.client;this._repeat=new rW(this.name,Object.assign(Object.assign({},this.opts),{connection:e})),this._repeat.on("error",this.emit.bind(this,"error"))}e(this._repeat)})}get jobScheduler(){return new Promise(async e=>{if(!this._jobScheduler){let e=await this.client;this._jobScheduler=new rG(this.name,Object.assign(Object.assign({},this.opts),{connection:e})),this._jobScheduler.on("error",this.emit.bind(this,"error"))}e(this._jobScheduler)})}async run(){if(!this.processFn)throw Error("No process function is defined.");if(this.running)throw Error("Worker is already running.");try{if(this.running=!0,this.closing||this.paused)return;await this.startStalledCheckTimer(),this.opts.skipLockRenewal||this.lockManager.start();let e=await this.client,t=await this.blockingConnection.client;this.mainLoopRunning=this.mainLoop(e,t),await this.mainLoopRunning}finally{this.running=!1}}async waitForRateLimit(){var e;let t=this.limitUntil;if(t>Date.now()){null==(e=this.abortDelayController)||e.abort(),this.abortDelayController=new Y;let r=this.getRateLimitDelay(t-Date.now());await this.delay(r,this.abortDelayController),this.drained=!1,this.limitUntil=0}}async mainLoop(e,t){let r=new r3,i=0;for(;!this.closing&&!this.paused||r.numTotal()>0;){let n;for(;!this.closing&&!this.paused&&!this.waiting&&r.numTotal()<this._concurrency&&!this.isRateLimited();){let n=`${this.id}:${i++}`,a=this.retryIfFailed(()=>this._getNextJob(e,t,n,{block:!0}),{delayInMs:this.opts.runRetryDelay,onlyEmitError:!0});if(r.add(a),this.waiting&&r.numTotal()>1||!await a&&r.numTotal()>1||this.blockUntil)break}do n=await r.fetch();while(!n&&r.numQueued()>0)if(n){let e=n.token;r.add(this.processJob(n,e,()=>r.numTotal()<=this._concurrency))}else 0===r.numQueued()&&await this.waitForRateLimit()}}async getNextJob(e,{block:t=!0}={}){var r,i;let n=await this._getNextJob(await this.client,await this.blockingConnection.client,e,{block:t});return this.trace(k.INTERNAL,"getNextJob",this.name,async e=>(null==e||e.setAttributes({[I.WorkerId]:this.id,[I.QueueName]:this.name,[I.WorkerName]:this.opts.name,[I.WorkerOptions]:JSON.stringify({block:t}),[I.JobId]:null==n?void 0:n.id}),n),null==(i=null==(r=null==n?void 0:n.opts)?void 0:r.telemetry)?void 0:i.metadata)}async _getNextJob(e,t,r,{block:i=!0}={}){let n;if(!this.paused&&!this.closing){if(this.drained&&i&&!this.limitUntil&&!this.waiting){this.waiting=this.waitForJob(t,this.blockUntil);try{this.blockUntil=await this.waiting,(this.blockUntil<=0||this.blockUntil-Date.now()<1)&&(n=await this.moveToActive(e,r,this.opts.name))}finally{this.waiting=null}}else this.isRateLimited()||(n=await this.moveToActive(e,r,this.opts.name));return n&&this.emit("active",n,"waiting"),n}}async rateLimit(e){await this.trace(k.INTERNAL,"rateLimit",this.name,async t=>{null==t||t.setAttributes({[I.WorkerId]:this.id,[I.WorkerRateLimit]:e}),await this.client.then(t=>t.set(this.keys.limiter,Number.MAX_SAFE_INTEGER,{PX:e}))})}get minimumBlockTimeout(){return this.blockingConnection.capabilities.canBlockFor1Ms?.001:.002}isRateLimited(){return this.limitUntil>Date.now()}async moveToActive(e,t,r){let[i,n,a,s]=await this.scripts.moveToActive(e,t,r);return this.updateDelays(a,s),this.nextJobFromJobData(i,n,t)}async waitForJob(e,t){let r;if(this.paused)return 1/0;try{if(!this.closing&&!this.isRateLimited()){let i=this.getBlockTimeout(t);if(i>0){i=this.blockingConnection.capabilities.canDoubleTimeout?i:Math.ceil(i),r=setTimeout(async()=>{e.disconnect(!this.closing)},1e3*i+1e3),this.updateDelays();let n=await e.bzpopmin(this.keys.marker,i);if(n){let[,e,r]=n;if(e){let e=parseInt(r);if(t&&e>t)return t;return e}}}return 0}}catch(e){eu(e)&&this.emit("error",e),this.closing||await this.delay()}finally{clearTimeout(r)}return 1/0}getBlockTimeout(e){let t=this.opts;if(!e)return Math.max(t.drainDelay,this.minimumBlockTimeout);{let t=e-Date.now();return t<=0?t:t<1e3*this.minimumBlockTimeout?this.minimumBlockTimeout:Math.min(t/1e3,10)}}getRateLimitDelay(e){return Math.min(e,this.opts.maximumRateLimitDelay)}async delay(e,t){await er(e||100,t)}updateDelays(e=0,t=0){let r=Math.max(e,0);r>0?this.limitUntil=Date.now()+r:this.limitUntil=0,this.blockUntil=Math.max(t,0)||0}async nextJobFromJobData(e,t,r){if(e){this.drained=!1;let i=this.createJob(e,t);i.token=r;try{await this.retryIfFailed(async()=>{let e=!!i.repeatJobKey,t=e&&i.repeatJobKey.split(":").length>=5,r=e&&!t;if(t){let e=await this.jobScheduler;r=await e.isJobScheduler(i.repeatJobKey)}if(r){let e=await this.jobScheduler;await e.upsertJobScheduler(i.repeatJobKey,i.opts.repeat,i.name,i.data,i.opts,{override:!1,producerId:i.id})}else if(i.opts.repeat){let e=await this.repeat;await e.updateRepeatableJob(i.name,i.data,i.opts,{override:!1})}},{delayInMs:this.opts.runRetryDelay})}catch(r){let e=r instanceof Error?r.message:String(r),t=Error(`Failed to add repeatable job for next iteration: ${e}`);this.emit("error",t);return}return i}this.drained||(this.emit("drained"),this.drained=!0)}async processJob(e,t,r=()=>!0){var i,n;let a=null==(n=null==(i=e.opts)?void 0:i.telemetry)?void 0:n.metadata;return this.trace(k.CONSUMER,"process",this.name,async i=>{null==i||i.setAttributes({[I.WorkerId]:this.id,[I.WorkerName]:this.opts.name,[I.JobId]:e.id,[I.JobName]:e.name});let n=this.lockManager.trackJob(e.id,t,e.processedOn,this.processorAcceptsSignal);try{let a=this.getUnrecoverableErrorMessage(e);if(a)return await this.retryIfFailed(()=>(this.lockManager.untrackJob(e.id),this.handleFailed(new tK(a),e,t,r,i)),{delayInMs:this.opts.runRetryDelay,span:i});let s=await this.callProcessJob(e,t,n?n.signal:void 0);return await this.retryIfFailed(()=>(this.lockManager.untrackJob(e.id),this.handleCompleted(s,e,t,r,i)),{delayInMs:this.opts.runRetryDelay,span:i})}catch(n){return await this.retryIfFailed(()=>(this.lockManager.untrackJob(e.id),this.handleFailed(n,e,t,r,i)),{delayInMs:this.opts.runRetryDelay,span:i,onlyEmitError:!0})}finally{this.lockManager.untrackJob(e.id);let t=Date.now();null==i||i.setAttributes({[I.JobFinishedTimestamp]:t,[I.JobAttemptFinishedTimestamp]:e.finishedOn||t,[I.JobProcessedTimestamp]:e.processedOn})}},a)}getUnrecoverableErrorMessage(e){return e.deferredFailure?e.deferredFailure:this.opts.maxStartedAttempts&&this.opts.maxStartedAttempts<e.attemptsStarted?"job started more than allowable limit":void 0}async handleCompleted(e,t,r,i=()=>!0,n){if(!this.connection.closing){let a=await t.moveToCompleted(e,r,i()&&!(this.closing||this.paused));if(this.emit("completed",t,e,"active"),null==n||n.addEvent("job completed",{[I.JobResult]:JSON.stringify(e)}),null==n||n.setAttributes({[I.JobAttemptsMade]:t.attemptsMade}),Array.isArray(a)){let[e,t,i,n]=a;return this.updateDelays(i,n),this.nextJobFromJobData(e,t,r)}}}async handleFailed(e,t,r,i=()=>!0,n){if(!this.connection.closing){if(e.message===r6){let e=await this.moveLimitedBackToWait(t,r);this.limitUntil=e>0?Date.now()+e:0;return}let a=i()&&!(this.closing||this.paused);if(e instanceof r4||"DelayedError"==e.name||e instanceof r9||"WaitingError"==e.name||e instanceof r8||"WaitingChildrenError"==e.name){if(!a)return;let e=await this.client;return this.moveToActive(e,r,this.opts.name)}let s=await t.moveToFailed(e,r,a);if(this.emit("failed",t,e,"active"),null==n||n.addEvent("job failed",{[I.JobFailedReason]:e.message}),null==n||n.setAttributes({[I.JobAttemptsMade]:t.attemptsMade}),Array.isArray(s)){let[e,t,i,n]=s;return this.updateDelays(i,n),this.nextJobFromJobData(e,t,r)}}}async pause(e){await this.trace(k.INTERNAL,"pause",this.name,async t=>{var r;null==t||t.setAttributes({[I.WorkerId]:this.id,[I.WorkerName]:this.opts.name,[I.WorkerDoNotWaitActive]:e}),this.paused||(this.paused=!0,e||await this.whenCurrentJobsFinished(),null==(r=this.stalledCheckStopper)||r.call(this),this.emit("paused"))})}resume(){(!this.running||this.paused)&&this.trace(k.INTERNAL,"resume",this.name,e=>{null==e||e.setAttributes({[I.WorkerId]:this.id,[I.WorkerName]:this.opts.name}),this.paused=!1,this.running?this.startStalledCheckTimer().catch(e=>{this.emit("error",e)}):this.processFn&&this.run(),this.emit("resumed")}).catch(e=>{this.emit("error",e)})}isPaused(){return!!this.paused}isRunning(){return this.running}async close(e=!1){return this.closing?this.closing:(this.closing=(async()=>{await this.trace(k.INTERNAL,"close",this.name,async t=>{var r,i;for(let i of(null==t||t.setAttributes({[I.WorkerId]:this.id,[I.WorkerName]:this.opts.name,[I.WorkerForceClose]:e}),this.emit("closing","closing queue"),null==(r=this.abortDelayController)||r.abort(),[()=>e||this.whenCurrentJobsFinished(!1),()=>this.lockManager.close(),()=>{var e;return null==(e=this.childPool)?void 0:e.clean()},()=>this.blockingConnection.close(e),()=>this.connection.close(e)]))try{await i()}catch(e){this.emit("error",e)}null==(i=this.stalledCheckStopper)||i.call(this),this.closed=!0,this.emit("closed")})})(),await this.closing)}async startStalledCheckTimer(){this.opts.skipStalledCheck||this.closing||this.stalledCheckerRunning||await this.trace(k.INTERNAL,"startStalledCheckTimer",this.name,async e=>{null==e||e.setAttributes({[I.WorkerId]:this.id,[I.WorkerName]:this.opts.name}),this.stalledCheckerRunning=!0,this.stalledChecker().catch(e=>{this.emit("error",e)}).finally(()=>{this.stalledCheckerRunning=!1})})}async stalledChecker(){for(;!(this.closing||this.paused);)await this.checkConnectionError(()=>this.moveStalledJobsToWait()),await new Promise(e=>{let t=setTimeout(e,this.opts.stalledInterval);this.stalledCheckStopper=()=>{clearTimeout(t),e()}})}async whenCurrentJobsFinished(e=!0){this.mainLoopRunning?(await this.blockingConnection.disconnect(!0),await this.mainLoopRunning):e=!1,e&&await this.blockingConnection.reconnect()}async retryIfFailed(e,t){var r;let i=0,n=t.maxRetries||1/0;do try{return await e()}catch(e){if(null==(r=t.span)||r.recordException(e.message),eu(e)){if(this.paused||this.closing||this.emit("error",e),t.onlyEmitError)return;throw e}if(!t.delayInMs||this.closing||this.closed||await this.delay(t.delayInMs,this.abortDelayController),i+1>=n)throw e}while(++i<n)}async moveStalledJobsToWait(){await this.trace(k.INTERNAL,"moveStalledJobsToWait",this.name,async e=>{let t=await this.scripts.moveStalledJobsToWait();null==e||e.setAttributes({[I.WorkerId]:this.id,[I.WorkerName]:this.opts.name,[I.WorkerStalledJobs]:t}),t.forEach(t=>{null==e||e.addEvent("job stalled",{[I.JobId]:t}),this.emit("stalled",t,"active")})})}moveLimitedBackToWait(e,t){return e.moveToWait(t)}}],630586),(g=R||(R={})).blocking="blocking",g.normal="normal",e.s([],878156)},975500,e=>{"use strict";e.i(878156);var t=e.i(342104);function r(){let e=process.env.REDIS_URL;if(!e)throw Error("REDIS_URL is not set");let t=new URL(e);return{host:t.hostname,port:t.port?Number(t.port):6379,password:t.password||void 0,maxRetriesPerRequest:null}}let i="email-campaigns";new t.Queue(i,{connection:r()});let n="review-moderation";new t.Queue(n,{connection:r()});let a="review-badges",s=new t.Queue(a,{connection:r()}),o="booking-reminders";new t.Queue(o,{connection:r()});let l="gmb-sync";new t.Queue(l,{connection:r()});let d="gmb-readback",u=new t.Queue(d,{connection:r()}),c="profile-ai-suggestions",p=new t.Queue(c,{connection:r()}),h="skill-recommendations",m=new t.Queue(h,{connection:r()}),y="engagement-sweep",f=new t.Queue(y,{connection:r()}),b="recommendations",g=new t.Queue(b,{connection:r()}),v="feed",S=new t.Queue(v,{connection:r()}),E="verification-expiry",K=new t.Queue(E,{connection:r()}),I="reference-expiry",w=new t.Queue(I,{connection:r()}),k="trust-score",x=new t.Queue(k,{connection:r()}),_="notification-delivery",T=new t.Queue(_,{connection:r()}),A="notification-digest",j=new t.Queue(A,{connection:r()}),C="trending-score",N=new t.Queue(C,{connection:r()});e.s(["BOOKING_REMINDERS_QUEUE",0,o,"EMAIL_CAMPAIGNS_QUEUE",0,i,"ENGAGEMENT_SWEEP_QUEUE",0,y,"FEED_QUEUE",0,v,"GMB_READBACK_QUEUE",0,d,"GMB_SYNC_QUEUE",0,l,"NOTIFICATION_DELIVERY_QUEUE",0,_,"NOTIFICATION_DIGEST_QUEUE",0,A,"PROFILE_AI_SUGGESTIONS_QUEUE",0,c,"RECOMMENDATIONS_QUEUE",0,b,"REFERENCE_EXPIRY_QUEUE",0,I,"REVIEW_BADGES_QUEUE",0,a,"REVIEW_MODERATION_QUEUE",0,n,"SKILL_RECOMMENDATIONS_QUEUE",0,h,"TRENDING_SCORE_QUEUE",0,C,"TRUST_SCORE_QUEUE",0,k,"VERIFICATION_EXPIRY_QUEUE",0,E,"engagementSweepQueue",0,f,"feedQueue",0,S,"gmbReadbackQueue",0,u,"notificationDeliveryQueue",0,T,"notificationDigestQueue",0,j,"parseConnectionOptions",0,r,"profileAiSuggestionsQueue",0,p,"recommendationsQueue",0,g,"referenceExpiryQueue",0,w,"reviewBadgesQueue",0,s,"skillRecommendationsQueue",0,m,"trendingScoreQueue",0,N,"trustScoreQueue",0,x,"verificationExpiryQueue",0,K])},338474,e=>{"use strict";let t=Symbol.for("drizzle:entityKind");Symbol.for("drizzle:hasOwnEntityKind"),e.s(["entityKind",0,t,"is",0,function(e,r){if(!e||"object"!=typeof e)return!1;if(e instanceof r)return!0;if(!Object.prototype.hasOwnProperty.call(r,t))throw Error(`Class "${r.name??"<unknown>"}" doesn't look like a Drizzle entity. If this is incorrect and the class is provided by Drizzle, please report this as a bug.`);let i=Object.getPrototypeOf(e).constructor;if(i)for(;i;){if(t in i&&i[t]===r[t])return!0;i=Object.getPrototypeOf(i)}return!1}])},973943,e=>{"use strict";var t=e.i(338474);class r{constructor(e,t){this.table=e,this.config=t,this.name=t.name,this.keyAsName=t.keyAsName,this.notNull=t.notNull,this.default=t.default,this.defaultFn=t.defaultFn,this.onUpdateFn=t.onUpdateFn,this.hasDefault=t.hasDefault,this.primary=t.primaryKey,this.isUnique=t.isUnique,this.uniqueName=t.uniqueName,this.uniqueType=t.uniqueType,this.dataType=t.dataType,this.columnType=t.columnType,this.generated=t.generated,this.generatedIdentity=t.generatedIdentity}static [t.entityKind]="Column";name;keyAsName;primary;notNull;default;defaultFn;onUpdateFn;hasDefault;isUnique;uniqueName;uniqueType;dataType;columnType;enumValues=void 0;generated=void 0;generatedIdentity=void 0;config;mapFromDriverValue(e){return e}mapToDriverValue(e){return e}shouldDisableInsert(){return void 0!==this.config.generated&&"byDefault"!==this.config.generated.type}}e.s(["Column",0,r])},496066,e=>{"use strict";let t=Symbol.for("drizzle:Name");e.s(["TableName",0,t])},576946,e=>{"use strict";var t=e.i(338474),r=e.i(496066);let i=Symbol.for("drizzle:Schema"),n=Symbol.for("drizzle:Columns"),a=Symbol.for("drizzle:ExtraConfigColumns"),s=Symbol.for("drizzle:OriginalName"),o=Symbol.for("drizzle:BaseName"),l=Symbol.for("drizzle:IsAlias"),d=Symbol.for("drizzle:ExtraConfigBuilder"),u=Symbol.for("drizzle:IsDrizzleTable");class c{static [t.entityKind]="Table";static Symbol={Name:r.TableName,Schema:i,OriginalName:s,Columns:n,ExtraConfigColumns:a,BaseName:o,IsAlias:l,ExtraConfigBuilder:d};[r.TableName];[s];[i];[n];[a];[o];[l]=!1;[u]=!0;[d]=void 0;constructor(e,t,n){this[r.TableName]=this[s]=e,this[i]=t,this[o]=n}}e.s(["Columns",0,n,"IsAlias",0,l,"Schema",0,i,"Table",0,c,"getTableName",0,function(e){return e[r.TableName]},"getTableUniqueName",0,function(e){return`${e[i]??"public"}.${e[r.TableName]}`}])},861556,e=>{"use strict";var t=e.i(338474);class r{static [t.entityKind]="ColumnBuilder";config;constructor(e,t,r){this.config={name:e,keyAsName:""===e,notNull:!1,default:void 0,hasDefault:!1,primaryKey:!1,isUnique:!1,uniqueName:void 0,uniqueType:void 0,dataType:t,columnType:r,generated:void 0}}$type(){return this}notNull(){return this.config.notNull=!0,this}default(e){return this.config.default=e,this.config.hasDefault=!0,this}$defaultFn(e){return this.config.defaultFn=e,this.config.hasDefault=!0,this}$default=this.$defaultFn;$onUpdateFn(e){return this.config.onUpdateFn=e,this.config.hasDefault=!0,this}$onUpdate=this.$onUpdateFn;primaryKey(){return this.config.primaryKey=!0,this.config.notNull=!0,this}setName(e){""===this.config.name&&(this.config.name=e)}}e.s(["ColumnBuilder",0,r])},860363,229934,364052,68658,801104,545032,421562,e=>{"use strict";let t,r;var i=e.i(338474),n=e.i(861556),a=e.i(973943),s=e.i(496066);class o{static [i.entityKind]="PgForeignKeyBuilder";reference;_onUpdate="no action";_onDelete="no action";constructor(e,t){this.reference=()=>{let{name:t,columns:r,foreignColumns:i}=e();return{name:t,columns:r,foreignTable:i[0].table,foreignColumns:i}},t&&(this._onUpdate=t.onUpdate,this._onDelete=t.onDelete)}onUpdate(e){return this._onUpdate=void 0===e?"no action":e,this}onDelete(e){return this._onDelete=void 0===e?"no action":e,this}build(e){return new l(e,this)}}class l{constructor(e,t){this.table=e,this.reference=t.reference,this.onUpdate=t._onUpdate,this.onDelete=t._onDelete}static [i.entityKind]="PgForeignKey";reference;onUpdate;onDelete;getName(){let{name:e,columns:t,foreignColumns:r}=this.reference(),i=t.map(e=>e.name),n=r.map(e=>e.name),a=[this.table[s.TableName],...i,r[0].table[s.TableName],...n];return e??`${a.join("_")}_fk`}}function d(e,...t){return e(...t)}function u(e,t){return`${e[s.TableName]}_${t.join("_")}_unique`}e.s(["ForeignKeyBuilder",0,o],229934);class c{constructor(e,t){this.name=t,this.columns=e}static [i.entityKind]="PgUniqueConstraintBuilder";columns;nullsNotDistinctConfig=!1;nullsNotDistinct(){return this.nullsNotDistinctConfig=!0,this}build(e){return new h(e,this.columns,this.nullsNotDistinctConfig,this.name)}}class p{static [i.entityKind]="PgUniqueOnConstraintBuilder";name;constructor(e){this.name=e}on(...e){return new c(e,this.name)}}class h{constructor(e,t,r,i){this.table=e,this.columns=t,this.name=i??u(this.table,this.columns.map(e=>e.name)),this.nullsNotDistinct=r}static [i.entityKind]="PgUniqueConstraint";columns;name;nullsNotDistinct=!1;getName(){return this.name}}function m(e,t,r){for(let i=t;i<e.length;i++){let n=e[i];if("\\"===n){i++;continue}if('"'===n)return[e.slice(t,i).replace(/\\/g,""),i+1];if(!r&&(","===n||"}"===n))return[e.slice(t,i).replace(/\\/g,""),i]}return[e.slice(t).replace(/\\/g,""),e.length]}e.s(["UniqueConstraintBuilder",0,c,"unique",0,function(e){return new p(e)},"uniqueKeyName",0,u],364052);class y extends n.ColumnBuilder{foreignKeyConfigs=[];static [i.entityKind]="PgColumnBuilder";array(e){return new v(this.config.name,this,e)}references(e,t={}){return this.foreignKeyConfigs.push({ref:e,actions:t}),this}unique(e,t){return this.config.isUnique=!0,this.config.uniqueName=e,this.config.uniqueType=t?.nulls,this}generatedAlwaysAs(e){return this.config.generated={as:e,type:"always",mode:"stored"},this}buildForeignKeys(e,t){return this.foreignKeyConfigs.map(({ref:r,actions:i})=>d((r,i)=>{let n=new o(()=>({columns:[e],foreignColumns:[r()]}));return i.onUpdate&&n.onUpdate(i.onUpdate),i.onDelete&&n.onDelete(i.onDelete),n.build(t)},r,i))}buildExtraConfigColumn(e){return new b(e,this.config)}}class f extends a.Column{constructor(e,t){t.uniqueName||(t.uniqueName=u(e,[t.name])),super(e,t),this.table=e}static [i.entityKind]="PgColumn"}class b extends f{static [i.entityKind]="ExtraConfigColumn";getSQLType(){return this.getSQLType()}indexConfig={order:this.config.order??"asc",nulls:this.config.nulls??"last",opClass:this.config.opClass};defaultConfig={order:"asc",nulls:"last",opClass:void 0};asc(){return this.indexConfig.order="asc",this}desc(){return this.indexConfig.order="desc",this}nullsFirst(){return this.indexConfig.nulls="first",this}nullsLast(){return this.indexConfig.nulls="last",this}op(e){return this.indexConfig.opClass=e,this}}class g{static [i.entityKind]="IndexedColumn";constructor(e,t,r,i){this.name=e,this.keyAsName=t,this.type=r,this.indexConfig=i}name;keyAsName;type;indexConfig}class v extends y{static [i.entityKind]="PgArrayBuilder";constructor(e,t,r){super(e,"array","PgArray"),this.config.baseBuilder=t,this.config.size=r}build(e){let t=this.config.baseBuilder.build(e);return new S(e,this.config,t)}}class S extends f{constructor(e,t,r,i){super(e,t),this.baseColumn=r,this.range=i,this.size=t.size}size;static [i.entityKind]="PgArray";getSQLType(){return`${this.baseColumn.getSQLType()}[${"number"==typeof this.size?this.size:""}]`}mapFromDriverValue(e){return"string"==typeof e&&(e=function(e){let[t]=function e(t,r=0){let i=[],n=r,a=!1;for(;n<t.length;){let s=t[n];if(","===s){(a||n===r)&&i.push(""),a=!0,n++;continue}if(a=!1,"\\"===s){n+=2;continue}if('"'===s){let[e,r]=m(t,n+1,!0);i.push(e),n=r;continue}if("}"===s)return[i,n+1];if("{"===s){let[r,a]=e(t,n+1);i.push(r),n=a;continue}let[o,l]=m(t,n,!1);i.push(o),n=l}return[i,n]}(e,1);return t}(e)),e.map(e=>this.baseColumn.mapFromDriverValue(e))}mapToDriverValue(e,t=!1){let r=e.map(e=>null===e?null:(0,i.is)(this.baseColumn,S)?this.baseColumn.mapToDriverValue(e,!0):this.baseColumn.mapToDriverValue(e));return t?r:function e(t){return`{${t.map(t=>Array.isArray(t)?e(t):"string"==typeof t?`"${t.replace(/\\/g,"\\\\").replace(/"/g,'\\"')}"`:`${t}`).join(",")}}`}(r)}}e.s(["IndexedColumn",0,g,"PgColumn",0,f,"PgColumnBuilder",0,y],68658);class E extends y{static [i.entityKind]="PgEnumObjectColumnBuilder";constructor(e,t){super(e,"string","PgEnumObjectColumn"),this.config.enum=t}build(e){return new K(e,this.config)}}class K extends f{static [i.entityKind]="PgEnumObjectColumn";enum;enumValues=this.config.enum.enumValues;constructor(e,t){super(e,t),this.enum=t.enum}getSQLType(){return this.enum.enumName}}let I=Symbol.for("drizzle:isPgEnum");class w extends y{static [i.entityKind]="PgEnumColumnBuilder";constructor(e,t){super(e,"string","PgEnumColumn"),this.config.enum=t}build(e){return new k(e,this.config)}}class k extends f{static [i.entityKind]="PgEnumColumn";enum=this.config.enum;enumValues=this.config.enum.enumValues;constructor(e,t){super(e,t),this.enum=t.enum}getSQLType(){return this.enum.enumName}}e.s(["isPgEnum",0,function(e){return!!e&&"function"==typeof e&&I in e&&!0===e[I]},"pgEnum",0,function(e,t){var r;let i,n;return Array.isArray(t)?i=Object.assign(e=>new w(e??"",i),{enumName:e,enumValues:[...t],schema:void 0,[I]:!0}):(r=void 0,n=Object.assign(e=>new E(e??"",n),{enumName:e,enumValues:Object.values(t),schema:r,[I]:!0}))}],860363);class x{static [i.entityKind]="Subquery";constructor(e,t,r,i=!1,n=[]){this._={brand:"Subquery",sql:e,selectedFields:t,alias:r,isWith:i,usedTables:n}}}class _ extends x{static [i.entityKind]="WithSubquery"}e.s(["Subquery",0,x,"WithSubquery",0,_],801104),e.s(["tracer",0,{startActiveSpan:(e,i)=>t?(r||(r=t.trace.getTracer("drizzle-orm","0.45.2")),d((t,r)=>r.startActiveSpan(e,e=>{try{return i(e)}catch(r){throw e.setStatus({code:t.SpanStatusCode.ERROR,message:r instanceof Error?r.message:"Unknown error"}),r}finally{e.end()}}),t,r)):i()}],545032);let T=Symbol.for("drizzle:ViewBaseConfig");e.s(["ViewBaseConfig",0,T],421562)},302805,e=>{"use strict";var t,r=e.i(338474),i=e.i(860363),n=e.i(801104),a=e.i(545032),s=e.i(421562),o=e.i(973943),l=e.i(576946);class d{static [r.entityKind]="FakePrimitiveParam"}function u(e){return null!=e&&"function"==typeof e.getSQL}class c{static [r.entityKind]="StringChunk";value;constructor(e){this.value=Array.isArray(e)?e:[e]}getSQL(){return new p([this])}}class p{constructor(e){for(const t of(this.queryChunks=e,e))if((0,r.is)(t,l.Table)){const e=t[l.Table.Symbol.Schema];this.usedTables.push(void 0===e?t[l.Table.Symbol.Name]:e+"."+t[l.Table.Symbol.Name])}}static [r.entityKind]="SQL";decoder=m;shouldInlineParams=!1;usedTables=[];append(e){return this.queryChunks.push(...e.queryChunks),this}toQuery(e){return a.tracer.startActiveSpan("drizzle.buildSQL",t=>{let r=this.buildQueryFromSourceParams(this.queryChunks,e);return t?.setAttributes({"drizzle.query.text":r.sql,"drizzle.query.params":JSON.stringify(r.params)}),r})}buildQueryFromSourceParams(e,t){let a=Object.assign({},t,{inlineParams:t.inlineParams||this.shouldInlineParams,paramStartIndex:t.paramStartIndex||{value:0}}),{casing:d,escapeName:m,escapeParam:y,prepareTyping:b,inlineParams:g,paramStartIndex:v}=a;var E=e.map(e=>{if((0,r.is)(e,c))return{sql:e.value.join(""),params:[]};if((0,r.is)(e,h))return{sql:m(e.value),params:[]};if(void 0===e)return{sql:"",params:[]};if(Array.isArray(e)){let t=[new c("(")];for(let[r,i]of e.entries())t.push(i),r<e.length-1&&t.push(new c(", "));return t.push(new c(")")),this.buildQueryFromSourceParams(t,a)}if((0,r.is)(e,p))return this.buildQueryFromSourceParams(e.queryChunks,{...a,inlineParams:g||e.shouldInlineParams});if((0,r.is)(e,l.Table)){let t=e[l.Table.Symbol.Schema],r=e[l.Table.Symbol.Name];return{sql:void 0===t||e[l.IsAlias]?m(r):m(t)+"."+m(r),params:[]}}if((0,r.is)(e,o.Column)){let r=d.getColumnCasing(e);if("indexes"===t.invokeSource)return{sql:m(r),params:[]};let i=e.table[l.Table.Symbol.Schema];return{sql:e.table[l.IsAlias]||void 0===i?m(e.table[l.Table.Symbol.Name])+"."+m(r):m(i)+"."+m(e.table[l.Table.Symbol.Name])+"."+m(r),params:[]}}if((0,r.is)(e,K)){let t=e[s.ViewBaseConfig].schema,r=e[s.ViewBaseConfig].name;return{sql:void 0===t||e[s.ViewBaseConfig].isAlias?m(r):m(t)+"."+m(r),params:[]}}if((0,r.is)(e,f)){if((0,r.is)(e.value,S))return{sql:y(v.value++,e),params:[e],typings:["none"]};let t=null===e.value?null:e.encoder.mapToDriverValue(e.value);if((0,r.is)(t,p))return this.buildQueryFromSourceParams([t],a);if(g)return{sql:this.mapInlineParam(t,a),params:[]};let i=["none"];return b&&(i=[b(e.encoder)]),{sql:y(v.value++,t),params:[t],typings:i}}return(0,r.is)(e,S)?{sql:y(v.value++,e),params:[e],typings:["none"]}:(0,r.is)(e,p.Aliased)&&void 0!==e.fieldAlias?{sql:m(e.fieldAlias),params:[]}:(0,r.is)(e,n.Subquery)?e._.isWith?{sql:m(e._.alias),params:[]}:this.buildQueryFromSourceParams([new c("("),e._.sql,new c(") "),new h(e._.alias)],a):(0,i.isPgEnum)(e)?e.schema?{sql:m(e.schema)+"."+m(e.enumName),params:[]}:{sql:m(e.enumName),params:[]}:u(e)?e.shouldOmitSQLParens?.()?this.buildQueryFromSourceParams([e.getSQL()],a):this.buildQueryFromSourceParams([new c("("),e.getSQL(),new c(")")],a):g?{sql:this.mapInlineParam(e,a),params:[]}:{sql:y(v.value++,e),params:[e],typings:["none"]}});let I={sql:"",params:[]};for(let e of E)I.sql+=e.sql,I.params.push(...e.params),e.typings?.length&&(I.typings||(I.typings=[]),I.typings.push(...e.typings));return I}mapInlineParam(e,{escapeString:t}){if(null===e)return"null";if("number"==typeof e||"boolean"==typeof e)return e.toString();if("string"==typeof e)return t(e);if("object"==typeof e){let r=e.toString();return"[object Object]"===r?t(JSON.stringify(e)):t(r)}throw Error("Unexpected param value: "+e)}getSQL(){return this}as(e){return void 0===e?this:new p.Aliased(this,e)}mapWith(e){return this.decoder="function"==typeof e?{mapFromDriverValue:e}:e,this}inlineParams(){return this.shouldInlineParams=!0,this}if(e){return e?this:void 0}}class h{constructor(e){this.value=e}static [r.entityKind]="Name";brand;getSQL(){return new p([this])}}let m={mapFromDriverValue:e=>e},y={mapToDriverValue:e=>e};({...m,...y});class f{constructor(e,t=y){this.value=e,this.encoder=t}static [r.entityKind]="Param";brand;getSQL(){return new p([this])}}function b(e,...t){let r=[];for(let[i,n]of((t.length>0||e.length>0&&""!==e[0])&&r.push(new c(e[0])),t.entries()))r.push(n,new c(e[i+1]));return new p(r)}(t=b||(b={})).empty=function(){return new p([])},t.fromList=function(e){return new p(e)},t.raw=function(e){return new p([new c(e)])},t.join=function(e,t){let r=[];for(let[i,n]of e.entries())i>0&&void 0!==t&&r.push(t),r.push(n);return new p(r)},t.identifier=function(e){return new h(e)},t.placeholder=function(e){return new S(e)},t.param=function(e,t){return new f(e,t)};var g=p||(p={});class v{constructor(e,t){this.sql=e,this.fieldAlias=t}static [r.entityKind]="SQL.Aliased";isSelectionField=!1;getSQL(){return this.sql}clone(){return new v(this.sql,this.fieldAlias)}}g.Aliased=v;class S{constructor(e){this.name=e}static [r.entityKind]="Placeholder";getSQL(){return new p([this])}}let E=Symbol.for("drizzle:IsDrizzleView");class K{static [r.entityKind]="View";[s.ViewBaseConfig];[E]=!0;constructor({name:e,schema:t,selectedFields:r,query:i}){this[s.ViewBaseConfig]={name:e,originalName:e,schema:t,selectedFields:r,query:i,isExisting:!i,isAlias:!1}}getSQL(){return new p([this])}}o.Column.prototype.getSQL=function(){return new p([this])},l.Table.prototype.getSQL=function(){return new p([this])},n.Subquery.prototype.getSQL=function(){return new p([this])},e.s(["Param",0,f,"Placeholder",0,S,"SQL",0,p,"StringChunk",0,c,"View",0,K,"fillPlaceholders",0,function(e,t){return e.map(e=>{if((0,r.is)(e,S)){if(!(e.name in t))throw Error(`No value for placeholder "${e.name}" was provided`);return t[e.name]}if((0,r.is)(e,f)&&(0,r.is)(e.value,S)){if(!(e.value.name in t))throw Error(`No value for placeholder "${e.value.name}" was provided`);return e.encoder.mapToDriverValue(t[e.value.name])}return e})},"isDriverValueEncoder",0,function(e){return"object"==typeof e&&null!==e&&"mapToDriverValue"in e&&"function"==typeof e.mapToDriverValue},"isSQLWrapper",0,u,"sql",0,b])},98986,e=>{"use strict";var t=e.i(973943),r=e.i(338474),i=e.i(576946),n=e.i(302805);function a(e,a){return!(0,n.isDriverValueEncoder)(a)||(0,n.isSQLWrapper)(e)||(0,r.is)(e,n.Param)||(0,r.is)(e,n.Placeholder)||(0,r.is)(e,t.Column)||(0,r.is)(e,i.Table)||(0,r.is)(e,n.View)?e:new n.Param(e,a)}e.s(["and",0,function(...e){let t=e.filter(e=>void 0!==e);if(0!==t.length)return new n.SQL(1===t.length?t:[new n.StringChunk("("),n.sql.join(t,new n.StringChunk(" and ")),new n.StringChunk(")")])},"between",0,function(e,t,r){return n.sql`${e} between ${a(t,e)} and ${a(r,e)}`},"eq",0,(e,t)=>n.sql`${e} = ${a(t,e)}`,"exists",0,function(e){return n.sql`exists ${e}`},"gt",0,(e,t)=>n.sql`${e} > ${a(t,e)}`,"gte",0,(e,t)=>n.sql`${e} >= ${a(t,e)}`,"ilike",0,function(e,t){return n.sql`${e} ilike ${t}`},"inArray",0,function(e,t){return Array.isArray(t)?0===t.length?n.sql`false`:n.sql`${e} in ${t.map(t=>a(t,e))}`:n.sql`${e} in ${a(t,e)}`},"isNotNull",0,function(e){return n.sql`${e} is not null`},"isNull",0,function(e){return n.sql`${e} is null`},"like",0,function(e,t){return n.sql`${e} like ${t}`},"lt",0,(e,t)=>n.sql`${e} < ${a(t,e)}`,"lte",0,(e,t)=>n.sql`${e} <= ${a(t,e)}`,"ne",0,(e,t)=>n.sql`${e} <> ${a(t,e)}`,"not",0,function(e){return n.sql`not ${e}`},"notBetween",0,function(e,t,r){return n.sql`${e} not between ${a(t,e)} and ${a(r,e)}`},"notExists",0,function(e){return n.sql`not exists ${e}`},"notIlike",0,function(e,t){return n.sql`${e} not ilike ${t}`},"notInArray",0,function(e,t){return Array.isArray(t)?0===t.length?n.sql`true`:n.sql`${e} not in ${t.map(t=>a(t,e))}`:n.sql`${e} not in ${a(t,e)}`},"notLike",0,function(e,t){return n.sql`${e} not like ${t}`},"or",0,function(...e){let t=e.filter(e=>void 0!==e);if(0!==t.length)return new n.SQL(1===t.length?t:[new n.StringChunk("("),n.sql.join(t,new n.StringChunk(" or ")),new n.StringChunk(")")])}])},482229,e=>{"use strict";var t=e.i(860363);let r=(0,t.pgEnum)("user_role",["member","admin"]),i=(0,t.pgEnum)("post_category",["news","events","announcements","general","partnership"]),n=(0,t.pgEnum)("post_status",["draft","published","archived"]),a=(0,t.pgEnum)("event_category",["cultural","religious","social","educational","sports","charity","other"]),s=(0,t.pgEnum)("event_type",["online","offline","hybrid"]),o=(0,t.pgEnum)("event_status",["draft","published","cancelled","completed"]),l=["Abu Dhabi City","Al Ain","Al Dhafra","Musaffah","Khalifa City","Mohammed Bin Zayed City","Ruwais","Other"],d=(0,t.pgEnum)("uae_area",l),u=(0,t.pgEnum)("membership_type",["general","life","honorary"]),c=(0,t.pgEnum)("membership_status",["active","inactive","pending"]),p=["public","members_only","private"],h=(0,t.pgEnum)("profile_visibility",p),m=["entry","mid","senior","exec","entrepreneur"],y=(0,t.pgEnum)("career_level",m),f=["beginner","intermediate","expert"],b=(0,t.pgEnum)("skill_proficiency",f),g=["en","ar","ml"],v=(0,t.pgEnum)("locale",g),S=(0,t.pgEnum)("ad_type",["banner_top","banner_bottom","sidebar","sponsored_post","event_sponsor","newsletter"]),E=(0,t.pgEnum)("ad_placement",["homepage","events","news","gallery","members","all_pages"]),K=(0,t.pgEnum)("ad_package",["bronze","silver","gold","platinum","custom"]),I=(0,t.pgEnum)("ad_status",["pending","active","paused","expired","rejected"]),w=(0,t.pgEnum)("content_section",["home","about","contact"]),k=["restaurant","grocery","medical","travel","catering","typing","salon","retail","services","education","realestate","automotive","finance","other"],x=(0,t.pgEnum)("business_category",k),_=(0,t.pgEnum)("business_status",["draft","published"]),T=["sole_proprietor","llc","retail","manufacturing","partnership","online","startup","other"],A=(0,t.pgEnum)("business_entity_type",T),j=["license","certificate","registration","vat_certificate","bank_statement","id_copy","insurance","other"],C=(0,t.pgEnum)("business_document_type",j),N=["queued","approved","rejected"],D=(0,t.pgEnum)("business_document_review_status",N),O=["email","phone","linkedin","license","business"],R=(0,t.pgEnum)("badge_type",O),P=["auto","admin"],M=(0,t.pgEnum)("verified_by_method",P),L=["unverified","pending","verified","rejected","suspended"],q=(0,t.pgEnum)("business_verification_status",L),J=["pii_protection","contact_accuracy","license_current","business_hours"],V=(0,t.pgEnum)("compliance_check_type",J),F=["pass","fail"],U=(0,t.pgEnum)("compliance_status",F),B=["full_time","part_time","contract","internship","freelance","other"],G=(0,t.pgEnum)("job_type",B),$=["onsite","hybrid","remote"],Y=(0,t.pgEnum)("job_remote",$),z=["entry","mid","senior","executive","any"],Q=(0,t.pgEnum)("job_experience_level",z),W=(0,t.pgEnum)("job_salary_period",["hour","month","year"]),H=(0,t.pgEnum)("job_apply_method",["internal","email","external_url"]),Z=(0,t.pgEnum)("job_status",["draft","published","closed","expired"]),X=["pending","contacted","completed"],ee=(0,t.pgEnum)("llh_status",X),et=["for-sale","wanted","rent","services","other"],er=(0,t.pgEnum)("classified_category",et),ei=["active","expired","sold"],en=(0,t.pgEnum)("classified_status",ei),ea=["new","used","refurbished"],es=(0,t.pgEnum)("classified_condition",ea),eo=["daily","weekly"],el=(0,t.pgEnum)("alert_frequency",eo),ed=["license","certificate","registration","other"],eu=(0,t.pgEnum)("document_vault_type",ed),ec=["instagram","facebook","tiktok","linkedin","twitter","youtube"],ep=(0,t.pgEnum)("social_platform",ec),eh=["welcome","profile_incomplete","verify_phone","skill_recommendations","profile_strength_50","profile_strength_75","profile_strength_90","reengagement_churn_risk"],em=(0,t.pgEnum)("email_campaign_type",eh),ey=["low","medium","high"],ef=(0,t.pgEnum)("churn_risk",ey),eb=["completed","disputed","cancelled"],eg=(0,t.pgEnum)("transaction_status",eb),ev=["new_seller_high_price","duplicate_photos","scam_keywords","too_many_edits"],eS=(0,t.pgEnum)("fraud_flag_type",ev),eE=["pending","approved","rejected","flagged"],eK=(0,t.pgEnum)("review_moderation_status",eE),eI=["spam","inappropriate","fake","competitor"],ew=(0,t.pgEnum)("review_flagged_reason",eI),ek=["pending","confirmed","completed","cancelled"],ex=(0,t.pgEnum)("service_booking_status",ek),e_=["unverified","basic","advanced","premium"],eT=(0,t.pgEnum)("business_verification_level",e_),eA=["woman_owned","minority_owned","eco_friendly","award_winner"],ej=(0,t.pgEnum)("business_attribute_badge_type",eA),eC=["quality","safety","environmental","industry_specific","other"],eN=(0,t.pgEnum)("certificate_category",eC),eD=["pieces","kg","liters","meters","boxes","pallets","tons"],eO=(0,t.pgEnum)("moq_unit",eD),eR=["standard","urgent"],eP=(0,t.pgEnum)("quote_urgency",eR),eM=["business_page","product_page","search"],eL=(0,t.pgEnum)("inquiry_source",eM),eq=["pending","contacted","won","lost"],eJ=(0,t.pgEnum)("inquiry_outcome",eq),eV=["directory_homepage","category_page","search_results"],eF=(0,t.pgEnum)("featured_type",eV),eU=["not_connected","connected","sync_failed"],eB=(0,t.pgEnum)("gmb_sync_status",eU),eG=["leader","collaborator","innovator","analyst","supporter"],e$=(0,t.pgEnum)("work_style",eG),eY=["direct","diplomatic","analytical","expressive"],ez=(0,t.pgEnum)("communication_style",eY),eQ=["job","education","certification","award","volunteer"],eW=(0,t.pgEnum)("timeline_entry_type",eQ),eH=["identity","professional","community","engagement"],eZ=(0,t.pgEnum)("badge_category",eH),eX=["bronze","silver","gold","platinum"],e0=(0,t.pgEnum)("badge_tier",eX),e1=["job","business","connection","event"],e2=(0,t.pgEnum)("recommendation_type",e1),e3=["job","business","event","post","classified","announcement"],e4=(0,t.pgEnum)("feed_item_type",e3),e6=["email","phone","document","professional"],e5=(0,t.pgEnum)("identity_verification_type",e6),e8=["pending","approved","rejected","expired"],e9=(0,t.pgEnum)("identity_verification_status",e8),e7=["pending","completed","failed"],te=(0,t.pgEnum)("profile_import_status",e7),tt=["pending","submitted","expired"],tr=(0,t.pgEnum)("reference_request_status",tt),ti=["Newcomer","Active","Trusted","Established","Ambassador"],tn=(0,t.pgEnum)("trust_tier",ti),ta=["profile_complete","first_job_application","first_endorsement","first_connection","connections_100","verification_level_2","verification_level_3","trust_score_50","trust_score_75","trust_score_100","event_attended","business_listed","job_posted","first_review_written"],ts=(0,t.pgEnum)("achievement_type",ta),to=["endorsement","profile_view","recommendation","message","job_match","event","achievement","review"],tl=(0,t.pgEnum)("notification_type",to),td=["job_seeker","freelancer","business_owner","educator","recruiter"],tu=(0,t.pgEnum)("professional_role",td),tc=["coding","design","writing","consulting","other"],tp=(0,t.pgEnum)("freelance_service_type",tc),th=["local","open_to_relocate","remote_only"],tm=(0,t.pgEnum)("relocation_preference",th),ty=["immediately","two_weeks","one_month","three_months"],tf=(0,t.pgEnum)("notice_period",ty),tb=["draft","sending","sent"],tg=(0,t.pgEnum)("newsletter_campaign_status",tb),tv=["site_config","feature_flag","rate_limit","email_template"],tS=(0,t.pgEnum)("setting_category",tv),tE=["job_seeker","freelancer","business","educator","recruiter","other"],tK=(0,t.pgEnum)("profession_category",tE),tI=["owner","co_owner","manager","director","other"],tw=(0,t.pgEnum)("business_owner_designation",tI),tk=["budget","mid","upscale","luxury"],tx=(0,t.pgEnum)("price_tier",tk);e.s(["ACHIEVEMENT_TYPE_VALUES",0,ta,"ALERT_FREQUENCY_VALUES",0,eo,"BADGE_CATEGORY_VALUES",0,eH,"BADGE_TIER_VALUES",0,eX,"BADGE_TYPE_VALUES",0,O,"BUSINESS_ATTRIBUTE_BADGE_VALUES",0,eA,"BUSINESS_CATEGORY_VALUES",0,k,"BUSINESS_DOCUMENT_REVIEW_STATUS_VALUES",0,N,"BUSINESS_DOCUMENT_TYPE_VALUES",0,j,"BUSINESS_OWNER_DESIGNATION_VALUES",0,tI,"BUSINESS_TYPE_VALUES",0,T,"BUSINESS_VERIFICATION_LEVEL_VALUES",0,e_,"BUSINESS_VERIFICATION_STATUS_VALUES",0,L,"CAREER_LEVEL_VALUES",0,m,"CERTIFICATE_CATEGORY_VALUES",0,eC,"CHURN_RISK_VALUES",0,ey,"CLASSIFIED_CATEGORY_VALUES",0,et,"CLASSIFIED_CONDITION_VALUES",0,ea,"CLASSIFIED_STATUS_VALUES",0,ei,"COMMUNICATION_STYLE_VALUES",0,eY,"COMPLIANCE_CHECK_TYPE_VALUES",0,J,"COMPLIANCE_STATUS_VALUES",0,F,"DOCUMENT_VAULT_TYPE_VALUES",0,ed,"EMAIL_CAMPAIGN_TYPE_VALUES",0,eh,"FEATURED_TYPE_VALUES",0,eV,"FEED_ITEM_TYPE_VALUES",0,e3,"FRAUD_FLAG_TYPE_VALUES",0,ev,"FREELANCE_SERVICE_TYPE_VALUES",0,tc,"GMB_SYNC_STATUS_VALUES",0,eU,"IDENTITY_VERIFICATION_STATUS_VALUES",0,e8,"IDENTITY_VERIFICATION_TYPE_VALUES",0,e6,"INQUIRY_OUTCOME_VALUES",0,eq,"INQUIRY_SOURCE_VALUES",0,eM,"JOB_EXPERIENCE_LEVEL_VALUES",0,z,"JOB_REMOTE_VALUES",0,$,"JOB_TYPE_VALUES",0,B,"KERALA_DISTRICT_VALUES",0,["Thiruvananthapuram","Kollam","Pathanamthitta","Alappuzha","Kottayam","Idukki","Ernakulam","Thrissur","Palakkad","Malappuram","Kozhikode","Wayanad","Kannur","Kasaragod"],"LLH_STATUS_VALUES",0,X,"LOCALE_VALUES",0,g,"MOQ_UNIT_VALUES",0,eD,"NEWSLETTER_CAMPAIGN_STATUS_VALUES",0,tb,"NOTICE_PERIOD_VALUES",0,ty,"NOTIFICATION_TYPE_VALUES",0,to,"PRICE_TIER_VALUES",0,tk,"PROFESSIONAL_ROLE_VALUES",0,td,"PROFESSION_CATEGORY_VALUES",0,tE,"PROFILE_IMPORT_STATUS_VALUES",0,e7,"PROFILE_VISIBILITY_VALUES",0,p,"QUOTE_URGENCY_VALUES",0,eR,"RECOMMENDATION_TYPE_VALUES",0,e1,"REFERENCE_REQUEST_STATUS_VALUES",0,tt,"RELOCATION_PREFERENCE_VALUES",0,th,"REVIEW_FLAGGED_REASON_VALUES",0,eI,"REVIEW_MODERATION_STATUS_VALUES",0,eE,"SERVICE_BOOKING_STATUS_VALUES",0,ek,"SETTING_CATEGORY_VALUES",0,tv,"SKILL_PROFICIENCY_VALUES",0,f,"SOCIAL_PLATFORM_VALUES",0,ec,"SUPPLIER_TYPE_VALUES",0,["distributor","wholesaler","manufacturer","retailer","service_provider","agent","reseller"],"TIMELINE_ENTRY_TYPE_VALUES",0,eQ,"TRANSACTION_STATUS_VALUES",0,eb,"TRUST_TIER_VALUES",0,ti,"UAE_AREA_VALUES",0,l,"UAE_EMIRATE_VALUES",0,["Dubai","Abu Dhabi","Sharjah","Ajman","Ras Al Khaimah","Fujairah","Umm Al Quwain"],"VERIFIED_BY_METHOD_VALUES",0,P,"WORK_STYLE_VALUES",0,eG,"achievementTypeEnum",0,ts,"adPackageEnum",0,K,"adPlacementEnum",0,E,"adStatusEnum",0,I,"adTypeEnum",0,S,"alertFrequencyEnum",0,el,"badgeCategoryEnum",0,eZ,"badgeTierEnum",0,e0,"badgeTypeEnum",0,R,"businessAttributeBadgeTypeEnum",0,ej,"businessCategoryEnum",0,x,"businessDocumentReviewStatusEnum",0,D,"businessDocumentTypeEnum",0,C,"businessOwnerDesignationEnum",0,tw,"businessStatusEnum",0,_,"businessTypeEnum",0,A,"businessVerificationLevelEnum",0,eT,"businessVerificationStatusEnum",0,q,"careerLevelEnum",0,y,"certificateCategoryEnum",0,eN,"churnRiskEnum",0,ef,"classifiedCategoryEnum",0,er,"classifiedConditionEnum",0,es,"classifiedStatusEnum",0,en,"communicationStyleEnum",0,ez,"complianceCheckTypeEnum",0,V,"complianceStatusEnum",0,U,"contentSectionEnum",0,w,"documentVaultTypeEnum",0,eu,"emailCampaignTypeEnum",0,em,"eventCategoryEnum",0,a,"eventStatusEnum",0,o,"eventTypeEnum",0,s,"featuredTypeEnum",0,eF,"feedItemTypeEnum",0,e4,"fraudFlagTypeEnum",0,eS,"freelanceServiceTypeEnum",0,tp,"gmbSyncStatusEnum",0,eB,"identityVerificationStatusEnum",0,e9,"identityVerificationTypeEnum",0,e5,"inquiryOutcomeEnum",0,eJ,"inquirySourceEnum",0,eL,"jobApplyMethodEnum",0,H,"jobExperienceLevelEnum",0,Q,"jobRemoteEnum",0,Y,"jobSalaryPeriodEnum",0,W,"jobStatusEnum",0,Z,"jobTypeEnum",0,G,"llhStatusEnum",0,ee,"localeEnum",0,v,"membershipStatusEnum",0,c,"membershipTypeEnum",0,u,"moqUnitEnum",0,eO,"newsletterCampaignStatusEnum",0,tg,"noticePeriodEnum",0,tf,"notificationTypeEnum",0,tl,"postCategoryEnum",0,i,"postStatusEnum",0,n,"priceTierEnum",0,tx,"professionCategoryEnum",0,tK,"professionalRoleEnum",0,tu,"profileImportStatusEnum",0,te,"profileVisibilityEnum",0,h,"quoteUrgencyEnum",0,eP,"recommendationTypeEnum",0,e2,"referenceRequestStatusEnum",0,tr,"relocationPreferenceEnum",0,tm,"reviewFlaggedReasonEnum",0,ew,"reviewModerationStatusEnum",0,eK,"serviceBookingStatusEnum",0,ex,"settingCategoryEnum",0,tS,"skillProficiencyEnum",0,b,"socialPlatformEnum",0,ep,"timelineEntryTypeEnum",0,eW,"transactionStatusEnum",0,eg,"trustTierEnum",0,tn,"uaeAreaEnum",0,d,"userRoleEnum",0,r,"verifiedByMethodEnum",0,M,"workStyleEnum",0,e$])},331465,132250,51609,600241,829739,566705,975299,222652,279906,10194,792276,955994,373102,838200,773597,e=>{"use strict";var t=e.i(338474),r=e.i(576946),i=e.i(973943),n=e.i(302805),a=e.i(801104),s=e.i(421562);function o(e,t){return{name:"string"==typeof e&&e.length>0?e:"",config:"object"==typeof e?e:t}}"u"<typeof TextDecoder||new TextDecoder,e.s(["applyMixins",0,function(e,t){for(let r of t)for(let t of Object.getOwnPropertyNames(r.prototype))"constructor"!==t&&Object.defineProperty(e.prototype,t,Object.getOwnPropertyDescriptor(r.prototype,t)||Object.create(null))},"getColumnNameAndConfig",0,o,"getTableColumns",0,function(e){return e[r.Table.Symbol.Columns]},"getTableLikeName",0,function(e){return(0,t.is)(e,a.Subquery)?e._.alias:(0,t.is)(e,n.View)?e[s.ViewBaseConfig].name:(0,t.is)(e,n.SQL)?void 0:e[r.Table.Symbol.IsAlias]?e[r.Table.Symbol.Name]:e[r.Table.Symbol.BaseName]},"haveSameKeys",0,function(e,t){let r=Object.keys(e),i=Object.keys(t);if(r.length!==i.length)return!1;for(let[e,t]of r.entries())if(t!==i[e])return!1;return!0},"isConfig",0,function(e){if("object"!=typeof e||null===e||"Object"!==e.constructor.name)return!1;if("logger"in e){let t=typeof e.logger;return"boolean"===t||"object"===t&&"function"==typeof e.logger.logQuery||"undefined"===t}if("schema"in e){let t=typeof e.schema;return"object"===t||"undefined"===t}if("casing"in e){let t=typeof e.casing;return"string"===t||"undefined"===t}if("mode"in e)return"default"===e.mode&&"planetscale"===e.mode&&void 0===e.mode;if("connection"in e){let t=typeof e.connection;return"string"===t||"object"===t||"undefined"===t}if("client"in e){let t=typeof e.client;return"object"===t||"function"===t||"undefined"===t}return 0===Object.keys(e).length},"mapResultRow",0,function(e,s,o){let l={},d=e.reduce((e,{path:d,field:u},c)=>{let p;p=(0,t.is)(u,i.Column)?u:(0,t.is)(u,n.SQL)?u.decoder:(0,t.is)(u,a.Subquery)?u._.sql.decoder:u.sql.decoder;let h=e;for(let[e,n]of d.entries())if(e<d.length-1)n in h||(h[n]={}),h=h[n];else{let e=s[c],a=h[n]=null===e?null:p.mapFromDriverValue(e);if(o&&(0,t.is)(u,i.Column)&&2===d.length){let e=d[0];e in l?"string"==typeof l[e]&&l[e]!==(0,r.getTableName)(u.table)&&(l[e]=!1):l[e]=null===a&&(0,r.getTableName)(u.table)}}return e},{});if(o&&Object.keys(l).length>0)for(let[e,t]of Object.entries(l))"string"!=typeof t||o[t]||(d[e]=null);return d},"mapUpdateSet",0,function(e,a){let s=Object.entries(a).filter(([,e])=>void 0!==e).map(([a,s])=>(0,t.is)(s,n.SQL)||(0,t.is)(s,i.Column)?[a,s]:[a,new n.Param(s,e[r.Table.Symbol.Columns][a])]);if(0===s.length)throw Error("No values to set");return Object.fromEntries(s)},"orderSelectedFields",0,function e(s,o){return Object.entries(s).reduce((s,[l,d])=>{if("string"!=typeof l)return s;let u=o?[...o,l]:[l];return(0,t.is)(d,i.Column)||(0,t.is)(d,n.SQL)||(0,t.is)(d,n.SQL.Aliased)||(0,t.is)(d,a.Subquery)?s.push({path:u,field:d}):(0,t.is)(d,r.Table)?s.push(...e(d[r.Table.Symbol.Columns],u)):s.push(...e(d,u)),s},[])}],132250);var l=e.i(68658),d=l;class u extends d.PgColumnBuilder{static [t.entityKind]="PgIntColumnBaseBuilder";generatedAlwaysAsIdentity(e){if(e){let{name:t,...r}=e;this.config.generatedIdentity={type:"always",sequenceName:t,sequenceOptions:r}}else this.config.generatedIdentity={type:"always"};return this.config.hasDefault=!0,this.config.notNull=!0,this}generatedByDefaultAsIdentity(e){if(e){let{name:t,...r}=e;this.config.generatedIdentity={type:"byDefault",sequenceName:t,sequenceOptions:r}}else this.config.generatedIdentity={type:"byDefault"};return this.config.hasDefault=!0,this.config.notNull=!0,this}}class c extends u{static [t.entityKind]="PgBigInt53Builder";constructor(e){super(e,"number","PgBigInt53")}build(e){return new p(e,this.config)}}class p extends l.PgColumn{static [t.entityKind]="PgBigInt53";getSQLType(){return"bigint"}mapFromDriverValue(e){return"number"==typeof e?e:Number(e)}}class h extends u{static [t.entityKind]="PgBigInt64Builder";constructor(e){super(e,"bigint","PgBigInt64")}build(e){return new m(e,this.config)}}class m extends l.PgColumn{static [t.entityKind]="PgBigInt64";getSQLType(){return"bigint"}mapFromDriverValue(e){return BigInt(e)}}function y(e,t){let{name:r,config:i}=o(e,t);return"number"===i.mode?new c(r):new h(r)}var f=l;class b extends f.PgColumnBuilder{static [t.entityKind]="PgBigSerial53Builder";constructor(e){super(e,"number","PgBigSerial53"),this.config.hasDefault=!0,this.config.notNull=!0}build(e){return new g(e,this.config)}}class g extends f.PgColumn{static [t.entityKind]="PgBigSerial53";getSQLType(){return"bigserial"}mapFromDriverValue(e){return"number"==typeof e?e:Number(e)}}class v extends f.PgColumnBuilder{static [t.entityKind]="PgBigSerial64Builder";constructor(e){super(e,"bigint","PgBigSerial64"),this.config.hasDefault=!0}build(e){return new S(e,this.config)}}class S extends f.PgColumn{static [t.entityKind]="PgBigSerial64";getSQLType(){return"bigserial"}mapFromDriverValue(e){return BigInt(e)}}function E(e,t){let{name:r,config:i}=o(e,t);return"number"===i.mode?new b(r):new v(r)}var K=l;class I extends K.PgColumnBuilder{static [t.entityKind]="PgBooleanBuilder";constructor(e){super(e,"boolean","PgBoolean")}build(e){return new w(e,this.config)}}class w extends K.PgColumn{static [t.entityKind]="PgBoolean";getSQLType(){return"boolean"}}function k(e){return new I(e??"")}e.s(["boolean",0,k],51609);var x=l;class _ extends x.PgColumnBuilder{static [t.entityKind]="PgCharBuilder";constructor(e,t){super(e,"string","PgChar"),this.config.length=t.length,this.config.enumValues=t.enum}build(e){return new T(e,this.config)}}class T extends x.PgColumn{static [t.entityKind]="PgChar";length=this.config.length;enumValues=this.config.enumValues;getSQLType(){return void 0===this.length?"char":`char(${this.length})`}}function A(e,t={}){let{name:r,config:i}=o(e,t);return new _(r,i)}var j=l;class C extends j.PgColumnBuilder{static [t.entityKind]="PgCidrBuilder";constructor(e){super(e,"string","PgCidr")}build(e){return new N(e,this.config)}}class N extends j.PgColumn{static [t.entityKind]="PgCidr";getSQLType(){return"cidr"}}function D(e){return new C(e??"")}var O=l;class R extends O.PgColumnBuilder{static [t.entityKind]="PgCustomColumnBuilder";constructor(e,t,r){super(e,"custom","PgCustomColumn"),this.config.fieldConfig=t,this.config.customTypeParams=r}build(e){return new P(e,this.config)}}class P extends O.PgColumn{static [t.entityKind]="PgCustomColumn";sqlName;mapTo;mapFrom;constructor(e,t){super(e,t),this.sqlName=t.customTypeParams.dataType(t.fieldConfig),this.mapTo=t.customTypeParams.toDriver,this.mapFrom=t.customTypeParams.fromDriver}getSQLType(){return this.sqlName}mapFromDriverValue(e){return"function"==typeof this.mapFrom?this.mapFrom(e):e}mapToDriverValue(e){return"function"==typeof this.mapTo?this.mapTo(e):e}}function M(e){return(t,r)=>{let{name:i,config:n}=o(t,r);return new R(i,n,e)}}var L=l,q=l;class J extends q.PgColumnBuilder{static [t.entityKind]="PgDateColumnBaseBuilder";defaultNow(){return this.default(n.sql`now()`)}}class V extends J{static [t.entityKind]="PgDateBuilder";constructor(e){super(e,"date","PgDate")}build(e){return new F(e,this.config)}}class F extends L.PgColumn{static [t.entityKind]="PgDate";getSQLType(){return"date"}mapFromDriverValue(e){return"string"==typeof e?new Date(e):e}mapToDriverValue(e){return e.toISOString()}}class U extends J{static [t.entityKind]="PgDateStringBuilder";constructor(e){super(e,"string","PgDateString")}build(e){return new B(e,this.config)}}class B extends L.PgColumn{static [t.entityKind]="PgDateString";getSQLType(){return"date"}mapFromDriverValue(e){return"string"==typeof e?e:e.toISOString().slice(0,-14)}}function G(e,t){let{name:r,config:i}=o(e,t);return i?.mode==="date"?new V(r):new U(r)}e.s(["PgDate",0,F,"PgDateString",0,B,"date",0,G],600241);var $=l;class Y extends $.PgColumnBuilder{static [t.entityKind]="PgDoublePrecisionBuilder";constructor(e){super(e,"number","PgDoublePrecision")}build(e){return new z(e,this.config)}}class z extends $.PgColumn{static [t.entityKind]="PgDoublePrecision";getSQLType(){return"double precision"}mapFromDriverValue(e){return"string"==typeof e?Number.parseFloat(e):e}}function Q(e){return new Y(e??"")}e.s(["doublePrecision",0,Q],829739);var W=l;class H extends W.PgColumnBuilder{static [t.entityKind]="PgInetBuilder";constructor(e){super(e,"string","PgInet")}build(e){return new Z(e,this.config)}}class Z extends W.PgColumn{static [t.entityKind]="PgInet";getSQLType(){return"inet"}}function X(e){return new H(e??"")}var ee=l;class et extends u{static [t.entityKind]="PgIntegerBuilder";constructor(e){super(e,"number","PgInteger")}build(e){return new er(e,this.config)}}class er extends ee.PgColumn{static [t.entityKind]="PgInteger";getSQLType(){return"integer"}mapFromDriverValue(e){return"string"==typeof e?Number.parseInt(e):e}}function ei(e){return new et(e??"")}e.s(["integer",0,ei],566705);var en=l;class ea extends en.PgColumnBuilder{static [t.entityKind]="PgIntervalBuilder";constructor(e,t){super(e,"string","PgInterval"),this.config.intervalConfig=t}build(e){return new es(e,this.config)}}class es extends en.PgColumn{static [t.entityKind]="PgInterval";fields=this.config.intervalConfig.fields;precision=this.config.intervalConfig.precision;getSQLType(){let e=this.fields?` ${this.fields}`:"",t=this.precision?`(${this.precision})`:"";return`interval${e}${t}`}}function eo(e,t={}){let{name:r,config:i}=o(e,t);return new ea(r,i)}var el=l;class ed extends el.PgColumnBuilder{static [t.entityKind]="PgJsonBuilder";constructor(e){super(e,"json","PgJson")}build(e){return new eu(e,this.config)}}class eu extends el.PgColumn{static [t.entityKind]="PgJson";constructor(e,t){super(e,t)}getSQLType(){return"json"}mapToDriverValue(e){return JSON.stringify(e)}mapFromDriverValue(e){if("string"==typeof e)try{return JSON.parse(e)}catch{}return e}}function ec(e){return new ed(e??"")}e.s(["PgJson",0,eu,"json",0,ec],975299);var ep=l;class eh extends ep.PgColumnBuilder{static [t.entityKind]="PgJsonbBuilder";constructor(e){super(e,"json","PgJsonb")}build(e){return new em(e,this.config)}}class em extends ep.PgColumn{static [t.entityKind]="PgJsonb";constructor(e,t){super(e,t)}getSQLType(){return"jsonb"}mapToDriverValue(e){return JSON.stringify(e)}mapFromDriverValue(e){if("string"==typeof e)try{return JSON.parse(e)}catch{}return e}}function ey(e){return new eh(e??"")}e.s(["PgJsonb",0,em,"jsonb",0,ey],222652);var ef=l;class eb extends ef.PgColumnBuilder{static [t.entityKind]="PgLineBuilder";constructor(e){super(e,"array","PgLine")}build(e){return new eg(e,this.config)}}class eg extends ef.PgColumn{static [t.entityKind]="PgLine";getSQLType(){return"line"}mapFromDriverValue(e){let[t,r,i]=e.slice(1,-1).split(",");return[Number.parseFloat(t),Number.parseFloat(r),Number.parseFloat(i)]}mapToDriverValue(e){return`{${e[0]},${e[1]},${e[2]}}`}}class ev extends ef.PgColumnBuilder{static [t.entityKind]="PgLineABCBuilder";constructor(e){super(e,"json","PgLineABC")}build(e){return new eS(e,this.config)}}class eS extends ef.PgColumn{static [t.entityKind]="PgLineABC";getSQLType(){return"line"}mapFromDriverValue(e){let[t,r,i]=e.slice(1,-1).split(",");return{a:Number.parseFloat(t),b:Number.parseFloat(r),c:Number.parseFloat(i)}}mapToDriverValue(e){return`{${e.a},${e.b},${e.c}}`}}function eE(e,t){let{name:r,config:i}=o(e,t);return i?.mode&&"tuple"!==i.mode?new ev(r):new eb(r)}var eK=l;class eI extends eK.PgColumnBuilder{static [t.entityKind]="PgMacaddrBuilder";constructor(e){super(e,"string","PgMacaddr")}build(e){return new ew(e,this.config)}}class ew extends eK.PgColumn{static [t.entityKind]="PgMacaddr";getSQLType(){return"macaddr"}}function ek(e){return new eI(e??"")}var ex=l;class e_ extends ex.PgColumnBuilder{static [t.entityKind]="PgMacaddr8Builder";constructor(e){super(e,"string","PgMacaddr8")}build(e){return new eT(e,this.config)}}class eT extends ex.PgColumn{static [t.entityKind]="PgMacaddr8";getSQLType(){return"macaddr8"}}function eA(e){return new e_(e??"")}var ej=l;class eC extends ej.PgColumnBuilder{static [t.entityKind]="PgNumericBuilder";constructor(e,t,r){super(e,"string","PgNumeric"),this.config.precision=t,this.config.scale=r}build(e){return new eN(e,this.config)}}class eN extends ej.PgColumn{static [t.entityKind]="PgNumeric";precision;scale;constructor(e,t){super(e,t),this.precision=t.precision,this.scale=t.scale}mapFromDriverValue(e){return"string"==typeof e?e:String(e)}getSQLType(){return void 0!==this.precision&&void 0!==this.scale?`numeric(${this.precision}, ${this.scale})`:void 0===this.precision?"numeric":`numeric(${this.precision})`}}class eD extends ej.PgColumnBuilder{static [t.entityKind]="PgNumericNumberBuilder";constructor(e,t,r){super(e,"number","PgNumericNumber"),this.config.precision=t,this.config.scale=r}build(e){return new eO(e,this.config)}}class eO extends ej.PgColumn{static [t.entityKind]="PgNumericNumber";precision;scale;constructor(e,t){super(e,t),this.precision=t.precision,this.scale=t.scale}mapFromDriverValue(e){return"number"==typeof e?e:Number(e)}mapToDriverValue=String;getSQLType(){return void 0!==this.precision&&void 0!==this.scale?`numeric(${this.precision}, ${this.scale})`:void 0===this.precision?"numeric":`numeric(${this.precision})`}}class eR extends ej.PgColumnBuilder{static [t.entityKind]="PgNumericBigIntBuilder";constructor(e,t,r){super(e,"bigint","PgNumericBigInt"),this.config.precision=t,this.config.scale=r}build(e){return new eP(e,this.config)}}class eP extends ej.PgColumn{static [t.entityKind]="PgNumericBigInt";precision;scale;constructor(e,t){super(e,t),this.precision=t.precision,this.scale=t.scale}mapFromDriverValue=BigInt;mapToDriverValue=String;getSQLType(){return void 0!==this.precision&&void 0!==this.scale?`numeric(${this.precision}, ${this.scale})`:void 0===this.precision?"numeric":`numeric(${this.precision})`}}function eM(e,t){let{name:r,config:i}=o(e,t),n=i?.mode;return"number"===n?new eD(r,i?.precision,i?.scale):"bigint"===n?new eR(r,i?.precision,i?.scale):new eC(r,i?.precision,i?.scale)}e.s(["PgNumeric",0,eN,"numeric",0,eM],279906);var eL=l;class eq extends eL.PgColumnBuilder{static [t.entityKind]="PgPointTupleBuilder";constructor(e){super(e,"array","PgPointTuple")}build(e){return new eJ(e,this.config)}}class eJ extends eL.PgColumn{static [t.entityKind]="PgPointTuple";getSQLType(){return"point"}mapFromDriverValue(e){if("string"==typeof e){let[t,r]=e.slice(1,-1).split(",");return[Number.parseFloat(t),Number.parseFloat(r)]}return[e.x,e.y]}mapToDriverValue(e){return`(${e[0]},${e[1]})`}}class eV extends eL.PgColumnBuilder{static [t.entityKind]="PgPointObjectBuilder";constructor(e){super(e,"json","PgPointObject")}build(e){return new eF(e,this.config)}}class eF extends eL.PgColumn{static [t.entityKind]="PgPointObject";getSQLType(){return"point"}mapFromDriverValue(e){if("string"==typeof e){let[t,r]=e.slice(1,-1).split(",");return{x:Number.parseFloat(t),y:Number.parseFloat(r)}}return e}mapToDriverValue(e){return`(${e.x},${e.y})`}}function eU(e,t){let{name:r,config:i}=o(e,t);return i?.mode&&"tuple"!==i.mode?new eV(r):new eq(r)}var eB=l;function eG(e,t){let r=new DataView(new ArrayBuffer(8));for(let i=0;i<8;i++)r.setUint8(i,e[t+i]);return r.getFloat64(0,!0)}function e$(e){let t=function(e){let t=[];for(let r=0;r<e.length;r+=2)t.push(Number.parseInt(e.slice(r,r+2),16));return new Uint8Array(t)}(e),r=0,i=t[0];r+=1;let n=new DataView(t.buffer),a=n.getUint32(r,1===i);if(r+=4,0x20000000&a&&(n.getUint32(r,1===i),r+=4),(65535&a)==1){let e=eG(t,r),i=eG(t,r+=8);return r+=8,[e,i]}throw Error("Unsupported geometry type")}class eY extends eB.PgColumnBuilder{static [t.entityKind]="PgGeometryBuilder";constructor(e){super(e,"array","PgGeometry")}build(e){return new ez(e,this.config)}}class ez extends eB.PgColumn{static [t.entityKind]="PgGeometry";getSQLType(){return"geometry(point)"}mapFromDriverValue(e){return e$(e)}mapToDriverValue(e){return`point(${e[0]} ${e[1]})`}}class eQ extends eB.PgColumnBuilder{static [t.entityKind]="PgGeometryObjectBuilder";constructor(e){super(e,"json","PgGeometryObject")}build(e){return new eW(e,this.config)}}class eW extends eB.PgColumn{static [t.entityKind]="PgGeometryObject";getSQLType(){return"geometry(point)"}mapFromDriverValue(e){let t=e$(e);return{x:t[0],y:t[1]}}mapToDriverValue(e){return`point(${e.x} ${e.y})`}}function eH(e,t){let{name:r,config:i}=o(e,t);return i?.mode&&"tuple"!==i.mode?new eQ(r):new eY(r)}var eZ=l;class eX extends eZ.PgColumnBuilder{static [t.entityKind]="PgRealBuilder";constructor(e,t){super(e,"number","PgReal"),this.config.length=t}build(e){return new e0(e,this.config)}}class e0 extends eZ.PgColumn{static [t.entityKind]="PgReal";constructor(e,t){super(e,t)}getSQLType(){return"real"}mapFromDriverValue=e=>"string"==typeof e?Number.parseFloat(e):e}function e1(e){return new eX(e??"")}e.s(["real",0,e1],10194);var e2=l;class e3 extends e2.PgColumnBuilder{static [t.entityKind]="PgSerialBuilder";constructor(e){super(e,"number","PgSerial"),this.config.hasDefault=!0,this.config.notNull=!0}build(e){return new e4(e,this.config)}}class e4 extends e2.PgColumn{static [t.entityKind]="PgSerial";getSQLType(){return"serial"}}function e6(e){return new e3(e??"")}var e5=l;class e8 extends u{static [t.entityKind]="PgSmallIntBuilder";constructor(e){super(e,"number","PgSmallInt")}build(e){return new e9(e,this.config)}}class e9 extends e5.PgColumn{static [t.entityKind]="PgSmallInt";getSQLType(){return"smallint"}mapFromDriverValue=e=>"string"==typeof e?Number(e):e}function e7(e){return new e8(e??"")}var te=l;class tt extends te.PgColumnBuilder{static [t.entityKind]="PgSmallSerialBuilder";constructor(e){super(e,"number","PgSmallSerial"),this.config.hasDefault=!0,this.config.notNull=!0}build(e){return new tr(e,this.config)}}class tr extends te.PgColumn{static [t.entityKind]="PgSmallSerial";getSQLType(){return"smallserial"}}function ti(e){return new tt(e??"")}var tn=l;class ta extends tn.PgColumnBuilder{static [t.entityKind]="PgTextBuilder";constructor(e,t){super(e,"string","PgText"),this.config.enumValues=t.enum}build(e){return new ts(e,this.config)}}class ts extends tn.PgColumn{static [t.entityKind]="PgText";enumValues=this.config.enumValues;getSQLType(){return"text"}}function to(e,t={}){let{name:r,config:i}=o(e,t);return new ta(r,i)}e.s(["text",0,to],792276);var tl=l;class td extends J{constructor(e,t,r){super(e,"string","PgTime"),this.withTimezone=t,this.precision=r,this.config.withTimezone=t,this.config.precision=r}static [t.entityKind]="PgTimeBuilder";build(e){return new tu(e,this.config)}}class tu extends tl.PgColumn{static [t.entityKind]="PgTime";withTimezone;precision;constructor(e,t){super(e,t),this.withTimezone=t.withTimezone,this.precision=t.precision}getSQLType(){let e=void 0===this.precision?"":`(${this.precision})`;return`time${e}${this.withTimezone?" with time zone":""}`}}function tc(e,t={}){let{name:r,config:i}=o(e,t);return new td(r,i.withTimezone??!1,i.precision)}e.s(["PgTime",0,tu,"time",0,tc],955994);var tp=l;class th extends J{static [t.entityKind]="PgTimestampBuilder";constructor(e,t,r){super(e,"date","PgTimestamp"),this.config.withTimezone=t,this.config.precision=r}build(e){return new tm(e,this.config)}}class tm extends tp.PgColumn{static [t.entityKind]="PgTimestamp";withTimezone;precision;constructor(e,t){super(e,t),this.withTimezone=t.withTimezone,this.precision=t.precision}getSQLType(){let e=void 0===this.precision?"":` (${this.precision})`;return`timestamp${e}${this.withTimezone?" with time zone":""}`}mapFromDriverValue(e){return"string"==typeof e?new Date(this.withTimezone?e:e+"+0000"):e}mapToDriverValue=e=>e.toISOString()}class ty extends J{static [t.entityKind]="PgTimestampStringBuilder";constructor(e,t,r){super(e,"string","PgTimestampString"),this.config.withTimezone=t,this.config.precision=r}build(e){return new tf(e,this.config)}}class tf extends tp.PgColumn{static [t.entityKind]="PgTimestampString";withTimezone;precision;constructor(e,t){super(e,t),this.withTimezone=t.withTimezone,this.precision=t.precision}getSQLType(){let e=void 0===this.precision?"":`(${this.precision})`;return`timestamp${e}${this.withTimezone?" with time zone":""}`}mapFromDriverValue(e){if("string"==typeof e)return e;let t=e.toISOString().slice(0,-1).replace("T"," ");if(this.withTimezone){let r=e.getTimezoneOffset();return`${t}${r<=0?"+":"-"}${Math.floor(Math.abs(r)/60).toString().padStart(2,"0")}`}return t}}function tb(e,t={}){let{name:r,config:i}=o(e,t);return i?.mode==="string"?new ty(r,i.withTimezone??!1,i.precision):new th(r,i?.withTimezone??!1,i?.precision)}e.s(["PgTimestamp",0,tm,"PgTimestampString",0,tf,"timestamp",0,tb],373102);var tg=l;class tv extends tg.PgColumnBuilder{static [t.entityKind]="PgUUIDBuilder";constructor(e){super(e,"string","PgUUID")}defaultRandom(){return this.default(n.sql`gen_random_uuid()`)}build(e){return new tS(e,this.config)}}class tS extends tg.PgColumn{static [t.entityKind]="PgUUID";getSQLType(){return"uuid"}}function tE(e){return new tv(e??"")}e.s(["PgUUID",0,tS,"uuid",0,tE],838200);var tK=l;class tI extends tK.PgColumnBuilder{static [t.entityKind]="PgVarcharBuilder";constructor(e,t){super(e,"string","PgVarchar"),this.config.length=t.length,this.config.enumValues=t.enum}build(e){return new tw(e,this.config)}}class tw extends tK.PgColumn{static [t.entityKind]="PgVarchar";length=this.config.length;enumValues=this.config.enumValues;getSQLType(){return void 0===this.length?"varchar":`varchar(${this.length})`}}function tk(e,t={}){let{name:r,config:i}=o(e,t);return new tI(r,i)}e.s(["varchar",0,tk],773597);var tx=l;class t_ extends tx.PgColumnBuilder{static [t.entityKind]="PgBinaryVectorBuilder";constructor(e,t){super(e,"string","PgBinaryVector"),this.config.dimensions=t.dimensions}build(e){return new tT(e,this.config)}}class tT extends tx.PgColumn{static [t.entityKind]="PgBinaryVector";dimensions=this.config.dimensions;getSQLType(){return`bit(${this.dimensions})`}}function tA(e,t){let{name:r,config:i}=o(e,t);return new t_(r,i)}var tj=l;class tC extends tj.PgColumnBuilder{static [t.entityKind]="PgHalfVectorBuilder";constructor(e,t){super(e,"array","PgHalfVector"),this.config.dimensions=t.dimensions}build(e){return new tN(e,this.config)}}class tN extends tj.PgColumn{static [t.entityKind]="PgHalfVector";dimensions=this.config.dimensions;getSQLType(){return`halfvec(${this.dimensions})`}mapToDriverValue(e){return JSON.stringify(e)}mapFromDriverValue(e){return e.slice(1,-1).split(",").map(e=>Number.parseFloat(e))}}function tD(e,t){let{name:r,config:i}=o(e,t);return new tC(r,i)}var tO=l;class tR extends tO.PgColumnBuilder{static [t.entityKind]="PgSparseVectorBuilder";constructor(e,t){super(e,"string","PgSparseVector"),this.config.dimensions=t.dimensions}build(e){return new tP(e,this.config)}}class tP extends tO.PgColumn{static [t.entityKind]="PgSparseVector";dimensions=this.config.dimensions;getSQLType(){return`sparsevec(${this.dimensions})`}}function tM(e,t){let{name:r,config:i}=o(e,t);return new tR(r,i)}var tL=l;class tq extends tL.PgColumnBuilder{static [t.entityKind]="PgVectorBuilder";constructor(e,t){super(e,"array","PgVector"),this.config.dimensions=t.dimensions}build(e){return new tJ(e,this.config)}}class tJ extends tL.PgColumn{static [t.entityKind]="PgVector";dimensions=this.config.dimensions;getSQLType(){return`vector(${this.dimensions})`}mapToDriverValue(e){return JSON.stringify(e)}mapFromDriverValue(e){return e.slice(1,-1).split(",").map(e=>Number.parseFloat(e))}}function tV(e,t){let{name:r,config:i}=o(e,t);return new tq(r,i)}let tF=Symbol.for("drizzle:PgInlineForeignKeys"),tU=Symbol.for("drizzle:EnableRLS");class tB extends r.Table{static [t.entityKind]="PgTable";static Symbol=Object.assign({},r.Table.Symbol,{InlineForeignKeys:tF,EnableRLS:tU});[tF]=[];[tU]=!1;[r.Table.Symbol.ExtraConfigBuilder]=void 0;[r.Table.Symbol.ExtraConfigColumns]={}}e.s(["PgTable",0,tB,"pgTable",0,(e,t,i)=>(function(e,t,i,n,a=e){let s=new tB(e,n,a),o="function"==typeof t?t({bigint:y,bigserial:E,boolean:k,char:A,cidr:D,customType:M,date:G,doublePrecision:Q,inet:X,integer:ei,interval:eo,json:ec,jsonb:ey,line:eE,macaddr:ek,macaddr8:eA,numeric:eM,point:eU,geometry:eH,real:e1,serial:e6,smallint:e7,smallserial:ti,text:to,time:tc,timestamp:tb,uuid:tE,varchar:tk,bit:tA,halfvec:tD,sparsevec:tM,vector:tV}):t,l=Object.fromEntries(Object.entries(o).map(([e,t])=>{t.setName(e);let r=t.build(s);return s[tF].push(...t.buildForeignKeys(r,s)),[e,r]})),d=Object.fromEntries(Object.entries(o).map(([e,t])=>(t.setName(e),[e,t.buildExtraConfigColumn(s)]))),u=Object.assign(s,l);return u[r.Table.Symbol.Columns]=l,u[r.Table.Symbol.ExtraConfigColumns]=d,i&&(u[tB.Symbol.ExtraConfigBuilder]=i),Object.assign(u,{enableRLS:()=>(u[tB.Symbol.EnableRLS]=!0,u)})})(e,t,i,void 0)],331465)},985279,e=>{"use strict";var t=e.i(302805),r=e.i(338474),i=e.i(68658);class n{constructor(e,t){this.unique=e,this.name=t}static [r.entityKind]="PgIndexBuilderOn";on(...e){return new a(e.map(e=>{if((0,r.is)(e,t.SQL))return e;let n=new i.IndexedColumn(e.name,!!e.keyAsName,e.columnType,e.indexConfig);return e.indexConfig=JSON.parse(JSON.stringify(e.defaultConfig)),n}),this.unique,!1,this.name)}onOnly(...e){return new a(e.map(e=>{if((0,r.is)(e,t.SQL))return e;let n=new i.IndexedColumn(e.name,!!e.keyAsName,e.columnType,e.indexConfig);return e.indexConfig=e.defaultConfig,n}),this.unique,!0,this.name)}using(e,...n){return new a(n.map(e=>{if((0,r.is)(e,t.SQL))return e;let n=new i.IndexedColumn(e.name,!!e.keyAsName,e.columnType,e.indexConfig);return e.indexConfig=JSON.parse(JSON.stringify(e.defaultConfig)),n}),this.unique,!0,this.name,e)}}class a{static [r.entityKind]="PgIndexBuilder";config;constructor(e,t,r,i,n="btree"){this.config={name:i,columns:e,unique:t,only:r,method:n}}concurrently(){return this.config.concurrently=!0,this}with(e){return this.config.with=e,this}where(e){return this.config.where=e,this}build(e){return new s(this.config,e)}}class s{static [r.entityKind]="PgIndex";config;constructor(e,t){this.config={...e,table:t}}}e.s(["IndexBuilder",0,a,"index",0,function(e){return new n(!1,e)},"uniqueIndex",0,function(e){return new n(!0,e)}])},1822,701331,460405,889888,e=>{"use strict";var t=e.i(331465),r=e.i(792276),i=e.i(373102),n=e.i(51609),a=e.i(566705),s=e.i(985279),o=e.i(482229);let l=(0,t.pgTable)("user",{id:(0,r.text)("id").primaryKey(),name:(0,r.text)("name").notNull(),email:(0,r.text)("email").notNull().unique(),emailVerified:(0,n.boolean)("email_verified").notNull().default(!1),image:(0,r.text)("image"),role:(0,o.userRoleEnum)("role").notNull().default("member"),phoneNumber:(0,r.text)("phone_number").unique(),phoneNumberVerified:(0,n.boolean)("phone_number_verified").notNull().default(!1),twoFactorEnabled:(0,n.boolean)("two_factor_enabled").notNull().default(!1),emailNotifications:(0,n.boolean)("email_notifications").notNull().default(!0),lastLoginAt:(0,i.timestamp)("last_login_at"),createdAt:(0,i.timestamp)("created_at").notNull().defaultNow(),updatedAt:(0,i.timestamp)("updated_at").notNull().defaultNow()},e=>[(0,s.index)("user_role_idx").on(e.role)]),d=(0,t.pgTable)("session",{id:(0,r.text)("id").primaryKey(),expiresAt:(0,i.timestamp)("expires_at").notNull(),token:(0,r.text)("token").notNull().unique(),createdAt:(0,i.timestamp)("created_at").notNull().defaultNow(),updatedAt:(0,i.timestamp)("updated_at").notNull().defaultNow(),ipAddress:(0,r.text)("ip_address"),userAgent:(0,r.text)("user_agent"),userId:(0,r.text)("user_id").notNull().references(()=>l.id,{onDelete:"cascade"})}),u=(0,t.pgTable)("account",{id:(0,r.text)("id").primaryKey(),accountId:(0,r.text)("account_id").notNull(),providerId:(0,r.text)("provider_id").notNull(),userId:(0,r.text)("user_id").notNull().references(()=>l.id,{onDelete:"cascade"}),accessToken:(0,r.text)("access_token"),refreshToken:(0,r.text)("refresh_token"),idToken:(0,r.text)("id_token"),accessTokenExpiresAt:(0,i.timestamp)("access_token_expires_at"),refreshTokenExpiresAt:(0,i.timestamp)("refresh_token_expires_at"),scope:(0,r.text)("scope"),password:(0,r.text)("password"),createdAt:(0,i.timestamp)("created_at").notNull().defaultNow(),updatedAt:(0,i.timestamp)("updated_at").notNull().defaultNow()}),c=(0,t.pgTable)("verification",{id:(0,r.text)("id").primaryKey(),identifier:(0,r.text)("identifier").notNull(),value:(0,r.text)("value").notNull(),expiresAt:(0,i.timestamp)("expires_at").notNull(),createdAt:(0,i.timestamp)("created_at").defaultNow(),updatedAt:(0,i.timestamp)("updated_at").defaultNow()}),p=(0,t.pgTable)("two_factor",{id:(0,r.text)("id").primaryKey(),userId:(0,r.text)("user_id").notNull().references(()=>l.id,{onDelete:"cascade"}),secret:(0,r.text)("secret").notNull(),backupCodes:(0,r.text)("backup_codes").notNull(),verified:(0,n.boolean)("verified").notNull().default(!0),failedVerificationCount:(0,a.integer)("failed_verification_count").default(0),lockedUntil:(0,i.timestamp)("locked_until"),createdAt:(0,i.timestamp)("created_at").notNull().defaultNow(),updatedAt:(0,i.timestamp)("updated_at").notNull().defaultNow()});e.s(["account",0,u,"session",0,d,"twoFactor",0,p,"user",0,l,"verification",0,c],1822);var h=e.i(838200),m=e.i(773597);let y=(0,t.pgTable)("posts",{id:(0,h.uuid)("id").primaryKey().defaultRandom(),authorId:(0,r.text)("author_id").notNull().references(()=>l.id,{onDelete:"cascade"}),title:(0,m.varchar)("title",{length:255}).notNull(),slug:(0,m.varchar)("slug",{length:255}).notNull().unique(),content:(0,r.text)("content").notNull(),excerpt:(0,m.varchar)("excerpt",{length:320}),category:(0,o.postCategoryEnum)("category").notNull().default("general"),tags:(0,r.text)("tags").array(),featuredImage:(0,r.text)("featured_image"),images:(0,r.text)("images").array(),status:(0,o.postStatusEnum)("status").notNull().default("draft"),publishedAt:(0,i.timestamp)("published_at"),views:(0,a.integer)("views").notNull().default(0),metaTitle:(0,r.text)("meta_title"),metaDescription:(0,r.text)("meta_description"),createdAt:(0,i.timestamp)("created_at").notNull().defaultNow(),updatedAt:(0,i.timestamp)("updated_at").notNull().defaultNow()});e.s(["posts",0,y],701331);var f=e.i(279906);let b=(0,t.pgTable)("events",{id:(0,h.uuid)("id").primaryKey().defaultRandom(),organizerId:(0,r.text)("organizer_id").notNull().references(()=>l.id,{onDelete:"cascade"}),title:(0,m.varchar)("title",{length:255}).notNull(),slug:(0,m.varchar)("slug",{length:255}).notNull().unique(),description:(0,r.text)("description").notNull(),shortDescription:(0,m.varchar)("short_description",{length:200}),category:(0,o.eventCategoryEnum)("category").notNull().default("other"),eventType:(0,o.eventTypeEnum)("event_type").notNull().default("offline"),startDate:(0,i.timestamp)("start_date").notNull(),endDate:(0,i.timestamp)("end_date").notNull(),venue:(0,r.text)("venue"),address:(0,r.text)("address"),city:(0,r.text)("city"),country:(0,r.text)("country"),virtualLink:(0,r.text)("virtual_link"),capacity:(0,a.integer)("capacity"),featuredImage:(0,r.text)("featured_image"),images:(0,r.text)("images").array(),status:(0,o.eventStatusEnum)("status").notNull().default("draft"),isFree:(0,n.boolean)("is_free").notNull().default(!0),priceAmount:(0,f.numeric)("price_amount",{precision:10,scale:2}),priceCurrency:(0,m.varchar)("price_currency",{length:10}).default("AED"),tags:(0,r.text)("tags").array(),requirements:(0,r.text)("requirements"),contactEmail:(0,r.text)("contact_email"),contactPhone:(0,r.text)("contact_phone"),metaTitle:(0,r.text)("meta_title"),metaDescription:(0,r.text)("meta_description"),views:(0,a.integer)("views").notNull().default(0),createdAt:(0,i.timestamp)("created_at").notNull().defaultNow(),updatedAt:(0,i.timestamp)("updated_at").notNull().defaultNow()});e.s(["events",0,b],460405);let g=(0,t.pgTable)("gallery_images",{id:(0,h.uuid)("id").primaryKey().defaultRandom(),eventId:(0,h.uuid)("event_id").references(()=>b.id,{onDelete:"set null"}),title:(0,m.varchar)("title",{length:255}).notNull(),caption:(0,r.text)("caption"),url:(0,r.text)("url").notNull(),uploadedBy:(0,r.text)("uploaded_by").references(()=>l.id,{onDelete:"set null"}),isPublished:(0,n.boolean)("is_published").notNull().default(!1),tags:(0,r.text)("tags").array(),takenAt:(0,i.timestamp)("taken_at"),width:(0,a.integer)("width"),height:(0,a.integer)("height"),createdAt:(0,i.timestamp)("created_at").notNull().defaultNow(),updatedAt:(0,i.timestamp)("updated_at").notNull().defaultNow()});e.s(["galleryImages",0,g],889888)},680584,e=>{"use strict";var t=e.i(338474);class r{constructor(e,t){this.name=e,this.value=t}static [t.entityKind]="PgCheckBuilder";brand;build(e){return new i(e,this)}}class i{constructor(e,t){this.table=e,this.name=t.name,this.value=t.value}static [t.entityKind]="PgCheck";name;value}e.s(["CheckBuilder",0,r,"check",0,function(e,t){return new r(e,t)}])},331945,517100,536445,31375,18712,581277,822501,161833,310808,689838,915946,229845,525740,57143,981136,840214,267423,237120,395747,906025,22005,210474,453349,615137,462768,304797,2522,617430,175505,81712,97515,31904,196049,44276,501709,118858,389250,158812,255019,432215,928282,439597,272409,539733,721602,625122,565989,77119,753270,164295,407133,707784,687244,387048,729665,611957,17029,282149,551768,120886,131911,936915,447269,29194,985807,462679,940095,819684,930380,766278,753007,346766,283746,41740,610766,248341,73616,867814,134829,670899,973440,e=>{"use strict";var t=e.i(482229),r=e.i(1822),i=e.i(701331),n=e.i(460405);e.i(889888);var a=e.i(331465),s=e.i(838200),o=e.i(773597),l=e.i(792276),d=e.i(373102),u=e.i(566705),c=e.i(51609),p=e.i(222652),h=e.i(680584),m=e.i(985279),y=e.i(302805);let f=(0,a.pgTable)("professions",{id:(0,s.uuid)("id").primaryKey().defaultRandom(),name:(0,o.varchar)("name",{length:150}).notNull(),description:(0,l.text)("description"),icon:(0,l.text)("icon"),category:(0,t.professionCategoryEnum)("category").notNull(),isActive:(0,c.boolean)("is_active").notNull().default(!0),createdAt:(0,d.timestamp)("created_at").notNull().defaultNow(),deletedAt:(0,d.timestamp)("deleted_at")},e=>[(0,m.uniqueIndex)("professions_name_category_unique").on(e.name,e.category)]);e.s(["professions",0,f],517100);let b=(0,a.pgTable)("members",{id:(0,s.uuid)("id").primaryKey().defaultRandom(),userId:(0,l.text)("user_id").unique().references(()=>r.user.id,{onDelete:"set null"}),membershipId:(0,o.varchar)("membership_id",{length:50}).unique(),name:(0,o.varchar)("name",{length:255}).notNull(),photo:(0,l.text)("photo"),email:(0,o.varchar)("email",{length:255}),phone:(0,o.varchar)("phone",{length:30}),whatsapp:(0,o.varchar)("whatsapp",{length:30}),occupation:(0,l.text)("occupation"),company:(0,l.text)("company"),uaeArea:(0,t.uaeAreaEnum)("uae_area"),keralaDistrict:(0,o.varchar)("kerala_district",{length:50}),membershipType:(0,t.membershipTypeEnum)("membership_type").notNull().default("general"),membershipStatus:(0,t.membershipStatusEnum)("membership_status").notNull().default("active"),joinedYear:(0,u.integer)("joined_year"),bio:(0,l.text)("bio"),bioHtml:(0,l.text)("bio_html"),education:(0,l.text)("education"),experience:(0,l.text)("experience"),videoIntroUrl:(0,l.text)("video_intro_url"),videoIntroDurationSeconds:(0,u.integer)("video_intro_duration_seconds"),videoIntroThumbnailUrl:(0,l.text)("video_intro_thumbnail_url"),socialLinks:(0,p.jsonb)("social_links"),isPubliclyVisible:(0,c.boolean)("is_publicly_visible").notNull().default(!0),showOnDirectory:(0,c.boolean)("show_on_directory").notNull().default(!0),profileVisibility:(0,t.profileVisibilityEnum)("profile_visibility").notNull().default("public"),visibilityRules:(0,p.jsonb)("visibility_rules").$type(),isFeatured:(0,c.boolean)("is_featured").notNull().default(!1),isVerified:(0,c.boolean)("is_verified").notNull().default(!1),careerLevel:(0,t.careerLevelEnum)("career_level"),professionalSummary:(0,l.text)("professional_summary"),lookingFor:(0,l.text)("looking_for"),interestsAreas:(0,l.text)("interests_areas"),profileCompletenessScore:(0,u.integer)("profile_completeness_score").notNull().default(0),photoAltText:(0,l.text)("photo_alt_text"),profileHandle:(0,o.varchar)("profile_handle",{length:20}).unique(),coverImageUrl:(0,l.text)("cover_image_url"),coverImageAttribution:(0,l.text)("cover_image_attribution"),views:(0,u.integer)("views").notNull().default(0),verificationLevel:(0,u.integer)("verification_level").notNull().default(0),professionalRole:(0,t.professionalRoleEnum)("professional_role"),freelanceServiceType:(0,t.freelanceServiceTypeEnum)("freelance_service_type"),professionId:(0,s.uuid)("profession_id").references(()=>f.id,{onDelete:"set null"}),relocationPreference:(0,t.relocationPreferenceEnum)("relocation_preference"),resumeUrl:(0,l.text)("resume_url"),resumeParsedAt:(0,d.timestamp)("resume_parsed_at"),employmentTypesInterested:(0,p.jsonb)("employment_types_interested").$type(),jobCategoriesInterested:(0,p.jsonb)("job_categories_interested").$type(),workArrangementsInterested:(0,p.jsonb)("work_arrangements_interested").$type(),salaryExpectationMin:(0,u.integer)("salary_expectation_min"),salaryExpectationMax:(0,u.integer)("salary_expectation_max"),salaryExpectationFlexible:(0,c.boolean)("salary_expectation_flexible").notNull().default(!1),noticePeriod:(0,t.noticePeriodEnum)("notice_period"),openToWork:(0,c.boolean)("open_to_work").notNull().default(!0),registrationStep:(0,u.integer)("registration_step").notNull().default(1),lastActiveAt:(0,d.timestamp)("last_active_at"),createdAt:(0,d.timestamp)("created_at").notNull().defaultNow(),updatedAt:(0,d.timestamp)("updated_at").notNull().defaultNow()},e=>[(0,h.check)("members_profile_handle_format",y.sql`${e.profileHandle} ~ '^[a-z0-9_]{3,20}$'`),(0,m.index)("members_uae_area_idx").on(e.uaeArea),(0,m.index)("members_career_level_idx").on(e.careerLevel),(0,m.index)("members_directory_visibility_idx").on(e.showOnDirectory,e.isPubliclyVisible,e.profileVisibility)]);e.s(["members",0,b],536445);let g=(0,a.pgTable)("content_blocks",{id:(0,s.uuid)("id").primaryKey().defaultRandom(),section:(0,t.contentSectionEnum)("section").notNull().unique(),title:(0,o.varchar)("title",{length:255}).notNull(),content:(0,l.text)("content").notNull(),isActive:(0,c.boolean)("is_active").notNull().default(!0),metaTitle:(0,l.text)("meta_title"),metaDescription:(0,l.text)("meta_description"),lastModifiedBy:(0,l.text)("last_modified_by").references(()=>r.user.id,{onDelete:"set null"}),createdAt:(0,d.timestamp)("created_at").notNull().defaultNow(),updatedAt:(0,d.timestamp)("updated_at").notNull().defaultNow()});e.s(["contentBlocks",0,g],31375);var v=e.i(279906);let S=(0,a.pgTable)("ads",{id:(0,s.uuid)("id").primaryKey().defaultRandom(),companyName:(0,o.varchar)("company_name",{length:255}).notNull(),campaignTitle:(0,o.varchar)("campaign_title",{length:255}),tagline:(0,l.text)("tagline"),websiteUrl:(0,l.text)("website_url"),logoUrl:(0,l.text)("logo_url"),bannerImageUrl:(0,l.text)("banner_image_url"),adType:(0,t.adTypeEnum)("ad_type").notNull().default("banner_top"),placement:(0,t.adPlacementEnum)("placement").notNull().default("homepage"),adPackage:(0,t.adPackageEnum)("ad_package").notNull().default("bronze"),startDate:(0,d.timestamp)("start_date"),endDate:(0,d.timestamp)("end_date"),priceAed:(0,v.numeric)("price_aed",{precision:10,scale:2}),isPaid:(0,c.boolean)("is_paid").notNull().default(!1),status:(0,t.adStatusEnum)("status").notNull().default("pending"),impressions:(0,u.integer)("impressions").notNull().default(0),clicks:(0,u.integer)("clicks").notNull().default(0),contactName:(0,l.text)("contact_name"),contactEmail:(0,l.text)("contact_email"),contactPhone:(0,l.text)("contact_phone"),notes:(0,l.text)("notes"),handledBy:(0,l.text)("handled_by").references(()=>r.user.id,{onDelete:"set null"}),ownerId:(0,l.text)("owner_id").references(()=>r.user.id,{onDelete:"set null"}),createdAt:(0,d.timestamp)("created_at").notNull().defaultNow(),updatedAt:(0,d.timestamp)("updated_at").notNull().defaultNow()}),E=(0,a.pgTable)("ads_page_content",{id:(0,l.text)("id").primaryKey().default("main"),content:(0,p.jsonb)("content").notNull().default({}),lastModifiedBy:(0,l.text)("last_modified_by").references(()=>r.user.id,{onDelete:"set null"}),updatedAt:(0,d.timestamp)("updated_at").notNull().defaultNow()});e.s(["ads",0,S,"adsPageContent",0,E],18712);var K=e.i(829739);let I=(0,a.pgTable)("business_categories",{id:(0,s.uuid)("id").primaryKey().defaultRandom(),name:(0,o.varchar)("name",{length:150}).notNull(),slug:(0,o.varchar)("slug",{length:160}).notNull().unique(),parentId:(0,s.uuid)("parent_id").references(()=>I.id,{onDelete:"cascade"}),description:(0,l.text)("description"),level:(0,u.integer)("level").notNull(),createdAt:(0,d.timestamp)("created_at").notNull().defaultNow()},e=>[(0,h.check)("business_categories_level_range",y.sql`${e.level} >= 1 AND ${e.level} <= 3`),(0,m.index)("business_categories_parent_id_idx").on(e.parentId),(0,m.index)("business_categories_level_idx").on(e.level)]),w=(0,a.pgTable)("business_registration_drafts",{id:(0,s.uuid)("id").primaryKey().defaultRandom(),ownerId:(0,l.text)("owner_id").notNull().unique().references(()=>r.user.id,{onDelete:"cascade"}),formData:(0,p.jsonb)("form_data").notNull(),updatedAt:(0,d.timestamp)("updated_at").notNull().defaultNow()});e.s(["businessCategories",0,I,"businessRegistrationDrafts",0,w],581277);let k=(0,a.pgTable)("businesses",{id:(0,s.uuid)("id").primaryKey().defaultRandom(),ownerId:(0,l.text)("owner_id").references(()=>r.user.id,{onDelete:"set null"}),name:(0,o.varchar)("name",{length:200}).notNull(),category:(0,t.businessCategoryEnum)("category").notNull().default("other"),businessType:(0,t.businessTypeEnum)("business_type"),categoryId:(0,s.uuid)("category_id").references(()=>I.id,{onDelete:"set null"}),description:(0,l.text)("description"),descriptionHtml:(0,l.text)("description_html"),logoUrl:(0,l.text)("logo_url"),logoAltText:(0,l.text)("logo_alt_text"),phone:(0,o.varchar)("phone",{length:40}),alternatePhone:(0,o.varchar)("alternate_phone",{length:40}),whatsapp:(0,o.varchar)("whatsapp",{length:40}),email:(0,o.varchar)("email",{length:120}),alternateEmail:(0,o.varchar)("alternate_email",{length:120}),wechatId:(0,o.varchar)("wechat_id",{length:100}),website:(0,o.varchar)("website",{length:200}),gmbUrl:(0,o.varchar)("gmb_url",{length:500}),area:(0,o.varchar)("area",{length:120}),address:(0,l.text)("address"),postalAddress:(0,l.text)("postal_address"),latitude:(0,K.doublePrecision)("latitude"),longitude:(0,K.doublePrecision)("longitude"),emirate:(0,o.varchar)("emirate",{length:60}).notNull().default("Abu Dhabi"),isFeatured:(0,c.boolean)("is_featured").notNull().default(!1),status:(0,t.businessStatusEnum)("status").notNull().default("published"),views:(0,u.integer)("views").notNull().default(0),trendingScore:(0,K.doublePrecision)("trending_score").notNull().default(0),verificationStatus:(0,t.businessVerificationStatusEnum)("verification_status").notNull().default("unverified"),verificationNotes:(0,l.text)("verification_notes"),verifiedAt:(0,d.timestamp)("verified_at"),verifiedByAdminId:(0,l.text)("verified_by_admin_id"),napVerifiedAt:(0,d.timestamp)("nap_verified_at"),verificationLevel:(0,t.businessVerificationLevelEnum)("verification_level").notNull().default("unverified"),verificationCheckedAt:(0,d.timestamp)("verification_checked_at"),addressVerifiedAt:(0,d.timestamp)("address_verified_at"),businessHours:(0,l.text)("business_hours"),structuredHours:(0,p.jsonb)("structured_hours").$type(),holidayHours:(0,p.jsonb)("holiday_hours").$type().notNull().default([]),amenities:(0,p.jsonb)("amenities").$type(),coverImageUrl:(0,l.text)("cover_image_url"),coverImageAttribution:(0,l.text)("cover_image_attribution"),videoUrl:(0,l.text)("video_url"),videoTitle:(0,l.text)("video_title"),videoDescription:(0,l.text)("video_description"),videoThumbnailUrl:(0,l.text)("video_thumbnail_url"),reviewBadges:(0,p.jsonb)("review_badges").$type().notNull().default([]),bulkOrderCapable:(0,c.boolean)("bulk_order_capable").notNull().default(!1),bulkOrderMinQuantity:(0,u.integer)("bulk_order_min_quantity"),bulkOrderDiscountTiers:(0,p.jsonb)("bulk_order_discount_tiers").$type().notNull().default([]),supplierTypes:(0,p.jsonb)("supplier_types").$type().notNull().default([]),foundedYear:(0,u.integer)("founded_year"),employeeCount:(0,u.integer)("employee_count"),companyDescription:(0,l.text)("company_description"),companyMission:(0,l.text)("company_mission"),companyVision:(0,l.text)("company_vision"),companyValues:(0,p.jsonb)("company_values").$type().notNull().default([]),aboutHistory:(0,l.text)("about_history"),specializationTags:(0,p.jsonb)("specialization_tags").$type().notNull().default([]),priceTier:(0,t.priceTierEnum)("price_tier"),serviceAreas:(0,p.jsonb)("service_areas").$type().notNull().default([]),serviceRadiusKm:(0,u.integer)("service_radius_km"),legalAgreements:(0,p.jsonb)("legal_agreements").$type(),registrationCompletedAt:(0,d.timestamp)("registration_completed_at"),createdAt:(0,d.timestamp)("created_at").notNull().defaultNow(),updatedAt:(0,d.timestamp)("updated_at").notNull().defaultNow()},e=>[(0,m.index)("businesses_category_idx").on(e.category),(0,m.index)("businesses_area_idx").on(e.area),(0,m.index)("businesses_status_category_idx").on(e.status,e.category),(0,m.index)("businesses_emirate_idx").on(e.emirate),(0,m.index)("businesses_verification_status_idx").on(e.verificationStatus),(0,m.index)("businesses_verification_level_idx").on(e.verificationLevel),(0,m.index)("businesses_trending_score_idx").on(e.trendingScore)]);e.s(["REVIEW_BADGE_TYPE_VALUES",0,["top_rated","most_reviewed","rising_star"],"businesses",0,k],822501);let x=(0,a.pgTable)("jobs",{id:(0,s.uuid)("id").primaryKey().defaultRandom(),posterId:(0,l.text)("poster_id").notNull().references(()=>r.user.id,{onDelete:"cascade"}),title:(0,o.varchar)("title",{length:200}).notNull(),company:(0,o.varchar)("company",{length:200}).notNull(),area:(0,o.varchar)("area",{length:120}).notNull().default("Abu Dhabi"),employmentType:(0,t.jobTypeEnum)("employment_type").notNull().default("full_time"),remoteType:(0,t.jobRemoteEnum)("remote_type").notNull().default("onsite"),industry:(0,o.varchar)("industry",{length:80}),experienceLevel:(0,t.jobExperienceLevelEnum)("experience_level").notNull().default("any"),skills:(0,l.text)("skills").array(),description:(0,l.text)("description").notNull(),descriptionHtml:(0,l.text)("description_html"),salaryMin:(0,u.integer)("salary_min"),salaryMax:(0,u.integer)("salary_max"),salaryCurrency:(0,o.varchar)("salary_currency",{length:10}).notNull().default("AED"),salaryPeriod:(0,t.jobSalaryPeriodEnum)("salary_period").notNull().default("month"),salaryVisible:(0,c.boolean)("salary_visible").notNull().default(!1),applyMethod:(0,t.jobApplyMethodEnum)("apply_method").notNull().default("internal"),applyEmail:(0,o.varchar)("apply_email",{length:255}),applyUrl:(0,l.text)("apply_url"),status:(0,t.jobStatusEnum)("status").notNull().default("published"),views:(0,u.integer)("views").notNull().default(0),expiresAt:(0,d.timestamp)("expires_at"),createdAt:(0,d.timestamp)("created_at").notNull().defaultNow(),updatedAt:(0,d.timestamp)("updated_at").notNull().defaultNow()},e=>[(0,m.index)("jobs_status_created_at_idx").on(e.status,e.createdAt)]);e.s(["jobs",0,x],161833);var _=e.i(364052);let T=(0,a.pgTable)("llh_registrations",{id:(0,s.uuid)("id").primaryKey().defaultRandom(),fullName:(0,o.varchar)("full_name",{length:200}).notNull(),whatsappNumber:(0,o.varchar)("whatsapp_number",{length:20}).notNull(),emiratesIdNumber:(0,o.varchar)("emirates_id_number",{length:20}).notNull(),uaeLocation:(0,o.varchar)("uae_location",{length:120}).notNull(),keralaLocation:(0,o.varchar)("kerala_location",{length:120}).notNull(),status:(0,t.llhStatusEnum)("status").notNull().default("pending"),createdAt:(0,d.timestamp)("created_at").notNull().defaultNow(),updatedAt:(0,d.timestamp)("updated_at").notNull().defaultNow()},e=>[(0,_.unique)("llh_registrations_emirates_id_number_unique").on(e.emiratesIdNumber)]);e.s(["llhRegistrations",0,T],310808);let A=(0,a.pgTable)("classifieds",{id:(0,s.uuid)("id").primaryKey().defaultRandom(),posterId:(0,l.text)("poster_id").notNull().references(()=>r.user.id,{onDelete:"cascade"}),title:(0,o.varchar)("title",{length:200}).notNull(),category:(0,t.classifiedCategoryEnum)("category").notNull().default("other"),price:(0,u.integer)("price"),description:(0,l.text)("description").notNull(),uaeArea:(0,t.uaeAreaEnum)("uae_area").notNull(),condition:(0,t.classifiedConditionEnum)("condition").notNull().default("used"),photoUrls:(0,l.text)("photo_urls").array(),photoAltTexts:(0,l.text)("photo_alt_texts").array(),videoUrl:(0,l.text)("video_url"),contactPhone:(0,o.varchar)("contact_phone",{length:30}).notNull(),status:(0,t.classifiedStatusEnum)("status").notNull().default("active"),needsReview:(0,c.boolean)("needs_review").notNull().default(!1),viewCount:(0,u.integer)("view_count").notNull().default(0),expiresAt:(0,d.timestamp)("expires_at").notNull(),createdAt:(0,d.timestamp)("created_at").notNull().defaultNow(),updatedAt:(0,d.timestamp)("updated_at").notNull().defaultNow()},e=>[(0,m.index)("classifieds_status_idx").on(e.status),(0,m.index)("classifieds_uae_area_idx").on(e.uaeArea),(0,m.index)("classifieds_price_idx").on(e.price),(0,m.index)("classifieds_condition_idx").on(e.condition),(0,m.index)("classifieds_category_idx").on(e.category),(0,m.index)("classifieds_poster_id_idx").on(e.posterId)]);e.s(["classifieds",0,A],689838);let j=(0,a.pgTable)("adm_group_registrations",{id:(0,s.uuid)("id").primaryKey().defaultRandom(),fullName:(0,o.varchar)("full_name",{length:200}).notNull(),whatsappNumber:(0,o.varchar)("whatsapp_number",{length:20}).notNull(),uaeLocation:(0,o.varchar)("uae_location",{length:120}).notNull(),keralaLocation:(0,o.varchar)("kerala_location",{length:120}).notNull(),profession:(0,o.varchar)("profession",{length:150}).notNull(),status:(0,t.llhStatusEnum)("status").notNull().default("pending"),submittedAt:(0,d.timestamp)("submitted_at").notNull().defaultNow()});e.s(["admGroupRegistrations",0,j],915946);let C=(0,a.pgTable)("classified_ratings",{id:(0,s.uuid)("id").primaryKey().defaultRandom(),listingId:(0,s.uuid)("listing_id").notNull().references(()=>A.id,{onDelete:"cascade"}),reviewerId:(0,l.text)("reviewer_id").notNull().references(()=>r.user.id,{onDelete:"cascade"}),rating:(0,u.integer)("rating").notNull(),reviewText:(0,l.text)("review_text"),createdAt:(0,d.timestamp)("created_at").notNull().defaultNow()},e=>[(0,_.unique)("classified_ratings_listing_reviewer_unique").on(e.listingId,e.reviewerId),(0,h.check)("classified_ratings_rating_range",y.sql`${e.rating} >= 1 AND ${e.rating} <= 5`),(0,m.index)("classified_ratings_listing_id_created_at_idx").on(e.listingId,e.createdAt)]);e.s(["classifiedRatings",0,C],229845);let N=(0,a.pgTable)("favorites",{id:(0,s.uuid)("id").primaryKey().defaultRandom(),userId:(0,l.text)("user_id").notNull().references(()=>r.user.id,{onDelete:"cascade"}),classifiedId:(0,s.uuid)("classified_id").notNull().references(()=>A.id,{onDelete:"cascade"}),createdAt:(0,d.timestamp)("created_at").notNull().defaultNow()},e=>[(0,_.unique)("favorites_user_classified_unique").on(e.userId,e.classifiedId)]);e.s(["favorites",0,N],525740);let D=(0,a.pgTable)("saved_searches",{id:(0,s.uuid)("id").primaryKey().defaultRandom(),userId:(0,l.text)("user_id").notNull().references(()=>r.user.id,{onDelete:"cascade"}),title:(0,o.varchar)("title",{length:200}).notNull(),queryFilters:(0,p.jsonb)("query_filters").notNull(),scope:(0,o.varchar)("scope",{length:30}).notNull().default("classifieds"),createdAt:(0,d.timestamp)("created_at").notNull().defaultNow()});e.s(["savedSearches",0,D],57143);let O=(0,a.pgTable)("search_alerts",{id:(0,s.uuid)("id").primaryKey().defaultRandom(),userId:(0,l.text)("user_id").notNull().references(()=>r.user.id,{onDelete:"cascade"}),savedSearchId:(0,s.uuid)("saved_search_id").notNull().references(()=>D.id,{onDelete:"cascade"}),alertFrequency:(0,t.alertFrequencyEnum)("alert_frequency").notNull().default("daily"),lastNotifiedAt:(0,d.timestamp)("last_notified_at").notNull().defaultNow(),isActive:(0,c.boolean)("is_active").notNull().default(!0),createdAt:(0,d.timestamp)("created_at").notNull().defaultNow()},e=>[(0,_.unique)("search_alerts_saved_search_unique").on(e.savedSearchId)]);e.s(["searchAlerts",0,O],981136);let R=(0,a.pgTable)("skills",{id:(0,s.uuid)("id").primaryKey().defaultRandom(),name:(0,o.varchar)("name",{length:100}).notNull(),slug:(0,o.varchar)("slug",{length:100}).notNull().unique(),category:(0,o.varchar)("category",{length:100}),createdAt:(0,d.timestamp)("created_at").notNull().defaultNow()}),P=(0,a.pgTable)("member_skills",{id:(0,s.uuid)("id").primaryKey().defaultRandom(),memberId:(0,s.uuid)("member_id").notNull().references(()=>b.id,{onDelete:"cascade"}),skillId:(0,s.uuid)("skill_id").notNull().references(()=>R.id,{onDelete:"cascade"}),proficiencyLevel:(0,t.skillProficiencyEnum)("proficiency_level"),createdAt:(0,d.timestamp)("created_at").notNull().defaultNow()},e=>[(0,_.unique)("member_skills_member_skill_unique").on(e.memberId,e.skillId)]);e.s(["memberSkills",0,P,"skills",0,R],840214);let M=(0,a.pgTable)("business_documents",{id:(0,s.uuid)("id").primaryKey().defaultRandom(),businessId:(0,s.uuid)("business_id").notNull().references(()=>k.id,{onDelete:"cascade"}),documentType:(0,t.businessDocumentTypeEnum)("document_type").notNull().default("license"),fileUrl:(0,l.text)("file_url").notNull(),ocrExtractedData:(0,p.jsonb)("ocr_extracted_data").$type(),uploadDate:(0,d.timestamp)("upload_date").notNull().defaultNow(),verificationId:(0,o.varchar)("verification_id",{length:30}).unique(),reviewStatus:(0,t.businessDocumentReviewStatusEnum)("review_status").notNull().default("queued"),ownerConfirmed:(0,c.boolean)("owner_confirmed").notNull().default(!1),aiDetectedType:(0,t.businessDocumentTypeEnum)("ai_detected_type"),aiConfidence:(0,K.doublePrecision)("ai_confidence"),reviewedByAdminId:(0,l.text)("reviewed_by_admin_id"),reviewedAt:(0,d.timestamp)("reviewed_at"),reviewNotes:(0,l.text)("review_notes")},e=>[(0,m.index)("business_documents_business_id_idx").on(e.businessId),(0,m.index)("business_documents_review_status_idx").on(e.reviewStatus)]),L=(0,a.pgTable)("licenses",{id:(0,s.uuid)("id").primaryKey().defaultRandom(),businessId:(0,s.uuid)("business_id").notNull().references(()=>k.id,{onDelete:"cascade"}),licenseNumber:(0,o.varchar)("license_number",{length:100}).notNull().unique(),issuer:(0,o.varchar)("issuer",{length:200}),expiryDate:(0,d.timestamp)("expiry_date"),isVerified:(0,c.boolean)("is_verified").notNull().default(!1),createdAt:(0,d.timestamp)("created_at").notNull().defaultNow(),updatedAt:(0,d.timestamp)("updated_at").notNull().defaultNow()});e.s(["businessDocuments",0,M,"licenses",0,L],267423);let q=(0,a.pgTable)("business_locations",{id:(0,s.uuid)("id").primaryKey().defaultRandom(),businessId:(0,s.uuid)("business_id").notNull().references(()=>k.id,{onDelete:"cascade"}),label:(0,o.varchar)("label",{length:120}).notNull(),emirate:(0,o.varchar)("emirate",{length:60}).notNull(),area:(0,o.varchar)("area",{length:120}),address:(0,l.text)("address").notNull(),phone:(0,o.varchar)("phone",{length:40}),whatsapp:(0,o.varchar)("whatsapp",{length:40}),latitude:(0,K.doublePrecision)("latitude"),longitude:(0,K.doublePrecision)("longitude"),createdAt:(0,d.timestamp)("created_at").notNull().defaultNow(),updatedAt:(0,d.timestamp)("updated_at").notNull().defaultNow()},e=>[(0,m.index)("business_locations_business_id_idx").on(e.businessId)]);e.s(["businessLocations",0,q],237120);let J=(0,a.pgTable)("business_owners",{id:(0,s.uuid)("id").primaryKey().defaultRandom(),businessId:(0,s.uuid)("business_id").notNull().unique().references(()=>k.id,{onDelete:"cascade"}),fullName:(0,o.varchar)("full_name",{length:200}),nationality:(0,o.varchar)("nationality",{length:100}),emiratesId:(0,o.varchar)("emirates_id",{length:20}),dateOfBirth:(0,d.timestamp)("date_of_birth"),designation:(0,t.businessOwnerDesignationEnum)("designation").notNull().default("owner"),idDocumentUrl:(0,l.text)("id_document_url"),idOcrExtractedData:(0,p.jsonb)("id_ocr_extracted_data").$type(),idOwnerConfirmed:(0,c.boolean)("id_owner_confirmed").notNull().default(!1),contactPhone:(0,o.varchar)("contact_phone",{length:40}),contactMobile:(0,o.varchar)("contact_mobile",{length:40}),contactEmail:(0,o.varchar)("contact_email",{length:120}),signatureUrl:(0,l.text)("signature_url"),signatureSource:(0,o.varchar)("signature_source",{length:20}),bankName:(0,o.varchar)("bank_name",{length:150}),bankAccountNumberCiphertext:(0,l.text)("bank_account_number_ciphertext"),bankAccountNumberLast4:(0,o.varchar)("bank_account_number_last4",{length:4}),bankAccountHolderName:(0,o.varchar)("bank_account_holder_name",{length:200}),bankIbanCiphertext:(0,l.text)("bank_iban_ciphertext"),bankIbanLast4:(0,o.varchar)("bank_iban_last4",{length:4}),createdAt:(0,d.timestamp)("created_at").notNull().defaultNow(),updatedAt:(0,d.timestamp)("updated_at").notNull().defaultNow()});e.s(["businessOwners",0,J],395747);let V=(0,a.pgTable)("verification_badges",{id:(0,s.uuid)("id").primaryKey().defaultRandom(),userId:(0,l.text)("user_id").references(()=>r.user.id,{onDelete:"cascade"}),businessId:(0,s.uuid)("business_id").references(()=>k.id,{onDelete:"cascade"}),badgeType:(0,t.badgeTypeEnum)("badge_type").notNull(),verifiedAt:(0,d.timestamp)("verified_at").notNull().defaultNow(),verifiedByMethod:(0,t.verifiedByMethodEnum)("verified_by_method").notNull(),expiresAt:(0,d.timestamp)("expires_at")},e=>[(0,h.check)("verification_badges_exactly_one_target",y.sql`((${e.userId} IS NOT NULL)::int + (${e.businessId} IS NOT NULL)::int) = 1`),(0,m.uniqueIndex)("verification_badges_user_badge_unique").on(e.userId,e.badgeType).where(y.sql`${e.userId} IS NOT NULL`),(0,m.uniqueIndex)("verification_badges_business_badge_unique").on(e.businessId,e.badgeType).where(y.sql`${e.businessId} IS NOT NULL`)]);e.s(["verificationBadges",0,V],906025);let F=(0,a.pgTable)("compliance_audits",{id:(0,s.uuid)("id").primaryKey().defaultRandom(),memberId:(0,s.uuid)("member_id").references(()=>b.id,{onDelete:"cascade"}),businessId:(0,s.uuid)("business_id").references(()=>k.id,{onDelete:"cascade"}),complianceCheckType:(0,t.complianceCheckTypeEnum)("compliance_check_type").notNull(),status:(0,t.complianceStatusEnum)("status").notNull(),lastCheckedAt:(0,d.timestamp)("last_checked_at").notNull().defaultNow(),nextCheckAt:(0,d.timestamp)("next_check_at").notNull()},e=>[(0,h.check)("compliance_audits_exactly_one_target",y.sql`((${e.memberId} IS NOT NULL)::int + (${e.businessId} IS NOT NULL)::int) = 1`),(0,m.uniqueIndex)("compliance_audits_member_check_unique").on(e.memberId,e.complianceCheckType).where(y.sql`${e.memberId} IS NOT NULL`),(0,m.uniqueIndex)("compliance_audits_business_check_unique").on(e.businessId,e.complianceCheckType).where(y.sql`${e.businessId} IS NOT NULL`)]),U=(0,a.pgTable)("user_compliance_status",{id:(0,s.uuid)("id").primaryKey().defaultRandom(),userId:(0,l.text)("user_id").notNull().unique().references(()=>r.user.id,{onDelete:"cascade"}),hasAgreedToPrivacyPolicy:(0,c.boolean)("has_agreed_to_privacy_policy").notNull().default(!1),hasAgreedToDataProcessing:(0,c.boolean)("has_agreed_to_data_processing").notNull().default(!1),agreedAt:(0,d.timestamp)("agreed_at")});e.s(["complianceAudits",0,F,"userComplianceStatus",0,U],22005);let B=(0,a.pgTable)("document_vault",{id:(0,s.uuid)("id").primaryKey().defaultRandom(),memberId:(0,s.uuid)("member_id").references(()=>b.id,{onDelete:"cascade"}),businessId:(0,s.uuid)("business_id").references(()=>k.id,{onDelete:"cascade"}),documentType:(0,t.documentVaultTypeEnum)("document_type").notNull(),fileUrl:(0,l.text)("file_url").notNull(),fileHash:(0,l.text)("file_hash").notNull(),encryptionKeyId:(0,l.text)("encryption_key_id").notNull(),uploadedAt:(0,d.timestamp)("uploaded_at").notNull().defaultNow(),expiresAt:(0,d.timestamp)("expires_at"),accessLog:(0,p.jsonb)("access_log").$type().notNull().default([])},e=>[(0,h.check)("document_vault_exactly_one_target",y.sql`((${e.memberId} IS NOT NULL)::int + (${e.businessId} IS NOT NULL)::int) = 1`)]);e.s(["documentVault",0,B],210474);let G=(0,a.pgTable)("social_links",{id:(0,s.uuid)("id").primaryKey().defaultRandom(),memberId:(0,s.uuid)("member_id").references(()=>b.id,{onDelete:"cascade"}),businessId:(0,s.uuid)("business_id").references(()=>k.id,{onDelete:"cascade"}),platform:(0,t.socialPlatformEnum)("platform").notNull(),profileUrl:(0,l.text)("profile_url").notNull(),createdAt:(0,d.timestamp)("created_at").notNull().defaultNow()},e=>[(0,h.check)("social_links_exactly_one_target",y.sql`((${e.memberId} IS NOT NULL)::int + (${e.businessId} IS NOT NULL)::int) = 1`),(0,m.uniqueIndex)("social_links_member_platform_unique").on(e.memberId,e.platform).where(y.sql`${e.memberId} IS NOT NULL`),(0,m.uniqueIndex)("social_links_business_platform_unique").on(e.businessId,e.platform).where(y.sql`${e.businessId} IS NOT NULL`)]);e.s(["socialLinks",0,G],453349);let $=(0,a.pgTable)("user_preferences",{id:(0,s.uuid)("id").primaryKey().defaultRandom(),userId:(0,l.text)("user_id").notNull().unique().references(()=>r.user.id,{onDelete:"cascade"}),locale:(0,t.localeEnum)("locale").notNull().default("en"),createdAt:(0,d.timestamp)("created_at").notNull().defaultNow(),updatedAt:(0,d.timestamp)("updated_at").notNull().defaultNow()});e.s(["userPreferences",0,$],615137);let Y=(0,a.pgTable)("email_campaign_logs",{id:(0,s.uuid)("id").primaryKey().defaultRandom(),userId:(0,l.text)("user_id").notNull().references(()=>r.user.id,{onDelete:"cascade"}),campaignType:(0,t.emailCampaignTypeEnum)("campaign_type").notNull(),sentAt:(0,d.timestamp)("sent_at").notNull().defaultNow(),openedAt:(0,d.timestamp)("opened_at"),clickedAt:(0,d.timestamp)("clicked_at")});e.s(["emailCampaignLogs",0,Y],462768);var z=e.i(10194);let Q=(0,a.pgTable)("seller_performance",{sellerId:(0,l.text)("seller_id").primaryKey().references(()=>r.user.id,{onDelete:"cascade"}),avgRating:(0,z.real)("avg_rating").notNull().default(0),totalRatings:(0,u.integer)("total_ratings").notNull().default(0),completionRate:(0,z.real)("completion_rate").notNull().default(0),totalSales:(0,u.integer)("total_sales").notNull().default(0),repeatBuyerCount:(0,u.integer)("repeat_buyer_count").notNull().default(0),responseTimeHours:(0,z.real)("response_time_hours"),score:(0,z.real)("score").notNull().default(0),isTrusted:(0,c.boolean)("is_trusted").notNull().default(!1),updatedAt:(0,d.timestamp)("updated_at").notNull().defaultNow()});e.s(["sellerPerformance",0,Q],304797);let W=(0,a.pgTable)("price_history",{id:(0,s.uuid)("id").primaryKey().defaultRandom(),classifiedId:(0,s.uuid)("classified_id").notNull().references(()=>A.id,{onDelete:"cascade"}),priceSnapshot:(0,u.integer)("price_snapshot"),recordedAt:(0,d.timestamp)("recorded_at").notNull().defaultNow()});e.s(["priceHistory",0,W],2522);let H=(0,a.pgTable)("conversations",{id:(0,s.uuid)("id").primaryKey().defaultRandom(),listingId:(0,s.uuid)("listing_id").notNull().references(()=>A.id,{onDelete:"cascade"}),buyerId:(0,l.text)("buyer_id").notNull().references(()=>r.user.id,{onDelete:"cascade"}),sellerId:(0,l.text)("seller_id").notNull().references(()=>r.user.id,{onDelete:"cascade"}),createdAt:(0,d.timestamp)("created_at").notNull().defaultNow(),lastMessageAt:(0,d.timestamp)("last_message_at").notNull().defaultNow(),typingUserId:(0,l.text)("typing_user_id").references(()=>r.user.id,{onDelete:"set null"}),typingUntil:(0,d.timestamp)("typing_until")},e=>[(0,_.unique)("conversations_listing_buyer_unique").on(e.listingId,e.buyerId),(0,m.index)("conversations_buyer_id_idx").on(e.buyerId),(0,m.index)("conversations_seller_id_idx").on(e.sellerId)]),Z=(0,a.pgTable)("messages",{id:(0,s.uuid)("id").primaryKey().defaultRandom(),conversationId:(0,s.uuid)("conversation_id").notNull().references(()=>H.id,{onDelete:"cascade"}),senderId:(0,l.text)("sender_id").notNull().references(()=>r.user.id,{onDelete:"cascade"}),receiverId:(0,l.text)("receiver_id").notNull().references(()=>r.user.id,{onDelete:"cascade"}),content:(0,l.text)("content").notNull(),isRead:(0,c.boolean)("is_read").notNull().default(!1),createdAt:(0,d.timestamp)("created_at").notNull().defaultNow()},e=>[(0,m.index)("messages_conversation_id_created_at_idx").on(e.conversationId,e.createdAt),(0,m.index)("messages_receiver_id_is_read_idx").on(e.receiverId,e.isRead)]);e.s(["conversations",0,H,"messages",0,Z],617430);let X=(0,a.pgTable)("transactions",{id:(0,s.uuid)("id").primaryKey().defaultRandom(),listingId:(0,s.uuid)("listing_id").notNull().unique().references(()=>A.id,{onDelete:"cascade"}),buyerId:(0,l.text)("buyer_id").notNull().references(()=>r.user.id,{onDelete:"cascade"}),sellerId:(0,l.text)("seller_id").notNull().references(()=>r.user.id,{onDelete:"cascade"}),status:(0,t.transactionStatusEnum)("status").notNull().default("completed"),completedAt:(0,d.timestamp)("completed_at").notNull().defaultNow(),transactionNotes:(0,l.text)("transaction_notes")});e.s(["transactions",0,X],175505);let ee=(0,a.pgTable)("fraud_flags",{id:(0,s.uuid)("id").primaryKey().defaultRandom(),listingId:(0,s.uuid)("listing_id").notNull().references(()=>A.id,{onDelete:"cascade"}),flagType:(0,t.fraudFlagTypeEnum)("flag_type").notNull(),riskScore:(0,u.integer)("risk_score").notNull(),flaggedAt:(0,d.timestamp)("flagged_at").notNull().defaultNow(),manualReviewNeeded:(0,c.boolean)("manual_review_needed").notNull().default(!1),adminNotes:(0,l.text)("admin_notes")},e=>[(0,_.unique)("fraud_flags_listing_type_unique").on(e.listingId,e.flagType)]),et=(0,a.pgTable)("photo_hashes",{id:(0,s.uuid)("id").primaryKey().defaultRandom(),hash:(0,l.text)("hash").notNull(),listingId:(0,s.uuid)("listing_id").notNull().references(()=>A.id,{onDelete:"cascade"}),createdAt:(0,d.timestamp)("created_at").notNull().defaultNow()},e=>[(0,m.index)("photo_hashes_hash_idx").on(e.hash)]);e.s(["fraudFlags",0,ee,"photoHashes",0,et],81712);let er=(0,a.pgTable)("business_reviews",{id:(0,s.uuid)("id").primaryKey().defaultRandom(),businessId:(0,s.uuid)("business_id").notNull().references(()=>k.id,{onDelete:"cascade"}),reviewerId:(0,l.text)("reviewer_id").notNull().references(()=>r.user.id,{onDelete:"cascade"}),rating:(0,u.integer)("rating").notNull(),reviewText:(0,l.text)("review_text"),reviewTextHtml:(0,l.text)("review_text_html"),ownerReplyText:(0,l.text)("owner_reply_text"),ownerRepliedAt:(0,d.timestamp)("owner_replied_at"),moderationStatus:(0,t.reviewModerationStatusEnum)("moderation_status").notNull().default("pending"),moderationNotes:(0,l.text)("moderation_notes"),flaggedReason:(0,t.reviewFlaggedReasonEnum)("flagged_reason"),reviewedByAdminId:(0,l.text)("reviewed_by_admin_id"),reviewedAt:(0,d.timestamp)("reviewed_at"),riskScore:(0,u.integer)("risk_score").notNull().default(0),isVerifiedBooking:(0,c.boolean)("is_verified_booking").notNull().default(!1),aiAdvisoryNote:(0,l.text)("ai_advisory_note"),createdAt:(0,d.timestamp)("created_at").notNull().defaultNow()},e=>[(0,_.unique)("business_reviews_business_reviewer_unique").on(e.businessId,e.reviewerId),(0,h.check)("business_reviews_rating_range",y.sql`${e.rating} >= 1 AND ${e.rating} <= 5`),(0,m.index)("business_reviews_business_id_moderation_status_idx").on(e.businessId,e.moderationStatus),(0,m.index)("business_reviews_moderation_status_risk_score_idx").on(e.moderationStatus,e.riskScore),(0,m.index)("business_reviews_business_id_status_created_at_idx").on(e.businessId,e.moderationStatus,e.createdAt)]);e.s(["businessReviews",0,er],97515);let ei=(0,a.pgTable)("business_qa",{id:(0,s.uuid)("id").primaryKey().defaultRandom(),businessId:(0,s.uuid)("business_id").notNull().references(()=>k.id,{onDelete:"cascade"}),askedByUserId:(0,l.text)("asked_by_user_id").notNull().references(()=>r.user.id,{onDelete:"cascade"}),question:(0,l.text)("question").notNull(),answerText:(0,l.text)("answer_text"),answeredByUserId:(0,l.text)("answered_by_user_id").references(()=>r.user.id,{onDelete:"set null"}),answeredAt:(0,d.timestamp)("answered_at"),createdAt:(0,d.timestamp)("created_at").notNull().defaultNow()},e=>[(0,m.index)("business_qa_business_id_created_at_idx").on(e.businessId,e.createdAt)]);e.s(["businessQa",0,ei],31904);let en=(0,a.pgTable)("case_studies",{id:(0,s.uuid)("id").primaryKey().defaultRandom(),businessId:(0,s.uuid)("business_id").notNull().references(()=>k.id,{onDelete:"cascade"}),title:(0,o.varchar)("title",{length:255}).notNull(),slug:(0,o.varchar)("slug",{length:255}).notNull().unique(),challengeSection:(0,l.text)("challenge_section").notNull(),solutionSection:(0,l.text)("solution_section").notNull(),resultsSection:(0,l.text)("results_section").notNull(),featuredImageUrl:(0,l.text)("featured_image_url"),galleryPhotos:(0,p.jsonb)("gallery_photos").$type().notNull().default([]),clientName:(0,o.varchar)("client_name",{length:200}),clientIndustry:(0,o.varchar)("client_industry",{length:120}),isPublished:(0,c.boolean)("is_published").notNull().default(!1),createdAt:(0,d.timestamp)("created_at").notNull().defaultNow(),updatedAt:(0,d.timestamp)("updated_at").notNull().defaultNow()},e=>[(0,m.index)("case_studies_business_id_is_published_idx").on(e.businessId,e.isPublished)]);e.s(["caseStudies",0,en],196049);let ea=(0,a.pgTable)("services",{id:(0,s.uuid)("id").primaryKey().defaultRandom(),businessId:(0,s.uuid)("business_id").notNull().references(()=>k.id,{onDelete:"cascade"}),name:(0,o.varchar)("name",{length:200}).notNull(),description:(0,l.text)("description"),price:(0,v.numeric)("price",{precision:10,scale:2}),currency:(0,o.varchar)("currency",{length:10}).notNull().default("AED"),durationMinutes:(0,u.integer)("duration_minutes"),category:(0,o.varchar)("category",{length:120}),isActive:(0,c.boolean)("is_active").notNull().default(!0),inquiryCount:(0,u.integer)("inquiry_count").notNull().default(0),createdAt:(0,d.timestamp)("created_at").notNull().defaultNow(),updatedAt:(0,d.timestamp)("updated_at").notNull().defaultNow()},e=>[(0,m.index)("services_business_id_is_active_idx").on(e.businessId,e.isActive)]),es=(0,a.pgTable)("service_photos",{id:(0,s.uuid)("id").primaryKey().defaultRandom(),serviceId:(0,s.uuid)("service_id").notNull().references(()=>ea.id,{onDelete:"cascade"}),photoUrl:(0,l.text)("photo_url").notNull(),createdAt:(0,d.timestamp)("created_at").notNull().defaultNow()},e=>[(0,m.index)("service_photos_service_id_idx").on(e.serviceId)]);e.s(["servicePhotos",0,es,"services",0,ea],44276);let eo=(0,a.pgTable)("certifications",{id:(0,s.uuid)("id").primaryKey().defaultRandom(),businessId:(0,s.uuid)("business_id").notNull().references(()=>k.id,{onDelete:"cascade"}),name:(0,o.varchar)("name",{length:200}).notNull(),issuer:(0,o.varchar)("issuer",{length:200}),logoUrl:(0,l.text)("logo_url"),expiryDate:(0,d.timestamp)("expiry_date"),certificateCategory:(0,t.certificateCategoryEnum)("certificate_category").notNull().default("other"),displayPriority:(0,u.integer)("display_priority").notNull().default(0),createdAt:(0,d.timestamp)("created_at").notNull().defaultNow()},e=>[(0,m.index)("certifications_business_id_idx").on(e.businessId)]);e.s(["certifications",0,eo],501709);var el=e.i(955994);let ed=(0,a.pgTable)("service_availability",{id:(0,s.uuid)("id").primaryKey().defaultRandom(),serviceId:(0,s.uuid)("service_id").notNull().references(()=>ea.id,{onDelete:"cascade"}),dayOfWeek:(0,u.integer)("day_of_week").notNull(),startTime:(0,el.time)("start_time").notNull(),endTime:(0,el.time)("end_time").notNull(),isAvailable:(0,c.boolean)("is_available").notNull().default(!0),createdAt:(0,d.timestamp)("created_at").notNull().defaultNow(),updatedAt:(0,d.timestamp)("updated_at").notNull().defaultNow()},e=>[(0,_.unique)("service_availability_service_day_unique").on(e.serviceId,e.dayOfWeek),(0,h.check)("service_availability_day_of_week_range",y.sql`${e.dayOfWeek} >= 0 AND ${e.dayOfWeek} <= 6`),(0,h.check)("service_availability_time_order",y.sql`${e.endTime} > ${e.startTime}`),(0,m.index)("service_availability_service_id_idx").on(e.serviceId)]);e.s(["serviceAvailability",0,ed],118858);var eu=e.i(600241);let ec=(0,a.pgTable)("service_bookings",{id:(0,s.uuid)("id").primaryKey().defaultRandom(),serviceId:(0,s.uuid)("service_id").notNull().references(()=>ea.id,{onDelete:"cascade"}),memberId:(0,s.uuid)("member_id").notNull().references(()=>b.id,{onDelete:"cascade"}),bookingDate:(0,eu.date)("booking_date",{mode:"string"}).notNull(),startTime:(0,el.time)("start_time").notNull(),endTime:(0,el.time)("end_time").notNull(),status:(0,t.serviceBookingStatusEnum)("status").notNull().default("pending"),customerNotes:(0,l.text)("customer_notes"),appointmentNotes:(0,l.text)("appointment_notes"),reminder24hSent:(0,c.boolean)("reminder_24h_sent").notNull().default(!1),reminder1hSent:(0,c.boolean)("reminder_1h_sent").notNull().default(!1),bookingConfirmationNumber:(0,o.varchar)("booking_confirmation_number",{length:20}).notNull().unique(),createdAt:(0,d.timestamp)("created_at").notNull().defaultNow()},e=>[(0,m.uniqueIndex)("service_bookings_service_date_time_unique").on(e.serviceId,e.bookingDate,e.startTime).where(y.sql`${e.status} != 'cancelled'`),(0,m.index)("service_bookings_service_id_booking_date_idx").on(e.serviceId,e.bookingDate),(0,m.index)("service_bookings_member_id_idx").on(e.memberId)]);e.s(["serviceBookings",0,ec],389250);let ep=(0,a.pgTable)("product_categories",{id:(0,s.uuid)("id").primaryKey().defaultRandom(),name:(0,o.varchar)("name",{length:150}).notNull(),slug:(0,o.varchar)("slug",{length:160}).notNull().unique(),parentId:(0,s.uuid)("parent_id").references(()=>ep.id,{onDelete:"cascade"}),description:(0,l.text)("description"),iconUrl:(0,l.text)("icon_url"),level:(0,u.integer)("level").notNull(),createdAt:(0,d.timestamp)("created_at").notNull().defaultNow()},e=>[(0,h.check)("product_categories_level_range",y.sql`${e.level} >= 1 AND ${e.level} <= 3`),(0,m.index)("product_categories_parent_id_idx").on(e.parentId),(0,m.index)("product_categories_level_idx").on(e.level)]);e.s(["productCategories",0,ep],158812);let eh=(0,a.pgTable)("products",{id:(0,s.uuid)("id").primaryKey().defaultRandom(),businessId:(0,s.uuid)("business_id").notNull().references(()=>k.id,{onDelete:"cascade"}),name:(0,o.varchar)("name",{length:200}).notNull(),sku:(0,o.varchar)("sku",{length:100}),description:(0,l.text)("description"),category:(0,o.varchar)("category",{length:120}),categoryId:(0,s.uuid)("category_id").references(()=>ep.id,{onDelete:"set null"}),unitPrice:(0,v.numeric)("unit_price",{precision:10,scale:2}).notNull(),currency:(0,o.varchar)("currency",{length:10}).notNull().default("AED"),minOrderQuantity:(0,u.integer)("min_order_quantity").notNull().default(1),moqUnit:(0,t.moqUnitEnum)("moq_unit").notNull().default("pieces"),leadTimeDays:(0,u.integer)("lead_time_days"),productPhotos:(0,p.jsonb)("product_photos").$type().notNull().default([]),isActive:(0,c.boolean)("is_active").notNull().default(!0),createdAt:(0,d.timestamp)("created_at").notNull().defaultNow(),updatedAt:(0,d.timestamp)("updated_at").notNull().defaultNow()},e=>[(0,m.index)("products_business_id_is_active_idx").on(e.businessId,e.isActive),(0,m.index)("products_category_id_is_active_idx").on(e.categoryId,e.isActive)]);e.s(["products",0,eh],255019);let em=(0,a.pgTable)("quote_requests",{id:(0,s.uuid)("id").primaryKey().defaultRandom(),productId:(0,s.uuid)("product_id").notNull().references(()=>eh.id,{onDelete:"cascade"}),buyerMemberId:(0,s.uuid)("buyer_member_id").notNull().references(()=>b.id,{onDelete:"cascade"}),quantity:(0,u.integer)("quantity").notNull(),urgency:(0,t.quoteUrgencyEnum)("urgency").notNull().default("standard"),notes:(0,l.text)("notes"),createdAt:(0,d.timestamp)("created_at").notNull().defaultNow()},e=>[(0,m.index)("quote_requests_product_id_idx").on(e.productId),(0,m.index)("quote_requests_buyer_member_id_idx").on(e.buyerMemberId)]);e.s(["quoteRequests",0,em],432215);let ey=(0,a.pgTable)("quotes",{id:(0,s.uuid)("id").primaryKey().defaultRandom(),quoteRequestId:(0,s.uuid)("quote_request_id").notNull().references(()=>em.id,{onDelete:"cascade"}),supplierId:(0,s.uuid)("supplier_id").notNull().references(()=>k.id,{onDelete:"cascade"}),unitPrice:(0,v.numeric)("unit_price",{precision:10,scale:2}).notNull(),totalPrice:(0,v.numeric)("total_price",{precision:12,scale:2}).notNull(),validityDays:(0,u.integer)("validity_days").notNull(),paymentTerms:(0,o.varchar)("payment_terms",{length:200}),deliveryTimeDays:(0,u.integer)("delivery_time_days"),isAccepted:(0,c.boolean)("is_accepted").notNull().default(!1),createdAt:(0,d.timestamp)("created_at").notNull().defaultNow()},e=>[(0,m.index)("quotes_quote_request_id_idx").on(e.quoteRequestId),(0,m.index)("quotes_supplier_id_idx").on(e.supplierId)]);e.s(["quotes",0,ey],928282);let ef=(0,a.pgTable)("search_query_log",{id:(0,s.uuid)("id").primaryKey().defaultRandom(),categoryId:(0,s.uuid)("category_id").references(()=>ep.id,{onDelete:"set null"}),emirate:(0,o.varchar)("emirate",{length:60}),searchQuery:(0,l.text)("search_query"),resultCount:(0,u.integer)("result_count").notNull(),createdAt:(0,d.timestamp)("created_at").notNull().defaultNow()},e=>[(0,m.index)("search_query_log_category_emirate_idx").on(e.categoryId,e.emirate)]);e.s(["searchQueryLog",0,ef],439597);let eb=(0,a.pgTable)("web_vitals_log",{id:(0,s.uuid)("id").primaryKey().defaultRandom(),name:(0,o.varchar)("name",{length:20}).notNull(),value:(0,K.doublePrecision)("value").notNull(),rating:(0,o.varchar)("rating",{length:20}),path:(0,l.text)("path"),createdAt:(0,d.timestamp)("created_at").notNull().defaultNow()},e=>[(0,m.index)("web_vitals_log_name_created_at_idx").on(e.name,e.createdAt)]);e.s(["webVitalsLog",0,eb],272409);let eg=(0,a.pgTable)("industries",{id:(0,s.uuid)("id").primaryKey().defaultRandom(),slug:(0,o.varchar)("slug",{length:160}).notNull().unique(),name:(0,o.varchar)("name",{length:150}).notNull(),description:(0,l.text)("description"),heroImageUrl:(0,l.text)("hero_image_url"),businessCategories:(0,p.jsonb)("business_categories").$type().notNull().default([]),productCategorySlugs:(0,p.jsonb)("product_category_slugs").$type().notNull().default([]),supplierTypes:(0,p.jsonb)("supplier_types").$type().notNull().default([]),displayOrder:(0,u.integer)("display_order").notNull().default(0),createdAt:(0,d.timestamp)("created_at").notNull().defaultNow()});e.s(["industries",0,eg],539733);let ev=(0,a.pgTable)("inquiries",{id:(0,s.uuid)("id").primaryKey().defaultRandom(),businessId:(0,s.uuid)("business_id").notNull().references(()=>k.id,{onDelete:"cascade"}),productId:(0,s.uuid)("product_id").references(()=>eh.id,{onDelete:"set null"}),memberId:(0,s.uuid)("member_id").references(()=>b.id,{onDelete:"set null"}),name:(0,o.varchar)("name",{length:200}).notNull(),email:(0,o.varchar)("email",{length:120}).notNull(),phone:(0,o.varchar)("phone",{length:40}).notNull(),company:(0,o.varchar)("company",{length:200}),message:(0,l.text)("message").notNull(),source:(0,t.inquirySourceEnum)("source").notNull().default("business_page"),outcome:(0,t.inquiryOutcomeEnum)("outcome").notNull().default("pending"),createdAt:(0,d.timestamp)("created_at").notNull().defaultNow()},e=>[(0,m.index)("inquiries_business_id_created_at_idx").on(e.businessId,e.createdAt),(0,m.index)("inquiries_product_id_idx").on(e.productId)]);e.s(["inquiries",0,ev],721602);let eS=(0,a.pgTable)("featured_businesses",{id:(0,s.uuid)("id").primaryKey().defaultRandom(),businessId:(0,s.uuid)("business_id").notNull().references(()=>k.id,{onDelete:"cascade"}),featuredType:(0,t.featuredTypeEnum)("featured_type").notNull(),categoryId:(0,s.uuid)("category_id").references(()=>ep.id,{onDelete:"cascade"}),startDate:(0,d.timestamp)("start_date").notNull(),endDate:(0,d.timestamp)("end_date").notNull(),isActive:(0,c.boolean)("is_active").notNull().default(!0),createdAt:(0,d.timestamp)("created_at").notNull().defaultNow()},e=>[(0,m.index)("featured_businesses_type_active_idx").on(e.featuredType,e.isActive),(0,m.index)("featured_businesses_category_id_idx").on(e.categoryId),(0,m.index)("featured_businesses_business_id_idx").on(e.businessId)]);e.s(["featuredBusinesses",0,eS],625122);let eE=(0,a.pgTable)("business_google_profile",{id:(0,s.uuid)("id").primaryKey().defaultRandom(),businessId:(0,s.uuid)("business_id").notNull().references(()=>k.id,{onDelete:"cascade"}),gmbLocationId:(0,l.text)("gmb_location_id"),accessTokenCiphertext:(0,l.text)("access_token_ciphertext"),refreshTokenCiphertext:(0,l.text)("refresh_token_ciphertext"),encryptionKeyId:(0,l.text)("encryption_key_id"),tokenExpiresAt:(0,d.timestamp)("token_expires_at"),connectedAt:(0,d.timestamp)("connected_at"),lastSyncedAt:(0,d.timestamp)("last_synced_at"),syncStatus:(0,t.gmbSyncStatusEnum)("sync_status").notNull().default("not_connected"),lastSyncError:(0,l.text)("last_sync_error"),createdAt:(0,d.timestamp)("created_at").notNull().defaultNow(),updatedAt:(0,d.timestamp)("updated_at").notNull().defaultNow()},e=>[(0,_.unique)("business_google_profile_business_id_unique").on(e.businessId)]);e.s(["businessGoogleProfile",0,eE],565989);let eK=(0,a.pgTable)("profile_ai_suggestions",{id:(0,s.uuid)("id").primaryKey().defaultRandom(),memberId:(0,s.uuid)("member_id").notNull().unique().references(()=>b.id,{onDelete:"cascade"}),suggestions:(0,p.jsonb)("suggestions").$type().notNull().default([]),model:(0,o.varchar)("model",{length:100}),generatedAt:(0,d.timestamp)("generated_at"),createdAt:(0,d.timestamp)("created_at").notNull().defaultNow(),updatedAt:(0,d.timestamp)("updated_at").notNull().defaultNow()});e.s(["profileAiSuggestions",0,eK],77119);let eI=(0,a.pgTable)("profile_strength_log",{id:(0,s.uuid)("id").primaryKey().defaultRandom(),memberId:(0,s.uuid)("member_id").notNull().references(()=>b.id,{onDelete:"cascade"}),score:(0,u.integer)("score").notNull(),breakdown:(0,p.jsonb)("breakdown").$type().notNull(),createdAt:(0,d.timestamp)("created_at").notNull().defaultNow()},e=>[(0,m.index)("profile_strength_log_member_created_idx").on(e.memberId,e.createdAt)]);e.s(["profileStrengthLog",0,eI],753270);let ew=(0,a.pgTable)("member_view_log",{id:(0,s.uuid)("id").primaryKey().defaultRandom(),memberId:(0,s.uuid)("member_id").notNull().references(()=>b.id,{onDelete:"cascade"}),viewedAt:(0,d.timestamp)("viewed_at").notNull().defaultNow()},e=>[(0,m.index)("member_view_log_member_viewed_idx").on(e.memberId,e.viewedAt)]);e.s(["memberViewLog",0,ew],164295);let ek=(0,a.pgTable)("job_application_clicks",{id:(0,s.uuid)("id").primaryKey().defaultRandom(),memberId:(0,s.uuid)("member_id").notNull().references(()=>b.id,{onDelete:"cascade"}),jobId:(0,s.uuid)("job_id").notNull().references(()=>x.id,{onDelete:"cascade"}),clickedAt:(0,d.timestamp)("clicked_at").notNull().defaultNow()},e=>[(0,m.index)("job_application_clicks_member_clicked_idx").on(e.memberId,e.clickedAt)]);e.s(["jobApplicationClicks",0,ek],407133);let ex=(0,a.pgTable)("profile_engagement_metrics",{id:(0,s.uuid)("id").primaryKey().defaultRandom(),memberId:(0,s.uuid)("member_id").notNull().unique().references(()=>b.id,{onDelete:"cascade"}),profileViews30d:(0,u.integer)("profile_views_30d").notNull().default(0),conversationsStarted:(0,u.integer)("conversations_started").notNull().default(0),jobsApplied:(0,u.integer)("jobs_applied").notNull().default(0),classifiedsViews:(0,u.integer)("classifieds_views").notNull().default(0),lastLogin:(0,d.timestamp)("last_login"),engagementScore:(0,u.integer)("engagement_score").notNull().default(0),churnRisk:(0,t.churnRiskEnum)("churn_risk").notNull().default("low"),updatedAt:(0,d.timestamp)("updated_at").notNull().defaultNow()});e.s(["profileEngagementMetrics",0,ex],707784);let e_=(0,a.pgTable)("personality_profiles",{id:(0,s.uuid)("id").primaryKey().defaultRandom(),memberId:(0,s.uuid)("member_id").notNull().unique().references(()=>b.id,{onDelete:"cascade"}),workStyle:(0,t.workStyleEnum)("work_style").notNull(),communicationStyle:(0,t.communicationStyleEnum)("communication_style").notNull(),values:(0,p.jsonb)("values").$type().notNull(),strengths:(0,p.jsonb)("strengths").$type().notNull(),quizAnswers:(0,p.jsonb)("quiz_answers").$type().notNull(),completedAt:(0,d.timestamp)("completed_at").notNull().defaultNow(),createdAt:(0,d.timestamp)("created_at").notNull().defaultNow(),updatedAt:(0,d.timestamp)("updated_at").notNull().defaultNow()});e.s(["personalityProfiles",0,e_],687244);let eT=(0,a.pgTable)("career_timeline",{id:(0,s.uuid)("id").primaryKey().defaultRandom(),memberId:(0,s.uuid)("member_id").notNull().references(()=>b.id,{onDelete:"cascade"}),title:(0,o.varchar)("title",{length:200}).notNull(),company:(0,o.varchar)("company",{length:200}),location:(0,o.varchar)("location",{length:200}),startDate:(0,eu.date)("start_date").notNull(),endDate:(0,eu.date)("end_date"),isCurrent:(0,c.boolean)("is_current").notNull().default(!1),description:(0,l.text)("description"),type:(0,t.timelineEntryTypeEnum)("type").notNull(),createdAt:(0,d.timestamp)("created_at").notNull().defaultNow(),updatedAt:(0,d.timestamp)("updated_at").notNull().defaultNow()},e=>[(0,h.check)("career_timeline_end_date_required",y.sql`${e.isCurrent} = true OR ${e.endDate} IS NOT NULL`),(0,h.check)("career_timeline_end_date_after_start",y.sql`${e.endDate} IS NULL OR ${e.endDate} >= ${e.startDate}`),(0,m.index)("career_timeline_member_id_start_date_idx").on(e.memberId,e.startDate)]);e.s(["careerTimeline",0,eT],387048);let eA=(0,a.pgTable)("badges",{id:(0,s.uuid)("id").primaryKey().defaultRandom(),name:(0,o.varchar)("name",{length:100}).notNull().unique(),description:(0,l.text)("description").notNull(),icon:(0,o.varchar)("icon",{length:50}).notNull(),category:(0,t.badgeCategoryEnum)("category").notNull(),tier:(0,t.badgeTierEnum)("tier").notNull(),criteria:(0,p.jsonb)("criteria").$type().notNull(),createdAt:(0,d.timestamp)("created_at").notNull().defaultNow()}),ej=(0,a.pgTable)("member_badges",{id:(0,s.uuid)("id").primaryKey().defaultRandom(),memberId:(0,s.uuid)("member_id").notNull().references(()=>b.id,{onDelete:"cascade"}),badgeId:(0,s.uuid)("badge_id").notNull().references(()=>eA.id,{onDelete:"cascade"}),earnedAt:(0,d.timestamp)("earned_at").notNull().defaultNow(),metadata:(0,p.jsonb)("metadata")},e=>[(0,_.unique)("member_badges_member_badge_unique").on(e.memberId,e.badgeId),(0,m.index)("member_badges_member_id_idx").on(e.memberId)]);e.s(["badges",0,eA,"memberBadges",0,ej],729665);let eC=(0,a.pgTable)("profile_embeddings",{id:(0,s.uuid)("id").primaryKey().defaultRandom(),memberId:(0,s.uuid)("member_id").notNull().unique().references(()=>b.id,{onDelete:"cascade"}),embeddingVector:(0,l.text)("embedding_vector").notNull(),embeddingSource:(0,o.varchar)("embedding_source",{length:20}).notNull().default("tfidf"),updatedAt:(0,d.timestamp)("updated_at").notNull().defaultNow()});e.s(["profileEmbeddings",0,eC],611957);let eN=(0,a.pgTable)("recommendations",{id:(0,s.uuid)("id").primaryKey().defaultRandom(),memberId:(0,s.uuid)("member_id").notNull().references(()=>b.id,{onDelete:"cascade"}),type:(0,t.recommendationTypeEnum)("type").notNull(),targetId:(0,o.varchar)("target_id",{length:255}).notNull(),score:(0,v.numeric)("score",{precision:5,scale:2}).notNull(),reason:(0,l.text)("reason"),seen:(0,c.boolean)("seen").notNull().default(!1),dismissed:(0,c.boolean)("dismissed").notNull().default(!1),createdAt:(0,d.timestamp)("created_at").notNull().defaultNow()},e=>[(0,_.unique)("recommendations_member_type_target_unique").on(e.memberId,e.type,e.targetId),(0,m.index)("recommendations_member_id_idx").on(e.memberId)]);e.s(["recommendations",0,eN],17029);let eD=(0,a.pgTable)("feed_items",{id:(0,s.uuid)("id").primaryKey().defaultRandom(),memberId:(0,s.uuid)("member_id").notNull().references(()=>b.id,{onDelete:"cascade"}),itemType:(0,t.feedItemTypeEnum)("item_type").notNull(),itemId:(0,o.varchar)("item_id",{length:255}).notNull(),relevanceScore:(0,v.numeric)("relevance_score",{precision:5,scale:2}).notNull(),reason:(0,o.varchar)("reason",{length:500}),createdAt:(0,d.timestamp)("created_at").notNull().defaultNow(),seenAt:(0,d.timestamp)("seen_at")},e=>[(0,_.unique)("feed_items_member_type_item_unique").on(e.memberId,e.itemType,e.itemId),(0,m.index)("feed_items_member_id_idx").on(e.memberId)]);e.s(["feedItems",0,eD],282149);let eO=(0,a.pgTable)("career_suggestions",{id:(0,s.uuid)("id").primaryKey().defaultRandom(),memberId:(0,s.uuid)("member_id").notNull().unique().references(()=>b.id,{onDelete:"cascade"}),currentRole:(0,o.varchar)("current_role",{length:255}),suggestedRoles:(0,p.jsonb)("suggested_roles").$type().notNull().default([]),skillGaps:(0,p.jsonb)("skill_gaps").$type().notNull().default([]),actionPlan:(0,l.text)("action_plan"),generatedAt:(0,d.timestamp)("generated_at"),createdAt:(0,d.timestamp)("created_at").notNull().defaultNow(),updatedAt:(0,d.timestamp)("updated_at").notNull().defaultNow()});e.s(["careerSuggestions",0,eO],551768);let eR=(0,a.pgTable)("verification_requests",{id:(0,s.uuid)("id").primaryKey().defaultRandom(),memberId:(0,s.uuid)("member_id").notNull().references(()=>b.id,{onDelete:"cascade"}),verificationType:(0,t.identityVerificationTypeEnum)("verification_type").notNull(),status:(0,t.identityVerificationStatusEnum)("status").notNull().default("pending"),documentUrl:(0,l.text)("document_url"),adminNotes:(0,l.text)("admin_notes"),reviewedBy:(0,l.text)("reviewed_by").references(()=>r.user.id,{onDelete:"set null"}),reviewedAt:(0,d.timestamp)("reviewed_at"),createdAt:(0,d.timestamp)("created_at").notNull().defaultNow(),expiresAt:(0,d.timestamp)("expires_at")},e=>[(0,m.index)("verification_requests_member_id_idx").on(e.memberId),(0,m.index)("verification_requests_status_idx").on(e.status),(0,m.index)("verification_requests_created_at_idx").on(e.createdAt),(0,m.index)("verification_requests_expires_at_idx").on(e.expiresAt)]);e.s(["verificationRequests",0,eR],120886);let eP=(0,a.pgTable)("profile_imports",{id:(0,s.uuid)("id").primaryKey().defaultRandom(),memberId:(0,s.uuid)("member_id").notNull().references(()=>b.id,{onDelete:"cascade"}),platform:(0,o.varchar)("platform",{length:50}).notNull(),importUrl:(0,l.text)("import_url").notNull(),importedData:(0,p.jsonb)("imported_data").$type(),status:(0,t.profileImportStatusEnum)("status").notNull().default("pending"),createdAt:(0,d.timestamp)("created_at").notNull().defaultNow()},e=>[(0,_.unique)("profile_imports_member_platform_unique").on(e.memberId,e.platform),(0,m.index)("profile_imports_member_id_idx").on(e.memberId),(0,m.index)("profile_imports_created_at_idx").on(e.createdAt)]);e.s(["profileImports",0,eP],131911);let eM=(0,a.pgTable)("reference_requests",{id:(0,s.uuid)("id").primaryKey().defaultRandom(),memberId:(0,s.uuid)("member_id").notNull().references(()=>b.id,{onDelete:"cascade"}),refereeEmail:(0,o.varchar)("referee_email",{length:255}).notNull(),refereeName:(0,o.varchar)("referee_name",{length:255}),status:(0,t.referenceRequestStatusEnum)("status").notNull().default("pending"),token:(0,o.varchar)("token",{length:255}).notNull().unique(),submittedBy:(0,s.uuid)("submitted_by").references(()=>b.id,{onDelete:"set null"}),submittedAt:(0,d.timestamp)("submitted_at"),referenceText:(0,l.text)("reference_text"),rating:(0,v.numeric)("rating",{precision:2,scale:1}),createdAt:(0,d.timestamp)("created_at").notNull().defaultNow(),expiresAt:(0,d.timestamp)("expires_at").notNull().default(y.sql`(now() + interval '30 days')`)},e=>[(0,_.unique)("reference_requests_member_referee_unique").on(e.memberId,e.refereeEmail),(0,m.index)("reference_requests_member_id_idx").on(e.memberId),(0,m.index)("reference_requests_status_idx").on(e.status),(0,m.index)("reference_requests_expires_at_idx").on(e.expiresAt),(0,h.check)("reference_requests_rating_range",y.sql`${e.rating} is null or (${e.rating} >= 1 and ${e.rating} <= 5)`)]);e.s(["THIRTY_DAYS_MS",0,2592e6,"referenceRequests",0,eM],936915);let eL=(0,a.pgTable)("profile_trust_scores",{id:(0,s.uuid)("id").primaryKey().defaultRandom(),memberId:(0,s.uuid)("member_id").notNull().unique().references(()=>b.id,{onDelete:"cascade"}),baseScore:(0,u.integer)("base_score").notNull().default(0),verificationLevelBonus:(0,u.integer)("verification_level_bonus").notNull().default(0),endorsementBonus:(0,u.integer)("endorsement_bonus").notNull().default(0),referenceBonus:(0,u.integer)("reference_bonus").notNull().default(0),activityBonus:(0,u.integer)("activity_bonus").notNull().default(0),engagementBonus:(0,u.integer)("engagement_bonus").notNull().default(0),finalScore:(0,u.integer)("final_score").notNull().default(0),tier:(0,t.trustTierEnum)("tier").notNull().default("Newcomer"),lastUpdated:(0,d.timestamp)("last_updated").notNull().defaultNow()},e=>[(0,m.index)("profile_trust_scores_last_updated_idx").on(e.lastUpdated),(0,m.index)("profile_trust_scores_final_score_idx").on(e.finalScore)]);e.s(["profileTrustScores",0,eL],447269);let eq=(0,a.pgTable)("profile_views",{id:(0,s.uuid)("id").primaryKey().defaultRandom(),viewerMemberId:(0,s.uuid)("viewer_member_id").references(()=>b.id,{onDelete:"set null"}),viewedMemberId:(0,s.uuid)("viewed_member_id").notNull().references(()=>b.id,{onDelete:"cascade"}),viewedAt:(0,d.timestamp)("viewed_at").notNull().defaultNow(),viewerName:(0,o.varchar)("viewer_name",{length:255}),viewerOccupation:(0,o.varchar)("viewer_occupation",{length:255}),viewerPhotoUrl:(0,l.text)("viewer_photo_url"),viewerVerificationLevel:(0,u.integer)("viewer_verification_level")},e=>[(0,m.index)("profile_views_viewer_member_id_idx").on(e.viewerMemberId),(0,m.index)("profile_views_viewed_member_id_idx").on(e.viewedMemberId),(0,m.index)("profile_views_viewed_at_idx").on(e.viewedAt),(0,m.index)("profile_views_viewed_member_viewed_at_idx").on(e.viewedMemberId,e.viewedAt)]);e.s(["profileViews",0,eq],29194);let eJ=(0,a.pgTable)("skill_endorsements",{id:(0,s.uuid)("id").primaryKey().defaultRandom(),endorserMemberId:(0,s.uuid)("endorser_member_id").notNull().references(()=>b.id,{onDelete:"cascade"}),endorsedMemberId:(0,s.uuid)("endorsed_member_id").notNull().references(()=>b.id,{onDelete:"cascade"}),skill:(0,o.varchar)("skill",{length:255}).notNull(),createdAt:(0,d.timestamp)("created_at").notNull().defaultNow(),deletedAt:(0,d.timestamp)("deleted_at")},e=>[(0,m.uniqueIndex)("skill_endorsements_endorser_endorsed_skill_unique").on(e.endorserMemberId,e.endorsedMemberId,e.skill).where(y.sql`${e.deletedAt} IS NULL`),(0,h.check)("skill_endorsements_no_self_endorse",y.sql`${e.endorserMemberId} != ${e.endorsedMemberId}`),(0,m.index)("skill_endorsements_endorsed_member_created_idx").on(e.endorsedMemberId,e.createdAt),(0,m.index)("skill_endorsements_endorser_member_id_idx").on(e.endorserMemberId)]);e.s(["skillEndorsements",0,eJ],985807);let eV=(0,a.pgTable)("achievement_milestones",{id:(0,s.uuid)("id").primaryKey().defaultRandom(),memberId:(0,s.uuid)("member_id").notNull().references(()=>b.id,{onDelete:"cascade"}),type:(0,t.achievementTypeEnum)("type").notNull(),title:(0,o.varchar)("title",{length:255}).notNull(),description:(0,l.text)("description"),icon:(0,o.varchar)("icon",{length:50}),achievementDate:(0,d.timestamp)("achievement_date").notNull(),isFeatured:(0,c.boolean)("is_featured").notNull().default(!1),createdAt:(0,d.timestamp)("created_at").notNull().defaultNow()},e=>[(0,_.unique)("achievement_milestones_member_type_unique").on(e.memberId,e.type),(0,m.index)("achievement_milestones_member_id_idx").on(e.memberId),(0,m.index)("achievement_milestones_created_at_idx").on(e.createdAt),(0,m.index)("achievement_milestones_is_featured_idx").on(e.isFeatured)]);e.s(["achievementMilestones",0,eV],462679);let eF=(0,a.pgTable)("notification_preferences",{id:(0,s.uuid)("id").primaryKey().defaultRandom(),memberId:(0,s.uuid)("member_id").notNull().unique().references(()=>b.id,{onDelete:"cascade"}),endorsement:(0,c.boolean)("endorsement").notNull().default(!0),profileView:(0,c.boolean)("profile_view").notNull().default(!0),recommendation:(0,c.boolean)("recommendation").notNull().default(!1),message:(0,c.boolean)("message").notNull().default(!0),jobMatch:(0,c.boolean)("job_match").notNull().default(!0),event:(0,c.boolean)("event").notNull().default(!0),achievement:(0,c.boolean)("achievement").notNull().default(!0),review:(0,c.boolean)("review").notNull().default(!0),dailyDigest:(0,c.boolean)("daily_digest").notNull().default(!1),weeklyDigest:(0,c.boolean)("weekly_digest").notNull().default(!1),quietHoursStart:(0,el.time)("quiet_hours_start"),quietHoursEnd:(0,el.time)("quiet_hours_end"),timezone:(0,o.varchar)("timezone",{length:50}).notNull().default("Asia/Dubai"),updatedAt:(0,d.timestamp)("updated_at").notNull().defaultNow()}),eU=(0,a.pgTable)("notifications",{id:(0,s.uuid)("id").primaryKey().defaultRandom(),memberId:(0,s.uuid)("member_id").notNull().references(()=>b.id,{onDelete:"cascade"}),type:(0,t.notificationTypeEnum)("type").notNull(),actorId:(0,s.uuid)("actor_id").references(()=>b.id,{onDelete:"set null"}),actorName:(0,o.varchar)("actor_name",{length:255}),title:(0,o.varchar)("title",{length:255}).notNull(),content:(0,l.text)("content"),link:(0,l.text)("link"),read:(0,c.boolean)("read").notNull().default(!1),createdAt:(0,d.timestamp)("created_at").notNull().defaultNow(),deletedAt:(0,d.timestamp)("deleted_at")},e=>[(0,m.index)("notifications_member_id_idx").on(e.memberId),(0,m.index)("notifications_type_idx").on(e.type),(0,m.index)("notifications_read_idx").on(e.read),(0,m.index)("notifications_created_at_idx").on(e.createdAt),(0,m.index)("notifications_member_read_created_idx").on(e.memberId,e.read,e.createdAt)]);e.s(["notificationPreferences",0,eF,"notifications",0,eU],940095);let eB=(0,a.pgTable)("business_favorites",{id:(0,s.uuid)("id").primaryKey().defaultRandom(),userId:(0,l.text)("user_id").notNull().references(()=>r.user.id,{onDelete:"cascade"}),businessId:(0,s.uuid)("business_id").notNull().references(()=>k.id,{onDelete:"cascade"}),createdAt:(0,d.timestamp)("created_at").notNull().defaultNow()},e=>[(0,_.unique)("business_favorites_user_business_unique").on(e.userId,e.businessId),(0,m.index)("business_favorites_user_id_idx").on(e.userId),(0,m.index)("business_favorites_business_id_idx").on(e.businessId)]);e.s(["businessFavorites",0,eB],819684);let eG=(0,a.pgTable)("bookmarks",{id:(0,s.uuid)("id").primaryKey().defaultRandom(),userId:(0,l.text)("user_id").notNull().references(()=>r.user.id,{onDelete:"cascade"}),jobId:(0,s.uuid)("job_id").references(()=>x.id,{onDelete:"cascade"}),eventId:(0,s.uuid)("event_id").references(()=>n.events.id,{onDelete:"cascade"}),newsId:(0,s.uuid)("news_id").references(()=>i.posts.id,{onDelete:"cascade"}),createdAt:(0,d.timestamp)("created_at").notNull().defaultNow()},e=>[(0,h.check)("bookmarks_exactly_one_target",y.sql`((${e.jobId} IS NOT NULL)::int + (${e.eventId} IS NOT NULL)::int + (${e.newsId} IS NOT NULL)::int) = 1`),(0,m.uniqueIndex)("bookmarks_user_job_unique").on(e.userId,e.jobId).where(y.sql`${e.jobId} IS NOT NULL`),(0,m.uniqueIndex)("bookmarks_user_event_unique").on(e.userId,e.eventId).where(y.sql`${e.eventId} IS NOT NULL`),(0,m.uniqueIndex)("bookmarks_user_news_unique").on(e.userId,e.newsId).where(y.sql`${e.newsId} IS NOT NULL`),(0,m.index)("bookmarks_user_id_idx").on(e.userId)]);e.s(["bookmarks",0,eG],930380);let e$=(0,a.pgTable)("business_attribute_badges",{id:(0,s.uuid)("id").primaryKey().defaultRandom(),businessId:(0,s.uuid)("business_id").notNull().references(()=>k.id,{onDelete:"cascade"}),badgeType:(0,t.businessAttributeBadgeTypeEnum)("badge_type").notNull(),notes:(0,l.text)("notes"),assignedByAdminId:(0,l.text)("assigned_by_admin_id"),assignedAt:(0,d.timestamp)("assigned_at").notNull().defaultNow()},e=>[(0,_.unique)("business_attribute_badges_business_type_unique").on(e.businessId,e.badgeType),(0,m.index)("business_attribute_badges_business_id_idx").on(e.businessId)]);e.s(["businessAttributeBadges",0,e$],766278);let eY=(0,a.pgTable)("business_tour_scenes",{id:(0,s.uuid)("id").primaryKey().defaultRandom(),businessId:(0,s.uuid)("business_id").notNull().references(()=>k.id,{onDelete:"cascade"}),imageUrl:(0,l.text)("image_url").notNull(),title:(0,o.varchar)("title",{length:255}),description:(0,l.text)("description"),sortOrder:(0,u.integer)("sort_order").notNull().default(0),createdAt:(0,d.timestamp)("created_at").notNull().defaultNow()},e=>[(0,m.index)("business_tour_scenes_business_id_idx").on(e.businessId)]);e.s(["businessTourScenes",0,eY],753007);let ez=(0,a.pgTable)("review_helpful_votes",{id:(0,s.uuid)("id").primaryKey().defaultRandom(),reviewId:(0,s.uuid)("review_id").notNull().references(()=>er.id,{onDelete:"cascade"}),userId:(0,l.text)("user_id").notNull().references(()=>r.user.id,{onDelete:"cascade"}),isHelpful:(0,c.boolean)("is_helpful").notNull(),createdAt:(0,d.timestamp)("created_at").notNull().defaultNow()},e=>[(0,_.unique)("review_helpful_votes_review_user_unique").on(e.reviewId,e.userId),(0,m.index)("review_helpful_votes_review_id_idx").on(e.reviewId)]);e.s(["reviewHelpfulVotes",0,ez],346766);let eQ=(0,a.pgTable)("business_profile_views",{id:(0,s.uuid)("id").primaryKey().defaultRandom(),businessId:(0,s.uuid)("business_id").notNull().references(()=>k.id,{onDelete:"cascade"}),viewedAt:(0,d.timestamp)("viewed_at").notNull().defaultNow()},e=>[(0,m.index)("business_profile_views_business_id_viewed_at_idx").on(e.businessId,e.viewedAt)]);e.s(["businessProfileViews",0,eQ],283746);let eW=(0,a.pgTable)("business_view_snapshots",{id:(0,s.uuid)("id").primaryKey().defaultRandom(),businessId:(0,s.uuid)("business_id").notNull().references(()=>k.id,{onDelete:"cascade"}),views:(0,u.integer)("views").notNull(),capturedAt:(0,d.timestamp)("captured_at").notNull().defaultNow()},e=>[(0,m.index)("business_view_snapshots_business_captured_idx").on(e.businessId,e.capturedAt)]);e.s(["businessViewSnapshots",0,eW],41740);let eH=(0,a.pgTable)("search_history",{id:(0,s.uuid)("id").primaryKey().defaultRandom(),userId:(0,l.text)("user_id").notNull().references(()=>r.user.id,{onDelete:"cascade"}),searchQuery:(0,l.text)("search_query"),filters:(0,p.jsonb)("filters"),resultCount:(0,u.integer)("result_count"),searchedAt:(0,d.timestamp)("searched_at").notNull().defaultNow()},e=>[(0,m.index)("search_history_user_searched_idx").on(e.userId,e.searchedAt)]);e.s(["searchHistory",0,eH],610766);let eZ=(0,a.pgTable)("admin_audit_logs",{id:(0,s.uuid)("id").primaryKey().defaultRandom(),adminId:(0,l.text)("admin_id").notNull().references(()=>r.user.id,{onDelete:"cascade"}),action:(0,l.text)("action").notNull(),entityType:(0,l.text)("entity_type"),entityId:(0,l.text)("entity_id"),changes:(0,p.jsonb)("changes"),ipAddress:(0,l.text)("ip_address"),createdAt:(0,d.timestamp)("created_at").notNull().defaultNow()},e=>[(0,m.index)("admin_audit_logs_admin_created_idx").on(e.adminId,e.createdAt),(0,m.index)("admin_audit_logs_action_idx").on(e.action),(0,m.index)("admin_audit_logs_entity_idx").on(e.entityType,e.entityId)]);e.s(["adminAuditLogs",0,eZ],248341);let eX=(0,a.pgTable)("newsletter_subscribers",{id:(0,s.uuid)("id").primaryKey().defaultRandom(),email:(0,l.text)("email").notNull().unique(),name:(0,l.text)("name"),source:(0,l.text)("source").notNull().default("admin"),memberUserId:(0,l.text)("member_user_id"),subscribedAt:(0,d.timestamp)("subscribed_at").notNull().defaultNow(),unsubscribedAt:(0,d.timestamp)("unsubscribed_at")}),e0=(0,a.pgTable)("newsletter_campaigns",{id:(0,s.uuid)("id").primaryKey().defaultRandom(),name:(0,l.text)("name").notNull(),subject:(0,l.text)("subject").notNull(),bodyHtml:(0,l.text)("body_html").notNull(),status:(0,t.newsletterCampaignStatusEnum)("status").notNull().default("draft"),recipientCount:(0,u.integer)("recipient_count").notNull().default(0),openCount:(0,u.integer)("open_count").notNull().default(0),createdAt:(0,d.timestamp)("created_at").notNull().defaultNow(),sentAt:(0,d.timestamp)("sent_at")});e.s(["newsletterCampaigns",0,e0,"newsletterSubscribers",0,eX],73616);let e1=(0,a.pgTable)("site_settings",{key:(0,l.text)("key").primaryKey(),category:(0,t.settingCategoryEnum)("category").notNull(),value:(0,l.text)("value").notNull(),updatedAt:(0,d.timestamp)("updated_at").notNull().defaultNow(),updatedByAdminId:(0,l.text)("updated_by_admin_id").references(()=>r.user.id,{onDelete:"set null"})});e.s(["siteSettings",0,e1],867814);var e2=e.i(860363);let e3=["not_submitted","submitted","listed","verified","needs_update"],e4=(0,e2.pgEnum)("citation_status",e3),e6=(0,a.pgTable)("business_citations",{id:(0,s.uuid)("id").primaryKey().defaultRandom(),businessId:(0,s.uuid)("business_id").notNull().references(()=>k.id,{onDelete:"cascade"}),directoryKey:(0,o.varchar)("directory_key",{length:60}).notNull(),status:e4("status").notNull().default("not_submitted"),listingUrl:(0,l.text)("listing_url"),submittedAt:(0,d.timestamp)("submitted_at"),lastVerifiedAt:(0,d.timestamp)("last_verified_at"),notes:(0,l.text)("notes"),createdAt:(0,d.timestamp)("created_at").notNull().defaultNow(),updatedAt:(0,d.timestamp)("updated_at").notNull().defaultNow()},e=>[(0,m.index)("business_citations_business_id_idx").on(e.businessId),(0,_.unique)("business_citations_business_directory_unique").on(e.businessId,e.directoryKey)]);e.s(["CITATION_STATUS_VALUES",0,e3,"businessCitations",0,e6,"citationStatusEnum",0,e4],134829);let e5=(0,a.pgTable)("push_subscriptions",{id:(0,s.uuid)("id").primaryKey().defaultRandom(),userId:(0,l.text)("user_id").notNull().references(()=>r.user.id,{onDelete:"cascade"}),endpoint:(0,l.text)("endpoint").notNull().unique(),p256dhKey:(0,l.text)("p256dh_key").notNull(),authKey:(0,l.text)("auth_key").notNull(),userAgent:(0,o.varchar)("user_agent",{length:500}),active:(0,c.boolean)("active").notNull().default(!0),createdAt:(0,d.timestamp)("created_at").notNull().defaultNow(),lastUsedAt:(0,d.timestamp)("last_used_at")},e=>[(0,m.index)("push_subscriptions_user_id_active_idx").on(e.userId,e.active)]),e8=(0,a.pgTable)("pwa_install_events",{id:(0,s.uuid)("id").primaryKey().defaultRandom(),eventType:(0,o.varchar)("event_type",{length:30}).notNull(),outcome:(0,o.varchar)("outcome",{length:20}),userId:(0,l.text)("user_id").references(()=>r.user.id,{onDelete:"set null"}),path:(0,l.text)("path"),createdAt:(0,d.timestamp)("created_at").notNull().defaultNow()},e=>[(0,m.index)("pwa_install_events_event_type_created_at_idx").on(e.eventType,e.createdAt)]),e9=(0,a.pgTable)("pwa_offline_sessions",{id:(0,s.uuid)("id").primaryKey().defaultRandom(),userId:(0,l.text)("user_id").references(()=>r.user.id,{onDelete:"set null"}),path:(0,l.text)("path"),offlineDurationMs:(0,u.integer)("offline_duration_ms"),hadQueuedSubmission:(0,c.boolean)("had_queued_submission").notNull().default(!1),createdAt:(0,d.timestamp)("created_at").notNull().defaultNow()},e=>[(0,m.index)("pwa_offline_sessions_created_at_idx").on(e.createdAt)]);e.s(["pushSubscriptions",0,e5,"pwaInstallEvents",0,e8,"pwaOfflineSessions",0,e9],670899);let e7=(0,a.pgTable)("search_analytics_log",{id:(0,s.uuid)("id").primaryKey().defaultRandom(),entityType:(0,o.varchar)("entity_type",{length:20}).notNull().$type(),searchQuery:(0,l.text)("search_query"),resultCount:(0,u.integer)("result_count").notNull(),createdAt:(0,d.timestamp)("created_at").notNull().defaultNow()},e=>[(0,m.index)("search_analytics_log_entity_created_idx").on(e.entityType,e.createdAt),(0,m.index)("search_analytics_log_result_count_idx").on(e.resultCount)]);e.s(["SEARCH_ANALYTICS_ENTITY_VALUES",0,["business","job","member"],"searchAnalyticsLog",0,e7],973440),e.s([],331945)},48067,e=>{"use strict";var t=e.i(446786),r=e.i(522734);let i=new Map,n=new Map,a=Symbol("OriginError"),s={};class o extends Promise{constructor(e,t,r,n,s={}){let o,l;super((e,t)=>{o=e,l=t}),this.tagged=Array.isArray(e.raw),this.strings=e,this.args=t,this.handler=r,this.canceller=n,this.options=s,this.state=null,this.statement=null,this.resolve=e=>(this.active=!1,o(e)),this.reject=e=>(this.active=!1,l(e)),this.active=!1,this.cancelled=null,this.executed=!1,this.signature="",this[a]=this.handler.debug?Error():this.tagged&&function(e){if(i.has(e))return i.get(e);let t=Error.stackTraceLimit;return Error.stackTraceLimit=4,i.set(e,Error()),Error.stackTraceLimit=t,i.get(e)}(this.strings)}get origin(){return(this.handler.debug?this[a].stack:this.tagged&&n.has(this.strings)?n.get(this.strings):n.set(this.strings,this[a].stack).get(this.strings))||""}static get[Symbol.species](){return Promise}cancel(){return this.canceller&&(this.canceller(this),this.canceller=null)}simple(){return this.options.simple=!0,this.options.prepare=!1,this}async readable(){return this.simple(),this.streaming=!0,this}async writable(){return this.simple(),this.streaming=!0,this}cursor(e=1,t){let r;return(this.options.simple=!1,"function"==typeof e&&(t=e,e=1),this.cursorRows=e,"function"==typeof t)?(this.cursorFn=t,this):{[Symbol.asyncIterator]:()=>({next:()=>{if(this.executed&&!this.active)return{done:!0};r&&r();let e=new Promise((e,t)=>{this.cursorFn=t=>(e({value:t,done:!1}),new Promise(e=>r=e)),this.resolve=()=>(this.active=!1,e({done:!0})),this.reject=e=>(this.active=!1,t(e))});return this.execute(),e},return:()=>(r&&r(s),{done:!0})})}}describe(){return this.options.simple=!1,this.onlyDescribe=this.options.prepare=!0,this}stream(){throw Error(".stream has been renamed to .forEach")}forEach(e){return this.forEachFn=e,this.handle(),this}raw(){return this.isRaw=!0,this}values(){return this.isRaw="values",this}async handle(){!this.executed&&(this.executed=!0)&&await 1&&this.handler(this)}execute(){return this.handle(),this}then(){return this.handle(),super.then.apply(this,arguments)}catch(){return this.handle(),super.catch.apply(this,arguments)}finally(){return this.handle(),super.finally.apply(this,arguments)}}class l extends Error{constructor(e){super(e.message),this.name=this.constructor.name,Object.assign(this,e)}}let d=function e(t,r,i){let{host:n,port:a}=i||r,s=Object.assign(Error("write "+t+" "+(r.path||n+":"+a)),{code:t,errno:t,address:r.path||n},r.path?{}:{port:a});return Error.captureStackTrace(s,e),s},u=function e(t){let r=new l(t);return Error.captureStackTrace(r,e),r},c=function e(t,r){let i=Object.assign(Error(t+": "+r),{code:t});return Error.captureStackTrace(i,e),i},p=function e(t){let r=Object.assign(Error(t+" (B) is not supported"),{code:"MESSAGE_NOT_SUPPORTED",name:t});return Error.captureStackTrace(r,e),r};class h{then(){x()}catch(){x()}finally(){x()}}class m extends h{constructor(e){super(),this.value=N(e)}}class y extends h{constructor(e,t,r){super(),this.value=e,this.type=t,this.array=r}}class f extends h{constructor(e,t){super(),this.first=e,this.rest=t}build(e,t,r,i){let n=k.map(([t,r])=>({fn:r,i:e.search(t)})).sort((e,t)=>e.i-t.i).pop();return -1===n.i?C(this.first,i):n.fn(this.first,this.rest,t,r,i)}}function b(e,t,r,i){let n=e instanceof y?e.value:e;if(void 0===n&&(e instanceof y?e.value=i.transform.undefined:n=e=i.transform.undefined,void 0===n))throw c("UNDEFINED_VALUE","Undefined values are not allowed");return"$"+r.push(e instanceof y?(t.push(e.value),e.array?e.array[e.type||D(e.value)]||e.type||function e(t){return Array.isArray(t)?e(t[0]):1009*("string"==typeof t)}(e.value):e.type):(t.push(e),D(e)))}let g=j({string:{to:25,from:null,serialize:e=>""+e},number:{to:0,from:[21,23,26,700,701],serialize:e=>""+e,parse:e=>+e},json:{to:114,from:[114,3802],serialize:e=>JSON.stringify(e),parse:e=>JSON.parse(e)},boolean:{to:16,from:16,serialize:e=>!0===e?"t":"f",parse:e=>"t"===e},date:{to:1184,from:[1082,1114,1184],serialize:e=>(e instanceof Date?e:new Date(e)).toISOString(),parse:e=>new Date(e)},bytea:{to:17,from:17,serialize:e=>"\\x"+Buffer.from(e).toString("hex"),parse:e=>Buffer.from(e.slice(2),"hex")}});function v(e,t,r,i,n,a){for(let s=1;s<e.strings.length;s++)t+=S(t,r,i,n,a)+e.strings[s],r=e.args[s];return t}function S(e,t,r,i,n){return t instanceof f?t.build(e,r,i,n):t instanceof o?E(t,r,i,n):t instanceof m?t.value:t&&t[0]instanceof o?t.reduce((e,t)=>e+" "+E(t,r,i,n),""):b(t,r,i,n)}function E(e,t,r,i){return e.fragment=!0,v(e,e.strings[0],e.args[0],t,r,i)}function K(e,t,r,i,n){return e.map(e=>"("+i.map(i=>S("values",e[i],t,r,n)).join(",")+")").join(",")}function I(e,t,r,i,n){let a=Array.isArray(e[0]),s=t.length?t.flat():Object.keys(a?e[0]:e);return K(a?e:[e],r,i,s,n)}function w(e,t,r,i,n){let a;return("string"==typeof e&&(e=[e].concat(t)),Array.isArray(e))?C(e,n):(t.length?t.flat():Object.keys(e)).map(t=>((a=e[t])instanceof o?E(a,r,i,n):a instanceof m?a.value:b(a,r,i,n))+" as "+N(n.transform.column.to?n.transform.column.to(t):t)).join(",")}let k=Object.entries({values:I,in:(...e)=>{let t=I(...e);return"()"===t?"(null)":t},select:w,as:w,returning:w,"\\(":w,update:(e,t,r,i,n)=>(t.length?t.flat():Object.keys(e)).map(t=>N(n.transform.column.to?n.transform.column.to(t):t)+"="+S("values",e[t],r,i,n)),insert(e,t,r,i,n){let a=t.length?t.flat():Object.keys(Array.isArray(e)?e[0]:e);return"("+C(a,n)+")values"+K(Array.isArray(e)?e:[e],r,i,a,n)}}).map(([e,t])=>[RegExp("((?:^|[\\s(])"+e+"(?:$|[\\s(]))(?![\\s\\S]*\\1)","i"),t]);function x(){throw c("NOT_TAGGED_CALL","Query not called as a tagged template literal")}let _=g.serializers,T=g.parsers,A=function(e){let t=j(e||{});return{serializers:Object.assign({},_,t.serializers),parsers:Object.assign({},T,t.parsers)}};function j(e){return Object.keys(e).reduce((t,r)=>(e[r].from&&[].concat(e[r].from).forEach(i=>t.parsers[i]=e[r].parse),e[r].serialize&&(t.serializers[e[r].to]=e[r].serialize,e[r].from&&[].concat(e[r].from).forEach(i=>t.serializers[i]=e[r].serialize)),t),{parsers:{},serializers:{}})}function C(e,{transform:{column:t}}){return e.map(e=>N(t.to?t.to(e):e)).join(",")}let N=function(e){return'"'+e.replace(/"/g,'""').replace(/\./g,'"."')+'"'},D=function e(t){return t instanceof y?t.type:t instanceof Date?1184:t instanceof Uint8Array?17:!0===t||!1===t?16:"bigint"==typeof t?20:Array.isArray(t)?e(t[0]):0},O=/\\/g,R=/"/g,P=function e(t,r,i,n){if(!1===Array.isArray(t))return t;if(!t.length)return"{}";let a=t[0],s=1020===n?";":",";return Array.isArray(a)&&!a.type?"{"+t.map(t=>e(t,r,i,n)).join(s)+"}":"{"+t.map(e=>{if(void 0===e&&void 0===(e=i.transform.undefined))throw c("UNDEFINED_VALUE","Undefined values are not allowed");return null===e?"null":'"'+(r?r(e.type?e.value:e):""+e).replace(O,"\\\\").replace(R,'\\"')+'"'}).join(s)+"}"},M={i:0,char:null,str:"",quoted:!1,last:0},L=e=>{let t=e[0];for(let r=1;r<e.length;r++)t+="_"===e[r]?e[++r].toUpperCase():e[r];return t},q=e=>{let t=e[0].toUpperCase();for(let r=1;r<e.length;r++)t+="_"===e[r]?e[++r].toUpperCase():e[r];return t},J=e=>e.replace(/_/g,"-"),V=e=>e.replace(/([A-Z])/g,"_$1").toLowerCase(),F=e=>(e.slice(0,1)+e.slice(1).replace(/([A-Z])/g,"_$1")).toLowerCase(),U=e=>e.replace(/-/g,"_");function B(e){return function t(r,i){return"object"==typeof r&&null!==r&&(114===i.type||3802===i.type)?Array.isArray(r)?r.map(e=>t(e,i)):Object.entries(r).reduce((r,[n,a])=>Object.assign(r,{[e(n)]:t(a,i)}),{}):r}}L.column={from:L},L.value={from:B(L)},V.column={to:V};let G={...L};G.column.to=V,q.column={from:q},q.value={from:B(q)},F.column={to:F};let $={...q};$.column.to=F,J.column={from:J},J.value={from:B(J)},U.column={to:U};let Y={...J};Y.column.to=U;var z=e.i(504446),Q=e.i(755004),W=e.i(254799),H=e.i(688947),Z=e.i(60438);class X extends Array{constructor(){super(),Object.defineProperties(this,{count:{value:null,writable:!0},state:{value:null,writable:!0},command:{value:null,writable:!0},columns:{value:null,writable:!0},statement:{value:null,writable:!0}})}static get[Symbol.species](){return Array}}let ee=function(e=[]){let t=e.slice(),r=0;return{get length(){return t.length-r},remove:e=>{let r=t.indexOf(e);return -1===r?null:(t.splice(r,1),e)},push:e=>(t.push(e),e),shift:()=>{let e=t[r++];return r===t.length?(r=0,t=[]):t[r-1]=void 0,e}}},et=Buffer.allocUnsafe(256),er=Object.assign(function(){return er.i=0,er},"BCcDdEFfHPpQSX".split("").reduce((e,t)=>{let r=t.charCodeAt(0);return e[t]=()=>(et[0]=r,er.i=5,er),e},{}),{N:"\0",i:0,inc:e=>(er.i+=e,er),str(e){let t=Buffer.byteLength(e);return ei(t),er.i+=et.write(e,er.i,t,"utf8"),er},i16:e=>(ei(2),et.writeUInt16BE(e,er.i),er.i+=2,er),i32:(e,t)=>(t||0===t?et.writeUInt32BE(e,t):(ei(4),et.writeUInt32BE(e,er.i),er.i+=4),er),z:e=>(ei(e),et.fill(0,er.i,er.i+e),er.i+=e,er),raw:e=>(et=Buffer.concat([et.subarray(0,er.i),e]),er.i=et.length,er),end(e=1){et.writeUInt32BE(er.i-e,e);let t=et.subarray(0,er.i);return er.i=0,et=Buffer.allocUnsafe(256),t}});function ei(e){if(et.length-er.i<e){let t=et,r=t.length;et=Buffer.allocUnsafe(r+(r>>1)+e),t.copy(et)}}let en=function e(t,r={},{onopen:i=ec,onend:n=ec,onclose:a=ec}={}){let{sslnegotiation:l,ssl:h,max:m,user:y,host:f,port:g,database:S,parsers:E,transform:K,onnotice:I,onnotify:w,onparameter:k,max_pipeline:x,keep_alive:_,backoff:T,target_session_attrs:A}=t,j=ee(),C=ea++,N={pid:null,secret:null},D=eb(eH,t.idle_timeout),O=eb(eH,t.max_lifetime),R=eb(function(){eQ(d("CONNECT_TIMEOUT",t,L)),L.destroy()},t.connect_timeout),L=null,q,J=null,V=new X,F=Buffer.alloc(0),U=t.fetch_types,B={},G={},$=Math.random().toString(36).slice(2),Y=1,et=0,ei=0,en=0,eh=0,eg=0,ev=0,eS=0,eE=null,eK=null,eI=!1,ew=null,ek=null,ex=null,e_=null,eT=null,eA=null,ej=null,eC=null,eN=null,eD=null,eO={queue:r.closed,idleTimer:D,connect(e){ex=e,e$()},terminate:eZ,execute:eM,cancel:eP,end:eH,count:0,id:C};return r.closed&&r.closed.push(eO),eO;async function eR(){let e;try{e=t.socket?await Promise.resolve(t.socket(t)):new z.default.Socket}catch(e){ez(e);return}return e.on("error",ez),e.on("close",eX),e.on("drain",eU),e}async function eP({pid:e,secret:t},r,i){try{q=er().i32(16).i32(0x4d2162e).i32(e).i32(t).end(16),await eG(),L.once("error",i),L.once("close",r)}catch(e){i(e)}}function eM(e){if(eI)return eW(e,d("CONNECTION_DESTROYED",t));if(eT)return eW(e,c("COPY_IN_PROGRESS","You cannot execute queries during copy"));if(!e.cancelled)try{var r;let i,n,a;return e.state=N,eN?j.push(e):(eN=e).active=!0,r=e,i=[],n=[],a=v(r,r.strings[0],r.args[0],i,n,t),r.tagged||r.args.forEach(e=>b(e,i,n,t)),r.prepare=t.prepare&&(!("prepare"in r.options)||r.options.prepare),r.string=a,r.signature=r.prepare&&n+a,r.onlyDescribe&&delete G[r.signature],r.parameters=r.parameters||i,r.prepared=r.prepare&&r.signature in G,r.describeFirst=r.onlyDescribe||i.length&&!r.prepared,r.statement=r.prepared?G[r.signature]:{string:a,types:n,name:r.prepare?$+Y++:""},"function"==typeof t.debug&&t.debug(C,a,i,n),eJ(function(e){var t;if(e.parameters.length>=65534)throw c("MAX_PARAMETERS_EXCEEDED","Max number of parameters (65534) exceeded");return e.options.simple?er().Q().str(e.statement.string+er.N).end():e.describeFirst?Buffer.concat([eL(e),eo]):e.prepare?e.prepared?eq(e):Buffer.concat([eL(e),eq(e)]):(t=e,Buffer.concat([e7(t.statement.string,t.parameters,t.statement.types),eu,eq(t)]))}(e))&&!e.describeFirst&&!e.cursorFn&&j.length<x&&(!e.options.onexecute||e.options.onexecute(eO))}catch(e){return 0===j.length&&eJ(es),eQ(e),!0}}function eL(e){return Buffer.concat([e7(e.statement.string,e.parameters,e.statement.types,e.statement.name),function(e=""){return er().D().str("S").str(e+er.N).end()}(e.statement.name)])}function eq(e){return Buffer.concat([function(e,r,i="",n=""){let a,s;return er().B().str(n+er.N).str(i+er.N).i16(0).i16(e.length),e.forEach((i,n)=>{if(null===i)return er.i32(0xffffffff);s=r[n],e[n]=i=s in t.serializers?t.serializers[s](i):""+i,a=er.i,er.inc(4).str(i).i32(er.i-a-4,a)}),er.i16(0),er.end()}(e.parameters,e.statement.types,e.statement.name,e.cursorName),e.cursorFn?te("",e.cursorRows):ed])}function eJ(e,t){return(eA=eA?Buffer.concat([eA,e]):Buffer.from(e),t||eA.length>=1024)?eV(t):(null===eK&&(eK=setImmediate(eV)),!0)}function eV(e){let t=L.write(eA,e);return null!==eK&&clearImmediate(eK),eA=eK=null,t}async function eF(){if("direct"!==l&&(eJ(el),!await new Promise(e=>L.once("data",t=>e(83===t[0])))&&"prefer"===h))return eY();let e={socket:L,servername:z.default.isIP(L.host)?void 0:L.host};"direct"===l&&(e.ALPNProtocols=["postgresql"]),"require"===h||"allow"===h||"prefer"===h?e.rejectUnauthorized=!1:"object"==typeof h&&Object.assign(e,h),L.removeAllListeners(),(L=Q.default.connect(e)).on("secureConnect",eY),L.on("error",ez),L.on("close",eX),L.on("drain",eU)}function eU(){eN||i(eO)}function eB(r){if(!ew||(ew.push(r),!((ei-=r.length)>0)))for(F=ew?Buffer.concat(ew,eg-ei):0===F.length?r:Buffer.concat([F,r],F.length+r.length);F.length>4;){if((eg=F.readUInt32BE(1))>=F.length){ei=eg-F.length,ew=[F];break}try{!function(r,n=r[0]){(68===n?function(e){let t,r,i,n=7,a=eN.isRaw?Array(eN.statement.columns.length):{};for(let s=0;s<eN.statement.columns.length;s++)r=eN.statement.columns[s],t=e.readInt32BE(n),n+=4,i=-1===t?null:!0===eN.isRaw?e.subarray(n,n+=t):void 0===r.parser?e.toString("utf8",n,n+=t):!0===r.parser.array?r.parser(e.toString("utf8",n+1,n+=t)):r.parser(e.toString("utf8",n,n+=t)),eN.isRaw?a[s]=!0===eN.isRaw?i:K.value.from?K.value.from(i,r):i:a[r.name]=K.value.from?K.value.from(i,r):i;eN.forEachFn?eN.forEachFn(K.row.from?K.row.from(a):a,V):V[eS++]=K.row.from?K.row.from(a):a}:100===n?function(e){eT&&(eT.push(e.subarray(5))||L.pause())}:65===n?function(e){if(!w)return;let t=9;for(;0!==e[t++];);w(e.toString("utf8",9,t-1),e.toString("utf8",t,e.length-1))}:83===n?function(e){let[r,i]=e.toString("utf8",5,e.length-1).split(er.N);B[r]=i,t.parameters[r]!==i&&(t.parameters[r]=i,k&&k(r,i))}:90===n?function(r){var n,a,s,l;if(eN?J?eN.retried?eQ(eN.retried):eN.prepared&&ep.has(J.routine)?(n=eN,a=J,delete G[n.signature],n.retried=a,eM(n)):eQ(J):eN.resolve(ek||V):J&&eQ(J),eN=ek=J=null,V=new X,R.cancel(),ex){if(A)if(!B.in_hot_standby||!B.default_transaction_read_only)return function(){let e=new o([`
      show transaction_read_only;
      select pg_catalog.pg_is_in_recovery()
    `],[],eM,null,{simple:!0});e.resolve=([[e],[t]])=>{B.default_transaction_read_only=e.transaction_read_only,B.in_hot_standby=t.pg_is_in_recovery?"on":"off"},e.execute()}();else{if(s=A,l=B,"read-write"===s&&"on"===l.default_transaction_read_only||"read-only"===s&&"off"===l.default_transaction_read_only||"primary"===s&&"on"===l.in_hot_standby||"standby"===s&&"off"===l.in_hot_standby||"prefer-standby"===s&&"off"===l.in_hot_standby&&t.host[eh])return eZ()}return U?(ex.reserve&&(ex=null),e8()):(ex&&!ex.reserve&&eM(ex),t.shared.retries=eh=0,void(ex=null))}for(;j.length&&(eN=j.shift())&&(eN.active=!0,eN.cancelled);)e(t).cancel(eN.state,eN.cancelled.resolve,eN.cancelled.reject);eN||(eO.reserved?eO.reserved.release||73!==r[5]?eO.reserved():e_?eZ():(eO.reserved=null,i(eO)):e_?eZ():i(eO))}:67===n?function(e){eS=0;for(let t=e.length-1;t>0;t--)if(32===e[t]&&e[t+1]<58&&null===V.count&&(V.count=+e.toString("utf8",t+1,e.length-1)),e[t-1]>=65){V.command=e.toString("utf8",5,t),V.state=N;break}return(eD&&(eD(),eD=null),"BEGIN"!==V.command||1===m||eO.reserved)?eN.options.simple?e0():void(eN.cursorFn&&(V.count&&eN.cursorFn(V),eJ(es))):eQ(c("UNSAFE_TRANSACTION","Only use sql.begin, sql.reserved or max: 1"))}:50===n?e0:49===n?function(){eN.parsing=!1}:116===n?function(e){let t=e.readUInt16BE(5);for(let r=0;r<t;++r)eN.statement.types[r]||(eN.statement.types[r]=e.readUInt32BE(7+4*r));eN.prepare&&(G[eN.signature]=eN.statement),eN.describeFirst&&!eN.onlyDescribe&&(eJ(eq(eN)),eN.describeFirst=!1)}:84===n?function(e){let t;V.command&&((ek=ek||[V]).push(V=new X),V.count=null,eN.statement.columns=null);let r=e.readUInt16BE(5),i=7;eN.statement.columns=Array(r);for(let n=0;n<r;++n){for(t=i;0!==e[i++];);let r=e.readUInt32BE(i),a=e.readUInt16BE(i+4),s=e.readUInt32BE(i+6);eN.statement.columns[n]={name:K.column.from?K.column.from(e.toString("utf8",t,i-1)):e.toString("utf8",t,i-1),parser:E[s],table:r,number:a,type:s},i+=18}if(V.statement=eN.statement,eN.onlyDescribe)return eN.resolve(eN.statement),eJ(es)}:82===n?e1:110===n?function(){if(V.statement=eN.statement,V.statement.columns=[],eN.onlyDescribe)return eN.resolve(eN.statement),eJ(es)}:75===n?function(e){N.pid=e.readUInt32BE(5),N.secret=e.readUInt32BE(9)}:69===n?function(e){eN?((eN.cursorFn||eN.describeFirst)&&eJ(es),J=u(em(e))):eQ(u(em(e)))}:115===n?e9:51===n?function(){V.count&&eN.cursorFn(V),eN.resolve(V)}:71===n?function(){eT=new H.default.Writable({autoDestroy:!0,write(e,t,r){L.write(er().d().raw(e).end(),r)},destroy(e,t){t(e),L.write(er().f().str(e+er.N).end()),eT=null},final(e){L.write(er().c().end()),eD=e,eT=null}}),eN.resolve(eT)}:78===n?function(e){I?I(em(e)):console.log(em(e))}:72===n?function(){eT=new H.default.Readable({read(){L.resume()}}),eN.resolve(eT)}:99===n?function(){eT&&eT.push(null),eT=null}:73===n?function(){}:86===n?function(){eQ(p("FunctionCallResponse"))}:118===n?function(){eQ(p("NegotiateProtocolVersion"))}:87===n?function(){eT=new H.default.Duplex({autoDestroy:!0,read(){L.resume()},write(e,t,r){L.write(er().d().raw(e).end(),r)},destroy(e,t){t(e),L.write(er().f().str(e+er.N).end()),eT=null},final(e){L.write(er().c().end()),eD=e}}),eN.resolve(eT)}:function(e){console.error("Postgres.js : Unknown Message:",e[0])})(r)}(F.subarray(0,eg+1))}catch(e){eN&&(eN.cursorFn||eN.describeFirst)&&eJ(es),eQ(e)}F=F.subarray(eg+1),ei=0,ew=null}}async function eG(){if(eI=!1,B={},L||(L=await eR()),L){if(R.start(),t.socket)return h?eF():eY();if(L.on("connect",h?eF:eY),t.path)return L.connect(t.path);L.ssl=h,L.connect(g[en],f[en]),L.host=f[en],L.port=g[en],en=(en+1)%g.length}}function e$(){setTimeout(eG,et?Math.max(0,et+ev-Z.performance.now()):0)}function eY(){try{G={},U=t.fetch_types,$=Math.random().toString(36).slice(2),Y=1,O.start(),L.on("data",eB),_&&L.setKeepAlive&&L.setKeepAlive(!0,1e3*_);let e=q||er().inc(4).i16(3).z(2).str(Object.entries(Object.assign({user:y,database:S,client_encoding:"UTF8"},t.connection)).filter(([,e])=>e).map(([e,t])=>e+er.N+t).join(er.N)).z(2).end(0);eJ(e)}catch(e){ez(e)}}function ez(e){if(eO.queue!==r.connecting||!t.host[eh+1])for(eQ(e);j.length;)eW(j.shift(),e)}function eQ(e){eT&&(eT.destroy(e),eT=null),eN&&eW(eN,e),ex&&(eW(ex,e),ex=null)}function eW(e,r){if(e.reserve)return e.reject(r);r&&"object"==typeof r||(r=Error(r)),"query"in r||"parameters"in r||Object.defineProperties(r,{stack:{value:r.stack+e.origin.replace(/.*\n/,"\n"),enumerable:t.debug},query:{value:e.string,enumerable:t.debug},parameters:{value:e.parameters,enumerable:t.debug},args:{value:e.args,enumerable:t.debug},types:{value:e.statement&&e.statement.types,enumerable:t.debug}}),e.reject(r)}function eH(){return e_||(eO.reserved||n(eO),eO.reserved||ex||eN||0!==j.length?e_=new Promise(e=>ej=e):(eZ(),new Promise(e=>L&&"closed"!==L.readyState?L.once("close",e):e())))}function eZ(){eI=!0,(eT||eN||ex||j.length)&&ez(d("CONNECTION_DESTROYED",t)),clearImmediate(eK),L&&(L.removeListener("data",eB),L.removeListener("connect",eY),"open"===L.readyState&&L.end(er().X().end())),ej&&(ej(),e_=ej=null)}async function eX(e){if(F=Buffer.alloc(0),ei=0,ew=null,clearImmediate(eK),L.removeListener("data",eB),L.removeListener("connect",eY),D.cancel(),O.cancel(),R.cancel(),L.removeAllListeners(),L=null,ex)return e$();!e&&(eN||j.length)&&ez(d("CONNECTION_CLOSED",t,L)),et=Z.performance.now(),e&&t.shared.retries++,ev=("function"==typeof T?T(t.shared.retries):T)*1e3,a(eO,d("CONNECTION_CLOSED",t,L))}function e0(){V.statement||(V.statement=eN.statement),V.columns=eN.statement.columns}async function e1(e,t=e.readUInt32BE(5)){(3===t?e2:5===t?e3:10===t?e4:11===t?e6:12===t?function(e){e.toString("utf8",9).split(er.N,1)[0].slice(2)!==eE&&(eQ(c("SASL_SIGNATURE_MISMATCH","The server did not return the correct signature")),L.destroy())}:0!==t?function(e,t){console.error("Postgres.js : Unknown Auth:",t)}:ec)(e,t)}async function e2(){let e=await e5();eJ(er().p().str(e).z(1).end())}async function e3(e){let t="md5"+await ey(Buffer.concat([Buffer.from(await ey(await e5()+y)),e.subarray(9)]));eJ(er().p().str(t).z(1).end())}async function e4(){eC=(await W.default.randomBytes(18)).toString("base64"),er().p().str("SCRAM-SHA-256"+er.N);let e=er.i;eJ(er.inc(4).str("n,,n=*,r="+eC).i32(er.i-e-4,e).end())}async function e6(e){var t;let r=e.toString("utf8",9).split(",").reduce((e,t)=>(e[t[0]]=t.slice(2),e),{}),i=await W.default.pbkdf2Sync(await e5(),Buffer.from(r.s,"base64"),parseInt(r.i),32,"sha256"),n=await ef(i,"Client Key"),a="n=*,r="+eC+",r="+r.r+",s="+r.s+",i="+r.i+",c=biws,r="+r.r;eE=(await ef(await ef(i,"Server Key"),a)).toString("base64");let s="c=biws,r="+r.r+",p="+(function(e,t){let r=Math.max(e.length,t.length),i=Buffer.allocUnsafe(r);for(let n=0;n<r;n++)i[n]=e[n]^t[n];return i})(n,Buffer.from(await ef(await (t=n,W.default.createHash("sha256").update(t).digest()),a))).toString("base64");eJ(er().p().str(s).end())}function e5(){return Promise.resolve("function"==typeof t.pass?t.pass():t.pass)}async function e8(){U=!1,(await new o([`
      select b.oid, b.typarray
      from pg_catalog.pg_type a
      left join pg_catalog.pg_type b on b.oid = a.typelem
      where a.typcategory = 'A'
      group by b.oid, b.typarray
      order by b.oid
    `],[],eM)).forEach(({oid:e,typarray:r})=>(function(e,r){if(t.parsers[r]&&t.serializers[r])return;let i=t.parsers[e];t.shared.typeArrayMap[e]=r,t.parsers[r]=e=>(M.i=M.last=0,function e(t,r,i,n){let a=[],s=1020===n?";":",";for(;t.i<r.length;t.i++){if(t.char=r[t.i],t.quoted)"\\"===t.char?t.str+=r[++t.i]:'"'===t.char?(a.push(i?i(t.str):t.str),t.str="",t.quoted='"'===r[t.i+1],t.last=t.i+2):t.str+=t.char;else if('"'===t.char)t.quoted=!0;else if("{"===t.char)t.last=++t.i,a.push(e(t,r,i,n));else if("}"===t.char){t.quoted=!1,t.last<t.i&&a.push(i?i(r.slice(t.last,t.i)):r.slice(t.last,t.i)),t.last=t.i+1;break}else t.char===s&&"}"!==t.p&&'"'!==t.p&&(a.push(i?i(r.slice(t.last,t.i)):r.slice(t.last,t.i)),t.last=t.i+1);t.p=t.char}return t.last<t.i&&a.push(i?i(r.slice(t.last,t.i+1)):r.slice(t.last,t.i+1)),a}(M,e,i,r)),t.parsers[r].array=!0,t.serializers[r]=i=>P(i,t.serializers[e],t,r)})(e,r))}async function e9(){try{let e=await Promise.resolve(eN.cursorFn(V));eS=0,e===s?eJ(function(e=""){return Buffer.concat([er().C().str("P").str(e+er.N).end(),er().S().end()])}(eN.portal)):(V=new X,eJ(te("",eN.cursorRows)))}catch(e){eJ(es),eN.reject(e)}}function e7(e,t,r,i=""){return er().P().str(i+er.N).str(e+er.N).i16(t.length),t.forEach((e,t)=>er.i32(r[t]||0)),er.end()}function te(e="",t=0){return Buffer.concat([er().E().str(e+er.N).i32(t).end(),eo])}},ea=1,es=er().S().end(),eo=er().H().end(),el=er().i32(8).i32(0x4d2162f).end(8),ed=Buffer.concat([er().E().str(er.N).i32(0).end(),es]),eu=er().D().str("S").str(er.N).end(),ec=()=>{},ep=new Set(["FetchPreparedStatement","RevalidateCachedQuery","transformAssignedExpr"]),eh={83:"severity_local",86:"severity",67:"code",77:"message",68:"detail",72:"hint",80:"position",112:"internal_position",113:"internal_query",87:"where",115:"schema_name",116:"table_name",99:"column_name",100:"data type_name",110:"constraint_name",70:"file",76:"line",82:"routine"};function em(e){let t={},r=5;for(let i=5;i<e.length-1;i++)0===e[i]&&(t[eh[e[r]]]=e.toString("utf8",r+1,i),r=i+1);return t}function ey(e){return W.default.createHash("md5").update(e).digest("hex")}function ef(e,t){return W.default.createHmac("sha256",e).update(t).digest()}function eb(e,t){let r;if(!(t="function"==typeof t?t():t))return{cancel:ec,start:ec};return{cancel(){r&&(clearTimeout(r),r=null)},start(){r&&clearTimeout(r),r=setTimeout(i,1e3*t,arguments)}};function i(t){e.apply(null,t),r=null}}let eg=()=>{};function ev(e,t,r,i){let n,a,s,o=i.raw?Array(t.length):{};for(let l=0;l<t.length;l++)n=e[r++],a=t[l],s=110===n?null:117===n?void 0:void 0===a.parser?e.toString("utf8",r+4,r+=4+e.readUInt32BE(r)):!0===a.parser.array?a.parser(e.toString("utf8",r+5,r+=4+e.readUInt32BE(r))):a.parser(e.toString("utf8",r+4,r+=4+e.readUInt32BE(r))),i.raw?o[l]=!0===i.raw?s:i.value.from?i.value.from(s,a):s:o[a.name]=i.value.from?i.value.from(s,a):s;return{i:r,row:i.row.from?i.row.from(o):o}}function eS(e,t,r=393216){return new Promise(async(i,n)=>{await e.begin(async e=>{let n;t||([{oid:t}]=await e`select lo_creat(-1) as oid`);let[{fd:a}]=await e`select lo_open(${t}, ${r}) as fd`,s={writable:l,readable:o,close:()=>e`select lo_close(${a})`.then(n),tell:()=>e`select lo_tell64(${a})`,read:t=>e`select loread(${a}, ${t}) as data`,write:t=>e`select lowrite(${a}, ${t})`,truncate:t=>e`select lo_truncate64(${a}, ${t})`,seek:(t,r=0)=>e`select lo_lseek64(${a}, ${t}, ${r})`,size:()=>e`
          select
            lo_lseek64(${a}, location, 0) as position,
            seek.size
          from (
            select
              lo_lseek64($1, 0, 2) as size,
              tell.location
            from (select lo_tell64($1) as location) tell
          ) seek
        `};return i(s),new Promise(async e=>n=e);async function o({highWaterMark:e=16384,start:t=0,end:r=1/0}={}){let i=r-t;return t&&await s.seek(t),new H.default.Readable({highWaterMark:e,async read(e){let t=e>i?e-i:e;i-=e;let[{data:r}]=await s.read(t);this.push(r),r.length<e&&this.push(null)}})}async function l({highWaterMark:e=16384,start:t=0}={}){return t&&await s.seek(t),new H.default.Writable({highWaterMark:e,write(e,t,r){s.write(e).then(()=>r(),r)}})}}).catch(n)})}function eE(e,i){let n=function(e,r){var i;if(e&&e.shared)return e;let n=process.env,a=(e&&"string"!=typeof e?e:r)||{},{url:s,multihost:o}=function(e){if(!e||"string"!=typeof e)return{url:{searchParams:new Map}};let t=e;t=decodeURIComponent((t=t.slice(t.indexOf("://")+3).split(/[?/]/)[0]).slice(t.indexOf("@")+1));let r=new URL(e.replace(t,t.split(",")[0]));return{url:{username:decodeURIComponent(r.username),password:decodeURIComponent(r.password),host:r.host,hostname:r.hostname,port:r.port,pathname:r.pathname,searchParams:r.searchParams},multihost:t.indexOf(",")>-1&&t}}(e),l=[...s.searchParams].reduce((e,[t,r])=>(e[t]=r,e),{}),d=a.hostname||a.host||o||s.hostname||n.PGHOST||"localhost",u=a.port||s.port||n.PGPORT||5432,c=a.user||a.username||s.username||n.PGUSERNAME||n.PGUSER||function(){try{return t.default.userInfo().username}catch(e){return process.env.USERNAME||process.env.USER||process.env.LOGNAME}}();a.no_prepare&&(a.prepare=!1),l.sslmode&&(l.ssl=l.sslmode,delete l.sslmode),"timeout"in a&&(console.log("The timeout option is deprecated, use idle_timeout instead"),a.idle_timeout=a.timeout),"system"===l.sslrootcert&&(l.ssl="verify-full");let p=["idle_timeout","connect_timeout","max_lifetime","max_pipeline","backoff","keep_alive"],h={max:globalThis.Cloudflare?3:10,ssl:!1,sslnegotiation:null,idle_timeout:null,connect_timeout:30,max_lifetime:eI,max_pipeline:100,backoff:eK,keep_alive:60,prepare:!0,debug:!1,fetch_types:!0,publications:"alltables",target_session_attrs:null};return{host:Array.isArray(d)?d:d.split(",").map(e=>e.split(":")[0]),port:Array.isArray(u)?u:d.split(",").map(e=>parseInt(e.split(":")[1]||u)),path:a.path||d.indexOf("/")>-1&&d+"/.s.PGSQL."+u,database:a.database||a.db||(s.pathname||"").slice(1)||n.PGDATABASE||c,user:c,pass:a.pass||a.password||s.password||n.PGPASSWORD||"",...Object.entries(h).reduce((e,[t,r])=>{let i=t in a?a[t]:t in l?"disable"!==l[t]&&"false"!==l[t]&&l[t]:n["PG"+t.toUpperCase()]||r;return e[t]="string"==typeof i&&p.includes(t)?+i:i,e},{}),connection:{application_name:n.PGAPPNAME||"postgres.js",...a.connection,...Object.entries(l).reduce((e,[t,r])=>(t in h||(e[t]=r),e),{})},types:a.types||{},target_session_attrs:function(e,t,r){let i=e.target_session_attrs||t.searchParams.get("target_session_attrs")||r.PGTARGETSESSIONATTRS;if(!i||["read-write","read-only","primary","standby","prefer-standby"].includes(i))return i;throw Error("target_session_attrs "+i+" is not supported")}(a,s,n),onnotice:a.onnotice,onnotify:a.onnotify,onclose:a.onclose,onparameter:a.onparameter,socket:a.socket,transform:{undefined:(i=a.transform||{undefined:void 0}).undefined,column:{from:"function"==typeof i.column?i.column:i.column&&i.column.from,to:i.column&&i.column.to},value:{from:"function"==typeof i.value?i.value:i.value&&i.value.from,to:i.value&&i.value.to},row:{from:"function"==typeof i.row?i.row:i.row&&i.row.from,to:i.row&&i.row.to}},parameters:{},shared:{retries:0,typeArrayMap:{}},...A(a.types)}}(e,i),a=n.no_subscribe||function(e,t){let r=new Map,i="postgresjs_"+Math.random().toString(36).slice(2),n={},a,s,o=!1,l=c.sql=e({...t,transform:{column:{},value:{},row:{}},max:1,fetch_types:!1,idle_timeout:null,max_lifetime:null,connection:{...t.connection,replication:"database"},onclose:async function(){o||(s=null,n.pid=n.secret=void 0,p(await h(l,i,t.publications)),r.forEach(e=>e.forEach(({onsubscribe:e})=>e())))},no_subscribe:!0}),d=l.end,u=l.close;return l.end=async()=>(o=!0,s&&await new Promise(e=>(s.once("close",e),s.end())),d()),l.close=async()=>(s&&await new Promise(e=>(s.once("close",e),s.end())),u()),c;async function c(e,o,d=eg,u=eg){e=function(e){let[,t,r,i]=e.match(/^(\*|insert|update|delete)?:?([^.]+?\.?[^=]+)?=?(.+)?/i)||[];return(t||"*")+(r?":"+(-1===r.indexOf(".")?"public."+r:r):"")+(i?"="+i:"")}(e),a||(a=h(l,i,t.publications));let m={fn:o,onsubscribe:d},y=r.has(e)?r.get(e).add(m):r.set(e,new Set([m])).get(e),f=()=>{y.delete(m),0===y.size&&r.delete(e)};return a.then(e=>(p(e),d(),s&&s.on("error",u),{unsubscribe:f,state:n,sql:l}))}function p(e){s=e.stream,n.pid=e.state.pid,n.secret=e.state.secret}async function h(e,r,i){if(!i)throw Error("Missing publication names");let n=await e.unsafe(`CREATE_REPLICATION_SLOT ${r} TEMPORARY LOGICAL pgoutput NOEXPORT_SNAPSHOT`),[a]=n,s=await e.unsafe(`START_REPLICATION SLOT ${r} LOGICAL ${a.consistent_point} (proto_version '1', publication_names '${i}')`).writable(),o={lsn:Buffer.concat(a.consistent_point.split("/").map(e=>Buffer.from(("00000000"+e).slice(-8),"hex")))};return s.on("data",function(r){var i,n,a,d,u;let c;119===r[0]?(i=r.subarray(25),n=o,a=e.options.parsers,d=l,u=t.transform,Object.entries({R:e=>{let t=1,r=n[e.readUInt32BE(t)]={schema:e.toString("utf8",t+=4,t=e.indexOf(0,t))||"pg_catalog",table:e.toString("utf8",t+1,t=e.indexOf(0,t+1)),columns:Array(e.readUInt16BE(t+=2)),keys:[]};t+=2;let i=0,s;for(;t<e.length;)(s=r.columns[i++]={key:e[t++],name:u.column.from?u.column.from(e.toString("utf8",t,t=e.indexOf(0,t))):e.toString("utf8",t,t=e.indexOf(0,t)),type:e.readUInt32BE(t+=1),parser:a[e.readUInt32BE(t)],atttypmod:e.readUInt32BE(t+=4)}).key&&r.keys.push(s),t+=4},Y:()=>{},O:()=>{},B:e=>{var t;t=e.readBigInt64BE(9),n.date=new Date(Date.UTC(2e3,0,1)+Number(t/BigInt(1e3))),n.lsn=e.subarray(1,9)},I:e=>{let t=1,r=n[e.readUInt32BE(t)],{row:i}=ev(e,r.columns,t+=7,u);d(i,{command:"insert",relation:r})},D:e=>{let t=1,r=n[e.readUInt32BE(t)],i=75===e[t+=4];d(i||79===e[t]?ev(e,r.columns,t+=3,u).row:null,{command:"delete",relation:r,key:i})},U:e=>{let t=1,r=n[e.readUInt32BE(t)],i=75===e[t+=4],a=i||79===e[t]?ev(e,r.columns,t+=3,u):null;a&&(t=a.i);let{row:s}=ev(e,r.columns,t+3,u);d(s,{command:"update",relation:r,key:i,old:a&&a.row})},T:()=>{},C:()=>{}}).reduce((e,[t,r])=>(e[t.charCodeAt(0)]=r,e),{})[i[0]](i)):107===r[0]&&r[17]&&(o.lsn=r.subarray(1,9),(c=Buffer.alloc(34))[0]=114,c.fill(o.lsn,1),c.writeBigInt64BE(BigInt(Date.now()-Date.UTC(2e3,0,1))*BigInt(1e3),25),s.write(c))}),s.on("error",function(e){console.error("Unexpected error during logical streaming - reconnecting",e)}),s.on("close",e.close),{stream:s,state:n.state};function l(e,t){let r=t.relation.schema+"."+t.relation.table;m("*",e,t),m("*:"+r,e,t),t.relation.keys.length&&m("*:"+r+"="+t.relation.keys.map(t=>e[t.name]),e,t),m(t.command,e,t),m(t.command+":"+r,e,t),t.relation.keys.length&&m(t.command+":"+r+"="+t.relation.keys.map(t=>e[t.name]),e,t)}}function m(e,t,i){r.has(e)&&r.get(e).forEach(({fn:r})=>r(t,i,e))}}(eE,{...n}),u=!1,p=ee(),h=ee(),b=ee(),g=ee(),v=ee(),S=ee(),E=ee(),K=ee(),I={connecting:h,reserved:b,closed:g,ended:v,open:S,busy:E,full:K},w=[...Array(n.max)].map(()=>en(n,I,{onopen:F,onend:V,onclose:U})),k=x(function(e){return u?e.reject(d("CONNECTION_ENDED",n,n)):S.length?R(S.shift(),e):g.length?J(g.shift(),e):void(E.length?R(E.shift(),e):p.push(e))});return Object.assign(k,{get parameters(){return n.parameters},largeObject:eS.bind(null,k),subscribe:a,CLOSE:s,END:s,PostgresError:l,options:n,reserve:j,listen:_,begin:C,close:L,end:M}),k;function x(e){return e.debug=n.debug,Object.entries(n.types).reduce((e,[t,r])=>(e[t]=e=>new y(e,r.to),e),t),Object.assign(i,{types:t,typed:t,unsafe:function(t,r=[],i={}){return 2!=arguments.length||Array.isArray(r)||(i=r,r=[]),new o([t],r,e,P,{prepare:!1,...i,simple:"simple"in i?i.simple:0===r.length})},notify:T,array:function e(t,r){return Array.isArray(t)?new y(t,r||(t.length?D(t)||25:0),n.shared.typeArrayMap):e(Array.from(arguments))},json:O,file:function(t,i=[],n={}){return 2!=arguments.length||Array.isArray(i)||(n=i,i=[]),new o([],i,i=>{r.default.readFile(t,"utf8",(t,r)=>{if(t)return i.reject(t);i.strings=[r],e(i)})},P,{...n,simple:"simple"in n?n.simple:0===i.length})}}),i;function t(e,t){return new y(e,t)}function i(t,...r){return t&&Array.isArray(t.raw)?new o(t,r,e,P):"string"!=typeof t||r.length?new f(t,r):new m(n.transform.column.to?n.transform.column.to(t):t)}}async function _(e,t,r){let i={fn:t,onlisten:r},a=_.sql||(_.sql=eE({...n,max:1,idle_timeout:null,max_lifetime:null,fetch_types:!1,onclose(){Object.entries(_.channels).forEach(([e,{listeners:t}])=>{delete _.channels[e],Promise.all(t.map(t=>_(e,t.fn,t.onlisten).catch(()=>{})))})},onnotify(e,t){e in _.channels&&_.channels[e].listeners.forEach(e=>e.fn(t))}})),s=_.channels||(_.channels={});if(e in s){s[e].listeners.push(i);let t=await s[e].result;return i.onlisten&&i.onlisten(),{state:t.state,unlisten:l}}s[e]={result:a`listen ${a.unsafe('"'+e.replace(/"/g,'""')+'"')}`,listeners:[i]};let o=await s[e].result;return i.onlisten&&i.onlisten(),{state:o.state,unlisten:l};async function l(){if(e in s!=!1&&(s[e].listeners=s[e].listeners.filter(e=>e!==i),!s[e].listeners.length))return delete s[e],a`unlisten ${a.unsafe('"'+e.replace(/"/g,'""')+'"')}`}}async function T(e,t){return await k`select pg_notify(${e}, ${""+t})`}async function j(){let e=ee(),t=S.length?S.shift():await new Promise((e,t)=>{let r={reserve:e,reject:t};p.push(r),g.length&&J(g.shift(),r)});N(t,b),t.reserved=()=>e.length?t.execute(e.shift()):N(t,b),t.reserved.release=!0;let r=x(function(r){t.queue===K?e.push(r):t.execute(r)||N(t,K)});return r.release=()=>{t.reserved=null,F(t)},r}async function C(e,t){t||(t=e,e="");let r=ee(),i=0,n,a=null;try{return await k.unsafe("begin "+e.replace(/[^a-z ]/ig,""),[],{onexecute:function(e){n=e,N(e,b),e.reserved=()=>r.length?e.execute(r.shift()):N(e,b)}}).execute(),await Promise.race([s(n,t),new Promise((e,t)=>n.onclose=t)])}catch(e){throw e}async function s(e,t,n){let o,d,u=x(function(t){t.catch(e=>o||(o=e)),e.queue===K?r.push(t):e.execute(t)||N(e,K)});u.savepoint=function t(r,n){return r&&Array.isArray(r.raw)?t(e=>e.apply(e,arguments)):(1==arguments.length&&(n=r,r=null),s(e,n,"s"+i+++(r?"_"+r:"")))},u.prepare=e=>a=e.replace(/[^a-z0-9$-_. ]/gi),n&&await u`savepoint ${u(n)}`;try{if(d=await new Promise((e,r)=>{let i=t(u);Promise.resolve(Array.isArray(i)?Promise.all(i):i).then(e,r)}),o)throw o}catch(e){throw await (n?u`rollback to ${u(n)}`:u`rollback`),e instanceof l&&"25P02"===e.code&&o||e}return n||(a?await u`prepare transaction '${u.unsafe(a)}'`:await u`commit`),d}}function N(e,t){return e.queue.remove(e),t.push(e),e.queue=t,t===S?e.idleTimer.start():e.idleTimer.cancel(),e}function O(e){return new y(e,3802)}function R(e,t){return e.execute(t)?N(e,E):N(e,K)}function P(e){return new Promise((t,r)=>{e.state?e.active?en(n).cancel(e.state,t,r):e.cancelled={resolve:t,reject:r}:(p.remove(e),e.cancelled=!0,e.reject(c("57014","canceling statement due to user request")),t())})}async function M({timeout:e=null}={}){let t;return u||(await 1,u=Promise.race([new Promise(r=>null!==e&&(t=setTimeout(q,1e3*e,r))),Promise.all(w.map(e=>e.end()).concat(_.sql?_.sql.end({timeout:0}):[],a.sql?a.sql.end({timeout:0}):[]))]).then(()=>clearTimeout(t)))}async function L(){await Promise.all(w.map(e=>e.end()))}async function q(e){for(await Promise.all(w.map(e=>e.terminate()));p.length;)p.shift().reject(d("CONNECTION_DESTROYED",n));e()}function J(e,t){return N(e,h),e.connect(t),e}function V(e){N(e,v)}function F(e){if(0===p.length)return N(e,S);let t=Math.ceil(p.length/(h.length+1)),r=!0;for(;r&&p.length&&t-- >0;){let t=p.shift();if(t.reserve)return t.reserve(e);r=e.execute(t)}r?N(e,E):N(e,K)}function U(e,t){N(e,g),e.reserved=null,e.onclose&&(e.onclose(t),e.onclose=null),n.onclose&&n.onclose(e.id),p.length&&J(e,p.shift())}}function eK(e){return(.5+Math.random()/2)*Math.min(3**e/100,20)}function eI(){return 60*(30+30*Math.random())}Object.assign(eE,{PostgresError:l,toPascal:q,pascal:$,toCamel:L,camel:G,toKebab:J,kebab:Y,fromPascal:F,fromCamel:V,fromKebab:U,BigInt:{to:20,from:[20],parse:e=>BigInt(e),serialize:e=>e.toString()}}),e.s(["default",0,eE],48067)},881421,904764,e=>{"use strict";var t=e.i(338474);class r{static [t.entityKind]="ConsoleLogWriter";write(e){console.log(e)}}class i{static [t.entityKind]="DefaultLogger";writer;constructor(e){this.writer=e?.writer??new r}logQuery(e,t){let r=t.map(e=>{try{return JSON.stringify(e)}catch{return String(e)}}),i=r.length?` -- params: [${r.join(", ")}]`:"";this.writer.write(`Query: ${e}${i}`)}}class n{static [t.entityKind]="NoopLogger";logQuery(){}}e.s(["DefaultLogger",0,i,"NoopLogger",0,n],881421);class a{static [t.entityKind]="QueryPromise";[Symbol.toStringTag]="QueryPromise";catch(e){return this.then(void 0,e)}finally(e){return this.then(t=>(e?.(),t),t=>{throw e?.(),t})}then(e,t){return this.execute().then(e,t)}}e.s(["QueryPromise",0,a],904764)},289227,608311,e=>{"use strict";var t=e.i(973943),r=e.i(338474),i=e.i(302805),n=e.i(576946),a=e.i(421562);class s{constructor(e){this.table=e}static [r.entityKind]="ColumnAliasProxyHandler";get(e,t){return"table"===t?this.table:e[t]}}class o{constructor(e,t){this.alias=e,this.replaceOriginalName=t}static [r.entityKind]="TableAliasProxyHandler";get(e,i){if(i===n.Table.Symbol.IsAlias)return!0;if(i===n.Table.Symbol.Name||this.replaceOriginalName&&i===n.Table.Symbol.OriginalName)return this.alias;if(i===a.ViewBaseConfig)return{...e[a.ViewBaseConfig],name:this.alias,isAlias:!0};if(i===n.Table.Symbol.Columns){let t=e[n.Table.Symbol.Columns];if(!t)return t;let r={};return Object.keys(t).map(i=>{r[i]=new Proxy(t[i],new s(new Proxy(e,this)))}),r}let o=e[i];return(0,r.is)(o,t.Column)?new Proxy(o,new s(new Proxy(e,this))):o}}class l{constructor(e){this.alias=e}static [r.entityKind]="RelationTableAliasProxyHandler";get(e,t){return"sourceTable"===t?d(e.sourceTable,this.alias):e[t]}}function d(e,t){return new Proxy(e,new o(t,!1))}function u(e,t){return new Proxy(e,new s(new Proxy(e.table,new o(t,!1))))}function c(e,t){return new i.SQL.Aliased(p(e.sql,t),e.fieldAlias)}function p(e,n){return i.sql.join(e.queryChunks.map(e=>(0,r.is)(e,t.Column)?u(e,n):(0,r.is)(e,i.SQL)?p(e,n):(0,r.is)(e,i.SQL.Aliased)?c(e,n):e))}e.s(["ColumnAliasProxyHandler",0,s,"TableAliasProxyHandler",0,o,"aliasedTable",0,d,"aliasedTableColumn",0,u,"mapColumnsInAliasedSQLToAlias",0,c,"mapColumnsInSQLToAlias",0,p],608311);var h=e.i(801104);class m{static [r.entityKind]="SelectionProxyHandler";config;constructor(e){this.config={...e}}get(e,n){if("_"===n)return{...e._,selectedFields:new Proxy(e._.selectedFields,this)};if(n===a.ViewBaseConfig)return{...e[a.ViewBaseConfig],selectedFields:new Proxy(e[a.ViewBaseConfig].selectedFields,this)};if("symbol"==typeof n)return e[n];let l=((0,r.is)(e,h.Subquery)?e._.selectedFields:(0,r.is)(e,i.View)?e[a.ViewBaseConfig].selectedFields:e)[n];if((0,r.is)(l,i.SQL.Aliased)){if("sql"===this.config.sqlAliasedBehavior&&!l.isSelectionField)return l.sql;let e=l.clone();return e.isSelectionField=!0,e}if((0,r.is)(l,i.SQL)){if("sql"===this.config.sqlBehavior)return l;throw Error(`You tried to reference "${n}" field from a subquery, which is a raw SQL field, but it doesn't have an alias declared. Please add an alias to the field using ".as('alias')" method.`)}return(0,r.is)(l,t.Column)?this.config.alias?new Proxy(l,new s(new Proxy(l.table,new o(this.config.alias,this.config.replaceOriginalName??!1)))):l:"object"!=typeof l||null===l?l:new Proxy(l,new m(this.config))}}e.s(["SelectionProxyHandler",0,m],289227)},467844,470239,541783,351843,271168,e=>{"use strict";var t=e.i(338474);class r{constructor(e,t){this.name=e,t&&(this.as=t.as,this.for=t.for,this.to=t.to,this.using=t.using,this.withCheck=t.withCheck)}static [t.entityKind]="PgPolicy";as;for;to;using;withCheck;_linkedTable;link(e){return this._linkedTable=e,this}}e.s(["PgPolicy",0,r],467844);var i=e.i(331465);class n{static [t.entityKind]="PgPrimaryKeyBuilder";columns;name;constructor(e,t){this.columns=e,this.name=t}build(e){return new a(e,this.columns,this.name)}}class a{constructor(e,t,r){this.table=e,this.columns=t,this.name=r}static [t.entityKind]="PgPrimaryKey";columns;name;getName(){return this.name??`${this.table[i.PgTable.Symbol.Name]}_${this.columns.map(e=>e.name).join("_")}_pk`}}e.s(["PrimaryKeyBuilder",0,n],470239);let s=Symbol.for("drizzle:PgViewConfig");e.s(["PgViewConfig",0,s],541783);var o=e.i(576946);function l(e){return(e.replace(/['\u2019]/g,"").match(/[\da-z]+|[A-Z]+(?![a-z])|[A-Z][\da-z]+/g)??[]).map(e=>e.toLowerCase()).join("_")}function d(e){return(e.replace(/['\u2019]/g,"").match(/[\da-z]+|[A-Z]+(?![a-z])|[A-Z][\da-z]+/g)??[]).reduce((e,t,r)=>e+(0===r?t.toLowerCase():`${t[0].toUpperCase()}${t.slice(1)}`),"")}function u(e){return e}class c{static [t.entityKind]="CasingCache";cache={};cachedTables={};convert;constructor(e){this.convert="snake_case"===e?l:"camelCase"===e?d:u}getColumnCasing(e){if(!e.keyAsName)return e.name;let t=e.table[o.Table.Symbol.Schema]??"public",r=e.table[o.Table.Symbol.OriginalName],i=`${t}.${r}.${e.name}`;return this.cache[i]||this.cacheTable(e.table),this.cache[i]}cacheTable(e){let t=e[o.Table.Symbol.Schema]??"public",r=e[o.Table.Symbol.OriginalName],i=`${t}.${r}`;if(!this.cachedTables[i]){for(let t of Object.values(e[o.Table.Symbol.Columns])){let e=`${i}.${t.name}`;this.cache[e]=this.convert(t.name)}this.cachedTables[i]=!0}}clearCache(){this.cache={},this.cachedTables={}}}e.s(["CasingCache",0,c],351843);class p extends Error{static [t.entityKind]="DrizzleError";constructor({message:e,cause:t}){super(e),this.name="DrizzleError",this.cause=t}}class h extends Error{constructor(e,t,r){super(`Failed query: ${e}
params: ${t}`),this.query=e,this.params=t,this.cause=r,Error.captureStackTrace(this,h),r&&(this.cause=r)}}class m extends p{static [t.entityKind]="TransactionRollbackError";constructor(){super({message:"Rollback"})}}e.s(["DrizzleError",0,p,"DrizzleQueryError",0,h,"TransactionRollbackError",0,m],271168)},982987,e=>{"use strict";var t=e.i(302805);e.s(["asc",0,function(e){return t.sql`${e} asc`},"desc",0,function(e){return t.sql`${e} desc`}])},974725,e=>{"use strict";var t=e.i(48067),r=e.i(338474),i=e.i(881421),n=e.i(904764),a=e.i(289227),s=e.i(576946),o=e.i(545032),l=e.i(132250),d=e.i(331465),u=e.i(302805),c=e.i(801104),p=e.i(421562);e.i(680584),e.i(229934),e.i(985279),e.i(467844);var h=e.i(470239);e.i(364052);var m=e.i(541783),y=e.i(608311),f=e.i(351843),b=e.i(973943),g=e.i(271168),v=e.i(68658),S=e.i(600241),E=e.i(975299),K=e.i(222652),I=e.i(279906),w=e.i(955994),k=e.i(373102),x=e.i(838200),_=e.i(98986),T=e.i(982987);class A{constructor(e,t,r){this.sourceTable=e,this.referencedTable=t,this.relationName=r,this.referencedTableName=t[s.Table.Symbol.Name]}static [r.entityKind]="Relation";referencedTableName;fieldName}class j{constructor(e,t){this.table=e,this.config=t}static [r.entityKind]="Relations"}class C extends A{constructor(e,t,r,i){super(e,t,r?.relationName),this.config=r,this.isNullable=i}static [r.entityKind]="One";withFieldName(e){let t=new C(this.sourceTable,this.referencedTable,this.config,this.isNullable);return t.fieldName=e,t}}class N extends A{constructor(e,t,r){super(e,t,r?.relationName),this.config=r}static [r.entityKind]="Many";withFieldName(e){let t=new N(this.sourceTable,this.referencedTable,this.config);return t.fieldName=e,t}}function D(e){return{one:function(t,r){return new C(e,t,r,r?.fields.reduce((e,t)=>e&&t.notNull,!0)??!1)},many:function(t,r){return new N(e,t,r)}}}var O=u;class R extends O.View{static [r.entityKind]="PgViewBase"}class P{static [r.entityKind]="PgDialect";casing;constructor(e){this.casing=new f.CasingCache(e?.casing)}async migrate(e,t,r){let i="string"==typeof r?"__drizzle_migrations":r.migrationsTable??"__drizzle_migrations",n="string"==typeof r?"drizzle":r.migrationsSchema??"drizzle",a=u.sql`
			CREATE TABLE IF NOT EXISTS ${u.sql.identifier(n)}.${u.sql.identifier(i)} (
				id SERIAL PRIMARY KEY,
				hash text NOT NULL,
				created_at bigint
			)
		`;await t.execute(u.sql`CREATE SCHEMA IF NOT EXISTS ${u.sql.identifier(n)}`),await t.execute(a);let s=(await t.all(u.sql`select id, hash, created_at from ${u.sql.identifier(n)}.${u.sql.identifier(i)} order by created_at desc limit 1`))[0];await t.transaction(async t=>{for await(let r of e)if(!s||Number(s.created_at)<r.folderMillis){for(let e of r.sql)await t.execute(u.sql.raw(e));await t.execute(u.sql`insert into ${u.sql.identifier(n)}.${u.sql.identifier(i)} ("hash", "created_at") values(${r.hash}, ${r.folderMillis})`)}})}escapeName(e){return`"${e.replace(/"/g,'""')}"`}escapeParam(e){return`$${e+1}`}escapeString(e){return`'${e.replace(/'/g,"''")}'`}buildWithCTE(e){if(!e?.length)return;let t=[u.sql`with `];for(let[r,i]of e.entries())t.push(u.sql`${u.sql.identifier(i._.alias)} as (${i._.sql})`),r<e.length-1&&t.push(u.sql`, `);return t.push(u.sql` `),u.sql.join(t)}buildDeleteQuery({table:e,where:t,returning:r,withList:i}){let n=this.buildWithCTE(i),a=r?u.sql` returning ${this.buildSelection(r,{isSingleTable:!0})}`:void 0,s=t?u.sql` where ${t}`:void 0;return u.sql`${n}delete from ${e}${s}${a}`}buildUpdateSet(e,t){let i=e[s.Table.Symbol.Columns],n=Object.keys(i).filter(e=>void 0!==t[e]||i[e]?.onUpdateFn!==void 0),a=n.length;return u.sql.join(n.flatMap((e,n)=>{let s=i[e],o=s.onUpdateFn?.(),l=t[e]??((0,r.is)(o,u.SQL)?o:u.sql.param(o,s)),d=u.sql`${u.sql.identifier(this.casing.getColumnCasing(s))} = ${l}`;return n<a-1?[d,u.sql.raw(", ")]:[d]}))}buildUpdateQuery({table:e,set:t,where:r,returning:i,withList:n,from:a,joins:s}){let o=this.buildWithCTE(n),l=e[d.PgTable.Symbol.Name],c=e[d.PgTable.Symbol.Schema],p=e[d.PgTable.Symbol.OriginalName],h=l===p?void 0:l,m=u.sql`${c?u.sql`${u.sql.identifier(c)}.`:void 0}${u.sql.identifier(p)}${h&&u.sql` ${u.sql.identifier(h)}`}`,y=this.buildUpdateSet(e,t),f=a&&u.sql.join([u.sql.raw(" from "),this.buildFromTable(a)]),b=this.buildJoins(s),g=i?u.sql` returning ${this.buildSelection(i,{isSingleTable:!a})}`:void 0,v=r?u.sql` where ${r}`:void 0;return u.sql`${o}update ${m} set ${y}${f}${b}${v}${g}`}buildSelection(e,{isSingleTable:t=!1}={}){let i=e.length,n=e.flatMap(({field:e},n)=>{let a=[];if((0,r.is)(e,u.SQL.Aliased)&&e.isSelectionField)a.push(u.sql.identifier(e.fieldAlias));else if((0,r.is)(e,u.SQL.Aliased)||(0,r.is)(e,u.SQL)){let i=(0,r.is)(e,u.SQL.Aliased)?e.sql:e;t?a.push(new u.SQL(i.queryChunks.map(e=>(0,r.is)(e,v.PgColumn)?u.sql.identifier(this.casing.getColumnCasing(e)):e))):a.push(i),(0,r.is)(e,u.SQL.Aliased)&&a.push(u.sql` as ${u.sql.identifier(e.fieldAlias)}`)}else if((0,r.is)(e,b.Column))t?a.push(u.sql.identifier(this.casing.getColumnCasing(e))):a.push(e);else if((0,r.is)(e,c.Subquery)){let t=Object.entries(e._.selectedFields);if(1===t.length){let i=t[0][1],n=(0,r.is)(i,u.SQL)?i.decoder:(0,r.is)(i,b.Column)?{mapFromDriverValue:e=>i.mapFromDriverValue(e)}:i.sql.decoder;n&&(e._.sql.decoder=n)}a.push(e)}return n<i-1&&a.push(u.sql`, `),a});return u.sql.join(n)}buildJoins(e){if(!e||0===e.length)return;let t=[];for(let[i,n]of e.entries()){0===i&&t.push(u.sql` `);let a=n.table,s=n.lateral?u.sql` lateral`:void 0,o=n.on?u.sql` on ${n.on}`:void 0;if((0,r.is)(a,d.PgTable)){let e=a[d.PgTable.Symbol.Name],r=a[d.PgTable.Symbol.Schema],i=a[d.PgTable.Symbol.OriginalName],l=e===i?void 0:n.alias;t.push(u.sql`${u.sql.raw(n.joinType)} join${s} ${r?u.sql`${u.sql.identifier(r)}.`:void 0}${u.sql.identifier(i)}${l&&u.sql` ${u.sql.identifier(l)}`}${o}`)}else if((0,r.is)(a,u.View)){let e=a[p.ViewBaseConfig].name,r=a[p.ViewBaseConfig].schema,i=a[p.ViewBaseConfig].originalName,l=e===i?void 0:n.alias;t.push(u.sql`${u.sql.raw(n.joinType)} join${s} ${r?u.sql`${u.sql.identifier(r)}.`:void 0}${u.sql.identifier(i)}${l&&u.sql` ${u.sql.identifier(l)}`}${o}`)}else t.push(u.sql`${u.sql.raw(n.joinType)} join${s} ${a}${o}`);i<e.length-1&&t.push(u.sql` `)}return u.sql.join(t)}buildFromTable(e){if((0,r.is)(e,s.Table)&&e[s.Table.Symbol.IsAlias]){let t=u.sql`${u.sql.identifier(e[s.Table.Symbol.OriginalName])}`;return e[s.Table.Symbol.Schema]&&(t=u.sql`${u.sql.identifier(e[s.Table.Symbol.Schema])}.${t}`),u.sql`${t} ${u.sql.identifier(e[s.Table.Symbol.Name])}`}return e}buildSelectQuery({withList:e,fields:t,fieldsFlat:i,where:n,having:a,table:o,joins:d,orderBy:h,groupBy:m,limit:y,offset:f,lockingClause:g,distinct:v,setOperators:S}){let E,K,I,w=i??(0,l.orderSelectedFields)(t);for(let e of w){let t;if((0,r.is)(e.field,b.Column)&&(0,s.getTableName)(e.field.table)!==((0,r.is)(o,c.Subquery)?o._.alias:(0,r.is)(o,R)?o[p.ViewBaseConfig].name:(0,r.is)(o,u.SQL)?void 0:(0,s.getTableName)(o))&&(t=e.field.table,!d?.some(({alias:e})=>e===(t[s.Table.Symbol.IsAlias]?(0,s.getTableName)(t):t[s.Table.Symbol.BaseName])))){let t=(0,s.getTableName)(e.field.table);throw Error(`Your "${e.path.join("->")}" field references a column "${t}"."${e.field.name}", but the table "${t}" is not part of the query! Did you forget to join it?`)}}let k=!d||0===d.length,x=this.buildWithCTE(e);v&&(E=!0===v?u.sql` distinct`:u.sql` distinct on (${u.sql.join(v.on,u.sql`, `)})`);let _=this.buildSelection(w,{isSingleTable:k}),T=this.buildFromTable(o),A=this.buildJoins(d),j=n?u.sql` where ${n}`:void 0,C=a?u.sql` having ${a}`:void 0;h&&h.length>0&&(K=u.sql` order by ${u.sql.join(h,u.sql`, `)}`),m&&m.length>0&&(I=u.sql` group by ${u.sql.join(m,u.sql`, `)}`);let N="object"==typeof y||"number"==typeof y&&y>=0?u.sql` limit ${y}`:void 0,D=f?u.sql` offset ${f}`:void 0,O=u.sql.empty();if(g){let e=u.sql` for ${u.sql.raw(g.strength)}`;g.config.of&&e.append(u.sql` of ${u.sql.join(Array.isArray(g.config.of)?g.config.of:[g.config.of],u.sql`, `)}`),g.config.noWait?e.append(u.sql` nowait`):g.config.skipLocked&&e.append(u.sql` skip locked`),O.append(e)}let P=u.sql`${x}select${E} ${_} from ${T}${A}${j}${I}${C}${K}${N}${D}${O}`;return S.length>0?this.buildSetOperations(P,S):P}buildSetOperations(e,t){let[r,...i]=t;if(!r)throw Error("Cannot pass undefined values to any set operator");return 0===i.length?this.buildSetOperationQuery({leftSelect:e,setOperator:r}):this.buildSetOperations(this.buildSetOperationQuery({leftSelect:e,setOperator:r}),i)}buildSetOperationQuery({leftSelect:e,setOperator:{type:t,isAll:i,rightSelect:n,limit:a,orderBy:s,offset:o}}){let l,d=u.sql`(${e.getSQL()}) `,c=u.sql`(${n.getSQL()})`;if(s&&s.length>0){let e=[];for(let t of s)if((0,r.is)(t,v.PgColumn))e.push(u.sql.identifier(t.name));else if((0,r.is)(t,u.SQL)){for(let e=0;e<t.queryChunks.length;e++){let i=t.queryChunks[e];(0,r.is)(i,v.PgColumn)&&(t.queryChunks[e]=u.sql.identifier(i.name))}e.push(u.sql`${t}`)}else e.push(u.sql`${t}`);l=u.sql` order by ${u.sql.join(e,u.sql`, `)} `}let p="object"==typeof a||"number"==typeof a&&a>=0?u.sql` limit ${a}`:void 0,h=u.sql.raw(`${t} ${i?"all ":""}`),m=o?u.sql` offset ${o}`:void 0;return u.sql`${d}${h}${c}${l}${p}${m}`}buildInsertQuery({table:e,values:t,onConflict:i,returning:n,withList:a,select:o,overridingSystemValue_:l}){let d=[],c=Object.entries(e[s.Table.Symbol.Columns]).filter(([e,t])=>!t.shouldDisableInsert()),p=c.map(([,e])=>u.sql.identifier(this.casing.getColumnCasing(e)));if(o)(0,r.is)(t,u.SQL)?d.push(t):d.push(t.getSQL());else for(let[e,i]of(d.push(u.sql.raw("values ")),t.entries())){let n=[];for(let[e,t]of c){let a=i[e];if(void 0===a||(0,r.is)(a,u.Param)&&void 0===a.value)if(void 0!==t.defaultFn){let e=t.defaultFn(),i=(0,r.is)(e,u.SQL)?e:u.sql.param(e,t);n.push(i)}else if(t.default||void 0===t.onUpdateFn)n.push(u.sql`default`);else{let e=t.onUpdateFn(),i=(0,r.is)(e,u.SQL)?e:u.sql.param(e,t);n.push(i)}else n.push(a)}d.push(n),e<t.length-1&&d.push(u.sql`, `)}let h=this.buildWithCTE(a),m=u.sql.join(d),y=n?u.sql` returning ${this.buildSelection(n,{isSingleTable:!0})}`:void 0,f=i?u.sql` on conflict ${i}`:void 0,b=!0===l?u.sql`overriding system value `:void 0;return u.sql`${h}insert into ${e} ${p} ${b}${m}${f}${y}`}buildRefreshMaterializedViewQuery({view:e,concurrently:t,withNoData:r}){let i=t?u.sql` concurrently`:void 0,n=r?u.sql` with no data`:void 0;return u.sql`refresh materialized view${i} ${e}${n}`}prepareTyping(e){if((0,r.is)(e,K.PgJsonb)||(0,r.is)(e,E.PgJson))return"json";if((0,r.is)(e,I.PgNumeric))return"decimal";if((0,r.is)(e,w.PgTime))return"time";if((0,r.is)(e,k.PgTimestamp)||(0,r.is)(e,k.PgTimestampString))return"timestamp";if((0,r.is)(e,S.PgDate)||(0,r.is)(e,S.PgDateString))return"date";else if((0,r.is)(e,x.PgUUID))return"uuid";else return"none"}sqlToQuery(e,t){return e.toQuery({casing:this.casing,escapeName:this.escapeName,escapeParam:this.escapeParam,escapeString:this.escapeString,prepareTyping:this.prepareTyping,invokeSource:t})}buildRelationalQueryWithoutPK({fullSchema:e,schema:t,tableNamesMap:i,table:n,tableConfig:a,queryConfig:o,tableAlias:l,nestedQueryRelation:p,joinOn:h}){let m,f=[],v,S,E=[],K,I=[];if(!0===o)f=Object.entries(a.columns).map(([e,t])=>({dbKey:t.name,tsKey:e,field:(0,y.aliasedTableColumn)(t,l),relationTableTsKey:void 0,isJson:!1,selection:[]}));else{let n=Object.fromEntries(Object.entries(a.columns).map(([e,t])=>[e,(0,y.aliasedTableColumn)(t,l)]));if(o.where){let e="function"==typeof o.where?o.where(n,{and:_.and,between:_.between,eq:_.eq,exists:_.exists,gt:_.gt,gte:_.gte,ilike:_.ilike,inArray:_.inArray,isNull:_.isNull,isNotNull:_.isNotNull,like:_.like,lt:_.lt,lte:_.lte,ne:_.ne,not:_.not,notBetween:_.notBetween,notExists:_.notExists,notLike:_.notLike,notIlike:_.notIlike,notInArray:_.notInArray,or:_.or,sql:u.sql}):o.where;K=e&&(0,y.mapColumnsInSQLToAlias)(e,l)}let d=[],p=[];if(o.columns){let e=!1;for(let[t,r]of Object.entries(o.columns))void 0!==r&&t in a.columns&&(e||!0!==r||(e=!0),p.push(t));p.length>0&&(p=e?p.filter(e=>o.columns?.[e]===!0):Object.keys(a.columns).filter(e=>!p.includes(e)))}else p=Object.keys(a.columns);for(let e of p){let t=a.columns[e];d.push({tsKey:e,value:t})}let h=[];if(o.with&&(h=Object.entries(o.with).filter(e=>!!e[1]).map(([e,t])=>({tsKey:e,queryConfig:t,relation:a.relations[e]}))),o.extras)for(let[e,t]of Object.entries("function"==typeof o.extras?o.extras(n,{sql:u.sql}):o.extras))d.push({tsKey:e,value:(0,y.mapColumnsInAliasedSQLToAlias)(t,l)});for(let{tsKey:e,value:t}of d)f.push({dbKey:(0,r.is)(t,u.SQL.Aliased)?t.fieldAlias:a.columns[e].name,tsKey:e,field:(0,r.is)(t,b.Column)?(0,y.aliasedTableColumn)(t,l):t,relationTableTsKey:void 0,isJson:!1,selection:[]});let m="function"==typeof o.orderBy?o.orderBy(n,{sql:u.sql,asc:T.asc,desc:T.desc}):o.orderBy??[];for(let{tsKey:n,queryConfig:a,relation:d}of(Array.isArray(m)||(m=[m]),E=m.map(e=>(0,r.is)(e,b.Column)?(0,y.aliasedTableColumn)(e,l):(0,y.mapColumnsInSQLToAlias)(e,l)),v=o.limit,S=o.offset,h)){let o=function(e,t,i){if((0,r.is)(i,C)&&i.config)return{fields:i.config.fields,references:i.config.references};let n=t[(0,s.getTableUniqueName)(i.referencedTable)];if(!n)throw Error(`Table "${i.referencedTable[s.Table.Symbol.Name]}" not found in schema`);let a=e[n];if(!a)throw Error(`Table "${n}" not found in schema`);let o=i.sourceTable,l=t[(0,s.getTableUniqueName)(o)];if(!l)throw Error(`Table "${o[s.Table.Symbol.Name]}" not found in schema`);let d=[];for(let e of Object.values(a.relations))(i.relationName&&i!==e&&e.relationName===i.relationName||!i.relationName&&e.referencedTable===i.sourceTable)&&d.push(e);if(d.length>1)throw i.relationName?Error(`There are multiple relations with name "${i.relationName}" in table "${n}"`):Error(`There are multiple relations between "${n}" and "${i.sourceTable[s.Table.Symbol.Name]}". Please specify relation name`);if(d[0]&&(0,r.is)(d[0],C)&&d[0].config)return{fields:d[0].config.references,references:d[0].config.fields};throw Error(`There is not enough information to infer relation "${l}.${i.fieldName}"`)}(t,i,d),p=i[(0,s.getTableUniqueName)(d.referencedTable)],h=`${l}_${n}`,m=(0,_.and)(...o.fields.map((e,t)=>(0,_.eq)((0,y.aliasedTableColumn)(o.references[t],h),(0,y.aliasedTableColumn)(e,l)))),b=this.buildRelationalQueryWithoutPK({fullSchema:e,schema:t,tableNamesMap:i,table:e[p],tableConfig:t[p],queryConfig:(0,r.is)(d,C)?!0===a?{limit:1}:{...a,limit:1}:a,tableAlias:h,joinOn:m,nestedQueryRelation:d}),g=u.sql`${u.sql.identifier(h)}.${u.sql.identifier("data")}`.as(n);I.push({on:u.sql`true`,table:new c.Subquery(b.sql,{},h),alias:h,joinType:"left",lateral:!0}),f.push({dbKey:n,tsKey:n,field:g,relationTableTsKey:p,isJson:!0,selection:b.selection})}}if(0===f.length)throw new g.DrizzleError({message:`No fields selected for table "${a.tsName}" ("${l}")`});if(K=(0,_.and)(h,K),p){let e=u.sql`json_build_array(${u.sql.join(f.map(({field:e,tsKey:t,isJson:i})=>i?u.sql`${u.sql.identifier(`${l}_${t}`)}.${u.sql.identifier("data")}`:(0,r.is)(e,u.SQL.Aliased)?e.sql:e),u.sql`, `)})`;(0,r.is)(p,N)&&(e=u.sql`coalesce(json_agg(${e}${E.length>0?u.sql` order by ${u.sql.join(E,u.sql`, `)}`:void 0}), '[]'::json)`);let t=[{dbKey:"data",tsKey:"data",field:e.as("data"),isJson:!0,relationTableTsKey:a.tsName,selection:f}];void 0!==v||void 0!==S||E.length>0?(m=this.buildSelectQuery({table:(0,y.aliasedTable)(n,l),fields:{},fieldsFlat:[{path:[],field:u.sql.raw("*")}],where:K,limit:v,offset:S,orderBy:E,setOperators:[]}),K=void 0,v=void 0,S=void 0,E=[]):m=(0,y.aliasedTable)(n,l),m=this.buildSelectQuery({table:(0,r.is)(m,d.PgTable)?m:new c.Subquery(m,{},l),fields:{},fieldsFlat:t.map(({field:e})=>({path:[],field:(0,r.is)(e,b.Column)?(0,y.aliasedTableColumn)(e,l):e})),joins:I,where:K,limit:v,offset:S,orderBy:E,setOperators:[]})}else m=this.buildSelectQuery({table:(0,y.aliasedTable)(n,l),fields:{},fieldsFlat:f.map(({field:e})=>({path:[],field:(0,r.is)(e,b.Column)?(0,y.aliasedTableColumn)(e,l):e})),joins:I,where:K,limit:v,offset:S,orderBy:E,setOperators:[]});return{tableTsKey:a.tsName,sql:m,selection:f}}}class M{static [r.entityKind]="TypedQueryBuilder";getSelectedFields(){return this._.selectedFields}}class L{static [r.entityKind]="PgSelectBuilder";fields;session;dialect;withList=[];distinct;constructor(e){this.fields=e.fields,this.session=e.session,this.dialect=e.dialect,e.withList&&(this.withList=e.withList),this.distinct=e.distinct}authToken;setToken(e){return this.authToken=e,this}from(e){let t,i=!!this.fields;return t=this.fields?this.fields:(0,r.is)(e,c.Subquery)?Object.fromEntries(Object.keys(e._.selectedFields).map(t=>[t,e[t]])):(0,r.is)(e,R)?e[p.ViewBaseConfig].selectedFields:(0,r.is)(e,u.SQL)?{}:(0,l.getTableColumns)(e),new J({table:e,fields:t,isPartialSelect:i,session:this.session,dialect:this.dialect,withList:this.withList,distinct:this.distinct}).setToken(this.authToken)}}class q extends M{static [r.entityKind]="PgSelectQueryBuilder";_;config;joinsNotNullableMap;tableName;isPartialSelect;session;dialect;cacheConfig=void 0;usedTables=new Set;constructor({table:e,fields:t,isPartialSelect:r,session:i,dialect:n,withList:a,distinct:s}){for(const o of(super(),this.config={withList:a,table:e,fields:{...t},distinct:s,setOperators:[]},this.isPartialSelect=r,this.session=i,this.dialect=n,this._={selectedFields:t,config:this.config},this.tableName=(0,l.getTableLikeName)(e),this.joinsNotNullableMap="string"==typeof this.tableName?{[this.tableName]:!0}:{},ea(e)))this.usedTables.add(o)}getUsedTables(){return[...this.usedTables]}createJoin(e,t){return(i,n)=>{let o=this.tableName,d=(0,l.getTableLikeName)(i);for(let e of ea(i))this.usedTables.add(e);if("string"==typeof d&&this.config.joins?.some(e=>e.alias===d))throw Error(`Alias "${d}" is already used in this query`);if(!this.isPartialSelect&&(1===Object.keys(this.joinsNotNullableMap).length&&"string"==typeof o&&(this.config.fields={[o]:this.config.fields}),"string"==typeof d&&!(0,r.is)(i,u.SQL))){let e=(0,r.is)(i,c.Subquery)?i._.selectedFields:(0,r.is)(i,u.View)?i[p.ViewBaseConfig].selectedFields:i[s.Table.Symbol.Columns];this.config.fields[d]=e}if("function"==typeof n&&(n=n(new Proxy(this.config.fields,new a.SelectionProxyHandler({sqlAliasedBehavior:"sql",sqlBehavior:"sql"})))),this.config.joins||(this.config.joins=[]),this.config.joins.push({on:n,table:i,joinType:e,alias:d,lateral:t}),"string"==typeof d)switch(e){case"left":this.joinsNotNullableMap[d]=!1;break;case"right":this.joinsNotNullableMap=Object.fromEntries(Object.entries(this.joinsNotNullableMap).map(([e])=>[e,!1])),this.joinsNotNullableMap[d]=!0;break;case"cross":case"inner":this.joinsNotNullableMap[d]=!0;break;case"full":this.joinsNotNullableMap=Object.fromEntries(Object.entries(this.joinsNotNullableMap).map(([e])=>[e,!1])),this.joinsNotNullableMap[d]=!1}return this}}leftJoin=this.createJoin("left",!1);leftJoinLateral=this.createJoin("left",!0);rightJoin=this.createJoin("right",!1);innerJoin=this.createJoin("inner",!1);innerJoinLateral=this.createJoin("inner",!0);fullJoin=this.createJoin("full",!1);crossJoin=this.createJoin("cross",!1);crossJoinLateral=this.createJoin("cross",!0);createSetOperator(e,t){return r=>{let i="function"==typeof r?r(F()):r;if(!(0,l.haveSameKeys)(this.getSelectedFields(),i.getSelectedFields()))throw Error("Set operator error (union / intersect / except): selected fields are not the same or are in a different order");return this.config.setOperators.push({type:e,isAll:t,rightSelect:i}),this}}union=this.createSetOperator("union",!1);unionAll=this.createSetOperator("union",!0);intersect=this.createSetOperator("intersect",!1);intersectAll=this.createSetOperator("intersect",!0);except=this.createSetOperator("except",!1);exceptAll=this.createSetOperator("except",!0);addSetOperators(e){return this.config.setOperators.push(...e),this}where(e){return"function"==typeof e&&(e=e(new Proxy(this.config.fields,new a.SelectionProxyHandler({sqlAliasedBehavior:"sql",sqlBehavior:"sql"})))),this.config.where=e,this}having(e){return"function"==typeof e&&(e=e(new Proxy(this.config.fields,new a.SelectionProxyHandler({sqlAliasedBehavior:"sql",sqlBehavior:"sql"})))),this.config.having=e,this}groupBy(...e){if("function"==typeof e[0]){let t=e[0](new Proxy(this.config.fields,new a.SelectionProxyHandler({sqlAliasedBehavior:"alias",sqlBehavior:"sql"})));this.config.groupBy=Array.isArray(t)?t:[t]}else this.config.groupBy=e;return this}orderBy(...e){if("function"==typeof e[0]){let t=e[0](new Proxy(this.config.fields,new a.SelectionProxyHandler({sqlAliasedBehavior:"alias",sqlBehavior:"sql"}))),r=Array.isArray(t)?t:[t];this.config.setOperators.length>0?this.config.setOperators.at(-1).orderBy=r:this.config.orderBy=r}else this.config.setOperators.length>0?this.config.setOperators.at(-1).orderBy=e:this.config.orderBy=e;return this}limit(e){return this.config.setOperators.length>0?this.config.setOperators.at(-1).limit=e:this.config.limit=e,this}offset(e){return this.config.setOperators.length>0?this.config.setOperators.at(-1).offset=e:this.config.offset=e,this}for(e,t={}){return this.config.lockingClause={strength:e,config:t},this}getSQL(){return this.dialect.buildSelectQuery(this.config)}toSQL(){let{typings:e,...t}=this.dialect.sqlToQuery(this.getSQL());return t}as(e){let t=[];if(t.push(...ea(this.config.table)),this.config.joins)for(let e of this.config.joins)t.push(...ea(e.table));return new Proxy(new c.Subquery(this.getSQL(),this.config.fields,e,!1,[...new Set(t)]),new a.SelectionProxyHandler({alias:e,sqlAliasedBehavior:"alias",sqlBehavior:"error"}))}getSelectedFields(){return new Proxy(this.config.fields,new a.SelectionProxyHandler({alias:this.tableName,sqlAliasedBehavior:"alias",sqlBehavior:"error"}))}$dynamic(){return this}$withCache(e){return this.cacheConfig=void 0===e?{config:{},enable:!0,autoInvalidate:!0}:!1===e?{enable:!1}:{enable:!0,autoInvalidate:!0,...e},this}}class J extends q{static [r.entityKind]="PgSelect";_prepare(e){let{session:t,config:r,dialect:i,joinsNotNullableMap:n,authToken:a,cacheConfig:s,usedTables:d}=this;if(!t)throw Error("Cannot execute a query on a query builder. Please use a database instance instead.");let{fields:u}=r;return o.tracer.startActiveSpan("drizzle.prepareQuery",()=>{let r=(0,l.orderSelectedFields)(u),o=t.prepareQuery(i.sqlToQuery(this.getSQL()),r,e,!0,void 0,{type:"select",tables:[...d]},s);return o.joinsNotNullableMap=n,o.setToken(a)})}prepare(e){return this._prepare(e)}authToken;setToken(e){return this.authToken=e,this}execute=e=>o.tracer.startActiveSpan("drizzle.operation",()=>this._prepare().execute(e,this.authToken))}function V(e,t){return(r,i,...n)=>{let a=[i,...n].map(r=>({type:e,isAll:t,rightSelect:r}));for(let e of a)if(!(0,l.haveSameKeys)(r.getSelectedFields(),e.rightSelect.getSelectedFields()))throw Error("Set operator error (union / intersect / except): selected fields are not the same or are in a different order");return r.addSetOperators(a)}}(0,l.applyMixins)(J,[n.QueryPromise]);let F=()=>({union:U,unionAll:B,intersect:G,intersectAll:$,except:Y,exceptAll:z}),U=V("union",!1),B=V("union",!0),G=V("intersect",!1),$=V("intersect",!0),Y=V("except",!1),z=V("except",!0);class Q{static [r.entityKind]="PgQueryBuilder";dialect;dialectConfig;constructor(e){this.dialect=(0,r.is)(e,P)?e:void 0,this.dialectConfig=(0,r.is)(e,P)?void 0:e}$with=(e,t)=>{let r=this;return{as:i=>("function"==typeof i&&(i=i(r)),new Proxy(new c.WithSubquery(i.getSQL(),t??("getSelectedFields"in i?i.getSelectedFields()??{}:{}),e,!0),new a.SelectionProxyHandler({alias:e,sqlAliasedBehavior:"alias",sqlBehavior:"error"})))}};with(...e){let t=this;return{select:function(r){return new L({fields:r??void 0,session:void 0,dialect:t.getDialect(),withList:e})},selectDistinct:function(e){return new L({fields:e??void 0,session:void 0,dialect:t.getDialect(),distinct:!0})},selectDistinctOn:function(e,r){return new L({fields:r??void 0,session:void 0,dialect:t.getDialect(),distinct:{on:e}})}}}select(e){return new L({fields:e??void 0,session:void 0,dialect:this.getDialect()})}selectDistinct(e){return new L({fields:e??void 0,session:void 0,dialect:this.getDialect(),distinct:!0})}selectDistinctOn(e,t){return new L({fields:t??void 0,session:void 0,dialect:this.getDialect(),distinct:{on:e}})}getDialect(){return this.dialect||(this.dialect=new P(this.dialectConfig)),this.dialect}}class W{constructor(e,t){this.name=e,this.schema=t}static [r.entityKind]="PgDefaultViewBuilderCore";config={};with(e){return this.config.with=e,this}}class H extends W{static [r.entityKind]="PgViewBuilder";as(e){"function"==typeof e&&(e=e(new Q));let t=new a.SelectionProxyHandler({alias:this.name,sqlBehavior:"error",sqlAliasedBehavior:"alias",replaceOriginalName:!0}),r=new Proxy(e.getSelectedFields(),t);return new Proxy(new er({pgConfig:this.config,config:{name:this.name,schema:this.schema,selectedFields:r,query:e.getSQL().inlineParams()}}),t)}}class Z extends W{static [r.entityKind]="PgManualViewBuilder";columns;constructor(e,t,r){super(e,r),this.columns=(0,l.getTableColumns)((0,d.pgTable)(e,t))}existing(){return new Proxy(new er({pgConfig:void 0,config:{name:this.name,schema:this.schema,selectedFields:this.columns,query:void 0}}),new a.SelectionProxyHandler({alias:this.name,sqlBehavior:"error",sqlAliasedBehavior:"alias",replaceOriginalName:!0}))}as(e){return new Proxy(new er({pgConfig:this.config,config:{name:this.name,schema:this.schema,selectedFields:this.columns,query:e.inlineParams()}}),new a.SelectionProxyHandler({alias:this.name,sqlBehavior:"error",sqlAliasedBehavior:"alias",replaceOriginalName:!0}))}}class X{constructor(e,t){this.name=e,this.schema=t}static [r.entityKind]="PgMaterializedViewBuilderCore";config={};using(e){return this.config.using=e,this}with(e){return this.config.with=e,this}tablespace(e){return this.config.tablespace=e,this}withNoData(){return this.config.withNoData=!0,this}}class ee extends X{static [r.entityKind]="PgMaterializedViewBuilder";as(e){"function"==typeof e&&(e=e(new Q));let t=new a.SelectionProxyHandler({alias:this.name,sqlBehavior:"error",sqlAliasedBehavior:"alias",replaceOriginalName:!0}),r=new Proxy(e.getSelectedFields(),t);return new Proxy(new en({pgConfig:{with:this.config.with,using:this.config.using,tablespace:this.config.tablespace,withNoData:this.config.withNoData},config:{name:this.name,schema:this.schema,selectedFields:r,query:e.getSQL().inlineParams()}}),t)}}class et extends X{static [r.entityKind]="PgManualMaterializedViewBuilder";columns;constructor(e,t,r){super(e,r),this.columns=(0,l.getTableColumns)((0,d.pgTable)(e,t))}existing(){return new Proxy(new en({pgConfig:{tablespace:this.config.tablespace,using:this.config.using,with:this.config.with,withNoData:this.config.withNoData},config:{name:this.name,schema:this.schema,selectedFields:this.columns,query:void 0}}),new a.SelectionProxyHandler({alias:this.name,sqlBehavior:"error",sqlAliasedBehavior:"alias",replaceOriginalName:!0}))}as(e){return new Proxy(new en({pgConfig:{tablespace:this.config.tablespace,using:this.config.using,with:this.config.with,withNoData:this.config.withNoData},config:{name:this.name,schema:this.schema,selectedFields:this.columns,query:e.inlineParams()}}),new a.SelectionProxyHandler({alias:this.name,sqlBehavior:"error",sqlAliasedBehavior:"alias",replaceOriginalName:!0}))}}class er extends R{static [r.entityKind]="PgView";[m.PgViewConfig];constructor({pgConfig:e,config:t}){super(t),e&&(this[m.PgViewConfig]={with:e.with})}}let ei=Symbol.for("drizzle:PgMaterializedViewConfig");class en extends R{static [r.entityKind]="PgMaterializedView";[ei];constructor({pgConfig:e,config:t}){super(t),this[ei]={with:e?.with,using:e?.using,tablespace:e?.tablespace,withNoData:e?.withNoData}}}function ea(e){return(0,r.is)(e,d.PgTable)?[e[s.Schema]?`${e[s.Schema]}.${e[s.Table.Symbol.BaseName]}`:e[s.Table.Symbol.BaseName]]:(0,r.is)(e,c.Subquery)?e._.usedTables??[]:(0,r.is)(e,u.SQL)?e.usedTables??[]:[]}class es extends n.QueryPromise{constructor(e,t,r,i){super(),this.session=t,this.dialect=r,this.config={table:e,withList:i}}static [r.entityKind]="PgDelete";config;cacheConfig;where(e){return this.config.where=e,this}returning(e=this.config.table[s.Table.Symbol.Columns]){return this.config.returningFields=e,this.config.returning=(0,l.orderSelectedFields)(e),this}getSQL(){return this.dialect.buildDeleteQuery(this.config)}toSQL(){let{typings:e,...t}=this.dialect.sqlToQuery(this.getSQL());return t}_prepare(e){return o.tracer.startActiveSpan("drizzle.prepareQuery",()=>this.session.prepareQuery(this.dialect.sqlToQuery(this.getSQL()),this.config.returning,e,!0,void 0,{type:"delete",tables:ea(this.config.table)},this.cacheConfig))}prepare(e){return this._prepare(e)}authToken;setToken(e){return this.authToken=e,this}execute=e=>o.tracer.startActiveSpan("drizzle.operation",()=>this._prepare().execute(e,this.authToken));getSelectedFields(){return this.config.returningFields?new Proxy(this.config.returningFields,new a.SelectionProxyHandler({alias:(0,s.getTableName)(this.config.table),sqlAliasedBehavior:"alias",sqlBehavior:"error"})):void 0}$dynamic(){return this}}var eo=n;class el{constructor(e,t,r,i,n){this.table=e,this.session=t,this.dialect=r,this.withList=i,this.overridingSystemValue_=n}static [r.entityKind]="PgInsertBuilder";authToken;setToken(e){return this.authToken=e,this}overridingSystemValue(){return this.overridingSystemValue_=!0,this}values(e){if(0===(e=Array.isArray(e)?e:[e]).length)throw Error("values() must be called with at least one value");let t=e.map(e=>{let t={},i=this.table[s.Table.Symbol.Columns];for(let n of Object.keys(e)){let a=e[n];t[n]=(0,r.is)(a,u.SQL)?a:new u.Param(a,i[n])}return t});return new ed(this.table,t,this.session,this.dialect,this.withList,!1,this.overridingSystemValue_).setToken(this.authToken)}select(e){let t="function"==typeof e?e(new Q):e;if(!(0,r.is)(t,u.SQL)&&!(0,l.haveSameKeys)(this.table[s.Columns],t._.selectedFields))throw Error("Insert select error: selected fields are not the same or are in a different order compared to the table definition");return new ed(this.table,t,this.session,this.dialect,this.withList,!0)}}class ed extends eo.QueryPromise{constructor(e,t,r,i,n,a,s){super(),this.session=r,this.dialect=i,this.config={table:e,values:t,withList:n,select:a,overridingSystemValue_:s}}static [r.entityKind]="PgInsert";config;cacheConfig;returning(e=this.config.table[s.Table.Symbol.Columns]){return this.config.returningFields=e,this.config.returning=(0,l.orderSelectedFields)(e),this}onConflictDoNothing(e={}){if(void 0===e.target)this.config.onConflict=u.sql`do nothing`;else{let t="";t=Array.isArray(e.target)?e.target.map(e=>this.dialect.escapeName(this.dialect.casing.getColumnCasing(e))).join(","):this.dialect.escapeName(this.dialect.casing.getColumnCasing(e.target));let r=e.where?u.sql` where ${e.where}`:void 0;this.config.onConflict=u.sql`(${u.sql.raw(t)})${r} do nothing`}return this}onConflictDoUpdate(e){if(e.where&&(e.targetWhere||e.setWhere))throw Error('You cannot use both "where" and "targetWhere"/"setWhere" at the same time - "where" is deprecated, use "targetWhere" or "setWhere" instead.');let t=e.where?u.sql` where ${e.where}`:void 0,r=e.targetWhere?u.sql` where ${e.targetWhere}`:void 0,i=e.setWhere?u.sql` where ${e.setWhere}`:void 0,n=this.dialect.buildUpdateSet(this.config.table,(0,l.mapUpdateSet)(this.config.table,e.set)),a="";return a=Array.isArray(e.target)?e.target.map(e=>this.dialect.escapeName(this.dialect.casing.getColumnCasing(e))).join(","):this.dialect.escapeName(this.dialect.casing.getColumnCasing(e.target)),this.config.onConflict=u.sql`(${u.sql.raw(a)})${r} do update set ${n}${t}${i}`,this}getSQL(){return this.dialect.buildInsertQuery(this.config)}toSQL(){let{typings:e,...t}=this.dialect.sqlToQuery(this.getSQL());return t}_prepare(e){return o.tracer.startActiveSpan("drizzle.prepareQuery",()=>this.session.prepareQuery(this.dialect.sqlToQuery(this.getSQL()),this.config.returning,e,!0,void 0,{type:"insert",tables:ea(this.config.table)},this.cacheConfig))}prepare(e){return this._prepare(e)}authToken;setToken(e){return this.authToken=e,this}execute=e=>o.tracer.startActiveSpan("drizzle.operation",()=>this._prepare().execute(e,this.authToken));getSelectedFields(){return this.config.returningFields?new Proxy(this.config.returningFields,new a.SelectionProxyHandler({alias:(0,s.getTableName)(this.config.table),sqlAliasedBehavior:"alias",sqlBehavior:"error"})):void 0}$dynamic(){return this}}var eu=n;class ec{constructor(e,t,r,i){this.table=e,this.session=t,this.dialect=r,this.withList=i}static [r.entityKind]="PgUpdateBuilder";authToken;setToken(e){return this.authToken=e,this}set(e){return new ep(this.table,(0,l.mapUpdateSet)(this.table,e),this.session,this.dialect,this.withList).setToken(this.authToken)}}class ep extends eu.QueryPromise{constructor(e,t,r,i,n){super(),this.session=r,this.dialect=i,this.config={set:t,table:e,withList:n,joins:[]},this.tableName=(0,l.getTableLikeName)(e),this.joinsNotNullableMap="string"==typeof this.tableName?{[this.tableName]:!0}:{}}static [r.entityKind]="PgUpdate";config;tableName;joinsNotNullableMap;cacheConfig;from(e){let t=(0,l.getTableLikeName)(e);return"string"==typeof t&&(this.joinsNotNullableMap[t]=!0),this.config.from=e,this}getTableLikeFields(e){return(0,r.is)(e,d.PgTable)?e[s.Table.Symbol.Columns]:(0,r.is)(e,c.Subquery)?e._.selectedFields:e[p.ViewBaseConfig].selectedFields}createJoin(e){return(t,i)=>{let n=(0,l.getTableLikeName)(t);if("string"==typeof n&&this.config.joins.some(e=>e.alias===n))throw Error(`Alias "${n}" is already used in this query`);if("function"==typeof i){let e=this.config.from&&!(0,r.is)(this.config.from,u.SQL)?this.getTableLikeFields(this.config.from):void 0;i=i(new Proxy(this.config.table[s.Table.Symbol.Columns],new a.SelectionProxyHandler({sqlAliasedBehavior:"sql",sqlBehavior:"sql"})),e&&new Proxy(e,new a.SelectionProxyHandler({sqlAliasedBehavior:"sql",sqlBehavior:"sql"})))}if(this.config.joins.push({on:i,table:t,joinType:e,alias:n}),"string"==typeof n)switch(e){case"left":this.joinsNotNullableMap[n]=!1;break;case"right":this.joinsNotNullableMap=Object.fromEntries(Object.entries(this.joinsNotNullableMap).map(([e])=>[e,!1])),this.joinsNotNullableMap[n]=!0;break;case"inner":this.joinsNotNullableMap[n]=!0;break;case"full":this.joinsNotNullableMap=Object.fromEntries(Object.entries(this.joinsNotNullableMap).map(([e])=>[e,!1])),this.joinsNotNullableMap[n]=!1}return this}}leftJoin=this.createJoin("left");rightJoin=this.createJoin("right");innerJoin=this.createJoin("inner");fullJoin=this.createJoin("full");where(e){return this.config.where=e,this}returning(e){if(!e&&(e=Object.assign({},this.config.table[s.Table.Symbol.Columns]),this.config.from)){let t=(0,l.getTableLikeName)(this.config.from);if("string"==typeof t&&this.config.from&&!(0,r.is)(this.config.from,u.SQL)){let r=this.getTableLikeFields(this.config.from);e[t]=r}for(let t of this.config.joins){let i=(0,l.getTableLikeName)(t.table);if("string"==typeof i&&!(0,r.is)(t.table,u.SQL)){let r=this.getTableLikeFields(t.table);e[i]=r}}}return this.config.returningFields=e,this.config.returning=(0,l.orderSelectedFields)(e),this}getSQL(){return this.dialect.buildUpdateQuery(this.config)}toSQL(){let{typings:e,...t}=this.dialect.sqlToQuery(this.getSQL());return t}_prepare(e){let t=this.session.prepareQuery(this.dialect.sqlToQuery(this.getSQL()),this.config.returning,e,!0,void 0,{type:"insert",tables:ea(this.config.table)},this.cacheConfig);return t.joinsNotNullableMap=this.joinsNotNullableMap,t}prepare(e){return this._prepare(e)}authToken;setToken(e){return this.authToken=e,this}execute=e=>this._prepare().execute(e,this.authToken);getSelectedFields(){return this.config.returningFields?new Proxy(this.config.returningFields,new a.SelectionProxyHandler({alias:(0,s.getTableName)(this.config.table),sqlAliasedBehavior:"alias",sqlBehavior:"error"})):void 0}$dynamic(){return this}}var eh=u;class em extends eh.SQL{constructor(e){super(em.buildEmbeddedCount(e.source,e.filters).queryChunks),this.params=e,this.mapWith(Number),this.session=e.session,this.sql=em.buildCount(e.source,e.filters)}sql;token;static [r.entityKind]="PgCountBuilder";[Symbol.toStringTag]="PgCountBuilder";session;static buildEmbeddedCount(e,t){return eh.sql`(select count(*) from ${e}${eh.sql.raw(" where ").if(t)}${t})`}static buildCount(e,t){return eh.sql`select count(*) as count from ${e}${eh.sql.raw(" where ").if(t)}${t};`}setToken(e){return this.token=e,this}then(e,t){return Promise.resolve(this.session.count(this.sql,this.token)).then(e,t)}catch(e){return this.then(void 0,e)}finally(e){return this.then(t=>(e?.(),t),t=>{throw e?.(),t})}}var ey=n;class ef{constructor(e,t,r,i,n,a,s){this.fullSchema=e,this.schema=t,this.tableNamesMap=r,this.table=i,this.tableConfig=n,this.dialect=a,this.session=s}static [r.entityKind]="PgRelationalQueryBuilder";findMany(e){return new eb(this.fullSchema,this.schema,this.tableNamesMap,this.table,this.tableConfig,this.dialect,this.session,e||{},"many")}findFirst(e){return new eb(this.fullSchema,this.schema,this.tableNamesMap,this.table,this.tableConfig,this.dialect,this.session,e?{...e,limit:1}:{limit:1},"first")}}class eb extends ey.QueryPromise{constructor(e,t,r,i,n,a,s,o,l){super(),this.fullSchema=e,this.schema=t,this.tableNamesMap=r,this.table=i,this.tableConfig=n,this.dialect=a,this.session=s,this.config=o,this.mode=l}static [r.entityKind]="PgRelationalQuery";_prepare(e){return o.tracer.startActiveSpan("drizzle.prepareQuery",()=>{let{query:t,builtQuery:i}=this._toSQL();return this.session.prepareQuery(i,void 0,e,!0,(e,i)=>{let n=e.map(e=>(function e(t,i,n,a,s=e=>e){let o={};for(let[l,d]of a.entries())if(d.isJson){let a=i.relations[d.tsKey],u=n[l],c="string"==typeof u?JSON.parse(u):u;o[d.tsKey]=(0,r.is)(a,C)?c&&e(t,t[d.relationTableTsKey],c,d.selection,s):c.map(r=>e(t,t[d.relationTableTsKey],r,d.selection,s))}else{let e,t=s(n[l]),i=d.field;e=(0,r.is)(i,b.Column)?i:(0,r.is)(i,u.SQL)?i.decoder:i.sql.decoder,o[d.tsKey]=null===t?null:e.mapFromDriverValue(t)}return o})(this.schema,this.tableConfig,e,t.selection,i));return"first"===this.mode?n[0]:n})})}prepare(e){return this._prepare(e)}_getQuery(){return this.dialect.buildRelationalQueryWithoutPK({fullSchema:this.fullSchema,schema:this.schema,tableNamesMap:this.tableNamesMap,table:this.table,tableConfig:this.tableConfig,queryConfig:this.config,tableAlias:this.tableConfig.tsName})}getSQL(){return this._getQuery().sql}_toSQL(){let e=this._getQuery(),t=this.dialect.sqlToQuery(e.sql);return{query:e,builtQuery:t}}toSQL(){return this._toSQL().builtQuery}authToken;setToken(e){return this.authToken=e,this}execute(){return o.tracer.startActiveSpan("drizzle.operation",()=>this._prepare().execute(void 0,this.authToken))}}var eg=n;class ev extends eg.QueryPromise{constructor(e,t,r,i){super(),this.execute=e,this.sql=t,this.query=r,this.mapBatchResult=i}static [r.entityKind]="PgRaw";getSQL(){return this.sql}getQuery(){return this.query}mapResult(e,t){return t?this.mapBatchResult(e):e}_prepare(){return this}isResponseInArrayMode(){return!1}}var eS=n;class eE extends eS.QueryPromise{constructor(e,t,r){super(),this.session=t,this.dialect=r,this.config={view:e}}static [r.entityKind]="PgRefreshMaterializedView";config;concurrently(){if(void 0!==this.config.withNoData)throw Error("Cannot use concurrently and withNoData together");return this.config.concurrently=!0,this}withNoData(){if(void 0!==this.config.concurrently)throw Error("Cannot use concurrently and withNoData together");return this.config.withNoData=!0,this}getSQL(){return this.dialect.buildRefreshMaterializedViewQuery(this.config)}toSQL(){let{typings:e,...t}=this.dialect.sqlToQuery(this.getSQL());return t}_prepare(e){return o.tracer.startActiveSpan("drizzle.prepareQuery",()=>this.session.prepareQuery(this.dialect.sqlToQuery(this.getSQL()),void 0,e,!0))}prepare(e){return this._prepare(e)}authToken;setToken(e){return this.authToken=e,this}execute=e=>o.tracer.startActiveSpan("drizzle.operation",()=>this._prepare().execute(e,this.authToken))}class eK{constructor(e,t,r){if(this.dialect=e,this.session=t,this._=r?{schema:r.schema,fullSchema:r.fullSchema,tableNamesMap:r.tableNamesMap,session:t}:{schema:void 0,fullSchema:{},tableNamesMap:{},session:t},this.query={},this._.schema)for(const[i,n]of Object.entries(this._.schema))this.query[i]=new ef(r.fullSchema,this._.schema,this._.tableNamesMap,r.fullSchema[i],n,e,t);this.$cache={invalidate:async e=>{}}}static [r.entityKind]="PgDatabase";query;$with=(e,t)=>{let r=this;return{as:i=>("function"==typeof i&&(i=i(new Q(r.dialect))),new Proxy(new c.WithSubquery(i.getSQL(),t??("getSelectedFields"in i?i.getSelectedFields()??{}:{}),e,!0),new a.SelectionProxyHandler({alias:e,sqlAliasedBehavior:"alias",sqlBehavior:"error"})))}};$count(e,t){return new em({source:e,filters:t,session:this.session})}$cache;with(...e){let t=this;return{select:function(r){return new L({fields:r??void 0,session:t.session,dialect:t.dialect,withList:e})},selectDistinct:function(r){return new L({fields:r??void 0,session:t.session,dialect:t.dialect,withList:e,distinct:!0})},selectDistinctOn:function(r,i){return new L({fields:i??void 0,session:t.session,dialect:t.dialect,withList:e,distinct:{on:r}})},update:function(r){return new ec(r,t.session,t.dialect,e)},insert:function(r){return new el(r,t.session,t.dialect,e)},delete:function(r){return new es(r,t.session,t.dialect,e)}}}select(e){return new L({fields:e??void 0,session:this.session,dialect:this.dialect})}selectDistinct(e){return new L({fields:e??void 0,session:this.session,dialect:this.dialect,distinct:!0})}selectDistinctOn(e,t){return new L({fields:t??void 0,session:this.session,dialect:this.dialect,distinct:{on:e}})}update(e){return new ec(e,this.session,this.dialect)}insert(e){return new el(e,this.session,this.dialect)}delete(e){return new es(e,this.session,this.dialect)}refreshMaterializedView(e){return new eE(e,this.session,this.dialect)}authToken;execute(e){let t="string"==typeof e?u.sql.raw(e):e.getSQL(),r=this.dialect.sqlToQuery(t),i=this.session.prepareQuery(r,void 0,void 0,!1);return new ev(()=>i.execute(void 0,this.authToken),t,r,e=>i.mapResult(e,!0))}transaction(e,t){return this.session.transaction(e,t)}}class eI{static [r.entityKind]="Cache"}class ew extends eI{strategy(){return"all"}static [r.entityKind]="NoopCache";async get(e){}async put(e,t,r,i){}async onMutate(e){}}async function ek(e,t){let r=`${e}-${JSON.stringify(t)}`,i=new TextEncoder().encode(r);return[...new Uint8Array(await crypto.subtle.digest("SHA-256",i))].map(e=>e.toString(16).padStart(2,"0")).join("")}class ex{constructor(e,t,r,i){this.query=e,this.cache=t,this.queryMetadata=r,this.cacheConfig=i,t&&"all"===t.strategy()&&void 0===i&&(this.cacheConfig={enable:!0,autoInvalidate:!0}),this.cacheConfig?.enable||(this.cacheConfig=void 0)}authToken;getQuery(){return this.query}mapResult(e,t){return e}setToken(e){return this.authToken=e,this}static [r.entityKind]="PgPreparedQuery";joinsNotNullableMap;async queryWithCache(e,t,i){if(void 0===this.cache||(0,r.is)(this.cache,ew)||void 0===this.queryMetadata||this.cacheConfig&&!this.cacheConfig.enable)try{return await i()}catch(r){throw new g.DrizzleQueryError(e,t,r)}if(("insert"===this.queryMetadata.type||"update"===this.queryMetadata.type||"delete"===this.queryMetadata.type)&&this.queryMetadata.tables.length>0)try{let[e]=await Promise.all([i(),this.cache.onMutate({tables:this.queryMetadata.tables})]);return e}catch(r){throw new g.DrizzleQueryError(e,t,r)}if(!this.cacheConfig)try{return await i()}catch(r){throw new g.DrizzleQueryError(e,t,r)}if("select"===this.queryMetadata.type){let r=await this.cache.get(this.cacheConfig.tag??await ek(e,t),this.queryMetadata.tables,void 0!==this.cacheConfig.tag,this.cacheConfig.autoInvalidate);if(void 0===r){let r;try{r=await i()}catch(r){throw new g.DrizzleQueryError(e,t,r)}return await this.cache.put(this.cacheConfig.tag??await ek(e,t),r,this.cacheConfig.autoInvalidate?this.queryMetadata.tables:[],void 0!==this.cacheConfig.tag,this.cacheConfig.config),r}return r}try{return await i()}catch(r){throw new g.DrizzleQueryError(e,t,r)}}}class e_{constructor(e){this.dialect=e}static [r.entityKind]="PgSession";execute(e,t){return o.tracer.startActiveSpan("drizzle.operation",()=>o.tracer.startActiveSpan("drizzle.prepareQuery",()=>this.prepareQuery(this.dialect.sqlToQuery(e),void 0,void 0,!1)).setToken(t).execute(void 0,t))}all(e){return this.prepareQuery(this.dialect.sqlToQuery(e),void 0,void 0,!1).all()}async count(e,t){return Number((await this.execute(e,t))[0].count)}}class eT extends eK{constructor(e,t,r,i=0){super(e,t,r),this.schema=r,this.nestedIndex=i}static [r.entityKind]="PgTransaction";rollback(){throw new g.TransactionRollbackError}getTransactionConfigSQL(e){let t=[];return e.isolationLevel&&t.push(`isolation level ${e.isolationLevel}`),e.accessMode&&t.push(e.accessMode),"boolean"==typeof e.deferrable&&t.push(e.deferrable?"deferrable":"not deferrable"),u.sql.raw(t.join(" "))}setTransaction(e){return this.session.execute(u.sql`set transaction ${this.getTransactionConfigSQL(e)}`)}}class eA extends ex{constructor(e,t,r,i,n,a,s,o,l,d){super({sql:t,params:r},n,a,s),this.client=e,this.queryString=t,this.params=r,this.logger=i,this.fields=o,this._isResponseInArrayMode=l,this.customResultMapper=d}static [r.entityKind]="PostgresJsPreparedQuery";async execute(e={}){return o.tracer.startActiveSpan("drizzle.execute",async t=>{let r=(0,u.fillPlaceholders)(this.params,e);t?.setAttributes({"drizzle.query.text":this.queryString,"drizzle.query.params":JSON.stringify(r)}),this.logger.logQuery(this.queryString,r);let{fields:i,queryString:n,client:a,joinsNotNullableMap:s,customResultMapper:d}=this;if(!i&&!d)return o.tracer.startActiveSpan("drizzle.driver.execute",()=>this.queryWithCache(n,r,async()=>await a.unsafe(n,r)));let c=await o.tracer.startActiveSpan("drizzle.driver.execute",()=>(t?.setAttributes({"drizzle.query.text":n,"drizzle.query.params":JSON.stringify(r)}),this.queryWithCache(n,r,async()=>await a.unsafe(n,r).values())));return o.tracer.startActiveSpan("drizzle.mapResponse",()=>d?d(c):c.map(e=>(0,l.mapResultRow)(i,e,s)))})}all(e={}){return o.tracer.startActiveSpan("drizzle.execute",async t=>{let r=(0,u.fillPlaceholders)(this.params,e);return t?.setAttributes({"drizzle.query.text":this.queryString,"drizzle.query.params":JSON.stringify(r)}),this.logger.logQuery(this.queryString,r),o.tracer.startActiveSpan("drizzle.driver.execute",()=>(t?.setAttributes({"drizzle.query.text":this.queryString,"drizzle.query.params":JSON.stringify(r)}),this.queryWithCache(this.queryString,r,async()=>this.client.unsafe(this.queryString,r))))})}isResponseInArrayMode(){return this._isResponseInArrayMode}}class ej extends e_{constructor(e,t,r,n={}){super(t),this.client=e,this.schema=r,this.options=n,this.logger=n.logger??new i.NoopLogger,this.cache=n.cache??new ew}static [r.entityKind]="PostgresJsSession";logger;cache;prepareQuery(e,t,r,i,n,a,s){return new eA(this.client,e.sql,e.params,this.logger,this.cache,a,s,t,i,n)}query(e,t){return this.logger.logQuery(e,t),this.client.unsafe(e,t).values()}queryObjects(e,t){return this.client.unsafe(e,t)}transaction(e,t){return this.client.begin(async r=>{let i=new ej(r,this.dialect,this.schema,this.options),n=new eC(this.dialect,i,this.schema);return t&&await n.setTransaction(t),e(n)})}}class eC extends eT{constructor(e,t,r,i=0){super(e,t,r,i),this.session=t}static [r.entityKind]="PostgresJsTransaction";transaction(e){return this.session.client.savepoint(t=>{let r=new ej(t,this.dialect,this.schema,this.session.options);return e(new eC(this.dialect,r,this.schema))})}}class eN extends eK{static [r.entityKind]="PostgresJsDatabase"}function eD(e,t={}){let n,a,o=e=>e;for(let t of["1184","1082","1083","1114","1182","1185","1115","1231"])e.options.parsers[t]=o,e.options.serializers[t]=o;e.options.serializers["114"]=o,e.options.serializers["3802"]=o;let l=new P({casing:t.casing});if(!0===t.logger?n=new i.DefaultLogger:!1!==t.logger&&(n=t.logger),t.schema){let e=function(e,t){1===Object.keys(e).length&&"default"in e&&!(0,r.is)(e.default,s.Table)&&(e=e.default);let i={},n={},a={};for(let[o,l]of Object.entries(e))if((0,r.is)(l,s.Table)){let e=(0,s.getTableUniqueName)(l),t=n[e];for(let r of(i[e]=o,a[o]={tsName:o,dbName:l[s.Table.Symbol.Name],schema:l[s.Table.Symbol.Schema],columns:l[s.Table.Symbol.Columns],relations:t?.relations??{},primaryKey:t?.primaryKey??[]},Object.values(l[s.Table.Symbol.Columns])))r.primary&&a[o].primaryKey.push(r);let d=l[s.Table.Symbol.ExtraConfigBuilder]?.(l[s.Table.Symbol.ExtraConfigColumns]);if(d)for(let e of Object.values(d))(0,r.is)(e,h.PrimaryKeyBuilder)&&a[o].primaryKey.push(...e.columns)}else if((0,r.is)(l,j)){let e,r=(0,s.getTableUniqueName)(l.table),o=i[r];for(let[i,s]of Object.entries(l.config(t(l.table))))if(o){let t=a[o];t.relations[i]=s,e&&t.primaryKey.push(...e)}else r in n||(n[r]={relations:{},primaryKey:e}),n[r].relations[i]=s}return{tables:a,tableNamesMap:i}}(t.schema,D);a={fullSchema:t.schema,schema:e.tables,tableNamesMap:e.tableNamesMap}}let d=new ej(e,l,a,{logger:n,cache:t.cache}),u=new eN(l,d,a);return u.$client=e,u.$cache=t.cache,u.$cache&&(u.$cache.invalidate=t.cache?.onMutate),u}function eO(...e){if("string"==typeof e[0])return eD((0,t.default)(e[0]),e[1]);if((0,l.isConfig)(e[0])){let{connection:r,client:i,...n}=e[0];if(i)return eD(i,n);if("object"==typeof r&&void 0!==r.url){let{url:e,...i}=r;return eD((0,t.default)(e,i),n)}return eD((0,t.default)(r),n)}return eD(e[0],e[1])}(eO||(eO={})).mock=function(e){return eD({options:{parsers:{},serializers:{}}},e)},e.s(["drizzle",0,eO],974725)},825403,e=>{"use strict";var t=e.i(974725),r=e.i(48067);e.i(331945);var i=e.i(482229),n=e.i(1822),a=e.i(701331),s=e.i(460405),o=e.i(889888),l=e.i(536445),d=e.i(31375),u=e.i(18712),c=e.i(822501),p=e.i(161833),h=e.i(310808),m=e.i(689838),y=e.i(915946),f=e.i(229845),b=e.i(525740),g=e.i(57143),v=e.i(981136),S=e.i(840214),E=e.i(267423),K=e.i(237120),I=e.i(395747),w=e.i(906025),k=e.i(22005),x=e.i(210474),_=e.i(453349),T=e.i(615137),A=e.i(462768),j=e.i(304797),C=e.i(2522),N=e.i(617430),D=e.i(175505),O=e.i(81712),R=e.i(97515),P=e.i(31904),M=e.i(196049),L=e.i(44276),q=e.i(501709),J=e.i(118858),V=e.i(389250),F=e.i(158812),U=e.i(255019),B=e.i(432215),G=e.i(928282),$=e.i(439597),Y=e.i(272409),z=e.i(539733),Q=e.i(721602),W=e.i(625122),H=e.i(565989),Z=e.i(77119),X=e.i(753270),ee=e.i(164295),et=e.i(407133),er=e.i(707784),ei=e.i(687244),en=e.i(387048),ea=e.i(729665),es=e.i(611957),eo=e.i(17029),el=e.i(282149),ed=e.i(551768),eu=e.i(120886),ec=e.i(131911),ep=e.i(936915),eh=e.i(447269),em=e.i(29194),ey=e.i(985807),ef=e.i(462679),eb=e.i(940095),eg=e.i(819684),ev=e.i(930380),eS=e.i(766278),eE=e.i(753007),eK=e.i(346766),eI=e.i(283746),ew=e.i(41740),ek=e.i(610766),ex=e.i(248341),e_=e.i(73616),eT=e.i(867814),eA=e.i(517100),ej=e.i(581277),eC=e.i(134829),eN=e.i(670899),eD=e.i(973440);e.s(["ACHIEVEMENT_TYPE_VALUES",()=>i.ACHIEVEMENT_TYPE_VALUES,"ALERT_FREQUENCY_VALUES",()=>i.ALERT_FREQUENCY_VALUES,"BADGE_CATEGORY_VALUES",()=>i.BADGE_CATEGORY_VALUES,"BADGE_TIER_VALUES",()=>i.BADGE_TIER_VALUES,"BADGE_TYPE_VALUES",()=>i.BADGE_TYPE_VALUES,"BUSINESS_ATTRIBUTE_BADGE_VALUES",()=>i.BUSINESS_ATTRIBUTE_BADGE_VALUES,"BUSINESS_CATEGORY_VALUES",()=>i.BUSINESS_CATEGORY_VALUES,"BUSINESS_DOCUMENT_REVIEW_STATUS_VALUES",()=>i.BUSINESS_DOCUMENT_REVIEW_STATUS_VALUES,"BUSINESS_DOCUMENT_TYPE_VALUES",()=>i.BUSINESS_DOCUMENT_TYPE_VALUES,"BUSINESS_OWNER_DESIGNATION_VALUES",()=>i.BUSINESS_OWNER_DESIGNATION_VALUES,"BUSINESS_TYPE_VALUES",()=>i.BUSINESS_TYPE_VALUES,"BUSINESS_VERIFICATION_LEVEL_VALUES",()=>i.BUSINESS_VERIFICATION_LEVEL_VALUES,"BUSINESS_VERIFICATION_STATUS_VALUES",()=>i.BUSINESS_VERIFICATION_STATUS_VALUES,"CAREER_LEVEL_VALUES",()=>i.CAREER_LEVEL_VALUES,"CERTIFICATE_CATEGORY_VALUES",()=>i.CERTIFICATE_CATEGORY_VALUES,"CHURN_RISK_VALUES",()=>i.CHURN_RISK_VALUES,"CITATION_STATUS_VALUES",()=>eC.CITATION_STATUS_VALUES,"CLASSIFIED_CATEGORY_VALUES",()=>i.CLASSIFIED_CATEGORY_VALUES,"CLASSIFIED_CONDITION_VALUES",()=>i.CLASSIFIED_CONDITION_VALUES,"CLASSIFIED_STATUS_VALUES",()=>i.CLASSIFIED_STATUS_VALUES,"COMMUNICATION_STYLE_VALUES",()=>i.COMMUNICATION_STYLE_VALUES,"COMPLIANCE_CHECK_TYPE_VALUES",()=>i.COMPLIANCE_CHECK_TYPE_VALUES,"COMPLIANCE_STATUS_VALUES",()=>i.COMPLIANCE_STATUS_VALUES,"DOCUMENT_VAULT_TYPE_VALUES",()=>i.DOCUMENT_VAULT_TYPE_VALUES,"EMAIL_CAMPAIGN_TYPE_VALUES",()=>i.EMAIL_CAMPAIGN_TYPE_VALUES,"FEATURED_TYPE_VALUES",()=>i.FEATURED_TYPE_VALUES,"FEED_ITEM_TYPE_VALUES",()=>i.FEED_ITEM_TYPE_VALUES,"FRAUD_FLAG_TYPE_VALUES",()=>i.FRAUD_FLAG_TYPE_VALUES,"FREELANCE_SERVICE_TYPE_VALUES",()=>i.FREELANCE_SERVICE_TYPE_VALUES,"GMB_SYNC_STATUS_VALUES",()=>i.GMB_SYNC_STATUS_VALUES,"IDENTITY_VERIFICATION_STATUS_VALUES",()=>i.IDENTITY_VERIFICATION_STATUS_VALUES,"IDENTITY_VERIFICATION_TYPE_VALUES",()=>i.IDENTITY_VERIFICATION_TYPE_VALUES,"INQUIRY_OUTCOME_VALUES",()=>i.INQUIRY_OUTCOME_VALUES,"INQUIRY_SOURCE_VALUES",()=>i.INQUIRY_SOURCE_VALUES,"JOB_EXPERIENCE_LEVEL_VALUES",()=>i.JOB_EXPERIENCE_LEVEL_VALUES,"JOB_REMOTE_VALUES",()=>i.JOB_REMOTE_VALUES,"JOB_TYPE_VALUES",()=>i.JOB_TYPE_VALUES,"KERALA_DISTRICT_VALUES",()=>i.KERALA_DISTRICT_VALUES,"LLH_STATUS_VALUES",()=>i.LLH_STATUS_VALUES,"LOCALE_VALUES",()=>i.LOCALE_VALUES,"MOQ_UNIT_VALUES",()=>i.MOQ_UNIT_VALUES,"NEWSLETTER_CAMPAIGN_STATUS_VALUES",()=>i.NEWSLETTER_CAMPAIGN_STATUS_VALUES,"NOTICE_PERIOD_VALUES",()=>i.NOTICE_PERIOD_VALUES,"NOTIFICATION_TYPE_VALUES",()=>i.NOTIFICATION_TYPE_VALUES,"PRICE_TIER_VALUES",()=>i.PRICE_TIER_VALUES,"PROFESSIONAL_ROLE_VALUES",()=>i.PROFESSIONAL_ROLE_VALUES,"PROFESSION_CATEGORY_VALUES",()=>i.PROFESSION_CATEGORY_VALUES,"PROFILE_IMPORT_STATUS_VALUES",()=>i.PROFILE_IMPORT_STATUS_VALUES,"PROFILE_VISIBILITY_VALUES",()=>i.PROFILE_VISIBILITY_VALUES,"QUOTE_URGENCY_VALUES",()=>i.QUOTE_URGENCY_VALUES,"RECOMMENDATION_TYPE_VALUES",()=>i.RECOMMENDATION_TYPE_VALUES,"REFERENCE_REQUEST_STATUS_VALUES",()=>i.REFERENCE_REQUEST_STATUS_VALUES,"RELOCATION_PREFERENCE_VALUES",()=>i.RELOCATION_PREFERENCE_VALUES,"REVIEW_BADGE_TYPE_VALUES",()=>c.REVIEW_BADGE_TYPE_VALUES,"REVIEW_FLAGGED_REASON_VALUES",()=>i.REVIEW_FLAGGED_REASON_VALUES,"REVIEW_MODERATION_STATUS_VALUES",()=>i.REVIEW_MODERATION_STATUS_VALUES,"SEARCH_ANALYTICS_ENTITY_VALUES",()=>eD.SEARCH_ANALYTICS_ENTITY_VALUES,"SERVICE_BOOKING_STATUS_VALUES",()=>i.SERVICE_BOOKING_STATUS_VALUES,"SETTING_CATEGORY_VALUES",()=>i.SETTING_CATEGORY_VALUES,"SKILL_PROFICIENCY_VALUES",()=>i.SKILL_PROFICIENCY_VALUES,"SOCIAL_PLATFORM_VALUES",()=>i.SOCIAL_PLATFORM_VALUES,"SUPPLIER_TYPE_VALUES",()=>i.SUPPLIER_TYPE_VALUES,"THIRTY_DAYS_MS",()=>ep.THIRTY_DAYS_MS,"TIMELINE_ENTRY_TYPE_VALUES",()=>i.TIMELINE_ENTRY_TYPE_VALUES,"TRANSACTION_STATUS_VALUES",()=>i.TRANSACTION_STATUS_VALUES,"TRUST_TIER_VALUES",()=>i.TRUST_TIER_VALUES,"UAE_AREA_VALUES",()=>i.UAE_AREA_VALUES,"UAE_EMIRATE_VALUES",()=>i.UAE_EMIRATE_VALUES,"VERIFIED_BY_METHOD_VALUES",()=>i.VERIFIED_BY_METHOD_VALUES,"WORK_STYLE_VALUES",()=>i.WORK_STYLE_VALUES,"account",()=>n.account,"achievementMilestones",()=>ef.achievementMilestones,"achievementTypeEnum",()=>i.achievementTypeEnum,"adPackageEnum",()=>i.adPackageEnum,"adPlacementEnum",()=>i.adPlacementEnum,"adStatusEnum",()=>i.adStatusEnum,"adTypeEnum",()=>i.adTypeEnum,"admGroupRegistrations",()=>y.admGroupRegistrations,"adminAuditLogs",()=>ex.adminAuditLogs,"ads",()=>u.ads,"adsPageContent",()=>u.adsPageContent,"alertFrequencyEnum",()=>i.alertFrequencyEnum,"badgeCategoryEnum",()=>i.badgeCategoryEnum,"badgeTierEnum",()=>i.badgeTierEnum,"badgeTypeEnum",()=>i.badgeTypeEnum,"badges",()=>ea.badges,"bookmarks",()=>ev.bookmarks,"businessAttributeBadgeTypeEnum",()=>i.businessAttributeBadgeTypeEnum,"businessAttributeBadges",()=>eS.businessAttributeBadges,"businessCategories",()=>ej.businessCategories,"businessCategoryEnum",()=>i.businessCategoryEnum,"businessCitations",()=>eC.businessCitations,"businessDocumentReviewStatusEnum",()=>i.businessDocumentReviewStatusEnum,"businessDocumentTypeEnum",()=>i.businessDocumentTypeEnum,"businessDocuments",()=>E.businessDocuments,"businessFavorites",()=>eg.businessFavorites,"businessGoogleProfile",()=>H.businessGoogleProfile,"businessLocations",()=>K.businessLocations,"businessOwnerDesignationEnum",()=>i.businessOwnerDesignationEnum,"businessOwners",()=>I.businessOwners,"businessProfileViews",()=>eI.businessProfileViews,"businessQa",()=>P.businessQa,"businessRegistrationDrafts",()=>ej.businessRegistrationDrafts,"businessReviews",()=>R.businessReviews,"businessStatusEnum",()=>i.businessStatusEnum,"businessTourScenes",()=>eE.businessTourScenes,"businessTypeEnum",()=>i.businessTypeEnum,"businessVerificationLevelEnum",()=>i.businessVerificationLevelEnum,"businessVerificationStatusEnum",()=>i.businessVerificationStatusEnum,"businessViewSnapshots",()=>ew.businessViewSnapshots,"businesses",()=>c.businesses,"careerLevelEnum",()=>i.careerLevelEnum,"careerSuggestions",()=>ed.careerSuggestions,"careerTimeline",()=>en.careerTimeline,"caseStudies",()=>M.caseStudies,"certificateCategoryEnum",()=>i.certificateCategoryEnum,"certifications",()=>q.certifications,"churnRiskEnum",()=>i.churnRiskEnum,"citationStatusEnum",()=>eC.citationStatusEnum,"classifiedCategoryEnum",()=>i.classifiedCategoryEnum,"classifiedConditionEnum",()=>i.classifiedConditionEnum,"classifiedRatings",()=>f.classifiedRatings,"classifiedStatusEnum",()=>i.classifiedStatusEnum,"classifieds",()=>m.classifieds,"communicationStyleEnum",()=>i.communicationStyleEnum,"complianceAudits",()=>k.complianceAudits,"complianceCheckTypeEnum",()=>i.complianceCheckTypeEnum,"complianceStatusEnum",()=>i.complianceStatusEnum,"contentBlocks",()=>d.contentBlocks,"contentSectionEnum",()=>i.contentSectionEnum,"conversations",()=>N.conversations,"documentVault",()=>x.documentVault,"documentVaultTypeEnum",()=>i.documentVaultTypeEnum,"emailCampaignLogs",()=>A.emailCampaignLogs,"emailCampaignTypeEnum",()=>i.emailCampaignTypeEnum,"eventCategoryEnum",()=>i.eventCategoryEnum,"eventStatusEnum",()=>i.eventStatusEnum,"eventTypeEnum",()=>i.eventTypeEnum,"events",()=>s.events,"favorites",()=>b.favorites,"featuredBusinesses",()=>W.featuredBusinesses,"featuredTypeEnum",()=>i.featuredTypeEnum,"feedItemTypeEnum",()=>i.feedItemTypeEnum,"feedItems",()=>el.feedItems,"fraudFlagTypeEnum",()=>i.fraudFlagTypeEnum,"fraudFlags",()=>O.fraudFlags,"freelanceServiceTypeEnum",()=>i.freelanceServiceTypeEnum,"galleryImages",()=>o.galleryImages,"gmbSyncStatusEnum",()=>i.gmbSyncStatusEnum,"identityVerificationStatusEnum",()=>i.identityVerificationStatusEnum,"identityVerificationTypeEnum",()=>i.identityVerificationTypeEnum,"industries",()=>z.industries,"inquiries",()=>Q.inquiries,"inquiryOutcomeEnum",()=>i.inquiryOutcomeEnum,"inquirySourceEnum",()=>i.inquirySourceEnum,"jobApplicationClicks",()=>et.jobApplicationClicks,"jobApplyMethodEnum",()=>i.jobApplyMethodEnum,"jobExperienceLevelEnum",()=>i.jobExperienceLevelEnum,"jobRemoteEnum",()=>i.jobRemoteEnum,"jobSalaryPeriodEnum",()=>i.jobSalaryPeriodEnum,"jobStatusEnum",()=>i.jobStatusEnum,"jobTypeEnum",()=>i.jobTypeEnum,"jobs",()=>p.jobs,"licenses",()=>E.licenses,"llhRegistrations",()=>h.llhRegistrations,"llhStatusEnum",()=>i.llhStatusEnum,"localeEnum",()=>i.localeEnum,"memberBadges",()=>ea.memberBadges,"memberSkills",()=>S.memberSkills,"memberViewLog",()=>ee.memberViewLog,"members",()=>l.members,"membershipStatusEnum",()=>i.membershipStatusEnum,"membershipTypeEnum",()=>i.membershipTypeEnum,"messages",()=>N.messages,"moqUnitEnum",()=>i.moqUnitEnum,"newsletterCampaignStatusEnum",()=>i.newsletterCampaignStatusEnum,"newsletterCampaigns",()=>e_.newsletterCampaigns,"newsletterSubscribers",()=>e_.newsletterSubscribers,"noticePeriodEnum",()=>i.noticePeriodEnum,"notificationPreferences",()=>eb.notificationPreferences,"notificationTypeEnum",()=>i.notificationTypeEnum,"notifications",()=>eb.notifications,"personalityProfiles",()=>ei.personalityProfiles,"photoHashes",()=>O.photoHashes,"postCategoryEnum",()=>i.postCategoryEnum,"postStatusEnum",()=>i.postStatusEnum,"posts",()=>a.posts,"priceHistory",()=>C.priceHistory,"priceTierEnum",()=>i.priceTierEnum,"productCategories",()=>F.productCategories,"products",()=>U.products,"professionCategoryEnum",()=>i.professionCategoryEnum,"professionalRoleEnum",()=>i.professionalRoleEnum,"professions",()=>eA.professions,"profileAiSuggestions",()=>Z.profileAiSuggestions,"profileEmbeddings",()=>es.profileEmbeddings,"profileEngagementMetrics",()=>er.profileEngagementMetrics,"profileImportStatusEnum",()=>i.profileImportStatusEnum,"profileImports",()=>ec.profileImports,"profileStrengthLog",()=>X.profileStrengthLog,"profileTrustScores",()=>eh.profileTrustScores,"profileViews",()=>em.profileViews,"profileVisibilityEnum",()=>i.profileVisibilityEnum,"pushSubscriptions",()=>eN.pushSubscriptions,"pwaInstallEvents",()=>eN.pwaInstallEvents,"pwaOfflineSessions",()=>eN.pwaOfflineSessions,"quoteRequests",()=>B.quoteRequests,"quoteUrgencyEnum",()=>i.quoteUrgencyEnum,"quotes",()=>G.quotes,"recommendationTypeEnum",()=>i.recommendationTypeEnum,"recommendations",()=>eo.recommendations,"referenceRequestStatusEnum",()=>i.referenceRequestStatusEnum,"referenceRequests",()=>ep.referenceRequests,"relocationPreferenceEnum",()=>i.relocationPreferenceEnum,"reviewFlaggedReasonEnum",()=>i.reviewFlaggedReasonEnum,"reviewHelpfulVotes",()=>eK.reviewHelpfulVotes,"reviewModerationStatusEnum",()=>i.reviewModerationStatusEnum,"savedSearches",()=>g.savedSearches,"searchAlerts",()=>v.searchAlerts,"searchAnalyticsLog",()=>eD.searchAnalyticsLog,"searchHistory",()=>ek.searchHistory,"searchQueryLog",()=>$.searchQueryLog,"sellerPerformance",()=>j.sellerPerformance,"serviceAvailability",()=>J.serviceAvailability,"serviceBookingStatusEnum",()=>i.serviceBookingStatusEnum,"serviceBookings",()=>V.serviceBookings,"servicePhotos",()=>L.servicePhotos,"services",()=>L.services,"session",()=>n.session,"settingCategoryEnum",()=>i.settingCategoryEnum,"siteSettings",()=>eT.siteSettings,"skillEndorsements",()=>ey.skillEndorsements,"skillProficiencyEnum",()=>i.skillProficiencyEnum,"skills",()=>S.skills,"socialLinks",()=>_.socialLinks,"socialPlatformEnum",()=>i.socialPlatformEnum,"timelineEntryTypeEnum",()=>i.timelineEntryTypeEnum,"transactionStatusEnum",()=>i.transactionStatusEnum,"transactions",()=>D.transactions,"trustTierEnum",()=>i.trustTierEnum,"twoFactor",()=>n.twoFactor,"uaeAreaEnum",()=>i.uaeAreaEnum,"user",()=>n.user,"userComplianceStatus",()=>k.userComplianceStatus,"userPreferences",()=>T.userPreferences,"userRoleEnum",()=>i.userRoleEnum,"verification",()=>n.verification,"verificationBadges",()=>w.verificationBadges,"verificationRequests",()=>eu.verificationRequests,"verifiedByMethodEnum",()=>i.verifiedByMethodEnum,"webVitalsLog",()=>Y.webVitalsLog,"workStyleEnum",()=>i.workStyleEnum],652361);var eO=e.i(652361);let eR=process.env.DATABASE_URL;if(!eR)throw Error("DATABASE_URL is not set");let eP=(0,r.default)(eR),eM=(0,t.drizzle)(eP,{schema:eO,logger:"true"===process.env.DEBUG_SQL&&new class{logQuery(e,t){console.log(`[sql] ${e}`,t.length?t:"")}}});e.s(["db",0,eM],825403)}];

//# sourceMappingURL=_1qqgsg9._.js.map