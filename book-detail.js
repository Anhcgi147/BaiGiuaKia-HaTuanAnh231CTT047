// Hiển thị thông tin chi tiết sách theo id trên URL và xử lý thanh toán.
const detailParams = new URLSearchParams(window.location.search);
const detailBookId = detailParams.get("id");
const currentBook = window.bookCatalog.find((book) => book.id === detailBookId) || window.bookCatalog[0];

function formatCurrency(value) {
    return `${value.toLocaleString("vi-VN")}đ`;
}

function setText(selector, value) {
    const element = document.querySelector(selector);
    if (element) {
        element.textContent = value;
    }
}

function renderBookDetail() {
    document.title = `${currentBook.title} - BookStore`;

    const detailCover = document.querySelector("#detailCover");
    if (detailCover) {
        detailCover.src = currentBook.image;
        detailCover.alt = `Bìa sách ${currentBook.title}`;
    }

    setText("#detailCategory", currentBook.category);
    setText("#detailTitle", currentBook.title);
    setText("#detailAuthor", `Tác giả: ${currentBook.author}`);
    setText("#detailPrice", currentBook.priceText);
    setText("#detailAge", `Lứa tuổi: ${currentBook.age}`);
    setText("#detailPages", currentBook.pages);
    setText("#detailPublisher", currentBook.publisher);
    setText("#detailDescription", currentBook.description);
    setText("#summaryTitle", currentBook.title);
    setText("#summaryPrice", currentBook.priceText);

    const highlightsList = document.querySelector("#detailHighlights");
    if (highlightsList) {
        highlightsList.innerHTML = "";
        currentBook.highlights.forEach((highlight) => {
            const item = document.createElement("li");
            item.textContent = highlight;
            highlightsList.appendChild(item);
        });
    }
}

function updateOrderSummary() {
    const quantityInput = document.querySelector("#checkoutQuantity");
    const quantity = Math.max(1, Number(quantityInput?.value || 1));
    const total = currentBook.price * quantity;

    if (quantityInput) quantityInput.value = quantity;
    setText("#summaryQuantity", String(quantity));
    setText("#summaryTotal", formatCurrency(total));
}

document.querySelector("#checkoutQuantity")?.addEventListener("input", updateOrderSummary);

document.querySelector("#detailAddCartButton")?.addEventListener("click", () => {
    window.addBookToCart?.(currentBook.id);
});

document.querySelector("#checkoutForm")?.addEventListener("submit", (event) => {
    event.preventDefault();

    const currentUser = getCurrentUser();
    const checkoutMessage = document.querySelector("#checkoutMessage");

    if (!currentUser) {
        if (checkoutMessage) {
            checkoutMessage.textContent = "Vui lòng đăng nhập trước khi đặt mua.";
        }
        openAuthModal("login");
        updateAuthDisplay();
        return;
    }

    const checkoutPhone = document.querySelector("#checkoutPhone").value.trim();
    const checkoutAddress = document.querySelector("#checkoutAddress").value.trim();
    const quantity = Number(document.querySelector("#checkoutQuantity").value || 1);
    const total = formatCurrency(currentBook.price * quantity);

    checkoutMessage.textContent = `Cảm ơn ${currentUser.name}! Đơn hàng ${currentBook.title} với tổng tiền ${total} đã được ghi nhận. BookStore sẽ liên hệ số ${checkoutPhone} và giao đến địa chỉ: ${checkoutAddress}.`;
});

renderBookDetail();
updateOrderSummary();
updateAuthDisplay();
