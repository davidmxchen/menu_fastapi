// time-availability-editor.js
class TimeAvailabilityEditor extends HTMLElement {
    constructor() {
        super();
        this.attachShadow({ mode: 'open' });
        this.days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday', 'Holiday'];
        this.data = {
            available_hour: {
                Monday: { from: "11:00 AM", to: "3:00 PM" },
                Tuesday: { from: "11:00 AM", to: "3:00 PM" },
                Wednesday: { from: "11:00 AM", to: "3:00 PM" },
                Thursday: { from: "11:00 AM", to: "3:00 PM" },
                Friday: { from: "11:00 AM", to: "3:00 PM" },
                Saturday: { from: "11:00 AM", to: "3:00 PM" },
                Sunday: { from: "", to: "" },
                Holiday: { from: "", to: "" }
            }
        };
    }

    static get styles() {
        return `
            :host {
                display: block;
                font-family: Arial, sans-serif;
            }
            .container {
                padding: 16px;
                background: #f5f5f5;
                border-radius: 8px;
            }
            .day-row {
                display: grid;
                grid-template-columns: 100px 140px 60px 140px;
                gap: 10px;
                align-items: center;
                margin-bottom: 10px;
                padding: 8px;
                background: white;
                border-radius: 4px;
            }
            .day-label {
                font-weight: bold;
            }
            select {
                padding: 8px;
                border: 1px solid #ddd;
                border-radius: 4px;
                font-size: 14px;
                width: 100%;
                background-color: white;
                cursor: pointer;
            }
            select:hover {
                border-color: #aaa;
            }
            button {
                margin-top: 16px;
                padding: 8px 16px;
                background-color: #007BFF;
                color: white;
                border: none;
                border-radius: 4px;
                cursor: pointer;
                font-size: 14px;
            }
            button:hover {
                background-color: #0056b3;
            }
        `;
    }

    set availabilityData(value) {
        if (value?.available_hour) {
            this.data.available_hour = { ...this.data.available_hour, ...value.available_hour };
            this.render();
        }
    }

    generateTimeOptions() {
        const times = [];
        for (let hour = 0; hour < 24; hour++) {
            for (let minute = 0; minute < 60; minute += 30) {
                const h = hour % 12 || 12;
                const period = hour < 12 ? 'AM' : 'PM';
                times.push(`${h}:${minute.toString().padStart(2, '0')} ${period}`);
            }
        }
        return times;
    }

    handleTimeChange(day, field, value) {
        this.data.available_hour[day][field] = value;
    }

    render() {
        const timeOptions = this.generateTimeOptions();
        
        this.shadowRoot.innerHTML = `
            <style>${TimeAvailabilityEditor.styles}</style>
            <div class="container">
                ${this.days.map(day => `
                    <div class="day-row">
                        <span class="day-label">${day}</span>
                        <select data-day="${day}" data-field="from">
                            <option value="">Select time</option>
                            ${timeOptions.map(time => `
                                <option value="${time}" 
                                    ${this.data.available_hour[day].from === time ? 'selected' : ''}>
                                    ${time}
                                </option>
                            `).join('')}
                        </select>
                        <span>to</span>
                        <select data-day="${day}" data-field="to">
                            <option value="">Select time</option>
                            ${timeOptions.map(time => `
                                <option value="${time}" 
                                    ${this.data.available_hour[day].to === time ? 'selected' : ''}>
                                    ${time}
                                </option>
                            `).join('')}
                        </select>
                    </div>
                `).join('')}
                <button id="saveButton">Save Changes</button>
            </div>
        `;

        // Add event listeners
        this.shadowRoot.querySelectorAll('select').forEach(select => {
            select.addEventListener('change', (e) => {
                const day = e.target.dataset.day;
                const field = e.target.dataset.field;
                this.handleTimeChange(day, field, e.target.value);
            });
        });

        this.shadowRoot.querySelector('#saveButton').addEventListener('click', () => {
            console.log('data saved:', this.data);
            this.dispatchEvent(new CustomEvent('save-availability', {
                detail: { data: this.data }
            }));
        });
    }

    connectedCallback() {
        this.render();
    }
}

customElements.define('time-availability-editor', TimeAvailabilityEditor);