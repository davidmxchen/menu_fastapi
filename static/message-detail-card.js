(() => {
  // node_modules/@lit/reactive-element/css-tag.js
  var t = globalThis;
  var e = t.ShadowRoot && (void 0 === t.ShadyCSS || t.ShadyCSS.nativeShadow) && "adoptedStyleSheets" in Document.prototype && "replace" in CSSStyleSheet.prototype;
  var s = Symbol();
  var o = /* @__PURE__ */ new WeakMap();
  var n = class {
    constructor(t4, e6, o5) {
      if (this._$cssResult$ = true, o5 !== s)
        throw Error("CSSResult is not constructable. Use `unsafeCSS` or `css` instead.");
      this.cssText = t4, this.t = e6;
    }
    get styleSheet() {
      let t4 = this.o;
      const s3 = this.t;
      if (e && void 0 === t4) {
        const e6 = void 0 !== s3 && 1 === s3.length;
        e6 && (t4 = o.get(s3)), void 0 === t4 && ((this.o = t4 = new CSSStyleSheet()).replaceSync(this.cssText), e6 && o.set(s3, t4));
      }
      return t4;
    }
    toString() {
      return this.cssText;
    }
  };
  var r = (t4) => new n("string" == typeof t4 ? t4 : t4 + "", void 0, s);
  var i = (t4, ...e6) => {
    const o5 = 1 === t4.length ? t4[0] : e6.reduce((e7, s3, o6) => e7 + ((t5) => {
      if (true === t5._$cssResult$)
        return t5.cssText;
      if ("number" == typeof t5)
        return t5;
      throw Error("Value passed to 'css' function must be a 'css' function result: " + t5 + ". Use 'unsafeCSS' to pass non-literal values, but take care to ensure page security.");
    })(s3) + t4[o6 + 1], t4[0]);
    return new n(o5, t4, s);
  };
  var S = (s3, o5) => {
    if (e)
      s3.adoptedStyleSheets = o5.map((t4) => t4 instanceof CSSStyleSheet ? t4 : t4.styleSheet);
    else
      for (const e6 of o5) {
        const o6 = document.createElement("style"), n4 = t.litNonce;
        void 0 !== n4 && o6.setAttribute("nonce", n4), o6.textContent = e6.cssText, s3.appendChild(o6);
      }
  };
  var c = e ? (t4) => t4 : (t4) => t4 instanceof CSSStyleSheet ? ((t5) => {
    let e6 = "";
    for (const s3 of t5.cssRules)
      e6 += s3.cssText;
    return r(e6);
  })(t4) : t4;

  // node_modules/@lit/reactive-element/reactive-element.js
  var { is: i2, defineProperty: e2, getOwnPropertyDescriptor: r2, getOwnPropertyNames: h, getOwnPropertySymbols: o2, getPrototypeOf: n2 } = Object;
  var a = globalThis;
  var c2 = a.trustedTypes;
  var l = c2 ? c2.emptyScript : "";
  var p = a.reactiveElementPolyfillSupport;
  var d = (t4, s3) => t4;
  var u = { toAttribute(t4, s3) {
    switch (s3) {
      case Boolean:
        t4 = t4 ? l : null;
        break;
      case Object:
      case Array:
        t4 = null == t4 ? t4 : JSON.stringify(t4);
    }
    return t4;
  }, fromAttribute(t4, s3) {
    let i6 = t4;
    switch (s3) {
      case Boolean:
        i6 = null !== t4;
        break;
      case Number:
        i6 = null === t4 ? null : Number(t4);
        break;
      case Object:
      case Array:
        try {
          i6 = JSON.parse(t4);
        } catch (t5) {
          i6 = null;
        }
    }
    return i6;
  } };
  var f = (t4, s3) => !i2(t4, s3);
  var y = { attribute: true, type: String, converter: u, reflect: false, hasChanged: f };
  Symbol.metadata ??= Symbol("metadata"), a.litPropertyMetadata ??= /* @__PURE__ */ new WeakMap();
  var b = class extends HTMLElement {
    static addInitializer(t4) {
      this._$Ei(), (this.l ??= []).push(t4);
    }
    static get observedAttributes() {
      return this.finalize(), this._$Eh && [...this._$Eh.keys()];
    }
    static createProperty(t4, s3 = y) {
      if (s3.state && (s3.attribute = false), this._$Ei(), this.elementProperties.set(t4, s3), !s3.noAccessor) {
        const i6 = Symbol(), r5 = this.getPropertyDescriptor(t4, i6, s3);
        void 0 !== r5 && e2(this.prototype, t4, r5);
      }
    }
    static getPropertyDescriptor(t4, s3, i6) {
      const { get: e6, set: h3 } = r2(this.prototype, t4) ?? { get() {
        return this[s3];
      }, set(t5) {
        this[s3] = t5;
      } };
      return { get() {
        return e6?.call(this);
      }, set(s4) {
        const r5 = e6?.call(this);
        h3.call(this, s4), this.requestUpdate(t4, r5, i6);
      }, configurable: true, enumerable: true };
    }
    static getPropertyOptions(t4) {
      return this.elementProperties.get(t4) ?? y;
    }
    static _$Ei() {
      if (this.hasOwnProperty(d("elementProperties")))
        return;
      const t4 = n2(this);
      t4.finalize(), void 0 !== t4.l && (this.l = [...t4.l]), this.elementProperties = new Map(t4.elementProperties);
    }
    static finalize() {
      if (this.hasOwnProperty(d("finalized")))
        return;
      if (this.finalized = true, this._$Ei(), this.hasOwnProperty(d("properties"))) {
        const t5 = this.properties, s3 = [...h(t5), ...o2(t5)];
        for (const i6 of s3)
          this.createProperty(i6, t5[i6]);
      }
      const t4 = this[Symbol.metadata];
      if (null !== t4) {
        const s3 = litPropertyMetadata.get(t4);
        if (void 0 !== s3)
          for (const [t5, i6] of s3)
            this.elementProperties.set(t5, i6);
      }
      this._$Eh = /* @__PURE__ */ new Map();
      for (const [t5, s3] of this.elementProperties) {
        const i6 = this._$Eu(t5, s3);
        void 0 !== i6 && this._$Eh.set(i6, t5);
      }
      this.elementStyles = this.finalizeStyles(this.styles);
    }
    static finalizeStyles(s3) {
      const i6 = [];
      if (Array.isArray(s3)) {
        const e6 = new Set(s3.flat(1 / 0).reverse());
        for (const s4 of e6)
          i6.unshift(c(s4));
      } else
        void 0 !== s3 && i6.push(c(s3));
      return i6;
    }
    static _$Eu(t4, s3) {
      const i6 = s3.attribute;
      return false === i6 ? void 0 : "string" == typeof i6 ? i6 : "string" == typeof t4 ? t4.toLowerCase() : void 0;
    }
    constructor() {
      super(), this._$Ep = void 0, this.isUpdatePending = false, this.hasUpdated = false, this._$Em = null, this._$Ev();
    }
    _$Ev() {
      this._$ES = new Promise((t4) => this.enableUpdating = t4), this._$AL = /* @__PURE__ */ new Map(), this._$E_(), this.requestUpdate(), this.constructor.l?.forEach((t4) => t4(this));
    }
    addController(t4) {
      (this._$EO ??= /* @__PURE__ */ new Set()).add(t4), void 0 !== this.renderRoot && this.isConnected && t4.hostConnected?.();
    }
    removeController(t4) {
      this._$EO?.delete(t4);
    }
    _$E_() {
      const t4 = /* @__PURE__ */ new Map(), s3 = this.constructor.elementProperties;
      for (const i6 of s3.keys())
        this.hasOwnProperty(i6) && (t4.set(i6, this[i6]), delete this[i6]);
      t4.size > 0 && (this._$Ep = t4);
    }
    createRenderRoot() {
      const t4 = this.shadowRoot ?? this.attachShadow(this.constructor.shadowRootOptions);
      return S(t4, this.constructor.elementStyles), t4;
    }
    connectedCallback() {
      this.renderRoot ??= this.createRenderRoot(), this.enableUpdating(true), this._$EO?.forEach((t4) => t4.hostConnected?.());
    }
    enableUpdating(t4) {
    }
    disconnectedCallback() {
      this._$EO?.forEach((t4) => t4.hostDisconnected?.());
    }
    attributeChangedCallback(t4, s3, i6) {
      this._$AK(t4, i6);
    }
    _$EC(t4, s3) {
      const i6 = this.constructor.elementProperties.get(t4), e6 = this.constructor._$Eu(t4, i6);
      if (void 0 !== e6 && true === i6.reflect) {
        const r5 = (void 0 !== i6.converter?.toAttribute ? i6.converter : u).toAttribute(s3, i6.type);
        this._$Em = t4, null == r5 ? this.removeAttribute(e6) : this.setAttribute(e6, r5), this._$Em = null;
      }
    }
    _$AK(t4, s3) {
      const i6 = this.constructor, e6 = i6._$Eh.get(t4);
      if (void 0 !== e6 && this._$Em !== e6) {
        const t5 = i6.getPropertyOptions(e6), r5 = "function" == typeof t5.converter ? { fromAttribute: t5.converter } : void 0 !== t5.converter?.fromAttribute ? t5.converter : u;
        this._$Em = e6, this[e6] = r5.fromAttribute(s3, t5.type), this._$Em = null;
      }
    }
    requestUpdate(t4, s3, i6) {
      if (void 0 !== t4) {
        if (i6 ??= this.constructor.getPropertyOptions(t4), !(i6.hasChanged ?? f)(this[t4], s3))
          return;
        this.P(t4, s3, i6);
      }
      false === this.isUpdatePending && (this._$ES = this._$ET());
    }
    P(t4, s3, i6) {
      this._$AL.has(t4) || this._$AL.set(t4, s3), true === i6.reflect && this._$Em !== t4 && (this._$Ej ??= /* @__PURE__ */ new Set()).add(t4);
    }
    async _$ET() {
      this.isUpdatePending = true;
      try {
        await this._$ES;
      } catch (t5) {
        Promise.reject(t5);
      }
      const t4 = this.scheduleUpdate();
      return null != t4 && await t4, !this.isUpdatePending;
    }
    scheduleUpdate() {
      return this.performUpdate();
    }
    performUpdate() {
      if (!this.isUpdatePending)
        return;
      if (!this.hasUpdated) {
        if (this.renderRoot ??= this.createRenderRoot(), this._$Ep) {
          for (const [t6, s4] of this._$Ep)
            this[t6] = s4;
          this._$Ep = void 0;
        }
        const t5 = this.constructor.elementProperties;
        if (t5.size > 0)
          for (const [s4, i6] of t5)
            true !== i6.wrapped || this._$AL.has(s4) || void 0 === this[s4] || this.P(s4, this[s4], i6);
      }
      let t4 = false;
      const s3 = this._$AL;
      try {
        t4 = this.shouldUpdate(s3), t4 ? (this.willUpdate(s3), this._$EO?.forEach((t5) => t5.hostUpdate?.()), this.update(s3)) : this._$EU();
      } catch (s4) {
        throw t4 = false, this._$EU(), s4;
      }
      t4 && this._$AE(s3);
    }
    willUpdate(t4) {
    }
    _$AE(t4) {
      this._$EO?.forEach((t5) => t5.hostUpdated?.()), this.hasUpdated || (this.hasUpdated = true, this.firstUpdated(t4)), this.updated(t4);
    }
    _$EU() {
      this._$AL = /* @__PURE__ */ new Map(), this.isUpdatePending = false;
    }
    get updateComplete() {
      return this.getUpdateComplete();
    }
    getUpdateComplete() {
      return this._$ES;
    }
    shouldUpdate(t4) {
      return true;
    }
    update(t4) {
      this._$Ej &&= this._$Ej.forEach((t5) => this._$EC(t5, this[t5])), this._$EU();
    }
    updated(t4) {
    }
    firstUpdated(t4) {
    }
  };
  b.elementStyles = [], b.shadowRootOptions = { mode: "open" }, b[d("elementProperties")] = /* @__PURE__ */ new Map(), b[d("finalized")] = /* @__PURE__ */ new Map(), p?.({ ReactiveElement: b }), (a.reactiveElementVersions ??= []).push("2.0.4");

  // node_modules/lit-html/lit-html.js
  var t2 = globalThis;
  var i3 = t2.trustedTypes;
  var s2 = i3 ? i3.createPolicy("lit-html", { createHTML: (t4) => t4 }) : void 0;
  var e3 = "$lit$";
  var h2 = `lit$${Math.random().toFixed(9).slice(2)}$`;
  var o3 = "?" + h2;
  var n3 = `<${o3}>`;
  var r3 = document;
  var l2 = () => r3.createComment("");
  var c3 = (t4) => null === t4 || "object" != typeof t4 && "function" != typeof t4;
  var a2 = Array.isArray;
  var u2 = (t4) => a2(t4) || "function" == typeof t4?.[Symbol.iterator];
  var d2 = "[ 	\n\f\r]";
  var f2 = /<(?:(!--|\/[^a-zA-Z])|(\/?[a-zA-Z][^>\s]*)|(\/?$))/g;
  var v = /-->/g;
  var _ = />/g;
  var m = RegExp(`>|${d2}(?:([^\\s"'>=/]+)(${d2}*=${d2}*(?:[^ 	
\f\r"'\`<>=]|("|')|))|$)`, "g");
  var p2 = /'/g;
  var g = /"/g;
  var $ = /^(?:script|style|textarea|title)$/i;
  var y2 = (t4) => (i6, ...s3) => ({ _$litType$: t4, strings: i6, values: s3 });
  var x = y2(1);
  var b2 = y2(2);
  var w = y2(3);
  var T = Symbol.for("lit-noChange");
  var E = Symbol.for("lit-nothing");
  var A = /* @__PURE__ */ new WeakMap();
  var C = r3.createTreeWalker(r3, 129);
  function P(t4, i6) {
    if (!a2(t4) || !t4.hasOwnProperty("raw"))
      throw Error("invalid template strings array");
    return void 0 !== s2 ? s2.createHTML(i6) : i6;
  }
  var V = (t4, i6) => {
    const s3 = t4.length - 1, o5 = [];
    let r5, l3 = 2 === i6 ? "<svg>" : 3 === i6 ? "<math>" : "", c4 = f2;
    for (let i7 = 0; i7 < s3; i7++) {
      const s4 = t4[i7];
      let a3, u3, d3 = -1, y3 = 0;
      for (; y3 < s4.length && (c4.lastIndex = y3, u3 = c4.exec(s4), null !== u3); )
        y3 = c4.lastIndex, c4 === f2 ? "!--" === u3[1] ? c4 = v : void 0 !== u3[1] ? c4 = _ : void 0 !== u3[2] ? ($.test(u3[2]) && (r5 = RegExp("</" + u3[2], "g")), c4 = m) : void 0 !== u3[3] && (c4 = m) : c4 === m ? ">" === u3[0] ? (c4 = r5 ?? f2, d3 = -1) : void 0 === u3[1] ? d3 = -2 : (d3 = c4.lastIndex - u3[2].length, a3 = u3[1], c4 = void 0 === u3[3] ? m : '"' === u3[3] ? g : p2) : c4 === g || c4 === p2 ? c4 = m : c4 === v || c4 === _ ? c4 = f2 : (c4 = m, r5 = void 0);
      const x2 = c4 === m && t4[i7 + 1].startsWith("/>") ? " " : "";
      l3 += c4 === f2 ? s4 + n3 : d3 >= 0 ? (o5.push(a3), s4.slice(0, d3) + e3 + s4.slice(d3) + h2 + x2) : s4 + h2 + (-2 === d3 ? i7 : x2);
    }
    return [P(t4, l3 + (t4[s3] || "<?>") + (2 === i6 ? "</svg>" : 3 === i6 ? "</math>" : "")), o5];
  };
  var N = class _N {
    constructor({ strings: t4, _$litType$: s3 }, n4) {
      let r5;
      this.parts = [];
      let c4 = 0, a3 = 0;
      const u3 = t4.length - 1, d3 = this.parts, [f3, v2] = V(t4, s3);
      if (this.el = _N.createElement(f3, n4), C.currentNode = this.el.content, 2 === s3 || 3 === s3) {
        const t5 = this.el.content.firstChild;
        t5.replaceWith(...t5.childNodes);
      }
      for (; null !== (r5 = C.nextNode()) && d3.length < u3; ) {
        if (1 === r5.nodeType) {
          if (r5.hasAttributes())
            for (const t5 of r5.getAttributeNames())
              if (t5.endsWith(e3)) {
                const i6 = v2[a3++], s4 = r5.getAttribute(t5).split(h2), e6 = /([.?@])?(.*)/.exec(i6);
                d3.push({ type: 1, index: c4, name: e6[2], strings: s4, ctor: "." === e6[1] ? H : "?" === e6[1] ? I : "@" === e6[1] ? L : k }), r5.removeAttribute(t5);
              } else
                t5.startsWith(h2) && (d3.push({ type: 6, index: c4 }), r5.removeAttribute(t5));
          if ($.test(r5.tagName)) {
            const t5 = r5.textContent.split(h2), s4 = t5.length - 1;
            if (s4 > 0) {
              r5.textContent = i3 ? i3.emptyScript : "";
              for (let i6 = 0; i6 < s4; i6++)
                r5.append(t5[i6], l2()), C.nextNode(), d3.push({ type: 2, index: ++c4 });
              r5.append(t5[s4], l2());
            }
          }
        } else if (8 === r5.nodeType)
          if (r5.data === o3)
            d3.push({ type: 2, index: c4 });
          else {
            let t5 = -1;
            for (; -1 !== (t5 = r5.data.indexOf(h2, t5 + 1)); )
              d3.push({ type: 7, index: c4 }), t5 += h2.length - 1;
          }
        c4++;
      }
    }
    static createElement(t4, i6) {
      const s3 = r3.createElement("template");
      return s3.innerHTML = t4, s3;
    }
  };
  function S2(t4, i6, s3 = t4, e6) {
    if (i6 === T)
      return i6;
    let h3 = void 0 !== e6 ? s3._$Co?.[e6] : s3._$Cl;
    const o5 = c3(i6) ? void 0 : i6._$litDirective$;
    return h3?.constructor !== o5 && (h3?._$AO?.(false), void 0 === o5 ? h3 = void 0 : (h3 = new o5(t4), h3._$AT(t4, s3, e6)), void 0 !== e6 ? (s3._$Co ??= [])[e6] = h3 : s3._$Cl = h3), void 0 !== h3 && (i6 = S2(t4, h3._$AS(t4, i6.values), h3, e6)), i6;
  }
  var M = class {
    constructor(t4, i6) {
      this._$AV = [], this._$AN = void 0, this._$AD = t4, this._$AM = i6;
    }
    get parentNode() {
      return this._$AM.parentNode;
    }
    get _$AU() {
      return this._$AM._$AU;
    }
    u(t4) {
      const { el: { content: i6 }, parts: s3 } = this._$AD, e6 = (t4?.creationScope ?? r3).importNode(i6, true);
      C.currentNode = e6;
      let h3 = C.nextNode(), o5 = 0, n4 = 0, l3 = s3[0];
      for (; void 0 !== l3; ) {
        if (o5 === l3.index) {
          let i7;
          2 === l3.type ? i7 = new R(h3, h3.nextSibling, this, t4) : 1 === l3.type ? i7 = new l3.ctor(h3, l3.name, l3.strings, this, t4) : 6 === l3.type && (i7 = new z(h3, this, t4)), this._$AV.push(i7), l3 = s3[++n4];
        }
        o5 !== l3?.index && (h3 = C.nextNode(), o5++);
      }
      return C.currentNode = r3, e6;
    }
    p(t4) {
      let i6 = 0;
      for (const s3 of this._$AV)
        void 0 !== s3 && (void 0 !== s3.strings ? (s3._$AI(t4, s3, i6), i6 += s3.strings.length - 2) : s3._$AI(t4[i6])), i6++;
    }
  };
  var R = class _R {
    get _$AU() {
      return this._$AM?._$AU ?? this._$Cv;
    }
    constructor(t4, i6, s3, e6) {
      this.type = 2, this._$AH = E, this._$AN = void 0, this._$AA = t4, this._$AB = i6, this._$AM = s3, this.options = e6, this._$Cv = e6?.isConnected ?? true;
    }
    get parentNode() {
      let t4 = this._$AA.parentNode;
      const i6 = this._$AM;
      return void 0 !== i6 && 11 === t4?.nodeType && (t4 = i6.parentNode), t4;
    }
    get startNode() {
      return this._$AA;
    }
    get endNode() {
      return this._$AB;
    }
    _$AI(t4, i6 = this) {
      t4 = S2(this, t4, i6), c3(t4) ? t4 === E || null == t4 || "" === t4 ? (this._$AH !== E && this._$AR(), this._$AH = E) : t4 !== this._$AH && t4 !== T && this._(t4) : void 0 !== t4._$litType$ ? this.$(t4) : void 0 !== t4.nodeType ? this.T(t4) : u2(t4) ? this.k(t4) : this._(t4);
    }
    O(t4) {
      return this._$AA.parentNode.insertBefore(t4, this._$AB);
    }
    T(t4) {
      this._$AH !== t4 && (this._$AR(), this._$AH = this.O(t4));
    }
    _(t4) {
      this._$AH !== E && c3(this._$AH) ? this._$AA.nextSibling.data = t4 : this.T(r3.createTextNode(t4)), this._$AH = t4;
    }
    $(t4) {
      const { values: i6, _$litType$: s3 } = t4, e6 = "number" == typeof s3 ? this._$AC(t4) : (void 0 === s3.el && (s3.el = N.createElement(P(s3.h, s3.h[0]), this.options)), s3);
      if (this._$AH?._$AD === e6)
        this._$AH.p(i6);
      else {
        const t5 = new M(e6, this), s4 = t5.u(this.options);
        t5.p(i6), this.T(s4), this._$AH = t5;
      }
    }
    _$AC(t4) {
      let i6 = A.get(t4.strings);
      return void 0 === i6 && A.set(t4.strings, i6 = new N(t4)), i6;
    }
    k(t4) {
      a2(this._$AH) || (this._$AH = [], this._$AR());
      const i6 = this._$AH;
      let s3, e6 = 0;
      for (const h3 of t4)
        e6 === i6.length ? i6.push(s3 = new _R(this.O(l2()), this.O(l2()), this, this.options)) : s3 = i6[e6], s3._$AI(h3), e6++;
      e6 < i6.length && (this._$AR(s3 && s3._$AB.nextSibling, e6), i6.length = e6);
    }
    _$AR(t4 = this._$AA.nextSibling, i6) {
      for (this._$AP?.(false, true, i6); t4 && t4 !== this._$AB; ) {
        const i7 = t4.nextSibling;
        t4.remove(), t4 = i7;
      }
    }
    setConnected(t4) {
      void 0 === this._$AM && (this._$Cv = t4, this._$AP?.(t4));
    }
  };
  var k = class {
    get tagName() {
      return this.element.tagName;
    }
    get _$AU() {
      return this._$AM._$AU;
    }
    constructor(t4, i6, s3, e6, h3) {
      this.type = 1, this._$AH = E, this._$AN = void 0, this.element = t4, this.name = i6, this._$AM = e6, this.options = h3, s3.length > 2 || "" !== s3[0] || "" !== s3[1] ? (this._$AH = Array(s3.length - 1).fill(new String()), this.strings = s3) : this._$AH = E;
    }
    _$AI(t4, i6 = this, s3, e6) {
      const h3 = this.strings;
      let o5 = false;
      if (void 0 === h3)
        t4 = S2(this, t4, i6, 0), o5 = !c3(t4) || t4 !== this._$AH && t4 !== T, o5 && (this._$AH = t4);
      else {
        const e7 = t4;
        let n4, r5;
        for (t4 = h3[0], n4 = 0; n4 < h3.length - 1; n4++)
          r5 = S2(this, e7[s3 + n4], i6, n4), r5 === T && (r5 = this._$AH[n4]), o5 ||= !c3(r5) || r5 !== this._$AH[n4], r5 === E ? t4 = E : t4 !== E && (t4 += (r5 ?? "") + h3[n4 + 1]), this._$AH[n4] = r5;
      }
      o5 && !e6 && this.j(t4);
    }
    j(t4) {
      t4 === E ? this.element.removeAttribute(this.name) : this.element.setAttribute(this.name, t4 ?? "");
    }
  };
  var H = class extends k {
    constructor() {
      super(...arguments), this.type = 3;
    }
    j(t4) {
      this.element[this.name] = t4 === E ? void 0 : t4;
    }
  };
  var I = class extends k {
    constructor() {
      super(...arguments), this.type = 4;
    }
    j(t4) {
      this.element.toggleAttribute(this.name, !!t4 && t4 !== E);
    }
  };
  var L = class extends k {
    constructor(t4, i6, s3, e6, h3) {
      super(t4, i6, s3, e6, h3), this.type = 5;
    }
    _$AI(t4, i6 = this) {
      if ((t4 = S2(this, t4, i6, 0) ?? E) === T)
        return;
      const s3 = this._$AH, e6 = t4 === E && s3 !== E || t4.capture !== s3.capture || t4.once !== s3.once || t4.passive !== s3.passive, h3 = t4 !== E && (s3 === E || e6);
      e6 && this.element.removeEventListener(this.name, this, s3), h3 && this.element.addEventListener(this.name, this, t4), this._$AH = t4;
    }
    handleEvent(t4) {
      "function" == typeof this._$AH ? this._$AH.call(this.options?.host ?? this.element, t4) : this._$AH.handleEvent(t4);
    }
  };
  var z = class {
    constructor(t4, i6, s3) {
      this.element = t4, this.type = 6, this._$AN = void 0, this._$AM = i6, this.options = s3;
    }
    get _$AU() {
      return this._$AM._$AU;
    }
    _$AI(t4) {
      S2(this, t4);
    }
  };
  var j = t2.litHtmlPolyfillSupport;
  j?.(N, R), (t2.litHtmlVersions ??= []).push("3.2.1");
  var B = (t4, i6, s3) => {
    const e6 = s3?.renderBefore ?? i6;
    let h3 = e6._$litPart$;
    if (void 0 === h3) {
      const t5 = s3?.renderBefore ?? null;
      e6._$litPart$ = h3 = new R(i6.insertBefore(l2(), t5), t5, void 0, s3 ?? {});
    }
    return h3._$AI(t4), h3;
  };

  // node_modules/lit-element/lit-element.js
  var r4 = class extends b {
    constructor() {
      super(...arguments), this.renderOptions = { host: this }, this._$Do = void 0;
    }
    createRenderRoot() {
      const t4 = super.createRenderRoot();
      return this.renderOptions.renderBefore ??= t4.firstChild, t4;
    }
    update(t4) {
      const s3 = this.render();
      this.hasUpdated || (this.renderOptions.isConnected = this.isConnected), super.update(t4), this._$Do = B(s3, this.renderRoot, this.renderOptions);
    }
    connectedCallback() {
      super.connectedCallback(), this._$Do?.setConnected(true);
    }
    disconnectedCallback() {
      super.disconnectedCallback(), this._$Do?.setConnected(false);
    }
    render() {
      return T;
    }
  };
  r4._$litElement$ = true, r4["finalized"] = true, globalThis.litElementHydrateSupport?.({ LitElement: r4 });
  var i4 = globalThis.litElementPolyfillSupport;
  i4?.({ LitElement: r4 });
  (globalThis.litElementVersions ??= []).push("4.1.1");

  // node_modules/lit-html/directive.js
  var t3 = { ATTRIBUTE: 1, CHILD: 2, PROPERTY: 3, BOOLEAN_ATTRIBUTE: 4, EVENT: 5, ELEMENT: 6 };
  var e4 = (t4) => (...e6) => ({ _$litDirective$: t4, values: e6 });
  var i5 = class {
    constructor(t4) {
    }
    get _$AU() {
      return this._$AM._$AU;
    }
    _$AT(t4, e6, i6) {
      this._$Ct = t4, this._$AM = e6, this._$Ci = i6;
    }
    _$AS(t4, e6) {
      return this.update(t4, e6);
    }
    update(t4, e6) {
      return this.render(...e6);
    }
  };

  // node_modules/lit-html/directives/unsafe-html.js
  var e5 = class extends i5 {
    constructor(i6) {
      if (super(i6), this.it = E, i6.type !== t3.CHILD)
        throw Error(this.constructor.directiveName + "() can only be used in child bindings");
    }
    render(r5) {
      if (r5 === E || null == r5)
        return this._t = void 0, this.it = r5;
      if (r5 === T)
        return r5;
      if ("string" != typeof r5)
        throw Error(this.constructor.directiveName + "() called with a non-string value");
      if (r5 === this.it)
        return this._t;
      this.it = r5;
      const s3 = [r5];
      return s3.raw = s3, this._t = { _$litType$: this.constructor.resultType, strings: s3, values: [] };
    }
  };
  e5.directiveName = "unsafeHTML", e5.resultType = 1;
  var o4 = e4(e5);

  // src/message-detail-card.js
  var MessageDetailCard = class extends r4 {
    static properties = {
      messageData: { type: Object },
      isOpen: { type: Boolean },
      activeIndex: { type: Number }
      // Track the active image index
    };
    static styles = i`
  :host {
    display: none;
    position: fixed;
    top: 0;
    left: 0;
    width: 100%;
    height: 100%;
    background-color: rgba(0, 0, 0, 0.5); /* Light backdrop */
    z-index: 9999;
    justify-content: center;
    align-items: center;
    overflow: auto;
  }

  :host([isOpen]) {
    display: flex;
  }

  .modal {
    background-color: #fff;
    width: 90%;
    border-radius: 8px;
    padding: 20px;
    box-shadow: 0 4px 10px rgba(0, 0, 0, 0.3);
    display: flex;
    flex-direction: column;
    align-items: center;
  }

  .header {
    display: flex;
    justify-content: space-between;
    width: 100%;
    margin-bottom: 20px;
  }

  .content {
    width: 100%;
    text-align: left;
  }

  .profile {
    display: flex;
    align-items: center;
    margin-bottom: 20px;
  }

  .profile img {
    width: 50px;
    height: 50px;
    border-radius: 50%;
    margin-right: 15px;
  }

  .carousel {
    position: relative;
    width: 100%;
    margin-bottom: 20px;
  }

  .carousel-inner img {
    width: 100%;
    height: auto;
    max-height: 400px;
    border-radius: 10px;
  }

  .carousel-controls {
    position: absolute;
    top: 50%;
    width: 100%;
    display: flex;
    justify-content: space-between;
    transform: translateY(-50%);
  }

  .carousel-controls button {
    background: none;
    border: none;
    font-size: 24px;
    cursor: pointer;
    color: #333;
  }

  .thumbnails {
    display: flex;
    justify-content: center;
    margin-bottom: 20px;
  }

  .thumbnails img {
    width: 50px;
    height: 50px;
    margin: 0 5px;
    cursor: pointer;
    border: 2px solid transparent;
    border-radius: 5px;
  }

  .thumbnails img.active {
    border-color: #007bff;
  }

  .chat-btn {
    background-color: #007bff;
    color: white;
    padding: 10px 20px;
    border: none;
    border-radius: 5px;
    cursor: pointer;
    font-size: 16px;
  }

  .chat-btn:hover {
    background-color: #0056b3;
  }

  .action-header {
    height: 60px;
    background-color: #f8f9fa;   
  }

  .close-btn {
    position: absolute;
    top: 12px;
    right: 12px;
    cursor: pointer;
    padding: 5px;
    border: 1px solid red;
    border-radius: 50%;
  }

  .close-icon {
    width: 36px;
    height: 36px;
    font-size: 36px;
    color: red;
  }

  .avatar-icon {
    position: absolute;
    top: 12px;
    left: 12px;
    border-radius: 50%;
    border: 1px solid #ccc;
  }

  .avatar-icon img {
    width: 48px;
    height: 48px;
    border-radius: 50%;
  }

  #chatBtn {
    background-color: #007bff;
    color: white;
    padding: 4px;
    border-radius: 5px;
    border: 1px solid #007bff;
    height: 36px;
    width: 100px;
    cursor: pointer;
  }

  #chatBtn:hover {
    background-color: #0056b3;
  }
  
`;
    constructor() {
      super();
      this.isOpen = false;
      this.activeIndex = 0;
      this.messageData = {
        sender_name: "Sender Name",
        message: "Here is some message content.",
        data: [
          { image: "/static/images/image0.png", description: "description 1" },
          { image: "/static/images/image1.png", description: "description 2" },
          { image: "/static/images/image2.png", description: "description 3" }
        ],
        sender_avatar: "/static/images/image0.png"
      };
    }
    render() {
      return x`
      <div class="modal">
        <!-- Header with close button -->

        <div class="action-header">
            <div class="avatar-icon">
              <img src="${this.messageData.sender_avatar}" />       
            </div>
            <div class="close-btn" @click="${this._close}">
              <span class="close-icon">&times;</span>
            </div>                
        </div>

        <div class="header">
          <div class="profile">
            <div>
              <h2>${this.messageData.sender_name}</h2>
              <p>Location: ${this.messageData.location || "Unknown"}</p>
            </div>            
          </div>  
          <button id="chatBtn" @click="${this._startChat}">Chat</button>
                   
        </div>

        <!-- Message Content -->
        <div class="content">
          <p>${o4(this.messageData.message)}</p>
        </div>

        <!-- Carousel Section -->
        <div class="carousel">
        <div class="carousel-inner">
            ${this.renderMedia(
        this.messageData.data[this.activeIndex].image,
        this.messageData.data[this.activeIndex].image_id
      )}
            <p>${this.messageData.data[this.activeIndex].description}</p>
        </div>
        <div class="carousel-controls">
            <button @click="${this.prevImage}">&#10094;</button>
            <button @click="${this.nextImage}">&#10095;</button>
        </div>
    </div>

        <!-- Thumbnails -->
        <div class="thumbnails">
          ${this.messageData.data.map(
        (item, index) => x`
                  <div 
                      class="thumbnail ${index === this.activeIndex ? "active" : ""}" 
                      @click="${() => this.goToImage(index)}"
                  >
                      ${this.renderMedia(item.image, item.image_id)}
                  </div>
              `
      )}
      </div>

        <!-- Chat Button -->
        <button class="chat-btn" @click="${this._startChat}">Chat</button>
    </div>
    `;
    }
    renderMedia(image, image_id) {
      let src;
      if (image) {
        src = `${image}`;
      } else if (image_id) {
        src = `/get_media_data/${image_id}`;
      } else {
        src = "/static/images/default-placeholder.png";
      }
      return x`<img src="${src}" alt="Media Image" />`;
    }
    // Navigate to the previous image
    prevImage() {
      this.activeIndex = (this.activeIndex - 1 + this.messageData.data.length) % this.messageData.data.length;
    }
    // Navigate to the next image
    nextImage() {
      this.activeIndex = (this.activeIndex + 1) % this.messageData.data.length;
    }
    // Jump to a specific image
    goToImage(index) {
      this.activeIndex = index;
    }
    // Start the chat
    _startChat() {
      console.log("Chat started");
      this.dispatchEvent(new CustomEvent("start-chat", { detail: this.messageData }));
      this._close;
    }
    // Close the modal
    _close() {
      this.isOpen = false;
      this.style.display = "none";
    }
    // Open the modal
    open() {
      this.isOpen = true;
      this.style.display = "block";
    }
  };
  customElements.define("message-detail-card", MessageDetailCard);
})();
/*! Bundled license information:

@lit/reactive-element/css-tag.js:
  (**
   * @license
   * Copyright 2019 Google LLC
   * SPDX-License-Identifier: BSD-3-Clause
   *)

@lit/reactive-element/reactive-element.js:
  (**
   * @license
   * Copyright 2017 Google LLC
   * SPDX-License-Identifier: BSD-3-Clause
   *)

lit-html/lit-html.js:
  (**
   * @license
   * Copyright 2017 Google LLC
   * SPDX-License-Identifier: BSD-3-Clause
   *)

lit-element/lit-element.js:
  (**
   * @license
   * Copyright 2017 Google LLC
   * SPDX-License-Identifier: BSD-3-Clause
   *)

lit-html/is-server.js:
  (**
   * @license
   * Copyright 2022 Google LLC
   * SPDX-License-Identifier: BSD-3-Clause
   *)

lit-html/directive.js:
  (**
   * @license
   * Copyright 2017 Google LLC
   * SPDX-License-Identifier: BSD-3-Clause
   *)

lit-html/directives/unsafe-html.js:
  (**
   * @license
   * Copyright 2017 Google LLC
   * SPDX-License-Identifier: BSD-3-Clause
   *)
*/
