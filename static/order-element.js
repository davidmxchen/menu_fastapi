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

  // src/order-item.js
  var OrderItem = class extends r4 {
    static get properties() {
      return {
        orderItem: { type: Object },
        language: { type: String }
      };
    }
    static get styles() {
      return i`
    :host {
      display: block;
      max-width: 400px;
      min-width: 300px;
      margin: 0 auto;
      padding: 8px;
      border: 1px solid #ccc;
      border-radius: 1px;
    }      
      .sub-items {
        padding-left: 1.2rem;
        padding-top: 0.2rem;
      }

      .container {
        display: flex;
        padding: 0.2rem;
        align-items: flex-start;
      }
      
      .details-container {
        display: flex;
        flex-direction: column;
        align-items: flex-start;
      }
      
      .title {
        display: flex;
        justify-content: space-between;
        align-items: center;
        font-size: 1.2rem;
        width: 100%;
      }
  
      .number {
        margin: 0;
        margin-right: 0.5rem; /* Add space between .number and .name */
        flex-shrink: 0;
      }
  
      .name {
        flex: 1;
        margin: 0;
        white-space: pre-wrap; /* Allow text to wrap to a new line */
        overflow-wrap: break-word; /* Break long words onto a new line */
        display: flex;
        flex-wrap: wrap;
      }
  
      .price {
        margin: 0;
        flex-shrink: 0;
        text-align: right;
      }
      
      .description {
        font-size: 0.8rem;
        white-space: pre-wrap;
        margin-bottom: 1rem;
      }
      
      .button-container {
        display: flex;
        justify-content: center;
        width: 100%;
      }

      .column-right {
        display: flex;
        justify-content: flex-end;
        align-items: center;
        margin-left: 16px;
      }

      .column-left {
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        margin-right: 16px;
      }

      .button {
        width: 36px;
        height: 36px;
        background-color: #f0f0f0;
        border: 1px solid #ccc;
        text-align: center;
        font-size: 24px;
        font-weight: bold;
        color: #555;
        cursor: pointer;
      }
      
    `;
    }
    constructor() {
      super();
      this.orderItem = {
        number: 1,
        order_item: {
          item: [{
            price: "",
            name: {
              en: "",
              zh: ""
            }
          }],
          price: ""
        },
        sub_items: [],
        price: 0
      };
      this.originalPrice = 0;
      this.language = "en";
    }
    willUpdate() {
      console.log("updated calling");
    }
    updated(changedProperties) {
      console.log("updated calling");
    }
    increaseQuantity() {
      this.orderItem = {
        ...this.orderItem,
        price: ((this.orderItem.number + 1) * (this.orderItem.price / this.orderItem.number)).toFixed(2),
        number: this.orderItem.number + 1
      };
      this.dispatchEvent(new CustomEvent("update-order-item", { detail: this.orderItem, bubbles: true, composed: true }));
    }
    decreaseQuantity() {
      if (this.orderItem.number > 1) {
        this.orderItem = {
          ...this.orderItem,
          price: (this.orderItem.price / this.orderItem.number * (this.orderItem.number - 1)).toFixed(2),
          number: this.orderItem.number - 1
        };
      } else {
        const event = new CustomEvent("remove-order-item", {
          detail: { delete: this.orderItem },
          bubbles: true,
          composed: true
        });
        this.dispatchEvent(event);
        return;
      }
      this.dispatchEvent(new CustomEvent("update-order-item", { detail: this.orderItem, bubbles: true, composed: true }));
    }
    render() {
      let templateResult = [];
      for (const item of this.orderItem.order_item.item) {
        templateResult.push(x`<span>${item.name[this.language]}</span><span>&nbsp;</span>`);
      }
      return x`

      <div class="container">

        <div class="column-left">
          <button class="button" @click="${this.increaseQuantity}">+</button>
          <button class="button" @click="${this.decreaseQuantity}">-</button>
        </div>

        <div class="details-container">
          <div class="title">
            <p class="number">${this.orderItem.number}</p>
            <p class="name">${templateResult}</p>
          </div>
          <div class="sub-items">
            ${this.orderItem.sub_items ? this.orderItem.sub_items.map(
        (subItem) => x`<div>
                    <span>${subItem.name[this.language]}</span>
                    <span>${subItem.price}</span>
                    
                    </div>`
      ) : ""}
          </div>
        </div>
        <div class="column-right">$${this.orderItem.price}</div>    

      </div>
        `;
    }
  };
  customElements.define("order-item", OrderItem);

  // src/order-items-element.js
  var OrderItemsElement = class extends r4 {
    static get properties() {
      return {
        orderItems: { type: Array }
      };
    }
    static get styles() {
      return i`
    :host {
      display: block;
    }
    h2 {
      font-size: 24px;
      margin-bottom: 16px;
    }
    `;
    }
    constructor() {
      super();
      this.orderItems = [];
    }
    // Render the list of <order-item> elements
    render() {
      return x`
    <h2>Order Items</h2>
    <div>
      ${this.orderItems.map(
        (orderItem) => x`<order-item .orderItem=${orderItem}></order-item>`
      )}
    </div>
  `;
    }
  };
  customElements.define("order-items-element", OrderItemsElement);

  // src/customer-element.js
  var CustomerElement = class extends r4 {
    static get properties() {
      return {
        order: { type: Object },
        orderType: { type: String },
        customerName: { type: String },
        phoneNumber: { type: String },
        streetAddress: { type: String },
        aptSuiteNumber: { type: String },
        city: { type: String },
        state: { type: String },
        zip: { type: String },
        paymentType: { type: String },
        cardName: { type: String },
        cardNumber: { type: String },
        expDate: { type: String },
        minAmt: { type: String },
        open: { type: Boolean }
      };
    }
    constructor() {
      super();
      this.order = {
        total: 20
      };
      this.orderType = "online_pick_up";
      this.customerName = "";
      this.phoneNumber = "";
      this.streetAddress = "";
      this.aptSuiteNumber = "";
      this.city = "";
      this.state = "";
      this.zip = "";
      this.paymentType = "charge";
      this.cardName = "";
      this.cardNumber = "";
      this.expDate = "";
      this.minAmt = 30;
      this.open = false;
    }
    static get styles() {
      return i`
    .overlay {
      display: none;
      position: fixed;
      top: 0;
      left: 0;
      width: 100%;
      height: 100%;
      background-color: rgba(0, 0, 0, 0.5);
      z-index: 999;
    }
    
    .visible.overlay {
      display: block;
    }


      .popup {
        display: none;
      }
      .visible.popup {
        display: block;
      }
      .container {
        max-width: 400px;
        min-width: 360px;
        margin: 0 auto;
      }   
      label {
        display: flex;
        justify-content: space-between;
        align-items: center;
        margin: 0.5rem 0;
      } 
      .section {
        width: 60%;
        padding: 0.5rem;
        font-size: 18px;
        box-sizing: border-box;
        margin-left: 0.5rem;
        border-radius: 4px;
      }
      .selection-item {
        display: flex;
        flex-direction: row;
        align-items: left;
        font-size: 20px;
        gap: 60px;
        padding: 0.5rem;
      }
      button {
        margin-top: 1rem;
        padding: 0.5rem 1rem;
        border-radius: 6px;
        background-color: #0077cc;
        color: white;
        border: 4px;
        cursor: pointer;
        font-size: 20px;
      }
      .popup {
        display: none;
        position: fixed;
        top: 50%;
        left: 50%;
        transform: translate(-50%, -50%);
        background-color: white;
        border: 1px solid #ccc;
        border-radius: 4px;
        z-index: 1000;
        box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);
        padding: 1rem;
        max-height: 80vh; /* Set a maximum height relative to the viewport height */
        overflow-y: auto; /* Make the content scrollable if it overflows the popup vertically */
        width: 100%; /* Set the width to 100% to occupy the full width of its parent */
        max-width: 400px; /* Set a maximum width for the popup */
      }

      button.cancel {
        background-color: #ccc;
      }
    `;
    }
    setOrder(order) {
      console.log("==>receive order for customer info", order);
      this.order = order;
      this.minAmt = this.order.business_info.delivery_minimum_amount;
    }
    openPopup() {
      this.shadowRoot.querySelector(".popup").classList.add("visible");
      this.shadowRoot.querySelector(".overlay").classList.add("visible");
      console.log("customer-element openPopup() calling, classList is: ", this.shadowRoot.querySelector(".popup").classList);
    }
    closePopup() {
      this.shadowRoot.querySelector(".popup").classList.remove("visible");
      this.shadowRoot.querySelector(".overlay").classList.remove("visible");
    }
    cancelClick() {
      this.closePopup();
      this.dispatchEvent(new CustomEvent("close-popup", {
        bubbles: true,
        composed: true
      }));
    }
    submitOrderClick() {
      const isValid = this.validate();
      if (isValid) {
        let street = this.streetAddress;
        if (this.aptSuiteNumber !== "") {
          street += ", " + this.aptSuiteNumber;
        }
        const phone = this.phoneNumber.replace(/\D+/g, "");
        const pnumber = phone.replace(/(\d{3})(\d{3})(\d{4})/, "$1-$2-$3");
        const exp_date = this.expDate;
        console.log("exp date==>" + this.expDate);
        const customerData = {
          order_type: this.orderType,
          name: this.customerName,
          phone: pnumber,
          street,
          city: this.city,
          state: this.state,
          zip: this.zip,
          payment_type: this.paymentType,
          card_name: this.cardName,
          card_number: this.cardNumber,
          exp_date
        };
        console.log("Order data:", JSON.stringify(customerData));
        this.dispatchEvent(new CustomEvent("update-customer-element", {
          detail: customerData,
          bubbles: true,
          // Enable event to bubble up through the DOM
          composed: true
          // Enable event to cross shadow DOM boundaries
        }));
        this.closePopup();
      }
    }
    validateCardExpiryDate(expiry) {
      const currentYear = (/* @__PURE__ */ new Date()).getFullYear() % 100;
      const currentMonth = (/* @__PURE__ */ new Date()).getMonth() + 1;
      const regex = /^(\d{2})\/?(\d{2})$/;
      const match = expiry.match(regex);
      if (match) {
        const month = parseInt(match[1], 10);
        const year = parseInt(match[2], 10);
        if (month >= 1 && month <= 12) {
          if (year > currentYear || year === currentYear && month > currentMonth) {
            return true;
          }
        }
      }
      return false;
    }
    validate() {
      if (this.orderType === "online_delivery" || this.orderType === "delivery") {
        const total = Number(this.order.total);
        const minTotal = Number(this.order.business_info.delivery_minimum_amount);
        if (total < minTotal) {
          alert("Your order total amount is less than the minimum delivery amount: $" + minTotal);
          return false;
        }
      }
      const phoneNumberRegex = /^(?:\d{3}-\d{3}-\d{4}|\d{10}|\(\d{3}\) \d{3}-\d{4}|\d{3} \d{3} \d{4})$/;
      const cardReg = /^(?:4[0-9]{12}(?:[0-9]{3})?|5[1-5][0-9]{14}|3[47][0-9]{13}|3(?:0[0-5]|[68][0-9])[0-9]{11}|6(?:011|5[0-9]{2})[0-9]{12}|(?:2131|1800|35\d{3})\d{11})$/;
      if (!this.customerName) {
        const event = new CustomEvent("show-popup", {
          detail: {
            message: "Please provide a valid name."
          },
          bubbles: true,
          composed: true
        });
        this.dispatchEvent(event);
        return false;
      }
      const pInput = this.phoneNumber.replace(/\D+/g, "");
      if (!(pInput.length === 10 || pInput.length == 7)) {
        const event = new CustomEvent("show-popup", {
          detail: {
            message: "Please provide a valid 10 digits phone number."
          },
          bubbles: true,
          composed: true
        });
        this.dispatchEvent(event);
        return false;
      }
      if (this.orderType === "online_delivery" && (!this.streetAddress || !this.city)) {
        const event = new CustomEvent("show-popup", {
          detail: {
            message: "Please provide a valid street address and city."
          },
          bubbles: true,
          composed: true
        });
        this.dispatchEvent(event);
        return false;
      }
      if (this.paymentType === "charge" && !this.cardName) {
        const event = new CustomEvent("show-popup", {
          detail: {
            message: "Please provide a valid Payment Info, Name, Number and Expiration Date."
          },
          bubbles: true,
          composed: true
        });
        this.dispatchEvent(event);
        return false;
      }
      if (this.paymentType === "charge" && !cardReg.test(this.cardNumber.replace(/-|\s+/g, ""))) {
        const event = new CustomEvent("show-popup", {
          detail: {
            message: "Please provide a valid card number."
          },
          bubbles: true,
          composed: true
        });
        this.dispatchEvent(event);
        return false;
      }
      if (this.paymentType === "charge" && !this.validateCardExpiryDate(this.expDate)) {
        const event = new CustomEvent("show-popup", {
          detail: {
            message: "Please provide a valid Expiration Date."
          },
          bubbles: true,
          composed: true
        });
        this.dispatchEvent(event);
        return false;
      }
      return true;
    }
    render() {
      return x`
    <div class="overlay" @click="${this.cancelClick}"></div>

    <div class="popup">
      <div class="container">
        <h3>Your Total Order Amount: ${this.order.total}</h3>
        <h2>Please Provide Your Information:</h2>
  
        <div class="selection-item">
            <div>
              <label>
                <input
                    type="radio"
                    name="orderType"
                    .checked="${this.orderType === "online_pick_up"}"
                    @change="${() => this.orderType = "online_pick_up"}"
                />
                Pick-up
              </label>
            </div>

            <div>
                <label>
                    <input
                        type="radio"
                        name="orderType"
                        .checked="${this.orderType === "online_delivery"}"
                        @change="${() => this.orderType = "online_delivery"}"
                    />
                    Delivery (Min. $${this.minAmt})
                </label>
            </div>
        </div>
  
        <label>
          Your Name:
          <input class="section" type="text" .value="${this.customerName}" @input="${(e4) => this.customerName = e4.target.value}" />
        </label>
  
        ${this.orderType === "online_pick_up" ? x`
          <label>
                Phone Number:
                <input class="section" type="tel" .value="${this.phoneNumber}" @input="${(e4) => this.phoneNumber = e4.target.value}" />               
          </label>
            ` : x`
              <label>
                Phone Number:
                <input class="section" type="tel" .value="${this.phoneNumber}" @input="${(e4) => this.phoneNumber = e4.target.value}" />               
                </label>
              <label>
                Street Address:
                <input class="section" type="text" .value="${this.streetAddress}" @input="${(e4) => this.streetAddress = e4.target.value}" />
              </label>
              <label>
                Apt/Suite#:
                <input class="section" type="text" .value="${this.aptSuiteNumber}" @input="${(e4) => this.aptSuiteNumber = e4.target.value}" />
              </label>
              <label>
                City:
                <input class="section" type="text" .value="${this.city}" @input="${(e4) => this.city = e4.target.value}" />
              </label>
              <label>
                State:
                <input class="section" type="text" .value="${this.state}" @input="${(e4) => this.state = e4.target.value}" />
              </label>
              <label>
                Zip:
                <input class="section" type="text" .value="${this.zip}" @input="${(e4) => this.zip = e4.target.value}" />
              </label>
            `}
        
      </div>

      
      <div class="container">
        <h2>Choose Payment Type</h2>
        <div class="selection-item">
            <div>
                <label>
                <input
                    type="radio"
                    name="paymentType"
                    .checked="${this.paymentType === "cash"}"
                    @change="${() => this.paymentType = "cash"}"
                />
                Cash
                </label>
            </div>

            <div>
                <label>
                    <input
                        type="radio"
                        name="paymentType"
                        .checked="${this.paymentType === "charge"}"
                        @change="${() => this.paymentType = "charge"}"
                    />
                    Charge
                </label>
            </div>
        </div>

        <div>
            ${this.paymentType === "charge" ? x`
                    <label>
                        Acc# Name:
                        <input class="section" type="tel" .value="${this.cardName}" @input="${(e4) => this.cardName = e4.target.value}" />               
                    </label>
                    <label>
                        Card Number:
                        <input class="section" type="tel" .value="${this.cardNumber}" @input="${(e4) => this.cardNumber = e4.target.value}" />               
                    </label>
                    <label>
                        Expiration Date:
                        <input class="section" type="tel" .value="${this.expDate}" @input="${(e4) => this.expDate = e4.target.value}" />               
                    </label>
                ` : x``}
        </div>
        <label>
          <button @click="${this.submitOrderClick}">Submit</button>
          <button class="cancel" @click="${this.cancelClick}">Cancel</button>
        </label>
      </div>
    </div>
    `;
    }
  };
  customElements.define("customer-element", CustomerElement);

  // src/order-element.js
  var OrderElement = class extends r4 {
    static get properties() {
      return {
        order: { type: Object },
        orderItems: { type: Array },
        category: { type: Object },
        businessInfo: { type: Object },
        hasDiscount: { type: Boolean },
        discountAppliedAmount: { type: Number }
      };
    }
    constructor() {
      super();
      this.category = {};
      this.businessInfo = {};
      this.orderItems = [];
      this.hasDiscount = false;
      this.discountAppliedAmount = 0;
      this.order = {
        server_name: "John Smith",
        total_item: 3,
        unique_id: "1677600408582",
        discount_info: {},
        order_tracing_status: "RECEIVED",
        other_charge: {
          paid_out: false,
          amount: 0,
          other_charge_type: "PERCENT",
          name: "Charge",
          percent: 0
        },
        order_time: 1677600408582,
        table_name: "A1",
        tax_rate: "8.25",
        order_status: "SAVED",
        update_time: 1677819857706,
        driver: "",
        number_of_customer: 2,
        payment: {},
        customer_info: {},
        order_id: {
          number: 2,
          prefix: "",
          suffix: ""
        },
        order_type: "DINE_IN",
        business_id: "Lucky001",
        business_info: {},
        order_items: []
      };
      this.isCouponExpired = true;
    }
    static get styles() {
      return i`
      :host {
        display: block;
        padding: 16px;
        background-color: light-grey;
        border: 1px solid grey; 
        min-width: 300px;
        max-width: 360px;
      }
      h2 {
        font-size: 24px;
        margin-bottom: 16px;
      }

      #proceed {
          --mdc-theme-primary : black;
          padding: 8px;
          width: 180px;
          font-size: 18px;
          border: 1px solid gray;
          border-radius: 4px;
          background-color: pink;
      }

      #coupon {
        --mdc-theme-primary : black;
        padding: 8px;
        width: 180px;
        font-size: 18px;
        border: 1px solid gray;
        border-radius: 4px;
        background-color: green;
    }
    `;
    }
    connectedCallback() {
      super.connectedCallback();
      this.addEventListener("remove-order-item", this.handleRemoveOrderItem);
      this.addEventListener("update-order-item", this.handleUpdateOrderItem);
    }
    disconnectedCallback() {
      this.removeEventListener("remove-order-item", this.handleRemoveOrderItem);
      this.removeEventListener("update-order-item", this.handleUpdateOrderItem);
      super.disconnectedCallback();
    }
    handleRemoveOrderItem(event) {
      console.log("received event: remove-order-item", event.detail.delete);
      console.log("current orderItems: ", this.orderItems);
      this.orderItems = this.orderItems.filter(
        (orderItem) => orderItem.order_time_stamp !== event.detail.delete.order_time_stamp
      );
      console.log("Updated orderItems:", this.orderItems);
    }
    handleUpdateOrderItem(event) {
      console.log("received event: update-order-item", event.detail);
      const updatedOrderItem = event.detail;
      this.orderItems = this.orderItems.map(
        (item) => item.order_time_stamp === updatedOrderItem.order_time_stamp ? updatedOrderItem : item
      );
      console.log("Updated orderItems:", this.orderItems);
    }
    /*
      handleUpdateCustomerElement(event) {
        console.log("Received update-customer-element", event.detail);
        const customerData = event.detail;
        this.addCustomerInfo(customerData);
      }
     */
    // Update function that triggers when orderItems changes
    updated(changedProperties) {
    }
    getSimpleBusinessInfo() {
      const businessInfo = this.businessInfo;
      const simpleBusinessInfo = {};
      simpleBusinessInfo.name = businessInfo.name;
      simpleBusinessInfo.business_id = businessInfo.business_id;
      simpleBusinessInfo.address = businessInfo.address;
      simpleBusinessInfo.phone_number = businessInfo.phone_number;
      simpleBusinessInfo.slogan = businessInfo.slogan;
      simpleBusinessInfo.food_type = businessInfo.food_type;
      return simpleBusinessInfo;
    }
    // add customerInfo to order
    addCustomerInfo(customerData) {
      console.log("received customer info: ", customerData);
      const customerInfo = {};
      const cardInfo = {};
      cardInfo.card_name = customerData.card_name;
      cardInfo.card_number = customerData.card_number;
      cardInfo.exp_date = customerData.exp_date;
      customerInfo.credit_card_info = cardInfo;
      const address = {};
      address.street = customerData.street;
      address.city = customerData.city;
      address.state = customerData.state;
      address.zip = customerData.zip;
      customerInfo.phone = customerData.phone;
      customerInfo.address = address;
      customerInfo.name = customerData.name;
      this.order.customer_info = customerInfo;
      this.order.order_type = customerData.order_type;
      this.order.payment_type = customerData.payment_type;
      this.order.order_items = this.orderItems;
      this.order.total_item = this.totalItem;
      this.order.order_time = (/* @__PURE__ */ new Date()).getTime();
      this.order.unique_id = (/* @__PURE__ */ new Date()).getTime() + "";
      this.order.business_info = this.getSimpleBusinessInfo();
      this.order.total = this.total;
      console.log("Order data in json:", JSON.stringify(this.order));
      let applyDiscnt = false;
      if (this.discount > 0.1) {
        applyDiscnt = true;
      } else {
        delete this.order.discount_info;
      }
      const event = new CustomEvent("send-order", {
        detail: {
          order: this.order,
          applyDiscount: applyDiscnt
        },
        bubbles: true,
        composed: true
      });
      this.dispatchEvent(event);
    }
    isBusinessOpenNow() {
      if (!this.businessInfo || !this.businessInfo.business_hour) {
        console.log("Business hours not available", this.businessInfo);
        return false;
      }
      const businessHours = this.businessInfo.business_hour;
      const currentDateTime = /* @__PURE__ */ new Date();
      const currentDay = currentDateTime.toLocaleString("en-US", { weekday: "long" });
      const currentTime = currentDateTime.toLocaleTimeString("en-US", { hour12: true });
      const businessHourForToday = businessHours[currentDay];
      console.log("busHour of today", businessHourForToday);
      if (!businessHourForToday) {
        return false;
      }
      const timeSlots = Array.isArray(businessHourForToday) ? businessHourForToday : [businessHourForToday];
      for (const timeSlot of timeSlots) {
        const openTime = /* @__PURE__ */ new Date(currentDateTime.toLocaleDateString() + " " + timeSlot.open);
        const closeTime = /* @__PURE__ */ new Date(currentDateTime.toLocaleDateString() + " " + timeSlot.close);
        if (currentDateTime >= openTime && currentDateTime <= closeTime) {
          return true;
        }
      }
      return false;
    }
    formatAMPM(date) {
      let hours = date.getHours();
      let minutes = date.getMinutes();
      const ampm = hours >= 12 ? "pm" : "am";
      hours = hours % 12;
      hours = hours ? hours : 12;
      minutes = minutes < 10 ? "0" + minutes : minutes;
      const strTime = hours + ":" + minutes + " " + ampm;
      return strTime;
    }
    // Add a new orderItem to the orderItems property
    addOrderItem(item) {
      console.log("In order-element, Data received from somewhere:", item);
      if (!this.isAvailableNow()) {
        const popup = this.shadowRoot.querySelector("popup-element");
        popup.message = "This Item is NOT AVAILABLE NOW, Check available time!";
        popup.openPopup();
        return;
      }
      const orderItem = {};
      orderItem.order_time = this.formatAMPM(/* @__PURE__ */ new Date());
      orderItem.order_time_stamp = (/* @__PURE__ */ new Date()).getTime();
      orderItem.number = 1;
      orderItem.order_item = {};
      orderItem.order_item.send_to = item.send_to;
      orderItem.order_item.item_category = item.parentCategory;
      orderItem.order_item.item = [];
      orderItem.price = "0.00";
      let totalPrice = 0;
      const aItem = {};
      aItem.name = item.name;
      if (item.price && item.price !== "") {
        aItem.price = item.price;
        totalPrice += parseFloat(item.price);
      }
      orderItem.order_item.item.push(aItem);
      if (item.selection) {
        orderItem.order_item.item.push(item.selection);
        if (item.selection.price && item.selection.price !== "") {
          totalPrice += parseFloat(item.selection.price);
        }
        if (item.selection.sub_item) {
          orderItem.order_item.item.push(item.selection.sub_item);
          if (item.selection.sub_item.price && item.selection.sub_item.price !== "") {
            totalPrice += parseFloat(item.selection.sub_item.price);
          }
        }
      }
      orderItem.sub_items = [];
      if (item.choice && item.choice.length > 0) {
        item.choice.forEach((sItem) => {
          orderItem.sub_items.push(sItem);
          if (sItem.price && sItem.price !== "") {
            totalPrice += parseFloat(sItem.price);
          }
        });
      }
      if (item.modSelection && item.modSelection.length > 0) {
        item.modSelection.forEach((sItem) => {
          orderItem.sub_items.push(sItem);
          if (sItem.price && sItem.price !== "") {
            totalPrice += parseFloat(sItem.price);
          }
        });
      }
      if (item.catModSelection && item.catModSelection.length > 0) {
        item.catModSelection.forEach((sItem) => {
          orderItem.sub_items.push(sItem);
          if (sItem.price && sItem.price !== "") {
            totalPrice += parseFloat(sItem.price);
          }
        });
      }
      if (item.catSelected && item.catSelected.length > 0) {
        item.catSelected.forEach((sItem) => {
          orderItem.sub_items.push(sItem);
          if (sItem.price && sItem.price !== "") {
            totalPrice += parseFloat(sItem.price);
          }
        });
      }
      orderItem.price = totalPrice;
      orderItem.timerRef = this.getAvailableHour();
      this.orderItems = [...this.orderItems, orderItem];
      console.log("Transfer to orderItem==>", this.orderItems);
    }
    // Add this method to your OrderElement class, will call before render()
    // This will ensure values recalculate before rendering.
    willUpdate(changedProperties) {
      console.log("Checking order in order-element: ", this.order);
      this.validateCoupon();
      this.order.order_items = this.orderItems;
      this.recalculateValues();
    }
    proceedOrder() {
      if (!this.isBusinessOpenNow()) {
        const copy = [];
        this.orderItems.forEach((item) => {
          copy.push(item);
        });
        if (copy.length > 0) {
          this.orderItems = this.orderItems.filter((item) => !copy.includes(item));
        }
        const event2 = new CustomEvent("show-popup", {
          detail: {
            message: "The business is NOT OPEN now, your order items are all removed"
          },
          bubbles: true,
          composed: true
        });
        this.dispatchEvent(event2);
        return;
      }
      let removeItem = [];
      this.orderItems.forEach((oItem) => {
        if (!this.acceptableNow(oItem.timerRef)) {
          removeItem.push(oItem);
        }
      });
      if (removeItem.length > 0) {
        this.orderItems = this.orderItems.filter((item) => !removeItem.includes(item));
        const event2 = new CustomEvent("show-popup", {
          detail: {
            message: "Some Items are removed from your Order, Check available time!"
          },
          bubbles: true,
          composed: true
        });
        this.dispatchEvent(event2);
        return;
      }
      if (this.orderItems.length < 1) {
        const event2 = new CustomEvent("show-popup", {
          detail: {
            message: "You have not added any order items"
          },
          bubbles: true,
          composed: true
        });
        this.dispatchEvent(event2);
        return;
      }
      this.order.total = this.total;
      const event = new CustomEvent("customer-element", {
        detail: {
          order: this.order
        },
        bubbles: true,
        composed: true
      });
      this.dispatchEvent(event);
    }
    validateCoupon() {
      const coupon = this.order.coupon ? this.order.coupon : {};
      console.log("coupon in order element", coupon);
      if (coupon.expiration_date && this.isValidDate(coupon.expiration_date)) {
        this.isCouponExpired = false;
      } else {
        this.isCouponExpired = true;
      }
    }
    // check if the coupon date is valid for date in the format of "yyyy-mm-dd"
    // if the current date is after the coupon date, coupon is not valid
    isValidDate(dateString) {
      const date = new Date(dateString);
      const now = /* @__PURE__ */ new Date();
      return now < date;
    }
    applyCoupon() {
      this.order.total = this.total;
      const event = new CustomEvent("coupon-element", {
        detail: {
          order: this.order
        },
        bubbles: true,
        composed: true
      });
      this.dispatchEvent(event);
    }
    // After validation of coupon code user entered, the coupon-element will send event to ordering-main-element
    // which will call this order-element to applyDiscount with discount info
    applyDiscount(data) {
      console.log("received data for discount", data);
      const disInfo = data.discountInfo;
      const appAmount = data.applicableAmount;
      const appliedOrderAmt = data.appliedTotalAmount;
      console.log("called to apply coupon code", disInfo, appAmount, appliedOrderAmt);
      let disAmt = 0;
      if (disInfo.charge_type === "PERCENT" || disInfo.charge_type === "percent") {
        disAmt = parseFloat((parseFloat(disInfo.percent) * parseFloat(appAmount) / 100).toFixed(2));
      } else {
        disAmt = parseFloat(disInfo.amount);
      }
      disInfo.charge_type = "AMOUNT";
      disInfo.amount = disAmt;
      disInfo.appliedOrderAmt = appliedOrderAmt;
      this.order.discount_info = disInfo;
      this.discountAppliedAmount = parseFloat(appliedOrderAmt).toFixed(2);
      this.hasDiscount = true;
      this.recalculateValues();
    }
    // The total vales of order should be recalculated whenever there is a change
    recalculateValues() {
      let newSubTotal = 0;
      this.totalItem = 0;
      this.subTotal = 0;
      this.taxAmount = 0;
      this.total = 0;
      this.discount = 0;
      if (this.orderItems.length === 0) {
        return;
      }
      this.orderItems.forEach((item) => {
        newSubTotal += parseFloat(item.price);
        this.totalItem += item.number;
      });
      this.subTotal = parseFloat(newSubTotal.toFixed(2));
      this.taxAmount = parseFloat((newSubTotal * parseFloat(this.order.tax_rate) / 100).toFixed(2));
      this.total = parseFloat((newSubTotal + this.taxAmount).toFixed(2));
      if (this.order.discount_info) {
        console.log("discount info: ", this.order.discount_info);
        if (this.order.discount_info.amount) {
          this.discount = parseFloat(this.order.discount_info.amount);
        }
        if (this.order.discount_info.appliedOrderAmt) {
          const appAmt = parseFloat(parseFloat(this.order.discount_info.appliedOrderAmt).toFixed(2));
          if (appAmt > this.total) {
            this.discount = 0;
          }
          console.log("debugging discount prev-order-amount currrent-total-without-discount =>", this.discount, appAmt, this.total);
          this.total = parseFloat((newSubTotal + this.taxAmount - this.discount).toFixed(2));
        }
      }
      if (this.total < this.discountAppliedAmount) {
      }
    }
    // Render the specified properties
    render() {
      return x` 
      <h2>Order Details</h2>
      <div>
        <p>Total Items: ${this.totalItem}</p>
        <p>Sub Total: $${this.subTotal}</p>
        ${this.hasDiscount ? x`<p>Discount Amount: $${this.discount}</p>` : x``}
        <p>Tax Amount: $${this.taxAmount}</p>
        <p>Total Amount: $${this.total}</p>
        <order-items-element .orderItems=${this.orderItems}></order-items-element>
      </div>
        
        <popup-element id="myPopup" message="This is a custom popup!">
          <h3>Warning:</h3>
        </popup-element>
        ${!this.isCouponExpired ? x`
            <div>
              <button id="coupon" @click="${this.applyCoupon}">Apply Coupon</button>
            </div> 
          ` : x``}

        <div>
          <button id="proceed" @click="${this.proceedOrder}">Proceed Order</button>
        </div>
    `;
    }
    // get business hour for the day such as '11:00am - 3:00pm'
    getAvailableHour() {
      const controlAttribute = this.category.control_attribute;
      if (controlAttribute) {
        this.availableHours = controlAttribute.available_hour;
        if (this.availableHours) {
          const currentTime = /* @__PURE__ */ new Date();
          const daysOfWeek = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
          const currentDay = daysOfWeek[currentTime.getDay()];
          if (this.availableHours[currentDay]) {
            const currentDate = /* @__PURE__ */ new Date();
            const daysOfWeek2 = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
            const currentDay2 = daysOfWeek2[currentDate.getDay()];
            return this.availableHours[currentDay2];
          }
        }
      }
      return {};
    }
    // Check if current time is on the business hour, that is between from and to.
    isAvailableNow() {
      const controlAttribute = this.category.control_attribute;
      if (controlAttribute) {
        this.availableHours = controlAttribute.available_hour;
        if (this.availableHours) {
          const currentTime = /* @__PURE__ */ new Date();
          const daysOfWeek = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
          const currentDay = daysOfWeek[currentTime.getDay()];
          if (this.availableHours[currentDay]) {
            const fromTime = new Date(currentTime);
            const [fromHour, fromMinute] = this.availableHours[currentDay].from.split(/[:\s]+/).map(Number);
            fromTime.setHours(fromHour + (this.availableHours[currentDay].from.includes("PM") && fromHour !== 12 ? 12 : 0), fromMinute, 0);
            const toTime = new Date(currentTime);
            const [toHour, toMinute] = this.availableHours[currentDay].to.split(/[:\s]+/).map(Number);
            toTime.setHours(toHour + (this.availableHours[currentDay].to.includes("PM") && toHour !== 12 ? 12 : 0), toMinute, 0);
            return currentTime >= fromTime && currentTime <= toTime;
          }
        } else {
          return true;
        }
      } else {
        return true;
      }
    }
    acceptableNow(availableHour) {
      if (availableHour.from && availableHour.to) {
        const currentTime = /* @__PURE__ */ new Date();
        if (availableHour) {
          const fromTime = new Date(currentTime);
          const [fromHour, fromMinute] = availableHour.from.split(/[:\s]+/).map(Number);
          fromTime.setHours(fromHour + (availableHour.from.includes("PM") && fromHour !== 12 ? 12 : 0), fromMinute, 0);
          const toTime = new Date(currentTime);
          const [toHour, toMinute] = availableHour.to.split(/[:\s]+/).map(Number);
          toTime.setHours(toHour + (availableHour.to.includes("PM") && toHour !== 12 ? 12 : 0), toMinute, 0);
          return currentTime >= fromTime && currentTime <= toTime;
        }
      } else {
        return true;
      }
    }
  };
  customElements.define("order-element", OrderElement);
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
