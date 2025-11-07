class CollapsibleItemList extends HTMLElement {
    constructor() {
        super();
        this.attachShadow({ mode: 'open' });
        this._items = [];
        this.languages = {default_language: "en", second_language: "zh"};
    }

    static get styles() {
        return `
            :host {
                display: block;
                font-family: Arial, sans-serif;
            }

            .add-button {
                margin: 16px;
                padding: 8px 16px;
                background-color: #007BFF;
                color: white;
                border: none;
                border-radius: 4px;
                cursor: pointer;
            }
        `;
    }

    // connectedCallback() {
    //     this.loadData();
    // }

    // async loadData() {
    //     try {
    //         const response = await fetch('../static/resource/items.json');
    //         const data = await response.json();
    //         this._items = data.item;
    //         console.log('loaded items length:', this._items.length);
    //         this.render();
    //     //    this.addEventListeners();
    //     } catch (error) {
    //         console.error('Error loading menu data:', error);
    //     }
    // }

    updateLanguages(languages) {
        this.languages = languages;
        this.render();
    }

    set data(value) {
        //console.log('setting items:', value);
        this.languages = value.languages ? value.languages : this.languages;
        this._items = value;
        this.render();
    }

    get data() {
        return this._items;
    }

    handleSave(e) {
        const updatedItem = e.detail.item;
        const index = this._items.findIndex(item => item === updatedItem);
        if (index !== -1) {
            this._items[index] = updatedItem;
            this.render();
        }
    }

    getItemTemplate() {
        const en = this.languages.default_language;
        const zh = this.languages.second_language;
        const LangKey = {};
        LangKey[en] = '';
        LangKey[zh] = '';
        const itemTemplate = {
            name: { ...LangKey },
            description: { ...LangKey },
            price: '',
            image_url: '',
        };
        return itemTemplate;
      }    

    render() {
        // Clear the existing content
        this.shadowRoot.innerHTML = `
            <style>${CollapsibleItemList.styles}</style>
            <h2>Items of the Category</h2>
            <div class="item-list"></div>
        `;

        const itemListContainer = this.shadowRoot.querySelector('.item-list');

        // Create and append each collapsible-item-editor element
        this._items.forEach(item => {
            const editor = document.createElement('collapsible-item-editor');
            editor.data = item; // Set the data property
            editor.updateLanguages(this.languages);
            editor.addEventListener('save-item', (e) => {
                const index = this._items.findIndex(i => i === item);
                this._items[index] = e.detail.item;
                this.render();
            });
            editor.addEventListener('delete-item', () => {
                // Remove the item from the list, item don't have an id, remove by item
                const index = this._items.findIndex(i => i === item);
                this._items.splice(index, 1);
                this.render();
            });
            itemListContainer.appendChild(editor);
        });

        // Add a button to add new items
        const addButton = document.createElement('button');
        addButton.textContent = 'Add New Item';
        addButton.className = 'add-button';
        addButton.addEventListener('click', () => {
            this._items.push(this.getItemTemplate);
            this.render();
        });
        itemListContainer.appendChild(addButton);
    }

}

customElements.define('collapsible-item-list', CollapsibleItemList);