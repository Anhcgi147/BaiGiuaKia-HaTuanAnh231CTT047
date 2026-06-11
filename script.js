// Khóa lưu trạng thái đăng nhập giả lập trên trình duyệt.
const AUTH_STORAGE_KEY = "bookstoreCurrentUser";
const CART_STORAGE_KEY = "bookstoreCart";
let cartToastTimer;

// Chuẩn hóa chuỗi để tìm kiếm không phân biệt chữ hoa, chữ thường và dấu tiếng Việt.
function normalizeText(value) {
    return value
        .toLowerCase()
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "");
}

function getCurrentUser() {
    const savedUser = localStorage.getItem(AUTH_STORAGE_KEY);
    return savedUser ? JSON.parse(savedUser) : null;
}

function saveCurrentUser(user) {
    localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(user));
}

function clearCurrentUser() {
    localStorage.removeItem(AUTH_STORAGE_KEY);
}

function normalizeQuantity(value) {
    const quantity = Number.parseInt(value, 10);
    return Number.isFinite(quantity) && quantity > 0 ? quantity : 1;
}

function formatCartCurrency(value) {
    return `${value.toLocaleString("vi-VN")}đ`;
}

function getCartItems() {
    const savedCart = localStorage.getItem(CART_STORAGE_KEY);
    if (!savedCart) return [];

    try {
        const parsedCart = JSON.parse(savedCart);
        if (!Array.isArray(parsedCart)) return [];

        return parsedCart
            .filter((item) => item && item.id)
            .map((item) => ({
                id: item.id,
                quantity: normalizeQuantity(item.quantity)
            }));
    } catch (error) {
        return [];
    }
}

function saveCartItems(items) {
    localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(items));
}

function getBookById(bookId) {
    return window.bookCatalog?.find((book) => book.id === bookId);
}

function getCartDetails() {
    return getCartItems()
        .map((item) => ({
            ...item,
            book: getBookById(item.id)
        }))
        .filter((item) => item.book);
}

function getCartTotalQuantity() {
    return getCartItems().reduce((total, item) => total + item.quantity, 0);
}

function getCartTotalPrice(cartDetails = getCartDetails()) {
    return cartDetails.reduce((total, item) => total + item.book.price * item.quantity, 0);
}

function ensureCartModal() {
    if (document.querySelector("#cartDrawer")) return;

    document.body.insertAdjacentHTML(
        "beforeend",
        `
        <div class="cart-overlay" id="cartDrawer" hidden>
            <aside class="cart-panel" role="dialog" aria-modal="true" aria-labelledby="cartTitle">
                <button type="button" class="modal-close cart-close" id="cartCloseButton" aria-label="Đóng">x</button>

                <div class="cart-panel-header">
                    <p class="section-label">Giỏ hàng</p>
                    <h2 id="cartTitle">Đơn sách của bạn</h2>
                </div>

                <div class="cart-items" id="cartItems"></div>
                <p class="cart-empty" id="cartEmpty">Giỏ hàng đang trống.</p>
                <p class="form-message" id="cartMessage" aria-live="polite"></p>

                <div class="cart-footer" id="cartFooter">
                    <div class="cart-total">
                        <span>Tổng cộng</span>
                        <strong id="cartTotal">0đ</strong>
                    </div>
                    <button type="button" class="primary-button" id="cartCheckoutButton">Đặt mua giỏ hàng</button>

                    <form class="cart-checkout-form" id="cartCheckoutForm" hidden>
                        <p class="account-note">Tài khoản: <strong id="cartAccountName"></strong></p>

                        <label for="cartPhone">Số điện thoại</label>
                        <input type="tel" id="cartPhone" placeholder="Nhập số điện thoại" required>

                        <label for="cartAddress">Địa chỉ giao hàng</label>
                        <textarea id="cartAddress" rows="4" placeholder="Nhập địa chỉ nhận sách" required></textarea>

                        <button type="submit" class="primary-button">Xác nhận đặt mua</button>
                    </form>
                </div>
            </aside>
        </div>
        <div class="cart-toast" id="cartToast" hidden></div>
        `
    );
}

function showCartFeedback(message) {
    ensureCartModal();

    const cartToast = document.querySelector("#cartToast");
    if (!cartToast) return;

    cartToast.textContent = message;
    cartToast.hidden = false;
    window.clearTimeout(cartToastTimer);
    cartToastTimer = window.setTimeout(() => {
        cartToast.hidden = true;
    }, 1800);
}

function setCartMessage(message) {
    const cartMessage = document.querySelector("#cartMessage");
    if (cartMessage) {
        cartMessage.textContent = message;
    }
}

function updateCartButton() {
    const cartCount = document.querySelector("#cartCount");
    if (cartCount) {
        cartCount.textContent = String(getCartTotalQuantity());
    }
}

function renderCart() {
    ensureCartModal();

    const cartItemsElement = document.querySelector("#cartItems");
    const cartEmpty = document.querySelector("#cartEmpty");
    const cartFooter = document.querySelector("#cartFooter");
    const cartCheckoutForm = document.querySelector("#cartCheckoutForm");
    const cartTotal = document.querySelector("#cartTotal");
    const cartAccountName = document.querySelector("#cartAccountName");
    const currentUser = getCurrentUser();
    const cartDetails = getCartDetails();

    if (cartItemsElement) {
        cartItemsElement.innerHTML = "";

        cartDetails.forEach((item) => {
            const cartItem = document.createElement("article");
            cartItem.className = "cart-item";
            cartItem.innerHTML = `
                <img src="${item.book.image}" alt="Bìa sách ${item.book.title}">
                <div>
                    <h3>${item.book.title}</h3>
                    <p class="cart-item-price">${item.book.priceText}</p>
                    <p class="cart-item-subtotal">Tạm tính: ${formatCartCurrency(item.book.price * item.quantity)}</p>
                    <div class="cart-item-actions">
                        <div class="cart-quantity-control" aria-label="Số lượng ${item.book.title}">
                            <button type="button" class="cart-quantity-button" data-cart-action="decrease" data-id="${item.id}">-</button>
                            <span class="cart-quantity">${item.quantity}</span>
                            <button type="button" class="cart-quantity-button" data-cart-action="increase" data-id="${item.id}">+</button>
                        </div>
                        <button type="button" class="cart-remove-button" data-cart-action="remove" data-id="${item.id}">Xóa</button>
                    </div>
                </div>
            `;
            cartItemsElement.appendChild(cartItem);
        });
    }

    if (cartEmpty) cartEmpty.hidden = cartDetails.length > 0;
    if (cartFooter) cartFooter.hidden = cartDetails.length === 0;
    if (cartCheckoutForm && cartDetails.length === 0) cartCheckoutForm.hidden = true;
    if (cartTotal) cartTotal.textContent = formatCartCurrency(getCartTotalPrice(cartDetails));
    if (cartAccountName) cartAccountName.textContent = currentUser?.name || "";

    updateCartButton();
}

function openCart() {
    ensureCartModal();
    renderCart();

    const cartDrawer = document.querySelector("#cartDrawer");
    if (cartDrawer) cartDrawer.hidden = false;
}

function closeCart() {
    const cartDrawer = document.querySelector("#cartDrawer");
    if (cartDrawer) cartDrawer.hidden = true;
}

function addBookToCart(bookId, quantity = 1) {
    const book = getBookById(bookId);
    if (!book) return;

    const cartItems = getCartItems();
    const existingItem = cartItems.find((item) => item.id === bookId);
    const quantityToAdd = normalizeQuantity(quantity);

    if (existingItem) {
        existingItem.quantity += quantityToAdd;
    } else {
        cartItems.push({ id: bookId, quantity: quantityToAdd });
    }

    saveCartItems(cartItems);
    renderCart();
    setCartMessage("");
    showCartFeedback(`Đã thêm "${book.title}" vào giỏ hàng.`);
}

function changeCartQuantity(bookId, delta) {
    const cartItems = getCartItems()
        .map((item) => (item.id === bookId ? { ...item, quantity: item.quantity + delta } : item))
        .filter((item) => item.quantity > 0);

    saveCartItems(cartItems);
    renderCart();
    setCartMessage("");
}

function removeCartItem(bookId) {
    saveCartItems(getCartItems().filter((item) => item.id !== bookId));
    renderCart();
    setCartMessage("");
}

function startCartCheckout() {
    const cartDetails = getCartDetails();
    if (!cartDetails.length) {
        setCartMessage("Giỏ hàng đang trống.");
        return;
    }

    if (!getCurrentUser()) {
        closeCart();
        openAuthModal("login");
        showCartFeedback("Vui lòng đăng nhập trước khi đặt mua.");
        return;
    }

    const cartCheckoutForm = document.querySelector("#cartCheckoutForm");
    if (cartCheckoutForm) {
        cartCheckoutForm.hidden = false;
        document.querySelector("#cartPhone")?.focus();
    }
}

function submitCartCheckout(event) {
    event.preventDefault();

    const currentUser = getCurrentUser();
    if (!currentUser) {
        closeCart();
        openAuthModal("login");
        showCartFeedback("Vui lòng đăng nhập trước khi đặt mua.");
        return;
    }

    const cartDetails = getCartDetails();
    const totalBooks = cartDetails.reduce((total, item) => total + item.quantity, 0);
    const totalPrice = formatCartCurrency(getCartTotalPrice(cartDetails));

    saveCartItems([]);
    event.currentTarget.reset();
    renderCart();
    setCartMessage(`Cảm ơn ${currentUser.name}! Đơn hàng ${totalBooks} cuốn sách với tổng tiền ${totalPrice} đã được ghi nhận.`);
}

window.addBookToCart = addBookToCart;
window.openCart = openCart;

// Cập nhật giao diện đăng nhập/đăng xuất và form liên hệ theo trạng thái tài khoản.
function updateAuthDisplay() {
    const currentUser = getCurrentUser();
    const userGreeting = document.querySelector("#userGreeting");
    const loginOpenButton = document.querySelector("#loginOpenButton");
    const registerOpenButton = document.querySelector("#registerOpenButton");
    const logoutButton = document.querySelector("#logoutButton");
    const contactLoginForm = document.querySelector("#contactLoginForm");
    const contactForm = document.querySelector("#contactForm");
    const contactUserName = document.querySelector("#contactUserName");
    const checkoutLoginNotice = document.querySelector("#checkoutLoginNotice");
    const checkoutForm = document.querySelector("#checkoutForm");
    const checkoutAccountName = document.querySelector("#checkoutAccountName");
    const cartAccountName = document.querySelector("#cartAccountName");

    if (currentUser) {
        if (userGreeting) {
            userGreeting.textContent = `Xin chào, ${currentUser.name}`;
            userGreeting.hidden = false;
        }
        if (loginOpenButton) loginOpenButton.hidden = true;
        if (registerOpenButton) registerOpenButton.hidden = true;
        if (logoutButton) logoutButton.hidden = false;
        if (contactLoginForm) contactLoginForm.hidden = true;
        if (contactForm) contactForm.hidden = false;
        if (contactUserName) contactUserName.textContent = currentUser.name;
        if (checkoutLoginNotice) checkoutLoginNotice.hidden = true;
        if (checkoutForm) checkoutForm.hidden = false;
        if (checkoutAccountName) checkoutAccountName.textContent = currentUser.name;
        if (cartAccountName) cartAccountName.textContent = currentUser.name;
    } else {
        if (userGreeting) userGreeting.hidden = true;
        if (loginOpenButton) loginOpenButton.hidden = false;
        if (registerOpenButton) registerOpenButton.hidden = false;
        if (logoutButton) logoutButton.hidden = true;
        if (contactLoginForm) contactLoginForm.hidden = false;
        if (contactForm) contactForm.hidden = true;
        if (contactUserName) contactUserName.textContent = "";
        if (checkoutLoginNotice) checkoutLoginNotice.hidden = false;
        if (checkoutForm) checkoutForm.hidden = true;
        if (checkoutAccountName) checkoutAccountName.textContent = "";
        if (cartAccountName) cartAccountName.textContent = "";
    }
}

// Mở/đóng modal đăng nhập và đăng ký.
const authModal = document.querySelector("#authModal");
const authTitle = document.querySelector("#authTitle");
const loginForm = document.querySelector("#loginForm");
const registerForm = document.querySelector("#registerForm");
const showLoginTab = document.querySelector("#showLoginTab");
const showRegisterTab = document.querySelector("#showRegisterTab");

function setAuthMode(mode) {
    const isLogin = mode === "login";

    if (authTitle) authTitle.textContent = isLogin ? "Đăng nhập" : "Đăng ký";
    if (loginForm) loginForm.hidden = !isLogin;
    if (registerForm) registerForm.hidden = isLogin;
    if (showLoginTab) showLoginTab.classList.toggle("active", isLogin);
    if (showRegisterTab) showRegisterTab.classList.toggle("active", !isLogin);
}

function openAuthModal(mode) {
    setAuthMode(mode);
    if (authModal) authModal.hidden = false;
}

function closeAuthModal() {
    if (authModal) authModal.hidden = true;
}

document.querySelector("#loginOpenButton")?.addEventListener("click", () => openAuthModal("login"));
document.querySelector("#registerOpenButton")?.addEventListener("click", () => openAuthModal("register"));
document.querySelector("#modalCloseButton")?.addEventListener("click", closeAuthModal);
document.querySelector("#checkoutLoginButton")?.addEventListener("click", () => openAuthModal("login"));
document.querySelector("#cartOpenButton")?.addEventListener("click", openCart);
showLoginTab?.addEventListener("click", () => setAuthMode("login"));
showRegisterTab?.addEventListener("click", () => setAuthMode("register"));

authModal?.addEventListener("click", (event) => {
    if (event.target === authModal) {
        closeAuthModal();
    }
});

document.addEventListener("click", (event) => {
    const target = event.target instanceof Element ? event.target : null;
    if (!target) return;

    if (target.id === "cartDrawer") {
        closeCart();
        return;
    }

    const addCartButton = target.closest("[data-cart-add]");
    if (addCartButton) {
        addBookToCart(addCartButton.dataset.cartAdd);
        return;
    }

    const cartActionButton = target.closest("[data-cart-action]");
    if (cartActionButton) {
        const bookId = cartActionButton.dataset.id;
        const action = cartActionButton.dataset.cartAction;

        if (action === "increase") changeCartQuantity(bookId, 1);
        if (action === "decrease") changeCartQuantity(bookId, -1);
        if (action === "remove") removeCartItem(bookId);
        return;
    }

    if (target.closest("#cartCloseButton")) {
        closeCart();
        return;
    }

    if (target.closest("#cartCheckoutButton")) {
        startCartCheckout();
    }
});

ensureCartModal();
document.querySelector("#cartCheckoutForm")?.addEventListener("submit", submitCartCheckout);

loginForm?.addEventListener("submit", (event) => {
    event.preventDefault();

    const email = document.querySelector("#loginEmail").value.trim();
    const name = email.split("@")[0] || "Bạn đọc";
    saveCurrentUser({ name, email });
    closeAuthModal();
    updateAuthDisplay();
});

registerForm?.addEventListener("submit", (event) => {
    event.preventDefault();

    const name = document.querySelector("#registerName").value.trim();
    const email = document.querySelector("#registerEmail").value.trim();
    saveCurrentUser({ name, email });
    closeAuthModal();
    updateAuthDisplay();
});

document.querySelector("#logoutButton")?.addEventListener("click", () => {
    clearCurrentUser();
    updateAuthDisplay();
});

// Form đăng nhập riêng trong khu vực liên hệ.
document.querySelector("#contactLoginForm")?.addEventListener("submit", (event) => {
    event.preventDefault();

    const loginName = document.querySelector("#contactLoginName").value.trim();
    const displayName = loginName.includes("@") ? loginName.split("@")[0] : loginName;
    saveCurrentUser({ name: displayName || "Bạn đọc", email: loginName });
    updateAuthDisplay();
});

// Form liên hệ sau khi đã đăng nhập chỉ có ô nội dung.
document.querySelector("#contactForm")?.addEventListener("submit", (event) => {
    event.preventDefault();

    const formMessage = document.querySelector("#formMessage");
    const messageInput = document.querySelector("#message");
    if (formMessage) {
        formMessage.textContent = "Cảm ơn bạn! BookStore đã nhận được nội dung liên hệ.";
    }
    if (messageInput) {
        messageInput.value = "";
    }
});

// Khi nhấn menu, tô màu mục đang được chọn.
const navLinks = document.querySelectorAll(".nav-link");
const sectionNavLinks = Array.from(navLinks).filter((link) => link.getAttribute("href")?.startsWith("#"));
const scrollSections = sectionNavLinks
    .map((link) => document.querySelector(link.getAttribute("href")))
    .filter(Boolean);

function setActiveNavLink(sectionId) {
    sectionNavLinks.forEach((link) => {
        link.classList.toggle("active", link.getAttribute("href") === `#${sectionId}`);
    });
}

navLinks.forEach((link) => {
    link.addEventListener("click", () => {
        const href = link.getAttribute("href");
        if (href?.startsWith("#")) {
            setActiveNavLink(href.replace("#", ""));
        }
    });
});

// Khi cuộn đến khu vực nào, menu trên header tự đổi sang mục đó.
let navScrollTicking = false;

function updateActiveNavOnScroll() {
    if (!scrollSections.length) return;

    const headerHeight = document.querySelector(".site-header")?.offsetHeight || 0;
    const probePosition = headerHeight + 24;
    let currentSection = scrollSections[0];

    scrollSections.forEach((section) => {
        const rect = section.getBoundingClientRect();
        if (rect.top <= probePosition) {
            currentSection = section;
        }
    });

    const isAtBottom = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4;
    if (isAtBottom) {
        currentSection = scrollSections[scrollSections.length - 1];
    }

    setActiveNavLink(currentSection.id);
}

function scheduleActiveNavUpdate() {
    if (navScrollTicking) return;

    navScrollTicking = true;
    window.requestAnimationFrame(() => {
        updateActiveNavOnScroll();
        navScrollTicking = false;
    });
}

window.addEventListener("scroll", scheduleActiveNavUpdate, { passive: true });
window.addEventListener("resize", scheduleActiveNavUpdate);
window.addEventListener("load", updateActiveNavOnScroll);

const BOOKS_PER_PAGE = 10;
const bookPageState = {
    featured: 1,
    new: 1
};

// Tạo thẻ article cho từng sản phẩm từ dữ liệu sách.
function createBookCard(book, isCompact = false) {
    const bookGroup = isCompact ? "new" : "featured";
    const card = document.createElement("article");
    card.className = isCompact ? "book-card compact-card" : "book-card";
    card.dataset.id = book.id;
    card.dataset.group = bookGroup;
    card.dataset.title = book.title;
    card.dataset.author = book.author;
    card.dataset.category = book.category;
    card.dataset.age = book.age;
    card.dataset.price = String(book.price);

    card.innerHTML = `
        <img src="${book.image}" alt="Bìa sách BookStore" class="book-cover">
        <div class="book-info">
            <div class="book-tags">
                <span>${book.category}</span>
                <span>${book.age}</span>
            </div>
            <h3>${book.title}</h3>
            <p class="author">Tác giả: ${book.author}</p>
            <p class="price">${book.priceText}</p>
            <div class="book-actions">
                <button type="button" class="detail-button" data-id="${book.id}">Xem chi tiết</button>
                <button type="button" class="outline-button cart-add-button" data-cart-add="${book.id}">Thêm vào giỏ hàng</button>
            </div>
        </div>
    `;

    return card;
}

function renderHomeBooks() {
    const featuredBooksGrid = document.querySelector("#featuredBooksGrid");
    const newBooksGrid = document.querySelector("#newBooksGrid");

    if (!featuredBooksGrid || !newBooksGrid || !window.bookCatalog) return;

    featuredBooksGrid.innerHTML = "";
    newBooksGrid.innerHTML = "";

    window.bookCatalog.forEach((book, index) => {
        const isNewBook = index >= 18;
        const card = createBookCard(book, isNewBook);
        if (isNewBook) {
            newBooksGrid.appendChild(card);
        } else {
            featuredBooksGrid.appendChild(card);
        }
    });
}

renderHomeBooks();

// Khi nhấn "Xem chi tiết", chuyển sang trang giới thiệu sách và thanh toán.
document.querySelectorAll(".detail-button").forEach((button) => {
    button.addEventListener("click", () => {
        const bookId = button.dataset.id;
        window.location.href = `book-detail.html?id=${encodeURIComponent(bookId)}`;
    });
});

// Tìm kiếm và lọc sách trên trang chủ.
const searchForm = document.querySelector("#searchForm");
const searchInput = document.querySelector("#searchInput");
const priceFilter = document.querySelector("#priceFilter");
const categoryFilter = document.querySelector("#categoryFilter");
const ageFilter = document.querySelector("#ageFilter");
const resetFilterButton = document.querySelector("#resetFilterButton");
const filterSummary = document.querySelector("#filterSummary");
const noResults = document.querySelector("#noResults");
const bookCards = document.querySelectorAll(".book-card");
const paginationContainers = {
    featured: document.querySelector("#featuredPagination"),
    new: document.querySelector("#newBooksPagination")
};
const bookSectionTargets = {
    featured: document.querySelector("#sach-noi-bat"),
    new: document.querySelector("#sach-moi")
};

function matchPrice(price, selectedPrice) {
    if (selectedPrice === "under120") return price < 120000;
    if (selectedPrice === "120to150") return price >= 120000 && price <= 150000;
    if (selectedPrice === "over150") return price > 150000;
    return true;
}

function resetBookPages() {
    bookPageState.featured = 1;
    bookPageState.new = 1;
}

function renderPagination(group, totalItems) {
    const paginationContainer = paginationContainers[group];
    if (!paginationContainer) return;

    const totalPages = Math.ceil(totalItems / BOOKS_PER_PAGE);
    paginationContainer.innerHTML = "";
    paginationContainer.hidden = totalPages <= 1;

    if (totalPages <= 1) return;

    for (let page = 1; page <= totalPages; page += 1) {
        const button = document.createElement("button");
        button.type = "button";
        button.className = "pagination-button";
        button.textContent = String(page);
        button.dataset.group = group;
        button.dataset.page = String(page);
        button.setAttribute("aria-label", `Chuyển sang trang ${page}`);
        button.classList.toggle("active", page === bookPageState[group]);
        paginationContainer.appendChild(button);
    }
}

function applyBookFilters(options = {}) {
    if (!bookCards.length) return;

    if (options.resetPage) {
        resetBookPages();
    }

    const keyword = normalizeText(searchInput?.value.trim() || "");
    const selectedPrice = priceFilter?.value || "all";
    const selectedCategory = categoryFilter?.value || "all";
    const selectedAge = ageFilter?.value || "all";
    const matchedCardsByGroup = {
        featured: [],
        new: []
    };

    bookCards.forEach((card) => {
        const title = card.dataset.title || "";
        const author = card.dataset.author || "";
        const category = card.dataset.category || "";
        const age = card.dataset.age || "";
        const price = Number(card.dataset.price || 0);
        const searchableText = normalizeText(`${title} ${author} ${category} ${age}`);

        const matchesSearch = !keyword || searchableText.includes(keyword);
        const matchesPrice = matchPrice(price, selectedPrice);
        const matchesCategory = selectedCategory === "all" || category === selectedCategory;
        const matchesAge = selectedAge === "all" || age === selectedAge;
        const isVisible = matchesSearch && matchesPrice && matchesCategory && matchesAge;
        const group = card.dataset.group === "new" ? "new" : "featured";

        card.hidden = true;
        if (isVisible) {
            matchedCardsByGroup[group].push(card);
        }
    });

    let matchingCount = 0;
    let visibleCount = 0;

    Object.entries(matchedCardsByGroup).forEach(([group, matchedCards]) => {
        const totalPages = Math.max(1, Math.ceil(matchedCards.length / BOOKS_PER_PAGE));
        bookPageState[group] = Math.min(bookPageState[group], totalPages);

        const pageStart = (bookPageState[group] - 1) * BOOKS_PER_PAGE;
        const pageCards = matchedCards.slice(pageStart, pageStart + BOOKS_PER_PAGE);

        pageCards.forEach((card) => {
            card.hidden = false;
        });

        matchingCount += matchedCards.length;
        visibleCount += pageCards.length;
        renderPagination(group, matchedCards.length);
    });

    if (filterSummary) {
        filterSummary.textContent = `Đang hiển thị ${visibleCount}/${matchingCount} cuốn sách phù hợp.`;
    }
    if (noResults) {
        noResults.hidden = matchingCount !== 0;
    }
}

Object.values(paginationContainers).forEach((paginationContainer) => {
    paginationContainer?.addEventListener("click", (event) => {
        const target = event.target instanceof Element ? event.target : null;
        const button = target?.closest(".pagination-button");
        if (!button) return;

        const group = button.dataset.group;
        const page = Number(button.dataset.page || 1);
        if (!group || !(group in bookPageState)) return;

        bookPageState[group] = page;
        applyBookFilters();
        bookSectionTargets[group]?.scrollIntoView({ behavior: "smooth", block: "start" });
    });
});

function redirectSearchToHome() {
    const keyword = searchInput?.value.trim();
    if (!keyword) return;
    window.location.href = `index.html?search=${encodeURIComponent(keyword)}#sach-noi-bat`;
}

searchForm?.addEventListener("submit", (event) => {
    event.preventDefault();
    if (bookCards.length) {
        applyBookFilters({ resetPage: true });
        setActiveNavLink("sach-noi-bat");
        document.querySelector("#sach-noi-bat")?.scrollIntoView({ behavior: "smooth" });
    } else {
        redirectSearchToHome();
    }
});

searchInput?.addEventListener("input", () => applyBookFilters({ resetPage: true }));
priceFilter?.addEventListener("change", () => applyBookFilters({ resetPage: true }));
categoryFilter?.addEventListener("change", () => applyBookFilters({ resetPage: true }));
ageFilter?.addEventListener("change", () => applyBookFilters({ resetPage: true }));

resetFilterButton?.addEventListener("click", () => {
    if (searchInput) searchInput.value = "";
    if (priceFilter) priceFilter.value = "all";
    if (categoryFilter) categoryFilter.value = "all";
    if (ageFilter) ageFilter.value = "all";
    applyBookFilters({ resetPage: true });
});

const searchParams = new URLSearchParams(window.location.search);
const initialSearch = searchParams.get("search");
if (initialSearch && searchInput && bookCards.length) {
    searchInput.value = initialSearch;
}

updateAuthDisplay();
renderCart();
applyBookFilters();
