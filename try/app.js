"use strict";
const V = (() => {
var e,n,_,t,o,r,u,l={},i=[],c=/acit|ex(?:s|g|n|p|$)|rph|grid|ows|mnc|ntw|ine[ch]|zoo|^ord|itera/i;function s(e,n){for(var _ in n)e[_]=n[_];return e}function f(e){var n=e.parentNode;n&&n.removeChild(e)}function a(n,_,t){var o,r,u,l={};for(u in _)"key"==u?o=_[u]:"ref"==u?r=_[u]:l[u]=_[u];if(arguments.length>2&&(l.children=arguments.length>3?e.call(arguments,2):t),"function"==typeof n&&null!=n.defaultProps)for(u in n.defaultProps)void 0===l[u]&&(l[u]=n.defaultProps[u]);return p(n,l,o,r,null)}function p(e,t,o,r,u){var l={type:e,props:t,key:o,ref:r,__k:null,__:null,__b:0,__e:null,__d:void 0,__c:null,__h:null,constructor:void 0,__v:null==u?++_:u};return null!=n.vnode&&n.vnode(l),l}function h(e){return e.children}function d(e,n){this.props=e,this.context=n}function v(e,n){if(null==n)return e.__?v(e.__,e.__.__k.indexOf(e)+1):null;for(var _;n<e.__k.length;n++)if(null!=(_=e.__k[n])&&null!=_.__e)return _.__e;return"function"==typeof e.type?v(e):null}function y(e){var n,_;if(null!=(e=e.__)&&null!=e.__c){for(e.__e=e.__c.base=null,n=0;n<e.__k.length;n++)if(null!=(_=e.__k[n])&&null!=_.__e){e.__e=e.__c.base=_.__e;break}return y(e)}}function m(e){(!e.__d&&(e.__d=!0)&&t.push(e)&&!g.__r++||r!==n.debounceRendering)&&((r=n.debounceRendering)||o)(g)}function g(){for(var e;g.__r=t.length;)e=t.sort(function(e,n){return e.__v.__b-n.__v.__b}),t=[],e.some(function(e){var n,_,t,o,r,u;e.__d&&(r=(o=(n=e).__v).__e,(u=n.__P)&&(_=[],(t=s({},o)).__v=o.__v+1,P(u,o,t,n.__n,void 0!==u.ownerSVGElement,null!=o.__h?[r]:null,_,null==r?v(o):r,o.__h),D(_,o),o.__e!=r&&y(o)))})}function k(e,n,_,t,o,r,u,c,s,f){var a,d,y,m,g,k,x,H=t&&t.__k||i,E=H.length;for(_.__k=[],a=0;a<n.length;a++)if(null!=(m=_.__k[a]=null==(m=n[a])||"boolean"==typeof m?null:"string"==typeof m||"number"==typeof m||"bigint"==typeof m?p(null,m,null,null,m):Array.isArray(m)?p(h,{children:m},null,null,null):m.__b>0?p(m.type,m.props,m.key,null,m.__v):m)){if(m.__=_,m.__b=_.__b+1,null===(y=H[a])||y&&m.key==y.key&&m.type===y.type)H[a]=void 0;else for(d=0;d<E;d++){if((y=H[d])&&m.key==y.key&&m.type===y.type){H[d]=void 0;break}y=null}P(e,m,y=y||l,o,r,u,c,s,f),g=m.__e,(d=m.ref)&&y.ref!=d&&(x||(x=[]),y.ref&&x.push(y.ref,null,m),x.push(d,m.__c||g,m)),null!=g?(null==k&&(k=g),"function"==typeof m.type&&null!=m.__k&&m.__k===y.__k?m.__d=s=b(m,s,e):s=C(e,m,y,H,g,s),f||"option"!==_.type?"function"==typeof _.type&&(_.__d=s):e.value=""):s&&y.__e==s&&s.parentNode!=e&&(s=v(y))}for(_.__e=k,a=E;a--;)null!=H[a]&&("function"==typeof _.type&&null!=H[a].__e&&H[a].__e==_.__d&&(_.__d=v(t,a+1)),U(H[a],H[a]));if(x)for(a=0;a<x.length;a++)T(x[a],x[++a],x[++a])}function b(e,n,_){var t,o;for(t=0;t<e.__k.length;t++)(o=e.__k[t])&&(o.__=e,n="function"==typeof o.type?b(o,n,_):C(_,o,o,e.__k,o.__e,n));return n}function C(e,n,_,t,o,r){var u,l,i;if(void 0!==n.__d)u=n.__d,n.__d=void 0;else if(null==_||o!=r||null==o.parentNode)e:if(null==r||r.parentNode!==e)e.appendChild(o),u=null;else{for(l=r,i=0;(l=l.nextSibling)&&i<t.length;i+=2)if(l==o)break e;e.insertBefore(o,r),u=r}return void 0!==u?u:o.nextSibling}function x(e,n,_){"-"===n[0]?e.setProperty(n,_):e[n]=null==_?"":"number"!=typeof _||c.test(n)?_:_+"px"}function H(e,n,_,t,o){var r;e:if("style"===n)if("string"==typeof _)e.style.cssText=_;else{if("string"==typeof t&&(e.style.cssText=t=""),t)for(n in t)_&&n in _||x(e.style,n,"");if(_)for(n in _)t&&_[n]===t[n]||x(e.style,n,_[n])}else if("o"===n[0]&&"n"===n[1])r=n!==(n=n.replace(/Capture$/,"")),n=n.toLowerCase()in e?n.toLowerCase().slice(2):n.slice(2),e.l||(e.l={}),e.l[n+r]=_,_?t||e.addEventListener(n,r?S:E,r):e.removeEventListener(n,r?S:E,r);else if("dangerouslySetInnerHTML"!==n){if(o)n=n.replace(/xlink[H:h]/,"h").replace(/sName$/,"s");else if("href"!==n&&"list"!==n&&"form"!==n&&"tabIndex"!==n&&"download"!==n&&n in e)try{e[n]=null==_?"":_;break e}catch(e){}"function"==typeof _||(null!=_&&(!1!==_||"a"===n[0]&&"r"===n[1])?e.setAttribute(n,_):e.removeAttribute(n))}}function E(e){this.l[e.type+!1](n.event?n.event(e):e)}function S(e){this.l[e.type+!0](n.event?n.event(e):e)}function P(e,_,t,o,r,u,l,i,c){var f,a,p,v,y,m,g,b,C,x,H,E=_.type;if(void 0!==_.constructor)return null;null!=t.__h&&(c=t.__h,i=_.__e=t.__e,_.__h=null,u=[i]),(f=n.__b)&&f(_);try{e:if("function"==typeof E){if(b=_.props,C=(f=E.contextType)&&o[f.__c],x=f?C?C.props.value:f.__:o,t.__c?g=(a=_.__c=t.__c).__=a.__E:("prototype"in E&&E.prototype.render?_.__c=a=new E(b,x):(_.__c=a=new d(b,x),a.constructor=E,a.render=A),C&&C.sub(a),a.props=b,a.state||(a.state={}),a.context=x,a.__n=o,p=a.__d=!0,a.__h=[]),null==a.__s&&(a.__s=a.state),null!=E.getDerivedStateFromProps&&(a.__s==a.state&&(a.__s=s({},a.__s)),s(a.__s,E.getDerivedStateFromProps(b,a.__s))),v=a.props,y=a.state,p)null==E.getDerivedStateFromProps&&null!=a.componentWillMount&&a.componentWillMount(),null!=a.componentDidMount&&a.__h.push(a.componentDidMount);else{if(null==E.getDerivedStateFromProps&&b!==v&&null!=a.componentWillReceiveProps&&a.componentWillReceiveProps(b,x),!a.__e&&null!=a.shouldComponentUpdate&&!1===a.shouldComponentUpdate(b,a.__s,x)||_.__v===t.__v){a.props=b,a.state=a.__s,_.__v!==t.__v&&(a.__d=!1),a.__v=_,_.__e=t.__e,_.__k=t.__k,_.__k.forEach(function(e){e&&(e.__=_)}),a.__h.length&&l.push(a);break e}null!=a.componentWillUpdate&&a.componentWillUpdate(b,a.__s,x),null!=a.componentDidUpdate&&a.__h.push(function(){a.componentDidUpdate(v,y,m)})}a.context=x,a.props=b,a.state=a.__s,(f=n.__r)&&f(_),a.__d=!1,a.__v=_,a.__P=e,f=a.render(a.props,a.state,a.context),a.state=a.__s,null!=a.getChildContext&&(o=s(s({},o),a.getChildContext())),p||null==a.getSnapshotBeforeUpdate||(m=a.getSnapshotBeforeUpdate(v,y)),H=null!=f&&f.type===h&&null==f.key?f.props.children:f,k(e,Array.isArray(H)?H:[H],_,t,o,r,u,l,i,c),a.base=_.__e,_.__h=null,a.__h.length&&l.push(a),g&&(a.__E=a.__=null),a.__e=!1}else null==u&&_.__v===t.__v?(_.__k=t.__k,_.__e=t.__e):_.__e=w(t.__e,_,t,o,r,u,l,c);(f=n.diffed)&&f(_)}catch(e){_.__v=null,(c||null!=u)&&(_.__e=i,_.__h=!!c,u[u.indexOf(i)]=null),n.__e(e,_,t)}}function D(e,_){n.__c&&n.__c(_,e),e.some(function(_){try{e=_.__h,_.__h=[],e.some(function(e){e.call(_)})}catch(e){n.__e(e,_.__v)}})}function w(n,_,t,o,r,u,i,c){var s,a,p,h=t.props,d=_.props,y=_.type,m=0;if("svg"===y&&(r=!0),null!=u)for(;m<u.length;m++)if((s=u[m])&&(s===n||(y?s.localName==y:3==s.nodeType))){n=s,u[m]=null;break}if(null==n){if(null===y)return document.createTextNode(d);n=r?document.createElementNS("http://www.w3.org/2000/svg",y):document.createElement(y,d.is&&d),u=null,c=!1}if(null===y)h===d||c&&n.data===d||(n.data=d);else{if(u=u&&e.call(n.childNodes),a=(h=t.props||l).dangerouslySetInnerHTML,p=d.dangerouslySetInnerHTML,!c){if(null!=u)for(h={},m=0;m<n.attributes.length;m++)h[n.attributes[m].name]=n.attributes[m].value;(p||a)&&(p&&(a&&p.__html==a.__html||p.__html===n.innerHTML)||(n.innerHTML=p&&p.__html||""))}if(function(e,n,_,t,o){var r;for(r in _)"children"===r||"key"===r||r in n||H(e,r,null,_[r],t);for(r in n)o&&"function"!=typeof n[r]||"children"===r||"key"===r||"value"===r||"checked"===r||_[r]===n[r]||H(e,r,n[r],_[r],t)}(n,d,h,r,c),p)_.__k=[];else if(m=_.props.children,k(n,Array.isArray(m)?m:[m],_,t,o,r&&"foreignObject"!==y,u,i,u?u[0]:t.__k&&v(t,0),c),null!=u)for(m=u.length;m--;)null!=u[m]&&f(u[m]);c||("value"in d&&void 0!==(m=d.value)&&(m!==n.value||"progress"===y&&!m)&&H(n,"value",m,h.value,!1),"checked"in d&&void 0!==(m=d.checked)&&m!==n.checked&&H(n,"checked",m,h.checked,!1))}return n}function T(e,_,t){try{"function"==typeof e?e(_):e.current=_}catch(e){n.__e(e,t)}}function U(e,_,t){var o,r;if(n.unmount&&n.unmount(e),(o=e.ref)&&(o.current&&o.current!==e.__e||T(o,null,_)),null!=(o=e.__c)){if(o.componentWillUnmount)try{o.componentWillUnmount()}catch(e){n.__e(e,_)}o.base=o.__P=null}if(o=e.__k)for(r=0;r<o.length;r++)o[r]&&U(o[r],_,"function"!=typeof e.type);t||null==e.__e||f(e.__e),e.__e=e.__d=void 0}function A(e,n,_){return this.constructor(e,_)}function M(_,t,o){var r,u,i;n.__&&n.__(_,t),u=(r="function"==typeof o)?null:o&&o.__k||t.__k,i=[],P(t,_=(!r&&o||t).__k=a(h,null,[_]),u||l,l,void 0!==t.ownerSVGElement,!r&&o?[o]:u?null:t.firstChild?e.call(t.childNodes):null,i,!r&&o?o:u?u.__e:t.firstChild,r),D(i,_)}function F(e,n){var _={__c:n="__cC"+u++,__:e,Consumer:function(e,n){return e.children(n)},Provider:function(e){var _,t;return this.getChildContext||(_=[],(t={})[n]=this,this.getChildContext=function(){return t},this.shouldComponentUpdate=function(e){this.props.value!==e.value&&_.some(m)},this.sub=function(e){_.push(e);var n=e.componentWillUnmount;e.componentWillUnmount=function(){_.splice(_.indexOf(e),1),n&&n.call(e)}}),e.children}};return _.Provider.__=_.Consumer.contextType=_}e=i.slice,n={__e:function(e,n){for(var _,t,o;n=n.__;)if((_=n.__c)&&!_.__)try{if((t=_.constructor)&&null!=t.getDerivedStateFromError&&(_.setState(t.getDerivedStateFromError(e)),o=_.__d),null!=_.componentDidCatch&&(_.componentDidCatch(e),o=_.__d),o)return _.__E=_}catch(n){e=n}throw e}},_=0,d.prototype.setState=function(e,n){var _;_=null!=this.__s&&this.__s!==this.state?this.__s:this.__s=s({},this.state),"function"==typeof e&&(e=e(s({},_),this.props)),e&&s(_,e),null!=e&&this.__v&&(n&&this.__h.push(n),m(this))},d.prototype.forceUpdate=function(e){this.__v&&(this.__e=!0,e&&this.__h.push(e),m(this))},d.prototype.render=h,t=[],o="function"==typeof Promise?Promise.prototype.then.bind(Promise.resolve()):setTimeout,g.__r=0,u=0;var L,N,W,R=0,I=[],O=n.__b,V=n.__r,q=n.diffed,B=n.__c,$=n.unmount;function j(e,_){n.__h&&n.__h(N,e,R||_),R=0;var t=N.__H||(N.__H={__:[],__h:[]});return e>=t.__.length&&t.__.push({}),t.__[e]}function G(e){return R=1,z(ie,e)}function z(e,n,_){var t=j(L++,2);return t.t=e,t.__c||(t.__=[_?_(n):ie(void 0,n),function(e){var n=t.t(t.__[0],e);t.__[0]!==n&&(t.__=[n,t.__[1]],t.__c.setState({}))}],t.__c=N),t.__}function J(e,_){var t=j(L++,3);!n.__s&&le(t.__H,_)&&(t.__=e,t.__H=_,N.__H.__h.push(t))}function K(e,_){var t=j(L++,4);!n.__s&&le(t.__H,_)&&(t.__=e,t.__H=_,N.__h.push(t))}function Q(e){return R=5,Y(function(){return{current:e}},[])}function X(e,n,_){R=6,K(function(){"function"==typeof e?e(n()):e&&(e.current=n())},null==_?_:_.concat(e))}function Y(e,n){var _=j(L++,7);return le(_.__H,n)&&(_.__=e(),_.__H=n,_.__h=e),_.__}function Z(e,n){return R=8,Y(function(){return e},n)}function ee(e){var n=N.context[e.__c],_=j(L++,9);return _.c=e,n?(null==_.__&&(_.__=!0,n.sub(N)),n.props.value):e.__}function ne(e,_){n.useDebugValue&&n.useDebugValue(_?_(e):e)}function _e(e){var n=j(L++,10),_=G();return n.__=e,N.componentDidCatch||(N.componentDidCatch=function(e){n.__&&n.__(e),_[1](e)}),[_[0],function(){_[1](void 0)}]}function te(){I.forEach(function(e){if(e.__P)try{e.__H.__h.forEach(re),e.__H.__h.forEach(ue),e.__H.__h=[]}catch(_){e.__H.__h=[],n.__e(_,e.__v)}}),I=[]}n.__b=function(e){N=null,O&&O(e)},n.__r=function(e){V&&V(e),L=0;var n=(N=e.__c).__H;n&&(n.__h.forEach(re),n.__h.forEach(ue),n.__h=[])},n.diffed=function(e){q&&q(e);var _=e.__c;_&&_.__H&&_.__H.__h.length&&(1!==I.push(_)&&W===n.requestAnimationFrame||((W=n.requestAnimationFrame)||function(e){var n,_=function(){clearTimeout(t),oe&&cancelAnimationFrame(n),setTimeout(e)},t=setTimeout(_,100);oe&&(n=requestAnimationFrame(_))})(te)),N=void 0},n.__c=function(e,_){_.some(function(e){try{e.__h.forEach(re),e.__h=e.__h.filter(function(e){return!e.__||ue(e)})}catch(t){_.some(function(e){e.__h&&(e.__h=[])}),_=[],n.__e(t,e.__v)}}),B&&B(e,_)},n.unmount=function(e){$&&$(e);var _=e.__c;if(_&&_.__H)try{_.__H.__.forEach(re)}catch(e){n.__e(e,_.__v)}};var oe="function"==typeof requestAnimationFrame;function re(e){var n=N;"function"==typeof e.__c&&e.__c(),N=n}function ue(e){var n=N;e.__c=e.__(),N=n}function le(e,n){return!e||e.length!==n.length||n.some(function(n,_){return n!==e[_]})}function ie(e,n){return"function"==typeof n?n(e):n}var ce=function(e,n,_,t){var o;n[0]=0;for(var r=1;r<n.length;r++){var u=n[r++],l=n[r]?(n[0]|=u?1:2,_[n[r++]]):n[++r];3===u?t[0]=l:4===u?t[1]=Object.assign(t[1]||{},l):5===u?(t[1]=t[1]||{})[n[++r]]=l:6===u?t[1][n[++r]]+=l+"":u?(o=e.apply(l,ce(e,l,_,["",null])),t.push(o),l[0]?n[0]|=2:(n[r-2]=0,n[r]=o)):t.push(l)}return t},se=new Map,fe=function(e){var n=se.get(this);return n||(n=new Map,se.set(this,n)),(n=ce(this,n.get(e)||(n.set(e,n=function(e){for(var n,_,t=1,o="",r="",u=[0],l=function(e){1===t&&(e||(o=o.replace(/^\s*\n\s*|\s*\n\s*$/g,"")))?u.push(0,e,o):3===t&&(e||o)?(u.push(3,e,o),t=2):2===t&&"..."===o&&e?u.push(4,e,0):2===t&&o&&!e?u.push(5,0,!0,o):t>=5&&((o||!e&&5===t)&&(u.push(t,0,o,_),t=6),e&&(u.push(t,e,0,_),t=6)),o=""},i=0;i<e.length;i++){i&&(1===t&&l(),l(i));for(var c=0;c<e[i].length;c++)n=e[i][c],1===t?"<"===n?(l(),u=[u],t=3):o+=n:4===t?"--"===o&&">"===n?(t=1,o=""):o=n+o[0]:r?n===r?r="":o+=n:'"'===n||"'"===n?r=n:">"===n?(l(),t=1):t&&("="===n?(t=5,_=o,o=""):"/"===n&&(t<5||">"===e[i][c+1])?(l(),3===t&&(u=u[0]),t=u,(u=u[0]).push(2,0,t),t=0):" "===n||"\t"===n||"\n"===n||"\r"===n?(l(),t=2):o+=n),3===t&&"!--"===o&&(t=4,u=u[0])}return l(),u}(e)),n),arguments,[])).length>1?n:n[0]}.bind(a);
return {h: a, html: fe, render: M, Component: d, createContext: F, useState: G, useReducer: z, useEffect: J, useLayoutEffect: K, useRef: Q, useImperativeHandle: X, useMemo: Y, useCallback: Z, useContext: ee, useDebugValue: ne, useErrorBoundary: _e};
})();
const G = (() => {
/* logic.js — the pure parts: dates, day counts, balances and wording.
   No DOM and no network, so `node logic.test.js` can check all of it. */

/* The kinds of leave, in the order they're shown. `col` is the allowance
   column in the entitlements table; `cls` tints tiles, pills and rows.
   Vacation leave was tracked until v2.0. Older databases and backups may
   still hold it: the API leaves it out and a restore skips it. */
const KINDS = {
  sick: { label: "Sick leave", short: "Sick", tab: "Sick", letter: "S", col: "sick_days", cls: "is-sick" },
  departmental: { label: "Departmental leave", short: "Departmental", tab: "Dept.", letter: "D", col: "dept_days", cls: "is-dept" },
};
const KIND_KEYS = Object.keys(KINDS);

// Records are kept and shown in Jamaica time (UTC−5 all year, no DST).
const TZ = "America/Jamaica";

/* Employment numbers. Uniformed members have JFB, the two-digit year they
   joined, then three more digits: JFB14027 joined in 2014. Civilian staff
   have ENO and four digits: the roll writes ENO/5682, stored as ENO5682.
   The database checks the same patterns (neon/schema.sql). */
const EMP_PREFIX = "JFB";
const CIVIL_PREFIX = "ENO";
const EMP_RE = /^(JFB[0-9]{5}|ENO[0-9]{4})$/;
const JFB_RE = /^JFB[0-9]{5}$/;

/* As typed → as stored: no spaces, dashes or slashes, upper case, and JFB
   added when only the digits were typed ("14027" → "JFB14027",
   "eno/5682" → "ENO5682"). */
function normaliseEmpNo(s) {
  const t = String(s ?? "")
    .replace(/[\s/-]+/g, "")
    .toUpperCase();
  return /^[0-9]+$/.test(t) ? EMP_PREFIX + t : t;
}
function isValidEmpNo(s) {
  return EMP_RE.test(normaliseEmpNo(s));
}
/* Civilian staff (ENO numbers) rather than uniformed members. */
function isCivilNo(s) {
  return normaliseEmpNo(s).startsWith(CIVIL_PREFIX);
}
/* The part after JFB, for a box that shows JFB in front of it. An ENO
   number keeps its ENO, which the box shows in front instead. */
function empDigits(s) {
  const n = normaliseEmpNo(s);
  return n.startsWith(EMP_PREFIX) ? n.slice(EMP_PREFIX.length) : n;
}
/* The year a member joined, from their number: JFB14027 → 2014, JFB98012 →
   1998. A two-digit year after this one belongs to the last century. ENO
   numbers don't say, so they give null. */
function joinYear(empNo, now = new Date()) {
  const n = normaliseEmpNo(empNo);
  if (!JFB_RE.test(n)) return null;
  const yy = +n.slice(3, 5), cur = currentYear(now);
  const y = 2000 + yy;
  return y > cur ? y - 100 : y;
}

/* "2026-03-05" → a UTC date, so day maths never trips over time zones. */
function parseDate(iso) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(iso || ""));
  if (!m) return null;
  const d = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3]));
  // Reject 2026-02-31 and the like, which Date would roll over.
  return d.getUTCMonth() === +m[2] - 1 ? d : null;
}
function toISO(d) {
  return d.toISOString().slice(0, 10);
}
/* Today's date in Jamaica, as YYYY-MM-DD. */
function todayISO(now = new Date()) {
  const p = new Intl.DateTimeFormat("en-CA", { timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit" }).format(now);
  return p.slice(0, 10);
}
function currentYear(now = new Date()) {
  return +todayISO(now).slice(0, 4);
}

/* Calendar days from start to end, both counted (5 → 7 March is 3 days).
   The leave officer can change it for leave that isn't counted that way. */
function daysInclusive(start, end) {
  const a = parseDate(start), b = parseDate(end);
  if (!a || !b || b < a) return 0;
  return Math.round((b - a) / 86400000) + 1;
}

/* Leave counts toward the year it starts in. */
function yearOf(iso) {
  return +String(iso).slice(0, 4);
}

/* Round to the nearest half day (leave is kept in halves at most). */
function roundHalf(n) {
  return Math.round((Number(n) || 0) * 2) / 2;
}

/* Years worth offering for a record: any year it has an allowance or leave
   in, plus this year, newest first. */
function yearsFor(record, now = new Date()) {
  const ys = new Set([currentYear(now)]);
  (record?.entitlements || []).forEach((e) => ys.add(+e.year));
  (record?.entries || []).forEach((e) => ys.add(yearOf(e.start_date)));
  return [...ys].filter(Number.isFinite).sort((a, b) => b - a);
}

/* What a record comes to in one year: for each kind of leave, the days
   allowed, taken and left, and the leave itself (newest first). `allowed`
   is null when no allowance of that kind has been set for that year.
   `kinds` lists them in display order. */
function summarise(record, year) {
  const ent = (record?.entitlements || []).find((e) => +e.year === +year) || null;
  const entries = (record?.entries || [])
    .filter((e) => yearOf(e.start_date) === +year)
    .slice()
    .sort((a, b) => (a.start_date < b.start_date ? 1 : a.start_date > b.start_date ? -1 : 0));
  const one = (kind, allowedRaw) => {
    const list = entries.filter((e) => e.kind === kind);
    const taken = roundHalf(list.reduce((s, e) => s + (Number(e.days) || 0), 0));
    const allowed = allowedRaw == null ? null : Number(allowedRaw);
    const left = allowed == null ? null : roundHalf(allowed - taken);
    const used = allowed ? Math.min(1, taken / allowed) : taken > 0 ? 1 : 0;
    return { kind, allowed, taken, left, used, count: list.length, over: left != null && left < 0 };
  };
  const out = { year: +year, entries };
  for (const k of KIND_KEYS) out[k] = one(k, ent ? ent[KINDS[k].col] : null);
  out.kinds = KIND_KEYS.map((k) => out[k]);
  return out;
}

/* One allowance for many members ("Set allowances"). `vals` has days or
   null per kind; null leaves that kind alone. With `replace` off only kinds
   not yet set for the year are filled in, so carried-forward days survive.
   Returns the full row to save for each member who gets a change; members
   with nothing to change are left out (and their "updated" date stays). */
function bulkRows(members, year, vals, replace) {
  const rows = [];
  for (const m of members || []) {
    const ent = (m.entitlements || []).find((e) => +e.year === +year);
    const row = { emp_no: m.emp_no, year: +year };
    let changed = false;
    for (const k of KIND_KEYS) {
      const col = KINDS[k].col;
      const cur = ent?.[col] ?? null, v = vals?.[k] ?? null;
      if (v != null && (replace || cur == null) && v !== cur) {
        row[col] = v;
        changed = true;
      } else row[col] = cur;
    }
    if (changed) rows.push(row);
  }
  return rows;
}

/* ----- wording ----- */
function fmtNum(n) {
  const v = roundHalf(n);
  return Number.isInteger(v) ? String(v) : v.toFixed(1);
}
function fmtDays(n) {
  const v = roundHalf(n);
  return `${fmtNum(v)} ${v === 1 ? "day" : "days"}`;
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
/* "5 Mar", "5–7 Mar", "28 Feb – 2 Mar", or with years when they differ:
   "30 Dec 2026 – 2 Jan 2027". */
function fmtRange(start, end, withYear = false) {
  const a = parseDate(start), b = parseDate(end || start);
  if (!a) return "";
  const d = (x) => x.getUTCDate(), m = (x) => MONTHS[x.getUTCMonth()], y = (x) => x.getUTCFullYear();
  if (!b || +a === +b) return `${d(a)} ${m(a)}${withYear ? " " + y(a) : ""}`;
  if (y(a) !== y(b)) return `${d(a)} ${m(a)} ${y(a)} – ${d(b)} ${m(b)} ${y(b)}`;
  const tail = withYear ? " " + y(b) : "";
  if (a.getUTCMonth() === b.getUTCMonth()) return `${d(a)}–${d(b)} ${m(b)}${tail}`;
  return `${d(a)} ${m(a)} – ${d(b)} ${m(b)}${tail}`;
}

/* The year as a wall planner. For each month: its name, how many days it has,
   the weekday it starts on (0 is Sunday) and the stretches of leave in it,
   `from` and `to` as days of that month. Leave is shown on the days it was
   taken, so a spell over New Year shows in both years. */
function plannerMonths(entries, year) {
  const list = (entries || []).filter((e) => daysInclusive(e.start_date, e.end_date) > 0);
  return MONTHS.map((name, i) => {
    const days = new Date(Date.UTC(year, i + 1, 0)).getUTCDate();
    const at = (d) => `${year}-${String(i + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
    const first = at(1), last = at(days);
    return {
      name,
      days,
      weekday: new Date(Date.UTC(year, i, 1)).getUTCDay(),
      spells: list
        .filter((e) => e.start_date <= last && e.end_date >= first)
        .map((e) => ({ e, from: e.start_date < first ? 1 : +e.start_date.slice(8), to: e.end_date > last ? days : +e.end_date.slice(8) })),
    };
  });
}
/* What a member most wants to know: the leave they're on now ("now", with the
   last day), or else the next one coming ("next", with how many days off it
   is), or null. */
function nowOrNext(entries, today = todayISO()) {
  const list = (entries || []).filter((e) => daysInclusive(e.start_date, e.end_date) > 0);
  const on = list.filter((e) => e.start_date <= today && e.end_date >= today).sort((a, b) => (a.end_date < b.end_date ? 1 : -1))[0];
  if (on) return { when: "now", e: on, inDays: 0 };
  const next = list.filter((e) => e.start_date > today).sort((a, b) => (a.start_date < b.start_date ? -1 : 1))[0];
  return next ? { when: "next", e: next, inDays: daysInclusive(today, next.start_date) - 1 } : null;
}
/* Leave that runs into `year` from the one before: on the planner, but
   counted in the year it started. */
function carriedInto(entries, year) {
  return (entries || []).filter((e) => yearOf(e.start_date) < +year && yearOf(e.end_date) >= +year);
}
/* ----- one day at a time ----- */
function addDays(iso, n) {
  const d = parseDate(iso);
  return d ? toISO(new Date(+d + n * 864e5)) : "";
}
/* Every date from one to another, both included. */
function datesIn(start, end) {
  return Array.from({ length: daysInclusive(start, end) }, (_, i) => addDays(start, i));
}
/* 0 for Monday to 6 for Sunday, as a calendar's columns run here. */
const weekColumn = (iso) => (parseDate(iso).getUTCDay() + 6) % 7;
const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const weekdayName = (iso) => WEEKDAYS[weekColumn(iso)];
/* "Wed 30 Dec" */
const fmtDay = (iso) => `${weekdayName(iso)} ${fmtRange(iso, iso)}`;
/* The leave a date falls in; leave on record before leave still waiting. */
function leaveOn(entries, iso) {
  const on = (entries || []).filter((e) => daysInclusive(e.start_date, e.end_date) > 0 && e.start_date <= iso && iso <= e.end_date);
  return on.find((e) => !e.waiting) || on[0] || null;
}
/* Who's on leave on a date: [{ m, e }], first back first. Active members only. */
function awayOn(members, iso) {
  return (members || [])
    .filter((m) => m.active)
    .map((m) => ({ m, e: leaveOn(m.entries, iso) }))
    .filter((x) => x.e)
    .sort((a, b) => (a.e.end_date < b.e.end_date ? -1 : a.e.end_date > b.e.end_date ? 1 : a.m.full_name.localeCompare(b.m.full_name)));
}
/* What a date on a record holds, in words: { e, title, sub }. */
function dayNote(entries, iso, today = todayISO()) {
  const e = leaveOn(entries, iso);
  const far = (d) => yearOf(d) !== +today.slice(0, 4);
  if (!e) {
    const n = nowOrNext(entries, iso);
    return {
      e: null,
      title: iso === today ? "No leave today" : `${fmtDay(iso)}: no leave`,
      sub: n?.when === "next"
        ? `Next leave ${iso === today ? (n.inDays === 1 ? "tomorrow" : `in ${n.inDays} days`) : `${fmtDays(n.inDays)} later`}, ${fmtRange(n.e.start_date, n.e.end_date, far(n.e.start_date))}`
        : `No leave on record after ${iso === today ? "today" : "this"}`,
    };
  }
  const kind = KINDS[e.kind]?.label || "Leave", when = fmtRange(e.start_date, e.end_date, far(e.start_date));
  const here = e.start_date <= today && today <= e.end_date;
  if (e.waiting) return { e, title: "Waiting for approval", sub: `${kind}, ${when}` };
  if (!here) return { e, title: e.end_date < today ? "Leave taken" : "Leave coming up", sub: `${kind}, ${when}` };
  const togo = daysInclusive(today, e.end_date) - 1;
  return { e, title: "On leave now", sub: `${kind}, until ${fmtDay(e.end_date)}${togo ? `. ${fmtDays(togo)} to go.` : ", the last day."}` };
}
/* Days of each kind month by month, across members. A spell counts in full
   in the month it starts, as in the monthly spreadsheet. */
function monthTotals(members, year) {
  const out = MONTHS.map((name) => ({ name, total: 0, ...Object.fromEntries(KIND_KEYS.map((k) => [k, 0])) }));
  for (const m of members || [])
    for (const e of m.entries || []) {
      if (!KINDS[e.kind] || yearOf(e.start_date) !== +year) continue;
      const row = out[+String(e.start_date).slice(5, 7) - 1];
      row[e.kind] = roundHalf(row[e.kind] + (Number(e.days) || 0));
      row.total = roundHalf(row.total + (Number(e.days) || 0));
    }
  return out;
}
/* "Monday 21 December", today in Jamaica. */
function fmtToday(now = new Date()) {
  return new Intl.DateTimeFormat("en-GB", { timeZone: TZ, weekday: "long", day: "numeric", month: "long" }).format(now).replace(",", "");
}

/* When a record was last updated: "7 Dec 2026 at 2:15 pm", Jamaica time. */
function fmtStamp(iso) {
  const d = new Date(iso);
  if (isNaN(d)) return "";
  const date = new Intl.DateTimeFormat("en-GB", { timeZone: TZ, day: "numeric", month: "short", year: "numeric" }).format(d);
  const time = new Intl.DateTimeFormat("en-GB", { timeZone: TZ, hour: "numeric", minute: "2-digit", hourCycle: "h12" })
    .format(d)
    .replace(/\s?([ap])\.?m\.?/i, " $1m")
    .toLowerCase();
  return `${date} at ${time}`;
}
/* "today", "yesterday", "3 days ago", "2 weeks ago", "8 weeks ago",
   "2 months ago", "2 years ago". Never goes backwards as days pass: weeks
   run to 8, so months start at 2 ("8 weeks ago" then "1 month ago" would
   read as more recent). */
function fmtAgo(iso, now = new Date()) {
  const then = todayISO(new Date(iso)), today = todayISO(now);
  const days = daysInclusive(then, today) - 1;
  if (days < 0 || isNaN(days)) return "";
  if (days === 0) return "today";
  if (days === 1) return "yesterday";
  if (days < 14) return `${days} days ago`;
  if (days < 60) return `${Math.floor(days / 7)} weeks ago`;
  const months = Math.max(2, Math.floor(days / 30.44));
  if (months < 24) return `${months} months ago`;
  return `${Math.floor(days / 365.25)} years ago`;
}
/* Not touched in this many days: the record shows a "may be out of date" mark. */
const STALE_DAYS = 45;
function isStale(iso, now = new Date()) {
  const days = daysInclusive(todayISO(new Date(iso)), todayISO(now)) - 1;
  return days > STALE_DAYS;
}

function initials(name) {
  const parts = String(name || "")
    .replace(/[^\p{L}\s'-]/gu, " ")
    .split(/\s+/)
    .filter(Boolean);
  if (!parts.length) return "?";
  const first = parts[0][0], last = parts.length > 1 ? parts[parts.length - 1][0] : "";
  return (first + last).toUpperCase();
}

/* ----- ranks ----- */
/* The ranks in the Division, lowest first; Supt. is the highest
   here. Civilian staff's job titles come after them (`civil`). `abbr` is
   what a member's record holds and shows; `id` files each rank's or job's
   allowance and must never change. To add one, add a line in its place. */
const RANKS = [
  { id: "ffr", abbr: "F/Fr.", name: "Firefighter" },
  { id: "lcpl", abbr: "L/Cpl.", name: "Lance Corporal" },
  { id: "cpl", abbr: "Cpl.", name: "Corporal" },
  { id: "sgt", abbr: "Sgt.", name: "Sergeant" },
  { id: "do", abbr: "D/O.", name: "District Officer" },
  { id: "asupt", abbr: "Asst. Supt.", name: "Assistant Superintendent" },
  { id: "supt", abbr: "Supt.", name: "Superintendent" },
  { id: "sec", abbr: "Secretary", name: "Secretary", civil: true },
  { id: "cook", abbr: "Cook", name: "Cook", civil: true },
  { id: "ptcook", abbr: "Part-time Cook", name: "Part-time Cook", civil: true },
  { id: "att", abbr: "Attendant", name: "Attendant", civil: true },
  { id: "ptatt", abbr: "Part-time Attendant", name: "Part-time Attendant", civil: true },
];
const squash = (s) => String(s ?? "").toLowerCase().replace(/[^a-z0-9]/g, "");
/* Typed or imported text → one of RANKS, or null. Takes the short form or
   the full name, whatever the case, spacing or dots: "F/Fr.", "FFR",
   "firefighter", "Lance Corporal", "Cpl", "Asst Supt". */
function findRank(text) {
  const s = squash(text);
  if (!s) return null;
  return RANKS.find((r) => r.id === s || squash(r.abbr) === s || squash(r.name) === s) || null;
}
/* How a member's rank is shown: the short form of a listed rank, or the
   text as it was typed for anything else. */
function rankLabel(text) {
  return findRank(text)?.abbr || String(text ?? "").trim();
}

/* ----- allowances by rank -----
   The officer keeps one allowance per rank ({ rankId: { sick_days,
   dept_days } }). Members' own allowances are still saved on
   their records, per year, so each one can differ (days carried forward). */
const COLS = KIND_KEYS.map((k) => KINDS[k].col);
const pickCols = (a) => Object.fromEntries(COLS.map((c) => [c, a?.[c] ?? null]));
function sameAllowance(a, b) {
  return COLS.every((c) => (a?.[c] ?? null) === (b?.[c] ?? null));
}
function hasAllowance(a) {
  return COLS.some((c) => a?.[c] != null);
}
/* Give members their rank's allowance for `year`, filling in only what
   they don't have yet, so days already entered (carried forward) are kept.
   Also says who couldn't get one: no rank on the list, or no allowance set
   for their rank. */
function fillRows(members, table, year) {
  const out = { rows: [], noRank: [], noAllowance: [] };
  for (const m of members || []) {
    const r = findRank(m.rank);
    if (!r) out.noRank.push(m);
    else if (!hasAllowance(table?.[r.id])) out.noAllowance.push(m);
    else {
      const vals = Object.fromEntries(KIND_KEYS.map((k) => [k, table[r.id][KINDS[k].col] ?? null]));
      out.rows.push(...bulkRows([m], year, vals, false));
    }
  }
  return out;
}
/* When a rank's allowance changes from `before` to `after`: members of that
   rank who have exactly `before` for `fromYear` or later move to `after`.
   Anyone with their own figures (`kept`) is left alone, as are past years. */
function followRows(members, rankId, before, after, fromYear) {
  const out = { rows: [], kept: [] };
  if (!hasAllowance(before) || !hasAllowance(after) || sameAllowance(before, after)) return out;
  for (const m of members || []) {
    if (findRank(m.rank)?.id !== rankId) continue;
    let own = false;
    for (const e of m.entitlements || []) {
      if (+e.year < +fromYear) continue;
      if (sameAllowance(e, before)) out.rows.push({ emp_no: m.emp_no, year: +e.year, ...pickCols(after) });
      else own = true;
    }
    if (own) out.kept.push(m);
  }
  return out;
}
/* A table of rank allowances from a backup or the database: only listed
   ranks, only whole or half days from 0 to 366. Null if anything's wrong. */
function checkRankTable(t) {
  if (t == null || typeof t !== "object" || Array.isArray(t)) return null;
  const out = {};
  for (const [id, a] of Object.entries(t)) {
    if (!RANKS.some((r) => r.id === id) || a == null || typeof a !== "object") return null;
    if (!COLS.every((c) => a[c] == null || (typeof a[c] === "number" && a[c] >= 0 && a[c] <= 366 && roundHalf(a[c]) === a[c]))) return null;
    if (hasAllowance(a)) out[id] = pickCols(a);
  }
  return out;
}

/* A member's place on the nominal roll (1 is the top), or null for none.
   Whole numbers from 1 to 9999; anything else is null. */
const ROLL_MAX = 9999;
function rollOrNull(v) {
  if (v == null || String(v).trim() === "") return null;
  const n = Number(String(v).trim());
  return Number.isInteger(n) && n >= 1 && n <= ROLL_MAX ? n : null;
}
function isValidRoll(v) {
  return v == null || String(v).trim() === "" || rollOrNull(v) != null;
}

/* The officer's list in a chosen order. `key` is "roll" (the nominal roll's
   order: members not on it go last), "name", "rank" (by the
   order of RANKS), "station", "updated", or a kind of leave (days left in
   `year`). `dir` is 1 or -1. Blanks (no rank on the list, no station, no
   allowance set) go last either way; ties go A–Z by name. */
function sortMembers(list, key = "roll", dir = 1, year = currentYear()) {
  const byName = (a, b) => String(a.full_name).localeCompare(String(b.full_name));
  const val = (m) => {
    if (key === "roll") return rollOrNull(m.roll_order);
    if (key === "name") return String(m.full_name);
    if (KINDS[key]) return summarise(m, year)[key].left;
    if (key === "rank") {
      const r = findRank(m.rank);
      return r ? RANKS.indexOf(r) : null;
    }
    if (key === "station") return String(m.station || "").trim().toLowerCase() || null;
    if (key === "updated") return m.updated_at || null;
    return null;
  };
  return (list || [])
    .map((m) => ({ m, v: val(m) }))
    .sort((a, b) => {
      if (a.v == null || b.v == null) return a.v == null && b.v == null ? byName(a.m, b.m) : a.v == null ? 1 : -1;
      const c = typeof a.v === "string" ? a.v.localeCompare(b.v) : a.v - b.v;
      return c ? dir * c : byName(a.m, b.m);
    })
    .map((x) => x.m);
}

/* Members matching a search box: name, employment number, rank or station.
   Every word has to be found somewhere ("brown antonio"), and a number can be
   typed as the roll writes it ("ENO/5682", "JFB 14027"). */
function matches(member, q) {
  const s = String(q || "").trim().toLowerCase();
  if (!s) return true;
  const emp = String(member.emp_no || "").toLowerCase();
  const squashed = s.replace(/[\s/-]+/g, "");
  if (/^(jfb|eno)\d*$/.test(squashed) && emp.startsWith(squashed)) return true;
  const hay = [member.full_name, emp, member.rank, findRank(member.rank)?.name, member.station].filter(Boolean).map((v) => String(v).toLowerCase());
  return hay.some((v) => v.includes(s)) || s.split(/\s+/).every((w) => hay.some((v) => v.includes(w)));
}

/* ----- importing and exporting ----- */
/* CSV text → rows of cells. Handles "quoted, cells", "" inside quotes and
   rows pasted from a spreadsheet (tab-separated). Blank rows are dropped. */
function parseCsv(text) {
  const src = String(text ?? "").replace(/^\uFEFF/, "");
  const first = src.split(/\r?\n/, 1)[0];
  const sep = (first.match(/\t/g) || []).length > (first.match(/,/g) || []).length ? "\t" : ",";
  const rows = [];
  let row = [], cell = "", quoted = false;
  for (let i = 0; i < src.length; i++) {
    const c = src[i];
    if (quoted) {
      if (c !== '"') cell += c;
      else if (src[i + 1] === '"') (cell += '"'), i++;
      else quoted = false;
    } else if (c === '"' && cell === "") quoted = true;
    else if (c === sep) row.push(cell), (cell = "");
    else if (c === "\n" || c === "\r") {
      if (c === "\r" && src[i + 1] === "\n") i++;
      row.push(cell), rows.push(row), (row = []), (cell = "");
    } else cell += c;
  }
  if (cell !== "" || row.length) row.push(cell), rows.push(row);
  return rows.filter((r) => r.some((c) => c.trim() !== ""));
}

const HEADINGS = {
  emp_no: ["empno", "employmentnumber", "employmentno", "employeenumber", "employeeno", "empnumber", "number", "jfbno", "jfbnumber"],
  full_name: ["fullname", "name"],
  rank: ["rank"],
  station: ["station"],
  roll_order: ["no", "rollno", "rollnumber", "roll", "order", "position", "place"],
};
/* New members from a CSV or pasted rows: employment number, full name, rank,
   station, and (with headings only) their place on the nominal roll under
   "No." or "Roll". A heading row is optional (columns are then found by name, in any
   order). Members already in `existing` (employment numbers) are skipped.
   Returns { add, skipped, problems }, problems as "Line 3: …". */
function membersFromCsv(text, existing = []) {
  const rows = parseCsv(text);
  const out = { add: [], skipped: 0, problems: [] };
  if (!rows.length) return out;
  const head = rows[0].map((h) => h.toLowerCase().replace(/[^a-z]/g, ""));
  const hasHead = head.some((h) => Object.values(HEADINGS).some((alts) => alts.includes(h)));
  const col = hasHead
    ? Object.fromEntries(Object.entries(HEADINGS).map(([k, alts]) => [k, head.findIndex((h) => alts.includes(h))]))
    : { emp_no: 0, full_name: 1, rank: 2, station: 3 };
  if (col.emp_no < 0 || col.full_name < 0) {
    out.problems.push("Line 1: couldn't find the employment number and name columns.");
    return out;
  }
  const have = new Set(existing), seen = new Set();
  rows.slice(hasHead ? 1 : 0).forEach((r, i) => {
    const line = i + (hasHead ? 2 : 1);
    const get = (k) => (col[k] >= 0 ? String(r[col[k]] ?? "").trim().replace(/\s+/g, " ") : "");
    const emp_no = normaliseEmpNo(get("emp_no")), full_name = get("full_name"), station = get("station");
    const rank = rankLabel(get("rank"));
    const roll = get("roll_order");
    let bad = "";
    if (!isValidEmpNo(emp_no)) bad = `“${get("emp_no")}” isn't JFB and 5 digits, or ENO and 4.`;
    else if (!full_name) bad = "no name.";
    else if (rank && !findRank(rank)) bad = `rank “${rank}” isn't on the list: ${RANKS.map((r) => r.abbr).join(", ")}`;
    else if (full_name.length > 120 || rank.length > 60 || station.length > 60) bad = "a name, rank or station is too long.";
    else if (seen.has(emp_no)) bad = `${emp_no} is in the list twice.`;
    else if (!isValidRoll(roll)) bad = `place on the roll “${roll}” isn't a whole number from 1 to ${ROLL_MAX}.`;
    if (bad) return out.problems.push(`Line ${line}: ${bad}`);
    seen.add(emp_no);
    if (have.has(emp_no)) return out.skipped++;
    out.add.push({ emp_no, full_name, rank, station, active: true, roll_order: rollOrNull(roll) });
  });
  return out;
}

/* A backup made by "Download" → the members in it that aren't in
   `existing`, with their allowances, leave and remarks, checked. Vacation leave in
   a backup from before v2.0 is left out; `dropped` counts it. `members` (as
   listed now) catches someone whose number changed after the backup: their
   leave is already here under the new one, so they're not added again. */
function membersFromBackup(text, existing = [], members = []) {
  const out = { add: [], skipped: 0, dropped: 0, problems: [], rankAllowances: null };
  let data;
  try {
    data = JSON.parse(text);
  } catch {
    out.problems.push("This isn't a Leave Tracker backup.");
    return out;
  }
  const list = Array.isArray(data?.members) ? data.members : null;
  if (!list) {
    out.problems.push("This isn't a Leave Tracker backup.");
    return out;
  }
  if (data.rank_allowances != null) {
    out.rankAllowances = checkRankTable(data.rank_allowances);
    if (!out.rankAllowances) out.problems.push("The rank allowances in this backup aren't right, so they won't be restored.");
  }
  const have = new Set(existing), seen = new Set();
  const owner = new Map((members || []).flatMap((m) => (m.entries || []).map((e) => [String(e.id), m.emp_no])));
  const day = (v) => v == null || (typeof v === "number" && v >= 0 && v <= 366 && roundHalf(v) === v);
  list.forEach((m, i) => {
    const who = `Member ${i + 1}${m?.emp_no ? ` (${m.emp_no})` : ""}`;
    const emp_no = normaliseEmpNo(m?.emp_no);
    if (!isValidEmpNo(emp_no) || !String(m?.full_name || "").trim()) return out.problems.push(`${who}: no valid number or name.`);
    if (seen.has(emp_no)) return out.problems.push(`${who}: in the backup twice.`);
    seen.add(emp_no);
    const entitlements = Array.isArray(m.entitlements) ? m.entitlements : [];
    const allEntries = Array.isArray(m.entries) ? m.entries : [];
    const entries = allEntries.filter((e) => e?.kind !== "vacation");
    if (entitlements.some((e) => !(+e?.year >= 2000 && +e.year <= 2100) || !KIND_KEYS.every((k) => day(e[KINDS[k].col]))))
      return out.problems.push(`${who}: an allowance isn't right.`);
    // Leave already saved stays restorable even if today's form would refuse it.
    const badEntry = entries.findIndex((e) => checkEntry({ ...e, days: Number(e?.days) }, { span: false }));
    if (badEntry >= 0) return out.problems.push(`${who}: leave from ${entries[badEntry]?.start_date || "?"} isn't right.`);
    const ids = new Set(entries.filter((e) => e.id != null && e.id !== "").map((e) => String(e.id)));
    const remarks = (Array.isArray(m.remarks) ? m.remarks : []).map((r) => remarkFromBackup(r, ids));
    if (remarks.some((r) => !r)) return out.problems.push(`${who}: a remark isn't right, or is on leave that isn't in the backup.`);
    if (have.has(emp_no)) return out.skipped++;
    const now = [...ids].map((id) => owner.get(id)).find(Boolean);
    if (now) return out.problems.push(`${who}: already here as ${now} (their number changed), so left alone.`);
    out.dropped += allEntries.length - entries.length;
    out.add.push({
      emp_no,
      full_name: String(m.full_name).trim(),
      rank: rankLabel(m.rank),
      station: String(m.station || "").trim(),
      active: m.active !== false,
      roll_order: rollOrNull(m.roll_order),
      entitlements,
      entries,
      remarks,
    });
  });
  return out;
}

/* A text cell starting with = + - @ would run as a formula in Excel or
   Sheets, so it gets a leading ' (shown as text). Numbers are left alone. */
const csvCell = (v) => {
  let t = String(v ?? "");
  if (typeof v === "string" && /^[=+\-@\t\r]/.test(t)) t = "'" + t;
  return /[",\n\r]/.test(t) ? `"${t.replace(/"/g, '""')}"` : t;
};
/* Every leave entry, one row each, for a spreadsheet. With `month`
   ("2026-12"), only leave that starts in that month: a spell that runs on
   into the next month counts in full in the month it starts, as with years. */
function leaveCsv(members, month = "") {
  const rows = [["emp_no", "full_name", "rank", "station", "active", "kind", "start_date", "end_date", "days", "medical_certificate", "note"]];
  for (const m of [...(members || [])].sort((a, b) => a.full_name.localeCompare(b.full_name)))
    for (const e of [...(m.entries || [])].sort((a, b) => (a.start_date < b.start_date ? -1 : 1)))
      if (!month || String(e.start_date).slice(0, 7) === month) rows.push([m.emp_no, m.full_name, m.rank, m.station, m.active ? "yes" : "no", e.kind, e.start_date, e.end_date, e.days, e.certified ? "yes" : "", e.note]);
  return rows.map((r) => r.map(csvCell).join(",")).join("\r\n") + "\r\n";
}

/* Check a leave entry before it's saved; returns an error message or "". */
/* `span: false` skips the checks on what's typed now (the days fit inside the
   dates, the year makes sense), for leave already saved (restoring a backup). */
function checkEntry(e, { span = true } = {}) {
  if (!KINDS[e.kind]) return "Choose sick or departmental leave.";
  if (!parseDate(e.start_date)) return "Enter the first day of leave.";
  if (!parseDate(e.end_date)) return "Enter the last day of leave.";
  if (e.end_date < e.start_date) return "The last day can't be before the first.";
  // A year typed as "26" on a computer is the year 26: saved, then never seen again.
  if (span && (yearOf(e.start_date) < 2000 || yearOf(e.end_date) > 2100)) return "Check the year: it should have all four digits, e.g. 2026.";
  const d = Number(e.days);
  if (!(d > 0)) return "Days must be more than 0.";
  if (d > 366) return "That's more than a year of leave. Check the days.";
  if (roundHalf(d) !== d) return "Use whole or half days (e.g. 2 or 2.5).";
  if (span && d > daysInclusive(e.start_date, e.end_date)) {
    const n = daysInclusive(e.start_date, e.end_date);
    return `Those dates cover ${n} ${n === 1 ? "day" : "days"}, so no more than ${n} can be counted. Check the days or the dates.`;
  }
  return "";
}

/* The first of `entries` (other than `exceptId`) whose dates overlap `e`'s,
   of either kind, or null. Two spells on the same days are usually a slip. */
function overlapping(entries, e, exceptId) {
  return (entries || []).find((x) => x.id !== exceptId && KINDS[x.kind] && x.start_date <= e.end_date && e.start_date <= x.end_date) || null;
}

/* How many spells of leave start in `month` ("2026-12"), across members. */
function countInMonth(members, month) {
  let n = 0;
  for (const m of members || []) for (const e of m.entries || []) if (String(e.start_date).slice(0, 7) === month) n++;
  return n;
}
const MONTH_NAMES = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

/* ----- the change log -----
   What each change says, in plain words. The API writes these when the
   officer changes something (and the demo does the same), so the log reads
   the same everywhere. "" means nothing actually changed: nothing is logged. */

/* "S 10 · D 20", with – for a kind not set. */
function allowanceText(a) {
  return KIND_KEYS.map((k) => `${KINDS[k].letter} ${a?.[KINDS[k].col] == null ? "–" : fmtNum(a[KINDS[k].col])}`).join(" · ");
}
/* "Sick leave, 5–7 Mar 2026 (3 days, medical cert.)" */
function leaveText(e) {
  const label = KINDS[e.kind]?.label || "Leave";
  const cert = e.kind === "sick" && e.certified ? ", medical cert." : "";
  return `${label}, ${fmtRange(e.start_date, e.end_date, true)} (${fmtDays(e.days)}${cert})`;
}
const lower1 = (s) => s.charAt(0).toLowerCase() + s.slice(1);
const quoted = (s, max = 60) => {
  const t = String(s || "").trim().replace(/\s+/g, " ");
  return `“${t.length > max ? t.slice(0, max - 3) + "…" : t}”`;
};
const orDash = (s) => String(s ?? "").trim() || "–";
const logText = {
  memberAdded(m, how = "") {
    const extra = [rankLabel(m.rank), String(m.station || "").trim()].filter(Boolean).map((x) => `, ${x}`).join("");
    return `Added ${m.full_name} (${m.emp_no})${extra}${how}`;
  },
  memberImported(m, allowances = 0, leave = 0, remarks = 0) {
    const what = [allowances && `${allowances} ${allowances === 1 ? "allowance" : "allowances"}`,
      leave && `${leave} leave ${leave === 1 ? "entry" : "entries"}`,
      remarks && `${remarks} ${remarks === 1 ? "remark" : "remarks"}`].filter(Boolean);
    const list = what.length > 1 ? `${what.slice(0, -1).join(", ")} and ${what[what.length - 1]}` : what[0];
    return this.memberAdded(m, ` by import${list ? `, with ${list}` : ""}`);
  },
  memberChanged(before, after) {
    const parts = [];
    if (before.emp_no !== after.emp_no) parts.push(`number ${before.emp_no} → ${after.emp_no}`);
    if (before.full_name !== after.full_name) parts.push(`name ${before.full_name} → ${after.full_name}`);
    if (rankLabel(before.rank) !== rankLabel(after.rank)) parts.push(`rank ${orDash(rankLabel(before.rank))} → ${orDash(rankLabel(after.rank))}`);
    if (orDash(before.station) !== orDash(after.station)) parts.push(`station ${orDash(before.station)} → ${orDash(after.station)}`);
    if (after.roll_order !== undefined && orDash(before.roll_order) !== orDash(after.roll_order))
      parts.push(`place on the roll ${orDash(before.roll_order)} → ${orDash(after.roll_order)}`);
    if (!!before.active !== !!after.active) parts.push(after.active ? "made active" : "made inactive");
    return parts.length ? `Changed details: ${parts.join("; ")}` : "";
  },
  memberDeleted(m, entries) {
    return `Deleted ${m.full_name} (${m.emp_no}) and all their leave (${entries} ${entries === 1 ? "entry" : "entries"})`;
  },
  allowance(year, before, after, why = "") {
    if (sameAllowance(before, after)) return "";
    return hasAllowance(before)
      ? `Allowance for ${year}: ${allowanceText(before)} → ${allowanceText(after)}${why}`
      : `Allowance for ${year} set: ${allowanceText(after)}${why}`;
  },
  leaveAdded(e) {
    return `Added ${lower1(leaveText(e))}${e.note ? `, note ${quoted(e.note)}` : ""}`;
  },
  leaveChanged(before, after) {
    const a = leaveText(before), b = leaveText(after);
    const noteChanged = String(before.note || "").trim() !== String(after.note || "").trim();
    if (a === b && !noteChanged) return "";
    const note = !noteChanged ? "" : after.note ? `, note ${quoted(after.note)}` : ", note removed";
    return a === b ? `Changed the note on ${lower1(a)}${note.replace(/^, note/, ":")}` : `Changed ${lower1(a)} → ${lower1(b)}${note}`;
  },
  leaveDeleted(e) {
    return `Deleted ${lower1(leaveText(e))}`;
  },
  rankTable(before, after) {
    const parts = RANKS.filter((r) => !sameAllowance(before?.[r.id], after?.[r.id])).map(
      (r) => `${r.abbr} ${allowanceText(before?.[r.id])} → ${allowanceText(after?.[r.id])}`,
    );
    return parts.length ? `Rank allowances: ${parts.join("; ")}` : "";
  },
  /* Leave granted by an Assistant Superintendent or the Superintendent, and
     what became of it. */
  grantSent(e) {
    return `Granted ${lower1(leaveText(e))}, for the leave officer to approve`;
  },
  grantWithdrawn(e) {
    return `Withdrew the grant of ${lower1(leaveText(e))}`;
  },
  grantApproved(e, by) {
    return `Approved ${lower1(leaveText(e))}, granted by ${by}`;
  },
  grantRejected(e, by, reason) {
    return `Didn't approve ${lower1(leaveText(e))}, granted by ${by}: ${quoted(reason)}`;
  },
  /* Staff remarks. `on` is the leave (or grant) remarked on, or null for
     the member's page; `grant` when it's a grant not (yet) on the record. */
  remarkAdded(on, body, grant = false) {
    return `Remark${remarkWhere(on, grant)}: ${quoted(body, REMARK_LOG)}`;
  },
  remarkDeleted(on, body, grant = false) {
    return `Deleted a remark${remarkWhere(on, grant)}: ${quoted(body, REMARK_LOG)}`;
  },
  remarkRestored(on, body, by) {
    return `Restored from a backup, a remark by ${by}${remarkWhere(on, false)}: ${quoted(body, REMARK_LOG)}`;
  },
};
const REMARK_LOG = 200;
const remarkWhere = (on, grant) => (!on ? "" : grant ? ` on the grant of ${lower1(leaveText(on))}` : ` on ${lower1(leaveText(on))}`);

/* ----- who signs in -----
   The leave officer keeps the records. Assistant Superintendents and the
   Superintendent (v4.1) grant departmental leave, which waits for the leave
   officer to approve it before it goes on a member's record. The
   Superintendent sees everything too. Ids are what the database's officers.role holds. */
const ROLES = {
  officer: { label: "Leave officer" },
  asupt: { label: "Assistant Superintendent" },
  supt: { label: "Superintendent" },
};
const ROLE_KEYS = Object.keys(ROLES);
/* Only departmental leave is granted this way. */
const GRANT_KIND = "departmental";
/* Who may grant it. Approving is the leave officer's alone. */
const canGrant = (role) => role === "asupt" || role === "supt";
const GRANT_STATUS = {
  pending: { label: "Waiting", cls: "is-pending" },
  approved: { label: "Approved", cls: "is-approved" },
  rejected: { label: "Not approved", cls: "is-rejected" },
  withdrawn: { label: "Withdrawn", cls: "is-withdrawn" },
};
/* A new password: long enough to resist guessing, and within what bcrypt
   reads (it ignores anything past 72 bytes). Returns an error or "". */
const PASSWORD_MIN = 10;
function checkPassword(next, email = "") {
  const p = String(next ?? "");
  if (p.length < PASSWORD_MIN) return `Use at least ${PASSWORD_MIN} characters.`;
  if (new TextEncoder().encode(p).length > 72) return "Use 72 characters or fewer.";
  if (email && p.trim().toLowerCase() === String(email).trim().toLowerCase()) return "Don't use your email as your password.";
  return "";
}

/* Departmental leave for one member in `year`, for granting: allowed,
   taken, waiting (granted, not yet approved) and left after both. `pending`
   is the member's grants still waiting. `left` is null with no allowance. */
function grantBalance(member, pending, year) {
  const s = summarise(member, year)[GRANT_KIND];
  const waiting = roundHalf((pending || []).filter((p) => yearOf(p.start_date) === +year).reduce((n, p) => n + (Number(p.days) || 0), 0));
  const left = s.allowed == null ? null : roundHalf(s.allowed - s.taken - waiting);
  return { allowed: s.allowed, taken: s.taken, waiting, left, over: left != null && left < 0 };
}

/* ----- the Superintendent's overview -----
   One row per member: days and spells of each kind of leave in `year`, and
   the total. Sorted and grouped below. */
function leaveStats(members, year) {
  return (members || []).map((m) => {
    const s = summarise(m, year);
    const row = { m, total: 0, spells: 0 };
    for (const k of KIND_KEYS) {
      const b = s[k];
      row[k] = { taken: b.taken, spells: b.count, allowed: b.allowed, left: b.left, over: b.over };
      row.total += b.taken;
      row.spells += b.count;
    }
    row.total = roundHalf(row.total);
    return row;
  });
}
/* What the overview can be sorted by. `dir` is the order it starts in:
   most first for days, A–Z for words. */
const STAT_SORTS = [
  { key: "total", label: "Total days", dir: -1 },
  ...KIND_KEYS.flatMap((k) => [
    { key: k, label: `${KINDS[k].short} days`, dir: -1 },
    { key: `${k}-spells`, label: `${KINDS[k].short} spells`, dir: -1 },
    { key: `${k}-left`, label: `${KINDS[k].short} days left`, dir: 1 },
  ]),
  { key: "name", label: "Name", dir: 1 },
  { key: "rank", label: "Rank", dir: 1 },
  { key: "station", label: "Station", dir: 1 },
  { key: "roll", label: "Nominal roll", dir: 1 },
];
/* Rows from leaveStats in a chosen order; blanks last either way, ties A–Z
   by name. Ranks go in the order of RANKS, as in the officer's list. */
function sortStats(rows, key = "total", dir = -1) {
  const byName = (a, b) => String(a.m.full_name).localeCompare(String(b.m.full_name));
  const [kind, part] = String(key).split("-");
  const val = (r) => {
    if (key === "total") return r.total;
    if (KINDS[kind]) return part === "spells" ? r[kind].spells : part === "left" ? r[kind].left : r[kind].taken;
    if (key === "name") return String(r.m.full_name);
    if (key === "roll") return rollOrNull(r.m.roll_order);
    if (key === "rank") {
      const x = findRank(r.m.rank);
      return x ? RANKS.indexOf(x) : null;
    }
    if (key === "station") return String(r.m.station || "").trim().toLowerCase() || null;
    return null;
  };
  return (rows || [])
    .map((r) => ({ r, v: val(r) }))
    .sort((a, b) => {
      if (a.v == null || b.v == null) return a.v == null && b.v == null ? byName(a.r, b.r) : a.v == null ? 1 : -1;
      const c = typeof a.v === "string" ? a.v.localeCompare(b.v) : a.v - b.v;
      return c ? dir * c : byName(a.r, b.r);
    })
    .map((x) => x.r);
}
/* Totals by station or by rank, most days first. `perMember` is an average,
   so it's to a tenth of a day, not the nearest half. */
function groupStats(rows, by = "station") {
  const groups = new Map();
  for (const r of rows || []) {
    const rank = findRank(r.m.rank);
    const label = by === "rank" ? rank?.abbr || rankLabel(r.m.rank) || "No rank" : String(r.m.station || "").trim() || "No station";
    const g = groups.get(label) || { label, order: by === "rank" ? (rank ? RANKS.indexOf(rank) : 99) : 0, members: 0, total: 0, spells: 0, ...Object.fromEntries(KIND_KEYS.map((k) => [k, 0])) };
    g.members++;
    g.total += r.total;
    g.spells += r.spells;
    for (const k of KIND_KEYS) g[k] += r[k].taken;
    groups.set(label, g);
  }
  return [...groups.values()]
    .map((g) => ({ ...g, total: roundHalf(g.total), perMember: Math.round((g.total / g.members) * 10) / 10 }))
    .sort((a, b) => b.total - a.total || a.order - b.order || a.label.localeCompare(b.label));
}
/* The overview as a spreadsheet, in the order shown. */
function statsCsv(rows, year) {
  const head = ["roll_no", "emp_no", "full_name", "rank", "station"];
  for (const k of KIND_KEYS) head.push(`${k}_days_${year}`, `${k}_spells`, `${k}_allowed`, `${k}_left`);
  head.push(`total_days_${year}`);
  const out = [head];
  for (const r of rows || []) {
    const line = [r.m.roll_order ?? "", r.m.emp_no, r.m.full_name, rankLabel(r.m.rank), r.m.station || ""];
    for (const k of KIND_KEYS) line.push(r[k].taken, r[k].spells, r[k].allowed ?? "", r[k].left ?? "");
    line.push(r.total);
    out.push(line);
  }
  return out.map((l) => l.map(csvCell).join(",")).join("\r\n") + "\r\n";
}

/* ----- remarks -----
   Staff comments, never shown to the member: on a member's page, on one
   spell of leave, or on a grant (they stay with it when it's approved).
   The leave officer and the Superintendent remark anywhere; an Assistant
   Superintendent only on grants (the API checks they're their own); they
   read those on a member's page and on departmental leave too, never those
   on sick leave. Only whoever wrote a remark can delete it. */
const REMARK_MAX = 1000;
const REMARK_PLACES = { officer: ["member", "entry", "grant"], supt: ["member", "entry", "grant"], asupt: ["grant"] };
const canRemark = (role, place) => !!REMARK_PLACES[role]?.includes(place);
/* Tidy what was typed: line breaks kept (at most one blank line), spaces
   within a line squeezed. */
function cleanRemark(s) {
  return String(s ?? "")
    .replace(/\r\n?/g, "\n")
    .split("\n")
    .map((l) => l.replace(/[ \t\u00a0]+/g, " ").trim())
    .join("\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}
/* An error for a remark as typed, or "". */
function checkRemark(s) {
  const t = cleanRemark(s);
  if (!t) return "Write the remark first.";
  if (t.length > REMARK_MAX) return `Keep it to ${REMARK_MAX} characters (this is ${t.length}).`;
  return "";
}
/* ----- remarks in a backup -----
   The backup keeps the remarks on each member's page and on their leave.
   Those only on a grant still waiting or turned down stay out, as the
   grants do (an approved grant's remarks are on its leave). */
const backupRemark = (r) => ({ entry_id: r.entry_id || null, body: r.body, author_email: r.author_email,
  author_name: r.author_name || null, author_role: r.author_role, created_at: r.created_at });
/* `members` (as listed) with each one's `remarks` added from `remarks`
   (everyone's); `left` counts any on leave that isn't in `members` (added
   since the list was loaded). */
function withRemarks(members, remarks) {
  const byEmp = new Map((members || []).map((m) => [m.emp_no, { ids: new Set((m.entries || []).map((e) => String(e.id))), list: [] }]));
  let left = 0;
  for (const r of [...(remarks || [])].sort((a, b) => (a.created_at < b.created_at ? -1 : a.created_at > b.created_at ? 1 : a.id - b.id))) {
    if (!r.entry_id && r.request_id != null) continue;
    const m = byEmp.get(r.emp_no);
    if (!m || (r.entry_id && !m.ids.has(String(r.entry_id)))) left++;
    else m.list.push(backupRemark(r));
  }
  return { members: (members || []).map((m) => ({ ...m, remarks: byEmp.get(m.emp_no).list })), left };
}
/* One remark from a backup, checked and tidied, or null. `entryIds`: the
   ids of the member's leave in the same backup. The app and the API both
   check with this. */
function remarkFromBackup(r, entryIds) {
  if (!r || typeof r !== "object" || typeof r.body !== "string" || checkRemark(r.body)) return null;
  const entry_id = r.entry_id == null || r.entry_id === "" ? null : String(r.entry_id);
  if (entry_id && !entryIds.has(entry_id)) return null;
  const author_email = String(r.author_email ?? "").trim().toLowerCase();
  const author_name = String(r.author_name ?? "").trim();
  const at = typeof r.created_at === "string" ? Date.parse(r.created_at) : NaN;
  if (!author_email || author_email.length > 254 || author_name.length > 254 || !ROLES[r.author_role] || !Number.isFinite(at)) return null;
  return { entry_id, body: cleanRemark(r.body), author_email, author_name: author_name && author_name !== author_email ? author_name : null,
    author_role: r.author_role, created_at: new Date(at).toISOString() };
}

/* A member's remarks sorted into where they belong, oldest first in each:
   { member: [...], entry: { [entry_id]: [...] }, grant: { [request_id]: [...] } }.
   A remark on a grant that's been approved belongs with its leave. */
function groupRemarks(list) {
  const out = { member: [], entry: {}, grant: {} };
  const sorted = [...(list || [])].sort((a, b) => (a.created_at < b.created_at ? -1 : a.created_at > b.created_at ? 1 : a.id - b.id));
  for (const r of sorted) {
    if (r.entry_id) (out.entry[r.entry_id] ||= []).push(r);
    else if (r.request_id != null) (out.grant[r.request_id] ||= []).push(r);
    else out.member.push(r);
  }
  return out;
}

return {KINDS, KIND_KEYS, TZ, EMP_PREFIX, CIVIL_PREFIX, EMP_RE, normaliseEmpNo, isValidEmpNo, isCivilNo, empDigits, joinYear, parseDate, toISO, todayISO, currentYear, daysInclusive, yearOf, roundHalf, yearsFor, summarise, bulkRows, fmtNum, fmtDays, fmtRange, plannerMonths, nowOrNext, carriedInto, addDays, datesIn, weekColumn, weekdayName, fmtDay, leaveOn, awayOn, dayNote, monthTotals, fmtToday, fmtStamp, fmtAgo, STALE_DAYS, isStale, initials, RANKS, findRank, rankLabel, sameAllowance, hasAllowance, fillRows, followRows, checkRankTable, ROLL_MAX, rollOrNull, isValidRoll, sortMembers, matches, parseCsv, membersFromCsv, membersFromBackup, leaveCsv, checkEntry, overlapping, countInMonth, MONTH_NAMES, allowanceText, leaveText, logText, ROLES, ROLE_KEYS, GRANT_KIND, canGrant, GRANT_STATUS, PASSWORD_MIN, checkPassword, grantBalance, leaveStats, STAT_SORTS, sortStats, groupStats, statsCsv, REMARK_MAX, REMARK_PLACES, canRemark, cleanRemark, checkRemark, withRemarks, remarkFromBackup, groupRemarks};
})();
const U = (() => {
/* ui.js — shared pieces: sections, segmented control, folds, dialogs and
   bottom sheets (pull down to close), toasts, confirm and icons. The sheet's
   pull-down comes from the Night Shift Calculator. Motions marked
   "transitions.dev" are adapted from its free set (Jakub Antalik,
   transitions.dev). Preact + htm, so there's no build step. */
const {html,render,useState,useEffect,useLayoutEffect,useRef,useMemo,useCallback} = V;



function prefersReducedMotion() {
  return typeof window !== "undefined" && window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function cx(...parts) {
  return parts.filter(Boolean).join(" ");
}

/* From this width a "sheet" opens as a panel from the right (styles.css
   uses the same width), so it isn't pulled down to close. */
const DRAWER_MQ = "(min-width: 900px)";
const isDrawer = () => typeof window !== "undefined" && window.matchMedia && matchMedia(DRAWER_MQ).matches;

/* A part of a page: a ruled section, not a box. */
function Section({ class: cls, children, ...rest }) {
  return html`<section class=${cx("lt-section", cls)} ...${rest}>${children}</section>`;
}

function SectionHead({ title, subtitle, right }) {
  return html`<div class="lt-head">
    <div>
      <h2 class="lt-head-title">${title}</h2>
      ${subtitle && html`<div class="lt-head-sub">${subtitle}</div>`}
    </div>
    ${right}
  </div>`;
}

/* SegToggle — a few options side by side, the chosen one filled in. The fill
   slides across (transitions.dev, "Tabs sliding"). One Tab stop; the arrow keys move between options, as with
   radio buttons. */
function SegToggle({ options, value, onChange, small, full, label }) {
  const rootRef = useRef(null);
  const [pill, setPill] = useState(null);
  const activeIndex = options.findIndex((o) => o.v === value);
  useLayoutEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const measure = () => {
      const el = root.querySelectorAll("[data-seg]")[activeIndex];
      setPill(el ? { x: el.offsetLeft, y: el.offsetTop, w: el.offsetWidth, h: el.offsetHeight } : null);
    };
    measure();
    if (typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(measure);
    ro.observe(root);
    return () => ro.disconnect();
  }, [activeIndex, options.length, options.map((o) => o.l).join("|")]);
  const onKeyDown = (e) => {
    const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
    if (!step || !options.length) return;
    e.preventDefault();
    const i = (Math.max(0, activeIndex) + step + options.length) % options.length;
    onChange(options[i].v);
    requestAnimationFrame(() => rootRef.current?.querySelectorAll("[data-seg]")[i]?.focus());
  };
  return html`<div ref=${rootRef} role="radiogroup" aria-label=${label} onKeyDown=${onKeyDown}
    class=${cx("lt-seg", small && "is-small", full && "is-full", pill && "is-measured")}>
    ${pill && html`<span aria-hidden="true" class="lt-seg-pill"
      style=${{ width: pill.w + "px", height: pill.h + "px", transform: `translate(${pill.x}px, ${pill.y}px)` }} />`}
    ${options.map(
      (o, i) => html`<button key=${String(o.v)} type="button" data-seg role="radio" aria-checked=${o.v === value ? "true" : "false"}
        tabIndex=${i === Math.max(0, activeIndex) ? 0 : -1} onClick=${() => o.v !== value && onChange(o.v)}>${o.l}</button>`,
    )}
  </div>`;
}

/* Collapse — opens and closes by animating grid rows (no measuring). Closed
   content is inert, so Tab and screen readers skip it. */
function Collapse({ open, children }) {
  const [settled, setSettled] = useState(open);
  useEffect(() => {
    if (!open) return setSettled(false);
    if (prefersReducedMotion()) return setSettled(true);
    const t = setTimeout(() => setSettled(true), 420);
    return () => clearTimeout(t);
  }, [open]);
  return html`<div class=${cx("lt-collapse", open && "is-open", open && settled && "is-settled")}>
    <div inert=${open ? undefined : true} aria-hidden=${open ? undefined : "true"}>${children}</div>
  </div>`;
}

/* FoldRow — one row of a list; it folds away when `leaving`. */
function FoldRow({ leaving, children }) {
  return html`<div class=${cx("lt-row", leaving && "is-leaving")}><div>${children}</div></div>`;
}

/* Rows standing in for a list that's still loading. */
function SkeletonRows({ label = "Loading" }) {
  return html`<div role="status" aria-label=${label}>${[62, 48, 56, 44].map(
    (w) => html`<div key=${w} class="lt-skel"><i style=${{ width: w + "%" }} /><i style=${{ width: w - 18 + "%" }} /></div>`,
  )}</div>`;
}

/* A figure that settles in digit by digit; when it changes, only the digits
   that differ move (transitions.dev, "Number pop-in"). */
function Digits({ value }) {
  const s = String(value);
  return html`<span class="lt-digits" role="img" aria-label=${s}>${[...s].map(
    (c, i) => html`<span key=${`${s.length - i}${c}`} style=${{ "--i": i }}>${c}</span>`)}</span>`;
}

/* Words that change in place: the old ones lift away, then the new ones
   settle (transitions.dev, "Text states swap"). `k` says what's showing. */
function Swap({ k, class: cls, children }) {
  const [shown, setShown] = useState({ k, children });
  const out = shown.k !== k && !prefersReducedMotion();
  useEffect(() => {
    if (!out) return void (shown.k !== k && setShown({ k, children }));
    const t = setTimeout(() => setShown({ k, children }), 140);
    return () => clearTimeout(t);
  }, [k, out]);
  return html`<div class=${cx("lt-swapper", cls)} aria-live="polite"><div key=${out ? shown.k : k} class=${cx(out && "is-out")}>${out ? shown.children : children}</div></div>`;
}

/* ----- the sun ----- */
let suns = 0;
/* One kind of leave, drawn: the allowance is an arc of days, filled as
   they're taken (striped while they wait for approval, amber when over), and
   the sun stands as high as the share that's left. */
function Sky({ allowed, taken, left = 0, waiting = 0 }) {
  const id = useMemo(() => `lt-sun${++suns}`, []);
  const n = Math.ceil(Math.max(allowed || 0, taken + waiting));
  const share = allowed ? Math.max(0, Math.min(1, left / allowed)) : 0;
  // A little gap after every five, so an arc can be counted.
  const gaps = Math.floor((n - 1) / 5), step = n > 1 ? 150 / (n - 1 + gaps * 0.8) : 0, r = Math.min(4.3, (step || 9) * 0.52);
  return html`<svg class="lt-sky" aria-hidden="true" viewBox="0 26 176 86"><defs>
      <radialGradient id=${id + "g"}><stop offset=".45" stop-color="var(--glow)" stop-opacity=".95" /><stop offset="1" stop-color="var(--glow)" stop-opacity="0" /></radialGradient>
      <linearGradient id=${id + "h"}><stop offset=".5" stop-color="var(--kind)" /><stop offset=".5" stop-color="var(--open)" /></linearGradient>
      <pattern id=${id + "w"} width="3.2" height="3.2" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="3.2" height="3.2" fill="var(--soft)" /><rect width="1.5" height="3.2" fill="var(--kind)" /></pattern>
    </defs>
    <g class="lt-sun" style=${{ "--sink": `${((1 - share) * 52).toFixed(1)}px` }}><circle cx="88" cy="112" r="70" fill=${`url(#${id}g)`} /><circle cx="88" cy="112" r="44" fill="var(--kind)" /></g>
    ${Array.from({ length: n }, (_, i) => {
      const at = ((n > 1 ? 195 + (i + Math.floor(i / 5) * 0.8) * step : 270) * Math.PI) / 180, used = taken - i;
      const fill = allowed != null && i >= allowed ? "var(--warn-fill)" : used >= 1 ? "var(--kind)" : used > 0 ? `url(#${id}h)` : i < taken + waiting ? `url(#${id}w)` : "none";
      return html`<circle key=${i} class="lt-ray" style=${{ "--i": Math.min(i, 30) }} cx=${(88 + 76 * Math.cos(at)).toFixed(2)} cy=${(108 + 76 * Math.sin(at)).toFixed(2)}
        r=${Math.max(0.6, fill === "none" ? r - 0.5 : r).toFixed(2)} fill=${fill} ...${fill === "none" ? { stroke: "var(--open)", "stroke-width": 1.2 } : {}} />`;
    })}
  </svg>`;
}
/* The sun coming up behind the lookup and the sign-in. `of` dots stand over
   it, `lit` of them filled (a digit typed, a dot lit), and it climbs as they
   fill. Decoration only. */
function Dawn({ of = 5, lit = 0 }) {
  const n = Math.min(of, lit);
  return html`<svg class="lt-dawn" aria-hidden="true" viewBox="0 0 320 128"><defs>
      <radialGradient id="lt-dawn"><stop offset=".42" stop-color="var(--sun-glow)" stop-opacity=".95" /><stop offset="1" stop-color="var(--sun-glow)" stop-opacity="0" /></radialGradient>
    </defs>
    <g class="lt-sun" style=${{ "--sink": `${(34 - (n / of) * 34).toFixed(1)}px` }}><circle cx="160" cy="140" r="124" fill="url(#lt-dawn)" /><circle cx="160" cy="140" r="78" fill="var(--sun)" /></g>
    ${Array.from({ length: of }, (_, i) => {
      const at = ((222 + (i * 96) / (of - 1)) * Math.PI) / 180;
      return html`<circle key=${i} class=${cx("lt-ray", "lt-dawn-dot", i < n && "is-lit")} style=${{ "--i": i }} cx=${(160 + 116 * Math.cos(at)).toFixed(1)} cy=${(140 + 116 * Math.sin(at)).toFixed(1)} r="6" />`;
    })}
  </svg>`;
}

/* ----- toasts ----- */
function showToast(message, opts) {
  window.dispatchEvent(new CustomEvent("lt-toast", { detail: { message, action: opts?.action || null, bad: !!opts?.bad } }));
}
function ToastHost() {
  const [toast, setToast] = useState(null);
  const timer = useRef(null);
  const dismiss = () => {
    clearTimeout(timer.current);
    if (prefersReducedMotion()) return setToast(null);
    setToast((t) => (t ? { ...t, leaving: true } : t));
    timer.current = setTimeout(() => setToast(null), 200);
  };
  const dismissRef = useRef(dismiss);
  dismissRef.current = dismiss;
  useEffect(() => {
    const on = (e) => {
      const d = e.detail || {};
      const message = String(d.message || "");
      setToast({ id: Date.now(), message, action: d.action, bad: d.bad });
      clearTimeout(timer.current);
      // Long enough to read: a long message stays longer.
      timer.current = setTimeout(() => dismissRef.current(), Math.max(d.action ? 6000 : 2400, Math.min(9000, 900 + message.length * 60)));
    };
    window.addEventListener("lt-toast", on);
    return () => window.removeEventListener("lt-toast", on);
  }, []);
  // The live region stays in the page; screen readers miss one that appears
  // together with its message.
  return html`<div class="lt-toast-wrap" role="status" aria-live="polite">
    ${toast && html`<div key=${toast.id} class=${cx("lt-toast", toast.action && "has-action", toast.leaving && "is-leaving")}>
      <i class=${cx("lt-toast-mark", toast.bad && "is-bad")} aria-hidden="true">${toast.bad ? "!" : html`<${CheckIcon} size=${13} />`}</i>
      <span>${toast.message}</span>
      ${toast.action && html`<button type="button" onClick=${() => { toast.action.onClick?.(); dismiss(); }}>${toast.action.label}</button>`}
    </div>`}
  </div>`;
}

/* ----- dialogs and sheets ----- */

// Open dialogs, top last: Escape closes only the top one, and Tab stays
// inside it. While any is open the page behind doesn't scroll.
const stack = [];
const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';
function lockPage() {
  const root = document.documentElement, on = stack.length > 0;
  if (on === root.classList.contains("lt-locked")) return;
  // A desktop scrollbar's room is kept while it's hidden (0 on phones).
  root.style.paddingRight = on ? `${Math.max(0, window.innerWidth - root.clientWidth)}px` : "";
  root.classList.toggle("lt-locked", on);
}
if (typeof window !== "undefined") {
  window.addEventListener("keydown", (e) => {
    const top = stack[stack.length - 1];
    if (!top) return;
    if (e.key === "Escape") {
      e.preventDefault();
      top.close.current();
      return;
    }
    if (e.key !== "Tab" || !top.el.current) return;
    const box = top.el.current;
    const els = [...box.querySelectorAll(FOCUSABLE)].filter((el) => !el.closest("[inert]") && el.getClientRects().length);
    if (!els.length) return e.preventDefault();
    const first = els[0], last = els[els.length - 1], at = document.activeElement;
    if (e.shiftKey && (at === first || at === box || !box.contains(at))) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && (at === last || !box.contains(at))) {
      e.preventDefault();
      first.focus();
    }
  });
}

/* springTo — move a value to `to` as a mass on a damped spring, starting at
   `from` with `velocity` (units per second). Returns a function that stops it. */
function springTo({ from, to, velocity = 0, stiffness = 520, damping = 34, onUpdate, onDone }) {
  let x = from, v = velocity, last = null, raf = 0;
  const step = (now) => {
    let dt = last == null ? 1 / 60 : Math.min(0.064, (now - last) / 1000);
    last = now;
    while (dt > 0) {
      const h = Math.min(dt, 1 / 240);
      v += (-stiffness * (x - to) - damping * v) * h;
      x += v * h;
      dt -= h;
    }
    if (Math.abs(x - to) < 0.3 && Math.abs(v) < 8) {
      onUpdate(to);
      onDone?.();
      return;
    }
    onUpdate(x);
    raf = requestAnimationFrame(step);
  };
  raf = requestAnimationFrame(step);
  return () => cancelAnimationFrame(raf);
}

/* useSheetDrag — pull a bottom sheet down to close it, as on iOS. Only when
   the sheet is scrolled to its top and the finger moves mostly down. A quick
   flick or a pull past a third of its height flings it away at the finger's
   speed; anything less springs back, carrying the release velocity. */
function useSheetDrag(sheetRef, backdropRef, close, enabled) {
  const [flung, setFlung] = useState(false);
  const closeRef = useRef(close);
  closeRef.current = close;
  useEffect(() => {
    const el = enabled && sheetRef.current;
    if (!el) return;
    let start = null, dragging = false, offset = 0, samples = [], stopSpring = null, done = false;
    const setY = (y) => {
      offset = y;
      el.style.transform = y ? `translateY(${y}px)` : "";
      const bd = backdropRef.current;
      if (bd) bd.style.opacity = y > 0 ? String(Math.max(0.25, 1 - y / (el.offsetHeight * 1.4))) : "";
    };
    const onStart = (e) => {
      if (done || e.touches.length !== 1 || isDrawer()) return (start = null);
      stopSpring?.();
      stopSpring = null;
      const t = e.touches[0];
      start = { x: t.clientX, y: t.clientY, base: offset };
      dragging = false;
      samples = [{ y: t.clientY, t: e.timeStamp }];
    };
    const onMove = (e) => {
      if (!start || done) return;
      const t = e.touches[0];
      const dx = t.clientX - start.x, dy = t.clientY - start.y;
      if (!dragging) {
        // Don't take over a gesture that started in a text box.
        if (/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) return (start = null);
        if (el.scrollTop <= 0 && dy > 0 && e.cancelable) e.preventDefault();
        if (el.scrollTop > 0 || dy < 8 || Math.abs(dy) < Math.abs(dx) * 1.2) {
          if (Math.abs(dx) > 10 || dy < -8 || el.scrollTop > 0) start = null;
          return;
        }
        dragging = true;
        start.y = t.clientY;
        el.getAnimations?.().forEach((an) => {
          try {
            an.finish();
          } catch {}
        });
      }
      e.preventDefault();
      const raw = start.base + (t.clientY - start.y);
      setY(raw >= 0 ? raw : -(1 - 1 / (1 + (-raw * 0.55) / 120)) * 120);
      samples.push({ y: t.clientY, t: e.timeStamp });
      while (samples.length > 2 && e.timeStamp - samples[0].t > 90) samples.shift();
    };
    const onEnd = (e) => {
      if (!start) return;
      start = null;
      if (!dragging) return;
      dragging = false;
      const a = samples[0], b = samples[samples.length - 1];
      const ms = Math.max(1, (b?.t ?? 0) - (a?.t ?? 0));
      const stale = e.timeStamp - (b?.t ?? 0) > 80;
      const v = stale ? 0 : ((b?.y ?? 0) - (a?.y ?? 0)) / ms;
      const h = el.offsetHeight;
      if (offset > 0 && (v > 0.5 || offset > h / 3)) {
        done = true;
        setFlung(true);
        const dist = h + 140 - offset;
        const dur = Math.round(Math.max(110, Math.min(180, dist / Math.max(v, 1.6))));
        el.style.transition = `transform ${dur}ms cubic-bezier(0.3, 0.7, 0.6, 1)`;
        const bd = backdropRef.current;
        if (bd) {
          bd.style.transition = `opacity ${dur + 40}ms ease-out`;
          bd.style.opacity = "0";
        }
        requestAnimationFrame(() => (el.style.transform = `translateY(${h + 140}px)`));
        closeRef.current();
        return;
      }
      if (prefersReducedMotion()) return setY(0);
      stopSpring = springTo({ from: offset, to: 0, velocity: v * 1000, onUpdate: setY, onDone: () => (stopSpring = null) });
    };
    el.addEventListener("touchstart", onStart, { passive: true });
    el.addEventListener("touchmove", onMove, { passive: false });
    el.addEventListener("touchend", onEnd);
    el.addEventListener("touchcancel", onEnd);
    return () => {
      stopSpring?.();
      el.removeEventListener("touchstart", onStart);
      el.removeEventListener("touchmove", onMove);
      el.removeEventListener("touchend", onEnd);
      el.removeEventListener("touchcancel", onEnd);
    };
  }, [enabled]);
  return flung;
}

/* Modal — the dimmed backdrop and the card every dialog shares. `sheet`
   makes it a bottom sheet you can pull down to close. onClose runs after
   the exit animation; call the `close` passed to children to animate out.
   Render modals outside the rising screen (.lt-view), never inside a card. */
function Modal({ onClose, sheet, label, maxWidth = 520, zIndex = 70, role = "dialog", children }) {
  const ref = useRef(null);
  const backdropRef = useRef(null);
  const [closing, setClosing] = useState(false);
  const closingRef = useRef(false);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;
  const close = useCallback(() => {
    if (closingRef.current) return;
    closingRef.current = true;
    setClosing(true);
    setTimeout(() => onCloseRef.current?.(), prefersReducedMotion() ? 0 : 180);
  }, []);
  const closeRef = useRef(close);
  // Before it's painted, so an Escape pressed at once closes this one and
  // not the dialog under it.
  useLayoutEffect(() => {
    const entry = { close: closeRef, el: ref };
    stack.push(entry);
    lockPage();
    const prev = document.activeElement;
    ref.current?.focus({ preventScroll: true });
    return () => {
      const i = stack.indexOf(entry);
      if (i >= 0) stack.splice(i, 1);
      lockPage();
      if (prev && prev.focus && document.contains(prev)) prev.focus({ preventScroll: true });
    };
  }, []);
  const flung = useSheetDrag(ref, backdropRef, close, sheet);
  const downOnBackdrop = useRef(false);
  const st = cx(closing && "is-closing", flung && "is-flung");
  return html`<div ref=${backdropRef} class=${cx("lt-backdrop", sheet && "is-bottom", st)} style=${{ zIndex }}
      onPointerDown=${(e) => (downOnBackdrop.current = e.target === e.currentTarget)}
      onClick=${(e) => e.target === e.currentTarget && downOnBackdrop.current && close()}>
    <div ref=${ref} tabIndex="-1" role=${role} aria-modal="true" aria-label=${label}
      class=${cx("lt-modal", sheet ? "is-sheet" : "is-center", st)} style=${{ maxWidth: maxWidth + "px" }}>
      ${sheet && html`<span class="lt-grabber" aria-hidden="true" />`}
      ${typeof children === "function" ? children(close) : children}
    </div>
  </div>`;
}

function ModalHead({ title, sub, onClose, children }) {
  return html`<div class="lt-modal-head">
    <div>
      ${children || html`<div class="lt-modal-title">${title}</div>`}
      ${sub && html`<div class="lt-head-sub">${sub}</div>`}
    </div>
    <button type="button" class="lt-icon-btn is-quiet" aria-label="Close" onClick=${onClose}><${XIcon} /></button>
  </div>`;
}

/* askConfirm — an in-app confirm(). Resolves true when confirmed. */
function askConfirm(opts) {
  return new Promise((resolve) => window.dispatchEvent(new CustomEvent("lt-confirm", { detail: { opts: opts || {}, resolve } })));
}
function ConfirmHost() {
  const [req, setReq] = useState(null);
  const answer = useRef(false);
  useEffect(() => {
    const on = (e) =>
      setReq((cur) => {
        cur?.resolve(false);
        answer.current = false;
        return { id: Date.now(), ...e.detail };
      });
    window.addEventListener("lt-confirm", on);
    return () => window.removeEventListener("lt-confirm", on);
  }, []);
  if (!req) return null;
  const { title, body, confirmLabel = "OK", danger } = req.opts;
  return html`<${Modal} key=${req.id} zIndex=${95} maxWidth=${380} role="alertdialog" label=${title}
      onClose=${() => { req.resolve(answer.current); setReq(null); }}>
    ${(close) => html`
      <div class="lt-modal-title">${title}</div>
      ${body && html`<p class="lt-confirm-body">${body}</p>`}
      <div class="lt-btnrow is-end">
        <button type="button" class="lt-btn" onClick=${() => { answer.current = false; close(); }}>Cancel</button>
        <button type="button" class=${cx("lt-btn", danger ? "is-danger-solid" : "is-primary")}
          onClick=${() => { answer.current = true; close(); }}>${confirmLabel}</button>
      </div>`}
  <//>`;
}

/* ----- small controls ----- */
function Field({ label, hint, children }) {
  return html`<label class="lt-field">
    <span class="label">${label}</span>
    ${children}
    ${hint && html`<div class="lt-hint">${hint}</div>`}
  </label>`;
}

function Switch({ checked, onChange, label }) {
  return html`<label class="lt-switch-row">
    <span>${label}</span>
    <input type="checkbox" class="lt-switch" checked=${checked} onChange=${(e) => onChange(e.currentTarget.checked)} />
  </label>`;
}

function Spinner() {
  return html`<span class="lt-spin" aria-hidden="true" />`;
}

/* ----- icons -----
   Only where an icon does a job: a button too small for words, a sort
   direction, a search box. Round ends, to go with the dots. */
const svg = (size, body, width = 1.8) =>
  html`<svg aria-hidden="true" width=${size} height=${size} viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width=${width} stroke-linecap="round" stroke-linejoin="round">${body}</svg>`;
const XIcon = ({ size = 18 }) => svg(size, html`<path d="M5 5l14 14M19 5L5 19" />`);
const SearchIcon = ({ size = 18 }) => svg(size, html`<circle cx="10.5" cy="10.5" r="6.5" /><path d="M20.5 20.5l-5.3-5.3" />`);
const CHEVRONS = { left: "M15 6l-6 6 6 6", down: "M6 9l6 6 6-6", up: "M6 15l6-6 6 6", right: "M9 6l6 6-6 6", both: "M7 9.5l5-5 5 5M7 14.5l5 5 5-5" };
const ChevronIcon = ({ size = 14, dir = "right" }) => svg(size, html`<path d=${CHEVRONS[dir] || CHEVRONS.right} />`, 2.2);
const RefreshIcon = ({ size = 18 }) => svg(size, html`<path d="M20 11.5a8 8 0 1 0-2.4 5.7" /><path d="M20.5 4.5v7h-7" />`);
const EyeIcon = ({ size = 20 }) =>
  svg(size, html`<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z" /><circle cx="12" cy="12" r="3" />`);
const EyeOffIcon = ({ size = 20 }) =>
  svg(size, html`<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z" /><circle cx="12" cy="12" r="3" /><path d="M4 4l16 16" />`);
const CheckIcon = ({ size = 12 }) => svg(size, html`<path d="M4.5 12.5l5 5L20 6.5" />`, 2.8);
const TrashIcon = ({ size = 18 }) => svg(size, html`<path d="M4 7h16M10 11v6M14 11v6M6 7l1 14h10l1-14M9 7V3.5h6V7" />`);
const PlusIcon = ({ size = 20 }) => svg(size, html`<path d="M12 5v14M5 12h14" />`, 2.2);
const ArrowIcon = ({ size = 16 }) => svg(size, html`<path d="M7 17L17 7M8.5 7H17v8.5" />`, 2);
const PeopleIcon = ({ size = 20 }) =>
  svg(size, html`<circle cx="9" cy="8" r="3.5" /><path d="M2.5 19.5c.6-3.6 3.2-5.5 6.5-5.5s5.9 1.9 6.5 5.5M15.5 4.8a3.5 3.5 0 0 1 0 6.4M18 14.6c1.9.8 3.1 2.5 3.5 4.9" />`);
const InboxIcon = ({ size = 20 }) => svg(size, html`<path d="M3.5 13.5L6 5h12l2.5 8.5V19h-17zM3.5 13.5H9c0 1.7 1.3 3 3 3s3-1.3 3-3h5.5" />`);
const ClockIcon = ({ size = 20 }) => svg(size, html`<circle cx="12" cy="12" r="8.5" /><path d="M12 7v5.3l3.5 2" />`);
const BarsIcon = ({ size = 20 }) => svg(size, html`<path d="M5 20v-6M12 20V4M19 20v-9" />`, 3);
const MoreIcon = ({ size = 20 }) => svg(size, html`<path d="M5 8h14M5 12h14M5 16h9" />`, 2);

/* A heading in two weights: light, with its last word (or `strong`) bold. */
function Split({ text, strong }) {
  const t = String(text || ""), at = strong ? t.lastIndexOf(strong) : t.trimEnd().lastIndexOf(" ") + 1;
  if (at <= 0) return html`<b>${t}</b>`;
  return html`<span class="is-light">${t.slice(0, at)}</span><b>${t.slice(at)}</b>`;
}

/* Dock: on a phone, a floating bar with a screen's main actions in reach of
   a thumb. Wide screens have them in view already (styles.css hides it). A
   pale patch slides to the part of the page being read.
   items: { id, label, icon, onClick, badge?, main?, on? }. */
function Dock({ label, items }) {
  const ref = useRef(null);
  const [patch, setPatch] = useState(null);
  const at = items.findIndex((x) => x.on);
  useLayoutEffect(() => {
    const el = ref.current?.querySelectorAll("button")[at];
    setPatch(el && el.offsetWidth ? { width: `${el.offsetWidth}px`, transform: `translateX(${el.offsetLeft}px)` } : null);
  }, [at, items.length]);
  return html`<nav ref=${ref} class="lt-dock" aria-label=${label}>
    ${patch && html`<span class="lt-dock-patch" aria-hidden="true" style=${patch} />`}
    ${items.map((x) => html`<button key=${x.id} type="button" class=${cx(x.main && "is-main", x.on && "is-on")} aria-label=${x.label}
      aria-current=${x.on ? "true" : undefined} onClick=${x.onClick}>
      ${x.icon}<span aria-hidden="true">${x.short || x.label}</span>
      ${x.badge > 0 && html`<i key=${x.badge} class="lt-badge" aria-hidden="true">${x.badge}</i>`}
    </button>`)}
  </nav>`;
}
/* Which of a page's parts (element ids, in order) is being read, and a way
   to go to one. For a Dock that moves around a long page. */
function useParts(ids) {
  const [at, setAt] = useState(ids[0]);
  useEffect(() => {
    let raf = 0;
    const look = () => {
      raf = 0;
      const root = document.documentElement;
      const end = root.scrollHeight - window.innerHeight - window.scrollY < 4 && window.scrollY > 0;
      const seen = ids.filter((id) => (document.getElementById(id)?.getBoundingClientRect().top ?? Infinity) < window.innerHeight * 0.4);
      setAt(end ? ids[ids.length - 1] : seen[seen.length - 1] || ids[0]);
    };
    const on = () => (raf ||= requestAnimationFrame(look));
    addEventListener("scroll", on, { passive: true });
    return () => {
      removeEventListener("scroll", on);
      cancelAnimationFrame(raf);
    };
  }, [ids.join()]);
  const go = (id) => document.getElementById(id)?.scrollIntoView({ behavior: prefersReducedMotion() ? "auto" : "smooth", block: "start" });
  return [at, go];
}

/* useGlide — when a list is put in another order, its rows glide from where
   they were instead of jumping. `order` says what order they're in (their
   keys, joined); rows carry the same key as data-k. */
function useGlide(order) {
  const ref = useRef(null);
  const was = useRef(null);
  useLayoutEffect(() => {
    const list = ref.current;
    if (!list) return void (was.current = null);
    const old = was.current, now = new Map();
    const rows = [...list.children];
    for (const el of rows) now.set(el.dataset.k, el.offsetTop);
    was.current = now;
    if (!old || prefersReducedMotion() || !list.animate) return;
    const top = list.getBoundingClientRect().top, vh = window.innerHeight;
    for (const el of rows) {
      const to = now.get(el.dataset.k), from = old.get(el.dataset.k);
      if (top + to > vh + 80 || top + to < -160) continue; // out of sight
      if (from == null) el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 220, easing: "ease-out" });
      else if (from !== to) {
        const dy = Math.max(-vh, Math.min(vh, from - to));
        el.animate([{ transform: `translateY(${dy}px)` }, { transform: "none" }], { duration: 420, easing: "cubic-bezier(0.22, 0.9, 0.3, 1)" });
      }
    }
  }, [order]);
  return ref;
}

/* The app's mark (also the home-screen icon): the circles, on a tile. */
const MarkIcon = ({ size = 32 }) => html`<svg aria-hidden="true" width=${size} height=${size} viewBox="0 0 32 32">
  <defs><clipPath id="lt-mark"><rect width="32" height="32" rx="10" /></clipPath></defs>
  <g clip-path="url(#lt-mark)"><path fill="#ffe8d1" d="M0 0h32v32H0z" /><circle cx="23" cy="9" r="12.5" fill="#fff" /><circle cx="23" cy="9" r="8.5" fill="#fcd670" />
  <circle cx="9.5" cy="15.5" r="5.5" fill="#4d4fbe" /><circle cx="19" cy="25" r="3.5" fill="#e4604f" /></g>
</svg>`;

return {html, render, useState, useEffect, useLayoutEffect, useRef, useMemo, useCallback, prefersReducedMotion, cx, DRAWER_MQ, Section, SectionHead, SegToggle, Collapse, FoldRow, SkeletonRows, Digits, Swap, Sky, Dawn, showToast, ToastHost, springTo, Modal, ModalHead, askConfirm, ConfirmHost, Field, Switch, Spinner, XIcon, SearchIcon, ChevronIcon, RefreshIcon, EyeIcon, EyeOffIcon, CheckIcon, TrashIcon, PlusIcon, ArrowIcon, PeopleIcon, InboxIcon, ClockIcon, BarsIcon, MoreIcon, Split, Dock, useParts, useGlide, MarkIcon};
})();
const D = (() => {
/* data.js — where records live.
   With the API address in config.js, everything goes through the Leave
   Tracker API, a Neon Function next to the Postgres database (neon/api.mjs).
   Without it the app runs a demo on this device only (made-up members, kept
   in localStorage), so it can be tried before Neon is set up. */
const {normaliseEmpNo,isValidEmpNo,KINDS,KIND_KEYS,RANKS,checkRankTable,currentYear,logText,rollOrNull,sortMembers,GRANT_KIND,checkEntry,cleanRemark,checkRemark,canRemark,canGrant} = G;

const cfg = window.LT_CONFIG || {};
const API = String(cfg.api || "").replace(/\/+$/, "");
const DEMO = !API;
const DEMO_PASSWORD = "demo";

/* ---------------------------------------------------------------- errors */
class AppError extends Error {}
const OFFLINE = "Couldn't reach the server. Check your connection and try again.";
function friendly(err) {
  if (err instanceof AppError) return err;
  const msg = String(err?.message || err || "");
  if (/failed to fetch|networkerror|load failed|network request failed/i.test(msg)) return new AppError(OFFLINE);
  // Anything else is a fault in the app, not something to show as it is.
  console.error(err);
  return new AppError("Something went wrong. Try again.");
}

/* Shape every member the same way, wherever it came from. */
const asList = (x, key) => (Array.isArray(x) ? x : Object.entries(x || {}).map(([k, v]) => ({ ...v, [key]: k })));
const asISO = (t) => (t ? new Date(t).toISOString() : null);
function shape(row) {
  if (!row) return null;
  return {
    emp_no: row.emp_no,
    full_name: row.full_name,
    rank: row.rank || "",
    station: row.station || "",
    active: row.active !== false,
    roll_order: rollOrNull(row.roll_order),
    updated_at: asISO(row.updated_at),
    // An allowance left unset stays null ("No allowance set"), not 0.
    entitlements: asList(row.entitlements, "year").map((e) => {
      const ent = { year: +e.year };
      for (const k of KIND_KEYS) ent[KINDS[k].col] = e[KINDS[k].col] == null ? null : Number(e[KINDS[k].col]);
      return ent;
    }),
    // Only the kinds the app tracks (a demo saved before v2.0 may hold vacation leave).
    entries: asList(row.entries, "id").filter((e) => KINDS[e.kind]).map((e) => ({
      id: e.id,
      kind: e.kind,
      start_date: e.start_date,
      end_date: e.end_date,
      days: Number(e.days),
      certified: !!e.certified,
      note: e.note || "",
    })),
  };
}

/* What gets stored, from the forms. */
const allowanceCols = (d) => Object.fromEntries(KIND_KEYS.map((k) => [KINDS[k].col, d[KINDS[k].col] ?? null]));
const entryRow = (e) => ({
  kind: e.kind,
  start_date: e.start_date,
  end_date: e.end_date,
  days: Number(e.days),
  certified: e.kind === "sick" && !!e.certified,
  note: String(e.note || "").trim() || null,
});
const detailFields = (f) => ({
  full_name: String(f.full_name).trim(),
  rank: String(f.rank || "").trim() || null,
  station: String(f.station || "").trim() || null,
  active: f.active !== false,
  roll_order: rollOrNull(f.roll_order),
});
const newId = () => (crypto.randomUUID ? crypto.randomUUID().replace(/-/g, "") : String(Math.random()).slice(2) + Date.now()).slice(0, 20);
const safeId = (id) => (/^[A-Za-z0-9_-]{1,40}$/.test(String(id || "")) ? String(id) : newId());
/* Leave an Assistant Superintendent or the Superintendent granted, as the
   screens use it. */
const shapeGrant = (r) => ({
  id: r.id,
  emp_no: r.emp_no,
  member_name: r.member_name || "",
  rank: r.rank || "",
  station: r.station || "",
  kind: r.kind || GRANT_KIND,
  start_date: r.start_date,
  end_date: r.end_date,
  days: Number(r.days),
  note: r.note || "",
  status: r.status,
  granted_name: r.granted_name || r.granted_email || "",
  granted_email: r.granted_email || "",
  granted_at: asISO(r.granted_at),
  decided_by: r.decided_by || "",
  decided_at: asISO(r.decided_at),
  reason: r.reason || "",
  remarks: (r.remarks || []).map(shapeRemark),
});
/* A staff remark (never shown to the member). */
const shapeRemark = (r) => ({
  id: Number(r.id),
  emp_no: r.emp_no,
  entry_id: r.entry_id || null,
  request_id: r.request_id == null ? null : Number(r.request_id),
  body: r.body || "",
  author_email: r.author_email || "",
  author_name: r.author_name || r.author_email || "",
  author_role: r.author_role || "",
  created_at: asISO(r.created_at),
  restored_at: asISO(r.restored_at), // put back from a backup (v2.10)
});
/* A remark as a backup carries it, to restore. */
const remarkRow = (r) => ({ entry_id: r.entry_id || null, body: r.body, author_email: r.author_email,
  author_name: r.author_name || null, author_role: r.author_role, created_at: r.created_at });
/* Where a remark goes: { emp_no, entry_id?, request_id? }. */
const remarkTarget = (to) => ({
  emp_no: normaliseEmpNo(to.emp_no),
  entry_id: to.entry_id || undefined,
  request_id: to.request_id ?? undefined,
});
/* A member as an Assistant Superintendent sees them: departmental leave
   only, and grants still waiting. */
const shapeForGrants = (row) => ({
  ...shape(row),
  pending: (row.pending || []).map((p) => ({ id: p.id, start_date: p.start_date, end_date: p.end_date, days: Number(p.days), granted_name: p.granted_name || "" })),
});
const grantRow = (empNo, e) => ({
  emp_no: normaliseEmpNo(empNo),
  start_date: e.start_date,
  end_date: e.end_date,
  days: Number(e.days),
  note: String(e.note || "").trim() || null,
});
/* Who's signed in: { email, role, name }. */
const whoFrom = (t) => (t ? { email: t.email, role: t.role || null, name: t.name || null } : null);

/* A whole member as imported or restored from a backup. */
const fullRecord = (m) => ({
  emp_no: m.emp_no,
  ...detailFields(m),
  entitlements: Object.fromEntries((m.entitlements || []).map((e) => [String(e.year), allowanceCols(e)])),
  entries: Object.fromEntries((m.entries || []).map((e) => [safeId(e.id), entryRow(e)])),
});
/* ================================================================ Neon */
/* Every call goes to the API function. The sign-in token (12 hours) is kept
   in this browser and sent as a bearer token: no cookies. It also says who
   signed in and their role, so the right screen shows at once; the API
   checks the role itself on every call. */
const TOKEN_KEY = "lt:officer";
const TIMEOUT_MS = 30_000;
const listeners = new Set();
// Kept here too, for a browser that blocks storage: signed in until the
// page closes, instead of not at all.
let held = null;
function readToken() {
  let t = held;
  try {
    t = JSON.parse(localStorage.getItem(TOKEN_KEY));
  } catch {}
  try {
    if (t?.token && t.exp * 1000 > Date.now() + 30_000) return t;
  } catch {}
  return null;
}
function setToken(t) {
  held = t;
  try {
    if (t) localStorage.setItem(TOKEN_KEY, JSON.stringify(t));
    else localStorage.removeItem(TOKEN_KEY);
  } catch {}
  const user = whoFrom(t);
  listeners.forEach((fn) => fn(user));
}
/* The reading calls the Superintendent shares with the leave officer. */
const readBase = () => (readToken()?.role === "supt" ? "/supt" : "/officer");
/* Remarks: everyone signed in, each under their own role. */
const roleBase = () => ({ supt: "/supt", asupt: "/asupt" })[readToken()?.role] || "/officer";
async function call(method, path, body, { officer = true } = {}) {
  const headers = { "content-type": "application/json" };
  if (officer) {
    const t = readToken();
    if (!t) {
      setToken(null);
      throw new AppError("Your sign-in has expired. Sign in again.");
    }
    headers.authorization = `Bearer ${t.token}`;
  }
  // A stalled connection gives up rather than spinning for ever. The
  // database sleeps when idle, so the first call can take a few seconds.
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), TIMEOUT_MS);
  let res, data;
  try {
    res = await fetch(API + path, { method, headers, body: body === undefined ? undefined : JSON.stringify(body), signal: ctl.signal });
    data = await res.json().catch(() => ({}));
  } catch {
    throw new AppError(ctl.signal.aborted ? "The server took too long to answer. Try again." : OFFLINE);
  } finally {
    clearTimeout(timer);
  }
  if (res.status === 401 && officer) setToken(null);
  if (!res.ok) throw new AppError(data.error || `Something went wrong (${res.status}). Try again.`);
  return data;
}
const enc = encodeURIComponent;

const neonBackend = {
  async lookup(empNo) {
    const n = normaliseEmpNo(empNo);
    if (!isValidEmpNo(n)) return null;
    return shape((await call("GET", `/lookup/${enc(n)}`, undefined, { officer: false })).member);
  },
  async getUser() {
    return whoFrom(readToken());
  },
  async onAuthChange(fn) {
    listeners.add(fn);
    return () => listeners.delete(fn);
  },
  async signIn(email, password) {
    const t = await call("POST", "/auth/sign-in", { email, password }, { officer: false });
    setToken(t);
  },
  async signOut() {
    setToken(null);
  },
  /* Who's signed in, as the API sees it now ({ email, role, name }). Keeps
     the stored role up to date (a sign-in from before v2.7 has none). */
  async whoAmI() {
    const me = await call("GET", "/auth/me");
    const t = readToken();
    if (t && (t.role !== me.role || t.name !== me.name)) {
      held = { ...t, role: me.role, name: me.name };
      try {
        localStorage.setItem(TOKEN_KEY, JSON.stringify(held));
      } catch {}
    }
    return me;
  },
  async isAdmin() {
    try {
      return (await neonBackend.whoAmI()).role === "officer";
    } catch (e) {
      if (!readToken()) return false;
      throw e;
    }
  },
  /* A new password signs out every other device; this one carries on. */
  async changePassword(current, next) {
    setToken(await call("POST", "/auth/password", { current, next }));
  },
  async listMembers() {
    return (await call("GET", "/officer/members")).members.map(shape);
  },
  async getMember(empNo) {
    return shape((await call("GET", `/officer/members/${enc(empNo)}`)).member);
  },
  async saveMember(original, f) {
    const emp_no = normaliseEmpNo(f.emp_no);
    return (await call("POST", "/officer/members", { original, emp_no, ...detailFields(f) })).emp_no;
  },
  async deleteMember(empNo) {
    await call("DELETE", `/officer/members/${enc(empNo)}`);
  },
  async saveAllowance(empNo, year, days) {
    await call("PUT", `/officer/members/${enc(empNo)}/allowances/${+year}`, allowanceCols(days));
  },
  /* Many members' allowances at once: rows from logic.bulkRows() / fillRows(). */
  async bulkAllowance(rows) {
    await call("POST", "/officer/allowances", { rows });
  },
  async saveEntry(empNo, e) {
    await call("POST", `/officer/members/${enc(empNo)}/entries`, { id: e.id || undefined, ...entryRow(e) });
  },
  async deleteEntry(empNo, id) {
    await call("DELETE", `/officer/members/${enc(empNo)}/entries/${enc(id)}`);
  },
  /* Each rank's allowance: { rankId: { sick_days, dept_days } }. */
  async getRankAllowances() {
    return readRankTable((await call("GET", "/officer/rank-allowances")).ranks);
  },
  /* Save the table, and in the same go any members' allowances that follow it. */
  async saveRankAllowances(table, rows = []) {
    await call("PUT", "/officer/rank-allowances", { ranks: table, rows });
  },
  /* Add many new members (from a CSV, or a backup with their allowances,
     leave and remarks). All or nothing: if any number is already in use,
     nobody is added. */
  async importMembers(list) {
    const members = list.map((m) => ({
      emp_no: m.emp_no,
      ...detailFields(m),
      entitlements: (m.entitlements || []).map((e) => ({ year: +e.year, ...allowanceCols(e) })),
      entries: (m.entries || []).map((e) => ({ id: e.id, ...entryRow(e) })),
      remarks: (m.remarks || []).map(remarkRow),
    }));
    return (await call("POST", "/officer/import", { members })).added;
  },
  /* The change log, newest first: { entries, more }. `member` (a number)
     for one member's history; `before` (an entry id) for the next page. */
  async getLog({ member, before } = {}) {
    const q = new URLSearchParams(); // (its .size is missing before iOS 17)
    if (member) q.set("member", member);
    if (before) q.set("before", before);
    return call("GET", `${readBase()}/log${String(q) && `?${q}`}`);
  },

  /* ----- granted leave ----- */
  /* Assistant Superintendents: active members with their departmental
     leave and any grants waiting. They and the Superintendent: their own
     grants; grant; take one back. */
  async grantMembers() {
    return (await call("GET", "/asupt/members")).members.map(shapeForGrants);
  },
  async myGrants() {
    return (await call("GET", readToken()?.role === "supt" ? "/supt/requests/mine" : "/asupt/requests")).grants.map(shapeGrant);
  },
  async sendGrant(empNo, e) {
    return (await call("POST", `${roleBase()}/requests`, grantRow(empNo, e))).id;
  },
  async withdrawGrant(id) {
    await call("DELETE", `${roleBase()}/requests/${enc(id)}`);
  },
  /* The leave officer (and, to read, the Superintendent): grants
     waiting ("pending", oldest first) or decided ("decided", newest first). */
  async listGrants({ status = "pending" } = {}) {
    return (await call("GET", `${readBase()}/requests?status=${enc(status)}`)).grants.map(shapeGrant);
  },
  async approveGrant(id) {
    return call("POST", `/officer/requests/${enc(id)}/approve`, {});
  },
  async rejectGrant(id, reason) {
    await call("POST", `/officer/requests/${enc(id)}/reject`, { reason });
  },
  /* The Superintendent: every member, to read. */
  async overviewMembers() {
    return (await call("GET", "/supt/members")).members.map(shape);
  },

  /* ----- remarks (staff only) ----- */
  /* One member's remarks, oldest first: all of them for the leave officer
     and the Superintendent; for an Assistant Superintendent, those on the
     member's page and their departmental leave. A grant's own come with it
     from listGrants() and myGrants(). */
  async memberRemarks(empNo) {
    return (await call("GET", `${roleBase()}/members/${enc(empNo)}/remarks`)).remarks.map(shapeRemark);
  },
  /* The leave officer, for the backup: everyone's remarks on members' pages
     and leave (not those only on a grant still waiting or turned down). */
  async allRemarks() {
    return (await call("GET", "/officer/remarks")).remarks.map(shapeRemark);
  },
  /* `to`: { emp_no } for their page, plus entry_id (a spell of leave) or
     request_id (a grant). Returns the remark as saved. */
  async addRemark(to, body) {
    return shapeRemark((await call("POST", `${roleBase()}/remarks`, { ...remarkTarget(to), body })).remark);
  },
  async deleteRemark(id) {
    await call("DELETE", `${roleBase()}/remarks/${enc(id)}`);
  },
};

/* The stored rank table, keeping only ranks still on the list. */
function readRankTable(t) {
  const known = Object.fromEntries(Object.entries(t || {}).filter(([id]) => RANKS.some((r) => r.id === id)));
  return checkRankTable(known) || {};
}

/* ================================================================ demo */
const DEMO_KEY = "lt:demo:v4"; // v4: sick and departmental leave only
const DEMO_RANKS_KEY = "lt:demo:v4:ranks";
// Demo data from earlier versions, cleared once.
["lt:demo:v3", "lt:demo:v3:ranks"].forEach((k) => {
  try {
    localStorage.removeItem(k);
  } catch {}
});
const SESSION_KEY = "lt:demo:session";
const DEMO_LOG_KEY = "lt:demo:v4:log";
const DEMO_GRANTS_KEY = "lt:demo:v4:grants";
const DEMO_REMARKS_KEY = "lt:demo:v4:remarks";
/* In the demo the email picks the role: asp… an Assistant Superintendent,
   supt… the Superintendent, anything else the leave officer. */
const DEMO_ACCOUNTS = { officer: "officer@demo", asupt: "asp@demo", supt: "supt@demo" };
function demoAccount(email) {
  const e = String(email || "").trim().toLowerCase();
  if (/^(asp|asst)/.test(e)) return { email: e, role: "asupt", name: "Asst. Supt. M. Henry" };
  if (/^supt/.test(e)) return { email: e, role: "supt", name: "Supt. (demo)" };
  return { email: e, role: "officer", name: null };
}
const wait = (ms = 350) => new Promise((r) => setTimeout(r, ms));
const uid = newId;

function seed() {
  const y = currentYear();
  const ago = (days) => new Date(Date.now() - days * 86400000).toISOString();
  const d = (yr, m, day) => `${yr}-${String(m).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
  const e = (kind, a, b, days, certified = false, note = "") => ({ id: uid(), kind, start_date: a, end_date: b, days, certified, note });
  const ent = (year, sick_days, dept_days) => ({ year, sick_days, dept_days });
  return [
    { emp_no: "JFB12034", full_name: "Kerry-Ann Brown", rank: "F/Fr.", roll_order: 4, station: "Port Antonio", updated_at: ago(2),
      entitlements: [ent(y, 10, 20), ent(y - 1, 10, 20)],
      entries: [
        e("sick", d(y, 2, 9), d(y, 2, 11), 3, true, "Medical certificate received."),
        e("departmental", d(y, 4, 13), d(y, 4, 24), 10),
        e("sick", d(y, 9, 2), d(y, 9, 2), 1),
        e("departmental", d(y, 11, 3), d(y, 11, 7), 5),
        e("sick", d(y - 1, 6, 16), d(y - 1, 6, 19), 4, true),
        e("departmental", d(y - 1, 8, 4), d(y - 1, 8, 22), 15),
      ] },
    { emp_no: "JFB19015", full_name: "Damion Campbell", rank: "L/Cpl.", roll_order: 3, station: "Port Antonio", updated_at: ago(9),
      entitlements: [ent(y, 10, 20)],
      entries: [e("departmental", d(y, 7, 6), d(y, 7, 24), 15), e("sick", d(y, 3, 17), d(y, 3, 17), 0.5, false, "Half day.")] },
    { emp_no: "JFB21056", full_name: "Tashana Williams", rank: "F/Fr.", roll_order: 5, station: "Buff Bay", updated_at: ago(60),
      entitlements: [ent(y, 10, null)],
      entries: [e("sick", d(y, 1, 12), d(y, 1, 20), 9, true), e("sick", d(y, 5, 4), d(y, 5, 6), 3, true)] },
    { emp_no: "JFB09115", full_name: "Andre Clarke", rank: "D/O.", roll_order: 1, station: "Buff Bay", updated_at: ago(0),
      entitlements: [ent(y, 10, 24)], entries: [] },
    { emp_no: "JFB05102", full_name: "Shanique Reid", rank: "Sgt.", roll_order: 2, station: "Port Antonio", updated_at: ago(21),
      entitlements: [ent(y, 10, 24)],
      entries: [
        e("departmental", d(y, 12, 1), d(y, 12, 12), 10, false, "Approved by the Divisional Officer."),
        e("departmental", d(y, 3, 2), d(y, 3, 13), 10, false, "Includes 2 days carried forward."),
      ] },
  ].map((m) => ({ active: true, ...m }));
}
// Made-up numbers for the demo only.
const DEMO_RANKS = {
  ffr: { sick_days: 10, dept_days: 20 },
  lcpl: { sick_days: 10, dept_days: 20 },
  sgt: { sick_days: 10, dept_days: 24 },
  do: { sick_days: 10, dept_days: 24 },
};
function load() {
  try {
    const v = JSON.parse(localStorage.getItem(DEMO_KEY));
    if (Array.isArray(v)) {
      // Each member's fixed id, for their history (demo data from before v2.4 has none).
      if (v.some((m) => !m.uid)) {
        v.forEach((m) => (m.uid ||= uid()));
        save(v);
      }
      return v;
    }
  } catch {}
  const s = seed().map((m) => ({ uid: uid(), ...m }));
  localStorage.setItem(DEMO_KEY, JSON.stringify(s));
  return s;
}
/* The demo's change log, in the same words as the API's. */
function demoLog(m, action, summary) {
  if (!summary) return;
  let log = [];
  try {
    log = JSON.parse(localStorage.getItem(DEMO_LOG_KEY)) || [];
  } catch {}
  let officer = "demo";
  try {
    officer = JSON.parse(sessionStorage.getItem(SESSION_KEY))?.email || officer;
  } catch {}
  const id = (log[log.length - 1]?.id || 0) + 1;
  log.push({ id, at: new Date().toISOString(), officer, member_uid: m?.uid ?? null, emp_no: m?.emp_no ?? null, member_name: m?.full_name ?? null, action, summary });
  localStorage.setItem(DEMO_LOG_KEY, JSON.stringify(log.slice(-500)));
}
function save(list) {
  localStorage.setItem(DEMO_KEY, JSON.stringify(list));
}
/* The demo's granted leave: two waiting for the leave officer to start with. */
function loadGrants() {
  try {
    const v = JSON.parse(localStorage.getItem(DEMO_GRANTS_KEY));
    if (Array.isArray(v)) return v;
  } catch {}
  const y = currentYear();
  const by = { granted_email: DEMO_ACCOUNTS.asupt, granted_name: demoAccount(DEMO_ACCOUNTS.asupt).name, status: "pending", kind: GRANT_KIND,
    decided_by: "", decided_at: null, reason: "" };
  const g = [
    { id: 1, emp_no: "JFB19015", start_date: `${y}-12-28`, end_date: `${y}-12-30`, days: 3, note: "Family matter.", granted_at: new Date(Date.now() - 2 * 86400000).toISOString(), ...by },
    { id: 2, emp_no: "JFB21056", start_date: `${y}-12-21`, end_date: `${y}-12-22`, days: 2, note: "", granted_at: new Date(Date.now() - 3600000).toISOString(), ...by },
  ];
  saveGrants(g);
  return g;
}
function saveGrants(g) {
  localStorage.setItem(DEMO_GRANTS_KEY, JSON.stringify(g));
}
/* The demo's remarks: one on a member's page and one on a waiting grant. */
function loadRemarks() {
  try {
    const v = JSON.parse(localStorage.getItem(DEMO_REMARKS_KEY));
    if (Array.isArray(v)) return v;
  } catch {}
  const hours = (h) => new Date(Date.now() - h * 3600000).toISOString();
  const asp = demoAccount(DEMO_ACCOUNTS.asupt);
  const r = [
    { id: 1, emp_no: "JFB21056", entry_id: null, request_id: null, body: "Two spells of sick leave this year, both certified. Spoke to her on return; no concerns.",
      author_email: DEMO_ACCOUNTS.officer, author_name: DEMO_ACCOUNTS.officer, author_role: "officer", created_at: hours(30) },
    { id: 2, emp_no: "JFB19015", entry_id: null, request_id: 1, body: "Cover arranged with Port Antonio's B watch.",
      author_email: asp.email, author_name: asp.name, author_role: "asupt", created_at: hours(40) },
  ];
  saveRemarks(r);
  return r;
}
function saveRemarks(r) {
  localStorage.setItem(DEMO_REMARKS_KEY, JSON.stringify(r));
}
const demoUser = () => {
  try {
    return JSON.parse(sessionStorage.getItem(SESSION_KEY));
  } catch {
    return null;
  }
};
/* With the member's current name, rank and station, as the API joins them. */
function withMember(g, list = load(), remarks = loadRemarks()) {
  const m = list.find((x) => x.emp_no === g.emp_no);
  return shapeGrant({ ...g, member_name: m?.full_name, rank: m?.rank, station: m?.station, remarks: remarks.filter((r) => r.request_id === g.id) });
}
function demoGrant(id) {
  const all = loadGrants();
  const g = all.find((x) => x.id === +id);
  if (!g) throw new AppError("That grant no longer exists. Reload.");
  if (g.status !== "pending") throw new AppError(`That grant has already been ${g.status === "rejected" ? "turned down" : g.status}. Reload.`);
  return { all, g };
}
function touch(m) {
  m.updated_at = new Date().toISOString();
}
const authListeners = new Set();

const demoBackend = {
  async lookup(empNo) {
    await wait(450);
    const m = load().find((x) => x.emp_no === normaliseEmpNo(empNo) && x.active);
    return shape(m || null);
  },
  async getUser() {
    try {
      return JSON.parse(sessionStorage.getItem(SESSION_KEY));
    } catch {
      return null;
    }
  },
  async onAuthChange(fn) {
    authListeners.add(fn);
    return () => authListeners.delete(fn);
  },
  async signIn(email, password) {
    await wait();
    if (!email.trim()) throw new AppError("Enter your email address.");
    if (password !== DEMO_PASSWORD) throw new AppError(`Wrong password. In the demo it's “${DEMO_PASSWORD}”.`);
    const user = demoAccount(email);
    sessionStorage.setItem(SESSION_KEY, JSON.stringify(user));
    authListeners.forEach((f) => f(user));
    return user;
  },
  async signOut() {
    sessionStorage.removeItem(SESSION_KEY);
    authListeners.forEach((f) => f(null));
  },
  async whoAmI() {
    const u = demoUser();
    if (!u) throw new AppError("Your sign-in has expired. Sign in again.");
    return u.role ? u : demoAccount(u.email); // a demo sign-in from before v2.7
  },
  async isAdmin() {
    return demoUser() ? (await demoBackend.whoAmI()).role === "officer" : false;
  },
  async changePassword() {
    await wait();
    throw new AppError(`Passwords can't be changed in the demo. It's always “${DEMO_PASSWORD}”.`);
  },
  async listMembers() {
    await wait(300);
    return sortMembers(load().map(shape), "roll");
  },
  async getMember(empNo) {
    return shape(load().find((x) => x.emp_no === empNo) || null);
  },
  async saveMember(original, f) {
    await wait(250);
    const list = load();
    const emp_no = normaliseEmpNo(f.emp_no);
    if (list.some((x) => x.emp_no === emp_no && x.emp_no !== original)) throw new AppError("That employment number is already in use.");
    const fields = { emp_no, ...detailFields(f) };
    if (original) {
      const m = list.find((x) => x.emp_no === original);
      if (!m) throw new AppError("That member no longer exists.");
      const before = { ...m };
      Object.assign(m, fields);
      touch(m);
      demoLog(m, "member.edit", logText.memberChanged(before, m));
      if (emp_no !== original) {
        saveGrants(loadGrants().map((g) => (g.emp_no === original ? { ...g, emp_no } : g)));
        saveRemarks(loadRemarks().map((r) => (r.emp_no === original ? { ...r, emp_no } : r)));
      }
    } else {
      const m = { uid: uid(), ...fields, entitlements: [], entries: [] };
      touch(m);
      list.push(m);
      demoLog(m, "member.add", logText.memberAdded(m));
    }
    save(list);
    return emp_no;
  },
  async deleteMember(empNo) {
    await wait(250);
    const list = load(), m = list.find((x) => x.emp_no === empNo);
    if (m) demoLog(m, "member.delete", logText.memberDeleted(m, m.entries.filter((e) => KINDS[e.kind]).length));
    save(list.filter((x) => x.emp_no !== empNo));
    saveGrants(loadGrants().filter((g) => g.emp_no !== empNo));
    saveRemarks(loadRemarks().filter((r) => r.emp_no !== empNo));
  },
  async saveAllowance(empNo, year, days) {
    await wait(250);
    const list = load();
    const m = list.find((x) => x.emp_no === empNo);
    if (!m) throw new AppError("That member no longer exists. Reload the list.");
    const vals = allowanceCols(days);
    const ent = m.entitlements.find((e) => +e.year === +year);
    demoLog(m, "allowance", logText.allowance(+year, ent, vals));
    if (ent) Object.assign(ent, vals);
    else m.entitlements.push({ year, ...vals });
    touch(m);
    save(list);
  },
  async bulkAllowance(rows, why = " (given out by rank)") {
    await wait(400);
    const list = load();
    for (const { emp_no, year, ...vals } of rows) {
      const m = list.find((x) => x.emp_no === emp_no);
      if (!m) continue;
      const ent = m.entitlements.find((e) => +e.year === +year);
      demoLog(m, "allowance", logText.allowance(+year, ent, allowanceCols(vals), why));
      if (ent) Object.assign(ent, vals);
      else m.entitlements.push({ year, ...vals });
      touch(m);
    }
    save(list);
  },
  async saveEntry(empNo, e) {
    await wait(250);
    const list = load();
    const m = list.find((x) => x.emp_no === empNo);
    if (!m) throw new AppError("That member no longer exists. Reload the list.");
    const row = entryRow(e);
    const old = e.id && m.entries.find((x) => x.id === e.id);
    if (old) demoLog(m, "leave.edit", logText.leaveChanged(old, row));
    else demoLog(m, "leave.add", logText.leaveAdded(row));
    if (old) Object.assign(old, row);
    else m.entries.push({ id: uid(), ...row });
    touch(m);
    save(list);
  },
  async deleteEntry(empNo, id) {
    await wait(200);
    const list = load();
    const m = list.find((x) => x.emp_no === empNo);
    if (m) {
      const gone = m.entries.find((e) => e.id === id);
      if (gone) demoLog(m, "leave.delete", logText.leaveDeleted(gone));
      m.entries = m.entries.filter((e) => e.id !== id);
      touch(m);
      save(list);
      saveRemarks(loadRemarks().filter((r) => r.entry_id !== id));
    }
  },
  async importMembers(rows) {
    await wait(400);
    const list = load();
    const taken = rows.find((r) => list.some((x) => x.emp_no === r.emp_no));
    if (taken) throw new AppError(`${taken.emp_no} is already in use. Reload the list and import again.`);
    const remarks = loadRemarks();
    for (const r of rows) {
      // Leave keeps its id where it has a good one; remarks follow it.
      const ids = new Map(), entries = (r.entries || []).map((e) => {
        const id = safeId(e.id);
        if (e.id) ids.set(String(e.id), id);
        return { ...e, id };
      });
      const m = { uid: uid(), ...shape(fullRecord({ ...r, entries })) };
      touch(m);
      list.push(m);
      demoLog(m, "member.import", logText.memberImported(m, r.entitlements?.length, r.entries?.length, r.remarks?.length));
      for (const x of (r.remarks || []).map(remarkRow)) {
        const entry_id = x.entry_id ? ids.get(String(x.entry_id)) : null;
        if (x.entry_id && !entry_id) throw new AppError(`Nobody added: a remark for ${m.emp_no} is on leave that isn't in the backup.`);
        remarks.push({ ...x, id: (remarks[remarks.length - 1]?.id || 0) + 1, emp_no: m.emp_no, entry_id, request_id: null, restored_at: new Date().toISOString() });
        demoLog(m, "remark.restore", logText.remarkRestored(m.entries.find((e) => e.id === entry_id), x.body, x.author_name || x.author_email));
      }
    }
    save(list);
    saveRemarks(remarks);
    return rows.length;
  },
  async getRankAllowances() {
    try {
      const t = JSON.parse(localStorage.getItem(DEMO_RANKS_KEY));
      if (t && typeof t === "object") return readRankTable(t);
    } catch {}
    return readRankTable(DEMO_RANKS);
  },
  async saveRankAllowances(table, rows = []) {
    await wait(300);
    demoLog(null, "rank-allowances", logText.rankTable(await demoBackend.getRankAllowances(), table));
    localStorage.setItem(DEMO_RANKS_KEY, JSON.stringify(table));
    if (rows.length) await demoBackend.bulkAllowance(rows, " (rank allowance changed)");
  },
  async getLog({ member, before } = {}) {
    await wait(200);
    let log = [];
    try {
      log = JSON.parse(localStorage.getItem(DEMO_LOG_KEY)) || [];
    } catch {}
    if (member) {
      const m = load().find((x) => x.emp_no === member);
      log = m ? log.filter((x) => x.member_uid === m.uid) : [];
    }
    if (before) log = log.filter((x) => x.id < +before);
    const page = log.slice(-50).reverse();
    return { entries: page, more: log.length > 50 };
  },
  async grantMembers() {
    await wait(300);
    const grants = loadGrants().filter((g) => g.status === "pending");
    return sortMembers(load().filter((m) => m.active).map(shape), "roll").map((m) => ({
      ...m,
      // Departmental leave only, as the API gives it.
      entitlements: m.entitlements.map((e) => ({ year: e.year, ...Object.fromEntries(KIND_KEYS.map((k) => [KINDS[k].col, k === GRANT_KIND ? e[KINDS[k].col] : null])) })),
      entries: m.entries.filter((e) => e.kind === GRANT_KIND).map((e) => ({ ...e, note: "", certified: false })),
      pending: grants.filter((g) => g.emp_no === m.emp_no).map(({ id, start_date, end_date, days, granted_name }) => ({ id, start_date, end_date, days, granted_name })),
    }));
  },
  async myGrants() {
    await wait(200);
    const me = demoUser()?.email;
    const list = load();
    const remarks = loadRemarks();
    return loadGrants().filter((g) => g.granted_email === me).reverse().map((g) => withMember(g, list, remarks));
  },
  async sendGrant(empNo, e) {
    await wait(300);
    const u = await demoBackend.whoAmI();
    if (!canGrant(u.role)) throw new AppError("This account can't do that.");
    const row = { ...grantRow(empNo, e), kind: GRANT_KIND };
    const why = checkEntry(row);
    if (why) throw new AppError(why);
    const m = load().find((x) => x.emp_no === row.emp_no && x.active);
    if (!m) throw new AppError("That member isn't on the list any more. Reload.");
    const all = loadGrants();
    const id = (all[all.length - 1]?.id || 0) + 1;
    all.push({ id, ...row, note: row.note || "", status: "pending", granted_email: u.email, granted_name: u.name, granted_at: new Date().toISOString(), decided_by: "", decided_at: null, reason: "" });
    saveGrants(all);
    demoLog(m, "grant.send", logText.grantSent(row));
    return id;
  },
  async withdrawGrant(id) {
    await wait(200);
    const { all, g } = demoGrant(id);
    if (g.granted_email !== demoUser()?.email) throw new AppError("That grant no longer exists. Reload.");
    Object.assign(g, { status: "withdrawn", decided_by: g.granted_email, decided_at: new Date().toISOString() });
    saveGrants(all);
    demoLog(load().find((x) => x.emp_no === g.emp_no), "grant.withdraw", logText.grantWithdrawn(g));
  },
  async listGrants({ status = "pending" } = {}) {
    await wait(200);
    const list = load(), all = loadGrants(), remarks = loadRemarks();
    if (status === "decided")
      return all.filter((g) => g.status !== "pending").sort((a, b) => (a.decided_at < b.decided_at ? 1 : -1)).map((g) => withMember(g, list, remarks));
    return all.filter((g) => g.status === "pending").map((g) => withMember(g, list, remarks));
  },
  async approveGrant(id) {
    await wait(300);
    if (!(await demoBackend.isAdmin())) throw new AppError("This account can't do that.");
    const { all, g } = demoGrant(id);
    const list = load();
    const m = list.find((x) => x.emp_no === g.emp_no);
    if (!m) throw new AppError("That member no longer exists. Reload the list.");
    const by = g.granted_name || g.granted_email;
    const row = entryRow({ ...g, certified: false, note: `Granted by ${by}.` });
    const entry_id = uid();
    m.entries.push({ id: entry_id, ...row });
    touch(m);
    save(list);
    Object.assign(g, { status: "approved", decided_by: demoUser()?.email || "demo", decided_at: new Date().toISOString(), entry_id });
    saveGrants(all);
    saveRemarks(loadRemarks().map((r) => (r.request_id === g.id ? { ...r, entry_id } : r)));
    demoLog(m, "grant.approve", logText.grantApproved(row, by));
    return { emp_no: m.emp_no, entry_id };
  },
  async rejectGrant(id, reason) {
    await wait(250);
    const why = String(reason || "").trim().replace(/\s+/g, " ");
    if (!why) throw new AppError("Say why, so whoever granted it knows.");
    const { all, g } = demoGrant(id);
    Object.assign(g, { status: "rejected", decided_by: demoUser()?.email || "demo", decided_at: new Date().toISOString(), reason: why });
    saveGrants(all);
    demoLog(load().find((x) => x.emp_no === g.emp_no), "grant.reject", logText.grantRejected(g, g.granted_name || g.granted_email, why));
  },
  async overviewMembers() {
    return demoBackend.listMembers();
  },
  async allRemarks() {
    await wait(200);
    return loadRemarks().filter((r) => r.entry_id || r.request_id == null).map(shapeRemark);
  },
  async memberRemarks(empNo) {
    await wait(200);
    const mine = loadRemarks().filter((r) => r.emp_no === empNo);
    if ((await demoBackend.whoAmI()).role !== "asupt") return mine.map(shapeRemark);
    // As the API: their page and departmental leave only.
    const m = load().find((x) => x.emp_no === empNo && x.active);
    if (!m) throw new AppError("That member isn't on the list any more. Reload.");
    const dept = new Set(m.entries.filter((e) => e.kind === GRANT_KIND).map((e) => e.id));
    return mine.filter((r) => (!r.entry_id && r.request_id == null) || dept.has(r.entry_id)).map(shapeRemark);
  },
  /* The same checks as the API's. */
  async addRemark(to, body) {
    await wait(250);
    const u = await demoBackend.whoAmI();
    const why = checkRemark(body);
    if (why) throw new AppError(why);
    const t = remarkTarget(to);
    const m = load().find((x) => x.emp_no === t.emp_no);
    if (!m) throw new AppError("That member no longer exists. Reload the list.");
    const place = t.request_id != null ? "grant" : t.entry_id ? "entry" : "member";
    if (!canRemark(u.role, place)) throw new AppError(u.role === "asupt" ? "You can remark on your own grants only." : "This account can't do that.");
    let entry_id = t.entry_id || null, request_id = t.request_id ?? null, on = null, grant = false;
    if (request_id != null) {
      const g = loadGrants().find((x) => x.id === +request_id && x.emp_no === m.emp_no);
      if (!g || (u.role === "asupt" && g.granted_email !== u.email)) throw new AppError("That grant no longer exists. Reload.");
      on = (g.entry_id && m.entries.find((e) => e.id === g.entry_id)) || g;
      grant = on === g;
      entry_id = grant ? null : g.entry_id; // the leave may have been deleted since
    } else if (entry_id) {
      on = m.entries.find((e) => e.id === entry_id);
      if (!on) throw new AppError("That leave no longer exists. Reload.");
      request_id = loadGrants().find((g) => g.entry_id === entry_id)?.id ?? null;
    }
    const all = loadRemarks();
    const r = { id: (all[all.length - 1]?.id || 0) + 1, emp_no: m.emp_no, entry_id, request_id, body: cleanRemark(body),
      author_email: u.email, author_name: u.name || u.email, author_role: u.role, created_at: new Date().toISOString() };
    saveRemarks([...all, r]);
    demoLog(m, "remark.add", logText.remarkAdded(on, r.body, grant));
    return shapeRemark(r);
  },
  async deleteRemark(id) {
    await wait(200);
    const all = loadRemarks();
    const r = all.find((x) => x.id === +id && x.author_email === demoUser()?.email);
    if (!r) throw new AppError("That remark is gone, or isn't yours to delete. Reload.");
    saveRemarks(all.filter((x) => x !== r));
    const m = load().find((x) => x.emp_no === r.emp_no);
    const g = r.request_id != null && loadGrants().find((x) => x.id === r.request_id);
    const on = (r.entry_id && m?.entries.find((e) => e.id === r.entry_id)) || g || null;
    demoLog(m, "remark.delete", logText.remarkDeleted(on, r.body, !!on && on === g));
  },
  /* Demo only: put the made-up members back. */
  async reset() {
    localStorage.removeItem(DEMO_KEY);
    localStorage.removeItem(DEMO_RANKS_KEY);
    localStorage.removeItem(DEMO_LOG_KEY);
    localStorage.removeItem(DEMO_GRANTS_KEY);
    localStorage.removeItem(DEMO_REMARKS_KEY);
  },
};

const backend = DEMO ? demoBackend : neonBackend;
// Every call hands back a plain-English AppError on failure.
const api = Object.fromEntries(
  Object.entries(backend).map(([k, fn]) => [
    k,
    async (...args) => {
      try {
        return await fn(...args);
      } catch (e) {
        throw friendly(e);
      }
    },
  ]),
);

return {DEMO, DEMO_PASSWORD, AppError, DEMO_ACCOUNTS, api};
})();
const A = (() => {
/* app.js — Leave Tracker screens.
   #        a member types their employment number
   #me      their record: what's left, what's taken, when it was updated
   #admin   staff sign in: the leave officer keeps the records, Assistant
            Superintendents grant departmental leave for the leave officer
            to approve, and the Superintendent sees everything and grants
            departmental leave the same way
   One dot is one day, everywhere: in the strip of days, the month, the year
   and an allowance. A filled dot is leave taken, a striped one is waiting for
   approval, and a soft band joins the days of one spell. Orange is always
   sick leave and blue always departmental. A sun stands as high as the share
   of an allowance that's left.
   Phones get one column and a floating dock; wider screens spread out into
   columns (styles.css), and a member's sheet opens as a panel from the right
   instead of rising from the bottom. */
const {html,render,useState,useEffect,useLayoutEffect,useRef,useMemo,Section,SectionHead,SegToggle,Collapse,FoldRow,SkeletonRows,Modal,ModalHead,Field,Switch,Spinner,showToast,ToastHost,askConfirm,ConfirmHost,cx,SearchIcon,RefreshIcon,CheckIcon,TrashIcon,ChevronIcon,MarkIcon,EyeIcon,EyeOffIcon,PlusIcon,ArrowIcon,PeopleIcon,InboxIcon,ClockIcon,BarsIcon,MoreIcon,Split,Digits,Swap,Sky,Dawn,Dock,useParts,useGlide,prefersReducedMotion} = U;
const {createContext,useContext} = V;
const L = G;
const {api,DEMO,DEMO_PASSWORD,DEMO_ACCOUNTS} = D;

const CFG = window.LT_CONFIG || {};
const CONTACT = CFG.contact || "the Divisional leave officer";
const VERSION = "5.0";
const CREDIT = "Workflow Coaching and Optimisation · Portland Division";

const byName = (a, b) => a.full_name.localeCompare(b.full_name);
const daysWord = (n) => (Math.abs(L.roundHalf(n)) === 1 ? "day" : "days");
const plural = (n, one, many = one + "s") => `${n} ${n === 1 ? one : many}`;
const cap = (s) => (s ? s[0].toUpperCase() + s.slice(1) : "");
const KIND_LIST = L.KIND_KEYS.map((k) => ({ key: k, ...L.KINDS[k] }));
const kindCls = (kind) => L.KINDS[kind]?.cls || "";
const NUMPAD = CFG.numericKeypad === false ? "text" : "numeric";
const media = (q) => typeof window !== "undefined" && !!window.matchMedia && matchMedia(q).matches;
// A mouse or trackpad: a desktop or laptop, perhaps shared at a station.
const finePointer = () => media("(pointer: fine)");
/* A figure of days, with a proper minus sign; – for none. */
const fig = (n) => (n == null ? "–" : L.fmtNum(n).replace("-", "\u2212"));
/* Small things remembered on this device. A browser that blocks storage
   (Safari with all cookies off) just doesn't remember them. */
const store = {
  get(k) {
    try {
      return localStorage.getItem(k);
    } catch {
      return null;
    }
  },
  set(k, v) {
    try {
      if (v == null) localStorage.removeItem(k);
      else localStorage.setItem(k, v);
    } catch {}
  },
};

/* The employment-number box. JFB is printed in front, so members type only
   the digits, on the number pad. Civilian staff tap JFB to switch it to ENO
   and type their 4 digits. A whole number pasted in works too. The value
   held is the digits, or ENO and the digits. */
function EmpNoInput({ value, onInput, big, inputRef, id, ...rest }) {
  const own = useRef(null);
  const ref = inputRef || own;
  const civil = /^ENO/i.test(value || "");
  const digits = String(value || "").replace(/^ENO/i, "");
  const prefix = civil ? L.CIVIL_PREFIX : L.EMP_PREFIX;
  const toggle = () => {
    onInput(civil ? digits : L.CIVIL_PREFIX + digits);
    ref.current?.focus();
  };
  return html`<div class=${cx("lt-empwrap", big && "is-big")} onClick=${() => ref.current?.focus()}>
    <span role="button" tabindex="0" class="lt-empprefix" title="Switch between JFB and ENO (civilian staff)"
      aria-label=${civil ? "ENO number (civilian staff). Switch to JFB" : "JFB number. Switch to ENO for civilian staff"}
      onClick=${(e) => {
        // A span, not a button: inside a field's label a button would take
        // the label from the number box.
        e.preventDefault();
        e.stopPropagation();
        toggle();
      }}
      onKeyDown=${(e) => {
        if (e.key !== "Enter" && e.key !== " ") return;
        e.preventDefault();
        toggle();
      }}>${prefix}<${ChevronIcon} size=${big ? 16 : 13} dir="both" /></span>
    <input id=${id} ref=${ref} class=${cx("lt-input", big && "lt-empno")} value=${digits}
      onInput=${(e) => {
        // A pasted "JFB 14027" or "ENO/5682" keeps only the digits, and an
        // ENO switches the box over. Put the cleaned text back in the box
        // too: when it matches what's already held, there's no re-render.
        const el = e.currentTarget;
        const m = /^\s*(jfb|eno)?[\s/-]*/i.exec(el.value);
        const v = el.value.slice(m[0].length);
        if (v !== el.value) el.value = v;
        const eno = m[1] ? /eno/i.test(m[1]) : civil;
        onInput(eno ? L.CIVIL_PREFIX + v : v);
      }}
      inputmode=${NUMPAD} autocomplete="off" autocapitalize="characters" spellcheck=${false} maxlength="10" ...${rest} />
  </div>`;
}

/* A days box: text with the decimal pad, not type=number, so a mouse wheel
   over it never changes the figure and there are no spinner arrows. */
function DaysInput(props) {
  return html`<input class="lt-input" type="text" inputmode="decimal" autocomplete="off" spellcheck=${false} ...${props} />`;
}
/* "10", "2,5", "" → 10, 2.5, null; anything else → NaN. */
function numOrNull(s) {
  const t = String(s ?? "").trim().replace(",", ".");
  if (t === "") return null;
  const n = Number(t);
  return Number.isFinite(n) ? n : NaN;
}

/* ------------------------------------------------------------ theme */
function applyTheme(pref) {
  const t = pref === "auto" ? (media("(prefers-color-scheme: light)") ? "light" : "dark") : pref;
  document.documentElement.setAttribute("data-theme", t);
  // The browser's own bar matches the header (index.html sets it first).
  document.querySelector("meta[name=theme-color]")?.setAttribute("content", t === "dark" ? "#111114" : "#f3f3f1");
}
function useTheme() {
  const [pref, setPref] = useState(() => store.get("lt:theme") || "auto");
  useEffect(() => {
    applyTheme(pref);
    store.set("lt:theme", pref);
    if (pref !== "auto") return;
    const mq = matchMedia("(prefers-color-scheme: light)");
    const on = () => applyTheme("auto");
    mq.addEventListener?.("change", on);
    return () => mq.removeEventListener?.("change", on);
  }, [pref]);
  return [pref, setPref];
}

/* ------------------------------------------------------------ routes */
function readRoute() {
  const h = location.hash.replace(/^#\/?/, "");
  return h === "admin" || h === "me" ? h : "";
}
function useRoute() {
  const [route, setRoute] = useState(readRoute);
  useEffect(() => {
    const on = () => {
      setRoute(readRoute());
      window.scrollTo(0, 0);
    };
    addEventListener("hashchange", on);
    return () => removeEventListener("hashchange", on);
  }, []);
  return route;
}

/* ------------------------------------------------------------ chrome */
function Header({ route }) {
  const [scrolled, setScrolled] = useState(false);
  // Already signed in: say so, rather than "Staff sign in".
  const [staff, setStaff] = useState(false);
  useEffect(() => {
    let off, gone = false;
    api.getUser().then((u) => !gone && setStaff(!!u), () => {});
    api.onAuthChange((u) => setStaff(!!u)).then((f) => (gone ? f() : (off = f)));
    return () => {
      gone = true;
      off?.();
    };
  }, []);
  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 4);
    on();
    addEventListener("scroll", on, { passive: true });
    return () => removeEventListener("scroll", on);
  }, []);
  return html`<header class=${cx("lt-header", scrolled && "is-scrolled")}>
    <div class="lt-wrap lt-header-inner">
      <a class="lt-brand" href="#" aria-label="Portland Division Leave Tracker, check your leave">
        <${MarkIcon} size=${34} />
        <span class="lt-header-title">
          <span class="lt-header-name">Leave Tracker</span>
          <span class="lt-header-sub">Portland Division</span>
        </span>
      </a>
      ${route === "admin"
        ? html`<a class="lt-head-btn" href="#" aria-label="Close and go back to leave lookup">Close</a>`
        : html`<a class="lt-head-btn" href="#admin">${staff ? "Staff area" : "Staff sign in"}</a>`}
    </div>
  </header>`;
}

function Footer({ pref, setPref }) {
  return html`<footer class="lt-footer"><div class="lt-wrap">
    <div class="lt-footer-text">
      <p>Questions about your record? Speak to ${CONTACT}.</p>
      <p>${CREDIT}<br />Leave Tracker v${VERSION}</p>
    </div>
    <${SegToggle} small label="Theme" value=${pref} onChange=${setPref}
      options=${[{ v: "auto", l: "Auto" }, { v: "light", l: "Light" }, { v: "dark", l: "Dark" }]} />
  </div></footer>`;
}

/* What every screen opens with: its title and its one main thing. */
function Band({ class: cls, admin, children }) {
  return html`<section class=${cx("lt-band", cls)}><div class="lt-wrap">
    ${children}
    <${DemoBanner} admin=${admin} />
  </div></section>`;
}

function DemoBanner({ admin }) {
  if (!DEMO) return null;
  return html`<p class="lt-banner" role="note">
    <strong>Demo.</strong> Made-up members, saved on this device only.
    ${admin
      ? html` Sign in with the password <strong>${DEMO_PASSWORD}</strong> as <strong>${DEMO_ACCOUNTS.officer}</strong> (leave officer),${" "}
          <strong>${DEMO_ACCOUNTS.asupt}</strong> (Assistant Superintendent) or <strong>${DEMO_ACCOUNTS.supt}</strong> (Superintendent).`
      : html` Try employment number <strong>JFB12034</strong>.`}
    
  </p>`;
}

/* --------------------------------------------------------- days, drawn */
const dayCls = (e, iso) => e && cx(kindCls(e.kind), "is-on", e.waiting && "is-waiting", e.start_date < iso && "is-from", e.end_date > iso && "is-to");
const inside = (pick, iso) => pick && pick.start_date <= iso && iso <= pick.end_date;

/* The year on one sheet, a dot to a day, as on a station's wall: each spell
   joined by a soft band in its kind's colour, weekends a shade darker, today
   ringed. `pick` ({ start_date, end_date }) outlines dates being chosen;
   `focus` (an entry's id) picks one spell out from the rest. */
function Planner({ entries, year, pick, focus, onMonth }) {
  const months = useMemo(() => L.plannerMonths(entries, year), [entries, year]);
  const picked = pick ? L.plannerMonths([pick], year) : null;
  const today = L.todayISO();
  const n = new Set(months.flatMap((m) => m.spells.map((s) => s.e.id))).size;
  const bar = (s, cls, i) => html`<b key=${s.e.id || cls} class=${cls} style=${{ gridColumn: `${s.from + 1} / ${s.to + 2}`, "--i": i }} />`;
  return html`<div class=${cx("lt-planner", focus && "has-focus")} role="img" aria-label=${n ? `${year} planner: ${plural(n, "spell")} of leave, listed below` : `${year} planner, no leave on it`}>
    <div class="lt-pl-month is-axis">${[1, 5, 10, 15, 20, 25, 30].map((d) => html`<span key=${d} style=${{ gridColumn: d + 1 }}>${d}</span>`)}</div>
    ${months.map((m, i) => html`<div key=${m.name} class=${cx("lt-pl-month", onMonth && "is-open")} onClick=${onMonth && (() => onMonth(i))}>
      <span>${m.name}</span>
      ${m.spells.map((s) => bar(s, cx(kindCls(s.e.kind), s.e.waiting && "is-waiting", focus && s.e.id === focus && "is-focus"), i))}
      ${Array.from({ length: m.days }, (_, d) => {
        const iso = `${year}-${String(i + 1).padStart(2, "0")}-${String(d + 1).padStart(2, "0")}`, e = L.leaveOn(m.spells.map((s) => s.e), iso);
        return html`<i key=${d} data-c=${iso} class=${cx((m.weekday + d) % 7 % 6 === 0 && "is-end", dayCls(e, iso), focus && e?.id === focus && "is-focus", iso === today && "is-today")} style=${{ gridColumn: d + 2 }} />`;
      })}
      ${picked?.[i].spells.map((s) => bar(s, "is-pick", 0))}
    </div>`)}
  </div>`;
}

/* One month on the same terms, large enough to read the dates. */
function MonthGrid({ entries, year, month, pick, focus, onDay }) {
  const first = `${year}-${String(month + 1).padStart(2, "0")}-01`, today = L.todayISO();
  const { days, spells } = useMemo(() => L.plannerMonths(entries, year)[month], [entries, year, month]);
  const says = spells.map(({ e }) => `${e.waiting ? "waiting for approval, " : ""}${lower1(L.KINDS[e.kind]?.label || "Leave")} ${L.fmtRange(e.start_date, e.end_date)}`).join("; ");
  return html`<div class=${cx("lt-grid", focus && "has-focus", onDay && "is-open")} role="img" aria-label=${`${L.MONTH_NAMES[month]} ${year}: ${says || "no leave"}`}>
    ${["M", "T", "W", "T", "F", "S", "S"].map((x, i) => html`<small key=${"w" + i}>${x}</small>`)}
    ${L.datesIn(first, `${first.slice(0, 8)}${days}`).map((iso, i) => {
      const e = L.leaveOn(entries, iso);
      return html`<div key=${iso} onClick=${onDay && (() => onDay(iso))} class=${cx("lt-d", dayCls(e, iso), focus && e?.id === focus && "is-focus", iso === today && "is-today", inside(pick, iso) && "is-pick")}
        style=${i ? undefined : { gridColumnStart: L.weekColumn(iso) + 1 }}><span class="lt-c" data-c=${iso}>${i + 1}</span></div>`;
    })}
  </div>`;
}

/* A record's leave as a month or the whole year. The same dot is the same
   day, so going from one to the other each day flies to its new place.
   `onDay(date)`: a month's days can be tapped to choose dates (the boxes to
   type them in are always there too). `onYear(by)`: turning past December or
   January goes on to the next year or the last, opening at month `opens`. */
function Calendar({ entries, year, pick, focus, onDay, onYear, opens }) {
  const cy = L.currentYear();
  const at = pick || (focus && entries.find((e) => e.id === focus)) || null;
  const goTo = at && L.yearOf(at.start_date) === +year ? +at.start_date.slice(5, 7) - 1 : null;
  const [mode, setMode] = useState(() => (pick || +year === cy ? "month" : "year"));
  const [month, setMonth] = useState(() => goTo ?? opens ?? (+year === cy ? +L.todayISO().slice(5, 7) - 1 : 0));
  const [from, setFrom] = useState(0); // which side the month came in from
  const box = useRef(null), was = useRef(null);
  const show = (m, slide = true) => {
    if (m === month) return;
    setFrom(slide ? Math.sign(m - month) : 0);
    setMonth(m);
  };
  // Dates being chosen, or a spell tapped in the list, bring their month up.
  useEffect(() => {
    if (goTo != null) show(goTo);
  }, [goTo, at?.id]);
  const turn = (to, m = month) => {
    const ym = `${year}-${String(m + 1).padStart(2, "0")}`;
    was.current = { ym, rects: new Map([...box.current.querySelectorAll(`[data-c^="${ym}"]`)].map((x) => [x.dataset.c, x.getBoundingClientRect()])) };
    setFrom(0);
    setMonth(m);
    setMode(to);
  };
  useLayoutEffect(() => {
    const w = was.current;
    was.current = null;
    if (!w || prefersReducedMotion() || !box.current?.animate) return;
    box.current.querySelectorAll(`[data-c^="${w.ym}"]`).forEach((x, i) => {
      const a = w.rects.get(x.dataset.c), b = x.getBoundingClientRect();
      if (!a || !b.width) return;
      x.animate([{ transformOrigin: "0 0", transform: `translate(${a.left - b.left}px, ${a.top - b.top}px) scale(${a.width / b.width})` }, { transformOrigin: "0 0", transform: "none" }],
        { duration: 460, delay: i * 5, easing: "cubic-bezier(0.22, 1, 0.36, 1)", fill: "backwards" });
    });
  }, [mode]);
  const nav = (by, label) => html`<button type="button" class="lt-icon-btn is-quiet" aria-label=${label} disabled=${(month + by < 0 || month + by > 11) && !onYear}
    onClick=${() => (month + by < 0 || month + by > 11 ? onYear(by) : show(month + by))}><${ChevronIcon} size=${16} dir=${by < 0 ? "left" : "right"} /></button>`;
  return html`<div ref=${box} class="lt-calendar">
    <div class="lt-cal-bar">
      <${SegToggle} small label="Calendar" value=${mode} onChange=${(v) => turn(v)} options=${[{ v: "month", l: "Month" }, { v: "year", l: "Year" }]} />
      ${mode === "month" && html`<div class="lt-cal-nav">${nav(-1, "Month before")}<span aria-live="polite">${L.MONTH_NAMES[month].slice(0, 3)}${+year === cy ? "" : ` ${year}`}</span>${nav(1, "Month after")}</div>`}
    </div>
    ${mode === "month"
      ? html`<div key=${month} class=${cx("lt-cal-page", from && "is-turned")} style=${{ "--from": `${from * 28}px` }}><${MonthGrid} entries=${entries} year=${year} month=${month} pick=${pick} focus=${focus} onDay=${onDay} /></div>`
      : html`<${Planner} entries=${entries} year=${year} pick=${pick} focus=${focus} onMonth=${(m) => turn("month", m)} />`}
  </div>`;
}
function PlannerKey({ kinds = KIND_LIST, waiting, today, pick }) {
  return html`<div class="lt-key" aria-hidden="true">
    ${kinds.map((k) => html`<span key=${k.key}><i class=${k.cls} />${k.short}</span>`)}
    ${waiting && html`<span><i class="is-dept is-waiting" />Waiting</span>`}
    ${pick && html`<span><i class="is-pick" />Dates chosen</span>`}
    ${today && html`<span><i class="is-today" />Today</span>`}
  </div>`;
}

/* The days around today, to run a thumb along. `cell(date)` says what's under
   a day ({ cls, says, under }); `value` is the day being looked at. */
function DayStrip({ value, onPick, cell }) {
  const today = L.todayISO();
  const days = useMemo(() => L.datesIn(L.addDays(today, -16), L.addDays(today, 26)), [today]);
  const box = useRef(null);
  const centre = (el, smooth) => el && box.current.scrollTo({ left: el.offsetLeft - (box.current.clientWidth - el.offsetWidth) / 2, behavior: smooth && !prefersReducedMotion() ? "smooth" : "auto" });
  useLayoutEffect(() => centre(box.current?.querySelector(".is-today")), []);
  return html`<div ref=${box} class="lt-strip" role="group" aria-label="Days">
    ${days.map((d) => {
      const c = cell(d);
      return html`<button key=${d} type="button" class=${cx("lt-day lt-d", c.cls, d === today && "is-today")} aria-pressed=${d === value ? "true" : "false"}
        aria-label=${`${L.fmtDay(d)}${d === today ? ", today" : ""}: ${c.says}`} onClick=${(ev) => { onPick(d); centre(ev.currentTarget, true); }}>
        <small>${L.weekdayName(d)}</small><span class="lt-c">${+d.slice(8)}</span>${c.under}
      </button>`;
    })}
  </div>`;
}

/* An allowance as days to count, ten to a row: used ones filled, ones
   granted but waiting striped, the rest open, any over the allowance amber. */
function DayCount({ allowed, taken, waiting = 0 }) {
  const n = Math.ceil(Math.max(allowed || 0, taken + waiting));
  if (!n) return null;
  if (n > 120) return html`<div class="lt-daybar" aria-hidden="true"><i style=${{ width: `${Math.min(100, ((taken + waiting) / (allowed || n)) * 100)}%` }} /></div>`;
  return html`<div class="lt-days" aria-hidden="true">${Array.from({ length: n }, (_, i) => {
    const used = taken - i, over = allowed != null && i >= allowed;
    return html`<i key=${i} style=${{ "--i": Math.min(i, 40) }} class=${cx(used >= 1 ? "is-used" : used > 0 ? "is-half" : i < taken + waiting && "is-waiting", over && "is-over")} />`;
  })}</div>`;
}

/* The years to choose from: side by side while they fit, then a menu, so
   older years are never out of reach. */
function YearPick({ value, years, onChange, label = "Year" }) {
  if (years.length < 2) return null;
  if (years.length <= 4) return html`<${SegToggle} small label=${label} value=${value} onChange=${onChange} options=${years.map((y) => ({ v: y, l: String(y) }))} />`;
  return html`<select class="lt-input is-small" aria-label=${label} value=${value} onChange=${(e) => onChange(+e.currentTarget.value)}>
    ${years.map((y) => html`<option key=${y} value=${y}>${y}</option>`)}
  </select>`;
}

/* A search box over a list, with a button to load it again. */
function SearchBar({ q, setQ, inputRef, onReload, placeholder = "Search by name, number, rank or station", hotkey }) {
  return html`<div class="lt-listbar">
    <label class="lt-search">
      <span class="sr-only">Search members</span>
      <${SearchIcon} />
      <input ref=${inputRef} class="lt-input" type="search" placeholder=${placeholder} value=${q}
        onInput=${(e) => setQ(e.currentTarget.value)} autocomplete="off" />
      ${hotkey && !q && html`<kbd class="lt-kbd" aria-hidden="true">/</kbd>`}
    </label>
    ${onReload && html`<button type="button" class="lt-icon-btn" aria-label="Reload" title="Reload" onClick=${onReload}><${RefreshIcon} /></button>`}
  </div>`;
}

/* ============================================================ lookup */
function LookupView({ onFound }) {
  // Only the digits are typed; JFB is shown in front of the box.
  const [emp, setEmp] = useState(() => L.empDigits(store.get("lt:emp") || ""));
  // Remembered by default on phones and tablets (someone's own), not on a
  // computer, which may be shared at the station. Either way it's a choice.
  const [remember, setRemember] = useState(() => {
    const saved = store.get("lt:remember");
    return saved == null ? media("(pointer: coarse)") : saved === "1";
  });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [shake, setShake] = useState(0);
  const inputRef = useRef(null);
  const boxRef = useRef(null);
  useEffect(() => {
    // Ready to type on a computer; on a phone that would throw up the keyboard.
    if (finePointer()) inputRef.current?.focus({ preventScroll: true });
  }, []);
  useEffect(() => {
    const el = boxRef.current;
    if (!shake || !el) return;
    el.classList.remove("lt-shake");
    void el.offsetWidth; // restart the animation
    el.classList.add("lt-shake");
  }, [shake]);
  const fail = (msg) => {
    setError(msg);
    setShake((s) => s + 1);
  };
  const toggleRemember = (on) => {
    setRemember(on);
    store.set("lt:remember", on ? "1" : "0");
    // Switching it off forgets the number now, not at the next lookup.
    if (!on) store.set("lt:emp", null);
  };
  const submit = async (e) => {
    e.preventDefault();
    if (busy) return;
    const n = L.normaliseEmpNo(emp);
    if (!n) return fail("Enter your employment number.");
    if (!L.isValidEmpNo(n)) return fail(L.isCivilNo(n) ? "Type the 4 digits after ENO, e.g. 5682." : "Type the 5 digits after JFB, e.g. 14027. Civilian staff: tap JFB to switch to ENO.");
    setBusy(true);
    setError("");
    try {
      const rec = await api.lookup(n);
      if (!rec) return fail(`No record found for ${n}. Check the number, or speak to ${CONTACT}.`);
      store.set("lt:emp", remember ? n : null);
      inputRef.current?.blur();
      onFound(rec);
    } catch (err) {
      fail(err.message);
    } finally {
      setBusy(false);
    }
  };
  const year = L.currentYear();
  return html`<main>
    <${Band} class="is-hero">
      <div class="lt-hero">
        <div>
          <h1 class="lt-title is-big"><${Split} text="Check your leave" /></h1>
          <p class="lt-lede">Sick and departmental leave for this year and the years before: days allowed, taken and left.</p>
        </div>
        <div class="lt-dawned"><${Dawn} of=${L.isCivilNo(emp) || /^ENO/i.test(emp) ? 4 : 5} lit=${String(emp).replace(/\D/g, "").length} />
        <form class="lt-card" onSubmit=${submit} novalidate>
          <label class="label" for="emp">Employment number<span class="sr-only">, the digits after JFB or ENO</span></label>
          <div ref=${boxRef}>
            <${EmpNoInput} big id="emp" inputRef=${inputRef} value=${emp} placeholder="00000"
              onInput=${(v) => { setEmp(v); if (error) setError(""); }}
              enterkeyhint="search" aria-invalid=${error ? "true" : "false"}
              aria-describedby=${error ? "emp-error" : undefined} />
          </div>
          ${error && html`<div id="emp-error" class="lt-error" role="alert">${error}</div>`}
          <button type="submit" class="lt-btn is-primary is-lg is-block" disabled=${busy}>
            ${busy ? html`<${Spinner} /> Checking…` : html`Check my leave <${ArrowIcon} />`}
          </button>
          <label class="lt-remember">
            <span>Remember my number on this device</span>
            <input type="checkbox" class="lt-switch" checked=${remember} onChange=${(e) => toggleRemember(e.currentTarget.checked)} />
          </label>
        </form></div>
      </div>
    <//>
    <div class="lt-wrap">
      <${Section}>
        <${SectionHead} title=${year} right=${html`<span class="lt-head-note">Today is ${L.fmtToday()}</span>`} />
        <div class="lt-lookplan">
          <div class="lt-card"><${Planner} entries=${NO_LEAVE} year=${year} /></div>
          <p class="lt-note">Your record puts your leave on this planner, a dot to a day, and shows when the leave officer last updated it.
            Only ${CONTACT} can change a record, so if something looks wrong, speak to them.</p>
        </div>
      <//>
    </div>
  </main>`;
}
const NO_LEAVE = [];

/* ============================================================ record */
function UpdatedLine({ iso, onRefresh, busy }) {
  const stale = !!iso && L.isStale(iso);
  const ago = iso ? cap(L.fmtAgo(iso)) : "";
  return html`<div class=${cx("lt-updated", (stale || !iso) && "is-stale")}>
    <div>
      ${iso
        ? html`<div>Updated <strong>${L.fmtStamp(iso)}</strong></div>
            <div class="lt-updated-ago">${stale ? `${ago}: recent leave may not be on it yet.` : ago}</div>`
        : html`<div>Not updated yet</div>`}
    </div>
    ${onRefresh && html`<button type="button" class="lt-icon-btn" aria-label="Check for updates" title="Check for updates"
      onClick=${onRefresh} disabled=${busy}>${busy ? html`<${Spinner} />` : html`<${RefreshIcon} />`}</button>`}
  </div>`;
}

/* Leave as a rounded bar in its kind's colour, striped while it waits. */
const KindBar = ({ kind, waiting }) => html`<i class=${cx("lt-bar", kindCls(kind), waiting && "is-waiting")} aria-hidden="true" />`;

/* One kind of leave: what's left, large, over a sun standing as high as the
   share left. With `onOpen`, a tap opens it as days to count. */
function Balance({ b, title = L.KINDS[b.kind].short, waiting = 0, wide, onOpen, children }) {
  const has = b.allowed != null;
  const big = has ? Math.abs(b.left) : b.taken;
  const unit = `${daysWord(big)} ${has ? (b.over ? "over" : "left") : "taken"}`;
  const Tag = onOpen ? "button" : "div";
  return html`<${Tag} type=${onOpen ? "button" : undefined} class=${cx("lt-balance", kindCls(b.kind), b.over && "is-over", wide && "is-wide")} onClick=${onOpen}
    aria-label=${onOpen ? `${L.KINDS[b.kind].label}: ${L.fmtNum(big)} ${unit}${has ? ` of ${L.fmtNum(b.allowed)}` : ", no allowance set"}. Show the days` : undefined}>
    <span class="lt-balance-name">${title}${onOpen && html`<${ChevronIcon} size=${14} />`}</span>
    <span class="lt-balance-big"><${Digits} value=${L.fmtNum(big)} /></span>
    <span class="lt-balance-unit">${unit} ${has ? html`<em>${b.over ? "the" : "of"} ${L.fmtNum(b.allowed)}</em>` : null}</span>
    ${(children || !has) && html`<span class="lt-balance-foot">${children || "No allowance set"}</span>`}
    <${Sky} allowed=${b.allowed} taken=${b.taken} left=${b.left} waiting=${waiting} />
  <//>`;
}

/* `name`: whose, for the sheet a tile opens. `pending`: grants waiting. */
function Balances({ sum, name, pending = NO_LEAVE }) {
  return html`<div class="lt-balances">${sum.kinds.map((b) => {
    const waits = pending.filter((e) => e.kind === b.kind), waiting = L.roundHalf(waits.reduce((n, e) => n + Number(e.days), 0));
    return html`<${Balance} key=${b.kind} b=${b} waiting=${waiting}
      onOpen=${() => openSheet({ kind: "leave", b, name, year: sum.year, waiting, entries: [...waits, ...sum.entries.filter((e) => e.kind === b.kind)] })} />`;
  })}</div>`;
}

/* ----- small sheets, opened from anywhere and kept outside the screens (as
   modals must be) by SheetHost: one kind of leave as days to count, who's
   away on a day, and what else a screen can do. */
const openSheet = (what) => window.dispatchEvent(new CustomEvent("lt-sheet", { detail: what }));
function SheetHost() {
  const [open, setOpen] = useState(null);
  const then = useRef(null); // chosen from a menu, run once the menu has gone
  useEffect(() => {
    const on = (e) => {
      then.current = null;
      setOpen({ id: Date.now(), ...e.detail });
    };
    window.addEventListener("lt-sheet", on);
    return () => window.removeEventListener("lt-sheet", on);
  }, []);
  if (!open) return null;
  const { b } = open;
  const heading = { leave: b && L.KINDS[b.kind].label, away: open.day && L.fmtDay(open.day), menu: "Also here" }[open.kind];
  return html`<${Modal} key=${open.id} sheet label=${heading} maxWidth=${480} zIndex=${80} onClose=${() => { setOpen(null); then.current?.(); }}>
    ${(close) => html`
      <${ModalHead} onClose=${close}>
        <div class="lt-modal-title is-big"><${Split} text=${heading} /></div>
        ${open.kind !== "menu" && html`<div class="lt-meta">${open.kind === "leave" ? [open.name, open.year].filter(Boolean).join(", ") : `${plural(open.rows.length, "member")} away`}</div>`}
      <//>
      ${open.kind === "leave" && html`<div class=${kindCls(b.kind)}>
        <p class=${cx("lt-say", b.over && "is-over")}><b class="lt-big">${L.fmtNum(b.allowed == null ? b.taken : Math.abs(b.left))}</b>
          <span><b>${daysWord(b.allowed == null ? b.taken : b.left)} ${b.allowed == null ? "taken" : b.over ? "over" : "left"}</b>
            <small>${b.allowed == null ? "No allowance set" : `${L.fmtNum(b.taken)} of ${L.fmtNum(b.allowed)} taken`}${open.waiting ? `, ${L.fmtNum(open.waiting)} waiting for approval` : ""}</small></span></p>
        <${DayCount} allowed=${b.allowed} taken=${b.taken} waiting=${open.waiting} />
        ${open.entries.length
          ? html`<div class="lt-list">${open.entries.map((e) => html`<div key=${e.id}><${EntryRow} e=${e} /></div>`)}</div>`
          : html`<div class="lt-empty">None taken in ${open.year}.</div>`}
      </div>`}
      ${open.kind === "away" && html`<div class="lt-list">${open.rows.map(({ m, e }) => html`<div key=${m.emp_no} class="lt-entry">
        <${KindBar} kind=${e.kind} />
        <span class="lt-entry-main"><span class="lt-entry-title">${m.full_name}</span>
          <span class="lt-entry-sub">${[L.KINDS[e.kind]?.label, L.rankLabel(m.rank), m.station].filter(Boolean).join(" · ")}</span></span>
        <span class="lt-entry-back">back <b>${L.fmtDay(L.addDays(e.end_date, 1))}</b></span>
      </div>`)}</div>`}
      ${open.kind === "menu" && html`<div class="lt-list">${open.items.map((x) => html`<button key=${x.label} type="button" class="lt-option" disabled=${x.off}
        onClick=${() => { then.current = x.onClick; close(); }}>${x.label}<${ChevronIcon} size=${15} /></button>`)}</div>`}
    `}
  <//>`;
}

/* One spell of leave: when, what kind, how many days. */
function EntryRow({ e, withYear, onClick, pressed }) {
  const Tag = onClick ? "button" : "div";
  return html`<${Tag} type=${onClick ? "button" : undefined} class="lt-entry" onClick=${onClick}
    aria-pressed=${pressed == null ? undefined : pressed ? "true" : "false"}>
    <${KindBar} kind=${e.kind} waiting=${e.waiting} />
    <span class="lt-entry-main">
      <span class="lt-entry-title">${L.fmtRange(e.start_date, e.end_date, withYear)}</span>
      <span class="lt-entry-sub">
        ${e.waiting ? `Waiting for approval${e.granted_name ? `, granted by ${e.granted_name}` : ""}` : L.KINDS[e.kind]?.label || "Leave"}
        ${e.kind === "sick" && e.certified && html`<span class="lt-tag"><${CheckIcon} size=${11} /> Medical cert.</span>`}
      </span>
      ${e.note && html`<span class="lt-entry-note">${e.note}</span>`}
    </span>
    <span class="lt-entry-days">${L.fmtNum(e.days)}<small>${daysWord(e.days)}</small></span>
  <//>`;
}

/* The years a record's year switch offers, newest first, always including
   the one being shown. */
const yearChoices = (list, shown) => [...new Set([...list, shown])].sort((a, b) => b - a);

/* What a day holds: leave under way with its days in a row, or the next
   leave coming. */
function DayCard({ entries, day }) {
  const today = L.todayISO(), n = L.dayNote(entries, day, today), here = n.e && !n.e.waiting && n.e.start_date <= today && today <= n.e.end_date;
  return html`<${Swap} k=${n.title + n.sub} class="lt-daycard">
    <div class=${cx("lt-nowcard", n.e && kindCls(n.e.kind))}>
      <strong>${n.title}</strong>
      <p>${n.sub}</p>
      ${n.e && html`<div class="lt-run" aria-hidden="true">${L.datesIn(n.e.start_date, n.e.end_date).slice(0, 62).map((d) => html`<i key=${d}
        class=${cx(n.e.waiting ? "is-waiting" : d < today && "is-past", here && d === today && "is-here")} />`)}</div>`}
    </div>
  <//>`;
}

function RecordView({ record, onBack, onUpdate }) {
  const [year, setYear] = useState(() => L.currentYear());
  const years = useMemo(() => yearChoices(L.yearsFor(record), year), [record, year]);
  const [filter, setFilter] = useState("all");
  const [busy, setBusy] = useState(false);
  const sum = useMemo(() => L.summarise(record, year), [record, year]);
  const kindsThisYear = KIND_LIST.filter((k) => sum.entries.some((e) => e.kind === k.key));
  // A filter on a kind that's no longer there (after a refresh) shows all.
  const showing = kindsThisYear.some((k) => k.key === filter) ? filter : "all";
  const shown = showing === "all" ? sum.entries : sum.entries.filter((e) => e.kind === showing);
  // A spell tapped in the list is picked out on the planner.
  const [focus, setFocus] = useState(null);
  const planner = useRef(null);
  const find = (id) => {
    setFocus((cur) => (cur === id ? null : id));
    if (focus !== id) planner.current?.scrollIntoView({ behavior: prefersReducedMotion() ? "auto" : "smooth", block: "nearest" });
  };
  useEffect(() => {
    setFilter("all");
    setFocus(null);
  }, [year]);
  const carried = useMemo(() => L.carriedInto(record.entries, year), [record, year]);
  const [day, setDay] = useState(L.todayISO);
  const cell = (d) => {
    const e = L.leaveOn(record.entries, d);
    return { cls: dayCls(e, d), says: e ? lower1(L.KINDS[e.kind]?.label || "Leave") : "no leave" };
  };
  const refresh = async () => {
    setBusy(true);
    try {
      const rec = await api.lookup(record.emp_no);
      if (!rec) {
        showToast("This record is no longer available.", { bad: true });
        return onBack();
      }
      const changed = rec.updated_at !== record.updated_at;
      onUpdate(rec);
      showToast(changed ? "Record updated" : "Already up to date");
    } catch (e) {
      showToast(e.message, { bad: true });
    } finally {
      setBusy(false);
    }
  };
  const joined = L.joinYear(record.emp_no);
  const meta = [record.emp_no, L.rankLabel(record.rank), record.station, joined && `Joined ${joined}`].filter(Boolean).join(" · ");
  return html`<main>
    <${Band}>
      <div class="lt-bandhead">
        <div>
          <h1 class="lt-title lt-name"><${Split} text=${record.full_name} /></h1>
          <p class="lt-meta">${meta}</p>
        </div>
        <${UpdatedLine} iso=${record.updated_at} onRefresh=${refresh} busy=${busy} />
      </div>
      <${DayStrip} value=${day} onPick=${setDay} cell=${cell} />
      <${DayCard} entries=${record.entries} day=${day} />
    <//>
    <div class="lt-wrap lt-record">
      <${Section} class="lt-area-balance">
        <${SectionHead} title=${`Balance for ${year}`}
          right=${years.length > 1 && html`<${YearPick} value=${year} years=${years} onChange=${setYear} />`} />
        <${Balances} sum=${sum} name=${record.full_name} />
      <//>
      <${Section} class="lt-area-leave">
        <${SectionHead} title=${`Leave taken in ${year}`} right=${html`<${PlannerKey} today=${year === L.currentYear()} />`} />
        <div class="lt-card" ref=${planner}><${Calendar} key=${year} entries=${record.entries} year=${year} focus=${focus} />
          ${carried.map((e) => html`<p key=${e.id} class="lt-hint">${L.fmtRange(e.start_date, e.end_date, true)} counts in ${L.yearOf(e.start_date)}, the year it started.</p>`)}</div>
        ${kindsThisYear.length > 1 && html`<div class="lt-filter">
          <${SegToggle} small label="Show" value=${showing} onChange=${setFilter}
            options=${[{ v: "all", l: `All ${sum.entries.length}` }, ...kindsThisYear.map((k) => ({ v: k.key, l: k.short }))]} />
        </div>`}
        ${shown.length
          ? html`<div class="lt-list">${shown.map((e) => html`<${EntryRow} key=${e.id} e=${e} pressed=${focus === e.id} onClick=${() => find(e.id)} />`)}</div>`
          : html`<div class="lt-empty">No leave recorded in ${year}.</div>`}
        <p class="lt-note">${shown.length ? "Tap a spell of leave to find it on the calendar, or a month in the year to open it. " : ""}Leave counts toward the year it starts in. Something not right? Speak to ${CONTACT}.</p>
      <//>
      <div class="lt-area-back">
        <button type="button" class="lt-btn is-block" onClick=${onBack}>Check another number</button>
      </div>
    </div>
  </main>`;
}

/* ============================================================= admin */
// The member list's columns on a wide screen; the first sort is the usual.
const SORTS = [
  { key: "roll", label: "No.", aria: "the nominal roll", dir: 1 },
  { key: "name", label: "Member", dir: 1 },
  { key: "rank", label: "Rank", dir: 1 },
  { key: "station", label: "Station", dir: 1 },
  ...KIND_LIST.map((k) => ({ key: k.key, label: k.tab, aria: `${k.tab} left`, dir: 1, num: true })),
  { key: "updated", label: "Updated", dir: -1 },
];

function AdminView() {
  const [user, setUser] = useState(undefined); // undefined while checking
  const [me, setMe] = useState(null); // { email, role, name } from the API; false if it couldn't say
  const [members, setMembers] = useState(null);
  const [loadErr, setLoadErr] = useState("");
  const [year, setYear] = useState(() => L.currentYear());
  const [q, setQ] = useState("");
  const [sort, setSort] = useState({ key: "roll", dir: 1 });
  const [sheet, setSheet] = useState(null); // { emp, tab }
  const [jump, setJump] = useState(null); // { year }: show this year in the sheet
  const [entry, setEntry] = useState(null); // { emp, entry, year }
  const [adding, setAdding] = useState(false);
  const [table, setTable] = useState(null); // each rank's allowance
  const [tableErr, setTableErr] = useState("");
  const [rankDlg, setRankDlg] = useState(false);
  const [importing, setImporting] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [logOpen, setLogOpen] = useState(false);
  const [leaving, setLeaving] = useState([]);
  const [grants, setGrants] = useState(null); // departmental leave waiting for approval
  const [approving, setApproving] = useState(false);
  const [day, setDay] = useState(L.todayISO); // the day in the strip
  const searchRef = useRef(null);
  const asked = useRef(0);

  const askWho = async () => {
    const n = ++asked.current;
    setMe(null);
    setLoadErr("");
    try {
      const who = await api.whoAmI();
      if (n === asked.current) setMe(who);
    } catch (e) {
      if (n !== asked.current) return;
      setMe(false);
      setLoadErr(e.message);
    }
  };
  useEffect(() => {
    let off, gone = false;
    api.getUser().then((u) => !gone && setUser(u), () => !gone && setUser(null));
    api.onAuthChange((u) => setUser(u)).then((f) => (gone ? f() : (off = f)));
    return () => {
      gone = true;
      off?.();
    };
  }, []);
  useEffect(() => {
    setMe(null);
    setMembers(null);
    setGrants(null);
    setLoadErr("");
    // Signed out (or the sign-in ran out): nothing open is left waiting to
    // reappear after the next sign-in.
    setSheet(null);
    setJump(null);
    setEntry(null);
    setAdding(false);
    setRankDlg(false);
    setImporting(false);
    setDownloading(false);
    setLogOpen(false);
    setApproving(false);
    asked.current++;
    if (user) askWho();
  }, [user?.email]);
  const loadGrants = () => api.listGrants().then(setGrants, () => setGrants(null));
  const reload = async () => {
    setLoadErr("");
    setTableErr("");
    loadGrants();
    api.getRankAllowances().then(setTable, (e) => {
      setTable(null);
      setTableErr(e.message);
    });
    try {
      setMembers(await api.listMembers());
    } catch (e) {
      setLoadErr(e.message);
    }
  };
  useEffect(() => {
    if (me?.role === "officer") reload();
  }, [me]);
  // "/" jumps to the search box, as on most sites (not while typing or in a dialog).
  useEffect(() => {
    const on = (e) => {
      if (e.key !== "/" || e.metaKey || e.ctrlKey || e.altKey) return;
      if (/^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName) || document.querySelector("[aria-modal=true]")) return;
      if (!searchRef.current) return;
      e.preventDefault();
      searchRef.current.focus();
    };
    addEventListener("keydown", on);
    return () => removeEventListener("keydown", on);
  }, []);
  // After a change, fetch just that member again (their "updated" date moves too).
  const refreshOne = async (emp, newEmp = emp) => {
    try {
      const m = await api.getMember(newEmp);
      setMembers((list) => {
        const rest = (list || []).filter((x) => x.emp_no !== emp && x.emp_no !== newEmp);
        return (m ? [...rest, m] : rest).sort(byName);
      });
      // A new number: the open sheet follows it in the same render as the
      // list, so it never finds nobody and closes (losing its tab and a
      // promotion's next step).
      if (m && newEmp !== emp) setSheet((s) => (s?.emp === emp ? { ...s, emp: newEmp } : s));
    } catch (e) {
      showToast(e.message, { bad: true });
    }
  };
  const openMember = (emp, tab = "leave") => {
    setJump(null);
    setSheet({ emp, tab });
  };

  if (user === undefined || (user && me === null && !loadErr))
    return html`<main><${Band} class="is-waiting"><div class="lt-title"><${Split} text="Leave records" /></div><//>
      <div class="lt-wrap"><${SkeletonRows} label="Checking your sign-in" /></div></main>`;
  if (!user) return html`<${SignIn} />`;
  if (!me) return html`<${NotAdmin} user=${user} error=${loadErr} onRetry=${askWho} />`;
  if (me.role === "asupt") return html`<${MeContext.Provider} value=${me}><${GrantArea} key=${me.email} me=${me} /><//>`;
  if (me.role === "supt") return html`<${MeContext.Provider} value=${me}><${OverviewArea} key=${me.email} me=${me} /><//>`;
  if (me.role !== "officer") return html`<${NotAdmin} user=${user} />`;

  const active = (members || []).filter((m) => m.active);
  const totals = Object.fromEntries(L.KIND_KEYS.map((k) => [k, 0]));
  for (const m of active) {
    const s = L.summarise(m, year);
    for (const k of L.KIND_KEYS) totals[k] += s[k].taken;
  }
  const list = L.sortMembers((members || []).filter((m) => L.matches(m, q)), sort.key, sort.dir, year);
  const sheetMember = sheet && (members || []).find((m) => m.emp_no === sheet.emp);
  const cy = L.currentYear();
  const years = yearChoices([cy + 1, cy, cy - 1, ...(members || []).flatMap((m) => L.yearsFor(m))], year);
  const sortBy = (s) => setSort((cur) => (cur.key === s.key ? { key: s.key, dir: -cur.dir } : { key: s.key, dir: s.dir }));

  const tools = [
    { label: "Rank allowances", onClick: () => setRankDlg(true), off: !table },
    { label: "Import members", onClick: () => setImporting(true), off: members == null },
    { label: "Download", onClick: () => setDownloading(true), off: !members?.length },
  ];
  const months = members && L.monthTotals(active, year);

  return html`<${MeContext.Provider} value=${me}>
    <main>
      <${Band} admin>
        <${StaffHead} me=${me} title="Leave records" more=${tools} />
        ${members ? html`<${AwayStrip} members=${active} day=${day} onDay=${setDay} />` : html`<div class="lt-strip-wait" />`}
      <//>
      <div class="lt-wrap">
        ${grants?.length > 0 && html`<${ApprovalsPanel} grants=${grants} members=${members} onOpen=${() => setApproving(true)}
          onDecided=${(emp) => { refreshOne(emp); loadGrants(); }} />`}
        <${Figures} right=${html`<${YearPick} value=${year} years=${years} onChange=${setYear} />`} items=${[
          { n: members ? active.length : null, label: active.length === 1 ? "active member" : "active members" },
          ...KIND_LIST.map((k) => ({ n: members ? totals[k.key] : null, label: k.short, sub: "days taken", cls: k.cls, bars: months?.map((m) => m[k.key]) })),
        ]} />
      </div>
      <div class="lt-wrap lt-admin">
        <div class="lt-admin-side">
          <button type="button" class="lt-btn is-primary is-block in-dock" onClick=${() => setAdding(true)}><${PlusIcon} size=${18} /> Add member</button>
          <div class="lt-tools in-dock">
            ${tools.slice(0, 2).map((x) => html`<button key=${x.label} type="button" onClick=${x.onClick} disabled=${x.off}>${x.label}</button>`)}
            <button type="button" onClick=${() => setApproving(true)}>Approvals</button>
            <button type="button" onClick=${() => setLogOpen(true)}>Change log</button>
            ${tools.slice(2).map((x) => html`<button key=${x.label} type="button" onClick=${x.onClick} disabled=${x.off}>${x.label}</button>`)}
          </div>
          ${tableErr && html`<div class="lt-error">Rank allowances couldn't load (${tableErr}). Reload to try again.</div>`}
        </div>
        <section class="lt-admin-main" aria-label="Members">
          <${SearchBar} q=${q} setQ=${setQ} inputRef=${searchRef} hotkey onReload=${() => { setMembers(null); reload(); }} />
          ${loadErr && html`<div class="lt-error" role="alert">${loadErr}</div>`}
          ${list.length > 0 && html`<div class="lt-thead">
            ${SORTS.map((c) => html`<button key=${c.key} type="button" class=${cx("lt-th", `is-${c.key}`, c.num && "is-num", sort.key === c.key && "is-on")}
              onClick=${() => sortBy(c)} aria-label=${`Sort by ${c.aria || c.label.toLowerCase()}`}
              aria-pressed=${sort.key === c.key ? "true" : "false"}>
              <span>${c.label}</span><${ChevronIcon} size=${11} dir=${sort.key === c.key && sort.dir < 0 ? "down" : "up"} />
            </button>`)}
          </div>`}
          ${members == null && !loadErr
            ? html`<${SkeletonRows} label="Loading members" />`
            : list.length
              ? html`<${GlideList} order=${list.map((m) => m.emp_no)}>
                  ${list.map((m, i) => html`<${MemberRow} key=${m.emp_no} i=${i} m=${m} year=${year} onOpen=${() => openMember(m.emp_no)} />`)}
                <//>`
              : members && html`<div class="lt-empty">
                  ${q ? `No members match “${q}”.` : "No members yet. Add the first one with Add member."}
                </div>`}
          ${members?.length > 0 && html`<p class="lt-note">
            ${q ? `${list.length} of ${plural(members.length, "member")}` : plural(members.length, "member")}. Figures are days left in ${year}.
            Members see their record with their employment number, and every change moves the date they see.
          </p>`}
        </section>
      </div>
    </main>
    <${Dock} label="Main actions" items=${[
      { id: "find", label: "Find a member", short: "Find", icon: html`<${SearchIcon} size=${21} />`, onClick: () => {
        // Focus first: an iPhone only opens its keyboard straight from the tap.
        searchRef.current?.focus({ preventScroll: true });
        searchRef.current?.scrollIntoView({ block: "start" });
      } },
      { id: "approve", label: "Approvals", icon: html`<${InboxIcon} size=${21} />`, badge: grants?.length, onClick: () => setApproving(true) },
      { id: "log", label: "Change log", short: "Log", icon: html`<${ClockIcon} size=${21} />`, onClick: () => setLogOpen(true) },
      { id: "add", label: "Add member", short: "Add", main: true, icon: html`<${PlusIcon} size=${22} />`, onClick: () => setAdding(true) },
    ]} />
    ${sheetMember && html`<${MemberSheet} key=${"sheet"} member=${sheetMember} initialYear=${year} initialTab=${sheet.tab}
        jump=${jump} leaving=${leaving} table=${table || {}}
        onClose=${() => { setSheet(null); setJump(null); }}
        onAddLeave=${(y) => setEntry({ emp: sheetMember.emp_no, entry: null, year: y })}
        onEditLeave=${(e) => setEntry({ emp: sheetMember.emp_no, entry: e, year: L.yearOf(e.start_date) })}
        onChanged=${(newEmp) => refreshOne(sheet.emp, newEmp || sheet.emp)}
        onDeleted=${(emp) => {
          setMembers((l) => (l || []).filter((m) => m.emp_no !== emp));
          loadGrants(); // any waiting for them went too
        }} />`}
    ${entry && html`<${EntryDialog} ...${entry}
        name=${(members || []).find((m) => m.emp_no === entry.emp)?.full_name}
        others=${(members || []).find((m) => m.emp_no === entry.emp)?.entries || []}
        onClose=${() => setEntry(null)}
        onSaved=${(row) => {
          refreshOne(entry.emp);
          // Leave saved into another year: show that year, so it doesn't seem to vanish.
          const y = L.yearOf(row.start_date);
          if (y !== entry.year) setJump({ year: y });
        }}
        onDeleted=${(id) => {
          setLeaving((l) => [...l, id]);
          setTimeout(() => {
            // Gone from the list now, so it can't come back if the refresh fails.
            setMembers((list) => (list || []).map((m) => (m.emp_no === entry.emp ? { ...m, entries: m.entries.filter((x) => x.id !== id) } : m)));
            setLeaving((l) => l.filter((x) => x !== id));
            refreshOne(entry.emp);
          }, 260);
        }} />`}
    ${adding && html`<${Modal} label="Add member" maxWidth=${440} onClose=${() => setAdding(false)}>
        ${(close) => html`
          <${ModalHead} title="Add member" sub="They'll be able to check their leave right away." onClose=${close} />
          <${MemberForm} onCancel=${close} onSaved=${async (emp) => {
            close();
            await refreshOne(emp);
            openMember(emp, "allowance");
          }} />`}
      <//>`}
    ${rankDlg && html`<${RankAllowances} members=${members || []} table=${table || {}} onClose=${() => setRankDlg(false)}
        onSaved=${(t, changedMembers) => { setTable(t); if (changedMembers) reload(); }} />`}
    ${importing && html`<${ImportDialog} members=${members || []} table=${table} onClose=${() => setImporting(false)} onDone=${reload} />`}
    ${downloading && html`<${DownloadDialog} members=${members || []} table=${table} onClose=${() => setDownloading(false)} />`}
    ${logOpen && html`<${LogDialog} onClose=${() => setLogOpen(false)} />`}
    ${approving && html`<${ApprovalsDialog} members=${members || []} onClose=${() => { setApproving(false); loadGrants(); }}
        onDecided=${(emp) => { refreshOne(emp); loadGrants(); }} />`}
  <//>`;
}

function LogDialog({ onClose }) {
  return html`<${Modal} label="Change log" maxWidth=${560} onClose=${onClose}>
    ${(close) => html`
      <${ModalHead} title="Change log" sub="Every change to the records: what changed, whose, who made it and when." onClose=${close} />
      <${ChangeList} />`}
  <//>`;
}

/* Days left as a table's figure: amber with a minus when over. */
function LeftCell({ b }) {
  const k = L.KINDS[b.kind];
  const says = b.left == null ? `${k.short}: no allowance set` : b.over ? `${k.short}: ${L.fmtDays(-b.left)} over` : `${k.short}: ${L.fmtDays(b.left)} left`;
  return html`<span class=${cx("lt-cell is-num", k.cls, b.over && "is-over", b.left == null && "is-none")} title=${says}>
    <span aria-hidden="true">${fig(b.left)}</span><span class="sr-only">${says}</span></span>`;
}

/* A list whose rows glide when it's sorted another way. */
function GlideList({ order, children }) {
  const ref = useGlide(order.join());
  return html`<div ref=${ref} class="lt-list is-rows">${children}</div>`;
}

/* The leave officer's days: a dot under each for who's away (four at most),
   and the day being looked at in a line that opens the list. */
function AwayStrip({ members, day, onDay }) {
  const today = L.todayISO(), rows = L.awayOn(members, day);
  const names = rows.map(({ m }) => m.full_name.replace(/^(\S)\S*(?=\s)/, "$1.")).join(", ");
  return html`<${DayStrip} value=${day} onPick=${onDay} cell=${(d) => {
      const a = L.awayOn(members, d);
      return { cls: "is-away", says: `${a.length || "nobody"} away`, under: html`<span class="lt-who">${a.slice(0, 4).map(({ m, e }) => html`<i key=${m.emp_no} class=${kindCls(e.kind)} />`)}</span>` };
    }} />
    <${Swap} k=${day + names} class="lt-daycard"><button type="button" class="lt-awayline" disabled=${!rows.length} onClick=${() => openSheet({ kind: "away", day, rows })}>
      <span><b>${rows.length || "Nobody"} away ${day === today ? "today" : `on ${L.fmtDay(day)}`}</b><small>${names || "Everyone is off leave"}</small></span>
      ${rows.length > 0 && html`<${ChevronIcon} size=${16} />`}
    </button><//>`;
}

function MemberRow({ m, i = 0, year, onOpen }) {
  const s = L.summarise(m, year);
  const rank = L.rankLabel(m.rank);
  const stale = !!m.updated_at && L.isStale(m.updated_at);
  return html`<button type="button" data-k=${m.emp_no} style=${{ "--i": Math.min(i, 12) }}
    class=${cx("lt-member", !m.active && "is-inactive")} onClick=${onOpen}>
    <span class=${"lt-roll"} title=${m.roll_order ? "Place on the nominal roll" : ""}>${m.roll_order || "–"}</span>
    <span class="lt-member-main">
      <span class="lt-member-name">${m.full_name}</span>
      <span class="lt-member-sub">${m.emp_no}<span class="is-phone">${[rank, m.station].filter(Boolean).map((x) => ` · ${x}`).join("")}</span>${m.active ? "" : " · Inactive"}</span>
    </span>
    <span class="lt-cell is-rank">${rank || "–"}</span>
    <span class="lt-cell is-station">${m.station || "–"}</span>
    ${s.kinds.map((b) => html`<${LeftCell} key=${b.kind} b=${b} />`)}
    <span class=${cx("lt-cell is-updated", stale && "is-stale")} title=${m.updated_at ? `Updated ${L.fmtStamp(m.updated_at)}` : ""}>
      ${m.updated_at ? cap(L.fmtAgo(m.updated_at)) : "–"}
    </span>
  </button>`;
}

function SignIn() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  // The password is hidden until the officer asks to see it.
  const [show, setShow] = useState(false);
  const emailRef = useRef(null);
  const passRef = useRef(null);
  const wasTyping = useRef(false);
  useEffect(() => {
    if (finePointer()) emailRef.current?.focus({ preventScroll: true });
  }, []);
  const toggleShow = () => {
    setShow((s) => !s);
    // Tapped while typing: stay in the box, so the keyboard stays up, with
    // the caret at the end (changing the box's type can move it).
    const el = passRef.current;
    if (!wasTyping.current || !el) return;
    wasTyping.current = false;
    el.focus({ preventScroll: true });
    requestAnimationFrame(() => {
      const n = el.value.length;
      try {
        el.setSelectionRange(n, n);
      } catch {}
    });
  };
  const submit = async (e) => {
    e.preventDefault();
    if (!email.trim() || !password) return setError("Enter your email and password.");
    setBusy(true);
    setError("");
    try {
      await api.signIn(email, password);
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  };
  return html`<main>
    <${Band} class="is-hero is-tall" admin>
      <div class="lt-hero">
        <div>
          <h1 class="lt-title is-big"><${Split} text="Staff sign in" strong="sign in" /></h1>
          <p class="lt-lede">For the leave officer, the Assistant Superintendents and the Superintendent. Checking your own leave? You don't need to sign in: <a href="#">use your employment number</a>.</p>
        </div>
        <div class="lt-dawned"><${Dawn} of=${9} lit=${email.trim() && password ? 9 : email.trim() || password ? 5 : 0} />
        <form class="lt-card" onSubmit=${submit} novalidate>
        <${Field} label="Email">
          <input ref=${emailRef} class="lt-input" type="email" autocomplete="username" value=${email} onInput=${(e) => setEmail(e.currentTarget.value)} />
        <//>
        <div class="lt-field">
          <label class="label" for="lt-password">Password</label>
          <div class="lt-pass">
            <input ref=${passRef} id="lt-password" class="lt-input" type=${show ? "text" : "password"} autocomplete="current-password"
              autocapitalize="off" autocorrect="off" spellcheck=${false} value=${password} onInput=${(e) => setPassword(e.currentTarget.value)} />
            <button type="button" class="lt-pass-btn" aria-label="Show password" aria-pressed=${show ? "true" : "false"} aria-controls="lt-password"
              title=${show ? "Hide password" : "Show password"}
              onPointerDown=${(e) => {
                // Keep the focus (and the phone's keyboard) in the password box.
                wasTyping.current = document.activeElement === passRef.current;
                e.preventDefault();
              }}
              onClick=${toggleShow}>${show ? html`<${EyeOffIcon} />` : html`<${EyeIcon} />`}</button>
          </div>
        </div>
        ${error && html`<div class="lt-error" role="alert">${error}</div>`}
        <button type="submit" class="lt-btn is-primary is-lg is-block" disabled=${busy}>${busy ? html`<${Spinner} /> Signing in…` : html`Sign in <${ArrowIcon} />`}</button>
        </form></div>
      </div>
    <//>
  </main>`;
}

/* Signed in, but no way further: either the account has no part here, or
   (`error`) the app couldn't ask, say with no signal, and can try again. */
function NotAdmin({ user, error, onRetry }) {
  return html`<main>
    <${Band} class="is-tall" admin>
      <h1 class="lt-title">${error ? "Couldn't open the records" : "This account can't be used here"}</h1>
      <p class="lt-meta">Signed in as ${user.email}</p>
      <p class="lt-lede">
        ${error || "This account has no part in the Leave Tracker. If you should have access, ask whoever set up the app to give it one."}
      </p>
      <div class="lt-btnrow is-start">
        ${error && html`<button type="button" class="lt-btn is-primary" onClick=${onRetry}>Try again</button>`}
        <button type="button" class="lt-btn" onClick=${() => api.signOut()}>Sign out</button>
      </div>
    <//>
  </main>`;
}

/* ------------------------------------------------- one member's sheet */
function MemberSheet({ member, table, initialYear, initialTab, jump, leaving, onClose, onAddLeave, onEditLeave, onChanged, onDeleted }) {
  const [tab, setTab] = useState(initialTab || "leave");
  // Deleted: the sheet slides away first, then the member leaves the list.
  // (Taking them off the list at once would pull the sheet out mid-animation.)
  const deleted = useRef(null);
  const [year, setYear] = useState(initialYear);
  // Set when the officer saves a new rank (a promotion): the Allowance tab
  // then offers the new rank's allowance.
  const [promoted, setPromoted] = useState(false);
  const rm = useRemarks(member.emp_no);
  useEffect(() => {
    if (!jump) return;
    setYear(jump.year);
    setTab("leave");
  }, [jump]);
  const years = useMemo(() => yearChoices([...L.yearsFor(member), L.currentYear() + 1], year), [member, year]);
  const sum = L.summarise(member, year);
  const rankAllowance = table[L.findRank(member.rank)?.id] || null;
  const joined = L.joinYear(member.emp_no);
  const meta = [member.emp_no, L.rankLabel(member.rank), member.station, joined && `Joined ${joined}`, !member.active && "Inactive"].filter(Boolean).join(" · ");
  const closed = () => {
    onClose();
    if (deleted.current) onDeleted(deleted.current);
  };
  return html`<${Modal} sheet label=${member.full_name} maxWidth=${560} onClose=${closed}>
    ${(close) => html`
      <${ModalHead} onClose=${close}>
        <div class="lt-modal-title is-big"><${Split} text=${member.full_name} /></div>
        <div class="lt-meta">${meta}</div>
      <//>
      <${UpdatedLine} iso=${member.updated_at} />
      <div class="lt-tabs">
        <${SegToggle} full label="Section" value=${tab} onChange=${setTab}
          options=${[{ v: "leave", l: "Leave" }, { v: "allowance", l: "Allowance" }, { v: "details", l: "Details" }, { v: "history", l: "History" }]} />
      </div>
      ${(tab === "leave" || tab === "allowance") && html`<div class="lt-inline">
        <h2 class="lt-head-title">${tab === "leave" ? "Leave in" : "Allowance for"} ${year}</h2>
        <${YearPick} value=${year} years=${years} onChange=${setYear} />
      </div>`}
      ${tab === "leave" && html`<div key=${"l" + year} class="lt-swap">
        <${Balances} sum=${sum} name=${member.full_name} />
        <div class="lt-card"><${Calendar} entries=${member.entries} year=${year} /></div>
        <button type="button" class="lt-btn is-primary is-block" onClick=${() => onAddLeave(year)}>Add leave</button>
        ${sum.entries.length
          ? html`<div class="lt-list">${sum.entries.map((e) => html`<${FoldRow} key=${e.id} leaving=${leaving.includes(e.id)}>
              <${EntryRow} e=${e} onClick=${() => onEditLeave(e)} />
              <${EntryRemarks} rm=${rm} emp=${member.emp_no} e=${e} /><//>`)}</div>`
          : html`<div class="lt-empty">No leave recorded in ${year}.</div>`}
        <${MemberRemarks} rm=${rm} member=${member} />
      </div>`}
      ${tab === "allowance" && html`<div key=${"a" + year} class="lt-swap">
        <${AllowanceForm} member=${member} rankAllowance=${rankAllowance} year=${year} promoted=${promoted}
          onSaved=${() => { setPromoted(false); onChanged(); }} />
      </div>`}
      ${tab === "history" && html`<div class="lt-swap">
        <${ChangeList} key=${member.updated_at} member=${member.emp_no} />
      </div>`}
      ${tab === "details" && html`<div class="lt-swap">
        <${MemberForm} member=${member} onDeleted=${() => { deleted.current = member.emp_no; close(); }}
          onSaved=${async (emp, newRank) => {
            await onChanged(emp);
            if (!newRank) return;
            setYear(L.currentYear());
            setPromoted(true);
            setTab("allowance");
          }} />
      </div>`}
    `}
  <//>`;
}

/* Typed allowance boxes ({ sick: "10", … }) → days per kind, null where a
   box is empty, or an error message. */
function readAllowances(typed) {
  const vals = {};
  for (const k of KIND_LIST) {
    const v = numOrNull(typed[k.key]);
    if (v != null && (!(v >= 0) || v > 366)) return { error: `${k.short}: enter days from 0 to 366.` };
    if (v != null && L.roundHalf(v) !== v) return { error: `${k.short}: use whole or half days.` };
    vals[k.key] = v;
  }
  return { vals };
}
const typedFrom = (ent) => Object.fromEntries(KIND_LIST.map((k) => [k.key, ent?.[k.col] == null ? "" : String(ent[k.col])]));
/* "S 10 · D 20", with – for a kind not set. */
const allowanceText = L.allowanceText;

function AllowanceBoxes({ typed, setTyped }) {
  return html`<div class="lt-row2">
    ${KIND_LIST.map((k) => html`<${Field} key=${k.key} label=${k.short}>
      <${DaysInput} value=${typed[k.key]} placeholder="–" aria-label=${`${k.label} (days)`}
        onInput=${(e) => { const v = e.currentTarget.value; setTyped((t) => ({ ...t, [k.key]: v })); }} />
    <//>`)}
  </div>`;
}

function AllowanceForm({ member, rankAllowance, year, promoted, onSaved }) {
  const ent = member.entitlements.find((e) => e.year === year);
  const prev = member.entitlements.find((e) => e.year === year - 1);
  // Their rank's allowance (Rank allowances), offered whenever theirs differs.
  const rank = L.rankLabel(member.rank);
  const usual = L.hasAllowance(rankAllowance) ? rankAllowance : null;
  const same = usual && ent && L.sameAllowance(usual, ent);
  const [typed, setTyped] = useState(() => typedFrom(ent));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const save = async (e) => {
    e.preventDefault();
    const { vals, error: bad } = readAllowances(typed);
    if (bad) return setError(bad);
    if (KIND_LIST.every((k) => vals[k.key] == null)) return setError("Enter at least one allowance.");
    setBusy(true);
    setError("");
    try {
      await api.saveAllowance(member.emp_no, year, Object.fromEntries(KIND_LIST.map((k) => [k.col, vals[k.key]])));
      showToast(`Allowance for ${year} saved`);
      onSaved();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };
  const chip = usual && !same && html`<button type="button" class="lt-chip-btn" onClick=${() => setTyped(typedFrom(usual))}>
    Use the ${rank} allowance: <b>${allowanceText(usual)}</b>
  </button>`;
  return html`<form onSubmit=${save} novalidate>
    ${promoted && html`<p class="lt-promo" role="status">
      <b>New rank: ${rank.endsWith(".") ? rank : `${rank}.`}</b>${" "}
      ${!usual
        ? `No ${rank} allowance is set yet. Add it under Rank allowances, or type theirs below.`
        : same
          ? `Their ${year} allowance already matches the ${rank} allowance.`
          : html`They have <b>${ent ? allowanceText(ent) : "none set"}</b> for ${year}. Use the ${rank} allowance below, add any days they carried forward, then save.`}
    </p>`}
    ${promoted && chip}
    <${AllowanceBoxes} typed=${typed} setTyped=${setTyped} />
    <div class="lt-hint">
      Days allowed in ${year}, including any carried forward. An empty box shows as “No allowance set”.
      ${!ent && prev && html` <button type="button" class="lt-link" onClick=${() => setTyped(typedFrom(prev))}>Copy ${year - 1}</button>`}
    </div>
    ${!promoted && chip}
    ${error && html`<div class="lt-error" role="alert">${error}</div>`}
    <button type="submit" class="lt-btn is-primary is-block" disabled=${busy}>${busy ? html`<${Spinner} /> Saving…` : `Save ${year} allowance`}</button>
  </form>`;
}

function MemberForm({ member, onSaved, onDeleted, onCancel }) {
  const [f, setF] = useState(() => ({
    // Only the digits; JFB is shown in front of the box.
    emp_no: L.empDigits(member?.emp_no || ""), full_name: member?.full_name || "", rank: L.rankLabel(member?.rank), station: member?.station || "",
    roll_order: member?.roll_order ? String(member.roll_order) : "",
    active: member ? member.active : true,
  }));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const set = (k) => (e) => {
    const v = e.currentTarget.value;
    setF((p) => ({ ...p, [k]: v }));
  };
  const changingNo = member && L.normaliseEmpNo(f.emp_no) !== member.emp_no;
  // Ranks only change by promotion, and only the officer can change them.
  const promoting = !!(member && f.rank && f.rank !== L.rankLabel(member.rank));
  // A rank from before the list (or not on it) stays choosable.
  const offList = member?.rank && !L.findRank(member.rank) ? L.rankLabel(member.rank) : "";
  const save = async (e) => {
    e.preventDefault();
    if (!L.isValidEmpNo(f.emp_no)) return setError(L.isCivilNo(f.emp_no) ? "Enter the 4 digits after ENO (e.g. 5682)." : "Enter the 5 digits after JFB: the year they joined (2 digits), then their number (e.g. 14027). For civilian staff, tap JFB to switch to ENO.");
    if (!f.full_name.trim()) return setError("Enter their name.");
    if (!L.isValidRoll(f.roll_order)) return setError(`Their place on the roll is a whole number from 1 to ${L.ROLL_MAX}, or leave it blank.`);
    setBusy(true);
    setError("");
    try {
      const emp = await api.saveMember(member?.emp_no || null, f);
      showToast(member ? "Details saved" : `${f.full_name.trim()} added`);
      setBusy(false);
      onSaved(emp, promoting);
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  };
  const remove = async () => {
    const ok = await askConfirm({
      title: `Delete ${member.full_name}?`,
      body: "Their details, allowances and all their leave are deleted for good. To keep their history, switch off Active instead.",
      confirmLabel: "Delete",
      danger: true,
    });
    if (!ok) return;
    try {
      await api.deleteMember(member.emp_no);
      showToast(`${member.full_name} deleted`);
      onDeleted();
    } catch (err) {
      setError(err.message);
    }
  };
  const joined = L.joinYear(f.emp_no);
  const noHint = changingNo
    ? `Their leave moves to ${L.normaliseEmpNo(f.emp_no) || "the new number"}. They'll need it to check their record.`
    : joined
      ? `Joined ${joined}.`
      : L.isCivilNo(f.emp_no)
        ? "Civilian staff: ENO and 4 digits."
        : "The two digits after JFB are the year they joined. For civilian staff, tap JFB to switch to ENO.";
  return html`<form onSubmit=${save} novalidate>
    <${Field} label="Employment number" hint=${noHint}>
      <${EmpNoInput} value=${f.emp_no} placeholder="14027" onInput=${(v) => setF((p) => ({ ...p, emp_no: v }))} />
    <//>
    <${Field} label="Full name">
      <input class="lt-input" value=${f.full_name} onInput=${set("full_name")} autocomplete="off" autocapitalize="words" maxlength="120" />
    <//>
    <div class="lt-row2">
      <${Field} label="Rank" hint=${promoting ? `New rank: saving takes you to their ${L.currentYear()} allowance.` : null}>
        <select class="lt-input" value=${f.rank} onChange=${set("rank")} aria-label="Rank">
          <option value="">No rank</option>
          <optgroup label="Uniformed">
            ${L.RANKS.filter((r) => !r.civil).map((r) => html`<option key=${r.id} value=${r.abbr}>${r.abbr} (${r.name})</option>`)}
          </optgroup>
          <optgroup label="Civilian staff">
            ${L.RANKS.filter((r) => r.civil).map((r) => html`<option key=${r.id} value=${r.abbr}>${r.abbr}</option>`)}
          </optgroup>
          ${offList && html`<option value=${offList}>${offList} (not on the list)</option>`}
        </select>
      <//>
      <${Field} label="Station"><input class="lt-input" value=${f.station} onInput=${set("station")} placeholder="e.g. Port Antonio" maxlength="60" /><//>
    </div>
    <${Field} label="Place on the nominal roll (optional)" hint="Their number down the roll, 1 at the top. The list follows the roll; anyone without a place comes after.">
      <input class="lt-input" value=${f.roll_order} onInput=${set("roll_order")} inputmode="numeric" pattern="[0-9]*" placeholder="e.g. 43" maxlength="4" autocomplete="off" />
    <//>
    ${member && html`<${Switch} label="Active (can look up their record)" checked=${f.active} onChange=${(v) => setF((p) => ({ ...p, active: v }))} />`}
    ${error && html`<div class="lt-error" role="alert">${error}</div>`}
    <div class="lt-btnrow">
      ${onCancel && html`<button type="button" class="lt-btn" onClick=${onCancel}>Cancel</button>`}
      <button type="submit" class="lt-btn is-primary" disabled=${busy}>
        ${busy ? html`<${Spinner} /> Saving…` : member ? "Save details" : "Add member"}
      </button>
    </div>
    ${member && html`<button type="button" class="lt-btn is-danger is-block lt-delete" onClick=${remove}>Delete member</button>`}
  </form>`;
}

/* ------------------------------------------------------- change log */
/* Changes, newest first: what changed, whose record (in the Division-wide
   list), which officer and when. With `member`, only that member's. */
function ChangeList({ member }) {
  const [rows, setRows] = useState(null);
  const [more, setMore] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const load = async (before) => {
    setBusy(true);
    setError("");
    try {
      const r = await api.getLog({ member, before });
      setRows((cur) => (before ? [...(cur || []), ...r.entries] : r.entries));
      setMore(!!r.more);
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  };
  useEffect(() => {
    load();
  }, []);
  if (rows == null)
    return error
      ? html`<div class="lt-error" role="alert">${error} <button type="button" class="lt-link" onClick=${() => load()}>Try again</button></div>`
      : html`<div class="lt-empty" aria-label="Loading changes"><${Spinner} /></div>`;
  if (!rows.length)
    return html`<div class="lt-empty">${member ? "No changes to this record yet." : "No changes yet."} Changes are kept from v2.4 on.</div>`;
  return html`<div>
    <div class="lt-list lt-loglist">
      ${rows.map((x) => html`<div key=${x.id} class="lt-log">
          <div class="lt-log-what">${x.summary}</div>
          <div class="lt-log-meta">
            ${!member && x.member_name && html`<b>${x.member_name}</b> ${x.emp_no} · `}${x.officer} · ${L.fmtStamp(x.at)}
          </div>
        </div>`)}
    </div>
    ${error && html`<div class="lt-error" role="alert">${error}</div>`}
    ${more && html`<button type="button" class="lt-btn is-sm is-block" disabled=${busy}
      onClick=${() => load(rows[rows.length - 1].id)}>${busy ? html`<${Spinner} /> Loading…` : "Show older changes"}</button>`}
  </div>`;
}

/* -------------------------------------------------- add / edit leave */
function EntryDialog({ emp, name, others = [], entry, year, onClose, onSaved, onDeleted }) {
  const start0 = entry?.start_date || (year === L.currentYear() ? L.todayISO() : `${year}-01-01`);
  const [f, setF] = useState(() =>
    entry
      ? { ...entry, days: String(entry.days) }
      : { kind: "sick", start_date: start0, end_date: start0, days: "1", certified: false, note: "" },
  );
  const [manualDays, setManualDays] = useState(() => !!entry && Number(entry.days) !== L.daysInclusive(entry.start_date, entry.end_date));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const calDays = L.daysInclusive(f.start_date, f.end_date);
  const setDate = (k) => (e) => {
    const v = e.currentTarget.value;
    setF((p) => {
      const n = { ...p, [k]: v };
      if (k === "start_date" && v && (!n.end_date || n.end_date < v)) n.end_date = v;
      if (!manualDays) n.days = String(L.daysInclusive(n.start_date, n.end_date) || "");
      return n;
    });
  };
  return html`<${Modal} label=${entry ? "Edit leave" : "Add leave"} maxWidth=${440} zIndex=${80} onClose=${onClose}>
    ${(close) => {
      const save = async (e) => {
        e.preventDefault();
        const row = { ...f, days: numOrNull(f.days) ?? 0 };
        const msg = L.checkEntry(row);
        if (msg) return setError(msg);
        // Two spells on the same days are usually a slip (the same leave entered twice).
        const clash = L.overlapping(others, row, entry?.id);
        if (clash) {
          const ok = await askConfirm({
            title: "This overlaps other leave",
            body: `${name || "This member"} already has ${L.leaveText(clash).replace(/^./, (c) => c.toLowerCase())} on some of these days. Save this as well?`,
            confirmLabel: "Save anyway",
          });
          if (!ok) return;
        }
        setBusy(true);
        setError("");
        try {
          await api.saveEntry(emp, row);
          showToast(entry ? "Leave updated" : "Leave added");
          onSaved(row);
          close();
        } catch (err) {
          setError(err.message);
          setBusy(false);
        }
      };
      const remove = async () => {
        const ok = await askConfirm({ title: "Delete this leave?", body: `${L.KINDS[entry.kind]?.label || "Leave"}, ${L.fmtRange(entry.start_date, entry.end_date, true)}.`, confirmLabel: "Delete", danger: true });
        if (!ok) return;
        try {
          await api.deleteEntry(emp, entry.id);
          showToast("Leave deleted");
          onDeleted(entry.id);
          close();
        } catch (err) {
          setError(err.message);
        }
      };
      return html`
        <${ModalHead} title=${entry ? "Edit leave" : "Add leave"} sub=${name} onClose=${close} />
        <form onSubmit=${save} novalidate>
          <div class="lt-tabs">
            <${SegToggle} full label="Kind of leave" value=${f.kind} onChange=${(v) => setF((p) => ({ ...p, kind: v }))}
              options=${KIND_LIST.map((k) => ({ v: k.key, l: k.short }))} />
          </div>
          <div class="lt-row2">
            <${Field} label="First day"><input class="lt-input" type="date" value=${f.start_date} onInput=${setDate("start_date")} /><//>
            <${Field} label="Last day"><input class="lt-input" type="date" value=${f.end_date} min=${f.start_date} onInput=${setDate("end_date")} /><//>
          </div>
          <${Field} label="Days counted" hint=${manualDays
              ? html`Typed by hand. <button type="button" class="lt-link" onClick=${() => { setManualDays(false); setF((p) => ({ ...p, days: String(calDays || "") })); }}>Use ${calDays} calendar ${daysWord(calDays)}</button>`
              : "Worked out from the dates. Change it for half days or days that don't count."}>
            <${DaysInput} value=${f.days} onInput=${(e) => { const v = e.currentTarget.value; setManualDays(true); setF((p) => ({ ...p, days: v })); }} />
          <//>
          <${Collapse} open=${f.kind === "sick"}>
            <${Switch} label="Medical certificate received" checked=${f.certified} onChange=${(v) => setF((p) => ({ ...p, certified: v }))} />
          <//>
          <${Field} label="Note (optional)" hint="Shown to the member on their record.">
            <textarea class="lt-input" maxlength="500" value=${f.note} onInput=${(e) => { const v = e.currentTarget.value; setF((p) => ({ ...p, note: v })); }} />
          <//>
          ${error && html`<div class="lt-error" role="alert">${error}</div>`}
          <div class="lt-sheet-actions">
            ${entry && html`<button type="button" class="lt-icon-btn is-danger" aria-label="Delete this leave" title="Delete this leave" onClick=${remove}><${TrashIcon} /></button>`}
            <button type="button" class="lt-btn" onClick=${close}>Cancel</button>
            <button type="submit" class="lt-btn is-primary" disabled=${busy}>${busy ? html`<${Spinner} /> Saving…` : "Save"}</button>
          </div>
        </form>`;
    }}
  <//>`;
}

/* ---------------------------------------- one allowance for everyone */
/* Each rank's allowance, kept by the officer. Saving a change moves members
   who were on the rank's old figures to the new ones (this year on); anyone
   with their own figures is left alone. Below it, give everyone their rank's
   allowance for a year, filling in only what they don't have yet. */
function RankAllowances({ members, table, onClose, onSaved }) {
  const cy = L.currentYear();
  const active = useMemo(() => members.filter((m) => m.active), [members]);
  const [typed, setTyped] = useState(() => Object.fromEntries(L.RANKS.map((r) => [r.id, typedFrom(table[r.id])])));
  const [year, setYear] = useState(cy);
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const members_ = (n) => plural(n, "member");
  const people = (rows) => new Set(rows.map((r) => r.emp_no)).size;

  const next = {};
  let bad = "";
  for (const r of L.RANKS) {
    const { vals, error: e } = readAllowances(typed[r.id]);
    if (e) {
      bad ||= `${r.abbr} ${e[0].toLowerCase()}${e.slice(1)}`;
      continue;
    }
    const a = Object.fromEntries(KIND_LIST.map((k) => [k.col, vals[k.key]]));
    if (L.hasAllowance(a)) next[r.id] = a;
  }
  const dirty = !bad && L.RANKS.some((r) => !L.sameAllowance(table[r.id], next[r.id]));
  const follow = { rows: [], kept: [] };
  if (dirty)
    for (const r of L.RANKS) {
      const f = L.followRows(active, r.id, table[r.id], next[r.id], cy);
      follow.rows.push(...f.rows);
      follow.kept.push(...f.kept);
    }
  const fill = L.fillRows(active, table, year);
  const count = (r) => active.filter((m) => L.findRank(m.rank)?.id === r.id).length;
  const setBox = (id, key) => (e) => {
    const v = e.currentTarget.value;
    setError("");
    setTyped((t) => ({ ...t, [id]: { ...t[id], [key]: v } }));
  };

  const save = async (e) => {
    e.preventDefault();
    if (bad) return setError(bad);
    if (!dirty) return;
    setBusy("save");
    setError("");
    try {
      await api.saveRankAllowances(next, follow.rows);
      const n = people(follow.rows);
      showToast(n ? `Saved. ${members_(n)} moved to the new figures` : "Rank allowances saved");
      onSaved(next, n > 0);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy("");
    }
  };
  const fillIn = async () => {
    setBusy("fill");
    setError("");
    try {
      await api.bulkAllowance(fill.rows);
      showToast(`${year} allowance given to ${members_(fill.rows.length)}`);
      onSaved(table, true);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy("");
    }
  };

  const moved = people(follow.rows);
  return html`<${Modal} label="Rank allowances" maxWidth=${480} onClose=${onClose}>
    ${(close) => html`
      <${ModalHead} title="Rank allowances" sub="Days a year for each rank and civilian job. New members and promotions are offered these." onClose=${close} />
      <form onSubmit=${save} novalidate>
        <div class="lt-ranktable" style=${{ "--n": KIND_LIST.length }}>
          <span />
          ${KIND_LIST.map((k) => html`<span key=${k.key} class="lt-ranktable-head">${k.short}</span>`)}
          ${L.RANKS.map((r) => html`
            <span key=${r.id} class="lt-ranktable-rank" title=${r.name}>${r.abbr}<small>${members_(count(r))}</small></span>
            ${KIND_LIST.map((k) => html`<${DaysInput} key=${r.id + k.key} placeholder="–" value=${typed[r.id][k.key]}
              onInput=${setBox(r.id, k.key)} aria-label=${`${r.name}, ${k.label} (days)`} />`)}`)}
        </div>
        <div class="lt-hint" role="status">
          ${!dirty
            ? "A box left empty means no allowance of that kind for the rank."
            : moved || follow.kept.length
              ? `Saving moves ${members_(moved)} on the old figures to the new ones, from ${cy} on.${follow.kept.length ? ` ${members_(follow.kept.length)} with their own figures ${follow.kept.length === 1 ? "keeps" : "keep"} them.` : ""} Past years don't change.`
              : "Nobody is on the old figures, so no member's allowance changes. Use the button below to give them out."}
        </div>
        ${error && html`<div class="lt-error" role="alert">${error}</div>`}
        <button type="submit" class="lt-btn is-primary is-block" disabled=${!!busy || (!dirty && !bad)}>
          ${busy === "save" ? html`<${Spinner} /> Saving…` : "Save rank allowances"}
        </button>
      </form>
      <hr class="lt-divider" />
      <div class="lt-inline">
        <span class="label">Give them out for</span>
        <${SegToggle} small label="Year to give out" value=${year} onChange=${setYear} options=${[cy, cy + 1].map((y) => ({ v: y, l: String(y) }))} />
      </div>
      <p class="lt-hint">
        ${fill.rows.length
          ? `${members_(fill.rows.length)} ${fill.rows.length === 1 ? "doesn't" : "don't"} have all of their ${year} allowance yet. Only what's missing is filled in, so days already entered are kept.`
          : `Every active member with a rank allowance has their ${year} allowance.`}
        ${fill.noRank.length > 0 && ` ${members_(fill.noRank.length)} with no rank on the list: set theirs one by one.`}
        ${fill.noAllowance.length > 0 && ` ${members_(fill.noAllowance.length)} in ranks with no allowance set.`}
      </p>
      <button type="button" class="lt-btn is-block" onClick=${fillIn} disabled=${!!busy || dirty || !fill.rows.length}>
        ${busy === "fill" ? html`<${Spinner} /> Saving…` : dirty ? "Save the table first" : `Give ${members_(fill.rows.length)} their ${year} allowance`}
      </button>
    `}
  <//>`;
}

/* ------------------------------------------- import members / restore */
function ImportDialog({ members, table, onClose, onDone }) {
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const existing = useMemo(() => members.map((m) => m.emp_no), [members]);
  const isBackup = text.trim().startsWith("{");
  const res = useMemo(
    () => (!text.trim() ? null : isBackup ? L.membersFromBackup(text, existing, members) : L.membersFromCsv(text, existing)),
    [text, existing, members],
  );
  const pick = async (e) => {
    const input = e.currentTarget, file = input.files?.[0];
    // Cleared, so choosing the same file again (after fixing it) still counts.
    input.value = "";
    if (!file) return;
    if (file.size > 5_000_000) return setError("That file is too big to be a member list.");
    setError("");
    setText(await file.text());
  };
  const members_ = (n) => plural(n, "member");
  // Only into an empty table, so a backup never overwrites newer figures.
  const restoreTable = !!(res?.rankAllowances && Object.keys(res.rankAllowances).length && table && !Object.keys(table).length);
  const nRemarks = isBackup && res ? res.add.reduce((n, m) => n + (m.remarks?.length || 0), 0) : 0;
  const canAdd = !!(res?.add.length || restoreTable);
  return html`<${Modal} label="Import members" maxWidth=${480} onClose=${onClose}>
    ${(close) => {
      const save = async (e) => {
        e.preventDefault();
        if (!canAdd) return setError("There's nobody new to add.");
        setBusy(true);
        setError("");
        try {
          const n = res.add.length ? await api.importMembers(res.add) : 0;
          if (restoreTable) await api.saveRankAllowances(res.rankAllowances);
          showToast(!restoreTable ? `${members_(n)} added` : n ? `${members_(n)} added, and the rank allowances` : "Rank allowances restored");
          onDone();
          close();
        } catch (err) {
          setError(err.message);
          setBusy(false);
          onDone();
        }
      };
      return html`
        <${ModalHead} title="Import members" sub="Add a whole station or division at once, or restore a backup." onClose=${close} />
        <form onSubmit=${save} novalidate>
          <p class="lt-hint">
            Copy the rows from a spreadsheet and paste them below, or choose a CSV file. Columns: employment number,
            full name, rank, station (a heading row is fine). With headings, a “No.” or “Roll” column sets each one's place on the nominal roll. Ranks can be short (F/Fr.) or in full (Firefighter). Members already here are skipped.
          </p>
          <label class="lt-btn is-block lt-file">
            Choose a file
            <input type="file" accept=".csv,.txt,.json,text/csv,text/plain,application/json" class="sr-only" onChange=${pick} />
          </label>
          <${Field} label="Or paste here">
            <textarea class="lt-input is-tall" value=${text} spellcheck=${false}
              placeholder=${"JFB14027, Kerry-Ann Brown, F/Fr., Port Antonio"}
              onInput=${(e) => { setText(e.currentTarget.value); setError(""); }} />
          <//>
          ${res && html`<div class="lt-import-sum" role="status">
            <div><b>${res.add.length}</b> to add${isBackup ? ` (with their allowances${nRemarks ? `, leave and ${plural(nRemarks, "remark")}` : " and leave"})` : ""}${restoreTable ? ", and the rank allowances" : ""}
              ${res.skipped > 0 && html` · <b>${res.skipped}</b> already here`}
              ${res.problems.length > 0 && html` · <b class="is-warn">${res.problems.length}</b> ${res.problems.length === 1 ? "problem" : "problems"}`}</div>
            ${res.dropped > 0 && html`<div>${plural(res.dropped, "vacation leave entry", "vacation leave entries")} left out: vacation leave isn't tracked any more.</div>`}
            ${res.problems.length > 0 && html`<ul>${res.problems.slice(0, 6).map((p, i) => html`<li key=${i}>${p}</li>`)}
              ${res.problems.length > 6 && html`<li>…and ${res.problems.length - 6} more.</li>`}</ul>`}
          </div>`}
          ${error && html`<div class="lt-error" role="alert">${error}</div>`}
          <div class="lt-btnrow">
            <button type="button" class="lt-btn" onClick=${close}>Cancel</button>
            <button type="submit" class="lt-btn is-primary" disabled=${busy || !canAdd}>
              ${busy ? html`<${Spinner} /> Adding…` : res?.add.length ? `Add ${members_(res.add.length)}` : restoreTable ? "Restore rank allowances" : "Add"}
            </button>
          </div>
        </form>`;
    }}
  <//>`;
}

/* ------------------------------------------------- download / back up */
function saveFile(name, type, text) {
  // A spreadsheet needs the mark in front, or Excel garbles accents and dashes.
  const url = URL.createObjectURL(new Blob([type === "text/csv" ? "\uFEFF" + text : text], { type }));
  const a = Object.assign(document.createElement("a"), { href: url, download: name });
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
}
function DownloadDialog({ members, table, onClose }) {
  const stamp = L.todayISO();
  // One month's leave, for the monthly report: this month to start with.
  const [mon, setMon] = useState(+stamp.slice(5, 7));
  const [yr, setYr] = useState(+stamp.slice(0, 4));
  const years = useMemo(
    () => [...new Set([+stamp.slice(0, 4), ...members.flatMap((m) => (m.entries || []).map((e) => L.yearOf(e.start_date)))])].sort((a, b) => b - a),
    [members],
  );
  const ym = `${yr}-${String(mon).padStart(2, "0")}`;
  const monthName = `${L.MONTH_NAMES[mon - 1]} ${yr}`;
  const inMonth = L.countInMonth(members, ym);
  const leaveMonth = () => {
    saveFile(`leave-${ym}.csv`, "text/csv", L.leaveCsv(members, ym));
    showToast(`Leave for ${monthName} downloaded`);
  };
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  // Remarks are fetched now (they aren't in the list), so the backup has them all.
  const backup = async () => {
    setSaving(true);
    setError("");
    try {
      const all = L.withRemarks(members, await api.allRemarks());
      saveFile(`leave-tracker-backup-${stamp}.json`, "application/json",
        JSON.stringify({ app: "Leave Tracker", version: VERSION, exported_at: new Date().toISOString(), rank_allowances: table || undefined, members: all.members }, null, 1));
      showToast(!all.left ? "Backup downloaded"
        : `Backup downloaded without ${plural(all.left, "remark")} on leave added since the list loaded. Reload, then back up again.`);
    } catch (err) {
      setError(`No backup saved: ${err.message}`);
    } finally {
      setSaving(false);
    }
  };
  const leave = () => {
    saveFile(`leave-${stamp}.csv`, "text/csv", L.leaveCsv(members));
    showToast("Leave downloaded");
  };
  return html`<${Modal} label="Download" maxWidth=${440} onClose=${onClose}>
    ${(close) => html`
      <${ModalHead} title="Download" sub=${`All ${plural(members.length, "member")}, as they are now.`} onClose=${close} />
      <button type="button" class="lt-btn is-primary is-block" onClick=${backup} disabled=${saving}>
        ${saving ? html`<${Spinner} /> Getting the remarks…` : "Backup of everything"}</button>
      ${error && html`<div class="lt-error" role="alert">${error}</div>`}
      <p class="lt-hint">
        Members, allowances, leave, remarks and the rank allowances in one file. Keep it somewhere safe (Files, iCloud Drive);
        it has sick leave and remarks in it. To restore, choose it under <b>Import members</b>; anyone missing is put back.
      </p>
      <button type="button" class="lt-btn is-block" onClick=${leave}>All leave as a spreadsheet</button>
      <p class="lt-hint">One row per spell of leave (CSV), for Numbers, Excel or Google Sheets.</p>
      <hr class="lt-divider" />
      <h2 class="lt-head-title">One month's leave</h2>
      <div class="lt-row2">
        <select class="lt-input" aria-label="Month" value=${mon} onChange=${(e) => setMon(+e.currentTarget.value)}>
          ${L.MONTH_NAMES.map((n, i) => html`<option key=${n} value=${i + 1}>${n}</option>`)}
        </select>
        <select class="lt-input" aria-label="Year" value=${yr} onChange=${(e) => setYr(+e.currentTarget.value)}>
          ${years.map((y) => html`<option key=${y} value=${y}>${y}</option>`)}
        </select>
      </div>
      <button type="button" class="lt-btn is-block" onClick=${leaveMonth} disabled=${!inMonth}>
        ${inMonth ? `Leave for ${monthName}` : `No leave in ${monthName}`}
      </button>
      <p class="lt-hint">
        ${inMonth ? `${plural(inMonth, "spell")} of leave. ` : ""}Leave that starts in that month, one row per spell, for a monthly report.
        A spell that runs on into the next month counts in full in the month it starts, as with years.
      </p>
      <p class="lt-hint is-warn">These files include sick leave. Treat them like the paper records.</p>
    `}
  <//>`;
}

/* ============================================================= staff */
/* Everyone signed in: who they are, their part, a new password, sign out. */
const meName = (me) => me?.name || me?.email || "";
function StaffHead({ me, title, more = [] }) {
  const acts = [
    { label: "Change password", onClick: () => openPassword(me) },
    { label: "Sign out", onClick: async () => { await api.signOut(); showToast("Signed out"); } },
  ];
  return html`<div class="lt-bandhead">
    <div>
      <h1 class="lt-title"><${Split} text=${title} /></h1>
      <p class="lt-meta"><span>Signed in as ${meName(me)}</span>${L.ROLES[me.role] ? html`<span> · ${L.ROLES[me.role].label}</span>` : ""}</p>
    </div>
    <div class="lt-bandacts">
      ${acts.map((x) => html`<button key=${x.label} type="button" class="lt-link" onClick=${x.onClick}>${x.label}</button>`)}
    </div>
    <button type="button" class="lt-icon-btn lt-more" aria-label="More" title="More" onClick=${() => openSheet({ kind: "menu", items: [...more, ...acts] })}><${MoreIcon} /></button>
  </div>`;
}

/* A screen's few numbers. One with `bars` shows its year in twelve columns. */
function Figures({ items, right }) {
  return html`<div class="lt-figs">
    <dl>${items.map((x) => html`<div key=${x.label} class=${x.cls}>
      <dt>${x.label}</dt><dd>${x.n == null ? "–" : html`<${Digits} value=${fig(x.n)} />`}</dd>
      ${x.sub && html`<dd class="lt-figs-sub">${x.sub}</dd>`}
      ${x.bars && html`<dd class="lt-tiny" aria-hidden="true">${x.bars.map((v, i) => html`<i key=${i} style=${{ height: `${(v / Math.max(1, ...x.bars)) * 100}%` }} />`)}</dd>`}
    </div>`)}</dl>
    ${right}
  </div>`;
}

/* Change password: a dialog opened from any staff screen, kept outside the
   screens (as modals must be) by PasswordHost. */
const openPassword = (me) => window.dispatchEvent(new CustomEvent("lt-password", { detail: me }));
function PasswordHost() {
  const [me, setMe] = useState(null);
  useEffect(() => {
    const on = (e) => setMe(e.detail);
    window.addEventListener("lt-password", on);
    return () => window.removeEventListener("lt-password", on);
  }, []);
  return me && html`<${PasswordDialog} me=${me} onClose=${() => setMe(null)} />`;
}
function PasswordDialog({ me, onClose }) {
  const [f, setF] = useState({ current: "", next: "", again: "" });
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const set = (k) => (e) => {
    const v = e.currentTarget.value;
    setF((p) => ({ ...p, [k]: v }));
    setError("");
  };
  const box = (k, label, auto, hint) => html`<${Field} label=${label} hint=${hint}>
    <input class="lt-input" type=${show ? "text" : "password"} autocomplete=${auto} autocapitalize="off" autocorrect="off"
      spellcheck=${false} value=${f[k]} onInput=${set(k)} />
  <//>`;
  return html`<${Modal} label="Change password" maxWidth=${420} onClose=${onClose}>
    ${(close) => {
      const save = async (e) => {
        e.preventDefault();
        if (!f.current) return setError("Enter your current password.");
        const why = L.checkPassword(f.next, me.email);
        if (why) return setError(why);
        if (f.next !== f.again) return setError("The two new passwords don't match.");
        setBusy(true);
        try {
          await api.changePassword(f.current, f.next);
          showToast("Password changed. Any other device is signed out.");
          close();
        } catch (err) {
          setError(err.message);
          setBusy(false);
        }
      };
      return html`
        <${ModalHead} title="Change password" sub=${meName(me)} onClose=${close} />
        <form onSubmit=${save} novalidate>
          <input type="email" autocomplete="username" value=${me.email} readonly hidden />
          ${box("current", "Current password", "current-password")}
          ${box("next", "New password", "new-password", `At least ${L.PASSWORD_MIN} characters. A few words you'll remember works well.`)}
          ${box("again", "New password again", "new-password")}
          <${Switch} label="Show passwords" checked=${show} onChange=${setShow} />
          ${error && html`<div class="lt-error" role="alert">${error}</div>`}
          <div class="lt-btnrow">
            <button type="button" class="lt-btn" onClick=${close}>Cancel</button>
            <button type="submit" class="lt-btn is-primary" disabled=${busy}>${busy ? html`<${Spinner} /> Saving…` : "Change password"}</button>
          </div>
        </form>`;
    }}
  <//>`;
}

/* ------------------------------------------------------------ remarks */
/* Who's signed in ({ email, role, name }), for remarks: who may add one
   where, and which are theirs to delete. */
const MeContext = createContext(null);

/* One member's remarks, loaded when their sheet opens, kept up to date as
   remarks are added and deleted: { list, groups, error, add, drop, reload }. */
function useRemarks(emp) {
  const [list, setList] = useState(null);
  const [error, setError] = useState("");
  const shown = useRef(emp);
  shown.current = emp;
  const reload = async () => {
    setError("");
    try {
      const got = await api.memberRemarks(emp);
      if (shown.current === emp) setList(got);
    } catch (e) {
      if (shown.current === emp) setError(e.message);
    }
  };
  useEffect(() => {
    setList(null);
    reload();
  }, [emp]);
  const groups = useMemo(() => L.groupRemarks(list || []), [list]);
  return {
    list, groups, error, reload,
    add: (r) => setList((x) => [...(x || []), r]),
    drop: (id) => setList((x) => (x || []).filter((r) => r.id !== id)),
  };
}
/* Under one spell of leave. */
function EntryRemarks({ rm, emp, e }) {
  if (rm.list == null) return null;
  return html`<div class="lt-entry-remarks">
    <${RemarkThread} items=${rm.groups.entry[e.id] || []} to=${{ emp_no: emp, entry_id: e.id }} place="entry" onAdd=${rm.add} onDelete=${rm.drop} />
  </div>`;
}
/* On the member's page: about them, not one spell of leave. */
function MemberRemarks({ rm, member, hideEmpty }) {
  const me = useContext(MeContext);
  const first = member.full_name.split(" ")[0];
  // Read only, and nothing to read (an Assistant Superintendent): leave it out.
  if (hideEmpty && !L.canRemark(me?.role, "member") && (rm.list == null ? !rm.error : !rm.groups.member.length)) return null;
  return html`<section class="lt-member-remarks" aria-label=${`Remarks on ${member.full_name}`}>
    <h2 class="lt-head-title">Remarks on ${first}</h2>
    <p class="lt-hint">About ${first} as a whole, not one spell of leave. Staff only: ${first} never sees remarks.</p>
    ${rm.list == null
      ? rm.error
        ? html`<div class="lt-error" role="alert">${rm.error} <button type="button" class="lt-link" onClick=${rm.reload}>Try again</button></div>`
        : html`<div class="lt-empty" aria-label="Loading remarks"><${Spinner} /></div>`
      : html`<${RemarkThread} flat items=${rm.groups.member} to=${{ emp_no: member.emp_no }} place="member" onAdd=${rm.add} onDelete=${rm.drop}
          empty=${L.canRemark(me?.role, "member") ? "" : "No remarks."} />`}
  </section>`;
}

/* Staff remarks on one thing (a member's page, a spell of leave or a
   grant), oldest first, with who wrote each and when. Whoever may remark
   there can add one; only the writer can delete theirs. Members never see
   them. `to`: { emp_no, entry_id?, request_id? }. `flat`: always open, no
   toggle (the member's page). */
function RemarkThread({ items, to, place, onAdd, onDelete, flat, empty = "" }) {
  const me = useContext(MeContext);
  const can = L.canRemark(me?.role, place);
  const [open, setOpen] = useState(false);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const n = items.length;
  if (!flat && !n && !can) return null;
  const add = async (ev) => {
    ev.preventDefault();
    const why = L.checkRemark(text);
    if (why) return setError(why);
    setBusy("add");
    setError("");
    try {
      onAdd(await api.addRemark(to, text));
      setText("");
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy("");
    }
  };
  const del = async (r) => {
    const quote = r.body.length > 140 ? r.body.slice(0, 137).trim() + "…" : r.body;
    if (!(await askConfirm({ title: "Delete this remark?", body: `“${quote}” The change log keeps a note that it was deleted.`, confirmLabel: "Delete", danger: true }))) return;
    setBusy(`d${r.id}`);
    setError("");
    try {
      await api.deleteRemark(r.id);
      onDelete(r.id);
      showToast("Remark deleted");
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy("");
    }
  };
  const body = html`
    ${n > 0 && html`<ul class="lt-remark-list">${items.map((r) => html`<li key=${r.id} class="lt-remark">
      <div class="lt-remark-meta">
        <span class="lt-remark-who"><b>${r.author_name}</b>${r.author_name.includes("@") && L.ROLES[r.author_role] ? ` (${L.ROLES[r.author_role].label.toLowerCase()})` : ""} · ${L.fmtStamp(r.created_at)}${r.restored_at
          ? html` · <span class="lt-remark-restored" title=${`Put back from a backup ${L.fmtStamp(r.restored_at)}. Who wrote it and when are as the backup says.`}>restored from a backup</span>` : ""}</span>
        ${me && r.author_email === me.email && html`<button type="button" class="lt-link lt-remark-del" disabled=${!!busy}
          aria-label="Delete this remark" onClick=${() => del(r)}>${busy === `d${r.id}` ? "Deleting…" : "Delete"}</button>`}
      </div>
      <div class="lt-remark-body">${r.body}</div>
    </li>`)}</ul>`}
    ${!n && !can && empty && html`<div class="lt-hint">${empty}</div>`}
    ${can && html`<form class="lt-remark-form" onSubmit=${add} novalidate>
      <textarea class="lt-input" rows="2" maxlength=${L.REMARK_MAX} placeholder="Add a remark…" aria-label="New remark" value=${text}
        onInput=${(ev) => { setText(ev.currentTarget.value); setError(""); }} />
      <div class="lt-remark-foot">
        <span class="lt-hint">${flat ? "" : "Staff only. The member never sees remarks."}</span>
        <button type="submit" class="lt-btn is-sm" disabled=${busy === "add" || !text.trim()}>
          ${busy === "add" ? html`<${Spinner} /> Adding…` : "Add remark"}</button>
      </div>
    </form>`}
    ${error && html`<div class="lt-error" role="alert">${error}</div>`}`;
  if (flat) return html`<div class="lt-remarks is-flat">${body}</div>`;
  return html`<div class=${cx("lt-remarks", open && "is-open")}>
    <button type="button" class=${cx("lt-remarks-toggle", n && "has-some")} aria-expanded=${open ? "true" : "false"} onClick=${() => setOpen((o) => !o)}>
      <span>${n ? plural(n, "remark") : "Add a remark"}</span><${ChevronIcon} size=${10} dir=${open ? "up" : "down"} />
    </button>
    <${Collapse} open=${open}><div class="lt-remarks-body">${body}</div><//>
  </div>`;
}

/* ------------------------------------------------------ granted leave */
const lower1 = (s) => (s ? s[0].toLowerCase() + s.slice(1) : "");
const unique = (xs) => [...new Set(xs.filter(Boolean))];
const andList = (xs) => (xs.length < 2 ? xs.join("") : `${xs.slice(0, -1).join(", ")} and ${xs[xs.length - 1]}`);

function StatusPill({ status }) {
  const st = L.GRANT_STATUS[status] || { label: status, cls: "" };
  return html`<span class=${cx("lt-status", st.cls)}>${st.label}</span>`;
}

/* Grants waiting, on the leave officer's own page: the first one open to
   decide, the rest a tap away. On blue, because all of it is departmental. */
function ApprovalsPanel({ grants, members, onOpen, onDecided }) {
  const n = grants.length;
  const [open, setOpen] = useState(null); // an id, "none", or null for the first
  const [gone, setGone] = useState([]);
  const left = grants.filter((g) => !gone.includes(g.id)), at = open === "none" || left.some((g) => g.id === open) ? open : left[0]?.id;
  return html`<section class="lt-panel" aria-label="Leave to approve">
    <button type="button" class="lt-approvals" onClick=${onOpen}>
      <span class="lt-approvals-text">
        <b><span class="lt-approvals-num">${n}</span> ${n === 1 ? "grant" : "grants"} of leave to approve</b>
        <small>From ${andList(unique(grants.map((g) => g.granted_name)))}</small>
      </span>
      <${ChevronIcon} size=${16} />
    </button>
    <div class="lt-list">${grants.slice(0, 5).map((g) => html`<${FoldRow} key=${g.id} leaving=${gone.includes(g.id)}>
      <${GrantCard} g=${g} mode="approve" member=${(members || []).find((m) => m.emp_no === g.emp_no)} loading=${!members}
        fold=${{ open: g.id === at, toggle: () => setOpen(g.id === at ? "none" : g.id) }}
        onDone=${() => { setGone((l) => [...l, g.id]); setTimeout(() => onDecided(g.emp_no), 300); }} /><//>`)}</div>
    ${n > 5 && html`<button type="button" class="lt-btn is-block" onClick=${onOpen}>See all ${n}</button>`}
  </section>`;
}

/* The days asked for, in their weeks. They fill in when it's approved. */
function GrantDays({ g, filled }) {
  const days = L.datesIn(g.start_date, g.end_date);
  return html`<div class=${cx("lt-reqs is-dept", filled && "is-filled")} role="img" aria-label=${`Departmental leave, ${L.fmtRange(g.start_date, g.end_date, true)}`}>
    ${days.map((d, i) => html`<div key=${d} class=${cx("lt-d is-on is-waiting", i && "is-from", i < days.length - 1 && "is-to")}
      style=${{ "--i": i, ...(i ? {} : { gridColumnStart: L.weekColumn(d) + 1 }) }}><span class="lt-c"><span>${+d.slice(8)}</span></span></div>`)}
  </div>`;
}

/* One grant of leave. `mode`: "approve" (the leave officer decides),
   "mine" (whoever granted it: withdraw while it waits) or "view" (read only).
   `member` (the officer's copy) adds their balance and any leave it
   overlaps. `fold` ({ open, toggle }) makes its top line open and close it. */
function GrantCard({ g, mode = "view", member, loading, fold, onDone }) {
  const [remarks, setRemarks] = useState(g.remarks || []);
  // Loaded again: show what came back, not what was there before.
  useEffect(() => setRemarks(g.remarks || []), [g]);
  const [rejecting, setRejecting] = useState(false);
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const approved = busy === "approved";
  const y = L.yearOf(g.start_date);
  const who = [g.emp_no, L.rankLabel(g.rank), g.station].filter(Boolean).join(" · ");
  const span = L.daysInclusive(g.start_date, g.end_date);
  let balance = null, clash = null;
  if (mode === "approve" && member) {
    const b = L.summarise(member, y)[L.GRANT_KIND];
    const after = b.allowed == null ? null : L.roundHalf(b.left - g.days);
    const now = approved ? after : b.left;
    balance = b.allowed == null
      ? html`<p class="lt-grant-bal">No ${y} departmental allowance set. They've taken ${L.fmtDays(b.taken)}, and this is ${L.fmtDays(g.days)}.</p>`
      : html`<p class=${cx("lt-say lt-grant-bal", after < 0 && "is-over")}><b class="lt-big"><${Digits} value=${L.fmtNum(Math.abs(now))} /></b>
          <span><b>${daysWord(now)} ${now < 0 ? "over" : approved ? "left now" : "left"} in ${y}, of ${L.fmtNum(b.allowed)}</b>
            <small>${approved ? `${L.fmtNum(b.left)} before this leave.` : `This is ${L.fmtDays(g.days)}, ${after < 0 ? `which puts them ${L.fmtDays(-after)} over.` : `which leaves ${L.fmtNum(after)}.`}`}</small></span></p>`;
    if (!approved) clash = L.overlapping(member.entries, g);
  }
  const approve = async () => {
    setBusy("approve");
    setError("");
    try {
      await api.approveGrant(g.id);
      // Shown as what it does: the days fill in and the number left settles.
      setBusy("approved");
      if (!prefersReducedMotion()) await new Promise((r) => setTimeout(r, Math.min(span, 14) * 45 + 700));
      showToast(`Approved. It's on ${g.member_name || "their"}'s record.`);
      onDone?.("approved");
    } catch (err) {
      setError(err.message);
      setBusy("");
    }
  };
  const reject = async () => {
    if (!reason.trim()) return setError("Say why, so whoever granted it knows.");
    setBusy("reject");
    setError("");
    try {
      await api.rejectGrant(g.id, reason);
      showToast("Not approved. They'll see why.");
      onDone?.("rejected");
    } catch (err) {
      setError(err.message);
      setBusy("");
    }
  };
  const withdraw = async () => {
    const ok = await askConfirm({
      title: "Withdraw this grant?",
      body: `Departmental leave for ${g.member_name}, ${L.fmtRange(g.start_date, g.end_date, true)}. The leave officer won't be asked to approve it.`,
      confirmLabel: "Withdraw",
      danger: true,
    });
    if (!ok) return;
    setBusy("withdraw");
    try {
      await api.withdrawGrant(g.id);
      showToast("Grant withdrawn");
      onDone?.("withdrawn");
    } catch (err) {
      setError(err.message);
      setBusy("");
    }
  };
  const decided = g.status !== "pending" && g.decided_at
    ? g.status === "withdrawn"
      ? `Withdrawn ${L.fmtStamp(g.decided_at)}`
      : `${g.status === "approved" ? "Approved" : "Not approved"}${mode === "mine" ? "" : ` by ${g.decided_by}`} ${L.fmtStamp(g.decided_at)}`
    : "";
  const top = html`<span class="lt-grant-who">
      <span class="lt-grant-name">${g.member_name}</span>
      <span class="lt-grant-sub">${who}</span>
    </span>
    ${mode === "approve"
      ? html`<span class="lt-grant-when">${L.fmtRange(g.start_date, g.end_date, y !== L.currentYear())}<small>${L.fmtDays(g.days)}</small></span>`
      : html`<${StatusPill} status=${g.status} />`}`;
  const card = (body) => html`<div class=${cx("lt-grant", fold && "is-folding")}>
    ${fold
      ? html`<button type="button" class="lt-grant-top" aria-expanded=${fold.open ? "true" : "false"} onClick=${fold.toggle}>${top}</button>
          <${Collapse} open=${fold.open}><div class="lt-grant-in">${body}</div><//>`
      : html`<div class="lt-grant-top">${top}</div>${body}`}
  </div>`;
  return card(html`
    ${mode === "approve" && span <= 42
      ? html`<${GrantDays} g=${g} filled=${approved} />`
      : html`<div class="lt-grant-leave">
          <${KindBar} kind=${L.GRANT_KIND} waiting=${g.status === "pending" && !approved} />
          <span>Departmental leave, ${L.fmtRange(g.start_date, g.end_date, true)}</span>
          <b>${L.fmtDays(g.days)}</b>
        </div>`}
    ${balance}
    <div class="lt-grant-meta">${mode === "mine" ? "Sent" : `Granted by ${g.granted_name}`} ${L.fmtStamp(g.granted_at)}</div>
    ${g.note && html`<div class="lt-grant-note">${mode === "mine" ? "Your note: " : "Note: "}“${g.note}”</div>`}
    ${decided && html`<div class="lt-grant-meta">${decided}</div>`}
    ${g.status === "rejected" && g.reason && html`<div class="lt-grant-reason"><b>Why not:</b> ${g.reason}</div>`}
    ${clash && html`<div class="lt-grant-warn">Overlaps ${lower1(L.leaveText(clash))}, already on their record.</div>`}
    ${mode === "approve" && !loading && member === undefined && html`<div class="lt-grant-warn">This member isn't in the list. Reload to check they're still here.</div>`}
    <${RemarkThread} items=${remarks} to=${{ emp_no: g.emp_no, request_id: g.id }} place="grant"
      onAdd=${(r) => setRemarks((x) => [...x, r])} onDelete=${(id) => setRemarks((x) => x.filter((r) => r.id !== id))} />
    ${mode === "approve" && html`
      <${Collapse} open=${rejecting}>
        <${Field} label=${`Why not? ${g.granted_name || "Whoever granted it"} sees this.`}>
          <textarea class="lt-input" maxlength="500" value=${reason}
            onInput=${(e) => { setReason(e.currentTarget.value); setError(""); }} />
        <//>
      <//>
      ${error && html`<div class="lt-error" role="alert">${error}</div>`}
      <div class="lt-btnrow">
        ${rejecting
          ? html`<button type="button" class="lt-btn" onClick=${() => { setRejecting(false); setError(""); }}>Cancel</button>
              <button type="button" class="lt-btn is-danger" disabled=${!!busy} onClick=${reject}>
                ${busy === "reject" ? html`<${Spinner} /> Saving…` : "Don't approve"}</button>`
          : html`<button type="button" class="lt-btn" disabled=${!!busy} onClick=${() => setRejecting(true)}>Don't approve</button>
              <button type="button" class="lt-btn is-primary" disabled=${!!busy} onClick=${approve}>
                ${busy === "approve" ? html`<${Spinner} /> Approving…` : approved ? html`<span class="lt-check"><${CheckIcon} size=${17} /></span> Approved` : "Approve"}</button>`}
      </div>`}
    ${mode === "mine" && g.status === "pending" && html`
      ${error && html`<div class="lt-error" role="alert">${error}</div>`}
      <button type="button" class="lt-btn is-sm" disabled=${!!busy} onClick=${withdraw}>${busy ? html`<${Spinner} /> Withdrawing…` : "Withdraw"}</button>`}
  `);
}

/* The leave officer's approvals: what's waiting, oldest first, and what's
   been decided. Approving puts the leave on the member's record at once. */
function ApprovalsDialog({ members, onClose, onDecided }) {
  const [tab, setTab] = useState("pending");
  const [rows, setRows] = useState(null);
  const [error, setError] = useState("");
  const [leaving, setLeaving] = useState([]);
  // Only the latest request counts, so a slow answer never fills the other tab.
  const asked = useRef(0);
  const load = async (status) => {
    const n = ++asked.current;
    setError("");
    try {
      const got = await api.listGrants({ status });
      if (n === asked.current) setRows(got);
    } catch (e) {
      if (n === asked.current) setError(e.message);
    }
  };
  useEffect(() => {
    setRows(null);
    load(tab);
  }, [tab]);
  const done = (g) => {
    setLeaving((l) => [...l, g.id]);
    setTimeout(() => {
      // Once it has folded away, so its own leave isn't shown as a clash.
      onDecided(g.emp_no);
      setRows((r) => r && r.filter((x) => x.id !== g.id));
      setLeaving((l) => l.filter((x) => x !== g.id));
    }, 260);
  };
  return html`<${Modal} label="Approvals" maxWidth=${560} onClose=${onClose}>
    ${(close) => html`
      <${ModalHead} title="Leave to approve" sub="Departmental leave granted by the Superintendent and the Assistant Superintendents. It goes on the member's record when you approve it." onClose=${close} />
      <div class="lt-tabs">
        <${SegToggle} full label="Show" value=${tab} onChange=${setTab} options=${[{ v: "pending", l: "Waiting" }, { v: "decided", l: "Decided" }]} />
      </div>
      ${rows == null
        ? error
          ? html`<div class="lt-error" role="alert">${error} <button type="button" class="lt-link" onClick=${() => load(tab)}>Try again</button></div>`
          : html`<div class="lt-empty" aria-label="Loading"><${Spinner} /></div>`
        : !rows.length
          ? html`<div class="lt-empty">${tab === "pending" ? "Nothing waiting. Leave the Superintendent or an Assistant Superintendent grants shows here for you to approve." : "Nothing decided yet."}</div>`
          : html`<div key=${tab} class="lt-list lt-swap">
              ${rows.map((g) => html`<${FoldRow} key=${g.id} leaving=${leaving.includes(g.id)}>
                <${GrantCard} g=${g} mode=${tab === "pending" ? "approve" : "view"} onDone=${() => done(g)}
                  member=${members.find((m) => m.emp_no === g.emp_no)} /><//>`)}
            </div>`}
    `}
  <//>`;
}

/* -------------------------------- an Assistant Superintendent's screen */
function GrantArea({ me }) {
  const [members, setMembers] = useState(null);
  const [mine, setMine] = useState(null);
  const [error, setError] = useState("");
  const [q, setQ] = useState("");
  const [open, setOpen] = useState(null); // an emp_no
  const [all, setAll] = useState(false);
  const year = L.currentYear();
  const load = async () => {
    setError("");
    try {
      const [m, g] = await Promise.all([api.grantMembers(), api.myGrants()]);
      setMembers(m);
      setMine(g);
    } catch (e) {
      setError(e.message);
    }
  };
  useEffect(() => {
    load();
  }, []);
  const list = (members || []).filter((m) => L.matches(m, q));
  const count = (st) => (mine || []).filter((g) => g.status === st).length;
  // Waiting first, then the latest few; the rest behind "Show all".
  const ordered = [...(mine || []).filter((g) => g.status === "pending"), ...(mine || []).filter((g) => g.status !== "pending")];
  const shown = all ? ordered : ordered.slice(0, Math.max(4, count("pending")));
  const member = open && (members || []).find((m) => m.emp_no === open);
  const [at, go] = useParts(["lt-members", "lt-grants"]);
  return html`
    <main>
      <${Band} admin>
        <${StaffHead} me=${me} title="Departmental leave" />
        <${Figures} items=${[["pending", "Waiting"], ["approved", "Approved"], ["rejected", "Not approved"]].map(([st, label]) => ({ n: mine ? count(st) : null, label }))} />
      <//>
      <div class="lt-wrap lt-staff">
        <section id="lt-members" class="lt-staff-main" aria-label="Members">
          <${SectionHead} title="Grant leave" subtitle="Choose a member. It goes to the leave officer, and onto the member's record once they approve it." />
          <${SearchBar} q=${q} setQ=${setQ} onReload=${() => { setMembers(null); load(); }} />
          ${error && html`<div class="lt-error" role="alert">${error}</div>`}
          ${members == null
            ? !error && html`<${SkeletonRows} label="Loading members" />`
            : list.length
              ? html`<div class="lt-list is-rows">${list.map((m, i) => html`<${GrantMemberRow} key=${m.emp_no} i=${i} m=${m} year=${year} onOpen=${() => setOpen(m.emp_no)} />`)}</div>`
              : html`<div class="lt-empty">${q ? `No members match “${q}”.` : "No members yet."}</div>`}
          ${members?.length > 0 && html`<p class="lt-note">
            ${q ? `${list.length} of ${plural(members.length, "member")}` : plural(members.length, "member")}.
            Figures are departmental days left in ${year}, after any grants waiting for approval.
          </p>`}
        </section>
        <section id="lt-grants" class="lt-staff-side">
          <${SectionHead} title="Your grants" subtitle=${mine?.length ? "Waiting ones first, then the newest." : null} />
          ${mine == null
            ? !error && html`<${SkeletonRows} label="Loading your grants" />`
            : !mine.length
              ? html`<div class="lt-empty">None yet. Choose a member to grant them departmental leave.</div>`
              : html`<div class="lt-list">
                  ${shown.map((g) => html`<${GrantCard} key=${g.id} g=${g} mode="mine" onDone=${load} />`)}
                </div>
                ${ordered.length > shown.length && html`<button type="button" class="lt-btn is-block"
                  onClick=${() => setAll(true)}>Show all ${ordered.length}</button>`}`}
        </section>
      </div>
    </main>
    <${Dock} label="On this page" items=${[
      { id: "m", label: "Members", icon: html`<${PeopleIcon} size=${21} />`, on: at === "lt-members", onClick: () => go("lt-members") },
      { id: "g", label: "Go to your grants", short: "Your grants", icon: html`<${InboxIcon} size=${21} />`, on: at === "lt-grants", badge: count("pending"), onClick: () => go("lt-grants") },
    ]} />
    ${member && html`<${GrantSheet} member=${member} onClose=${() => setOpen(null)} onSent=${load} />`}`;
}

function GrantMemberRow({ m, i = 0, year, onOpen }) {
  const b = L.grantBalance(m, m.pending, year);
  return html`<button type="button" class="lt-member is-grant" data-k=${m.emp_no} style=${{ "--i": Math.min(i, 12) }} onClick=${onOpen}>
    <span class=${"lt-roll"}>${m.roll_order || "–"}</span>
    <span class="lt-member-main">
      <span class="lt-member-name">${m.full_name}</span>
      <span class="lt-member-sub">${[m.emp_no, L.rankLabel(m.rank), m.station].filter(Boolean).join(" · ")}</span>
    </span>
    ${m.pending.length > 0 && html`<span class="lt-status is-pending">${m.pending.length} waiting</span>`}
    <${LeftCell} b=${{ ...b, kind: L.GRANT_KIND }} />
  </button>`;
}

/* A member as the grant screens need them, from the Superintendent's full
   list: departmental leave only, with the grants still waiting for them. */
const forGrant = (m, grants) => m && ({
  ...m,
  entries: m.entries.filter((e) => e.kind === L.GRANT_KIND),
  pending: (grants || []).filter((g) => g.emp_no === m.emp_no && g.status === "pending"),
});
/* Leave waiting for the leave officer, as the planner and the lists draw it. */
const asWaiting = (pending) => (pending || []).map((p) => ({ ...p, id: `p${p.id}`, kind: L.GRANT_KIND, waiting: true }));

/* The Superintendent: who to grant leave to. */
function GrantPicker({ members, onPick, onClose }) {
  const [q, setQ] = useState("");
  const list = L.sortMembers(members.filter((m) => L.matches(m, q)), "roll");
  const year = L.currentYear();
  return html`<${Modal} label="Grant leave" maxWidth=${560} onClose=${onClose}>
    ${(close) => html`
      <${ModalHead} title="Grant leave" sub="Choose a member. It goes to the leave officer, and onto the member's record once they approve it." onClose=${close} />
      <div class="lt-picker">
        <${SearchBar} q=${q} setQ=${setQ} />
        ${list.length
          ? html`<div class="lt-list is-rows">${list.map((m, i) => html`<${GrantMemberRow} key=${m.emp_no} i=${i} m=${m} year=${year} onOpen=${() => onPick(m.emp_no)} />`)}</div>`
          : html`<div class="lt-empty">No members match “${q}”.</div>`}
        <p class="lt-note">Figures are departmental days left in ${year}, after any grants waiting for approval.</p>
      </div>`}
  <//>`;
}

/* Grant one member departmental leave: their balance and leave for the
   year it starts in (grants waiting included), then the dates. */
function GrantSheet({ member, onClose, onSent }) {
  const me = useContext(MeContext);
  const today = L.todayISO();
  const rm = useRemarks(member.emp_no);
  const [f, setF] = useState({ start_date: today, end_date: today, days: "1", note: "" });
  const [manualDays, setManualDays] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const year = L.parseDate(f.start_date) ? L.yearOf(f.start_date) : L.currentYear();
  const b = L.grantBalance(member, member.pending, year);
  const calDays = L.daysInclusive(f.start_date, f.end_date);
  const waiting = asWaiting(member.pending);
  const onPlanner = useMemo(() => [...member.entries, ...waiting], [member]);
  // The dates being chosen, outlined on the planner as they're picked.
  const picked = L.daysInclusive(f.start_date, f.end_date) ? f : null;
  const inYear = onPlanner.filter((e) => L.yearOf(e.start_date) === year).sort((x, y) => (x.start_date < y.start_date ? 1 : -1));
  const setDate = (k) => (e) => {
    const v = e.currentTarget.value;
    setError("");
    setLook(null);
    setF((p) => {
      const n = { ...p, [k]: v };
      if (k === "start_date" && v && (!n.end_date || n.end_date < v)) n.end_date = v;
      if (!manualDays) n.days = String(L.daysInclusive(n.start_date, n.end_date) || "");
      return n;
    });
  };
  // The calendar can be turned on to another year without choosing a date in it.
  const [look, setLook] = useState(null); // { year, opens }
  const shownYear = look?.year ?? year;
  // On the calendar: one tap is the first day, a later one the last.
  const half = useRef(false);
  const tapDay = (d) => {
    setError("");
    const on = half.current && d > f.start_date;
    half.current = !on;
    const start = on ? f.start_date : d;
    setF((p) => ({ ...p, start_date: start, end_date: d, days: manualDays ? p.days : String(L.daysInclusive(start, d)) }));
  };
  const meta = [member.emp_no, L.rankLabel(member.rank), member.station].filter(Boolean).join(" · ");
  const first = member.full_name.split(" ")[0];
  return html`<${Modal} sheet label=${`Grant leave to ${member.full_name}`} maxWidth=${500} onClose=${onClose}>
    ${(close) => {
      const send = async (e) => {
        e.preventDefault();
        const row = { kind: L.GRANT_KIND, start_date: f.start_date, end_date: f.end_date, days: numOrNull(f.days) ?? 0, note: f.note };
        const msg = L.checkEntry(row);
        if (msg) return setError(msg);
        const clash = L.overlapping([...member.entries, ...waiting], row);
        if (clash && !(await askConfirm({
          title: "This overlaps other leave",
          body: `${first} already has departmental leave ${clash.waiting ? "waiting for approval " : ""}on some of these days (${L.fmtRange(clash.start_date, clash.end_date, true)}). Send this as well?`,
          confirmLabel: "Send anyway",
        }))) return;
        const after = b.left == null ? null : L.roundHalf(b.left - row.days);
        if (after != null && after < 0 && !(await askConfirm({
          title: "More than they have left",
          body: `${first} ${b.left < 0 ? `is already ${L.fmtDays(-b.left)} over on departmental leave for ${year}` : `has ${L.fmtDays(b.left)} of departmental leave left in ${year}`}${b.waiting ? `, counting ${L.fmtDays(b.waiting)} waiting for approval` : ""}. This puts them ${L.fmtDays(-after)} over. Send it anyway?`,
          confirmLabel: "Send anyway",
        }))) return;
        setBusy(true);
        setError("");
        try {
          await api.sendGrant(member.emp_no, row);
          showToast("Sent to the leave officer to approve");
          onSent();
          close();
        } catch (err) {
          setError(err.message);
          setBusy(false);
        }
      };
      return html`
        <${ModalHead} onClose=${close}>
          <div class="lt-modal-title is-big"><${Split} text=${member.full_name} /></div>
        <div class="lt-meta">${meta}</div>
        <//>
        <div role="status">
          <${Balance} b=${{ ...b, kind: L.GRANT_KIND }} wide title=${`Departmental leave in ${year}`} waiting=${b.waiting}>
            <b>${L.fmtNum(b.taken)}</b> taken${b.waiting ? html`, <b>${L.fmtNum(b.waiting)}</b> waiting for approval` : ""}${b.allowed != null ? "" : ", no allowance set"}
          <//>
        </div>
        <div class="lt-card"><${Calendar} key=${shownYear} entries=${onPlanner} year=${shownYear} pick=${picked} onDay=${tapDay}
          opens=${look?.opens} onYear=${(by) => setLook({ year: shownYear + by, opens: by > 0 ? 0 : 11 })} />
        <${PlannerKey} kinds=${KIND_LIST.filter((k) => k.key === L.GRANT_KIND)} waiting=${waiting.length > 0} pick />
        <p class="lt-hint">Tap the first day, then the last, or type the dates below.</p></div>
        ${inYear.length > 0 && html`<div class="lt-list">
          ${inYear.map((e) => html`<div key=${e.id}>
            <${EntryRow} e=${e} />
            ${!e.waiting && (rm.groups.entry[e.id] || []).length > 0 && html`<${EntryRemarks} rm=${rm} emp=${member.emp_no} e=${e} />`}
          </div>`)}
        </div>`}
        ${me?.role === "asupt" && html`<${MemberRemarks} rm=${rm} member=${member} hideEmpty />`}
        <form onSubmit=${send} novalidate class="lt-grantform">
          <div class="lt-row2">
            <${Field} label="First day"><input class="lt-input" type="date" value=${f.start_date} onInput=${setDate("start_date")} /><//>
            <${Field} label="Last day"><input class="lt-input" type="date" value=${f.end_date} min=${f.start_date} onInput=${setDate("end_date")} /><//>
          </div>
          <${Field} label="Days counted" hint=${manualDays
              ? html`Typed by hand. <button type="button" class="lt-link" onClick=${() => { setManualDays(false); setF((p) => ({ ...p, days: String(calDays || "") })); }}>Use ${calDays} calendar ${daysWord(calDays)}</button>`
              : "Worked out from the dates. Change it for half days or days that don't count."}>
            <${DaysInput} value=${f.days} onInput=${(e) => { const v = e.currentTarget.value; setManualDays(true); setError(""); setF((p) => ({ ...p, days: v })); }} />
          <//>
          <${Field} label="Note for the leave officer (optional)" hint=${`${me?.role === "supt" ? "For the leave officer." : "For the leave officer (the Superintendent can see it too)."} It isn't put on the member's record.`}>
            <textarea class="lt-input" maxlength="500" value=${f.note} onInput=${(e) => { const v = e.currentTarget.value; setF((p) => ({ ...p, note: v })); }} />
          <//>
          ${error && html`<div class="lt-error" role="alert">${error}</div>`}
          <div class="lt-sheet-actions">
            <button type="button" class="lt-btn" onClick=${close}>Cancel</button>
            <button type="submit" class="lt-btn is-primary" disabled=${busy}>${busy ? html`<${Spinner} /> Sending…` : "Send to the leave officer"}</button>
          </div>
        </form>`;
    }}
  <//>`;
}

/* --------------------------------------- the Superintendent's overview */
/* Who's taking the most: every active member's sick and departmental leave
   in a year, in any order, by station or by rank. They grant departmental
   leave from here too, for the leave officer to approve; nothing else on a
   record can be changed. */
const OV_COLS = [
  { key: "name", label: "Member" },
  { key: "rank", label: "Rank", wide: true },
  { key: "station", label: "Station", wide: true },
  ...KIND_LIST.flatMap((k) => [
    { key: k.key, label: `${k.tab} days`, desk: k.tab, short: k.letter, num: true, cls: k.cls },
    { key: `${k.key}-spells`, label: `${k.tab} spells`, desk: "Spells", num: true, wide: true },
  ]),
  { key: `${L.GRANT_KIND}-left`, label: `${L.KINDS[L.GRANT_KIND].tab} days left`, desk: "Left", num: true, wide: true },
  { key: "total", label: "Total", num: true },
];
const sortDir = (key) => L.STAT_SORTS.find((s) => s.key === key)?.dir || 1;

function OverviewArea({ me }) {
  const cy = L.currentYear();
  const [members, setMembers] = useState(null);
  const [grants, setGrants] = useState(null);
  const [error, setError] = useState("");
  const [year, setYear] = useState(cy);
  const [sort, setSort] = useState({ key: "total", dir: -1 });
  const [q, setQ] = useState("");
  const [station, setStation] = useState("");
  const [by, setBy] = useState("station");
  const [open, setOpen] = useState(null);
  const [logOpen, setLogOpen] = useState(false);
  const [picking, setPicking] = useState(false); // choosing who to grant leave
  const [granting, setGranting] = useState(null); // an emp_no
  const [mine, setMine] = useState([]); // the grants they made themselves
  const [at, go] = useParts(["lt-members", "lt-groups", "lt-waiting"]);
  const load = async () => {
    setError("");
    try {
      const [m, g, own] = await Promise.all([api.overviewMembers(), api.listGrants(), api.myGrants().catch(() => [])]);
      setMembers(m);
      setGrants(g);
      setMine(own);
    } catch (e) {
      setError(e.message);
    }
  };
  useEffect(() => {
    load();
  }, []);
  const active = useMemo(() => (members || []).filter((m) => m.active), [members]);
  const stations = useMemo(() => unique(active.map((m) => String(m.station || "").trim())).sort(), [active]);
  const years = useMemo(() => yearChoices([cy, cy - 1, cy - 2, ...active.flatMap((m) => L.yearsFor(m).filter((y) => y <= cy))], year), [active, year]);
  const stats = useMemo(() => L.leaveStats(active, year), [active, year]);
  const scope = station ? stats.filter((r) => String(r.m.station || "").trim() === station) : stats;
  const rows = L.sortStats(scope.filter((r) => L.matches(r.m, q)), sort.key, sort.dir);
  const sum = (f) => L.roundHalf(scope.reduce((n, r) => n + f(r), 0));
  const groups = L.groupStats(scope, by);
  const most = Math.max(1, ...groups.map((g) => g.perMember)); // the longest bar
  const sortBy = (key) => setSort((cur) => (cur.key === key ? { key, dir: -cur.dir } : { key, dir: sortDir(key) }));
  const member = open && (members || []).find((m) => m.emp_no === open);
  const [allMine, setAllMine] = useState(false);
  const decided = mine.filter((g) => g.status !== "pending");
  const grantTo = granting && forGrant(active.find((m) => m.emp_no === granting), grants);
  const download = () => {
    saveFile(`leave-overview-${year}${station ? "-" + station.toLowerCase().replace(/[^a-z0-9]+/g, "-") : ""}.csv`, "text/csv", L.statsCsv(rows, year));
    showToast("Downloaded");
  };
  return html`
    <main>
      <${Band} admin>
        <${StaffHead} me=${me} title="Division overview" more=${[
          { label: "Change log", onClick: () => setLogOpen(true) },
          { label: "Download as a spreadsheet", onClick: download, off: !rows.length },
        ]} />
      <//>
      <div class="lt-wrap lt-over">
      <${Section} aria-label="Month by month">
        <${SectionHead} title="Month by month" subtitle=${`Days taken in ${year}${station ? ` at ${station}` : ""}, in the month each spell starts`}
          right=${html`<${YearPick} value=${year} years=${years} onChange=${setYear} />`} />
        <${MonthChart} key=${year} members=${members && scope.map((r) => r.m)} year=${year} />
        <${Figures} items=${[
          { n: members ? scope.length : null, label: `active members${station ? ` at ${station}` : ""}` },
          ...KIND_LIST.map((k) => ({
            n: members ? sum((r) => r[k.key].taken) : null, cls: k.cls, label: k.short,
            sub: members ? `days in ${plural(scope.reduce((n, r) => n + r[k.key].spells, 0), "spell")}` : "days",
          })),
          { n: grants ? grants.length : null, label: "waiting for the leave officer" },
        ]} />
      <//>
      <${Section} id="lt-members" aria-label="Members">
        <${SectionHead} title=${`Leave taken in ${year}`} right=${html`<div class="lt-ov-actions">
          <button type="button" class="lt-btn is-primary is-sm in-dock" onClick=${() => setPicking(true)} disabled=${!grants}><${PlusIcon} size=${16} /> Grant leave</button>
          <button type="button" class="lt-link" onClick=${() => setLogOpen(true)}>Change log</button>
          <button type="button" class="lt-link" onClick=${download} disabled=${!rows.length}>Download as a spreadsheet</button>
        </div>`} />
        <div class="lt-ovbar">
          <${SearchBar} q=${q} setQ=${setQ} placeholder="Search by name, number or rank" />
          <select class="lt-input" aria-label="Station" value=${station} onChange=${(e) => setStation(e.currentTarget.value)}>
            <option value="">All stations</option>
            ${stations.map((s) => html`<option key=${s} value=${s}>${s}</option>`)}
          </select>
          <div class="lt-ovsort">
            <select class="lt-input" aria-label="Sort by" value=${sort.key} onChange=${(e) => { const key = e.currentTarget.value; setSort({ key, dir: sortDir(key) }); }}>
              ${L.STAT_SORTS.map((s) => html`<option key=${s.key} value=${s.key}>${s.label}</option>`)}
            </select>
            <button type="button" class="lt-icon-btn" aria-label=${`Reverse the order (now ${sort.dir < 0 ? "highest" : "lowest"} first)`}
              title="Reverse the order" onClick=${() => setSort((s) => ({ ...s, dir: -s.dir }))}>
              <${ChevronIcon} size=${15} dir=${sort.dir < 0 ? "down" : "up"} />
            </button>
          </div>
        </div>
        ${error && html`<div class="lt-error" role="alert">${error} <button type="button" class="lt-link" onClick=${load}>Try again</button></div>`}
        ${rows.length > 0 && html`<div class="lt-ohead">
          <span class="lt-opos" aria-hidden="true">#</span>
          ${OV_COLS.map((c) => html`<button key=${c.key} type="button" class=${cx("lt-th", `is-c-${c.key}`, c.num && "is-num", c.wide && "is-wide", c.short && "has-short", sort.key === c.key && "is-on")}
            onClick=${() => sortBy(c.key)} title=${c.label} aria-label=${`Sort by ${c.label.toLowerCase()}`} aria-pressed=${sort.key === c.key ? "true" : "false"}>
            <span class="is-long">${c.desk || c.label}</span>${c.short && html`<span class="is-short" aria-hidden="true">${c.short}</span>`}
            <${ChevronIcon} size=${11} dir=${sort.key === c.key && sort.dir < 0 ? "down" : "up"} />
          </button>`)}
        </div>`}
        ${members == null
          ? !error && html`<${SkeletonRows} label="Loading members" />`
          : rows.length
            ? html`<${GlideList} key=${year} order=${rows.map((r) => r.m.emp_no)}>${rows.map((r, i) => html`<${OverviewRow} key=${r.m.emp_no} r=${r} pos=${i + 1} sortKey=${sort.key} onOpen=${() => setOpen(r.m.emp_no)} />`)}<//>`
            : html`<div class="lt-empty">${q ? `No members match “${q}”.` : "No active members."}</div>`}
        ${members?.length > 0 && html`<p class="lt-note">
          ${plural(rows.length, "member")}, active only. Days taken in ${year}; a spell is one stretch of leave.
          Leave counts toward the year it starts in. Choose a member to see their leave.
        </p>`}
      <//>
      <div class="lt-ov-pair">
        <${Section} id="lt-groups">
          <${SectionHead} title=${by === "rank" ? "By rank" : "By station"} subtitle=${`Days taken in ${year}`}
            right=${html`<${SegToggle} small label="Group by" value=${by} onChange=${setBy} options=${[{ v: "station", l: "Station" }, { v: "rank", l: "Rank" }]} />`} />
          ${groups.length
            ? html`<div class="lt-groups" role="table" aria-label=${by === "rank" ? "Leave by rank" : "Leave by station"}>
                <div class="lt-group is-head" role="row">
                  <span role="columnheader">${by === "rank" ? "Rank" : "Station"}</span><span role="columnheader" class="is-wide">Members</span>
                  ${KIND_LIST.map((k) => html`<span key=${k.key} role="columnheader" class=${k.cls}>${k.tab}</span>`)}
                  <span role="columnheader">Total</span><span role="columnheader">Each</span>
                </div>
                ${groups.map((g) => html`<div key=${g.label} class="lt-group" role="row">
                  <span role="cell"><span class="lt-group-name">${g.label}</span><span class="lt-group-sub">${plural(g.members, "member")}</span></span>
                  <span role="cell" class="is-wide">${g.members}</span>
                  ${KIND_LIST.map((k) => html`<span key=${k.key} role="cell">${L.fmtNum(g[k.key])}</span>`)}
                  <span role="cell"><b>${L.fmtNum(g.total)}</b></span><span role="cell">${g.perMember.toFixed(1)}</span>
                  <span class="lt-meter" aria-hidden="true">${KIND_LIST.map((k) => g[k.key] > 0 && html`<i key=${k.key} class=${k.cls} style=${{ width: `${(g[k.key] / g.members / most) * 100}%` }} />`)}</span>
                </div>`)}
              </div>
              <p class="lt-hint">Each: average days per member, drawn as the bar, so a small station compares fairly with a large one.</p>`
            : html`<div class="lt-empty">${members ? "Nothing to show." : html`<${Spinner} />`}</div>`}
        <//>
        <${Section} id="lt-waiting" class="lt-panel">
          <${SectionHead} title="Waiting for the leave officer" subtitle="Departmental leave you or the Assistant Superintendents have granted, not yet approved" />
          ${grants == null
            ? !error && html`<div class="lt-empty"><${Spinner} /></div>`
            : grants.length
              ? html`<div class="lt-list">${grants.map((g) => html`<${GrantCard} key=${g.id} g=${g} mode=${g.granted_email === me.email ? "mine" : "view"} onDone=${load} />`)}</div>`
              : html`<div class="lt-empty">Nothing waiting.</div>`}
          ${decided.length > 0 && html`<div class="lt-own">
            <${SectionHead} title="Your grants, decided" subtitle="The newest first" />
            <div class="lt-list">${(allMine ? decided : decided.slice(0, 3)).map((g) => html`<${GrantCard} key=${g.id} g=${g} mode="mine" onDone=${load} />`)}</div>
            ${decided.length > 3 && !allMine && html`<button type="button" class="lt-btn is-block" onClick=${() => setAllMine(true)}>Show all ${decided.length}</button>`}
          </div>`}
        <//>
      </div>
      </div>
    </main>
    <${Dock} label="On this page" items=${[
      { id: "m", label: "Members", icon: html`<${PeopleIcon} size=${21} />`, on: at === "lt-members", onClick: () => go("lt-members") },
      { id: "g", label: "Totals", icon: html`<${BarsIcon} size=${19} />`, on: at === "lt-groups", onClick: () => go("lt-groups") },
      { id: "w", label: "Waiting", icon: html`<${InboxIcon} size=${21} />`, on: at === "lt-waiting", badge: grants?.length, onClick: () => go("lt-waiting") },
      { id: "n", label: "Grant leave", short: "Grant", main: true, icon: html`<${PlusIcon} size=${22} />`, onClick: () => grants && setPicking(true) },
    ]} />
    ${member && html`<${ViewSheet} member=${member} initialYear=${year} pending=${(grants || []).filter((g) => g.emp_no === member.emp_no)}
        onGrant=${member.active && grants ? () => setGranting(member.emp_no) : null} onClose=${() => setOpen(null)} />`}
    ${picking && html`<${GrantPicker} members=${active.map((m) => forGrant(m, grants))} onClose=${() => setPicking(false)}
        onPick=${setGranting} />`}
    ${grantTo && html`<${GrantSheet} member=${grantTo} onClose=${() => setGranting(null)} onSent=${() => { setPicking(false); load(); }} />`}
    ${logOpen && html`<${LogDialog} onClose=${() => setLogOpen(false)} />`}`;
}

/* The Division's year as twelve columns, sick on departmental, to the same
   scale. Point at or tap a month for its figures; it opens on the busiest. */
function MonthChart({ members, year }) {
  const months = useMemo(() => L.monthTotals(members, year), [members, year]);
  const top = Math.max(...months.map((m) => m.total));
  const [picked, setPicked] = useState(null);
  const i = picked ?? Math.max(0, months.findIndex((m) => m.total === top));
  const says = (m) => KIND_LIST.map((k) => `${L.fmtNum(m[k.key])} ${k.short.toLowerCase()}`).join(", ");
  if (!members) return html`<div class="lt-months is-loading" aria-hidden="true" />`;
  if (!top) return html`<div class="lt-empty">No leave recorded in ${year}.</div>`;
  return html`<div class="lt-card lt-monthcard">
    <div class="lt-monthsay"><b><${Digits} value=${L.fmtNum(months[i].total)} /></b><${Swap} k=${i}><b>${daysWord(months[i].total)} in ${L.MONTH_NAMES[i]}</b>
      <small>${says(months[i])}${picked == null ? " · the busiest month" : ""}</small><//></div>
    <div class="lt-months" role="group" aria-label=${`Days of leave by month, ${year}`}>
      ${months.map((m, x) => html`<button key=${m.name} type="button" class=${x === i ? "is-on" : ""} aria-pressed=${x === i ? "true" : "false"}
        aria-label=${`${L.MONTH_NAMES[x]}: ${says(m)}, ${L.fmtDays(m.total)} in all`} style=${{ "--i": x }}
        onClick=${() => setPicked(x)} onPointerEnter=${(e) => e.pointerType === "mouse" && setPicked(x)}>
        <span class="lt-month-bar">${KIND_LIST.map((k) => m[k.key] > 0 && html`<i key=${k.key} class=${k.cls} style=${{ height: `${(m[k.key] / top) * 100}%` }} />`)}</span>
        <span class="lt-month-name">${m.name[0]}<span>${m.name.slice(1)}</span></span>
      </button>`)}
    </div>
    <${PlannerKey} />
  </div>`;
}

function OverviewRow({ r, pos, sortKey, onOpen }) {
  const m = r.m;
  const rank = L.rankLabel(m.rank);
  const spells = KIND_LIST.map((k) => r[k.key].spells && plural(r[k.key].spells, `${k.short.toLowerCase()} spell`)).filter(Boolean).join(", ");
  const cell = (key, v, cls) => html`<span class=${cx("lt-ocell", `is-c-${key}`, sortKey === key && "is-on", cls)}>${v}</span>`;
  const left = r[L.GRANT_KIND].left;
  return html`<button type="button" class="lt-orow" data-k=${m.emp_no} style=${{ "--i": Math.min(pos, 12) }} onClick=${onOpen}>
    <span class="lt-opos">${pos}</span>
    <span class="lt-ocell is-c-name">
      <span class="lt-member-name">${m.full_name}</span>
      <span class="lt-member-sub is-phone">${[rank, m.station, spells].filter(Boolean).join(" · ") || m.emp_no}</span>
      <span class="lt-member-sub is-desk">${m.emp_no}${m.roll_order ? ` · No. ${m.roll_order}` : ""}</span>
    </span>
    ${cell("rank", rank || "–", "is-wide is-text")}
    ${cell("station", m.station || "–", "is-wide is-text")}
    ${KIND_LIST.map((k) => html`
      ${cell(k.key, L.fmtNum(r[k.key].taken), `is-num ${k.cls}`)}
      ${cell(`${k.key}-spells`, r[k.key].spells, "is-num is-wide")}`)}
    ${cell(`${L.GRANT_KIND}-left`, fig(left), cx("is-num is-wide", r[L.GRANT_KIND].over && "is-over"))}
    ${cell("total", html`<b>${L.fmtNum(r.total)}</b>`, "is-num")}
    <span class="sr-only">${KIND_LIST.map((k) => `${k.short}: ${L.fmtDays(r[k.key].taken)}`).join(", ")}; total ${L.fmtDays(r.total)}</span>
  </button>`;
}

/* One member's record (the Superintendent): to read, and to grant them
   departmental leave from. */
function ViewSheet({ member, initialYear, pending = [], onGrant, onClose }) {
  const [year, setYear] = useState(initialYear);
  const rm = useRemarks(member.emp_no);
  const years = useMemo(() => yearChoices(L.yearsFor(member), year), [member, year]);
  const sum = L.summarise(member, year);
  const waiting = asWaiting(pending.filter((g) => L.yearOf(g.start_date) === year));
  const joined = L.joinYear(member.emp_no);
  const meta = [member.emp_no, L.rankLabel(member.rank), member.station, joined && `Joined ${joined}`].filter(Boolean).join(" · ");
  return html`<${Modal} sheet label=${member.full_name} maxWidth=${560} onClose=${onClose}>
    ${(close) => html`
      <${ModalHead} onClose=${close}>
        <div class="lt-modal-title is-big"><${Split} text=${member.full_name} /></div>
        <div class="lt-meta">${meta}</div>
      <//>
      <${UpdatedLine} iso=${member.updated_at} />
      ${onGrant && html`<button type="button" class="lt-btn is-primary is-block" onClick=${onGrant}><${PlusIcon} size=${18} /> Grant departmental leave</button>`}
      <div class="lt-inline">
        <h2 class="lt-head-title">Leave in ${year}</h2>
        <${YearPick} value=${year} years=${years} onChange=${setYear} />
      </div>
      <div key=${year} class="lt-swap">
        <${Balances} sum=${sum} name=${member.full_name} pending=${waiting} />
        <div class="lt-card"><${Calendar} entries=${[...member.entries, ...waiting]} year=${year} />
          ${waiting.length > 0 && html`<${PlannerKey} waiting />`}</div>
        ${waiting.length > 0 && html`<div class="lt-list">${waiting.map((e) => html`<div key=${e.id}><${EntryRow} e=${e} /></div>`)}</div>`}
        ${sum.entries.length
          ? html`<div class="lt-list">${sum.entries.map((e) => html`<${FoldRow} key=${e.id}>
              <${EntryRow} e=${e} /><${EntryRemarks} rm=${rm} emp=${member.emp_no} e=${e} /><//>`)}</div>`
          : html`<div class="lt-empty">No leave recorded in ${year}.</div>`}
      </div>
      <${MemberRemarks} rm=${rm} member=${member} />
      <p class="lt-note">Leave you grant waits for the leave officer to approve. Only the leave officer changes a record.</p>
    `}
  <//>`;
}

/* =============================================================== app */
function App() {
  const route = useRoute();
  const [pref, setPref] = useTheme();
  const [record, setRecord] = useState(null);
  // #me with no record in memory (a reload, a bookmark): back to the lookup,
  // without leaving an extra step in the browser's history.
  useEffect(() => {
    if (route === "me" && !record) location.replace("#");
  }, [route, record]);
  const showRecord = (rec) => {
    setRecord(rec);
    if (location.hash === "#me") return window.scrollTo(0, 0);
    location.hash = "me";
    // Mark the step this app added, so "Check another number" can step back
    // through it rather than out of the site.
    history.replaceState({ lt: "me" }, "");
  };
  const back = () => {
    if (history.state?.lt === "me") history.back();
    else location.replace("#");
  };
  let view;
  if (route === "admin") view = html`<${AdminView} key="admin" />`;
  else if (route === "me" && record) view = html`<${RecordView} key=${"rec" + record.emp_no} record=${record} onBack=${back} onUpdate=${setRecord} />`;
  else view = html`<${LookupView} key="lookup" onFound=${showRecord} />`;
  return html`
    <${Header} route=${route === "me" && !record ? "" : route} />
    ${view}
    <${Footer} pref=${pref} setPref=${setPref} />
    <${ToastHost} />
    <${SheetHost} />
    <${PasswordHost} />
    <${ConfirmHost} />`;
}

render(html`<${App} />`, document.getElementById("app"));

return {};
})();
