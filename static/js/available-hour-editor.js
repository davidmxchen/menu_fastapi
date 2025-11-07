class AvailableHourEditor extends HTMLElement {
    constructor() {
        super();
        this.attachShadow({ mode: 'open' });
        this._data = {
            Monday: [{ from: '', to: '' }],
            Tuesday: [{ from: '', to: '' }],
            Wednesday: [{ from: '', to: '' }],
            Thursday: [{ from: '', to: '' }],
            Friday: [{ from: '', to: '' }],
            Saturday: [{ from: '', to: '' }],
            Sunday: [{ from: '', to: '' }],
            Holiday: [{ from: '', to: '' }]
        };
        this.timeOptions = [
            '', '6:00 AM', '6:30 AM', '7:00 AM', '7:30 AM', '8:00 AM', '8:30 AM', 
            '9:00 AM', '9:30 AM', '10:00 AM', '10:30 AM', '11:00 AM', '11:30 AM',
            '12:00 PM', '12:30 PM', '1:00 PM', '1:30 PM', '2:00 PM', '2:30 PM', 
            '3:00 PM', '3:30 PM', '4:00 PM', '4:30 PM', '5:00 PM', '5:30 PM',
            '6:00 PM', '6:30 PM', '7:00 PM', '7:30 PM', '8:00 PM', '8:30 PM', 
            '9:00 PM', '9:30 PM', '10:00 PM', '10:30 PM', '11:00 PM', '11:30 PM',
            '12:00 AM', '12:30 AM', '1:00 AM', '1:30 AM', '2:00 AM', '2:30 AM', 
            '3:00 AM', '3:30 AM', '4:00 AM', '4:30 AM', '5:00 AM', '5:30 AM'
        ];
        this.days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday', 'Holiday'];
        this.isExpanded = false;
    }

    static get styles() {
        return `
            :host {
                display: block;
                font-family: Arial, sans-serif;
            }
            .container {
                background-color: #f9f9f9;
                border: 1px solid #ddd;
                border-radius: 4px;
                padding: 12px;
                margin-bottom: 16px;
            }
            .header {
                display: flex;
                justify-content: space-between;
                align-items: center;
                cursor: pointer;
                margin-bottom: 8px;
            }
            .title {
                font-weight: bold;
                font-size: 14px;
                color: #333;
            }
            .content {
                max-height: 0;
                overflow: hidden;
                transition: max-height 0.3s ease;
            }
            .content.expanded {
                max-height: 1200px;
            }
            .day-row {
                display: flex;
                align-items: center;
                margin-bottom: 8px;
                gap: 8px;
            }
            .day-label {
                width: 100px;
                font-weight: bold;
            }
            .time-inputs {
                display: flex;
                flex: 1;
                gap: 8px;
                align-items: center;
            }
            select {
                padding: 4px 8px;
                border: 1px solid #ccc;
                border-radius: 4px;
                background-color: white;
            }
            .time-slot-container {
                margin-left: 100px;
                margin-bottom: 12px;
            }
            .time-slot {
                display: flex;
                align-items: center;
                margin-bottom: 8px;
            }
            .remove-time-btn {
                display: none;
            }
            .time-label {
                margin: 0 8px;
                font-weight: bold;
                min-width: 40px;
            }
            .chevron {
                transition: transform 0.3s ease;
                font-size: 18px;
            }
            .chevron.expanded {
                transform: rotate(180deg);
            }
            .no-times {
                font-style: italic;
                color: #666;
                font-size: 12px;
            }
            .actions {
                display: flex;
                justify-content: space-between;
                margin-top: 16px;
                gap: 8px;
            }
            .save-button, .delete-button {
                padding: 8px 12px;
                border: none;
                border-radius: 4px;
                cursor: pointer;
                font-weight: bold;
            }
            .save-button {
                background-color: #4CAF50;
                color: white;
                flex: 1;
            }
            .delete-button {
                background-color: #f44336;
                color: white;
                flex: 1;
            }
            .delete-hours {
                margin-left: auto;
                background-color: #f44336;
                color: white;
                border: none;
                padding: 4px 8px;
                border-radius: 4px;
                cursor: pointer;
                font-size: 12px;
            }
        `;
    }

    set data(value) {
        if (!value) return;
        this._data = {};
        
        this.days.forEach(day => {
            if (value[day]) {
                if (Array.isArray(value[day])) {
                    this._data[day] = [{ from: value[day][0]?.from || '', to: value[day][0]?.to || '' }];
                } else {
                    this._data[day] = [{ from: value[day].from || '', to: value[day].to || '' }];
                }
            } else {
                this._data[day] = [{ from: '', to: '' }];
            }
        });
        
        this.render();
    }

    get data() {
        const result = {};
        
        this.days.forEach(day => {
            if (this._data[day] && this._data[day].length > 0) {
                result[day] = { 
                    from: this._data[day][0]?.from || '', 
                    to: this._data[day][0]?.to || '' 
                };
            } else {
                result[day] = { from: '', to: '' };
            }
        });
        
        return result;
    }

    toggleExpand() {
        this.isExpanded = !this.isExpanded;
        this.render();
    }

    updateTime(day, field, value) {
        if (!this._data[day] || !Array.isArray(this._data[day]) || this._data[day].length === 0) {
            this._data[day] = [{ from: '', to: '' }];
        }
        
        this._data[day][0][field] = value;
        this.dispatchEvent(new CustomEvent('change', { detail: { data: this.data } }));
    }

    deleteHours(day) {
        this._data[day] = [{ from: '', to: '' }];
        this.render();
        this.dispatchEvent(new CustomEvent('change', { detail: { data: this.data } }));
    }
    
    clearAllHours() {
        this.days.forEach(day => {
            this._data[day] = [{ from: '', to: '' }];
        });
        this.render();
        this.dispatchEvent(new CustomEvent('change', { detail: { data: this.data } }));
    }
    
    saveAvailableHours() {
        this.dispatchEvent(new CustomEvent('save', { 
            detail: { data: this.data },
            bubbles: true,
            composed: true
        }));
    }

    render() {
        this.shadowRoot.innerHTML = `
            <style>${AvailableHourEditor.styles}</style>
            <div class="container">
                <div class="header" @click="toggleExpand">
                    <div class="title">Available Hours</div>
                    <span class="chevron ${this.isExpanded ? 'expanded' : ''}">▼</span>
                </div>
                <div class="content ${this.isExpanded ? 'expanded' : ''}">
                    ${this.days.map(day => {
                        if (!this._data[day] || !Array.isArray(this._data[day]) || this._data[day].length === 0) {
                            this._data[day] = [{ from: '', to: '' }];
                        }
                        
                        const timeSlot = this._data[day][0];
                        const hasValue = timeSlot.from || timeSlot.to;
                        
                        return `
                            <div class="day-row">
                                <div class="day-label">${day}</div>
                                ${hasValue ? `<button class="delete-hours" data-day="${day}">Clear</button>` : ''}
                            </div>
                            <div class="time-slot-container">
                                <div class="time-slot">
                                    <span class="time-label">From:</span>
                                    <select class="time-select" data-day="${day}" data-field="from">
                                        ${this.timeOptions.map(time => `
                                            <option value="${time}" ${time === timeSlot.from ? 'selected' : ''}>${time}</option>
                                        `).join('')}
                                    </select>
                                    <span class="time-label">To:</span>
                                    <select class="time-select" data-day="${day}" data-field="to">
                                        ${this.timeOptions.map(time => `
                                            <option value="${time}" ${time === timeSlot.to ? 'selected' : ''}>${time}</option>
                                        `).join('')}
                                    </select>
                                </div>
                            </div>
                        `;
                    }).join('')}
                    
                    <div class="actions">
                        <button class="delete-button">Clear All Hours</button>
                        <button class="save-button">Save Available Hours</button>
                    </div>
                </div>
            </div>
        `;

        this.shadowRoot.querySelector('.header').addEventListener('click', () => this.toggleExpand());
        
        this.shadowRoot.querySelectorAll('.time-select').forEach(select => {
            select.addEventListener('change', (e) => {
                const day = select.dataset.day;
                const field = select.dataset.field;
                this.updateTime(day, field, select.value);
            });
        });
        
        this.shadowRoot.querySelectorAll('.delete-hours').forEach(button => {
            button.addEventListener('click', (e) => {
                e.stopPropagation();
                const day = button.dataset.day;
                this.deleteHours(day);
            });
        });
        
        const clearButton = this.shadowRoot.querySelector('.delete-button');
        if (clearButton) {
            clearButton.addEventListener('click', () => this.clearAllHours());
        }
        
        const saveButton = this.shadowRoot.querySelector('.save-button');
        if (saveButton) {
            saveButton.addEventListener('click', () => this.saveAvailableHours());
        }
    }

    connectedCallback() {
        this.render();
    }
}

customElements.define('available-hour-editor', AvailableHourEditor);
