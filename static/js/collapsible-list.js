class CollapsibleList extends HTMLElement {
    constructor() {
      super();
      this.attachShadow({ mode: "open" });
      this.questions = [
        { question: "What is chevron in CSS?", answer: "A chevron is an arrow-like shape commonly used in design." },
        { question: "What is Chevron in design?", answer: "It represents a V-shaped pattern or arrow used for navigation." },
        { question: "What is a chevron button?", answer: "It’s a button that uses chevrons to indicate an action." },
        { question: "What is chevron in coding?", answer: "Chevron refers to an operator or symbol in some programming languages." },
        { question: "What is the chevron used for?", answer: "Chevrons indicate direction, hierarchy, or navigational intent." },
      ];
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
  
  customElements.define("collapsible-list", CollapsibleList);
  