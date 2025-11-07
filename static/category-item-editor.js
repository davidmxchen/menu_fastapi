(() => {
  // node_modules/@lit/reactive-element/css-tag.js
  var t = globalThis;
  var e = t.ShadowRoot && (void 0 === t.ShadyCSS || t.ShadyCSS.nativeShadow) && "adoptedStyleSheets" in Document.prototype && "replace" in CSSStyleSheet.prototype;
  var s = Symbol();
  var o = /* @__PURE__ */ new WeakMap();
  var n = class {
    constructor(t3, e4, o4) {
      if (this._$cssResult$ = true, o4 !== s)
        throw Error("CSSResult is not constructable. Use `unsafeCSS` or `css` instead.");
      this.cssText = t3, this.t = e4;
    }
    get styleSheet() {
      let t3 = this.o;
      const s3 = this.t;
      if (e && void 0 === t3) {
        const e4 = void 0 !== s3 && 1 === s3.length;
        e4 && (t3 = o.get(s3)), void 0 === t3 && ((this.o = t3 = new CSSStyleSheet()).replaceSync(this.cssText), e4 && o.set(s3, t3));
      }
      return t3;
    }
    toString() {
      return this.cssText;
    }
  };
  var r = (t3) => new n("string" == typeof t3 ? t3 : t3 + "", void 0, s);
  var i = (t3, ...e4) => {
    const o4 = 1 === t3.length ? t3[0] : e4.reduce((e5, s3, o5) => e5 + ((t4) => {
      if (true === t4._$cssResult$)
        return t4.cssText;
      if ("number" == typeof t4)
        return t4;
      throw Error("Value passed to 'css' function must be a 'css' function result: " + t4 + ". Use 'unsafeCSS' to pass non-literal values, but take care to ensure page security.");
    })(s3) + t3[o5 + 1], t3[0]);
    return new n(o4, t3, s);
  };
  var S = (s3, o4) => {
    if (e)
      s3.adoptedStyleSheets = o4.map((t3) => t3 instanceof CSSStyleSheet ? t3 : t3.styleSheet);
    else
      for (const e4 of o4) {
        const o5 = document.createElement("style"), n4 = t.litNonce;
        void 0 !== n4 && o5.setAttribute("nonce", n4), o5.textContent = e4.cssText, s3.appendChild(o5);
      }
  };
  var c = e ? (t3) => t3 : (t3) => t3 instanceof CSSStyleSheet ? ((t4) => {
    let e4 = "";
    for (const s3 of t4.cssRules)
      e4 += s3.cssText;
    return r(e4);
  })(t3) : t3;

  // node_modules/@lit/reactive-element/reactive-element.js
  var { is: i2, defineProperty: e2, getOwnPropertyDescriptor: r2, getOwnPropertyNames: h, getOwnPropertySymbols: o2, getPrototypeOf: n2 } = Object;
  var a = globalThis;
  var c2 = a.trustedTypes;
  var l = c2 ? c2.emptyScript : "";
  var p = a.reactiveElementPolyfillSupport;
  var d = (t3, s3) => t3;
  var u = { toAttribute(t3, s3) {
    switch (s3) {
      case Boolean:
        t3 = t3 ? l : null;
        break;
      case Object:
      case Array:
        t3 = null == t3 ? t3 : JSON.stringify(t3);
    }
    return t3;
  }, fromAttribute(t3, s3) {
    let i5 = t3;
    switch (s3) {
      case Boolean:
        i5 = null !== t3;
        break;
      case Number:
        i5 = null === t3 ? null : Number(t3);
        break;
      case Object:
      case Array:
        try {
          i5 = JSON.parse(t3);
        } catch (t4) {
          i5 = null;
        }
    }
    return i5;
  } };
  var f = (t3, s3) => !i2(t3, s3);
  var y = { attribute: true, type: String, converter: u, reflect: false, hasChanged: f };
  Symbol.metadata ??= Symbol("metadata"), a.litPropertyMetadata ??= /* @__PURE__ */ new WeakMap();
  var b = class extends HTMLElement {
    static addInitializer(t3) {
      this._$Ei(), (this.l ??= []).push(t3);
    }
    static get observedAttributes() {
      return this.finalize(), this._$Eh && [...this._$Eh.keys()];
    }
    static createProperty(t3, s3 = y) {
      if (s3.state && (s3.attribute = false), this._$Ei(), this.elementProperties.set(t3, s3), !s3.noAccessor) {
        const i5 = Symbol(), r5 = this.getPropertyDescriptor(t3, i5, s3);
        void 0 !== r5 && e2(this.prototype, t3, r5);
      }
    }
    static getPropertyDescriptor(t3, s3, i5) {
      const { get: e4, set: h3 } = r2(this.prototype, t3) ?? { get() {
        return this[s3];
      }, set(t4) {
        this[s3] = t4;
      } };
      return { get() {
        return e4?.call(this);
      }, set(s4) {
        const r5 = e4?.call(this);
        h3.call(this, s4), this.requestUpdate(t3, r5, i5);
      }, configurable: true, enumerable: true };
    }
    static getPropertyOptions(t3) {
      return this.elementProperties.get(t3) ?? y;
    }
    static _$Ei() {
      if (this.hasOwnProperty(d("elementProperties")))
        return;
      const t3 = n2(this);
      t3.finalize(), void 0 !== t3.l && (this.l = [...t3.l]), this.elementProperties = new Map(t3.elementProperties);
    }
    static finalize() {
      if (this.hasOwnProperty(d("finalized")))
        return;
      if (this.finalized = true, this._$Ei(), this.hasOwnProperty(d("properties"))) {
        const t4 = this.properties, s3 = [...h(t4), ...o2(t4)];
        for (const i5 of s3)
          this.createProperty(i5, t4[i5]);
      }
      const t3 = this[Symbol.metadata];
      if (null !== t3) {
        const s3 = litPropertyMetadata.get(t3);
        if (void 0 !== s3)
          for (const [t4, i5] of s3)
            this.elementProperties.set(t4, i5);
      }
      this._$Eh = /* @__PURE__ */ new Map();
      for (const [t4, s3] of this.elementProperties) {
        const i5 = this._$Eu(t4, s3);
        void 0 !== i5 && this._$Eh.set(i5, t4);
      }
      this.elementStyles = this.finalizeStyles(this.styles);
    }
    static finalizeStyles(s3) {
      const i5 = [];
      if (Array.isArray(s3)) {
        const e4 = new Set(s3.flat(1 / 0).reverse());
        for (const s4 of e4)
          i5.unshift(c(s4));
      } else
        void 0 !== s3 && i5.push(c(s3));
      return i5;
    }
    static _$Eu(t3, s3) {
      const i5 = s3.attribute;
      return false === i5 ? void 0 : "string" == typeof i5 ? i5 : "string" == typeof t3 ? t3.toLowerCase() : void 0;
    }
    constructor() {
      super(), this._$Ep = void 0, this.isUpdatePending = false, this.hasUpdated = false, this._$Em = null, this._$Ev();
    }
    _$Ev() {
      this._$ES = new Promise((t3) => this.enableUpdating = t3), this._$AL = /* @__PURE__ */ new Map(), this._$E_(), this.requestUpdate(), this.constructor.l?.forEach((t3) => t3(this));
    }
    addController(t3) {
      (this._$EO ??= /* @__PURE__ */ new Set()).add(t3), void 0 !== this.renderRoot && this.isConnected && t3.hostConnected?.();
    }
    removeController(t3) {
      this._$EO?.delete(t3);
    }
    _$E_() {
      const t3 = /* @__PURE__ */ new Map(), s3 = this.constructor.elementProperties;
      for (const i5 of s3.keys())
        this.hasOwnProperty(i5) && (t3.set(i5, this[i5]), delete this[i5]);
      t3.size > 0 && (this._$Ep = t3);
    }
    createRenderRoot() {
      const t3 = this.shadowRoot ?? this.attachShadow(this.constructor.shadowRootOptions);
      return S(t3, this.constructor.elementStyles), t3;
    }
    connectedCallback() {
      this.renderRoot ??= this.createRenderRoot(), this.enableUpdating(true), this._$EO?.forEach((t3) => t3.hostConnected?.());
    }
    enableUpdating(t3) {
    }
    disconnectedCallback() {
      this._$EO?.forEach((t3) => t3.hostDisconnected?.());
    }
    attributeChangedCallback(t3, s3, i5) {
      this._$AK(t3, i5);
    }
    _$EC(t3, s3) {
      const i5 = this.constructor.elementProperties.get(t3), e4 = this.constructor._$Eu(t3, i5);
      if (void 0 !== e4 && true === i5.reflect) {
        const r5 = (void 0 !== i5.converter?.toAttribute ? i5.converter : u).toAttribute(s3, i5.type);
        this._$Em = t3, null == r5 ? this.removeAttribute(e4) : this.setAttribute(e4, r5), this._$Em = null;
      }
    }
    _$AK(t3, s3) {
      const i5 = this.constructor, e4 = i5._$Eh.get(t3);
      if (void 0 !== e4 && this._$Em !== e4) {
        const t4 = i5.getPropertyOptions(e4), r5 = "function" == typeof t4.converter ? { fromAttribute: t4.converter } : void 0 !== t4.converter?.fromAttribute ? t4.converter : u;
        this._$Em = e4, this[e4] = r5.fromAttribute(s3, t4.type), this._$Em = null;
      }
    }
    requestUpdate(t3, s3, i5) {
      if (void 0 !== t3) {
        if (i5 ??= this.constructor.getPropertyOptions(t3), !(i5.hasChanged ?? f)(this[t3], s3))
          return;
        this.P(t3, s3, i5);
      }
      false === this.isUpdatePending && (this._$ES = this._$ET());
    }
    P(t3, s3, i5) {
      this._$AL.has(t3) || this._$AL.set(t3, s3), true === i5.reflect && this._$Em !== t3 && (this._$Ej ??= /* @__PURE__ */ new Set()).add(t3);
    }
    async _$ET() {
      this.isUpdatePending = true;
      try {
        await this._$ES;
      } catch (t4) {
        Promise.reject(t4);
      }
      const t3 = this.scheduleUpdate();
      return null != t3 && await t3, !this.isUpdatePending;
    }
    scheduleUpdate() {
      return this.performUpdate();
    }
    performUpdate() {
      if (!this.isUpdatePending)
        return;
      if (!this.hasUpdated) {
        if (this.renderRoot ??= this.createRenderRoot(), this._$Ep) {
          for (const [t5, s4] of this._$Ep)
            this[t5] = s4;
          this._$Ep = void 0;
        }
        const t4 = this.constructor.elementProperties;
        if (t4.size > 0)
          for (const [s4, i5] of t4)
            true !== i5.wrapped || this._$AL.has(s4) || void 0 === this[s4] || this.P(s4, this[s4], i5);
      }
      let t3 = false;
      const s3 = this._$AL;
      try {
        t3 = this.shouldUpdate(s3), t3 ? (this.willUpdate(s3), this._$EO?.forEach((t4) => t4.hostUpdate?.()), this.update(s3)) : this._$EU();
      } catch (s4) {
        throw t3 = false, this._$EU(), s4;
      }
      t3 && this._$AE(s3);
    }
    willUpdate(t3) {
    }
    _$AE(t3) {
      this._$EO?.forEach((t4) => t4.hostUpdated?.()), this.hasUpdated || (this.hasUpdated = true, this.firstUpdated(t3)), this.updated(t3);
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
    shouldUpdate(t3) {
      return true;
    }
    update(t3) {
      this._$Ej &&= this._$Ej.forEach((t4) => this._$EC(t4, this[t4])), this._$EU();
    }
    updated(t3) {
    }
    firstUpdated(t3) {
    }
  };
  b.elementStyles = [], b.shadowRootOptions = { mode: "open" }, b[d("elementProperties")] = /* @__PURE__ */ new Map(), b[d("finalized")] = /* @__PURE__ */ new Map(), p?.({ ReactiveElement: b }), (a.reactiveElementVersions ??= []).push("2.0.4");

  // node_modules/lit-html/lit-html.js
  var t2 = globalThis;
  var i3 = t2.trustedTypes;
  var s2 = i3 ? i3.createPolicy("lit-html", { createHTML: (t3) => t3 }) : void 0;
  var e3 = "$lit$";
  var h2 = `lit$${Math.random().toFixed(9).slice(2)}$`;
  var o3 = "?" + h2;
  var n3 = `<${o3}>`;
  var r3 = document;
  var l2 = () => r3.createComment("");
  var c3 = (t3) => null === t3 || "object" != typeof t3 && "function" != typeof t3;
  var a2 = Array.isArray;
  var u2 = (t3) => a2(t3) || "function" == typeof t3?.[Symbol.iterator];
  var d2 = "[ 	\n\f\r]";
  var f2 = /<(?:(!--|\/[^a-zA-Z])|(\/?[a-zA-Z][^>\s]*)|(\/?$))/g;
  var v = /-->/g;
  var _ = />/g;
  var m = RegExp(`>|${d2}(?:([^\\s"'>=/]+)(${d2}*=${d2}*(?:[^ 	
\f\r"'\`<>=]|("|')|))|$)`, "g");
  var p2 = /'/g;
  var g = /"/g;
  var $ = /^(?:script|style|textarea|title)$/i;
  var y2 = (t3) => (i5, ...s3) => ({ _$litType$: t3, strings: i5, values: s3 });
  var x = y2(1);
  var b2 = y2(2);
  var w = y2(3);
  var T = Symbol.for("lit-noChange");
  var E = Symbol.for("lit-nothing");
  var A = /* @__PURE__ */ new WeakMap();
  var C = r3.createTreeWalker(r3, 129);
  function P(t3, i5) {
    if (!a2(t3) || !t3.hasOwnProperty("raw"))
      throw Error("invalid template strings array");
    return void 0 !== s2 ? s2.createHTML(i5) : i5;
  }
  var V = (t3, i5) => {
    const s3 = t3.length - 1, o4 = [];
    let r5, l3 = 2 === i5 ? "<svg>" : 3 === i5 ? "<math>" : "", c4 = f2;
    for (let i6 = 0; i6 < s3; i6++) {
      const s4 = t3[i6];
      let a3, u3, d3 = -1, y3 = 0;
      for (; y3 < s4.length && (c4.lastIndex = y3, u3 = c4.exec(s4), null !== u3); )
        y3 = c4.lastIndex, c4 === f2 ? "!--" === u3[1] ? c4 = v : void 0 !== u3[1] ? c4 = _ : void 0 !== u3[2] ? ($.test(u3[2]) && (r5 = RegExp("</" + u3[2], "g")), c4 = m) : void 0 !== u3[3] && (c4 = m) : c4 === m ? ">" === u3[0] ? (c4 = r5 ?? f2, d3 = -1) : void 0 === u3[1] ? d3 = -2 : (d3 = c4.lastIndex - u3[2].length, a3 = u3[1], c4 = void 0 === u3[3] ? m : '"' === u3[3] ? g : p2) : c4 === g || c4 === p2 ? c4 = m : c4 === v || c4 === _ ? c4 = f2 : (c4 = m, r5 = void 0);
      const x2 = c4 === m && t3[i6 + 1].startsWith("/>") ? " " : "";
      l3 += c4 === f2 ? s4 + n3 : d3 >= 0 ? (o4.push(a3), s4.slice(0, d3) + e3 + s4.slice(d3) + h2 + x2) : s4 + h2 + (-2 === d3 ? i6 : x2);
    }
    return [P(t3, l3 + (t3[s3] || "<?>") + (2 === i5 ? "</svg>" : 3 === i5 ? "</math>" : "")), o4];
  };
  var N = class _N {
    constructor({ strings: t3, _$litType$: s3 }, n4) {
      let r5;
      this.parts = [];
      let c4 = 0, a3 = 0;
      const u3 = t3.length - 1, d3 = this.parts, [f3, v2] = V(t3, s3);
      if (this.el = _N.createElement(f3, n4), C.currentNode = this.el.content, 2 === s3 || 3 === s3) {
        const t4 = this.el.content.firstChild;
        t4.replaceWith(...t4.childNodes);
      }
      for (; null !== (r5 = C.nextNode()) && d3.length < u3; ) {
        if (1 === r5.nodeType) {
          if (r5.hasAttributes())
            for (const t4 of r5.getAttributeNames())
              if (t4.endsWith(e3)) {
                const i5 = v2[a3++], s4 = r5.getAttribute(t4).split(h2), e4 = /([.?@])?(.*)/.exec(i5);
                d3.push({ type: 1, index: c4, name: e4[2], strings: s4, ctor: "." === e4[1] ? H : "?" === e4[1] ? I : "@" === e4[1] ? L : k }), r5.removeAttribute(t4);
              } else
                t4.startsWith(h2) && (d3.push({ type: 6, index: c4 }), r5.removeAttribute(t4));
          if ($.test(r5.tagName)) {
            const t4 = r5.textContent.split(h2), s4 = t4.length - 1;
            if (s4 > 0) {
              r5.textContent = i3 ? i3.emptyScript : "";
              for (let i5 = 0; i5 < s4; i5++)
                r5.append(t4[i5], l2()), C.nextNode(), d3.push({ type: 2, index: ++c4 });
              r5.append(t4[s4], l2());
            }
          }
        } else if (8 === r5.nodeType)
          if (r5.data === o3)
            d3.push({ type: 2, index: c4 });
          else {
            let t4 = -1;
            for (; -1 !== (t4 = r5.data.indexOf(h2, t4 + 1)); )
              d3.push({ type: 7, index: c4 }), t4 += h2.length - 1;
          }
        c4++;
      }
    }
    static createElement(t3, i5) {
      const s3 = r3.createElement("template");
      return s3.innerHTML = t3, s3;
    }
  };
  function S2(t3, i5, s3 = t3, e4) {
    if (i5 === T)
      return i5;
    let h3 = void 0 !== e4 ? s3._$Co?.[e4] : s3._$Cl;
    const o4 = c3(i5) ? void 0 : i5._$litDirective$;
    return h3?.constructor !== o4 && (h3?._$AO?.(false), void 0 === o4 ? h3 = void 0 : (h3 = new o4(t3), h3._$AT(t3, s3, e4)), void 0 !== e4 ? (s3._$Co ??= [])[e4] = h3 : s3._$Cl = h3), void 0 !== h3 && (i5 = S2(t3, h3._$AS(t3, i5.values), h3, e4)), i5;
  }
  var M = class {
    constructor(t3, i5) {
      this._$AV = [], this._$AN = void 0, this._$AD = t3, this._$AM = i5;
    }
    get parentNode() {
      return this._$AM.parentNode;
    }
    get _$AU() {
      return this._$AM._$AU;
    }
    u(t3) {
      const { el: { content: i5 }, parts: s3 } = this._$AD, e4 = (t3?.creationScope ?? r3).importNode(i5, true);
      C.currentNode = e4;
      let h3 = C.nextNode(), o4 = 0, n4 = 0, l3 = s3[0];
      for (; void 0 !== l3; ) {
        if (o4 === l3.index) {
          let i6;
          2 === l3.type ? i6 = new R(h3, h3.nextSibling, this, t3) : 1 === l3.type ? i6 = new l3.ctor(h3, l3.name, l3.strings, this, t3) : 6 === l3.type && (i6 = new z(h3, this, t3)), this._$AV.push(i6), l3 = s3[++n4];
        }
        o4 !== l3?.index && (h3 = C.nextNode(), o4++);
      }
      return C.currentNode = r3, e4;
    }
    p(t3) {
      let i5 = 0;
      for (const s3 of this._$AV)
        void 0 !== s3 && (void 0 !== s3.strings ? (s3._$AI(t3, s3, i5), i5 += s3.strings.length - 2) : s3._$AI(t3[i5])), i5++;
    }
  };
  var R = class _R {
    get _$AU() {
      return this._$AM?._$AU ?? this._$Cv;
    }
    constructor(t3, i5, s3, e4) {
      this.type = 2, this._$AH = E, this._$AN = void 0, this._$AA = t3, this._$AB = i5, this._$AM = s3, this.options = e4, this._$Cv = e4?.isConnected ?? true;
    }
    get parentNode() {
      let t3 = this._$AA.parentNode;
      const i5 = this._$AM;
      return void 0 !== i5 && 11 === t3?.nodeType && (t3 = i5.parentNode), t3;
    }
    get startNode() {
      return this._$AA;
    }
    get endNode() {
      return this._$AB;
    }
    _$AI(t3, i5 = this) {
      t3 = S2(this, t3, i5), c3(t3) ? t3 === E || null == t3 || "" === t3 ? (this._$AH !== E && this._$AR(), this._$AH = E) : t3 !== this._$AH && t3 !== T && this._(t3) : void 0 !== t3._$litType$ ? this.$(t3) : void 0 !== t3.nodeType ? this.T(t3) : u2(t3) ? this.k(t3) : this._(t3);
    }
    O(t3) {
      return this._$AA.parentNode.insertBefore(t3, this._$AB);
    }
    T(t3) {
      this._$AH !== t3 && (this._$AR(), this._$AH = this.O(t3));
    }
    _(t3) {
      this._$AH !== E && c3(this._$AH) ? this._$AA.nextSibling.data = t3 : this.T(r3.createTextNode(t3)), this._$AH = t3;
    }
    $(t3) {
      const { values: i5, _$litType$: s3 } = t3, e4 = "number" == typeof s3 ? this._$AC(t3) : (void 0 === s3.el && (s3.el = N.createElement(P(s3.h, s3.h[0]), this.options)), s3);
      if (this._$AH?._$AD === e4)
        this._$AH.p(i5);
      else {
        const t4 = new M(e4, this), s4 = t4.u(this.options);
        t4.p(i5), this.T(s4), this._$AH = t4;
      }
    }
    _$AC(t3) {
      let i5 = A.get(t3.strings);
      return void 0 === i5 && A.set(t3.strings, i5 = new N(t3)), i5;
    }
    k(t3) {
      a2(this._$AH) || (this._$AH = [], this._$AR());
      const i5 = this._$AH;
      let s3, e4 = 0;
      for (const h3 of t3)
        e4 === i5.length ? i5.push(s3 = new _R(this.O(l2()), this.O(l2()), this, this.options)) : s3 = i5[e4], s3._$AI(h3), e4++;
      e4 < i5.length && (this._$AR(s3 && s3._$AB.nextSibling, e4), i5.length = e4);
    }
    _$AR(t3 = this._$AA.nextSibling, i5) {
      for (this._$AP?.(false, true, i5); t3 && t3 !== this._$AB; ) {
        const i6 = t3.nextSibling;
        t3.remove(), t3 = i6;
      }
    }
    setConnected(t3) {
      void 0 === this._$AM && (this._$Cv = t3, this._$AP?.(t3));
    }
  };
  var k = class {
    get tagName() {
      return this.element.tagName;
    }
    get _$AU() {
      return this._$AM._$AU;
    }
    constructor(t3, i5, s3, e4, h3) {
      this.type = 1, this._$AH = E, this._$AN = void 0, this.element = t3, this.name = i5, this._$AM = e4, this.options = h3, s3.length > 2 || "" !== s3[0] || "" !== s3[1] ? (this._$AH = Array(s3.length - 1).fill(new String()), this.strings = s3) : this._$AH = E;
    }
    _$AI(t3, i5 = this, s3, e4) {
      const h3 = this.strings;
      let o4 = false;
      if (void 0 === h3)
        t3 = S2(this, t3, i5, 0), o4 = !c3(t3) || t3 !== this._$AH && t3 !== T, o4 && (this._$AH = t3);
      else {
        const e5 = t3;
        let n4, r5;
        for (t3 = h3[0], n4 = 0; n4 < h3.length - 1; n4++)
          r5 = S2(this, e5[s3 + n4], i5, n4), r5 === T && (r5 = this._$AH[n4]), o4 ||= !c3(r5) || r5 !== this._$AH[n4], r5 === E ? t3 = E : t3 !== E && (t3 += (r5 ?? "") + h3[n4 + 1]), this._$AH[n4] = r5;
      }
      o4 && !e4 && this.j(t3);
    }
    j(t3) {
      t3 === E ? this.element.removeAttribute(this.name) : this.element.setAttribute(this.name, t3 ?? "");
    }
  };
  var H = class extends k {
    constructor() {
      super(...arguments), this.type = 3;
    }
    j(t3) {
      this.element[this.name] = t3 === E ? void 0 : t3;
    }
  };
  var I = class extends k {
    constructor() {
      super(...arguments), this.type = 4;
    }
    j(t3) {
      this.element.toggleAttribute(this.name, !!t3 && t3 !== E);
    }
  };
  var L = class extends k {
    constructor(t3, i5, s3, e4, h3) {
      super(t3, i5, s3, e4, h3), this.type = 5;
    }
    _$AI(t3, i5 = this) {
      if ((t3 = S2(this, t3, i5, 0) ?? E) === T)
        return;
      const s3 = this._$AH, e4 = t3 === E && s3 !== E || t3.capture !== s3.capture || t3.once !== s3.once || t3.passive !== s3.passive, h3 = t3 !== E && (s3 === E || e4);
      e4 && this.element.removeEventListener(this.name, this, s3), h3 && this.element.addEventListener(this.name, this, t3), this._$AH = t3;
    }
    handleEvent(t3) {
      "function" == typeof this._$AH ? this._$AH.call(this.options?.host ?? this.element, t3) : this._$AH.handleEvent(t3);
    }
  };
  var z = class {
    constructor(t3, i5, s3) {
      this.element = t3, this.type = 6, this._$AN = void 0, this._$AM = i5, this.options = s3;
    }
    get _$AU() {
      return this._$AM._$AU;
    }
    _$AI(t3) {
      S2(this, t3);
    }
  };
  var j = t2.litHtmlPolyfillSupport;
  j?.(N, R), (t2.litHtmlVersions ??= []).push("3.2.1");
  var B = (t3, i5, s3) => {
    const e4 = s3?.renderBefore ?? i5;
    let h3 = e4._$litPart$;
    if (void 0 === h3) {
      const t4 = s3?.renderBefore ?? null;
      e4._$litPart$ = h3 = new R(i5.insertBefore(l2(), t4), t4, void 0, s3 ?? {});
    }
    return h3._$AI(t3), h3;
  };

  // node_modules/lit-element/lit-element.js
  var r4 = class extends b {
    constructor() {
      super(...arguments), this.renderOptions = { host: this }, this._$Do = void 0;
    }
    createRenderRoot() {
      const t3 = super.createRenderRoot();
      return this.renderOptions.renderBefore ??= t3.firstChild, t3;
    }
    update(t3) {
      const s3 = this.render();
      this.hasUpdated || (this.renderOptions.isConnected = this.isConnected), super.update(t3), this._$Do = B(s3, this.renderRoot, this.renderOptions);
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

  // src/selection-element-editor.js
  var SelectionElementEditor = class extends r4 {
    static get properties() {
      return {
        selection: { type: Array },
        default_language: { type: String },
        second_language: { type: String }
      };
    }
    constructor() {
      super();
      this.selection = [];
      this.default_language = "en";
      this.second_language = "zh";
      this.attachShadow({ mode: "open" });
    }
    updateLanguages(language) {
      this.default_language = language.default_language;
      this.second_language = language.second_language;
      this.requestUpdate();
    }
    // Add this setter to handle initialization with data
    set data(value) {
      if (value && Array.isArray(value)) {
        this.selection = JSON.parse(JSON.stringify(value));
        this.selection = this.selection.map((item) => ({
          name: item.name || { en: "", zh: "" },
          description: item.description || { en: "", zh: "" },
          price: item.price || "",
          selection: Array.isArray(item.selection) ? item.selection.map((subItem) => ({
            name: subItem.name || { en: "", zh: "" },
            description: subItem.description || { en: "", zh: "" },
            price: subItem.price || ""
          })) : []
        }));
        this.requestUpdate();
      }
    }
    // Add getter to retrieve current data
    get data() {
      return this.getCleanedSelection();
    }
    static get styles() {
      return i`
      :host {
        display: block;
        padding: 16px;
        border: 1px solid grey;
        border-radius: 4px;
        background-color: lightgrey;
      }
      .form-group {
        margin-bottom: 16px;
      }
      .inline-inputs, .sub-align {
        display: flex;
        gap: 8px;
      }
      .inline-inputs input, .sub-align button {
        flex: 1;
      }
      label {
        display: block;
        font-weight: bold;
        margin-bottom: 4px;
      }
      input, select {
        width: 100%;
        padding: 8px;
        margin-bottom: 8px;
        box-sizing: border-box;
        font-size: 14px;
        border-radius: 8px;
      }
      .items {
        margin-top: 16px;
        display: flex;
        flex-wrap: wrap;
        gap: 8px;
      }
      .item {
        padding: 8px;
        border: 1px solid #ccc;
        border-radius: 4px;
        background-color: #fff;
        cursor: pointer;
        text-align: center;
      }
      .sub-item {
        margin-left: 16px;
        padding: 8px;
        border: 1px dashed #ccc;
        border-radius: 4px;
        background-color: #f9f9f9;
      }
      button {
        background-color: #6200ee;
        color: white;
        border: none;
        padding: 12px;
        border-radius: 6px;
        cursor: pointer;
      }
      button:hover {
        background-color: #3700b3;
      }


      .item-bar {
        padding: 10px;
        border-bottom: 1px solid #ddd;
        cursor: pointer;
        font-size: 16px;
        font-weight: bold;
        color: #333;
        display: flex;
        align-items: center;
        justify-content: space-between;
        transition: background-color 0.3s;
      }

      .item-bar:hover {
        background-color: #f7f7f7;
      }

      .item-content {
        padding: 0;
        color: #555;
        height: 0;
        opacity: 0;
        overflow: hidden;
        transition: all 0.3s ease;
      }

      .item-content.open {
        height: auto;
        opacity: 1;
        padding: 15px;
    }

      /* Circle arrow styling */
      .chevron {
        display: flex;
        justify-content: center;
        align-items: center;
        width: 20px;
        height: 20px;
        border: 1px solid #ccc;
        border-radius: 50%;
        font-size: 12px;
        line-height: 1;
        transform: rotate(0deg);
        transition: background-color 0.3s;
      }

      .chevron.open {
        transform: rotate(90deg);
    }

    `;
    }
    handleLanguageChange(e4, field) {
      this[field] = e4.target.value;
    }
    handleInputChange(e4, index, field, lang) {
      const updatedSelection = [...this.selection];
      if (!updatedSelection[index][field]) {
        updatedSelection[index][field] = {};
      }
      updatedSelection[index][field][lang] = e4.target.value;
      this.selection = updatedSelection;
    }
    handlePriceChange(e4, index) {
      const updatedSelection = [...this.selection];
      updatedSelection[index].price = e4.target.value;
      this.selection = updatedSelection;
    }
    handleSubItemInputChange(e4, index, subIndex, field, lang) {
      const updatedSelection = [...this.selection];
      if (field === "price") {
        updatedSelection[index].selection[subIndex][field] = e4.target.value;
      } else {
        if (!updatedSelection[index].selection[subIndex][field]) {
          updatedSelection[index].selection[subIndex][field] = {};
        }
        updatedSelection[index].selection[subIndex][field][lang] = e4.target.value;
      }
      this.selection = updatedSelection;
    }
    // selection item template
    getSelectionItemTemplete() {
      const en = this.default_language;
      const zh = this.second_language;
      const LangKey = {};
      LangKey[en] = "";
      LangKey[zh] = "";
      const itemTemplate = {
        name: { ...LangKey },
        description: { ...LangKey },
        price: "",
        selection: []
      };
      return itemTemplate;
    }
    getItemTemplate() {
      const en = this.default_language;
      const zh = this.second_language;
      const LangKey = {};
      LangKey[en] = "";
      LangKey[zh] = "";
      const itemTemplate = {
        name: { ...LangKey },
        description: { ...LangKey },
        price: ""
      };
      return itemTemplate;
    }
    handleAddSelection() {
      this.selection = [
        ...this.selection,
        this.getSelectionItemTemplete()
      ];
    }
    handleRemoveSelection(index) {
      const updatedSelection = [...this.selection];
      updatedSelection.splice(index, 1);
      this.selection = updatedSelection;
    }
    handleAddSubItem(index) {
      const updatedSelection = [...this.selection];
      updatedSelection[index].selection.push(this.getItemTemplate());
      this.selection = updatedSelection;
    }
    handleRemoveSubItem(index, subIndex) {
      const updatedSelection = [...this.selection];
      updatedSelection[index].selection.splice(subIndex, 1);
      this.selection = updatedSelection;
    }
    getCleanedSelection() {
      return this.selection.map((item) => {
        const cleanedItem = { ...item };
        if (cleanedItem.selection.length === 0) {
          delete cleanedItem.selection;
        }
        return cleanedItem;
      });
    }
    getSelection() {
      return this.selection;
    }
    handleItemClick(index, e4) {
      e4.stopPropagation();
      const itemBar = e4.currentTarget;
      const content = itemBar.nextElementSibling;
      const chevron = itemBar.querySelector(".chevron");
      content.classList.toggle("open");
      chevron.classList.toggle("open");
    }
    saveSelection() {
      console.log("Cleaned Selection:", JSON.stringify(this.getCleanedSelection()));
      console.log("save-selection event dispatched");
      this.dispatchEvent(
        new CustomEvent("save-selection", {
          detail: {
            selection: this.getCleanedSelection()
          }
        })
      );
    }
    render() {
      return x`
        <h4>Selection Item Editor</h4>
       
      ${this.selection.map(
        (item, index) => x`

        <div class="item-bar" @click=${(e4) => this.handleItemClick(index, e4)}>
            <span>${item.name[this.default_language] || "New Item"}</span>
            <span class="chevron">▶</span>
        </div>
        <div class="item-content">

            <div class="form-group">
              <label>Item Name</label>
              <div class="inline-inputs">
                <input
                  type="text"
                  placeholder="${this.default_language.toUpperCase()}"
                  .value=${item.name[this.default_language] || ""}
                  @input=${(e4) => this.handleInputChange(e4, index, "name", this.default_language)}
                />
                <input
                  type="text"
                  placeholder="${this.second_language.toUpperCase()}"
                  .value=${item.name[this.second_language] || ""}
                  @input=${(e4) => this.handleInputChange(e4, index, "name", this.second_language)}
                />
              </div>
              <label>Description</label>
              <div class="inline-inputs">
                <input
                  type="text"
                  placeholder="${this.default_language.toUpperCase()}"
                  .value=${item.description[this.default_language] || ""}
                  @input=${(e4) => this.handleInputChange(e4, index, "description", this.default_language)}
                />
                <input
                  type="text"
                  placeholder="${this.second_language.toUpperCase()}"
                  .value=${item.description[this.second_language] || ""}
                  @input=${(e4) => this.handleInputChange(e4, index, "description", this.second_language)}
                />
              </div>
              <label>Price</label>
              <input
                type="text"
                .value=${item.price || ""}
                @input=${(e4) => this.handlePriceChange(e4, index)}
              />
              ${item.selection.map(
          (subItem, subIndex) => x`
                  <div class="sub-item">
                    <label>Sub-Item Name</label>
                    <div class="inline-inputs">
                      <input
                        type="text"
                        placeholder="${this.default_language.toUpperCase()}"
                        .value=${subItem.name[this.default_language] || ""}
                        @input=${(e4) => this.handleSubItemInputChange(e4, index, subIndex, "name", this.default_language)}
                      />
                      <input
                        type="text"
                        placeholder="${this.second_language.toUpperCase()}"
                        .value=${subItem.name[this.second_language] || ""}
                        @input=${(e4) => this.handleSubItemInputChange(e4, index, subIndex, "name", this.second_language)}
                      />
                    </div>
                    <label>Price</label>
                    <input
                      type="text"
                      .value=${subItem.price || ""}
                      @input=${(e4) => this.handleSubItemInputChange(e4, index, subIndex, "price", "")}
                    />
                    <button @click=${() => this.handleRemoveSubItem(index, subIndex)}>
                      Remove Sub-Item
                    </button>
                  </div>

                  
                `
        )}
              <button @click=${() => this.handleAddSubItem(index)}>
                Add Sub-Item
              </button>
              <button @click=${() => this.handleRemoveSelection(index)}>
                Remove Item
              </button>
            </div>
        </div>
        `
      )}

      <div class="sub-align">
        <button @click=${this.handleAddSelection}>
          Add Item
        </button>
        <button @click=${() => this.saveSelection()}>
          Save Changes
        </button>
      </div>
      
    `;
    }
  };
  customElements.define("selection-element-editor", SelectionElementEditor);

  // src/item-element-editor.js
  var ItemElementEditor = class extends r4 {
    static get properties() {
      return {
        item: { type: Object },
        default_language: { type: String },
        second_language: { type: String },
        languages: { type: Object }
      };
    }
    constructor() {
      super();
      this.item = {
        name: { en: "", zh: "" },
        description: { en: "", zh: "" },
        price: "",
        image_url: "",
        selection: [],
        choice: {}
      };
      this.default_language = "en";
      this.second_language = "zh";
      this.languages = { default_language: "en", second_language: "zh" };
    }
    updateLanguages(languages) {
      this.default_language = languages.default_language;
      this.second_language = languages.second_language;
      this.languages = languages;
      this.requestUpdate();
    }
    set data(value) {
      if (value && typeof value === "object") {
        this.item = JSON.parse(JSON.stringify({
          name: value.name || { en: "", zh: "" },
          description: value.description || { en: "", zh: "" },
          price: value.price || "",
          image_url: value.image_url || "",
          selection: value.selection || [],
          choice: value.choice || {}
        }));
        this.updateComplete.then(() => {
          if (this.item.selection && this.item.selection.length > 0) {
            this.initializeSelectionEditor();
          }
          if (this.item.choice && Object.keys(this.item.choice).length > 0) {
            this.initializeChoiceEditor();
          }
        });
        this.requestUpdate();
      }
    }
    // Add getter for consistency
    get data() {
      return this.item;
    }
    initializeSelectionEditor() {
      const editorContainer = this.shadowRoot.querySelector(".selection-editor-container");
      editorContainer.innerHTML = "";
      const container = document.createElement("div");
      container.className = "editor-container";
      const selectionEditor = document.createElement("selection-element-editor");
      selectionEditor.data = this.item.selection;
      selectionEditor.updateLanguages(this.languages);
      selectionEditor.addEventListener("save-selection", (e4) => {
        this.item.selection = e4.detail.selection;
        console.log("Received save-selection event Updated item selection:", this.item.selection);
        console.log("Check the Updated item:", this.item);
        this.requestUpdate();
      });
      const removeButton = document.createElement("button");
      removeButton.textContent = "Remove Selection";
      removeButton.className = "remove";
      removeButton.addEventListener("click", () => this.handleRemoveSelection());
      container.appendChild(selectionEditor);
      container.appendChild(removeButton);
      editorContainer.appendChild(container);
    }
    initializeChoiceEditor() {
      const editorContainer = this.shadowRoot.querySelector(".choice-editor-container");
      editorContainer.innerHTML = "";
      const container = document.createElement("div");
      container.className = "editor-container";
      const choiceEditor = document.createElement("choice-element-editor");
      choiceEditor.data = this.item.choice;
      choiceEditor.updateLanguages(this.languages);
      choiceEditor.addEventListener("save-choice", (e4) => {
        this.item.choice = e4.detail.choice;
        console.log("Received save-choice event Updated item choice:", this.item.choice);
        console.log("Check the Updated item:", this.item);
        this.requestUpdate();
      });
      const removeButton = document.createElement("button");
      removeButton.textContent = "Remove Choice";
      removeButton.className = "remove";
      removeButton.addEventListener("click", () => this.handleRemoveChoice());
      container.appendChild(choiceEditor);
      container.appendChild(removeButton);
      editorContainer.appendChild(container);
    }
    static get styles() {
      return i`
      :host {
        display: block;
        padding: 4px;
        border: 1px solid grey;
        border-radius: 4px;
        background-color: lightgrey;
      }
      .form-group {
        margin-bottom: 16px;
      }
      .inline-inputs {
        display: flex;
        gap: 8px;
      }
      .inline-inputs input {
        flex: 1;
      }
      label {
        display: block;
        font-weight: bold;
        margin-bottom: 4px;
      }
      input, select {
        width: 100%;
        padding: 8px;
        margin-bottom: 8px;
        box-sizing: border-box;
        font-size: 14px;
      }
      .add-button {
        background-color: green;
        align-text: center;
        font-size: 16px;
        width: 100%;
        color: white;
        border: none;
        padding: 12px;
        border-radius: 4px;
        cursor: pointer;
        margin-right: 8px;
      }

      button {
        background-color: #6200ee;
        color: white;
        border: none;
        padding: 10px;
        border-radius: 4px;
        cursor: pointer;
        margin-right: 8px;
      }
      button:hover {
        background-color: #3700b3;
      }
      button.remove {
        background-color: #dc3545;
      }
      button.remove:hover {
        background-color: #c82333;
      }
      .editor-container {
        margin-top: 10px;
      }
      .remove {
        margin-top: 10px;
      }

      .one-line-input {
        display: flex;
        gap: 8px;
      }

      .one-line-input div {
        flex: 1;
      }

      .button-container {
        display: flex;
        gap: 8px;
        background: #f5f5f5;
      }
      .button-container button {
          flex: 1;
      }
      
      .save-button {
          background-color: #4CAF50;
          align-text: center;
          font-size: 16px;
          width: 100%;
          color: white;
          border: none;
          padding: 12px;
          border-radius: 8px;
          cursor: pointer;
      }
      
      .delete-button {
          background-color: #f44336;
          align-text: center;
          font-size: 16px;
          width: 100%;
          color: white;
          border: none;
          padding: 12px;
          border-radius: 8px;
          cursor: pointer;
      }
      
    `;
    }
    handleInputChange(e4, field, lang) {
      if (!this.item[field]) {
        this.item[field] = {};
      }
      this.item[field][lang] = e4.target.value;
      this.requestUpdate();
    }
    handlePriceChange(e4) {
      this.item.price = e4.target.value;
      this.requestUpdate();
    }
    handleImageChange(e4) {
      this.item.image_url = e4.target.value;
      this.requestUpdate();
    }
    handleAddSelection() {
      const editorContainer = this.shadowRoot.querySelector(".selection-editor-container");
      editorContainer.innerHTML = "";
      if (!this.item.selection.length) {
        this.item.selection = [];
      }
      const container = document.createElement("div");
      container.className = "editor-container";
      const selectionEditor = document.createElement("selection-element-editor");
      selectionEditor.data = this.item.selection || [];
      selectionEditor.updateLanguages(this.languages);
      selectionEditor.addEventListener("save-selection", (e4) => {
        this.item.selection = e4.detail.selection;
        this.requestUpdate();
      });
      const removeButton = document.createElement("button");
      removeButton.textContent = "Remove Selection";
      removeButton.className = "remove";
      removeButton.addEventListener("click", () => this.handleRemoveSelection());
      container.appendChild(selectionEditor);
      container.appendChild(removeButton);
      editorContainer.appendChild(container);
    }
    handleRemoveSelection() {
      this.item.selection = [];
      const editorContainer = this.shadowRoot.querySelector(".selection-editor-container");
      editorContainer.innerHTML = "";
      this.requestUpdate();
    }
    handleAddChoice() {
      const editorContainer = this.shadowRoot.querySelector(".choice-editor-container");
      editorContainer.innerHTML = "";
      if (Object.keys(this.item.choice).length === 0) {
        this.item.choice = {};
      }
      const container = document.createElement("div");
      container.className = "editor-container";
      const choiceEditor = document.createElement("choice-element-editor");
      choiceEditor.data = this.item.choice || {};
      choiceEditor.updateLanguages(this.languages);
      choiceEditor.addEventListener("save-choice", (e4) => {
        console.log("Received choice data:", e4.detail);
        this.item.choice = e4.detail.choice;
        console.log("Updated item choice:", this.item.choice);
        this.requestUpdate();
      });
      container.appendChild(choiceEditor);
      const removeButton = document.createElement("button");
      removeButton.textContent = "Remove Choice";
      removeButton.className = "remove";
      removeButton.addEventListener("click", () => this.handleRemoveChoice());
      container.appendChild(removeButton);
      editorContainer.appendChild(container);
    }
    handleRemoveChoice() {
      this.item.choice = {};
      const editorContainer = this.shadowRoot.querySelector(".choice-editor-container");
      editorContainer.innerHTML = "";
      this.requestUpdate();
    }
    saveItem() {
      const cleanItem = { ...this.item };
      if (cleanItem.selection && Array.isArray(cleanItem.selection) && cleanItem.selection.length === 0) {
        delete cleanItem.selection;
      }
      if (cleanItem.choice && typeof cleanItem.choice === "object" && Object.keys(cleanItem.choice).length === 0) {
        delete cleanItem.choice;
      }
      console.log("Save Item fire save-item event ==>Item data now is: ", cleanItem);
      this.dispatchEvent(new CustomEvent("save-item", { detail: { item: cleanItem } }));
    }
    deleteItem() {
      console.log("Delete Item fire delete-item event ==>Item data now is: ", this.item);
      this.dispatchEvent(new CustomEvent("delete-item", { detail: { item: this.item } }));
    }
    render() {
      return x`
      <div class="form-group">
        <label>Item Name</label>
        <div class="inline-inputs">
          <input
            type="text"
            placeholder="${this.default_language.toUpperCase()}"
            .value=${this.item.name[this.default_language] || ""}
            @input=${(e4) => this.handleInputChange(e4, "name", this.default_language)}
          />
          <input
            type="text"
            placeholder="${this.second_language.toUpperCase()}"
            .value=${this.item.name[this.second_language] || ""}
            @input=${(e4) => this.handleInputChange(e4, "name", this.second_language)}
          />
        </div>
      </div>

      <div class="form-group">
        <label>Description</label>
        <div class="inline-inputs">
          <input
            type="text"
            placeholder="${this.default_language.toUpperCase()}"
            .value=${this.item.description[this.default_language] || ""}
            @input=${(e4) => this.handleInputChange(e4, "description", this.default_language)}
          />
          <input
            type="text"
            placeholder="${this.second_language.toUpperCase()}"
            .value=${this.item.description[this.second_language] || ""}
            @input=${(e4) => this.handleInputChange(e4, "description", this.second_language)}
          />
        </div>
      </div>

      <div class="form-group">
        <div class="one-line-input">
          <div>
            <label>Price</label>
            <input
              type="text"
              .value=${this.item.price || ""}
              @input=${this.handlePriceChange}
            />
          </div>
          <div>
            <label>Image URL</label>
            <input
              type="text"
              .value=${this.item.image_url || ""}
              @input=${this.handleImageChange}
            />
          </div> 
        </div>
      </div>

      <div class="form-group">
        <button class="add-button" @click=${this.handleAddSelection}>Add Selection</button>
        <div class="selection-editor-container"></div>
      </div>

      <div class="form-group">
        <button class="add-button" @click=${this.handleAddChoice}>Add Choice</button>
        <div class="choice-editor-container"></div>
      </div>

      
      <div class="button-container">                        
        <button class="delete-button" @click=${this.deleteItem}>Delete Item</button>                        
        <button class="save-button" @click=${this.saveItem}>Save Changes</button>                    
      </div>
    `;
    }
  };
  customElements.define("item-element-editor", ItemElementEditor);

  // src/category-item-editor.js
  var CategoryItemEditor = class extends r4 {
    static get properties() {
      return {
        category: { type: Object },
        language: { type: String },
        secondaryLanguage: { type: String }
      };
    }
    constructor() {
      super();
      this.category = {
        name: { en: "", zh: "" },
        description: { en: "", zh: "" },
        image_url: "",
        control_attribute: {
          in_store_only: false,
          online_available: true
        },
        selection: [],
        item: [],
        children: []
      };
      this.language = "en";
      this.secondaryLanguage = "zh";
    }
    // Add this to handle external category data updates
    set data(value) {
      this.category = value || this.category;
      this.requestUpdate();
      this.initializeChildEditors();
    }
    initializeChildEditors() {
      this.updateComplete.then(() => {
        const editorContainer = this.shadowRoot.querySelector(".child-editors-container");
        if (!editorContainer)
          return;
        editorContainer.innerHTML = "<h3>Child Editors</h3>";
        if (this.category.selection && this.category.selection.length > 0) {
          const selectionEditor = document.createElement("selection-element-editor");
          selectionEditor.data = this.category.selection;
          selectionEditor.addEventListener("save-selection", (e4) => {
            this.category.selection = e4.detail.selection;
            this.requestUpdate();
          });
          const selectionContainer = document.createElement("div");
          selectionContainer.className = "editor-section";
          selectionContainer.appendChild(selectionEditor);
          const removeBtn = document.createElement("button");
          removeBtn.textContent = "Remove Selection Editor";
          removeBtn.onclick = () => {
            this.category.selection = [];
            selectionContainer.remove();
            this.requestUpdate();
          };
          selectionContainer.appendChild(removeBtn);
          editorContainer.appendChild(selectionContainer);
        }
        if (this.category.item && this.category.item.length > 0) {
          const itemEditor = document.createElement("item-element-editor");
          itemEditor.data = this.category.item[0];
          itemEditor.addEventListener("save-item", (e4) => {
            this.category.item[0] = e4.detail.item;
            this.requestUpdate();
          });
          const itemContainer = document.createElement("div");
          itemContainer.className = "editor-section";
          itemContainer.appendChild(itemEditor);
          const removeBtn = document.createElement("button");
          removeBtn.textContent = "Remove Item Editor";
          removeBtn.onclick = () => {
            this.category.item = [];
            itemContainer.remove();
            this.requestUpdate();
          };
          itemContainer.appendChild(removeBtn);
          editorContainer.appendChild(itemContainer);
        }
      });
    }
    static get styles() {
      return i`
      :host {
        display: block;
        padding: 16px;
        border: 1px solid grey;
        border-radius: 4px;
        background-color: lightgrey;
      }
      .form-group {
        margin-bottom: 16px;
      }
      .inline-inputs {
        display: flex;
        justify-content: space-between;
        gap: 8px;
      }
      .inline-inputs input {
        flex: 1;
      }
      label {
        display: block;
        font-weight: bold;
        margin-bottom: 4px;
      }
      input, select {
        width: 100%;
        padding: 8px;
        margin-bottom: 8px;
        box-sizing: border-box;
        font-size: 14px;
      }
      button {
        background-color: #6200ee;
        color: white;
        border: none;
        padding: 10px;
        border-radius: 4px;
        cursor: pointer;
      }
      button:hover {
        background-color: #3700b3;
      }
    `;
    }
    handleLanguageChange(e4, field) {
      this[field] = e4.target.value;
    }
    handleInputChange(e4, field, lang) {
      if (!this.category[field]) {
        this.category[field] = {};
      }
      this.category[field][lang] = e4.target.value;
      this.requestUpdate();
    }
    handleControlAttributeChange(e4, field) {
      this.category.control_attribute[field] = e4.target.checked;
      this.requestUpdate();
    }
    handleAddChildEditor(type) {
      const editorContainer = this.shadowRoot.querySelector(".child-editors-container");
      if (type === "selection" && !this.category.selection.length) {
        const selectionEditor = document.createElement("selection-element-editor");
        selectionEditor.addEventListener("save-selection", (e4) => {
          this.category.selection = e4.detail.selection;
          this.requestUpdate();
        });
        const container = document.createElement("div");
        container.className = "editor-section";
        container.appendChild(selectionEditor);
        const removeBtn = document.createElement("button");
        removeBtn.textContent = "Remove Selection Editor";
        removeBtn.onclick = () => {
          this.category.selection = [];
          container.remove();
          this.requestUpdate();
        };
        container.appendChild(removeBtn);
        editorContainer.appendChild(container);
      }
      if (type === "item" && !this.category.item.length) {
        const itemEditor = document.createElement("item-element-editor");
        itemEditor.addEventListener("save-item", (e4) => {
          this.category.item = e4.detail.item;
          this.requestUpdate();
        });
        const container = document.createElement("div");
        container.className = "editor-section";
        container.appendChild(itemEditor);
        const removeBtn = document.createElement("button");
        removeBtn.textContent = "Remove Item Editor";
        removeBtn.onclick = () => {
          this.category.item = [];
          container.remove();
          this.requestUpdate();
        };
        container.appendChild(removeBtn);
        editorContainer.appendChild(container);
      }
    }
    render() {
      return x`
      <h2>Category Editor</h2>
      <div class="form-group">
        <label for="language">Primary Language</label>
        <select id="language" .value=${this.language} @change=${(e4) => this.handleLanguageChange(e4, "language")}>
          <option value="en">English</option>
          <option value="zh">Chinese</option>
          <option value="es">Spanish</option>
          <option value="ja">Japanese</option>
        </select>
      </div>

      <div class="form-group">
        <label for="secondary-language">Secondary Language</label>
        <select id="secondary-language" .value=${this.secondaryLanguage} @change=${(e4) => this.handleLanguageChange(e4, "secondaryLanguage")}>
          <option value="zh">Chinese</option>
          <option value="es">Spanish</option>
          <option value="ja">Japanese</option>
          <option value="en">English</option>
        </select>
      </div>

      <div class="form-group">
        <label>Category Name</label>
        <div class="inline-inputs">
          <input
            type="text"
            placeholder="${this.language.toUpperCase()}"
            .value=${this.category.name[this.language] || ""}
            @input=${(e4) => this.handleInputChange(e4, "name", this.language)}
          />
          <input
            type="text"
            placeholder="${this.secondaryLanguage.toUpperCase()}"
            .value=${this.category.name[this.secondaryLanguage] || ""}
            @input=${(e4) => this.handleInputChange(e4, "name", this.secondaryLanguage)}
          />
        </div>
      </div>

      <div class="form-group">
        <label>Description</label>
        <div class="inline-inputs">
          <input
            type="text"
            placeholder="${this.language.toUpperCase()}"
            .value=${this.category.description[this.language] || ""}
            @input=${(e4) => this.handleInputChange(e4, "description", this.language)}
          />
          <input
            type="text"
            placeholder="${this.secondaryLanguage.toUpperCase()}"
            .value=${this.category.description[this.secondaryLanguage] || ""}
            @input=${(e4) => this.handleInputChange(e4, "description", this.secondaryLanguage)}
          />
        </div>
      </div>

      <div class="form-group">
        <label>Control Attributes</label>
        <div class="inline-inputs">
          <label>
            <input
              type="checkbox"
              .checked=${this.category.control_attribute.in_store_only}
              @change=${(e4) => this.handleControlAttributeChange(e4, "in_store_only")}
            />
            In Store Only
          </label>
          <label>
            <input
              type="checkbox"
              .checked=${this.category.control_attribute.online_available}
              @change=${(e4) => this.handleControlAttributeChange(e4, "online_available")}
            />
            Online Available
          </label>
        </div>
      </div>

      <div class="form-group child-editors-container">
        <h3>Child Editors</h3>
        <div class="btn-group">
          ${!(this.category.selection && this.category.selection.length) ? x`
            <button @click=${() => this.handleAddChildEditor("selection")}>
              Add Selection Editor
            </button>
          ` : ""}
          ${!(this.category.item && this.category.item.length) ? x`
            <button @click=${() => this.handleAddChildEditor("item")}>
              Add Item Editor
            </button>
          ` : ""}
        </div>
      </div>

      <button @click=${this.saveCategory}>Save Category</button>
    `;
    }
  };
  customElements.define("category-item-editor", CategoryItemEditor);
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
