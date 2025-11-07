class InstructionList extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this.questions = [];
  }

  static get observedAttributes() {
    return ["data"];
  }

  attributeChangedCallback(name, oldValue, newValue) {
    if (name === "data") {
      this.questions = JSON.parse(newValue);
      this.render();
      this.attachEventListeners();
    }
  }

  connectedCallback() {
    this.render();
    this.attachEventListeners();
  }

  render() {
    const style = `
      <style>
        :host {
          display: block;
          font-family: Arial, sans-serif;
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
          padding: 10px 15px;
          color: #555;
          display: none;
        }

        .item-bar.open + .item-content {
          display: block;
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
          transition: transform 0.3s ease, background-color 0.3s ease;
        }

        .item-bar.open .chevron {
          transform: rotate(90deg);
          background-color: #e0e0e0;
        }
      </style>
    `;

    const listContent = this.questions
      .map(
        (q) => `
          <div class="item-bar">
            <span>${q.question}</span>
            <span class="chevron">▶</span>
          </div>
          <div class="item-content">${q.answer}</div>
        `
      )
      .join("");

    this.shadowRoot.innerHTML = `${style}<div>${listContent}</div>`;
  }

  attachEventListeners() {
    const questions = this.shadowRoot.querySelectorAll(".item-bar");

    questions.forEach((question) => {
      question.addEventListener("click", () => {
        question.classList.toggle("open");
      });
    });
  }
}

customElements.define("instruction-list", InstructionList);