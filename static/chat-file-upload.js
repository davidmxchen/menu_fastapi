(() => {
  // node_modules/@lit/reactive-element/css-tag.js
  var t = globalThis;
  var e = t.ShadowRoot && (void 0 === t.ShadyCSS || t.ShadyCSS.nativeShadow) && "adoptedStyleSheets" in Document.prototype && "replace" in CSSStyleSheet.prototype;
  var s = Symbol();
  var o = /* @__PURE__ */ new WeakMap();
  var n = class {
    constructor(t4, e5, o5) {
      if (this._$cssResult$ = true, o5 !== s)
        throw Error("CSSResult is not constructable. Use `unsafeCSS` or `css` instead.");
      this.cssText = t4, this.t = e5;
    }
    get styleSheet() {
      let t4 = this.o;
      const s4 = this.t;
      if (e && void 0 === t4) {
        const e5 = void 0 !== s4 && 1 === s4.length;
        e5 && (t4 = o.get(s4)), void 0 === t4 && ((this.o = t4 = new CSSStyleSheet()).replaceSync(this.cssText), e5 && o.set(s4, t4));
      }
      return t4;
    }
    toString() {
      return this.cssText;
    }
  };
  var r = (t4) => new n("string" == typeof t4 ? t4 : t4 + "", void 0, s);
  var i = (t4, ...e5) => {
    const o5 = 1 === t4.length ? t4[0] : e5.reduce((e6, s4, o6) => e6 + ((t5) => {
      if (true === t5._$cssResult$)
        return t5.cssText;
      if ("number" == typeof t5)
        return t5;
      throw Error("Value passed to 'css' function must be a 'css' function result: " + t5 + ". Use 'unsafeCSS' to pass non-literal values, but take care to ensure page security.");
    })(s4) + t4[o6 + 1], t4[0]);
    return new n(o5, t4, s);
  };
  var S = (s4, o5) => {
    if (e)
      s4.adoptedStyleSheets = o5.map((t4) => t4 instanceof CSSStyleSheet ? t4 : t4.styleSheet);
    else
      for (const e5 of o5) {
        const o6 = document.createElement("style"), n4 = t.litNonce;
        void 0 !== n4 && o6.setAttribute("nonce", n4), o6.textContent = e5.cssText, s4.appendChild(o6);
      }
  };
  var c = e ? (t4) => t4 : (t4) => t4 instanceof CSSStyleSheet ? ((t5) => {
    let e5 = "";
    for (const s4 of t5.cssRules)
      e5 += s4.cssText;
    return r(e5);
  })(t4) : t4;

  // node_modules/@lit/reactive-element/reactive-element.js
  var { is: i2, defineProperty: e2, getOwnPropertyDescriptor: r2, getOwnPropertyNames: h, getOwnPropertySymbols: o2, getPrototypeOf: n2 } = Object;
  var a = globalThis;
  var c2 = a.trustedTypes;
  var l = c2 ? c2.emptyScript : "";
  var p = a.reactiveElementPolyfillSupport;
  var d = (t4, s4) => t4;
  var u = { toAttribute(t4, s4) {
    switch (s4) {
      case Boolean:
        t4 = t4 ? l : null;
        break;
      case Object:
      case Array:
        t4 = null == t4 ? t4 : JSON.stringify(t4);
    }
    return t4;
  }, fromAttribute(t4, s4) {
    let i6 = t4;
    switch (s4) {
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
  var f = (t4, s4) => !i2(t4, s4);
  var y = { attribute: true, type: String, converter: u, reflect: false, hasChanged: f };
  Symbol.metadata ??= Symbol("metadata"), a.litPropertyMetadata ??= /* @__PURE__ */ new WeakMap();
  var b = class extends HTMLElement {
    static addInitializer(t4) {
      this._$Ei(), (this.l ??= []).push(t4);
    }
    static get observedAttributes() {
      return this.finalize(), this._$Eh && [...this._$Eh.keys()];
    }
    static createProperty(t4, s4 = y) {
      if (s4.state && (s4.attribute = false), this._$Ei(), this.elementProperties.set(t4, s4), !s4.noAccessor) {
        const i6 = Symbol(), r6 = this.getPropertyDescriptor(t4, i6, s4);
        void 0 !== r6 && e2(this.prototype, t4, r6);
      }
    }
    static getPropertyDescriptor(t4, s4, i6) {
      const { get: e5, set: h3 } = r2(this.prototype, t4) ?? { get() {
        return this[s4];
      }, set(t5) {
        this[s4] = t5;
      } };
      return { get() {
        return e5?.call(this);
      }, set(s5) {
        const r6 = e5?.call(this);
        h3.call(this, s5), this.requestUpdate(t4, r6, i6);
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
        const t5 = this.properties, s4 = [...h(t5), ...o2(t5)];
        for (const i6 of s4)
          this.createProperty(i6, t5[i6]);
      }
      const t4 = this[Symbol.metadata];
      if (null !== t4) {
        const s4 = litPropertyMetadata.get(t4);
        if (void 0 !== s4)
          for (const [t5, i6] of s4)
            this.elementProperties.set(t5, i6);
      }
      this._$Eh = /* @__PURE__ */ new Map();
      for (const [t5, s4] of this.elementProperties) {
        const i6 = this._$Eu(t5, s4);
        void 0 !== i6 && this._$Eh.set(i6, t5);
      }
      this.elementStyles = this.finalizeStyles(this.styles);
    }
    static finalizeStyles(s4) {
      const i6 = [];
      if (Array.isArray(s4)) {
        const e5 = new Set(s4.flat(1 / 0).reverse());
        for (const s5 of e5)
          i6.unshift(c(s5));
      } else
        void 0 !== s4 && i6.push(c(s4));
      return i6;
    }
    static _$Eu(t4, s4) {
      const i6 = s4.attribute;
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
      const t4 = /* @__PURE__ */ new Map(), s4 = this.constructor.elementProperties;
      for (const i6 of s4.keys())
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
    attributeChangedCallback(t4, s4, i6) {
      this._$AK(t4, i6);
    }
    _$EC(t4, s4) {
      const i6 = this.constructor.elementProperties.get(t4), e5 = this.constructor._$Eu(t4, i6);
      if (void 0 !== e5 && true === i6.reflect) {
        const r6 = (void 0 !== i6.converter?.toAttribute ? i6.converter : u).toAttribute(s4, i6.type);
        this._$Em = t4, null == r6 ? this.removeAttribute(e5) : this.setAttribute(e5, r6), this._$Em = null;
      }
    }
    _$AK(t4, s4) {
      const i6 = this.constructor, e5 = i6._$Eh.get(t4);
      if (void 0 !== e5 && this._$Em !== e5) {
        const t5 = i6.getPropertyOptions(e5), r6 = "function" == typeof t5.converter ? { fromAttribute: t5.converter } : void 0 !== t5.converter?.fromAttribute ? t5.converter : u;
        this._$Em = e5, this[e5] = r6.fromAttribute(s4, t5.type), this._$Em = null;
      }
    }
    requestUpdate(t4, s4, i6) {
      if (void 0 !== t4) {
        if (i6 ??= this.constructor.getPropertyOptions(t4), !(i6.hasChanged ?? f)(this[t4], s4))
          return;
        this.P(t4, s4, i6);
      }
      false === this.isUpdatePending && (this._$ES = this._$ET());
    }
    P(t4, s4, i6) {
      this._$AL.has(t4) || this._$AL.set(t4, s4), true === i6.reflect && this._$Em !== t4 && (this._$Ej ??= /* @__PURE__ */ new Set()).add(t4);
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
          for (const [t6, s5] of this._$Ep)
            this[t6] = s5;
          this._$Ep = void 0;
        }
        const t5 = this.constructor.elementProperties;
        if (t5.size > 0)
          for (const [s5, i6] of t5)
            true !== i6.wrapped || this._$AL.has(s5) || void 0 === this[s5] || this.P(s5, this[s5], i6);
      }
      let t4 = false;
      const s4 = this._$AL;
      try {
        t4 = this.shouldUpdate(s4), t4 ? (this.willUpdate(s4), this._$EO?.forEach((t5) => t5.hostUpdate?.()), this.update(s4)) : this._$EU();
      } catch (s5) {
        throw t4 = false, this._$EU(), s5;
      }
      t4 && this._$AE(s4);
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
  var y2 = (t4) => (i6, ...s4) => ({ _$litType$: t4, strings: i6, values: s4 });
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
    const s4 = t4.length - 1, o5 = [];
    let r6, l4 = 2 === i6 ? "<svg>" : 3 === i6 ? "<math>" : "", c5 = f2;
    for (let i7 = 0; i7 < s4; i7++) {
      const s5 = t4[i7];
      let a4, u3, d3 = -1, y3 = 0;
      for (; y3 < s5.length && (c5.lastIndex = y3, u3 = c5.exec(s5), null !== u3); )
        y3 = c5.lastIndex, c5 === f2 ? "!--" === u3[1] ? c5 = v : void 0 !== u3[1] ? c5 = _ : void 0 !== u3[2] ? ($.test(u3[2]) && (r6 = RegExp("</" + u3[2], "g")), c5 = m) : void 0 !== u3[3] && (c5 = m) : c5 === m ? ">" === u3[0] ? (c5 = r6 ?? f2, d3 = -1) : void 0 === u3[1] ? d3 = -2 : (d3 = c5.lastIndex - u3[2].length, a4 = u3[1], c5 = void 0 === u3[3] ? m : '"' === u3[3] ? g : p2) : c5 === g || c5 === p2 ? c5 = m : c5 === v || c5 === _ ? c5 = f2 : (c5 = m, r6 = void 0);
      const x2 = c5 === m && t4[i7 + 1].startsWith("/>") ? " " : "";
      l4 += c5 === f2 ? s5 + n3 : d3 >= 0 ? (o5.push(a4), s5.slice(0, d3) + e3 + s5.slice(d3) + h2 + x2) : s5 + h2 + (-2 === d3 ? i7 : x2);
    }
    return [P(t4, l4 + (t4[s4] || "<?>") + (2 === i6 ? "</svg>" : 3 === i6 ? "</math>" : "")), o5];
  };
  var N = class _N {
    constructor({ strings: t4, _$litType$: s4 }, n4) {
      let r6;
      this.parts = [];
      let c5 = 0, a4 = 0;
      const u3 = t4.length - 1, d3 = this.parts, [f4, v2] = V(t4, s4);
      if (this.el = _N.createElement(f4, n4), C.currentNode = this.el.content, 2 === s4 || 3 === s4) {
        const t5 = this.el.content.firstChild;
        t5.replaceWith(...t5.childNodes);
      }
      for (; null !== (r6 = C.nextNode()) && d3.length < u3; ) {
        if (1 === r6.nodeType) {
          if (r6.hasAttributes())
            for (const t5 of r6.getAttributeNames())
              if (t5.endsWith(e3)) {
                const i6 = v2[a4++], s5 = r6.getAttribute(t5).split(h2), e5 = /([.?@])?(.*)/.exec(i6);
                d3.push({ type: 1, index: c5, name: e5[2], strings: s5, ctor: "." === e5[1] ? H : "?" === e5[1] ? I : "@" === e5[1] ? L : k }), r6.removeAttribute(t5);
              } else
                t5.startsWith(h2) && (d3.push({ type: 6, index: c5 }), r6.removeAttribute(t5));
          if ($.test(r6.tagName)) {
            const t5 = r6.textContent.split(h2), s5 = t5.length - 1;
            if (s5 > 0) {
              r6.textContent = i3 ? i3.emptyScript : "";
              for (let i6 = 0; i6 < s5; i6++)
                r6.append(t5[i6], l2()), C.nextNode(), d3.push({ type: 2, index: ++c5 });
              r6.append(t5[s5], l2());
            }
          }
        } else if (8 === r6.nodeType)
          if (r6.data === o3)
            d3.push({ type: 2, index: c5 });
          else {
            let t5 = -1;
            for (; -1 !== (t5 = r6.data.indexOf(h2, t5 + 1)); )
              d3.push({ type: 7, index: c5 }), t5 += h2.length - 1;
          }
        c5++;
      }
    }
    static createElement(t4, i6) {
      const s4 = r3.createElement("template");
      return s4.innerHTML = t4, s4;
    }
  };
  function S2(t4, i6, s4 = t4, e5) {
    if (i6 === T)
      return i6;
    let h3 = void 0 !== e5 ? s4._$Co?.[e5] : s4._$Cl;
    const o5 = c3(i6) ? void 0 : i6._$litDirective$;
    return h3?.constructor !== o5 && (h3?._$AO?.(false), void 0 === o5 ? h3 = void 0 : (h3 = new o5(t4), h3._$AT(t4, s4, e5)), void 0 !== e5 ? (s4._$Co ??= [])[e5] = h3 : s4._$Cl = h3), void 0 !== h3 && (i6 = S2(t4, h3._$AS(t4, i6.values), h3, e5)), i6;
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
      const { el: { content: i6 }, parts: s4 } = this._$AD, e5 = (t4?.creationScope ?? r3).importNode(i6, true);
      C.currentNode = e5;
      let h3 = C.nextNode(), o5 = 0, n4 = 0, l4 = s4[0];
      for (; void 0 !== l4; ) {
        if (o5 === l4.index) {
          let i7;
          2 === l4.type ? i7 = new R(h3, h3.nextSibling, this, t4) : 1 === l4.type ? i7 = new l4.ctor(h3, l4.name, l4.strings, this, t4) : 6 === l4.type && (i7 = new z(h3, this, t4)), this._$AV.push(i7), l4 = s4[++n4];
        }
        o5 !== l4?.index && (h3 = C.nextNode(), o5++);
      }
      return C.currentNode = r3, e5;
    }
    p(t4) {
      let i6 = 0;
      for (const s4 of this._$AV)
        void 0 !== s4 && (void 0 !== s4.strings ? (s4._$AI(t4, s4, i6), i6 += s4.strings.length - 2) : s4._$AI(t4[i6])), i6++;
    }
  };
  var R = class _R {
    get _$AU() {
      return this._$AM?._$AU ?? this._$Cv;
    }
    constructor(t4, i6, s4, e5) {
      this.type = 2, this._$AH = E, this._$AN = void 0, this._$AA = t4, this._$AB = i6, this._$AM = s4, this.options = e5, this._$Cv = e5?.isConnected ?? true;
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
      const { values: i6, _$litType$: s4 } = t4, e5 = "number" == typeof s4 ? this._$AC(t4) : (void 0 === s4.el && (s4.el = N.createElement(P(s4.h, s4.h[0]), this.options)), s4);
      if (this._$AH?._$AD === e5)
        this._$AH.p(i6);
      else {
        const t5 = new M(e5, this), s5 = t5.u(this.options);
        t5.p(i6), this.T(s5), this._$AH = t5;
      }
    }
    _$AC(t4) {
      let i6 = A.get(t4.strings);
      return void 0 === i6 && A.set(t4.strings, i6 = new N(t4)), i6;
    }
    k(t4) {
      a2(this._$AH) || (this._$AH = [], this._$AR());
      const i6 = this._$AH;
      let s4, e5 = 0;
      for (const h3 of t4)
        e5 === i6.length ? i6.push(s4 = new _R(this.O(l2()), this.O(l2()), this, this.options)) : s4 = i6[e5], s4._$AI(h3), e5++;
      e5 < i6.length && (this._$AR(s4 && s4._$AB.nextSibling, e5), i6.length = e5);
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
    constructor(t4, i6, s4, e5, h3) {
      this.type = 1, this._$AH = E, this._$AN = void 0, this.element = t4, this.name = i6, this._$AM = e5, this.options = h3, s4.length > 2 || "" !== s4[0] || "" !== s4[1] ? (this._$AH = Array(s4.length - 1).fill(new String()), this.strings = s4) : this._$AH = E;
    }
    _$AI(t4, i6 = this, s4, e5) {
      const h3 = this.strings;
      let o5 = false;
      if (void 0 === h3)
        t4 = S2(this, t4, i6, 0), o5 = !c3(t4) || t4 !== this._$AH && t4 !== T, o5 && (this._$AH = t4);
      else {
        const e6 = t4;
        let n4, r6;
        for (t4 = h3[0], n4 = 0; n4 < h3.length - 1; n4++)
          r6 = S2(this, e6[s4 + n4], i6, n4), r6 === T && (r6 = this._$AH[n4]), o5 ||= !c3(r6) || r6 !== this._$AH[n4], r6 === E ? t4 = E : t4 !== E && (t4 += (r6 ?? "") + h3[n4 + 1]), this._$AH[n4] = r6;
      }
      o5 && !e5 && this.j(t4);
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
    constructor(t4, i6, s4, e5, h3) {
      super(t4, i6, s4, e5, h3), this.type = 5;
    }
    _$AI(t4, i6 = this) {
      if ((t4 = S2(this, t4, i6, 0) ?? E) === T)
        return;
      const s4 = this._$AH, e5 = t4 === E && s4 !== E || t4.capture !== s4.capture || t4.once !== s4.once || t4.passive !== s4.passive, h3 = t4 !== E && (s4 === E || e5);
      e5 && this.element.removeEventListener(this.name, this, s4), h3 && this.element.addEventListener(this.name, this, t4), this._$AH = t4;
    }
    handleEvent(t4) {
      "function" == typeof this._$AH ? this._$AH.call(this.options?.host ?? this.element, t4) : this._$AH.handleEvent(t4);
    }
  };
  var z = class {
    constructor(t4, i6, s4) {
      this.element = t4, this.type = 6, this._$AN = void 0, this._$AM = i6, this.options = s4;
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
  var B = (t4, i6, s4) => {
    const e5 = s4?.renderBefore ?? i6;
    let h3 = e5._$litPart$;
    if (void 0 === h3) {
      const t5 = s4?.renderBefore ?? null;
      e5._$litPart$ = h3 = new R(i6.insertBefore(l2(), t5), t5, void 0, s4 ?? {});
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
      const s4 = this.render();
      this.hasUpdated || (this.renderOptions.isConnected = this.isConnected), super.update(t4), this._$Do = B(s4, this.renderRoot, this.renderOptions);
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

  // node_modules/browser-image-compression/dist/browser-image-compression.mjs
  function _mergeNamespaces(e5, t4) {
    return t4.forEach(function(t5) {
      t5 && "string" != typeof t5 && !Array.isArray(t5) && Object.keys(t5).forEach(function(r6) {
        if ("default" !== r6 && !(r6 in e5)) {
          var i6 = Object.getOwnPropertyDescriptor(t5, r6);
          Object.defineProperty(e5, r6, i6.get ? i6 : { enumerable: true, get: function() {
            return t5[r6];
          } });
        }
      });
    }), Object.freeze(e5);
  }
  function copyExifWithoutOrientation(e5, t4) {
    return new Promise(function(r6, i6) {
      let o5;
      return getApp1Segment(e5).then(function(e6) {
        try {
          return o5 = e6, r6(new Blob([t4.slice(0, 2), o5, t4.slice(2)], { type: "image/jpeg" }));
        } catch (e7) {
          return i6(e7);
        }
      }, i6);
    });
  }
  var getApp1Segment = (e5) => new Promise((t4, r6) => {
    const i6 = new FileReader();
    i6.addEventListener("load", ({ target: { result: e6 } }) => {
      const i7 = new DataView(e6);
      let o5 = 0;
      if (65496 !== i7.getUint16(o5))
        return r6("not a valid JPEG");
      for (o5 += 2; ; ) {
        const a4 = i7.getUint16(o5);
        if (65498 === a4)
          break;
        const s4 = i7.getUint16(o5 + 2);
        if (65505 === a4 && 1165519206 === i7.getUint32(o5 + 4)) {
          const a5 = o5 + 10;
          let f4;
          switch (i7.getUint16(a5)) {
            case 18761:
              f4 = true;
              break;
            case 19789:
              f4 = false;
              break;
            default:
              return r6("TIFF header contains invalid endian");
          }
          if (42 !== i7.getUint16(a5 + 2, f4))
            return r6("TIFF header contains invalid version");
          const l4 = i7.getUint32(a5 + 4, f4), c5 = a5 + l4 + 2 + 12 * i7.getUint16(a5 + l4, f4);
          for (let e7 = a5 + l4 + 2; e7 < c5; e7 += 12) {
            if (274 == i7.getUint16(e7, f4)) {
              if (3 !== i7.getUint16(e7 + 2, f4))
                return r6("Orientation data type is invalid");
              if (1 !== i7.getUint32(e7 + 4, f4))
                return r6("Orientation data count is invalid");
              i7.setUint16(e7 + 8, 1, f4);
              break;
            }
          }
          return t4(e6.slice(o5, o5 + 2 + s4));
        }
        o5 += 2 + s4;
      }
      return t4(new Blob());
    }), i6.readAsArrayBuffer(e5);
  });
  var e4 = {};
  var t3 = { get exports() {
    return e4;
  }, set exports(t4) {
    e4 = t4;
  } };
  !function(e5) {
    var r6, i6, UZIP2 = {};
    t3.exports = UZIP2, UZIP2.parse = function(e6, t4) {
      for (var r7 = UZIP2.bin.readUshort, i7 = UZIP2.bin.readUint, o5 = 0, a4 = {}, s4 = new Uint8Array(e6), f4 = s4.length - 4; 101010256 != i7(s4, f4); )
        f4--;
      o5 = f4;
      o5 += 4;
      var l4 = r7(s4, o5 += 4);
      r7(s4, o5 += 2);
      var c5 = i7(s4, o5 += 2), u3 = i7(s4, o5 += 4);
      o5 += 4, o5 = u3;
      for (var h3 = 0; h3 < l4; h3++) {
        i7(s4, o5), o5 += 4, o5 += 4, o5 += 4, i7(s4, o5 += 4);
        c5 = i7(s4, o5 += 4);
        var d3 = i7(s4, o5 += 4), A2 = r7(s4, o5 += 4), g2 = r7(s4, o5 + 2), p3 = r7(s4, o5 + 4);
        o5 += 6;
        var m2 = i7(s4, o5 += 8);
        o5 += 4, o5 += A2 + g2 + p3, UZIP2._readLocal(s4, m2, a4, c5, d3, t4);
      }
      return a4;
    }, UZIP2._readLocal = function(e6, t4, r7, i7, o5, a4) {
      var s4 = UZIP2.bin.readUshort, f4 = UZIP2.bin.readUint;
      f4(e6, t4), s4(e6, t4 += 4), s4(e6, t4 += 2);
      var l4 = s4(e6, t4 += 2);
      f4(e6, t4 += 2), f4(e6, t4 += 4), t4 += 4;
      var c5 = s4(e6, t4 += 8), u3 = s4(e6, t4 += 2);
      t4 += 2;
      var h3 = UZIP2.bin.readUTF8(e6, t4, c5);
      if (t4 += c5, t4 += u3, a4)
        r7[h3] = { size: o5, csize: i7 };
      else {
        var d3 = new Uint8Array(e6.buffer, t4);
        if (0 == l4)
          r7[h3] = new Uint8Array(d3.buffer.slice(t4, t4 + i7));
        else {
          if (8 != l4)
            throw "unknown compression method: " + l4;
          var A2 = new Uint8Array(o5);
          UZIP2.inflateRaw(d3, A2), r7[h3] = A2;
        }
      }
    }, UZIP2.inflateRaw = function(e6, t4) {
      return UZIP2.F.inflate(e6, t4);
    }, UZIP2.inflate = function(e6, t4) {
      return e6[0], e6[1], UZIP2.inflateRaw(new Uint8Array(e6.buffer, e6.byteOffset + 2, e6.length - 6), t4);
    }, UZIP2.deflate = function(e6, t4) {
      null == t4 && (t4 = { level: 6 });
      var r7 = 0, i7 = new Uint8Array(50 + Math.floor(1.1 * e6.length));
      i7[r7] = 120, i7[r7 + 1] = 156, r7 += 2, r7 = UZIP2.F.deflateRaw(e6, i7, r7, t4.level);
      var o5 = UZIP2.adler(e6, 0, e6.length);
      return i7[r7 + 0] = o5 >>> 24 & 255, i7[r7 + 1] = o5 >>> 16 & 255, i7[r7 + 2] = o5 >>> 8 & 255, i7[r7 + 3] = o5 >>> 0 & 255, new Uint8Array(i7.buffer, 0, r7 + 4);
    }, UZIP2.deflateRaw = function(e6, t4) {
      null == t4 && (t4 = { level: 6 });
      var r7 = new Uint8Array(50 + Math.floor(1.1 * e6.length)), i7 = UZIP2.F.deflateRaw(e6, r7, i7, t4.level);
      return new Uint8Array(r7.buffer, 0, i7);
    }, UZIP2.encode = function(e6, t4) {
      null == t4 && (t4 = false);
      var r7 = 0, i7 = UZIP2.bin.writeUint, o5 = UZIP2.bin.writeUshort, a4 = {};
      for (var s4 in e6) {
        var f4 = !UZIP2._noNeed(s4) && !t4, l4 = e6[s4], c5 = UZIP2.crc.crc(l4, 0, l4.length);
        a4[s4] = { cpr: f4, usize: l4.length, crc: c5, file: f4 ? UZIP2.deflateRaw(l4) : l4 };
      }
      for (var s4 in a4)
        r7 += a4[s4].file.length + 30 + 46 + 2 * UZIP2.bin.sizeUTF8(s4);
      r7 += 22;
      var u3 = new Uint8Array(r7), h3 = 0, d3 = [];
      for (var s4 in a4) {
        var A2 = a4[s4];
        d3.push(h3), h3 = UZIP2._writeHeader(u3, h3, s4, A2, 0);
      }
      var g2 = 0, p3 = h3;
      for (var s4 in a4) {
        A2 = a4[s4];
        d3.push(h3), h3 = UZIP2._writeHeader(u3, h3, s4, A2, 1, d3[g2++]);
      }
      var m2 = h3 - p3;
      return i7(u3, h3, 101010256), h3 += 4, o5(u3, h3 += 4, g2), o5(u3, h3 += 2, g2), i7(u3, h3 += 2, m2), i7(u3, h3 += 4, p3), h3 += 4, h3 += 2, u3.buffer;
    }, UZIP2._noNeed = function(e6) {
      var t4 = e6.split(".").pop().toLowerCase();
      return -1 != "png,jpg,jpeg,zip".indexOf(t4);
    }, UZIP2._writeHeader = function(e6, t4, r7, i7, o5, a4) {
      var s4 = UZIP2.bin.writeUint, f4 = UZIP2.bin.writeUshort, l4 = i7.file;
      return s4(e6, t4, 0 == o5 ? 67324752 : 33639248), t4 += 4, 1 == o5 && (t4 += 2), f4(e6, t4, 20), f4(e6, t4 += 2, 0), f4(e6, t4 += 2, i7.cpr ? 8 : 0), s4(e6, t4 += 2, 0), s4(e6, t4 += 4, i7.crc), s4(e6, t4 += 4, l4.length), s4(e6, t4 += 4, i7.usize), f4(e6, t4 += 4, UZIP2.bin.sizeUTF8(r7)), f4(e6, t4 += 2, 0), t4 += 2, 1 == o5 && (t4 += 2, t4 += 2, s4(e6, t4 += 6, a4), t4 += 4), t4 += UZIP2.bin.writeUTF8(e6, t4, r7), 0 == o5 && (e6.set(l4, t4), t4 += l4.length), t4;
    }, UZIP2.crc = { table: function() {
      for (var e6 = new Uint32Array(256), t4 = 0; t4 < 256; t4++) {
        for (var r7 = t4, i7 = 0; i7 < 8; i7++)
          1 & r7 ? r7 = 3988292384 ^ r7 >>> 1 : r7 >>>= 1;
        e6[t4] = r7;
      }
      return e6;
    }(), update: function(e6, t4, r7, i7) {
      for (var o5 = 0; o5 < i7; o5++)
        e6 = UZIP2.crc.table[255 & (e6 ^ t4[r7 + o5])] ^ e6 >>> 8;
      return e6;
    }, crc: function(e6, t4, r7) {
      return 4294967295 ^ UZIP2.crc.update(4294967295, e6, t4, r7);
    } }, UZIP2.adler = function(e6, t4, r7) {
      for (var i7 = 1, o5 = 0, a4 = t4, s4 = t4 + r7; a4 < s4; ) {
        for (var f4 = Math.min(a4 + 5552, s4); a4 < f4; )
          o5 += i7 += e6[a4++];
        i7 %= 65521, o5 %= 65521;
      }
      return o5 << 16 | i7;
    }, UZIP2.bin = { readUshort: function(e6, t4) {
      return e6[t4] | e6[t4 + 1] << 8;
    }, writeUshort: function(e6, t4, r7) {
      e6[t4] = 255 & r7, e6[t4 + 1] = r7 >> 8 & 255;
    }, readUint: function(e6, t4) {
      return 16777216 * e6[t4 + 3] + (e6[t4 + 2] << 16 | e6[t4 + 1] << 8 | e6[t4]);
    }, writeUint: function(e6, t4, r7) {
      e6[t4] = 255 & r7, e6[t4 + 1] = r7 >> 8 & 255, e6[t4 + 2] = r7 >> 16 & 255, e6[t4 + 3] = r7 >> 24 & 255;
    }, readASCII: function(e6, t4, r7) {
      for (var i7 = "", o5 = 0; o5 < r7; o5++)
        i7 += String.fromCharCode(e6[t4 + o5]);
      return i7;
    }, writeASCII: function(e6, t4, r7) {
      for (var i7 = 0; i7 < r7.length; i7++)
        e6[t4 + i7] = r7.charCodeAt(i7);
    }, pad: function(e6) {
      return e6.length < 2 ? "0" + e6 : e6;
    }, readUTF8: function(e6, t4, r7) {
      for (var i7, o5 = "", a4 = 0; a4 < r7; a4++)
        o5 += "%" + UZIP2.bin.pad(e6[t4 + a4].toString(16));
      try {
        i7 = decodeURIComponent(o5);
      } catch (i8) {
        return UZIP2.bin.readASCII(e6, t4, r7);
      }
      return i7;
    }, writeUTF8: function(e6, t4, r7) {
      for (var i7 = r7.length, o5 = 0, a4 = 0; a4 < i7; a4++) {
        var s4 = r7.charCodeAt(a4);
        if (0 == (4294967168 & s4))
          e6[t4 + o5] = s4, o5++;
        else if (0 == (4294965248 & s4))
          e6[t4 + o5] = 192 | s4 >> 6, e6[t4 + o5 + 1] = 128 | s4 >> 0 & 63, o5 += 2;
        else if (0 == (4294901760 & s4))
          e6[t4 + o5] = 224 | s4 >> 12, e6[t4 + o5 + 1] = 128 | s4 >> 6 & 63, e6[t4 + o5 + 2] = 128 | s4 >> 0 & 63, o5 += 3;
        else {
          if (0 != (4292870144 & s4))
            throw "e";
          e6[t4 + o5] = 240 | s4 >> 18, e6[t4 + o5 + 1] = 128 | s4 >> 12 & 63, e6[t4 + o5 + 2] = 128 | s4 >> 6 & 63, e6[t4 + o5 + 3] = 128 | s4 >> 0 & 63, o5 += 4;
        }
      }
      return o5;
    }, sizeUTF8: function(e6) {
      for (var t4 = e6.length, r7 = 0, i7 = 0; i7 < t4; i7++) {
        var o5 = e6.charCodeAt(i7);
        if (0 == (4294967168 & o5))
          r7++;
        else if (0 == (4294965248 & o5))
          r7 += 2;
        else if (0 == (4294901760 & o5))
          r7 += 3;
        else {
          if (0 != (4292870144 & o5))
            throw "e";
          r7 += 4;
        }
      }
      return r7;
    } }, UZIP2.F = {}, UZIP2.F.deflateRaw = function(e6, t4, r7, i7) {
      var o5 = [[0, 0, 0, 0, 0], [4, 4, 8, 4, 0], [4, 5, 16, 8, 0], [4, 6, 16, 16, 0], [4, 10, 16, 32, 0], [8, 16, 32, 32, 0], [8, 16, 128, 128, 0], [8, 32, 128, 256, 0], [32, 128, 258, 1024, 1], [32, 258, 258, 4096, 1]][i7], a4 = UZIP2.F.U, s4 = UZIP2.F._goodIndex;
      UZIP2.F._hash;
      var f4 = UZIP2.F._putsE, l4 = 0, c5 = r7 << 3, u3 = 0, h3 = e6.length;
      if (0 == i7) {
        for (; l4 < h3; ) {
          f4(t4, c5, l4 + (_2 = Math.min(65535, h3 - l4)) == h3 ? 1 : 0), c5 = UZIP2.F._copyExact(e6, l4, _2, t4, c5 + 8), l4 += _2;
        }
        return c5 >>> 3;
      }
      var d3 = a4.lits, A2 = a4.strt, g2 = a4.prev, p3 = 0, m2 = 0, w2 = 0, v2 = 0, b3 = 0, y3 = 0;
      for (h3 > 2 && (A2[y3 = UZIP2.F._hash(e6, 0)] = 0), l4 = 0; l4 < h3; l4++) {
        if (b3 = y3, l4 + 1 < h3 - 2) {
          y3 = UZIP2.F._hash(e6, l4 + 1);
          var E2 = l4 + 1 & 32767;
          g2[E2] = A2[y3], A2[y3] = E2;
        }
        if (u3 <= l4) {
          (p3 > 14e3 || m2 > 26697) && h3 - l4 > 100 && (u3 < l4 && (d3[p3] = l4 - u3, p3 += 2, u3 = l4), c5 = UZIP2.F._writeBlock(l4 == h3 - 1 || u3 == h3 ? 1 : 0, d3, p3, v2, e6, w2, l4 - w2, t4, c5), p3 = m2 = v2 = 0, w2 = l4);
          var F = 0;
          l4 < h3 - 2 && (F = UZIP2.F._bestMatch(e6, l4, g2, b3, Math.min(o5[2], h3 - l4), o5[3]));
          var _2 = F >>> 16, B2 = 65535 & F;
          if (0 != F) {
            B2 = 65535 & F;
            var U = s4(_2 = F >>> 16, a4.of0);
            a4.lhst[257 + U]++;
            var C2 = s4(B2, a4.df0);
            a4.dhst[C2]++, v2 += a4.exb[U] + a4.dxb[C2], d3[p3] = _2 << 23 | l4 - u3, d3[p3 + 1] = B2 << 16 | U << 8 | C2, p3 += 2, u3 = l4 + _2;
          } else
            a4.lhst[e6[l4]]++;
          m2++;
        }
      }
      for (w2 == l4 && 0 != e6.length || (u3 < l4 && (d3[p3] = l4 - u3, p3 += 2, u3 = l4), c5 = UZIP2.F._writeBlock(1, d3, p3, v2, e6, w2, l4 - w2, t4, c5), p3 = 0, m2 = 0, p3 = m2 = v2 = 0, w2 = l4); 0 != (7 & c5); )
        c5++;
      return c5 >>> 3;
    }, UZIP2.F._bestMatch = function(e6, t4, r7, i7, o5, a4) {
      var s4 = 32767 & t4, f4 = r7[s4], l4 = s4 - f4 + 32768 & 32767;
      if (f4 == s4 || i7 != UZIP2.F._hash(e6, t4 - l4))
        return 0;
      for (var c5 = 0, u3 = 0, h3 = Math.min(32767, t4); l4 <= h3 && 0 != --a4 && f4 != s4; ) {
        if (0 == c5 || e6[t4 + c5] == e6[t4 + c5 - l4]) {
          var d3 = UZIP2.F._howLong(e6, t4, l4);
          if (d3 > c5) {
            if (u3 = l4, (c5 = d3) >= o5)
              break;
            l4 + 2 < d3 && (d3 = l4 + 2);
            for (var A2 = 0, g2 = 0; g2 < d3 - 2; g2++) {
              var p3 = t4 - l4 + g2 + 32768 & 32767, m2 = p3 - r7[p3] + 32768 & 32767;
              m2 > A2 && (A2 = m2, f4 = p3);
            }
          }
        }
        l4 += (s4 = f4) - (f4 = r7[s4]) + 32768 & 32767;
      }
      return c5 << 16 | u3;
    }, UZIP2.F._howLong = function(e6, t4, r7) {
      if (e6[t4] != e6[t4 - r7] || e6[t4 + 1] != e6[t4 + 1 - r7] || e6[t4 + 2] != e6[t4 + 2 - r7])
        return 0;
      var i7 = t4, o5 = Math.min(e6.length, t4 + 258);
      for (t4 += 3; t4 < o5 && e6[t4] == e6[t4 - r7]; )
        t4++;
      return t4 - i7;
    }, UZIP2.F._hash = function(e6, t4) {
      return (e6[t4] << 8 | e6[t4 + 1]) + (e6[t4 + 2] << 4) & 65535;
    }, UZIP2.saved = 0, UZIP2.F._writeBlock = function(e6, t4, r7, i7, o5, a4, s4, f4, l4) {
      var c5, u3, h3, d3, A2, g2, p3, m2, w2, v2 = UZIP2.F.U, b3 = UZIP2.F._putsF, y3 = UZIP2.F._putsE;
      v2.lhst[256]++, u3 = (c5 = UZIP2.F.getTrees())[0], h3 = c5[1], d3 = c5[2], A2 = c5[3], g2 = c5[4], p3 = c5[5], m2 = c5[6], w2 = c5[7];
      var E2 = 32 + (0 == (l4 + 3 & 7) ? 0 : 8 - (l4 + 3 & 7)) + (s4 << 3), F = i7 + UZIP2.F.contSize(v2.fltree, v2.lhst) + UZIP2.F.contSize(v2.fdtree, v2.dhst), _2 = i7 + UZIP2.F.contSize(v2.ltree, v2.lhst) + UZIP2.F.contSize(v2.dtree, v2.dhst);
      _2 += 14 + 3 * p3 + UZIP2.F.contSize(v2.itree, v2.ihst) + (2 * v2.ihst[16] + 3 * v2.ihst[17] + 7 * v2.ihst[18]);
      for (var B2 = 0; B2 < 286; B2++)
        v2.lhst[B2] = 0;
      for (B2 = 0; B2 < 30; B2++)
        v2.dhst[B2] = 0;
      for (B2 = 0; B2 < 19; B2++)
        v2.ihst[B2] = 0;
      var U = E2 < F && E2 < _2 ? 0 : F < _2 ? 1 : 2;
      if (b3(f4, l4, e6), b3(f4, l4 + 1, U), l4 += 3, 0 == U) {
        for (; 0 != (7 & l4); )
          l4++;
        l4 = UZIP2.F._copyExact(o5, a4, s4, f4, l4);
      } else {
        var C2, I2;
        if (1 == U && (C2 = v2.fltree, I2 = v2.fdtree), 2 == U) {
          UZIP2.F.makeCodes(v2.ltree, u3), UZIP2.F.revCodes(v2.ltree, u3), UZIP2.F.makeCodes(v2.dtree, h3), UZIP2.F.revCodes(v2.dtree, h3), UZIP2.F.makeCodes(v2.itree, d3), UZIP2.F.revCodes(v2.itree, d3), C2 = v2.ltree, I2 = v2.dtree, y3(f4, l4, A2 - 257), y3(f4, l4 += 5, g2 - 1), y3(f4, l4 += 5, p3 - 4), l4 += 4;
          for (var Q = 0; Q < p3; Q++)
            y3(f4, l4 + 3 * Q, v2.itree[1 + (v2.ordr[Q] << 1)]);
          l4 += 3 * p3, l4 = UZIP2.F._codeTiny(m2, v2.itree, f4, l4), l4 = UZIP2.F._codeTiny(w2, v2.itree, f4, l4);
        }
        for (var M2 = a4, x2 = 0; x2 < r7; x2 += 2) {
          for (var S3 = t4[x2], R2 = S3 >>> 23, T2 = M2 + (8388607 & S3); M2 < T2; )
            l4 = UZIP2.F._writeLit(o5[M2++], C2, f4, l4);
          if (0 != R2) {
            var O = t4[x2 + 1], P2 = O >> 16, H2 = O >> 8 & 255, L2 = 255 & O;
            y3(f4, l4 = UZIP2.F._writeLit(257 + H2, C2, f4, l4), R2 - v2.of0[H2]), l4 += v2.exb[H2], b3(f4, l4 = UZIP2.F._writeLit(L2, I2, f4, l4), P2 - v2.df0[L2]), l4 += v2.dxb[L2], M2 += R2;
          }
        }
        l4 = UZIP2.F._writeLit(256, C2, f4, l4);
      }
      return l4;
    }, UZIP2.F._copyExact = function(e6, t4, r7, i7, o5) {
      var a4 = o5 >>> 3;
      return i7[a4] = r7, i7[a4 + 1] = r7 >>> 8, i7[a4 + 2] = 255 - i7[a4], i7[a4 + 3] = 255 - i7[a4 + 1], a4 += 4, i7.set(new Uint8Array(e6.buffer, t4, r7), a4), o5 + (r7 + 4 << 3);
    }, UZIP2.F.getTrees = function() {
      for (var e6 = UZIP2.F.U, t4 = UZIP2.F._hufTree(e6.lhst, e6.ltree, 15), r7 = UZIP2.F._hufTree(e6.dhst, e6.dtree, 15), i7 = [], o5 = UZIP2.F._lenCodes(e6.ltree, i7), a4 = [], s4 = UZIP2.F._lenCodes(e6.dtree, a4), f4 = 0; f4 < i7.length; f4 += 2)
        e6.ihst[i7[f4]]++;
      for (f4 = 0; f4 < a4.length; f4 += 2)
        e6.ihst[a4[f4]]++;
      for (var l4 = UZIP2.F._hufTree(e6.ihst, e6.itree, 7), c5 = 19; c5 > 4 && 0 == e6.itree[1 + (e6.ordr[c5 - 1] << 1)]; )
        c5--;
      return [t4, r7, l4, o5, s4, c5, i7, a4];
    }, UZIP2.F.getSecond = function(e6) {
      for (var t4 = [], r7 = 0; r7 < e6.length; r7 += 2)
        t4.push(e6[r7 + 1]);
      return t4;
    }, UZIP2.F.nonZero = function(e6) {
      for (var t4 = "", r7 = 0; r7 < e6.length; r7 += 2)
        0 != e6[r7 + 1] && (t4 += (r7 >> 1) + ",");
      return t4;
    }, UZIP2.F.contSize = function(e6, t4) {
      for (var r7 = 0, i7 = 0; i7 < t4.length; i7++)
        r7 += t4[i7] * e6[1 + (i7 << 1)];
      return r7;
    }, UZIP2.F._codeTiny = function(e6, t4, r7, i7) {
      for (var o5 = 0; o5 < e6.length; o5 += 2) {
        var a4 = e6[o5], s4 = e6[o5 + 1];
        i7 = UZIP2.F._writeLit(a4, t4, r7, i7);
        var f4 = 16 == a4 ? 2 : 17 == a4 ? 3 : 7;
        a4 > 15 && (UZIP2.F._putsE(r7, i7, s4, f4), i7 += f4);
      }
      return i7;
    }, UZIP2.F._lenCodes = function(e6, t4) {
      for (var r7 = e6.length; 2 != r7 && 0 == e6[r7 - 1]; )
        r7 -= 2;
      for (var i7 = 0; i7 < r7; i7 += 2) {
        var o5 = e6[i7 + 1], a4 = i7 + 3 < r7 ? e6[i7 + 3] : -1, s4 = i7 + 5 < r7 ? e6[i7 + 5] : -1, f4 = 0 == i7 ? -1 : e6[i7 - 1];
        if (0 == o5 && a4 == o5 && s4 == o5) {
          for (var l4 = i7 + 5; l4 + 2 < r7 && e6[l4 + 2] == o5; )
            l4 += 2;
          (c5 = Math.min(l4 + 1 - i7 >>> 1, 138)) < 11 ? t4.push(17, c5 - 3) : t4.push(18, c5 - 11), i7 += 2 * c5 - 2;
        } else if (o5 == f4 && a4 == o5 && s4 == o5) {
          for (l4 = i7 + 5; l4 + 2 < r7 && e6[l4 + 2] == o5; )
            l4 += 2;
          var c5 = Math.min(l4 + 1 - i7 >>> 1, 6);
          t4.push(16, c5 - 3), i7 += 2 * c5 - 2;
        } else
          t4.push(o5, 0);
      }
      return r7 >>> 1;
    }, UZIP2.F._hufTree = function(e6, t4, r7) {
      var i7 = [], o5 = e6.length, a4 = t4.length, s4 = 0;
      for (s4 = 0; s4 < a4; s4 += 2)
        t4[s4] = 0, t4[s4 + 1] = 0;
      for (s4 = 0; s4 < o5; s4++)
        0 != e6[s4] && i7.push({ lit: s4, f: e6[s4] });
      var f4 = i7.length, l4 = i7.slice(0);
      if (0 == f4)
        return 0;
      if (1 == f4) {
        var c5 = i7[0].lit;
        l4 = 0 == c5 ? 1 : 0;
        return t4[1 + (c5 << 1)] = 1, t4[1 + (l4 << 1)] = 1, 1;
      }
      i7.sort(function(e7, t5) {
        return e7.f - t5.f;
      });
      var u3 = i7[0], h3 = i7[1], d3 = 0, A2 = 1, g2 = 2;
      for (i7[0] = { lit: -1, f: u3.f + h3.f, l: u3, r: h3, d: 0 }; A2 != f4 - 1; )
        u3 = d3 != A2 && (g2 == f4 || i7[d3].f < i7[g2].f) ? i7[d3++] : i7[g2++], h3 = d3 != A2 && (g2 == f4 || i7[d3].f < i7[g2].f) ? i7[d3++] : i7[g2++], i7[A2++] = { lit: -1, f: u3.f + h3.f, l: u3, r: h3 };
      var p3 = UZIP2.F.setDepth(i7[A2 - 1], 0);
      for (p3 > r7 && (UZIP2.F.restrictDepth(l4, r7, p3), p3 = r7), s4 = 0; s4 < f4; s4++)
        t4[1 + (l4[s4].lit << 1)] = l4[s4].d;
      return p3;
    }, UZIP2.F.setDepth = function(e6, t4) {
      return -1 != e6.lit ? (e6.d = t4, t4) : Math.max(UZIP2.F.setDepth(e6.l, t4 + 1), UZIP2.F.setDepth(e6.r, t4 + 1));
    }, UZIP2.F.restrictDepth = function(e6, t4, r7) {
      var i7 = 0, o5 = 1 << r7 - t4, a4 = 0;
      for (e6.sort(function(e7, t5) {
        return t5.d == e7.d ? e7.f - t5.f : t5.d - e7.d;
      }), i7 = 0; i7 < e6.length && e6[i7].d > t4; i7++) {
        var s4 = e6[i7].d;
        e6[i7].d = t4, a4 += o5 - (1 << r7 - s4);
      }
      for (a4 >>>= r7 - t4; a4 > 0; ) {
        (s4 = e6[i7].d) < t4 ? (e6[i7].d++, a4 -= 1 << t4 - s4 - 1) : i7++;
      }
      for (; i7 >= 0; i7--)
        e6[i7].d == t4 && a4 < 0 && (e6[i7].d--, a4++);
      0 != a4 && console.log("debt left");
    }, UZIP2.F._goodIndex = function(e6, t4) {
      var r7 = 0;
      return t4[16 | r7] <= e6 && (r7 |= 16), t4[8 | r7] <= e6 && (r7 |= 8), t4[4 | r7] <= e6 && (r7 |= 4), t4[2 | r7] <= e6 && (r7 |= 2), t4[1 | r7] <= e6 && (r7 |= 1), r7;
    }, UZIP2.F._writeLit = function(e6, t4, r7, i7) {
      return UZIP2.F._putsF(r7, i7, t4[e6 << 1]), i7 + t4[1 + (e6 << 1)];
    }, UZIP2.F.inflate = function(e6, t4) {
      var r7 = Uint8Array;
      if (3 == e6[0] && 0 == e6[1])
        return t4 || new r7(0);
      var i7 = UZIP2.F, o5 = i7._bitsF, a4 = i7._bitsE, s4 = i7._decodeTiny, f4 = i7.makeCodes, l4 = i7.codes2map, c5 = i7._get17, u3 = i7.U, h3 = null == t4;
      h3 && (t4 = new r7(e6.length >>> 2 << 3));
      for (var d3, A2, g2 = 0, p3 = 0, m2 = 0, w2 = 0, v2 = 0, b3 = 0, y3 = 0, E2 = 0, F = 0; 0 == g2; )
        if (g2 = o5(e6, F, 1), p3 = o5(e6, F + 1, 2), F += 3, 0 != p3) {
          if (h3 && (t4 = UZIP2.F._check(t4, E2 + (1 << 17))), 1 == p3 && (d3 = u3.flmap, A2 = u3.fdmap, b3 = 511, y3 = 31), 2 == p3) {
            m2 = a4(e6, F, 5) + 257, w2 = a4(e6, F + 5, 5) + 1, v2 = a4(e6, F + 10, 4) + 4, F += 14;
            for (var _2 = 0; _2 < 38; _2 += 2)
              u3.itree[_2] = 0, u3.itree[_2 + 1] = 0;
            var B2 = 1;
            for (_2 = 0; _2 < v2; _2++) {
              var U = a4(e6, F + 3 * _2, 3);
              u3.itree[1 + (u3.ordr[_2] << 1)] = U, U > B2 && (B2 = U);
            }
            F += 3 * v2, f4(u3.itree, B2), l4(u3.itree, B2, u3.imap), d3 = u3.lmap, A2 = u3.dmap, F = s4(u3.imap, (1 << B2) - 1, m2 + w2, e6, F, u3.ttree);
            var C2 = i7._copyOut(u3.ttree, 0, m2, u3.ltree);
            b3 = (1 << C2) - 1;
            var I2 = i7._copyOut(u3.ttree, m2, w2, u3.dtree);
            y3 = (1 << I2) - 1, f4(u3.ltree, C2), l4(u3.ltree, C2, d3), f4(u3.dtree, I2), l4(u3.dtree, I2, A2);
          }
          for (; ; ) {
            var Q = d3[c5(e6, F) & b3];
            F += 15 & Q;
            var M2 = Q >>> 4;
            if (M2 >>> 8 == 0)
              t4[E2++] = M2;
            else {
              if (256 == M2)
                break;
              var x2 = E2 + M2 - 254;
              if (M2 > 264) {
                var S3 = u3.ldef[M2 - 257];
                x2 = E2 + (S3 >>> 3) + a4(e6, F, 7 & S3), F += 7 & S3;
              }
              var R2 = A2[c5(e6, F) & y3];
              F += 15 & R2;
              var T2 = R2 >>> 4, O = u3.ddef[T2], P2 = (O >>> 4) + o5(e6, F, 15 & O);
              for (F += 15 & O, h3 && (t4 = UZIP2.F._check(t4, E2 + (1 << 17))); E2 < x2; )
                t4[E2] = t4[E2++ - P2], t4[E2] = t4[E2++ - P2], t4[E2] = t4[E2++ - P2], t4[E2] = t4[E2++ - P2];
              E2 = x2;
            }
          }
        } else {
          0 != (7 & F) && (F += 8 - (7 & F));
          var H2 = 4 + (F >>> 3), L2 = e6[H2 - 4] | e6[H2 - 3] << 8;
          h3 && (t4 = UZIP2.F._check(t4, E2 + L2)), t4.set(new r7(e6.buffer, e6.byteOffset + H2, L2), E2), F = H2 + L2 << 3, E2 += L2;
        }
      return t4.length == E2 ? t4 : t4.slice(0, E2);
    }, UZIP2.F._check = function(e6, t4) {
      var r7 = e6.length;
      if (t4 <= r7)
        return e6;
      var i7 = new Uint8Array(Math.max(r7 << 1, t4));
      return i7.set(e6, 0), i7;
    }, UZIP2.F._decodeTiny = function(e6, t4, r7, i7, o5, a4) {
      for (var s4 = UZIP2.F._bitsE, f4 = UZIP2.F._get17, l4 = 0; l4 < r7; ) {
        var c5 = e6[f4(i7, o5) & t4];
        o5 += 15 & c5;
        var u3 = c5 >>> 4;
        if (u3 <= 15)
          a4[l4] = u3, l4++;
        else {
          var h3 = 0, d3 = 0;
          16 == u3 ? (d3 = 3 + s4(i7, o5, 2), o5 += 2, h3 = a4[l4 - 1]) : 17 == u3 ? (d3 = 3 + s4(i7, o5, 3), o5 += 3) : 18 == u3 && (d3 = 11 + s4(i7, o5, 7), o5 += 7);
          for (var A2 = l4 + d3; l4 < A2; )
            a4[l4] = h3, l4++;
        }
      }
      return o5;
    }, UZIP2.F._copyOut = function(e6, t4, r7, i7) {
      for (var o5 = 0, a4 = 0, s4 = i7.length >>> 1; a4 < r7; ) {
        var f4 = e6[a4 + t4];
        i7[a4 << 1] = 0, i7[1 + (a4 << 1)] = f4, f4 > o5 && (o5 = f4), a4++;
      }
      for (; a4 < s4; )
        i7[a4 << 1] = 0, i7[1 + (a4 << 1)] = 0, a4++;
      return o5;
    }, UZIP2.F.makeCodes = function(e6, t4) {
      for (var r7, i7, o5, a4, s4 = UZIP2.F.U, f4 = e6.length, l4 = s4.bl_count, c5 = 0; c5 <= t4; c5++)
        l4[c5] = 0;
      for (c5 = 1; c5 < f4; c5 += 2)
        l4[e6[c5]]++;
      var u3 = s4.next_code;
      for (r7 = 0, l4[0] = 0, i7 = 1; i7 <= t4; i7++)
        r7 = r7 + l4[i7 - 1] << 1, u3[i7] = r7;
      for (o5 = 0; o5 < f4; o5 += 2)
        0 != (a4 = e6[o5 + 1]) && (e6[o5] = u3[a4], u3[a4]++);
    }, UZIP2.F.codes2map = function(e6, t4, r7) {
      for (var i7 = e6.length, o5 = UZIP2.F.U.rev15, a4 = 0; a4 < i7; a4 += 2)
        if (0 != e6[a4 + 1])
          for (var s4 = a4 >> 1, f4 = e6[a4 + 1], l4 = s4 << 4 | f4, c5 = t4 - f4, u3 = e6[a4] << c5, h3 = u3 + (1 << c5); u3 != h3; ) {
            r7[o5[u3] >>> 15 - t4] = l4, u3++;
          }
    }, UZIP2.F.revCodes = function(e6, t4) {
      for (var r7 = UZIP2.F.U.rev15, i7 = 15 - t4, o5 = 0; o5 < e6.length; o5 += 2) {
        var a4 = e6[o5] << t4 - e6[o5 + 1];
        e6[o5] = r7[a4] >>> i7;
      }
    }, UZIP2.F._putsE = function(e6, t4, r7) {
      r7 <<= 7 & t4;
      var i7 = t4 >>> 3;
      e6[i7] |= r7, e6[i7 + 1] |= r7 >>> 8;
    }, UZIP2.F._putsF = function(e6, t4, r7) {
      r7 <<= 7 & t4;
      var i7 = t4 >>> 3;
      e6[i7] |= r7, e6[i7 + 1] |= r7 >>> 8, e6[i7 + 2] |= r7 >>> 16;
    }, UZIP2.F._bitsE = function(e6, t4, r7) {
      return (e6[t4 >>> 3] | e6[1 + (t4 >>> 3)] << 8) >>> (7 & t4) & (1 << r7) - 1;
    }, UZIP2.F._bitsF = function(e6, t4, r7) {
      return (e6[t4 >>> 3] | e6[1 + (t4 >>> 3)] << 8 | e6[2 + (t4 >>> 3)] << 16) >>> (7 & t4) & (1 << r7) - 1;
    }, UZIP2.F._get17 = function(e6, t4) {
      return (e6[t4 >>> 3] | e6[1 + (t4 >>> 3)] << 8 | e6[2 + (t4 >>> 3)] << 16) >>> (7 & t4);
    }, UZIP2.F._get25 = function(e6, t4) {
      return (e6[t4 >>> 3] | e6[1 + (t4 >>> 3)] << 8 | e6[2 + (t4 >>> 3)] << 16 | e6[3 + (t4 >>> 3)] << 24) >>> (7 & t4);
    }, UZIP2.F.U = (r6 = Uint16Array, i6 = Uint32Array, { next_code: new r6(16), bl_count: new r6(16), ordr: [16, 17, 18, 0, 8, 7, 9, 6, 10, 5, 11, 4, 12, 3, 13, 2, 14, 1, 15], of0: [3, 4, 5, 6, 7, 8, 9, 10, 11, 13, 15, 17, 19, 23, 27, 31, 35, 43, 51, 59, 67, 83, 99, 115, 131, 163, 195, 227, 258, 999, 999, 999], exb: [0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 2, 2, 2, 2, 3, 3, 3, 3, 4, 4, 4, 4, 5, 5, 5, 5, 0, 0, 0, 0], ldef: new r6(32), df0: [1, 2, 3, 4, 5, 7, 9, 13, 17, 25, 33, 49, 65, 97, 129, 193, 257, 385, 513, 769, 1025, 1537, 2049, 3073, 4097, 6145, 8193, 12289, 16385, 24577, 65535, 65535], dxb: [0, 0, 0, 0, 1, 1, 2, 2, 3, 3, 4, 4, 5, 5, 6, 6, 7, 7, 8, 8, 9, 9, 10, 10, 11, 11, 12, 12, 13, 13, 0, 0], ddef: new i6(32), flmap: new r6(512), fltree: [], fdmap: new r6(32), fdtree: [], lmap: new r6(32768), ltree: [], ttree: [], dmap: new r6(32768), dtree: [], imap: new r6(512), itree: [], rev15: new r6(32768), lhst: new i6(286), dhst: new i6(30), ihst: new i6(19), lits: new i6(15e3), strt: new r6(65536), prev: new r6(32768) }), function() {
      for (var e6 = UZIP2.F.U, t4 = 0; t4 < 32768; t4++) {
        var r7 = t4;
        r7 = (4278255360 & (r7 = (4042322160 & (r7 = (3435973836 & (r7 = (2863311530 & r7) >>> 1 | (1431655765 & r7) << 1)) >>> 2 | (858993459 & r7) << 2)) >>> 4 | (252645135 & r7) << 4)) >>> 8 | (16711935 & r7) << 8, e6.rev15[t4] = (r7 >>> 16 | r7 << 16) >>> 17;
      }
      function pushV(e7, t5, r8) {
        for (; 0 != t5--; )
          e7.push(0, r8);
      }
      for (t4 = 0; t4 < 32; t4++)
        e6.ldef[t4] = e6.of0[t4] << 3 | e6.exb[t4], e6.ddef[t4] = e6.df0[t4] << 4 | e6.dxb[t4];
      pushV(e6.fltree, 144, 8), pushV(e6.fltree, 112, 9), pushV(e6.fltree, 24, 7), pushV(e6.fltree, 8, 8), UZIP2.F.makeCodes(e6.fltree, 9), UZIP2.F.codes2map(e6.fltree, 9, e6.flmap), UZIP2.F.revCodes(e6.fltree, 9), pushV(e6.fdtree, 32, 5), UZIP2.F.makeCodes(e6.fdtree, 5), UZIP2.F.codes2map(e6.fdtree, 5, e6.fdmap), UZIP2.F.revCodes(e6.fdtree, 5), pushV(e6.itree, 19, 0), pushV(e6.ltree, 286, 0), pushV(e6.dtree, 30, 0), pushV(e6.ttree, 320, 0);
    }();
  }();
  var UZIP = _mergeNamespaces({ __proto__: null, default: e4 }, [e4]);
  var UPNG = function() {
    var e5 = { nextZero(e6, t5) {
      for (; 0 != e6[t5]; )
        t5++;
      return t5;
    }, readUshort: (e6, t5) => e6[t5] << 8 | e6[t5 + 1], writeUshort(e6, t5, r6) {
      e6[t5] = r6 >> 8 & 255, e6[t5 + 1] = 255 & r6;
    }, readUint: (e6, t5) => 16777216 * e6[t5] + (e6[t5 + 1] << 16 | e6[t5 + 2] << 8 | e6[t5 + 3]), writeUint(e6, t5, r6) {
      e6[t5] = r6 >> 24 & 255, e6[t5 + 1] = r6 >> 16 & 255, e6[t5 + 2] = r6 >> 8 & 255, e6[t5 + 3] = 255 & r6;
    }, readASCII(e6, t5, r6) {
      let i6 = "";
      for (let o5 = 0; o5 < r6; o5++)
        i6 += String.fromCharCode(e6[t5 + o5]);
      return i6;
    }, writeASCII(e6, t5, r6) {
      for (let i6 = 0; i6 < r6.length; i6++)
        e6[t5 + i6] = r6.charCodeAt(i6);
    }, readBytes(e6, t5, r6) {
      const i6 = [];
      for (let o5 = 0; o5 < r6; o5++)
        i6.push(e6[t5 + o5]);
      return i6;
    }, pad: (e6) => e6.length < 2 ? `0${e6}` : e6, readUTF8(t5, r6, i6) {
      let o5, a4 = "";
      for (let o6 = 0; o6 < i6; o6++)
        a4 += `%${e5.pad(t5[r6 + o6].toString(16))}`;
      try {
        o5 = decodeURIComponent(a4);
      } catch (o6) {
        return e5.readASCII(t5, r6, i6);
      }
      return o5;
    } };
    function decodeImage(t5, r6, i6, o5) {
      const a4 = r6 * i6, s4 = _getBPP(o5), f4 = Math.ceil(r6 * s4 / 8), l4 = new Uint8Array(4 * a4), c5 = new Uint32Array(l4.buffer), { ctype: u3 } = o5, { depth: h3 } = o5, d3 = e5.readUshort;
      if (6 == u3) {
        const e6 = a4 << 2;
        if (8 == h3)
          for (var A2 = 0; A2 < e6; A2 += 4)
            l4[A2] = t5[A2], l4[A2 + 1] = t5[A2 + 1], l4[A2 + 2] = t5[A2 + 2], l4[A2 + 3] = t5[A2 + 3];
        if (16 == h3)
          for (A2 = 0; A2 < e6; A2++)
            l4[A2] = t5[A2 << 1];
      } else if (2 == u3) {
        const e6 = o5.tabs.tRNS;
        if (null == e6) {
          if (8 == h3)
            for (A2 = 0; A2 < a4; A2++) {
              var g2 = 3 * A2;
              c5[A2] = 255 << 24 | t5[g2 + 2] << 16 | t5[g2 + 1] << 8 | t5[g2];
            }
          if (16 == h3)
            for (A2 = 0; A2 < a4; A2++) {
              g2 = 6 * A2;
              c5[A2] = 255 << 24 | t5[g2 + 4] << 16 | t5[g2 + 2] << 8 | t5[g2];
            }
        } else {
          var p3 = e6[0];
          const r7 = e6[1], i7 = e6[2];
          if (8 == h3)
            for (A2 = 0; A2 < a4; A2++) {
              var m2 = A2 << 2;
              g2 = 3 * A2;
              c5[A2] = 255 << 24 | t5[g2 + 2] << 16 | t5[g2 + 1] << 8 | t5[g2], t5[g2] == p3 && t5[g2 + 1] == r7 && t5[g2 + 2] == i7 && (l4[m2 + 3] = 0);
            }
          if (16 == h3)
            for (A2 = 0; A2 < a4; A2++) {
              m2 = A2 << 2, g2 = 6 * A2;
              c5[A2] = 255 << 24 | t5[g2 + 4] << 16 | t5[g2 + 2] << 8 | t5[g2], d3(t5, g2) == p3 && d3(t5, g2 + 2) == r7 && d3(t5, g2 + 4) == i7 && (l4[m2 + 3] = 0);
            }
        }
      } else if (3 == u3) {
        const e6 = o5.tabs.PLTE, s5 = o5.tabs.tRNS, c6 = s5 ? s5.length : 0;
        if (1 == h3)
          for (var w2 = 0; w2 < i6; w2++) {
            var v2 = w2 * f4, b3 = w2 * r6;
            for (A2 = 0; A2 < r6; A2++) {
              m2 = b3 + A2 << 2;
              var y3 = 3 * (E2 = t5[v2 + (A2 >> 3)] >> 7 - ((7 & A2) << 0) & 1);
              l4[m2] = e6[y3], l4[m2 + 1] = e6[y3 + 1], l4[m2 + 2] = e6[y3 + 2], l4[m2 + 3] = E2 < c6 ? s5[E2] : 255;
            }
          }
        if (2 == h3)
          for (w2 = 0; w2 < i6; w2++)
            for (v2 = w2 * f4, b3 = w2 * r6, A2 = 0; A2 < r6; A2++) {
              m2 = b3 + A2 << 2, y3 = 3 * (E2 = t5[v2 + (A2 >> 2)] >> 6 - ((3 & A2) << 1) & 3);
              l4[m2] = e6[y3], l4[m2 + 1] = e6[y3 + 1], l4[m2 + 2] = e6[y3 + 2], l4[m2 + 3] = E2 < c6 ? s5[E2] : 255;
            }
        if (4 == h3)
          for (w2 = 0; w2 < i6; w2++)
            for (v2 = w2 * f4, b3 = w2 * r6, A2 = 0; A2 < r6; A2++) {
              m2 = b3 + A2 << 2, y3 = 3 * (E2 = t5[v2 + (A2 >> 1)] >> 4 - ((1 & A2) << 2) & 15);
              l4[m2] = e6[y3], l4[m2 + 1] = e6[y3 + 1], l4[m2 + 2] = e6[y3 + 2], l4[m2 + 3] = E2 < c6 ? s5[E2] : 255;
            }
        if (8 == h3)
          for (A2 = 0; A2 < a4; A2++) {
            var E2;
            m2 = A2 << 2, y3 = 3 * (E2 = t5[A2]);
            l4[m2] = e6[y3], l4[m2 + 1] = e6[y3 + 1], l4[m2 + 2] = e6[y3 + 2], l4[m2 + 3] = E2 < c6 ? s5[E2] : 255;
          }
      } else if (4 == u3) {
        if (8 == h3)
          for (A2 = 0; A2 < a4; A2++) {
            m2 = A2 << 2;
            var F = t5[_2 = A2 << 1];
            l4[m2] = F, l4[m2 + 1] = F, l4[m2 + 2] = F, l4[m2 + 3] = t5[_2 + 1];
          }
        if (16 == h3)
          for (A2 = 0; A2 < a4; A2++) {
            var _2;
            m2 = A2 << 2, F = t5[_2 = A2 << 2];
            l4[m2] = F, l4[m2 + 1] = F, l4[m2 + 2] = F, l4[m2 + 3] = t5[_2 + 2];
          }
      } else if (0 == u3)
        for (p3 = o5.tabs.tRNS ? o5.tabs.tRNS : -1, w2 = 0; w2 < i6; w2++) {
          const e6 = w2 * f4, i7 = w2 * r6;
          if (1 == h3)
            for (var B2 = 0; B2 < r6; B2++) {
              var U = (F = 255 * (t5[e6 + (B2 >>> 3)] >>> 7 - (7 & B2) & 1)) == 255 * p3 ? 0 : 255;
              c5[i7 + B2] = U << 24 | F << 16 | F << 8 | F;
            }
          else if (2 == h3)
            for (B2 = 0; B2 < r6; B2++) {
              U = (F = 85 * (t5[e6 + (B2 >>> 2)] >>> 6 - ((3 & B2) << 1) & 3)) == 85 * p3 ? 0 : 255;
              c5[i7 + B2] = U << 24 | F << 16 | F << 8 | F;
            }
          else if (4 == h3)
            for (B2 = 0; B2 < r6; B2++) {
              U = (F = 17 * (t5[e6 + (B2 >>> 1)] >>> 4 - ((1 & B2) << 2) & 15)) == 17 * p3 ? 0 : 255;
              c5[i7 + B2] = U << 24 | F << 16 | F << 8 | F;
            }
          else if (8 == h3)
            for (B2 = 0; B2 < r6; B2++) {
              U = (F = t5[e6 + B2]) == p3 ? 0 : 255;
              c5[i7 + B2] = U << 24 | F << 16 | F << 8 | F;
            }
          else if (16 == h3)
            for (B2 = 0; B2 < r6; B2++) {
              F = t5[e6 + (B2 << 1)], U = d3(t5, e6 + (B2 << 1)) == p3 ? 0 : 255;
              c5[i7 + B2] = U << 24 | F << 16 | F << 8 | F;
            }
        }
      return l4;
    }
    function _decompress(e6, r6, i6, o5) {
      const a4 = _getBPP(e6), s4 = Math.ceil(i6 * a4 / 8), f4 = new Uint8Array((s4 + 1 + e6.interlace) * o5);
      return r6 = e6.tabs.CgBI ? t4(r6, f4) : _inflate(r6, f4), 0 == e6.interlace ? r6 = _filterZero(r6, e6, 0, i6, o5) : 1 == e6.interlace && (r6 = function _readInterlace(e7, t5) {
        const r7 = t5.width, i7 = t5.height, o6 = _getBPP(t5), a5 = o6 >> 3, s5 = Math.ceil(r7 * o6 / 8), f5 = new Uint8Array(i7 * s5);
        let l4 = 0;
        const c5 = [0, 0, 4, 0, 2, 0, 1], u3 = [0, 4, 0, 2, 0, 1, 0], h3 = [8, 8, 8, 4, 4, 2, 2], d3 = [8, 8, 4, 4, 2, 2, 1];
        let A2 = 0;
        for (; A2 < 7; ) {
          const p3 = h3[A2], m2 = d3[A2];
          let w2 = 0, v2 = 0, b3 = c5[A2];
          for (; b3 < i7; )
            b3 += p3, v2++;
          let y3 = u3[A2];
          for (; y3 < r7; )
            y3 += m2, w2++;
          const E2 = Math.ceil(w2 * o6 / 8);
          _filterZero(e7, t5, l4, w2, v2);
          let F = 0, _2 = c5[A2];
          for (; _2 < i7; ) {
            let t6 = u3[A2], i8 = l4 + F * E2 << 3;
            for (; t6 < r7; ) {
              var g2;
              if (1 == o6)
                g2 = (g2 = e7[i8 >> 3]) >> 7 - (7 & i8) & 1, f5[_2 * s5 + (t6 >> 3)] |= g2 << 7 - ((7 & t6) << 0);
              if (2 == o6)
                g2 = (g2 = e7[i8 >> 3]) >> 6 - (7 & i8) & 3, f5[_2 * s5 + (t6 >> 2)] |= g2 << 6 - ((3 & t6) << 1);
              if (4 == o6)
                g2 = (g2 = e7[i8 >> 3]) >> 4 - (7 & i8) & 15, f5[_2 * s5 + (t6 >> 1)] |= g2 << 4 - ((1 & t6) << 2);
              if (o6 >= 8) {
                const r8 = _2 * s5 + t6 * a5;
                for (let t7 = 0; t7 < a5; t7++)
                  f5[r8 + t7] = e7[(i8 >> 3) + t7];
              }
              i8 += o6, t6 += m2;
            }
            F++, _2 += p3;
          }
          w2 * v2 != 0 && (l4 += v2 * (1 + E2)), A2 += 1;
        }
        return f5;
      }(r6, e6)), r6;
    }
    function _inflate(e6, r6) {
      return t4(new Uint8Array(e6.buffer, 2, e6.length - 6), r6);
    }
    var t4 = function() {
      const e6 = { H: {} };
      return e6.H.N = function(t5, r6) {
        const i6 = Uint8Array;
        let o5, a4, s4 = 0, f4 = 0, l4 = 0, c5 = 0, u3 = 0, h3 = 0, d3 = 0, A2 = 0, g2 = 0;
        if (3 == t5[0] && 0 == t5[1])
          return r6 || new i6(0);
        const p3 = e6.H, m2 = p3.b, w2 = p3.e, v2 = p3.R, b3 = p3.n, y3 = p3.A, E2 = p3.Z, F = p3.m, _2 = null == r6;
        for (_2 && (r6 = new i6(t5.length >>> 2 << 5)); 0 == s4; )
          if (s4 = m2(t5, g2, 1), f4 = m2(t5, g2 + 1, 2), g2 += 3, 0 != f4) {
            if (_2 && (r6 = e6.H.W(r6, A2 + (1 << 17))), 1 == f4 && (o5 = F.J, a4 = F.h, h3 = 511, d3 = 31), 2 == f4) {
              l4 = w2(t5, g2, 5) + 257, c5 = w2(t5, g2 + 5, 5) + 1, u3 = w2(t5, g2 + 10, 4) + 4, g2 += 14;
              let e7 = 1;
              for (var B2 = 0; B2 < 38; B2 += 2)
                F.Q[B2] = 0, F.Q[B2 + 1] = 0;
              for (B2 = 0; B2 < u3; B2++) {
                const r8 = w2(t5, g2 + 3 * B2, 3);
                F.Q[1 + (F.X[B2] << 1)] = r8, r8 > e7 && (e7 = r8);
              }
              g2 += 3 * u3, b3(F.Q, e7), y3(F.Q, e7, F.u), o5 = F.w, a4 = F.d, g2 = v2(F.u, (1 << e7) - 1, l4 + c5, t5, g2, F.v);
              const r7 = p3.V(F.v, 0, l4, F.C);
              h3 = (1 << r7) - 1;
              const i7 = p3.V(F.v, l4, c5, F.D);
              d3 = (1 << i7) - 1, b3(F.C, r7), y3(F.C, r7, o5), b3(F.D, i7), y3(F.D, i7, a4);
            }
            for (; ; ) {
              const e7 = o5[E2(t5, g2) & h3];
              g2 += 15 & e7;
              const i7 = e7 >>> 4;
              if (i7 >>> 8 == 0)
                r6[A2++] = i7;
              else {
                if (256 == i7)
                  break;
                {
                  let e8 = A2 + i7 - 254;
                  if (i7 > 264) {
                    const r7 = F.q[i7 - 257];
                    e8 = A2 + (r7 >>> 3) + w2(t5, g2, 7 & r7), g2 += 7 & r7;
                  }
                  const o6 = a4[E2(t5, g2) & d3];
                  g2 += 15 & o6;
                  const s5 = o6 >>> 4, f5 = F.c[s5], l5 = (f5 >>> 4) + m2(t5, g2, 15 & f5);
                  for (g2 += 15 & f5; A2 < e8; )
                    r6[A2] = r6[A2++ - l5], r6[A2] = r6[A2++ - l5], r6[A2] = r6[A2++ - l5], r6[A2] = r6[A2++ - l5];
                  A2 = e8;
                }
              }
            }
          } else {
            0 != (7 & g2) && (g2 += 8 - (7 & g2));
            const o6 = 4 + (g2 >>> 3), a5 = t5[o6 - 4] | t5[o6 - 3] << 8;
            _2 && (r6 = e6.H.W(r6, A2 + a5)), r6.set(new i6(t5.buffer, t5.byteOffset + o6, a5), A2), g2 = o6 + a5 << 3, A2 += a5;
          }
        return r6.length == A2 ? r6 : r6.slice(0, A2);
      }, e6.H.W = function(e7, t5) {
        const r6 = e7.length;
        if (t5 <= r6)
          return e7;
        const i6 = new Uint8Array(r6 << 1);
        return i6.set(e7, 0), i6;
      }, e6.H.R = function(t5, r6, i6, o5, a4, s4) {
        const f4 = e6.H.e, l4 = e6.H.Z;
        let c5 = 0;
        for (; c5 < i6; ) {
          const e7 = t5[l4(o5, a4) & r6];
          a4 += 15 & e7;
          const i7 = e7 >>> 4;
          if (i7 <= 15)
            s4[c5] = i7, c5++;
          else {
            let e8 = 0, t6 = 0;
            16 == i7 ? (t6 = 3 + f4(o5, a4, 2), a4 += 2, e8 = s4[c5 - 1]) : 17 == i7 ? (t6 = 3 + f4(o5, a4, 3), a4 += 3) : 18 == i7 && (t6 = 11 + f4(o5, a4, 7), a4 += 7);
            const r7 = c5 + t6;
            for (; c5 < r7; )
              s4[c5] = e8, c5++;
          }
        }
        return a4;
      }, e6.H.V = function(e7, t5, r6, i6) {
        let o5 = 0, a4 = 0;
        const s4 = i6.length >>> 1;
        for (; a4 < r6; ) {
          const r7 = e7[a4 + t5];
          i6[a4 << 1] = 0, i6[1 + (a4 << 1)] = r7, r7 > o5 && (o5 = r7), a4++;
        }
        for (; a4 < s4; )
          i6[a4 << 1] = 0, i6[1 + (a4 << 1)] = 0, a4++;
        return o5;
      }, e6.H.n = function(t5, r6) {
        const i6 = e6.H.m, o5 = t5.length;
        let a4, s4, f4;
        let l4;
        const c5 = i6.j;
        for (var u3 = 0; u3 <= r6; u3++)
          c5[u3] = 0;
        for (u3 = 1; u3 < o5; u3 += 2)
          c5[t5[u3]]++;
        const h3 = i6.K;
        for (a4 = 0, c5[0] = 0, s4 = 1; s4 <= r6; s4++)
          a4 = a4 + c5[s4 - 1] << 1, h3[s4] = a4;
        for (f4 = 0; f4 < o5; f4 += 2)
          l4 = t5[f4 + 1], 0 != l4 && (t5[f4] = h3[l4], h3[l4]++);
      }, e6.H.A = function(t5, r6, i6) {
        const o5 = t5.length, a4 = e6.H.m.r;
        for (let e7 = 0; e7 < o5; e7 += 2)
          if (0 != t5[e7 + 1]) {
            const o6 = e7 >> 1, s4 = t5[e7 + 1], f4 = o6 << 4 | s4, l4 = r6 - s4;
            let c5 = t5[e7] << l4;
            const u3 = c5 + (1 << l4);
            for (; c5 != u3; ) {
              i6[a4[c5] >>> 15 - r6] = f4, c5++;
            }
          }
      }, e6.H.l = function(t5, r6) {
        const i6 = e6.H.m.r, o5 = 15 - r6;
        for (let e7 = 0; e7 < t5.length; e7 += 2) {
          const a4 = t5[e7] << r6 - t5[e7 + 1];
          t5[e7] = i6[a4] >>> o5;
        }
      }, e6.H.M = function(e7, t5, r6) {
        r6 <<= 7 & t5;
        const i6 = t5 >>> 3;
        e7[i6] |= r6, e7[i6 + 1] |= r6 >>> 8;
      }, e6.H.I = function(e7, t5, r6) {
        r6 <<= 7 & t5;
        const i6 = t5 >>> 3;
        e7[i6] |= r6, e7[i6 + 1] |= r6 >>> 8, e7[i6 + 2] |= r6 >>> 16;
      }, e6.H.e = function(e7, t5, r6) {
        return (e7[t5 >>> 3] | e7[1 + (t5 >>> 3)] << 8) >>> (7 & t5) & (1 << r6) - 1;
      }, e6.H.b = function(e7, t5, r6) {
        return (e7[t5 >>> 3] | e7[1 + (t5 >>> 3)] << 8 | e7[2 + (t5 >>> 3)] << 16) >>> (7 & t5) & (1 << r6) - 1;
      }, e6.H.Z = function(e7, t5) {
        return (e7[t5 >>> 3] | e7[1 + (t5 >>> 3)] << 8 | e7[2 + (t5 >>> 3)] << 16) >>> (7 & t5);
      }, e6.H.i = function(e7, t5) {
        return (e7[t5 >>> 3] | e7[1 + (t5 >>> 3)] << 8 | e7[2 + (t5 >>> 3)] << 16 | e7[3 + (t5 >>> 3)] << 24) >>> (7 & t5);
      }, e6.H.m = function() {
        const e7 = Uint16Array, t5 = Uint32Array;
        return { K: new e7(16), j: new e7(16), X: [16, 17, 18, 0, 8, 7, 9, 6, 10, 5, 11, 4, 12, 3, 13, 2, 14, 1, 15], S: [3, 4, 5, 6, 7, 8, 9, 10, 11, 13, 15, 17, 19, 23, 27, 31, 35, 43, 51, 59, 67, 83, 99, 115, 131, 163, 195, 227, 258, 999, 999, 999], T: [0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 2, 2, 2, 2, 3, 3, 3, 3, 4, 4, 4, 4, 5, 5, 5, 5, 0, 0, 0, 0], q: new e7(32), p: [1, 2, 3, 4, 5, 7, 9, 13, 17, 25, 33, 49, 65, 97, 129, 193, 257, 385, 513, 769, 1025, 1537, 2049, 3073, 4097, 6145, 8193, 12289, 16385, 24577, 65535, 65535], z: [0, 0, 0, 0, 1, 1, 2, 2, 3, 3, 4, 4, 5, 5, 6, 6, 7, 7, 8, 8, 9, 9, 10, 10, 11, 11, 12, 12, 13, 13, 0, 0], c: new t5(32), J: new e7(512), _: [], h: new e7(32), $: [], w: new e7(32768), C: [], v: [], d: new e7(32768), D: [], u: new e7(512), Q: [], r: new e7(32768), s: new t5(286), Y: new t5(30), a: new t5(19), t: new t5(15e3), k: new e7(65536), g: new e7(32768) };
      }(), function() {
        const t5 = e6.H.m;
        for (var r6 = 0; r6 < 32768; r6++) {
          let e7 = r6;
          e7 = (2863311530 & e7) >>> 1 | (1431655765 & e7) << 1, e7 = (3435973836 & e7) >>> 2 | (858993459 & e7) << 2, e7 = (4042322160 & e7) >>> 4 | (252645135 & e7) << 4, e7 = (4278255360 & e7) >>> 8 | (16711935 & e7) << 8, t5.r[r6] = (e7 >>> 16 | e7 << 16) >>> 17;
        }
        function n4(e7, t6, r7) {
          for (; 0 != t6--; )
            e7.push(0, r7);
        }
        for (r6 = 0; r6 < 32; r6++)
          t5.q[r6] = t5.S[r6] << 3 | t5.T[r6], t5.c[r6] = t5.p[r6] << 4 | t5.z[r6];
        n4(t5._, 144, 8), n4(t5._, 112, 9), n4(t5._, 24, 7), n4(t5._, 8, 8), e6.H.n(t5._, 9), e6.H.A(t5._, 9, t5.J), e6.H.l(t5._, 9), n4(t5.$, 32, 5), e6.H.n(t5.$, 5), e6.H.A(t5.$, 5, t5.h), e6.H.l(t5.$, 5), n4(t5.Q, 19, 0), n4(t5.C, 286, 0), n4(t5.D, 30, 0), n4(t5.v, 320, 0);
      }(), e6.H.N;
    }();
    function _getBPP(e6) {
      return [1, null, 3, 1, 2, null, 4][e6.ctype] * e6.depth;
    }
    function _filterZero(e6, t5, r6, i6, o5) {
      let a4 = _getBPP(t5);
      const s4 = Math.ceil(i6 * a4 / 8);
      let f4, l4;
      a4 = Math.ceil(a4 / 8);
      let c5 = e6[r6], u3 = 0;
      if (c5 > 1 && (e6[r6] = [0, 0, 1][c5 - 2]), 3 == c5)
        for (u3 = a4; u3 < s4; u3++)
          e6[u3 + 1] = e6[u3 + 1] + (e6[u3 + 1 - a4] >>> 1) & 255;
      for (let t6 = 0; t6 < o5; t6++)
        if (f4 = r6 + t6 * s4, l4 = f4 + t6 + 1, c5 = e6[l4 - 1], u3 = 0, 0 == c5)
          for (; u3 < s4; u3++)
            e6[f4 + u3] = e6[l4 + u3];
        else if (1 == c5) {
          for (; u3 < a4; u3++)
            e6[f4 + u3] = e6[l4 + u3];
          for (; u3 < s4; u3++)
            e6[f4 + u3] = e6[l4 + u3] + e6[f4 + u3 - a4];
        } else if (2 == c5)
          for (; u3 < s4; u3++)
            e6[f4 + u3] = e6[l4 + u3] + e6[f4 + u3 - s4];
        else if (3 == c5) {
          for (; u3 < a4; u3++)
            e6[f4 + u3] = e6[l4 + u3] + (e6[f4 + u3 - s4] >>> 1);
          for (; u3 < s4; u3++)
            e6[f4 + u3] = e6[l4 + u3] + (e6[f4 + u3 - s4] + e6[f4 + u3 - a4] >>> 1);
        } else {
          for (; u3 < a4; u3++)
            e6[f4 + u3] = e6[l4 + u3] + _paeth(0, e6[f4 + u3 - s4], 0);
          for (; u3 < s4; u3++)
            e6[f4 + u3] = e6[l4 + u3] + _paeth(e6[f4 + u3 - a4], e6[f4 + u3 - s4], e6[f4 + u3 - a4 - s4]);
        }
      return e6;
    }
    function _paeth(e6, t5, r6) {
      const i6 = e6 + t5 - r6, o5 = i6 - e6, a4 = i6 - t5, s4 = i6 - r6;
      return o5 * o5 <= a4 * a4 && o5 * o5 <= s4 * s4 ? e6 : a4 * a4 <= s4 * s4 ? t5 : r6;
    }
    function _IHDR(t5, r6, i6) {
      i6.width = e5.readUint(t5, r6), r6 += 4, i6.height = e5.readUint(t5, r6), r6 += 4, i6.depth = t5[r6], r6++, i6.ctype = t5[r6], r6++, i6.compress = t5[r6], r6++, i6.filter = t5[r6], r6++, i6.interlace = t5[r6], r6++;
    }
    function _copyTile(e6, t5, r6, i6, o5, a4, s4, f4, l4) {
      const c5 = Math.min(t5, o5), u3 = Math.min(r6, a4);
      let h3 = 0, d3 = 0;
      for (let r7 = 0; r7 < u3; r7++)
        for (let a5 = 0; a5 < c5; a5++)
          if (s4 >= 0 && f4 >= 0 ? (h3 = r7 * t5 + a5 << 2, d3 = (f4 + r7) * o5 + s4 + a5 << 2) : (h3 = (-f4 + r7) * t5 - s4 + a5 << 2, d3 = r7 * o5 + a5 << 2), 0 == l4)
            i6[d3] = e6[h3], i6[d3 + 1] = e6[h3 + 1], i6[d3 + 2] = e6[h3 + 2], i6[d3 + 3] = e6[h3 + 3];
          else if (1 == l4) {
            var A2 = e6[h3 + 3] * (1 / 255), g2 = e6[h3] * A2, p3 = e6[h3 + 1] * A2, m2 = e6[h3 + 2] * A2, w2 = i6[d3 + 3] * (1 / 255), v2 = i6[d3] * w2, b3 = i6[d3 + 1] * w2, y3 = i6[d3 + 2] * w2;
            const t6 = 1 - A2, r8 = A2 + w2 * t6, o6 = 0 == r8 ? 0 : 1 / r8;
            i6[d3 + 3] = 255 * r8, i6[d3 + 0] = (g2 + v2 * t6) * o6, i6[d3 + 1] = (p3 + b3 * t6) * o6, i6[d3 + 2] = (m2 + y3 * t6) * o6;
          } else if (2 == l4) {
            A2 = e6[h3 + 3], g2 = e6[h3], p3 = e6[h3 + 1], m2 = e6[h3 + 2], w2 = i6[d3 + 3], v2 = i6[d3], b3 = i6[d3 + 1], y3 = i6[d3 + 2];
            A2 == w2 && g2 == v2 && p3 == b3 && m2 == y3 ? (i6[d3] = 0, i6[d3 + 1] = 0, i6[d3 + 2] = 0, i6[d3 + 3] = 0) : (i6[d3] = g2, i6[d3 + 1] = p3, i6[d3 + 2] = m2, i6[d3 + 3] = A2);
          } else if (3 == l4) {
            A2 = e6[h3 + 3], g2 = e6[h3], p3 = e6[h3 + 1], m2 = e6[h3 + 2], w2 = i6[d3 + 3], v2 = i6[d3], b3 = i6[d3 + 1], y3 = i6[d3 + 2];
            if (A2 == w2 && g2 == v2 && p3 == b3 && m2 == y3)
              continue;
            if (A2 < 220 && w2 > 20)
              return false;
          }
      return true;
    }
    return { decode: function decode(r6) {
      const i6 = new Uint8Array(r6);
      let o5 = 8;
      const a4 = e5, s4 = a4.readUshort, f4 = a4.readUint, l4 = { tabs: {}, frames: [] }, c5 = new Uint8Array(i6.length);
      let u3, h3 = 0, d3 = 0;
      const A2 = [137, 80, 78, 71, 13, 10, 26, 10];
      for (var g2 = 0; g2 < 8; g2++)
        if (i6[g2] != A2[g2])
          throw "The input is not a PNG file!";
      for (; o5 < i6.length; ) {
        const e6 = a4.readUint(i6, o5);
        o5 += 4;
        const r7 = a4.readASCII(i6, o5, 4);
        if (o5 += 4, "IHDR" == r7)
          _IHDR(i6, o5, l4);
        else if ("iCCP" == r7) {
          for (var p3 = o5; 0 != i6[p3]; )
            p3++;
          a4.readASCII(i6, o5, p3 - o5), i6[p3 + 1];
          const s5 = i6.slice(p3 + 2, o5 + e6);
          let f5 = null;
          try {
            f5 = _inflate(s5);
          } catch (e7) {
            f5 = t4(s5);
          }
          l4.tabs[r7] = f5;
        } else if ("CgBI" == r7)
          l4.tabs[r7] = i6.slice(o5, o5 + 4);
        else if ("IDAT" == r7) {
          for (g2 = 0; g2 < e6; g2++)
            c5[h3 + g2] = i6[o5 + g2];
          h3 += e6;
        } else if ("acTL" == r7)
          l4.tabs[r7] = { num_frames: f4(i6, o5), num_plays: f4(i6, o5 + 4) }, u3 = new Uint8Array(i6.length);
        else if ("fcTL" == r7) {
          if (0 != d3)
            (E2 = l4.frames[l4.frames.length - 1]).data = _decompress(l4, u3.slice(0, d3), E2.rect.width, E2.rect.height), d3 = 0;
          const e7 = { x: f4(i6, o5 + 12), y: f4(i6, o5 + 16), width: f4(i6, o5 + 4), height: f4(i6, o5 + 8) };
          let t5 = s4(i6, o5 + 22);
          t5 = s4(i6, o5 + 20) / (0 == t5 ? 100 : t5);
          const r8 = { rect: e7, delay: Math.round(1e3 * t5), dispose: i6[o5 + 24], blend: i6[o5 + 25] };
          l4.frames.push(r8);
        } else if ("fdAT" == r7) {
          for (g2 = 0; g2 < e6 - 4; g2++)
            u3[d3 + g2] = i6[o5 + g2 + 4];
          d3 += e6 - 4;
        } else if ("pHYs" == r7)
          l4.tabs[r7] = [a4.readUint(i6, o5), a4.readUint(i6, o5 + 4), i6[o5 + 8]];
        else if ("cHRM" == r7) {
          l4.tabs[r7] = [];
          for (g2 = 0; g2 < 8; g2++)
            l4.tabs[r7].push(a4.readUint(i6, o5 + 4 * g2));
        } else if ("tEXt" == r7 || "zTXt" == r7) {
          null == l4.tabs[r7] && (l4.tabs[r7] = {});
          var m2 = a4.nextZero(i6, o5), w2 = a4.readASCII(i6, o5, m2 - o5), v2 = o5 + e6 - m2 - 1;
          if ("tEXt" == r7)
            y3 = a4.readASCII(i6, m2 + 1, v2);
          else {
            var b3 = _inflate(i6.slice(m2 + 2, m2 + 2 + v2));
            y3 = a4.readUTF8(b3, 0, b3.length);
          }
          l4.tabs[r7][w2] = y3;
        } else if ("iTXt" == r7) {
          null == l4.tabs[r7] && (l4.tabs[r7] = {});
          m2 = 0, p3 = o5;
          m2 = a4.nextZero(i6, p3);
          w2 = a4.readASCII(i6, p3, m2 - p3);
          const t5 = i6[p3 = m2 + 1];
          var y3;
          i6[p3 + 1], p3 += 2, m2 = a4.nextZero(i6, p3), a4.readASCII(i6, p3, m2 - p3), p3 = m2 + 1, m2 = a4.nextZero(i6, p3), a4.readUTF8(i6, p3, m2 - p3);
          v2 = e6 - ((p3 = m2 + 1) - o5);
          if (0 == t5)
            y3 = a4.readUTF8(i6, p3, v2);
          else {
            b3 = _inflate(i6.slice(p3, p3 + v2));
            y3 = a4.readUTF8(b3, 0, b3.length);
          }
          l4.tabs[r7][w2] = y3;
        } else if ("PLTE" == r7)
          l4.tabs[r7] = a4.readBytes(i6, o5, e6);
        else if ("hIST" == r7) {
          const e7 = l4.tabs.PLTE.length / 3;
          l4.tabs[r7] = [];
          for (g2 = 0; g2 < e7; g2++)
            l4.tabs[r7].push(s4(i6, o5 + 2 * g2));
        } else if ("tRNS" == r7)
          3 == l4.ctype ? l4.tabs[r7] = a4.readBytes(i6, o5, e6) : 0 == l4.ctype ? l4.tabs[r7] = s4(i6, o5) : 2 == l4.ctype && (l4.tabs[r7] = [s4(i6, o5), s4(i6, o5 + 2), s4(i6, o5 + 4)]);
        else if ("gAMA" == r7)
          l4.tabs[r7] = a4.readUint(i6, o5) / 1e5;
        else if ("sRGB" == r7)
          l4.tabs[r7] = i6[o5];
        else if ("bKGD" == r7)
          0 == l4.ctype || 4 == l4.ctype ? l4.tabs[r7] = [s4(i6, o5)] : 2 == l4.ctype || 6 == l4.ctype ? l4.tabs[r7] = [s4(i6, o5), s4(i6, o5 + 2), s4(i6, o5 + 4)] : 3 == l4.ctype && (l4.tabs[r7] = i6[o5]);
        else if ("IEND" == r7)
          break;
        o5 += e6, a4.readUint(i6, o5), o5 += 4;
      }
      var E2;
      return 0 != d3 && ((E2 = l4.frames[l4.frames.length - 1]).data = _decompress(l4, u3.slice(0, d3), E2.rect.width, E2.rect.height)), l4.data = _decompress(l4, c5, l4.width, l4.height), delete l4.compress, delete l4.interlace, delete l4.filter, l4;
    }, toRGBA8: function toRGBA8(e6) {
      const t5 = e6.width, r6 = e6.height;
      if (null == e6.tabs.acTL)
        return [decodeImage(e6.data, t5, r6, e6).buffer];
      const i6 = [];
      null == e6.frames[0].data && (e6.frames[0].data = e6.data);
      const o5 = t5 * r6 * 4, a4 = new Uint8Array(o5), s4 = new Uint8Array(o5), f4 = new Uint8Array(o5);
      for (let c5 = 0; c5 < e6.frames.length; c5++) {
        const u3 = e6.frames[c5], h3 = u3.rect.x, d3 = u3.rect.y, A2 = u3.rect.width, g2 = u3.rect.height, p3 = decodeImage(u3.data, A2, g2, e6);
        if (0 != c5)
          for (var l4 = 0; l4 < o5; l4++)
            f4[l4] = a4[l4];
        if (0 == u3.blend ? _copyTile(p3, A2, g2, a4, t5, r6, h3, d3, 0) : 1 == u3.blend && _copyTile(p3, A2, g2, a4, t5, r6, h3, d3, 1), i6.push(a4.buffer.slice(0)), 0 == u3.dispose)
          ;
        else if (1 == u3.dispose)
          _copyTile(s4, A2, g2, a4, t5, r6, h3, d3, 0);
        else if (2 == u3.dispose)
          for (l4 = 0; l4 < o5; l4++)
            a4[l4] = f4[l4];
      }
      return i6;
    }, _paeth, _copyTile, _bin: e5 };
  }();
  !function() {
    const { _copyTile: e5 } = UPNG, { _bin: t4 } = UPNG, r6 = UPNG._paeth;
    var i6 = { table: function() {
      const e6 = new Uint32Array(256);
      for (let t5 = 0; t5 < 256; t5++) {
        let r7 = t5;
        for (let e7 = 0; e7 < 8; e7++)
          1 & r7 ? r7 = 3988292384 ^ r7 >>> 1 : r7 >>>= 1;
        e6[t5] = r7;
      }
      return e6;
    }(), update(e6, t5, r7, o6) {
      for (let a4 = 0; a4 < o6; a4++)
        e6 = i6.table[255 & (e6 ^ t5[r7 + a4])] ^ e6 >>> 8;
      return e6;
    }, crc: (e6, t5, r7) => 4294967295 ^ i6.update(4294967295, e6, t5, r7) };
    function addErr(e6, t5, r7, i7) {
      t5[r7] += e6[0] * i7 >> 4, t5[r7 + 1] += e6[1] * i7 >> 4, t5[r7 + 2] += e6[2] * i7 >> 4, t5[r7 + 3] += e6[3] * i7 >> 4;
    }
    function N2(e6) {
      return Math.max(0, Math.min(255, e6));
    }
    function D(e6, t5) {
      const r7 = e6[0] - t5[0], i7 = e6[1] - t5[1], o6 = e6[2] - t5[2], a4 = e6[3] - t5[3];
      return r7 * r7 + i7 * i7 + o6 * o6 + a4 * a4;
    }
    function dither(e6, t5, r7, i7, o6, a4, s4) {
      null == s4 && (s4 = 1);
      const f4 = i7.length, l4 = [];
      for (var c5 = 0; c5 < f4; c5++) {
        const e7 = i7[c5];
        l4.push([e7 >>> 0 & 255, e7 >>> 8 & 255, e7 >>> 16 & 255, e7 >>> 24 & 255]);
      }
      for (c5 = 0; c5 < f4; c5++) {
        let e7 = 4294967295;
        for (var u3 = 0, h3 = 0; h3 < f4; h3++) {
          var d3 = D(l4[c5], l4[h3]);
          h3 != c5 && d3 < e7 && (e7 = d3, u3 = h3);
        }
      }
      const A2 = new Uint32Array(o6.buffer), g2 = new Int16Array(t5 * r7 * 4), p3 = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
      for (c5 = 0; c5 < p3.length; c5++)
        p3[c5] = 255 * ((p3[c5] + 0.5) / 16 - 0.5);
      for (let o7 = 0; o7 < r7; o7++)
        for (let w2 = 0; w2 < t5; w2++) {
          var m2;
          c5 = 4 * (o7 * t5 + w2);
          if (2 != s4)
            m2 = [N2(e6[c5] + g2[c5]), N2(e6[c5 + 1] + g2[c5 + 1]), N2(e6[c5 + 2] + g2[c5 + 2]), N2(e6[c5 + 3] + g2[c5 + 3])];
          else {
            d3 = p3[4 * (3 & o7) + (3 & w2)];
            m2 = [N2(e6[c5] + d3), N2(e6[c5 + 1] + d3), N2(e6[c5 + 2] + d3), N2(e6[c5 + 3] + d3)];
          }
          u3 = 0;
          let v2 = 16777215;
          for (h3 = 0; h3 < f4; h3++) {
            const e7 = D(m2, l4[h3]);
            e7 < v2 && (v2 = e7, u3 = h3);
          }
          const b3 = l4[u3], y3 = [m2[0] - b3[0], m2[1] - b3[1], m2[2] - b3[2], m2[3] - b3[3]];
          1 == s4 && (w2 != t5 - 1 && addErr(y3, g2, c5 + 4, 7), o7 != r7 - 1 && (0 != w2 && addErr(y3, g2, c5 + 4 * t5 - 4, 3), addErr(y3, g2, c5 + 4 * t5, 5), w2 != t5 - 1 && addErr(y3, g2, c5 + 4 * t5 + 4, 1))), a4[c5 >> 2] = u3, A2[c5 >> 2] = i7[u3];
        }
    }
    function _main(e6, r7, o6, a4, s4) {
      null == s4 && (s4 = {});
      const { crc: f4 } = i6, l4 = t4.writeUint, c5 = t4.writeUshort, u3 = t4.writeASCII;
      let h3 = 8;
      const d3 = e6.frames.length > 1;
      let A2, g2 = false, p3 = 33 + (d3 ? 20 : 0);
      if (null != s4.sRGB && (p3 += 13), null != s4.pHYs && (p3 += 21), null != s4.iCCP && (A2 = pako.deflate(s4.iCCP), p3 += 21 + A2.length + 4), 3 == e6.ctype) {
        for (var m2 = e6.plte.length, w2 = 0; w2 < m2; w2++)
          e6.plte[w2] >>> 24 != 255 && (g2 = true);
        p3 += 8 + 3 * m2 + 4 + (g2 ? 8 + 1 * m2 + 4 : 0);
      }
      for (var v2 = 0; v2 < e6.frames.length; v2++) {
        d3 && (p3 += 38), p3 += (F = e6.frames[v2]).cimg.length + 12, 0 != v2 && (p3 += 4);
      }
      p3 += 12;
      const b3 = new Uint8Array(p3), y3 = [137, 80, 78, 71, 13, 10, 26, 10];
      for (w2 = 0; w2 < 8; w2++)
        b3[w2] = y3[w2];
      if (l4(b3, h3, 13), h3 += 4, u3(b3, h3, "IHDR"), h3 += 4, l4(b3, h3, r7), h3 += 4, l4(b3, h3, o6), h3 += 4, b3[h3] = e6.depth, h3++, b3[h3] = e6.ctype, h3++, b3[h3] = 0, h3++, b3[h3] = 0, h3++, b3[h3] = 0, h3++, l4(b3, h3, f4(b3, h3 - 17, 17)), h3 += 4, null != s4.sRGB && (l4(b3, h3, 1), h3 += 4, u3(b3, h3, "sRGB"), h3 += 4, b3[h3] = s4.sRGB, h3++, l4(b3, h3, f4(b3, h3 - 5, 5)), h3 += 4), null != s4.iCCP) {
        const e7 = 13 + A2.length;
        l4(b3, h3, e7), h3 += 4, u3(b3, h3, "iCCP"), h3 += 4, u3(b3, h3, "ICC profile"), h3 += 11, h3 += 2, b3.set(A2, h3), h3 += A2.length, l4(b3, h3, f4(b3, h3 - (e7 + 4), e7 + 4)), h3 += 4;
      }
      if (null != s4.pHYs && (l4(b3, h3, 9), h3 += 4, u3(b3, h3, "pHYs"), h3 += 4, l4(b3, h3, s4.pHYs[0]), h3 += 4, l4(b3, h3, s4.pHYs[1]), h3 += 4, b3[h3] = s4.pHYs[2], h3++, l4(b3, h3, f4(b3, h3 - 13, 13)), h3 += 4), d3 && (l4(b3, h3, 8), h3 += 4, u3(b3, h3, "acTL"), h3 += 4, l4(b3, h3, e6.frames.length), h3 += 4, l4(b3, h3, null != s4.loop ? s4.loop : 0), h3 += 4, l4(b3, h3, f4(b3, h3 - 12, 12)), h3 += 4), 3 == e6.ctype) {
        l4(b3, h3, 3 * (m2 = e6.plte.length)), h3 += 4, u3(b3, h3, "PLTE"), h3 += 4;
        for (w2 = 0; w2 < m2; w2++) {
          const t5 = 3 * w2, r8 = e6.plte[w2], i7 = 255 & r8, o7 = r8 >>> 8 & 255, a5 = r8 >>> 16 & 255;
          b3[h3 + t5 + 0] = i7, b3[h3 + t5 + 1] = o7, b3[h3 + t5 + 2] = a5;
        }
        if (h3 += 3 * m2, l4(b3, h3, f4(b3, h3 - 3 * m2 - 4, 3 * m2 + 4)), h3 += 4, g2) {
          l4(b3, h3, m2), h3 += 4, u3(b3, h3, "tRNS"), h3 += 4;
          for (w2 = 0; w2 < m2; w2++)
            b3[h3 + w2] = e6.plte[w2] >>> 24 & 255;
          h3 += m2, l4(b3, h3, f4(b3, h3 - m2 - 4, m2 + 4)), h3 += 4;
        }
      }
      let E2 = 0;
      for (v2 = 0; v2 < e6.frames.length; v2++) {
        var F = e6.frames[v2];
        d3 && (l4(b3, h3, 26), h3 += 4, u3(b3, h3, "fcTL"), h3 += 4, l4(b3, h3, E2++), h3 += 4, l4(b3, h3, F.rect.width), h3 += 4, l4(b3, h3, F.rect.height), h3 += 4, l4(b3, h3, F.rect.x), h3 += 4, l4(b3, h3, F.rect.y), h3 += 4, c5(b3, h3, a4[v2]), h3 += 2, c5(b3, h3, 1e3), h3 += 2, b3[h3] = F.dispose, h3++, b3[h3] = F.blend, h3++, l4(b3, h3, f4(b3, h3 - 30, 30)), h3 += 4);
        const t5 = F.cimg;
        l4(b3, h3, (m2 = t5.length) + (0 == v2 ? 0 : 4)), h3 += 4;
        const r8 = h3;
        u3(b3, h3, 0 == v2 ? "IDAT" : "fdAT"), h3 += 4, 0 != v2 && (l4(b3, h3, E2++), h3 += 4), b3.set(t5, h3), h3 += m2, l4(b3, h3, f4(b3, r8, h3 - r8)), h3 += 4;
      }
      return l4(b3, h3, 0), h3 += 4, u3(b3, h3, "IEND"), h3 += 4, l4(b3, h3, f4(b3, h3 - 4, 4)), h3 += 4, b3.buffer;
    }
    function compressPNG(e6, t5, r7) {
      for (let i7 = 0; i7 < e6.frames.length; i7++) {
        const o6 = e6.frames[i7];
        o6.rect.width;
        const a4 = o6.rect.height, s4 = new Uint8Array(a4 * o6.bpl + a4);
        o6.cimg = _filterZero(o6.img, a4, o6.bpp, o6.bpl, s4, t5, r7);
      }
    }
    function compress2(t5, r7, i7, o6, a4) {
      const s4 = a4[0], f4 = a4[1], l4 = a4[2], c5 = a4[3], u3 = a4[4], h3 = a4[5];
      let d3 = 6, A2 = 8, g2 = 255;
      for (var p3 = 0; p3 < t5.length; p3++) {
        const e6 = new Uint8Array(t5[p3]);
        for (var m2 = e6.length, w2 = 0; w2 < m2; w2 += 4)
          g2 &= e6[w2 + 3];
      }
      const v2 = 255 != g2, b3 = function framize(t6, r8, i8, o7, a5, s5) {
        const f5 = [];
        for (var l5 = 0; l5 < t6.length; l5++) {
          const h5 = new Uint8Array(t6[l5]), A4 = new Uint32Array(h5.buffer);
          var c6;
          let g3 = 0, p4 = 0, m3 = r8, w3 = i8, v3 = o7 ? 1 : 0;
          if (0 != l5) {
            const b4 = s5 || o7 || 1 == l5 || 0 != f5[l5 - 2].dispose ? 1 : 2;
            let y4 = 0, E3 = 1e9;
            for (let e6 = 0; e6 < b4; e6++) {
              var u4 = new Uint8Array(t6[l5 - 1 - e6]);
              const o8 = new Uint32Array(t6[l5 - 1 - e6]);
              let s6 = r8, f6 = i8, c7 = -1, h6 = -1;
              for (let e7 = 0; e7 < i8; e7++)
                for (let t7 = 0; t7 < r8; t7++) {
                  A4[d4 = e7 * r8 + t7] != o8[d4] && (t7 < s6 && (s6 = t7), t7 > c7 && (c7 = t7), e7 < f6 && (f6 = e7), e7 > h6 && (h6 = e7));
                }
              -1 == c7 && (s6 = f6 = c7 = h6 = 0), a5 && (1 == (1 & s6) && s6--, 1 == (1 & f6) && f6--);
              const v4 = (c7 - s6 + 1) * (h6 - f6 + 1);
              v4 < E3 && (E3 = v4, y4 = e6, g3 = s6, p4 = f6, m3 = c7 - s6 + 1, w3 = h6 - f6 + 1);
            }
            u4 = new Uint8Array(t6[l5 - 1 - y4]);
            1 == y4 && (f5[l5 - 1].dispose = 2), c6 = new Uint8Array(m3 * w3 * 4), e5(u4, r8, i8, c6, m3, w3, -g3, -p4, 0), v3 = e5(h5, r8, i8, c6, m3, w3, -g3, -p4, 3) ? 1 : 0, 1 == v3 ? _prepareDiff(h5, r8, i8, c6, { x: g3, y: p4, width: m3, height: w3 }) : e5(h5, r8, i8, c6, m3, w3, -g3, -p4, 0);
          } else
            c6 = h5.slice(0);
          f5.push({ rect: { x: g3, y: p4, width: m3, height: w3 }, img: c6, blend: v3, dispose: 0 });
        }
        if (o7)
          for (l5 = 0; l5 < f5.length; l5++) {
            if (1 == (A3 = f5[l5]).blend)
              continue;
            const e6 = A3.rect, o8 = f5[l5 - 1].rect, s6 = Math.min(e6.x, o8.x), c7 = Math.min(e6.y, o8.y), u5 = { x: s6, y: c7, width: Math.max(e6.x + e6.width, o8.x + o8.width) - s6, height: Math.max(e6.y + e6.height, o8.y + o8.height) - c7 };
            f5[l5 - 1].dispose = 1, l5 - 1 != 0 && _updateFrame(t6, r8, i8, f5, l5 - 1, u5, a5), _updateFrame(t6, r8, i8, f5, l5, u5, a5);
          }
        let h4 = 0;
        if (1 != t6.length)
          for (var d4 = 0; d4 < f5.length; d4++) {
            var A3;
            h4 += (A3 = f5[d4]).rect.width * A3.rect.height;
          }
        return f5;
      }(t5, r7, i7, s4, f4, l4), y3 = {}, E2 = [], F = [];
      if (0 != o6) {
        const e6 = [];
        for (w2 = 0; w2 < b3.length; w2++)
          e6.push(b3[w2].img.buffer);
        const t6 = function concatRGBA(e7) {
          let t7 = 0;
          for (var r9 = 0; r9 < e7.length; r9++)
            t7 += e7[r9].byteLength;
          const i9 = new Uint8Array(t7);
          let o7 = 0;
          for (r9 = 0; r9 < e7.length; r9++) {
            const t8 = new Uint8Array(e7[r9]), a5 = t8.length;
            for (let e8 = 0; e8 < a5; e8 += 4) {
              let r10 = t8[e8], a6 = t8[e8 + 1], s5 = t8[e8 + 2];
              const f5 = t8[e8 + 3];
              0 == f5 && (r10 = a6 = s5 = 0), i9[o7 + e8] = r10, i9[o7 + e8 + 1] = a6, i9[o7 + e8 + 2] = s5, i9[o7 + e8 + 3] = f5;
            }
            o7 += a5;
          }
          return i9.buffer;
        }(e6), r8 = quantize(t6, o6);
        for (w2 = 0; w2 < r8.plte.length; w2++)
          E2.push(r8.plte[w2].est.rgba);
        let i8 = 0;
        for (w2 = 0; w2 < b3.length; w2++) {
          const e7 = (B2 = b3[w2]).img.length;
          var _2 = new Uint8Array(r8.inds.buffer, i8 >> 2, e7 >> 2);
          F.push(_2);
          const t7 = new Uint8Array(r8.abuf, i8, e7);
          h3 && dither(B2.img, B2.rect.width, B2.rect.height, E2, t7, _2), B2.img.set(t7), i8 += e7;
        }
      } else
        for (p3 = 0; p3 < b3.length; p3++) {
          var B2 = b3[p3];
          const e6 = new Uint32Array(B2.img.buffer);
          var U = B2.rect.width;
          m2 = e6.length, _2 = new Uint8Array(m2);
          F.push(_2);
          for (w2 = 0; w2 < m2; w2++) {
            const t6 = e6[w2];
            if (0 != w2 && t6 == e6[w2 - 1])
              _2[w2] = _2[w2 - 1];
            else if (w2 > U && t6 == e6[w2 - U])
              _2[w2] = _2[w2 - U];
            else {
              let e7 = y3[t6];
              if (null == e7 && (y3[t6] = e7 = E2.length, E2.push(t6), E2.length >= 300))
                break;
              _2[w2] = e7;
            }
          }
        }
      const C2 = E2.length;
      C2 <= 256 && 0 == u3 && (A2 = C2 <= 2 ? 1 : C2 <= 4 ? 2 : C2 <= 16 ? 4 : 8, A2 = Math.max(A2, c5));
      for (p3 = 0; p3 < b3.length; p3++) {
        (B2 = b3[p3]).rect.x, B2.rect.y;
        U = B2.rect.width;
        const e6 = B2.rect.height;
        let t6 = B2.img;
        new Uint32Array(t6.buffer);
        let r8 = 4 * U, i8 = 4;
        if (C2 <= 256 && 0 == u3) {
          r8 = Math.ceil(A2 * U / 8);
          var I2 = new Uint8Array(r8 * e6);
          const o7 = F[p3];
          for (let t7 = 0; t7 < e6; t7++) {
            w2 = t7 * r8;
            const e7 = t7 * U;
            if (8 == A2)
              for (var Q = 0; Q < U; Q++)
                I2[w2 + Q] = o7[e7 + Q];
            else if (4 == A2)
              for (Q = 0; Q < U; Q++)
                I2[w2 + (Q >> 1)] |= o7[e7 + Q] << 4 - 4 * (1 & Q);
            else if (2 == A2)
              for (Q = 0; Q < U; Q++)
                I2[w2 + (Q >> 2)] |= o7[e7 + Q] << 6 - 2 * (3 & Q);
            else if (1 == A2)
              for (Q = 0; Q < U; Q++)
                I2[w2 + (Q >> 3)] |= o7[e7 + Q] << 7 - 1 * (7 & Q);
          }
          t6 = I2, d3 = 3, i8 = 1;
        } else if (0 == v2 && 1 == b3.length) {
          I2 = new Uint8Array(U * e6 * 3);
          const o7 = U * e6;
          for (w2 = 0; w2 < o7; w2++) {
            const e7 = 3 * w2, r9 = 4 * w2;
            I2[e7] = t6[r9], I2[e7 + 1] = t6[r9 + 1], I2[e7 + 2] = t6[r9 + 2];
          }
          t6 = I2, d3 = 2, i8 = 3, r8 = 3 * U;
        }
        B2.img = t6, B2.bpl = r8, B2.bpp = i8;
      }
      return { ctype: d3, depth: A2, plte: E2, frames: b3 };
    }
    function _updateFrame(t5, r7, i7, o6, a4, s4, f4) {
      const l4 = Uint8Array, c5 = Uint32Array, u3 = new l4(t5[a4 - 1]), h3 = new c5(t5[a4 - 1]), d3 = a4 + 1 < t5.length ? new l4(t5[a4 + 1]) : null, A2 = new l4(t5[a4]), g2 = new c5(A2.buffer);
      let p3 = r7, m2 = i7, w2 = -1, v2 = -1;
      for (let e6 = 0; e6 < s4.height; e6++)
        for (let t6 = 0; t6 < s4.width; t6++) {
          const i8 = s4.x + t6, f5 = s4.y + e6, l5 = f5 * r7 + i8, c6 = g2[l5];
          0 == c6 || 0 == o6[a4 - 1].dispose && h3[l5] == c6 && (null == d3 || 0 != d3[4 * l5 + 3]) || (i8 < p3 && (p3 = i8), i8 > w2 && (w2 = i8), f5 < m2 && (m2 = f5), f5 > v2 && (v2 = f5));
        }
      -1 == w2 && (p3 = m2 = w2 = v2 = 0), f4 && (1 == (1 & p3) && p3--, 1 == (1 & m2) && m2--), s4 = { x: p3, y: m2, width: w2 - p3 + 1, height: v2 - m2 + 1 };
      const b3 = o6[a4];
      b3.rect = s4, b3.blend = 1, b3.img = new Uint8Array(s4.width * s4.height * 4), 0 == o6[a4 - 1].dispose ? (e5(u3, r7, i7, b3.img, s4.width, s4.height, -s4.x, -s4.y, 0), _prepareDiff(A2, r7, i7, b3.img, s4)) : e5(A2, r7, i7, b3.img, s4.width, s4.height, -s4.x, -s4.y, 0);
    }
    function _prepareDiff(t5, r7, i7, o6, a4) {
      e5(t5, r7, i7, o6, a4.width, a4.height, -a4.x, -a4.y, 2);
    }
    function _filterZero(e6, t5, r7, i7, o6, a4, s4) {
      const f4 = [];
      let l4, c5 = [0, 1, 2, 3, 4];
      -1 != a4 ? c5 = [a4] : (t5 * i7 > 5e5 || 1 == r7) && (c5 = [0]), s4 && (l4 = { level: 0 });
      const u3 = UZIP;
      for (var h3 = 0; h3 < c5.length; h3++) {
        for (let a5 = 0; a5 < t5; a5++)
          _filterLine(o6, e6, a5, i7, r7, c5[h3]);
        f4.push(u3.deflate(o6, l4));
      }
      let d3, A2 = 1e9;
      for (h3 = 0; h3 < f4.length; h3++)
        f4[h3].length < A2 && (d3 = h3, A2 = f4[h3].length);
      return f4[d3];
    }
    function _filterLine(e6, t5, i7, o6, a4, s4) {
      const f4 = i7 * o6;
      let l4 = f4 + i7;
      if (e6[l4] = s4, l4++, 0 == s4)
        if (o6 < 500)
          for (var c5 = 0; c5 < o6; c5++)
            e6[l4 + c5] = t5[f4 + c5];
        else
          e6.set(new Uint8Array(t5.buffer, f4, o6), l4);
      else if (1 == s4) {
        for (c5 = 0; c5 < a4; c5++)
          e6[l4 + c5] = t5[f4 + c5];
        for (c5 = a4; c5 < o6; c5++)
          e6[l4 + c5] = t5[f4 + c5] - t5[f4 + c5 - a4] + 256 & 255;
      } else if (0 == i7) {
        for (c5 = 0; c5 < a4; c5++)
          e6[l4 + c5] = t5[f4 + c5];
        if (2 == s4)
          for (c5 = a4; c5 < o6; c5++)
            e6[l4 + c5] = t5[f4 + c5];
        if (3 == s4)
          for (c5 = a4; c5 < o6; c5++)
            e6[l4 + c5] = t5[f4 + c5] - (t5[f4 + c5 - a4] >> 1) + 256 & 255;
        if (4 == s4)
          for (c5 = a4; c5 < o6; c5++)
            e6[l4 + c5] = t5[f4 + c5] - r6(t5[f4 + c5 - a4], 0, 0) + 256 & 255;
      } else {
        if (2 == s4)
          for (c5 = 0; c5 < o6; c5++)
            e6[l4 + c5] = t5[f4 + c5] + 256 - t5[f4 + c5 - o6] & 255;
        if (3 == s4) {
          for (c5 = 0; c5 < a4; c5++)
            e6[l4 + c5] = t5[f4 + c5] + 256 - (t5[f4 + c5 - o6] >> 1) & 255;
          for (c5 = a4; c5 < o6; c5++)
            e6[l4 + c5] = t5[f4 + c5] + 256 - (t5[f4 + c5 - o6] + t5[f4 + c5 - a4] >> 1) & 255;
        }
        if (4 == s4) {
          for (c5 = 0; c5 < a4; c5++)
            e6[l4 + c5] = t5[f4 + c5] + 256 - r6(0, t5[f4 + c5 - o6], 0) & 255;
          for (c5 = a4; c5 < o6; c5++)
            e6[l4 + c5] = t5[f4 + c5] + 256 - r6(t5[f4 + c5 - a4], t5[f4 + c5 - o6], t5[f4 + c5 - a4 - o6]) & 255;
        }
      }
    }
    function quantize(e6, t5) {
      const r7 = new Uint8Array(e6), i7 = r7.slice(0), o6 = new Uint32Array(i7.buffer), a4 = getKDtree(i7, t5), s4 = a4[0], f4 = a4[1], l4 = r7.length, c5 = new Uint8Array(l4 >> 2);
      let u3;
      if (r7.length < 2e7)
        for (var h3 = 0; h3 < l4; h3 += 4) {
          u3 = getNearest(s4, d3 = r7[h3] * (1 / 255), A2 = r7[h3 + 1] * (1 / 255), g2 = r7[h3 + 2] * (1 / 255), p3 = r7[h3 + 3] * (1 / 255)), c5[h3 >> 2] = u3.ind, o6[h3 >> 2] = u3.est.rgba;
        }
      else
        for (h3 = 0; h3 < l4; h3 += 4) {
          var d3 = r7[h3] * (1 / 255), A2 = r7[h3 + 1] * (1 / 255), g2 = r7[h3 + 2] * (1 / 255), p3 = r7[h3 + 3] * (1 / 255);
          for (u3 = s4; u3.left; )
            u3 = planeDst(u3.est, d3, A2, g2, p3) <= 0 ? u3.left : u3.right;
          c5[h3 >> 2] = u3.ind, o6[h3 >> 2] = u3.est.rgba;
        }
      return { abuf: i7.buffer, inds: c5, plte: f4 };
    }
    function getKDtree(e6, t5, r7) {
      null == r7 && (r7 = 1e-4);
      const i7 = new Uint32Array(e6.buffer), o6 = { i0: 0, i1: e6.length, bst: null, est: null, tdst: 0, left: null, right: null };
      o6.bst = stats(e6, o6.i0, o6.i1), o6.est = estats(o6.bst);
      const a4 = [o6];
      for (; a4.length < t5; ) {
        let t6 = 0, o7 = 0;
        for (var s4 = 0; s4 < a4.length; s4++)
          a4[s4].est.L > t6 && (t6 = a4[s4].est.L, o7 = s4);
        if (t6 < r7)
          break;
        const f4 = a4[o7], l4 = splitPixels(e6, i7, f4.i0, f4.i1, f4.est.e, f4.est.eMq255);
        if (f4.i0 >= l4 || f4.i1 <= l4) {
          f4.est.L = 0;
          continue;
        }
        const c5 = { i0: f4.i0, i1: l4, bst: null, est: null, tdst: 0, left: null, right: null };
        c5.bst = stats(e6, c5.i0, c5.i1), c5.est = estats(c5.bst);
        const u3 = { i0: l4, i1: f4.i1, bst: null, est: null, tdst: 0, left: null, right: null };
        u3.bst = { R: [], m: [], N: f4.bst.N - c5.bst.N };
        for (s4 = 0; s4 < 16; s4++)
          u3.bst.R[s4] = f4.bst.R[s4] - c5.bst.R[s4];
        for (s4 = 0; s4 < 4; s4++)
          u3.bst.m[s4] = f4.bst.m[s4] - c5.bst.m[s4];
        u3.est = estats(u3.bst), f4.left = c5, f4.right = u3, a4[o7] = c5, a4.push(u3);
      }
      a4.sort((e7, t6) => t6.bst.N - e7.bst.N);
      for (s4 = 0; s4 < a4.length; s4++)
        a4[s4].ind = s4;
      return [o6, a4];
    }
    function getNearest(e6, t5, r7, i7, o6) {
      if (null == e6.left)
        return e6.tdst = function dist(e7, t6, r8, i8, o7) {
          const a5 = t6 - e7[0], s5 = r8 - e7[1], f5 = i8 - e7[2], l5 = o7 - e7[3];
          return a5 * a5 + s5 * s5 + f5 * f5 + l5 * l5;
        }(e6.est.q, t5, r7, i7, o6), e6;
      const a4 = planeDst(e6.est, t5, r7, i7, o6);
      let s4 = e6.left, f4 = e6.right;
      a4 > 0 && (s4 = e6.right, f4 = e6.left);
      const l4 = getNearest(s4, t5, r7, i7, o6);
      if (l4.tdst <= a4 * a4)
        return l4;
      const c5 = getNearest(f4, t5, r7, i7, o6);
      return c5.tdst < l4.tdst ? c5 : l4;
    }
    function planeDst(e6, t5, r7, i7, o6) {
      const { e: a4 } = e6;
      return a4[0] * t5 + a4[1] * r7 + a4[2] * i7 + a4[3] * o6 - e6.eMq;
    }
    function splitPixels(e6, t5, r7, i7, o6, a4) {
      for (i7 -= 4; r7 < i7; ) {
        for (; vecDot(e6, r7, o6) <= a4; )
          r7 += 4;
        for (; vecDot(e6, i7, o6) > a4; )
          i7 -= 4;
        if (r7 >= i7)
          break;
        const s4 = t5[r7 >> 2];
        t5[r7 >> 2] = t5[i7 >> 2], t5[i7 >> 2] = s4, r7 += 4, i7 -= 4;
      }
      for (; vecDot(e6, r7, o6) > a4; )
        r7 -= 4;
      return r7 + 4;
    }
    function vecDot(e6, t5, r7) {
      return e6[t5] * r7[0] + e6[t5 + 1] * r7[1] + e6[t5 + 2] * r7[2] + e6[t5 + 3] * r7[3];
    }
    function stats(e6, t5, r7) {
      const i7 = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0], o6 = [0, 0, 0, 0], a4 = r7 - t5 >> 2;
      for (let a5 = t5; a5 < r7; a5 += 4) {
        const t6 = e6[a5] * (1 / 255), r8 = e6[a5 + 1] * (1 / 255), s4 = e6[a5 + 2] * (1 / 255), f4 = e6[a5 + 3] * (1 / 255);
        o6[0] += t6, o6[1] += r8, o6[2] += s4, o6[3] += f4, i7[0] += t6 * t6, i7[1] += t6 * r8, i7[2] += t6 * s4, i7[3] += t6 * f4, i7[5] += r8 * r8, i7[6] += r8 * s4, i7[7] += r8 * f4, i7[10] += s4 * s4, i7[11] += s4 * f4, i7[15] += f4 * f4;
      }
      return i7[4] = i7[1], i7[8] = i7[2], i7[9] = i7[6], i7[12] = i7[3], i7[13] = i7[7], i7[14] = i7[11], { R: i7, m: o6, N: a4 };
    }
    function estats(e6) {
      const { R: t5 } = e6, { m: r7 } = e6, { N: i7 } = e6, a4 = r7[0], s4 = r7[1], f4 = r7[2], l4 = r7[3], c5 = 0 == i7 ? 0 : 1 / i7, u3 = [t5[0] - a4 * a4 * c5, t5[1] - a4 * s4 * c5, t5[2] - a4 * f4 * c5, t5[3] - a4 * l4 * c5, t5[4] - s4 * a4 * c5, t5[5] - s4 * s4 * c5, t5[6] - s4 * f4 * c5, t5[7] - s4 * l4 * c5, t5[8] - f4 * a4 * c5, t5[9] - f4 * s4 * c5, t5[10] - f4 * f4 * c5, t5[11] - f4 * l4 * c5, t5[12] - l4 * a4 * c5, t5[13] - l4 * s4 * c5, t5[14] - l4 * f4 * c5, t5[15] - l4 * l4 * c5], h3 = u3, d3 = o5;
      let A2 = [Math.random(), Math.random(), Math.random(), Math.random()], g2 = 0, p3 = 0;
      if (0 != i7)
        for (let e7 = 0; e7 < 16 && (A2 = d3.multVec(h3, A2), p3 = Math.sqrt(d3.dot(A2, A2)), A2 = d3.sml(1 / p3, A2), !(0 != e7 && Math.abs(p3 - g2) < 1e-9)); e7++)
          g2 = p3;
      const m2 = [a4 * c5, s4 * c5, f4 * c5, l4 * c5];
      return { Cov: u3, q: m2, e: A2, L: g2, eMq255: d3.dot(d3.sml(255, m2), A2), eMq: d3.dot(A2, m2), rgba: (Math.round(255 * m2[3]) << 24 | Math.round(255 * m2[2]) << 16 | Math.round(255 * m2[1]) << 8 | Math.round(255 * m2[0]) << 0) >>> 0 };
    }
    var o5 = { multVec: (e6, t5) => [e6[0] * t5[0] + e6[1] * t5[1] + e6[2] * t5[2] + e6[3] * t5[3], e6[4] * t5[0] + e6[5] * t5[1] + e6[6] * t5[2] + e6[7] * t5[3], e6[8] * t5[0] + e6[9] * t5[1] + e6[10] * t5[2] + e6[11] * t5[3], e6[12] * t5[0] + e6[13] * t5[1] + e6[14] * t5[2] + e6[15] * t5[3]], dot: (e6, t5) => e6[0] * t5[0] + e6[1] * t5[1] + e6[2] * t5[2] + e6[3] * t5[3], sml: (e6, t5) => [e6 * t5[0], e6 * t5[1], e6 * t5[2], e6 * t5[3]] };
    UPNG.encode = function encode(e6, t5, r7, i7, o6, a4, s4) {
      null == i7 && (i7 = 0), null == s4 && (s4 = false);
      const f4 = compress2(e6, t5, r7, i7, [false, false, false, 0, s4, false]);
      return compressPNG(f4, -1), _main(f4, t5, r7, o6, a4);
    }, UPNG.encodeLL = function encodeLL(e6, t5, r7, i7, o6, a4, s4, f4) {
      const l4 = { ctype: 0 + (1 == i7 ? 0 : 2) + (0 == o6 ? 0 : 4), depth: a4, frames: [] }, c5 = (i7 + o6) * a4, u3 = c5 * t5;
      for (let i8 = 0; i8 < e6.length; i8++)
        l4.frames.push({ rect: { x: 0, y: 0, width: t5, height: r7 }, img: new Uint8Array(e6[i8]), blend: 0, dispose: 1, bpp: Math.ceil(c5 / 8), bpl: Math.ceil(u3 / 8) });
      return compressPNG(l4, 0, true), _main(l4, t5, r7, s4, f4);
    }, UPNG.encode.compress = compress2, UPNG.encode.dither = dither, UPNG.quantize = quantize, UPNG.quantize.getKDtree = getKDtree, UPNG.quantize.getNearest = getNearest;
  }();
  var r5 = { toArrayBuffer(e5, t4) {
    const i6 = e5.width, o5 = e5.height, a4 = i6 << 2, s4 = e5.getContext("2d").getImageData(0, 0, i6, o5), f4 = new Uint32Array(s4.data.buffer), l4 = (32 * i6 + 31) / 32 << 2, c5 = l4 * o5, u3 = 122 + c5, h3 = new ArrayBuffer(u3), d3 = new DataView(h3), A2 = 1 << 20;
    let g2, p3, m2, w2, v2 = A2, b3 = 0, y3 = 0, E2 = 0;
    function set16(e6) {
      d3.setUint16(y3, e6, true), y3 += 2;
    }
    function set32(e6) {
      d3.setUint32(y3, e6, true), y3 += 4;
    }
    function seek(e6) {
      y3 += e6;
    }
    set16(19778), set32(u3), seek(4), set32(122), set32(108), set32(i6), set32(-o5 >>> 0), set16(1), set16(32), set32(3), set32(c5), set32(2835), set32(2835), seek(8), set32(16711680), set32(65280), set32(255), set32(4278190080), set32(1466527264), function convert() {
      for (; b3 < o5 && v2 > 0; ) {
        for (w2 = 122 + b3 * l4, g2 = 0; g2 < a4; )
          v2--, p3 = f4[E2++], m2 = p3 >>> 24, d3.setUint32(w2 + g2, p3 << 8 | m2), g2 += 4;
        b3++;
      }
      E2 < f4.length ? (v2 = A2, setTimeout(convert, r5._dly)) : t4(h3);
    }();
  }, toBlob(e5, t4) {
    this.toArrayBuffer(e5, (e6) => {
      t4(new Blob([e6], { type: "image/bmp" }));
    });
  }, _dly: 9 };
  var i5 = { CHROME: "CHROME", FIREFOX: "FIREFOX", DESKTOP_SAFARI: "DESKTOP_SAFARI", IE: "IE", IOS: "IOS", ETC: "ETC" };
  var o4 = { [i5.CHROME]: 16384, [i5.FIREFOX]: 11180, [i5.DESKTOP_SAFARI]: 16384, [i5.IE]: 8192, [i5.IOS]: 4096, [i5.ETC]: 8192 };
  var a3 = "undefined" != typeof window;
  var s3 = "undefined" != typeof WorkerGlobalScope && self instanceof WorkerGlobalScope;
  var f3 = a3 && window.cordova && window.cordova.require && window.cordova.require("cordova/modulemapper");
  var CustomFile = (a3 || s3) && (f3 && f3.getOriginalSymbol(window, "File") || "undefined" != typeof File && File);
  var CustomFileReader = (a3 || s3) && (f3 && f3.getOriginalSymbol(window, "FileReader") || "undefined" != typeof FileReader && FileReader);
  function getFilefromDataUrl(e5, t4, r6 = Date.now()) {
    return new Promise((i6) => {
      const o5 = e5.split(","), a4 = o5[0].match(/:(.*?);/)[1], s4 = globalThis.atob(o5[1]);
      let f4 = s4.length;
      const l4 = new Uint8Array(f4);
      for (; f4--; )
        l4[f4] = s4.charCodeAt(f4);
      const c5 = new Blob([l4], { type: a4 });
      c5.name = t4, c5.lastModified = r6, i6(c5);
    });
  }
  function getDataUrlFromFile(e5) {
    return new Promise((t4, r6) => {
      const i6 = new CustomFileReader();
      i6.onload = () => t4(i6.result), i6.onerror = (e6) => r6(e6), i6.readAsDataURL(e5);
    });
  }
  function loadImage(e5) {
    return new Promise((t4, r6) => {
      const i6 = new Image();
      i6.onload = () => t4(i6), i6.onerror = (e6) => r6(e6), i6.src = e5;
    });
  }
  function getBrowserName() {
    if (void 0 !== getBrowserName.cachedResult)
      return getBrowserName.cachedResult;
    let e5 = i5.ETC;
    const { userAgent: t4 } = navigator;
    return /Chrom(e|ium)/i.test(t4) ? e5 = i5.CHROME : /iP(ad|od|hone)/i.test(t4) && /WebKit/i.test(t4) ? e5 = i5.IOS : /Safari/i.test(t4) ? e5 = i5.DESKTOP_SAFARI : /Firefox/i.test(t4) ? e5 = i5.FIREFOX : (/MSIE/i.test(t4) || true == !!document.documentMode) && (e5 = i5.IE), getBrowserName.cachedResult = e5, getBrowserName.cachedResult;
  }
  function approximateBelowMaximumCanvasSizeOfBrowser(e5, t4) {
    const r6 = getBrowserName(), i6 = o4[r6];
    let a4 = e5, s4 = t4, f4 = a4 * s4;
    const l4 = a4 > s4 ? s4 / a4 : a4 / s4;
    for (; f4 > i6 * i6; ) {
      const e6 = (i6 + a4) / 2, t5 = (i6 + s4) / 2;
      e6 < t5 ? (s4 = t5, a4 = t5 * l4) : (s4 = e6 * l4, a4 = e6), f4 = a4 * s4;
    }
    return { width: a4, height: s4 };
  }
  function getNewCanvasAndCtx(e5, t4) {
    let r6, i6;
    try {
      if (r6 = new OffscreenCanvas(e5, t4), i6 = r6.getContext("2d"), null === i6)
        throw new Error("getContext of OffscreenCanvas returns null");
    } catch (e6) {
      r6 = document.createElement("canvas"), i6 = r6.getContext("2d");
    }
    return r6.width = e5, r6.height = t4, [r6, i6];
  }
  function drawImageInCanvas(e5, t4) {
    const { width: r6, height: i6 } = approximateBelowMaximumCanvasSizeOfBrowser(e5.width, e5.height), [o5, a4] = getNewCanvasAndCtx(r6, i6);
    return t4 && /jpe?g/.test(t4) && (a4.fillStyle = "white", a4.fillRect(0, 0, o5.width, o5.height)), a4.drawImage(e5, 0, 0, o5.width, o5.height), o5;
  }
  function isIOS() {
    return void 0 !== isIOS.cachedResult || (isIOS.cachedResult = ["iPad Simulator", "iPhone Simulator", "iPod Simulator", "iPad", "iPhone", "iPod"].includes(navigator.platform) || navigator.userAgent.includes("Mac") && "undefined" != typeof document && "ontouchend" in document), isIOS.cachedResult;
  }
  function drawFileInCanvas(e5, t4 = {}) {
    return new Promise(function(r6, o5) {
      let a4, s4;
      var $Try_2_Post = function() {
        try {
          return s4 = drawImageInCanvas(a4, t4.fileType || e5.type), r6([a4, s4]);
        } catch (e6) {
          return o5(e6);
        }
      }, $Try_2_Catch = function(t5) {
        try {
          0;
          var $Try_3_Catch = function(e6) {
            try {
              throw e6;
            } catch (e7) {
              return o5(e7);
            }
          };
          try {
            let t6;
            return getDataUrlFromFile(e5).then(function(e6) {
              try {
                return t6 = e6, loadImage(t6).then(function(e7) {
                  try {
                    return a4 = e7, function() {
                      try {
                        return $Try_2_Post();
                      } catch (e8) {
                        return o5(e8);
                      }
                    }();
                  } catch (e8) {
                    return $Try_3_Catch(e8);
                  }
                }, $Try_3_Catch);
              } catch (e7) {
                return $Try_3_Catch(e7);
              }
            }, $Try_3_Catch);
          } catch (e6) {
            $Try_3_Catch(e6);
          }
        } catch (e6) {
          return o5(e6);
        }
      };
      try {
        if (isIOS() || [i5.DESKTOP_SAFARI, i5.MOBILE_SAFARI].includes(getBrowserName()))
          throw new Error("Skip createImageBitmap on IOS and Safari");
        return createImageBitmap(e5).then(function(e6) {
          try {
            return a4 = e6, $Try_2_Post();
          } catch (e7) {
            return $Try_2_Catch();
          }
        }, $Try_2_Catch);
      } catch (e6) {
        $Try_2_Catch();
      }
    });
  }
  function canvasToFile(e5, t4, i6, o5, a4 = 1) {
    return new Promise(function(s4, f4) {
      let l4;
      if ("image/png" === t4) {
        let c5, u3, h3;
        return c5 = e5.getContext("2d"), { data: u3 } = c5.getImageData(0, 0, e5.width, e5.height), h3 = UPNG.encode([u3.buffer], e5.width, e5.height, 4096 * a4), l4 = new Blob([h3], { type: t4 }), l4.name = i6, l4.lastModified = o5, $If_4.call(this);
      }
      {
        let $If_5 = function() {
          return $If_4.call(this);
        };
        if ("image/bmp" === t4)
          return new Promise((t5) => r5.toBlob(e5, t5)).then(function(e6) {
            try {
              return l4 = e6, l4.name = i6, l4.lastModified = o5, $If_5.call(this);
            } catch (e7) {
              return f4(e7);
            }
          }.bind(this), f4);
        {
          let $If_6 = function() {
            return $If_5.call(this);
          };
          if ("function" == typeof OffscreenCanvas && e5 instanceof OffscreenCanvas)
            return e5.convertToBlob({ type: t4, quality: a4 }).then(function(e6) {
              try {
                return l4 = e6, l4.name = i6, l4.lastModified = o5, $If_6.call(this);
              } catch (e7) {
                return f4(e7);
              }
            }.bind(this), f4);
          {
            let d3;
            return d3 = e5.toDataURL(t4, a4), getFilefromDataUrl(d3, i6, o5).then(function(e6) {
              try {
                return l4 = e6, $If_6.call(this);
              } catch (e7) {
                return f4(e7);
              }
            }.bind(this), f4);
          }
        }
      }
      function $If_4() {
        return s4(l4);
      }
    });
  }
  function cleanupCanvasMemory(e5) {
    e5.width = 0, e5.height = 0;
  }
  function isAutoOrientationInBrowser() {
    return new Promise(function(e5, t4) {
      let r6, i6, o5, a4, s4;
      return void 0 !== isAutoOrientationInBrowser.cachedResult ? e5(isAutoOrientationInBrowser.cachedResult) : (r6 = "data:image/jpeg;base64,/9j/4QAiRXhpZgAATU0AKgAAAAgAAQESAAMAAAABAAYAAAAAAAD/2wCEAAEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAf/AABEIAAEAAgMBEQACEQEDEQH/xABKAAEAAAAAAAAAAAAAAAAAAAALEAEAAAAAAAAAAAAAAAAAAAAAAQEAAAAAAAAAAAAAAAAAAAAAEQEAAAAAAAAAAAAAAAAAAAAA/9oADAMBAAIRAxEAPwA/8H//2Q==", getFilefromDataUrl("data:image/jpeg;base64,/9j/4QAiRXhpZgAATU0AKgAAAAgAAQESAAMAAAABAAYAAAAAAAD/2wCEAAEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAf/AABEIAAEAAgMBEQACEQEDEQH/xABKAAEAAAAAAAAAAAAAAAAAAAALEAEAAAAAAAAAAAAAAAAAAAAAAQEAAAAAAAAAAAAAAAAAAAAAEQEAAAAAAAAAAAAAAAAAAAAA/9oADAMBAAIRAxEAPwA/8H//2Q==", "test.jpg", Date.now()).then(function(r7) {
        try {
          return i6 = r7, drawFileInCanvas(i6).then(function(r8) {
            try {
              return o5 = r8[1], canvasToFile(o5, i6.type, i6.name, i6.lastModified).then(function(r9) {
                try {
                  return a4 = r9, cleanupCanvasMemory(o5), drawFileInCanvas(a4).then(function(r10) {
                    try {
                      return s4 = r10[0], isAutoOrientationInBrowser.cachedResult = 1 === s4.width && 2 === s4.height, e5(isAutoOrientationInBrowser.cachedResult);
                    } catch (e6) {
                      return t4(e6);
                    }
                  }, t4);
                } catch (e6) {
                  return t4(e6);
                }
              }, t4);
            } catch (e6) {
              return t4(e6);
            }
          }, t4);
        } catch (e6) {
          return t4(e6);
        }
      }, t4));
    });
  }
  function getExifOrientation(e5) {
    return new Promise((t4, r6) => {
      const i6 = new CustomFileReader();
      i6.onload = (e6) => {
        const r7 = new DataView(e6.target.result);
        if (65496 != r7.getUint16(0, false))
          return t4(-2);
        const i7 = r7.byteLength;
        let o5 = 2;
        for (; o5 < i7; ) {
          if (r7.getUint16(o5 + 2, false) <= 8)
            return t4(-1);
          const e7 = r7.getUint16(o5, false);
          if (o5 += 2, 65505 == e7) {
            if (1165519206 != r7.getUint32(o5 += 2, false))
              return t4(-1);
            const e8 = 18761 == r7.getUint16(o5 += 6, false);
            o5 += r7.getUint32(o5 + 4, e8);
            const i8 = r7.getUint16(o5, e8);
            o5 += 2;
            for (let a4 = 0; a4 < i8; a4++)
              if (274 == r7.getUint16(o5 + 12 * a4, e8))
                return t4(r7.getUint16(o5 + 12 * a4 + 8, e8));
          } else {
            if (65280 != (65280 & e7))
              break;
            o5 += r7.getUint16(o5, false);
          }
        }
        return t4(-1);
      }, i6.onerror = (e6) => r6(e6), i6.readAsArrayBuffer(e5);
    });
  }
  function handleMaxWidthOrHeight(e5, t4) {
    const { width: r6 } = e5, { height: i6 } = e5, { maxWidthOrHeight: o5 } = t4;
    let a4, s4 = e5;
    return isFinite(o5) && (r6 > o5 || i6 > o5) && ([s4, a4] = getNewCanvasAndCtx(r6, i6), r6 > i6 ? (s4.width = o5, s4.height = i6 / r6 * o5) : (s4.width = r6 / i6 * o5, s4.height = o5), a4.drawImage(e5, 0, 0, s4.width, s4.height), cleanupCanvasMemory(e5)), s4;
  }
  function followExifOrientation(e5, t4) {
    const { width: r6 } = e5, { height: i6 } = e5, [o5, a4] = getNewCanvasAndCtx(r6, i6);
    switch (t4 > 4 && t4 < 9 ? (o5.width = i6, o5.height = r6) : (o5.width = r6, o5.height = i6), t4) {
      case 2:
        a4.transform(-1, 0, 0, 1, r6, 0);
        break;
      case 3:
        a4.transform(-1, 0, 0, -1, r6, i6);
        break;
      case 4:
        a4.transform(1, 0, 0, -1, 0, i6);
        break;
      case 5:
        a4.transform(0, 1, 1, 0, 0, 0);
        break;
      case 6:
        a4.transform(0, 1, -1, 0, i6, 0);
        break;
      case 7:
        a4.transform(0, -1, -1, 0, i6, r6);
        break;
      case 8:
        a4.transform(0, -1, 1, 0, 0, r6);
    }
    return a4.drawImage(e5, 0, 0, r6, i6), cleanupCanvasMemory(e5), o5;
  }
  function compress(e5, t4, r6 = 0) {
    return new Promise(function(i6, o5) {
      let a4, s4, f4, l4, c5, u3, h3, d3, A2, g2, p3, m2, w2, v2, b3, y3, E2, F, _2, B2;
      function incProgress(e6 = 5) {
        if (t4.signal && t4.signal.aborted)
          throw t4.signal.reason;
        a4 += e6, t4.onProgress(Math.min(a4, 100));
      }
      function setProgress(e6) {
        if (t4.signal && t4.signal.aborted)
          throw t4.signal.reason;
        a4 = Math.min(Math.max(e6, a4), 100), t4.onProgress(a4);
      }
      return a4 = r6, s4 = t4.maxIteration || 10, f4 = 1024 * t4.maxSizeMB * 1024, incProgress(), drawFileInCanvas(e5, t4).then(function(r7) {
        try {
          return [, l4] = r7, incProgress(), c5 = handleMaxWidthOrHeight(l4, t4), incProgress(), new Promise(function(r8, i7) {
            var o6;
            if (!(o6 = t4.exifOrientation))
              return getExifOrientation(e5).then(function(e6) {
                try {
                  return o6 = e6, $If_2.call(this);
                } catch (e7) {
                  return i7(e7);
                }
              }.bind(this), i7);
            function $If_2() {
              return r8(o6);
            }
            return $If_2.call(this);
          }).then(function(r8) {
            try {
              return u3 = r8, incProgress(), isAutoOrientationInBrowser().then(function(r9) {
                try {
                  return h3 = r9 ? c5 : followExifOrientation(c5, u3), incProgress(), d3 = t4.initialQuality || 1, A2 = t4.fileType || e5.type, canvasToFile(h3, A2, e5.name, e5.lastModified, d3).then(function(r10) {
                    try {
                      {
                        let $Loop_3 = function() {
                          if (s4-- && (b3 > f4 || b3 > w2)) {
                            let t5, r11;
                            return t5 = B2 ? 0.95 * _2.width : _2.width, r11 = B2 ? 0.95 * _2.height : _2.height, [E2, F] = getNewCanvasAndCtx(t5, r11), F.drawImage(_2, 0, 0, t5, r11), d3 *= "image/png" === A2 ? 0.85 : 0.95, canvasToFile(E2, A2, e5.name, e5.lastModified, d3).then(function(e6) {
                              try {
                                return y3 = e6, cleanupCanvasMemory(_2), _2 = E2, b3 = y3.size, setProgress(Math.min(99, Math.floor((v2 - b3) / (v2 - f4) * 100))), $Loop_3;
                              } catch (e7) {
                                return o5(e7);
                              }
                            }, o5);
                          }
                          return [1];
                        }, $Loop_3_exit = function() {
                          return cleanupCanvasMemory(_2), cleanupCanvasMemory(E2), cleanupCanvasMemory(c5), cleanupCanvasMemory(h3), cleanupCanvasMemory(l4), setProgress(100), i6(y3);
                        };
                        if (g2 = r10, incProgress(), p3 = g2.size > f4, m2 = g2.size > e5.size, !p3 && !m2)
                          return setProgress(100), i6(g2);
                        var a5;
                        return w2 = e5.size, v2 = g2.size, b3 = v2, _2 = h3, B2 = !t4.alwaysKeepResolution && p3, (a5 = function(e6) {
                          for (; e6; ) {
                            if (e6.then)
                              return void e6.then(a5, o5);
                            try {
                              if (e6.pop) {
                                if (e6.length)
                                  return e6.pop() ? $Loop_3_exit.call(this) : e6;
                                e6 = $Loop_3;
                              } else
                                e6 = e6.call(this);
                            } catch (e7) {
                              return o5(e7);
                            }
                          }
                        }.bind(this))($Loop_3);
                      }
                    } catch (u4) {
                      return o5(u4);
                    }
                  }.bind(this), o5);
                } catch (e6) {
                  return o5(e6);
                }
              }.bind(this), o5);
            } catch (e6) {
              return o5(e6);
            }
          }.bind(this), o5);
        } catch (e6) {
          return o5(e6);
        }
      }.bind(this), o5);
    });
  }
  var l3 = "\nlet scriptImported = false\nself.addEventListener('message', async (e) => {\n  const { file, id, imageCompressionLibUrl, options } = e.data\n  options.onProgress = (progress) => self.postMessage({ progress, id })\n  try {\n    if (!scriptImported) {\n      // console.log('[worker] importScripts', imageCompressionLibUrl)\n      self.importScripts(imageCompressionLibUrl)\n      scriptImported = true\n    }\n    // console.log('[worker] self', self)\n    const compressedFile = await imageCompression(file, options)\n    self.postMessage({ file: compressedFile, id })\n  } catch (e) {\n    // console.error('[worker] error', e)\n    self.postMessage({ error: e.message + '\\n' + e.stack, id })\n  }\n})\n";
  var c4;
  function compressOnWebWorker(e5, t4) {
    return new Promise((r6, i6) => {
      c4 || (c4 = function createWorkerScriptURL(e6) {
        const t5 = [];
        return "function" == typeof e6 ? t5.push(`(${e6})()`) : t5.push(e6), URL.createObjectURL(new Blob(t5));
      }(l3));
      const o5 = new Worker(c4);
      o5.addEventListener("message", function handler(e6) {
        if (t4.signal && t4.signal.aborted)
          o5.terminate();
        else if (void 0 === e6.data.progress) {
          if (e6.data.error)
            return i6(new Error(e6.data.error)), void o5.terminate();
          r6(e6.data.file), o5.terminate();
        } else
          t4.onProgress(e6.data.progress);
      }), o5.addEventListener("error", i6), t4.signal && t4.signal.addEventListener("abort", () => {
        i6(t4.signal.reason), o5.terminate();
      }), o5.postMessage({ file: e5, imageCompressionLibUrl: t4.libURL, options: { ...t4, onProgress: void 0, signal: void 0 } });
    });
  }
  function imageCompression(e5, t4) {
    return new Promise(function(r6, i6) {
      let o5, a4, s4, f4, l4, c5;
      if (o5 = { ...t4 }, s4 = 0, { onProgress: f4 } = o5, o5.maxSizeMB = o5.maxSizeMB || Number.POSITIVE_INFINITY, l4 = "boolean" != typeof o5.useWebWorker || o5.useWebWorker, delete o5.useWebWorker, o5.onProgress = (e6) => {
        s4 = e6, "function" == typeof f4 && f4(s4);
      }, !(e5 instanceof Blob || e5 instanceof CustomFile))
        return i6(new Error("The file given is not an instance of Blob or File"));
      if (!/^image/.test(e5.type))
        return i6(new Error("The file given is not an image"));
      if (c5 = "undefined" != typeof WorkerGlobalScope && self instanceof WorkerGlobalScope, !l4 || "function" != typeof Worker || c5)
        return compress(e5, o5).then(function(e6) {
          try {
            return a4 = e6, $If_4.call(this);
          } catch (e7) {
            return i6(e7);
          }
        }.bind(this), i6);
      var u3 = function() {
        try {
          return $If_4.call(this);
        } catch (e6) {
          return i6(e6);
        }
      }.bind(this), $Try_1_Catch = function(t5) {
        try {
          return compress(e5, o5).then(function(e6) {
            try {
              return a4 = e6, u3();
            } catch (e7) {
              return i6(e7);
            }
          }, i6);
        } catch (e6) {
          return i6(e6);
        }
      };
      try {
        return o5.libURL = o5.libURL || "https://cdn.jsdelivr.net/npm/browser-image-compression@2.0.2/dist/browser-image-compression.js", compressOnWebWorker(e5, o5).then(function(e6) {
          try {
            return a4 = e6, u3();
          } catch (e7) {
            return $Try_1_Catch();
          }
        }, $Try_1_Catch);
      } catch (e6) {
        $Try_1_Catch();
      }
      function $If_4() {
        try {
          a4.name = e5.name, a4.lastModified = e5.lastModified;
        } catch (e6) {
        }
        try {
          o5.preserveExif && "image/jpeg" === e5.type && (!o5.fileType || o5.fileType && o5.fileType === e5.type) && (a4 = copyExifWithoutOrientation(e5, a4));
        } catch (e6) {
        }
        return r6(a4);
      }
    });
  }
  imageCompression.getDataUrlFromFile = getDataUrlFromFile, imageCompression.getFilefromDataUrl = getFilefromDataUrl, imageCompression.loadImage = loadImage, imageCompression.drawImageInCanvas = drawImageInCanvas, imageCompression.drawFileInCanvas = drawFileInCanvas, imageCompression.canvasToFile = canvasToFile, imageCompression.getExifOrientation = getExifOrientation, imageCompression.handleMaxWidthOrHeight = handleMaxWidthOrHeight, imageCompression.followExifOrientation = followExifOrientation, imageCompression.cleanupCanvasMemory = cleanupCanvasMemory, imageCompression.isAutoOrientationInBrowser = isAutoOrientationInBrowser, imageCompression.approximateBelowMaximumCanvasSizeOfBrowser = approximateBelowMaximumCanvasSizeOfBrowser, imageCompression.copyExifWithoutOrientation = copyExifWithoutOrientation, imageCompression.getBrowserName = getBrowserName, imageCompression.version = "2.0.2";

  // src/chat-file-upload.js
  var ChatFileUpload = class extends r4 {
    static styles = i`
        /* Add your CSS here */
    `;
    render() {
      return x`
            <button class="custom-button" @click="${this.uploadFile}">Add Photo/Video</button>
            <input type="file" accept="image/*,video/*" @change="${this.handleFileChange}" />
        `;
    }
    uploadFile() {
      console.log("Upload file");
      const fileInput = this.shadowRoot.querySelector("input");
      fileInput.click();
    }
    async handleFileChange(e5) {
      const file = e5.target.files[0];
      if (!file)
        return;
      const options = {
        maxSizeMB: 10,
        maxWidthOrHeight: 1920,
        useWebWorker: true
      };
      try {
        const compressedFile = await imageCompression(file, options);
        console.log("Compressed file:", compressedFile);
      } catch (error) {
        console.error("Error occurred while compressing the file", error);
      }
    }
  };
  customElements.define("chat-file-upload", ChatFileUpload);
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
*/
