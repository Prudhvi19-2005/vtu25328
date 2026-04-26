// Mock Database (Matching User Schema)
const DB = {
    Restaurants: [
        { id: 1, name: 'Spicy Bites', location: 'Downtown 123', contact: '123-456-7890', emoji: '🌶️' },
        { id: 2, name: 'Pizza Paradise', location: 'Uptown 456', contact: '098-765-4321', emoji: '🍕' },
        { id: 3, name: 'Vegan Delights', location: 'Westside 789', contact: '555-123-4567', emoji: '🥗' }
    ],
    MenuItems: [
        { id: 1, restaurantId: 1, name: 'Spicy Chicken Curry', price: 12.99, isAvailable: true },
        { id: 2, restaurantId: 1, name: 'Garlic Naan', price: 3.50, isAvailable: true },
        { id: 3, restaurantId: 2, name: 'Pepperoni Pizza', price: 15.00, isAvailable: true },
        { id: 4, restaurantId: 2, name: 'Cheese Sticks', price: 6.99, isAvailable: true },
        { id: 5, restaurantId: 3, name: 'Tofu Salad', price: 10.50, isAvailable: true },
        { id: 6, restaurantId: 3, name: 'Vegan Burger', price: 11.99, isAvailable: true }
    ],
    Orders: [
        { id: 1, customerId: 101, date: '2023-10-01 18:30:00', total: 16.49, status: 'Completed' },
        { id: 2, customerId: 102, date: '2023-10-01 19:15:00', total: 21.99, status: 'Delivered' },
        { id: 3, customerId: 103, date: '2023-10-02 12:45:00', total: 10.50, status: 'Pending' }
    ],
    OrderItems: [
        { id: 1, orderId: 1, menuItemId: 1, quantity: 1, price: 12.99 },
        { id: 2, orderId: 1, menuItemId: 2, quantity: 1, price: 3.50 },
        { id: 3, orderId: 2, menuItemId: 3, quantity: 1, price: 15.00 },
        { id: 4, orderId: 2, menuItemId: 4, quantity: 1, price: 6.99 },
        { id: 5, orderId: 3, menuItemId: 5, quantity: 1, price: 10.50 }
    ]
};

// State Management
let currentView = 'restaurants'; // 'restaurants', 'menu', 'orders'
let currentRestaurant = null;
let cart = []; // Array of cart items: { menuItemId, quantity, price, name, restaurantId }
let myCustomerId = 999; 

// DOM Elements
const views = {
    restaurants: document.getElementById('view-restaurants'),
    menu: document.getElementById('view-menu'),
    orders: document.getElementById('view-orders')
};

const navBtns = {
    home: document.getElementById('nav-home'),
    orders: document.getElementById('nav-orders')
};

const domContainers = {
    restaurants: document.getElementById('restaurants-container'),
    menu: document.getElementById('menu-container'),
    orders: document.getElementById('orders-container'),
    restaurantInfo: document.getElementById('restaurant-info'),
    cartItems: document.getElementById('cart-items'),
    cartTotal: document.getElementById('cart-total'),
    cartCount: document.getElementById('cart-count')
};

const cartSidebar = document.getElementById('cart-sidebar');
const overlay = document.getElementById('overlay');
const checkoutBtn = document.getElementById('checkout-btn');

// Utility: Format Currency
const formatMoney = (amount) => `$${parseFloat(amount).toFixed(2)}`;

// Setup Event Listeners
document.getElementById('nav-home').addEventListener('click', (e) => { e.preventDefault(); switchView('restaurants'); });
document.getElementById('nav-orders').addEventListener('click', (e) => { e.preventDefault(); switchView('orders'); });
document.getElementById('back-to-restaurants').addEventListener('click', () => switchView('restaurants'));
document.getElementById('cart-toggle').addEventListener('click', toggleCart);
document.getElementById('cart-close').addEventListener('click', toggleCart);
overlay.addEventListener('click', toggleCart);
checkoutBtn.addEventListener('click', handleCheckout);

// Application Initialization
function init() {
    renderRestaurants();
    renderOrders();
    updateCartUI();
    switchView('restaurants');
}

// Render Functions
function renderRestaurants() {
    domContainers.restaurants.innerHTML = DB.Restaurants.map(r => `
        <article class="card restaurant-card" onclick="openMenu(${r.id})">
            <h3 class="rest-name">${r.emoji} ${r.name}</h3>
            <p class="rest-location">📍 ${r.location}</p>
            <span class="rest-contact">📞 ${r.contact}</span>
        </article>
    `).join('');
}

function openMenu(restaurantId) {
    currentRestaurant = DB.Restaurants.find(r => r.id === restaurantId);
    
    // Header
    domContainers.restaurantInfo.innerHTML = `
        <h2>${currentRestaurant.emoji} ${currentRestaurant.name}</h2>
        <p>📍 ${currentRestaurant.location} &nbsp;|&nbsp; 📞 ${currentRestaurant.contact}</p>
    `;

    // Items
    const items = DB.MenuItems.filter(i => i.restaurantId === restaurantId && i.isAvailable);
    
    domContainers.menu.innerHTML = items.map(item => `
        <div class="card menu-card">
            <div class="menu-header">
                <span class="menu-name">${item.name}</span>
                <span class="menu-price">${formatMoney(item.price)}</span>
            </div>
            <button class="action-btn add-btn" onclick="addToCart(${item.id})">
                + Add to Cart
            </button>
        </div>
    `).join('');

    switchView('menu');
}

// Retrieve Full Order Data (Matching SQL JOIN request)
function getOrderDetails() {
    return DB.Orders.map(order => {
        const orderItems = DB.OrderItems
            .filter(oi => oi.orderId === order.id)
            .map(oi => {
                const menuData = DB.MenuItems.find(m => m.id === oi.menuItemId);
                const restData = DB.Restaurants.find(r => r.id === menuData.restaurantId);
                return {
                    quantity: oi.quantity,
                    price: oi.price,
                    menuName: menuData.name,
                    restaurantName: restData.name,
                    total: oi.quantity * oi.price
                };
            });
        return { ...order, items: orderItems };
    }).reverse(); // Newest first
}

function renderOrders() {
    const fullOrders = getOrderDetails();
    
    if (fullOrders.length === 0) {
        domContainers.orders.innerHTML = `<p>No past orders found.</p>`;
        return;
    }

    domContainers.orders.innerHTML = fullOrders.map(order => {
        let statusClass = 'pending';
        if (order.status.toLowerCase() === 'completed') statusClass = 'completed';
        else if (order.status.toLowerCase() === 'delivered') statusClass = 'delivered';

        const itemsHtml = order.items.map(i => `
            <div class="order-item-row">
                <span>${i.quantity}x ${i.menuName} <small>(${i.restaurantName})</small></span>
                <span>${formatMoney(i.total)}</span>
            </div>
        `).join('');

        return `
            <div class="order-card">
                <div class="order-header">
                    <span class="order-id">Order #${order.id}</span>
                    <div>
                        <span class="order-date">${new Date(order.date).toLocaleString()}</span>
                        <span class="order-status status-${statusClass}">${order.status}</span>
                    </div>
                </div>
                <div class="order-items">
                    ${itemsHtml}
                </div>
                <div class="order-total">
                    Total: ${formatMoney(order.total)}
                </div>
            </div>
        `;
    }).join('');
}

// View Handler
function switchView(viewName) {
    // Manage state
    currentView = viewName;
    
    // Hide all views
    Object.values(views).forEach(v => {
        v.classList.remove('active-view');
        v.classList.add('hidden-view');
    });
    
    // Show selected view
    views[viewName].classList.remove('hidden-view');
    views[viewName].classList.add('active-view');

    // Update Nav
    navBtns.home.classList.remove('active');
    navBtns.orders.classList.remove('active');
    
    if (viewName === 'restaurants' || viewName === 'menu') navBtns.home.classList.add('active');
    if (viewName === 'orders') navBtns.orders.classList.add('active');
}

// Cart Logic
function addToCart(menuItemId) {
    const item = DB.MenuItems.find(i => i.id === menuItemId);
    if (!item) return;

    // Check if we already have items from a DIFFERENT restaurant
    const hasDifferentRestaurant = cart.some(cartItem => cartItem.restaurantId !== item.restaurantId);
    if (hasDifferentRestaurant) {
        if(!confirm("Your cart contains items from a different restaurant. Would you like to clear the cart and start a new order here?")) {
            return; 
        }
        cart = []; // clear cart
    }

    const existingCartItem = cart.find(c => c.menuItemId === menuItemId);
    
    if (existingCartItem) {
        existingCartItem.quantity++;
    } else {
        cart.push({
            menuItemId: item.id,
            quantity: 1,
            price: item.price,
            name: item.name,
            restaurantId: item.restaurantId
        });
    }

    updateCartUI();
    toggleCart(null, true); // Open cart automatically
}

function updateCartQuantity(menuItemId, change) {
    const index = cart.findIndex(c => c.menuItemId === menuItemId);
    if (index === -1) return;

    cart[index].quantity += change;
    
    if (cart[index].quantity <= 0) {
        cart.splice(index, 1);
    }
    
    updateCartUI();
}

function updateCartUI() {
    const totalItems = cart.reduce((sum, item) => sum + item.quantity, 0);
    const totalPrice = cart.reduce((sum, item) => sum + (item.quantity * item.price), 0);

    domContainers.cartCount.innerText = totalItems;
    domContainers.cartTotal.innerText = formatMoney(totalPrice);

    if (cart.length === 0) {
        domContainers.cartItems.innerHTML = '<p style="text-align:center; color: #77838f; margin-top: 2rem;">Your cart is empty.</p>';
        checkoutBtn.disabled = true;
    } else {
        checkoutBtn.disabled = false;
        domContainers.cartItems.innerHTML = cart.map(item => `
            <div class="cart-item">
                <div class="cart-item-info">
                    <span class="cart-item-name">${item.name}</span>
                    <span class="cart-item-price">${formatMoney(item.price)} each</span>
                </div>
                <div class="cart-controls">
                    <button class="ctrl-btn" onclick="updateCartQuantity(${item.menuItemId}, -1)">-</button>
                    <span>${item.quantity}</span>
                    <button class="ctrl-btn" onclick="updateCartQuantity(${item.menuItemId}, 1)">+</button>
                </div>
            </div>
        `).join('');
    }
}

function toggleCart(e, forceOpen = false) {
    if (forceOpen) {
        cartSidebar.classList.remove('hidden');
        overlay.classList.remove('hidden');
        return;
    }

    if (cartSidebar.classList.contains('hidden')) {
        cartSidebar.classList.remove('hidden');
        overlay.classList.remove('hidden');
    } else {
        cartSidebar.classList.add('hidden');
        overlay.classList.add('hidden');
    }
}

// Checkout Logic (Simulates Database Injection)
function handleCheckout() {
    if (cart.length === 0) return;

    const totalPrice = cart.reduce((sum, item) => sum + (item.quantity * item.price), 0);
    const orderId = DB.Orders.length + 1;
    
    // Create new Order record
    const newOrder = {
        id: orderId,
        customerId: myCustomerId,
        date: new Date().toISOString(),
        total: totalPrice,
        status: 'Pending'
    };
    DB.Orders.push(newOrder);

    // Create OrderItem records
    let maxOrderItemId = DB.OrderItems.length > 0 ? Math.max(...DB.OrderItems.map(oi => oi.id)) : 0;
    
    cart.forEach(item => {
        maxOrderItemId++;
        DB.OrderItems.push({
            id: maxOrderItemId,
            orderId: orderId,
            menuItemId: item.menuItemId,
            quantity: item.quantity,
            price: item.price // Store price at time of order
        });
    });

    // Clear Cart
    cart = [];
    updateCartUI();
    toggleCart(); // Close cart
    
    // Feedback & Rerender
    alert(`Order #${orderId} placed successfully!`);
    renderOrders();
    switchView('orders');
}

// Bootstrap
init();
