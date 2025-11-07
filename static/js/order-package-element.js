/**
 * Custom element for order package items in the control panel
 * Usage: <order-package-element></order-package-element>
 */
class OrderPackageElement extends HTMLElement {
    constructor() {
        super();
        this._orderData = null;
        this._drivers = {};
        this._orders = {};
        this._callbacks = {};
    }

    static get observedAttributes() {
        return ['order-id'];
    }

    connectedCallback() {
        this.className = 'order-item';
        this.render();
    }

    attributeChangedCallback(name, oldValue, newValue) {
        if (name === 'order-id' && oldValue !== newValue) {
            this.render();
        }
    }

    // Setter for order data
    setOrderData(orderData) {
        this._orderData = orderData;
        this.id = `order-${orderData.order_package_id}`;
        this.render();
    }

    // Setter for drivers data
    setDriversData(drivers) {
        this._drivers = drivers;
    }

    // Setter for orders data
    setOrdersData(orders) {
        this._orders = orders;
    }

    // Setter for callback functions
    setCallbacks(callbacks) {
        this._callbacks = callbacks;
    }

    // Format address helper function
    formatAddress(addressObj) {
        if (!addressObj) return 'N/A';
        if (typeof addressObj === 'string') return addressObj;
        if (addressObj.street && addressObj.city && addressObj.state && addressObj.zip) {
            return `${addressObj.street}, ${addressObj.city}, ${addressObj.state} ${addressObj.zip}`;
        }
        return 'N/A';
    }

    // Update order status and styling
    updateStatus() {
        if (!this._orderData) return;

        const status = this._orderData.package_status?.toLowerCase() || 'pending';
        this.className = `order-item ${status}`;

        // Add emergency highlighting if needed
        if (this._orderData.emergency_status || status === 'emergency') {
            this.classList.add('emergency-highlight');
            this.style.animation = 'emergency-pulse 1s infinite';
        } else {
            this.classList.remove('emergency-highlight');
            this.style.animation = '';
        }

        // Add reassignment highlighting if order is being reassigned
        if (this._orderData.emergency_reassignment || status === 'reassigning') {
            this.classList.add('reassignment-highlight');
            this.style.border = '2px solid #ffa502';
            this.style.backgroundColor = 'rgba(255, 165, 2, 0.1)';
        } else {
            this.classList.remove('reassignment-highlight');
            this.style.border = '';
            this.style.backgroundColor = '';
        }
    }

    // Generate driver info section
    generateDriverInfo() {
        if (!this._orderData.driver_id || this._orderData.driver_id === 'none') {
            return '';
        }

        const driverInfo = this._orderData.driver_info || this._drivers[this._orderData.driver_id];
        const driverName = driverInfo?.name || this._orderData.driver_id;
        const driverPhone = driverInfo?.phone || 'N/A';
        const driverStatus = driverInfo ? (driverInfo.status?.toLowerCase() || driverInfo.driver_info?.status?.toLowerCase() || 'unknown') : 'unknown';

        return `
            <div class="driver-info">
                <h4>🚗 Assigned Driver</h4>
                <p><strong>Name:</strong> ${driverName}</p>
                <p><strong>Phone:</strong> ${driverPhone}</p>
                <p><strong>Status:</strong> <span class="driver-status ${driverStatus}">${driverStatus.toUpperCase()}</span></p>
                <p><strong>Driver ID:</strong> ${this._orderData.driver_id}</p>
            </div>
        `;
    }

    // Generate quick assign dropdown
    generateQuickAssignDropdown() {
        if (!this._drivers) return '';

        const orderId = this._orderData.order_package_id;
        const assignableDrivers = Object.values(this._drivers)
            .filter(driver => {
                const status = driver.driver_status?.toLowerCase() || driver.status?.toLowerCase();
                return status === 'available' || status === 'busy';
            })
            .sort((a, b) => {
                const statusA = a.driver_status?.toLowerCase() || a.status?.toLowerCase();
                const statusB = b.driver_status?.toLowerCase() || b.status?.toLowerCase();
                if (statusA === 'available' && statusB === 'busy') return -1;
                if (statusA === 'busy' && statusB === 'available') return 1;
                return 0;
            });

        if (assignableDrivers.length === 0) return '';

        let quickAssignHtml = `
            <div class="quick-assign-dropdown">
                <button class="quick-assign-btn">Quick Assign ▼</button>
                <div class="quick-assign-content">
        `;

        assignableDrivers.forEach(driver => {
            const driverStatus = driver.driver_status?.toLowerCase() || driver.status?.toLowerCase();
            const assignedOrders = Object.values(this._orders).filter(o => o.driver_id === driver.driver_id);
            const orderCount = assignedOrders.length;

            let displayText = driver.name || driver.driver_id;
            if (driverStatus === 'busy' && orderCount > 0) {
                displayText += ` (${orderCount} orders)`;
            }

            quickAssignHtml += `
                <a href="#" class="quick-assign-driver ${driverStatus === 'busy' ? 'busy-driver' : ''}" 
                   data-order-id="${orderId}" data-driver-id="${driver.driver_id}">
                    ${displayText}
                </a>
            `;
        });

        quickAssignHtml += `
                </div>
            </div>
        `;

        return quickAssignHtml;
    }

    // Generate action buttons based on status
    generateActionButtons() {
        if (!this._orderData) return '';

        const orderId = this._orderData.order_package_id;
        const status = this._orderData.package_status?.toLowerCase() || 'pending';

        let buttonsHtml = `<button class="btn btn-detail show-detail-btn" data-order-id="${orderId}">Show Order Detail</button>`;

        // Show assign button for orders that don't have a driver assigned or are in early stages
        if (status === 'pending' || status === 'unassigned' || status === 'new_order' || 
            status === 'created' || status === 'received' || status === 'pending_assignment' ||
            status === 'emergency_processing' || status === 'reset' ||
            !this._orderData.driver_id || this._orderData.driver_id === 'none') {
            
            buttonsHtml += this.generateQuickAssignDropdown();
            buttonsHtml += `
                <button class="btn assign-btn" data-order-id="${orderId}">Assign Driver</button>
                <button class="btn btn-danger cancel-btn" data-order-id="${orderId}">Cancel Order</button>
                <button class="btn btn-warning cancel-no-drivers-btn" data-order-id="${orderId}">Cancel (No Drivers)</button>
            `;
        } else if (status === 'assigned' || status === 'picked_up' || status === 'preparing' || 
                  status === 'emergency' || status === 'reassigning') {
            buttonsHtml += `
                <button class="btn btn-warning reassign-btn" data-order-id="${orderId}">Reassign</button>
                <button class="btn btn-danger cancel-btn" data-order-id="${orderId}">Cancel</button>
            `;
        } else {
            // For other statuses, just show cancel button
            buttonsHtml += `
                <button class="btn btn-danger cancel-btn" data-order-id="${orderId}">Cancel</button>
            `;
        }

        return buttonsHtml;
    }

    // Add event listeners to buttons
    attachEventListeners() {
        // Assign button
        const assignBtn = this.querySelector('.assign-btn');
        if (assignBtn && this._callbacks.openAssignmentModal) {
            assignBtn.addEventListener('click', () => {
                this._callbacks.openAssignmentModal(this._orderData.order_package_id);
            });
        }

        // Reassign button
        const reassignBtn = this.querySelector('.reassign-btn');
        if (reassignBtn && this._callbacks.openReassignmentModal) {
            reassignBtn.addEventListener('click', () => {
                this._callbacks.openReassignmentModal(this._orderData.order_package_id);
            });
        }

        // Cancel button
        const cancelBtn = this.querySelector('.cancel-btn');
        if (cancelBtn && this._callbacks.openCancelOrderModal) {
            cancelBtn.addEventListener('click', () => {
                this._callbacks.openCancelOrderModal(this._orderData.order_package_id);
            });
        }

        // Show detail button
        const showDetailBtn = this.querySelector('.show-detail-btn');
        if (showDetailBtn && this._callbacks.showOrderDetail) {
            showDetailBtn.addEventListener('click', () => {
                this._callbacks.showOrderDetail(this._orderData.order_package_id);
            });
        }

        // Quick assign links
        const quickAssignLinks = this.querySelectorAll('.quick-assign-driver');
        quickAssignLinks.forEach(link => {
            link.addEventListener('click', (e) => {
                e.preventDefault();
                const driverId = link.getAttribute('data-driver-id');
                const orderId = link.getAttribute('data-order-id');
                if (this._callbacks.quickAssignOrder) {
                    this._callbacks.quickAssignOrder(orderId, driverId);
                }
            });
        });

        // Log toggle
        const logToggle = this.querySelector('.log-toggle');
        if (logToggle && this._callbacks.toggleOrderLog) {
            logToggle.addEventListener('click', () => {
                this._callbacks.toggleOrderLog(this._orderData.order_package_id);
            });
        }
    }

    // Main render method
    render() {
        if (!this._orderData) return;

        const orderId = this._orderData.order_package_id;
        const status = this._orderData.package_status?.toLowerCase() || 'pending';

        // Update status and styling
        this.updateStatus();

        // Format times
        const pickupTime = this._orderData.pickup_time ? new Date(this._orderData.pickup_time).toLocaleTimeString() : 'Pending';
        const deliveryTime = this._orderData.delivery_time ? new Date(this._orderData.delivery_time).toLocaleTimeString() : 'Pending';

        // Handle order info - it might be nested or not available
        const order = this._orderData.order_info || this._orderData;

        // Support address coming either on package root or nested under order_info
        const pickupAddress = this.formatAddress(this._orderData.pickup_address || order.pickup_address || order.business_info?.address);
        const deliveryAddress = this.formatAddress(this._orderData.delivery_address || order.delivery_address || order.customer_info?.address);

        // Build the HTML content
        this.innerHTML = `
            <div class="order-item-header">
                <strong>Order ID: ${orderId}</strong>
                <span class="order-status ${status}">${status.toUpperCase()}</span>
            </div>
            <div class="order-details">
                <p><strong>Business:</strong> ${order.business_info?.name || order.business_id || 'N/A'}</p>
                <p><strong>Pickup:</strong> ${pickupAddress}</p>
                <p><strong>Delivery:</strong> ${deliveryAddress}</p>
                <p><strong>Pickup Time:</strong> ${pickupTime}</p>
                <p><strong>Delivery Time:</strong> ${deliveryTime}</p>
                <p><strong>Customer:</strong> ${this._orderData.customer_info?.name || 'N/A'} (${this._orderData.customer_info?.phone || 'N/A'})</p>
            </div>
            ${this.generateDriverInfo()}
            <div class="order-log">
                <div class="log-toggle">
                    <span>📋 Order Log (${this._callbacks.getOrderLogCount ? this._callbacks.getOrderLogCount(orderId) : 0})</span>
                </div>
                <div class="log-content" id="log-content-${orderId}">
                    ${this._callbacks.renderOrderLog ? this._callbacks.renderOrderLog(orderId) : ''}
                </div>
            </div>
            <div class="order-actions">
                ${this.generateActionButtons()}
            </div>
        `;

        // Attach event listeners after rendering
        this.attachEventListeners();
    }
}

// Register the custom element
customElements.define('order-package-element', OrderPackageElement);

// Export for module usage
if (typeof module !== 'undefined' && module.exports) {
    module.exports = OrderPackageElement;
}
