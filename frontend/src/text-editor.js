import { LitElement, html, css } from 'lit';
import { unsafeHTML } from 'lit/directives/unsafe-html.js';

class TextEditor extends LitElement {
    static styles = css`
    :host {
      display: block;
    }
    .editor-container {
      max-width: 800px;
      margin: 20px auto;
      border: 1px solid #ccc;
      border-radius: 5px;
      overflow: hidden;
    }
    .toolbar {
      background-color: #f1f1f1;
      padding: 10px;
      display: flex;
      flex-wrap: wrap;
    }
    .toolbar button {
      margin-right: 5px;
      margin-bottom: 5px;
      padding: 5px;
      background-color: #fff;
      border: 1px solid #ddd;
      border-radius: 3px;
      cursor: pointer;
      display: flex;
      align-items: center;
      justify-content: center;
    }
    .toolbar button:hover {
      background-color: #e9e9e9;
    }
    .toolbar svg {
      width: 20px;
      height: 20px;
    }
    #editor {
      min-height: 200px;
      padding: 10px;
      outline: none;
    }
  `;

    static properties = {
        _editorContent: { type: String, state: true },
        defaultSize: { type: Number },
        count: { type: Number },
    };

    constructor() {
        super();
        this._editorContent = '';
        this.defaultSize = 18;
        this.count = 0;
    }

    firstUpdated() {
        this._initializeEditor();
    }

    _initializeEditor() {
        const editorElement = this.shadowRoot.getElementById('editor');
        if (editorElement) {
            editorElement.addEventListener('input', () => this._handleInput());
        }
    }

    render() {
        return html`
      <div class="editor-container">
        <div class="toolbar">
          ${this._renderToolbarButton('bold', 'M6 4h8a4 4 0 0 1 4 4 4 4 0 0 1-4 4H6z M6 12h9a4 4 0 0 1 4 4 4 4 0 0 1-4 4H6z')}
          ${this._renderToolbarButton('italic', 'M19 4l-10 0 M14 20l-9 0 M15 4l-6 16')}
          ${this._renderToolbarButton('underline', 'M6 3v7a6 6 0 0 0 6 6 6 6 0 0 0 6-6V3 M4 21h16')}
          ${this._renderToolbarButton('justifyLeft', 'M17 10H3 M21 6H3 M21 14H3 M17 18H3')}
          ${this._renderToolbarButton('justifyCenter', 'M18 10H6 M21 6H3 M21 14H3 M18 18H6')}
          ${this._renderToolbarButton('justifyRight', 'M21 10H7 M21 6H3 M21 14H3 M21 18H7')}
          ${this._renderToolbarButton('insertUnorderedList', 'M8 6h13 M8 12h13 M8 18h13 M3 6h.01 M3 12h.01 M3 18h.01')}
          ${this._renderToolbarButton('insertOrderedList', 'M10 6h11 M10 12h11 M10 18h11 M4 6h1v4 M4 10h2 M6 18H4c0-1 2-2 2-3s-1-1.5-2-1')}
          <button @click=${() => this._changeFontSize('increase')}>
            <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><text x="50%" y="50%" dominant-baseline="middle" text-anchor="middle" font-size="20">A+</text></svg>
          </button>
          <button @click=${() => this._changeFontSize('decrease')}>
            <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><text x="50%" y="50%" dominant-baseline="middle" text-anchor="middle" font-size="16">A-</text></svg>
          </button>
          <button @click=${this._insertLink}>
            <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"></path><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"></path></svg>
          </button>
        </div>
        <div id="editor" contenteditable="true"></div>
      </div>
    `;
    }

    _renderToolbarButton(command, pathD) {
        return html`
      <button @click=${() => this._execCommand(command)}>
        <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="${pathD}"></path></svg>
      </button>
    `;
    }

    _execCommand(command, value = null) {
        document.execCommand(command, false, value);
        this._updateContent();
    }

    _changeFontSize(action) {
        if (action === 'increase') {
            this.count++;
        }
        if (action === 'decrease') {
            this.count--;
        }
        const selection = window.getSelection();
        if (selection.rangeCount > 0) {
            const range = selection.getRangeAt(0);
            const container = range.commonAncestorContainer;
            console.log("container now is: ", container);
            console.log("container type is: ", container.nodeType);
            console.log("container parent node is: ", container.parentNode);

            let fontSize = 18; // Default font size
            if (container.nodeType === Node.TEXT_NODE) {
                fontSize = parseInt(window.getComputedStyle(container.parentNode).fontSize);
            } else if (container.nodeType === Node.ELEMENT_NODE) {
                fontSize = parseInt(window.getComputedStyle(container).fontSize);
            }
            console.log("font size is: ", fontSize);
            fontSize = this.defaultSize + this.count * 2;
            console.log("font size after change is: ", fontSize);
            if (action === 'increase' && fontSize > 24) {
                fontSize = 24;
                this.count = 3;
            } else if (action === 'decrease' && fontSize < 10) {
                fontSize = 10;
                this.count = -4;
            }
            console.log("font size after check is: ", fontSize);

            document.execCommand('fontSize', false, '7');
            const fontElements = this.shadowRoot.querySelectorAll('font[size="7"]');
            for (let i = fontElements.length - 1; i >= 0; i--) {
                if (fontElements[i].size === '7') {
                    fontElements[i].removeAttribute('size');
                    fontElements[i].style.fontSize = fontSize + 'px';
                }
            }
        }
        this._updateContent();
    }

    _insertLink() {
        const url = prompt('Enter the URL:');
        if (url) {
            this._execCommand('createLink', url);
        }
    }

    _handleInput() {
        this._updateContent();
    }

    _updateContent() {
        const editorElement = this.shadowRoot.getElementById('editor');
        this._editorContent = editorElement.innerHTML;
        this.dispatchEvent(new CustomEvent('editor-change', { detail: this._editorContent }));
    }

    getContent() {
        return this._editorContent;
    }

    clearContent() {
        console.log("Clearing content");
        this._editorContent = '';
        this.shadowRoot.getElementById('editor').innerHTML = '';
        this.dispatchEvent(new CustomEvent('editor-change', { detail: this._editorContent }));
    }
}

customElements.define('text-editor', TextEditor);