
"use strict";

// =========================================
// 1. STORE DATABASE ITEMS
// =========================================

let items = [];
let currentFilter = "All";
let loadFailed = false;
let loading = true;

// =========================================
// 2. CONNECT HTML ELEMENTS
// =========================================

const itemGrid = document.getElementById("itemGrid");
const searchInput = document.getElementById("searchInput");
const categoryFilter = document.getElementById("categoryFilter");
const locationFilter = document.getElementById("locationFilter");
const sortFilter = document.getElementById("sortFilter");
const filterButtons = document.querySelectorAll(".filter-btn");
const itemDialog = document.getElementById("itemDialog");
const loginBtn = document.getElementById("loginBtn");

// =========================================
// 3. USER LOGIN SESSION
// =========================================

// Retrieve saved login information
// Browser nunchi login details teesukuntunnam

const savedToken = sessionStorage.getItem("saifind_token");

let currentUser = null;

try {
    currentUser = JSON.parse(
        sessionStorage.getItem("saifind_user")
    );
} catch (error) {
    currentUser = null;
}

// =========================================
// 4. LOGIN AND LOGOUT
// =========================================

if (savedToken && currentUser) {

    loginBtn.textContent = currentUser.name + " | Logout";

    loginBtn.addEventListener("click", () => {

        if (confirm("Do you want to logout?")) {

            sessionStorage.removeItem("saifind_token");
            sessionStorage.removeItem("saifind_user");

            window.location.reload();
        }
    });

} else {

    loginBtn.textContent = "Sign in";

    loginBtn.addEventListener("click", () => {
        window.location.href = "/auth.html";
    });
}

// =========================================
// 5. FETCH ITEMS FROM MONGODB
// =========================================

async function loadItems() {

    loading = true;

    try {

        const response = await fetch("/api/items", {
            cache: "no-store"
        });

        if (!response.ok) {
            throw new Error("Unable to load items");
        }

        const data = await response.json();

        if (!Array.isArray(data)) {
            throw new Error("Invalid API response");
        }

        const icons = {
            Electronics: "🎧",
            Accessories: "🎒",
            Stationery: "📓",
            Personal: "🔑"
        };

        // Convert database items into frontend format
        // Photo URL ni kuda retrieve chestunnam

        items = data.map(item => ({

            id: item._id,

            name: item.title || "Untitled item",

            description: item.description || "",

            category: item.category || "Personal",

            location: item.location || "Unknown",

            type: item.type,

            // Retrieve item status from MongoDB
            // Database nunchi item status teesukuntunnam

            status: item.status || "Active",

            returnedAt: item.returnedAt || null,

            date: item.createdAt || "",

            image: item.imageUrl || item.image || "",

            emoji: icons[item.category] || "📦"

        }));

        loading = false;
        loadFailed = false;

        refreshLocations();
        filterItems();
        updateStatistics();

        return true;

    } catch (error) {

        loading = false;
        loadFailed = true;

        console.error(error);

        itemGrid.textContent =
            "Unable to load reports. Check your server.";

        ["totalCount", "lostCount", "foundCount", "reunitedCount"]
            .forEach(id => {
                document.getElementById(id).textContent = "—";
            });

        return false;
    }
}

// =========================================
// 6. LOCATION DROPDOWN
// =========================================

function refreshLocations() {

    const previous = locationFilter.value;

    locationFilter.replaceChildren(
        new Option("All locations", "All")
    );

    const locations = [
        ...new Set(items.map(item => item.location))
    ];

    locations.sort().forEach(location => {

        locationFilter.appendChild(
            new Option(location, location)
        );
    });

    locationFilter.value =
        locations.includes(previous) ? previous : "All";
}

// =========================================
// 7. FORMAT DATE
// =========================================

function formatDate(date) {

    if (!date) {
        return "Unknown";
    }

    const parsed = new Date(date);

    if (Number.isNaN(parsed.getTime())) {
        return "Unknown";
    }

    return parsed.toLocaleDateString("en-IN");
}

// =========================================
// 8. CREATE ITEM IMAGE
// =========================================

// Display uploaded photograph
// Photo lekapothe emoji display chestunnam

function createItemImage(item) {

    const container = document.createElement("div");

    container.className = "item-image";

    container.style.overflow = "hidden";

    function showEmoji() {

        const emoji = document.createElement("span");

        emoji.textContent = item.emoji;

        container.replaceChildren(emoji);
    }

    let imageUrl = null;

    if (typeof item.image === "string" && item.image) {

        try {

            const url = new URL(
                item.image,
                window.location.origin
            );

            if (
                url.origin === window.location.origin &&
                ["http:", "https:"].includes(url.protocol)
            ) {
                imageUrl = url.href;
            }

        } catch (error) {
            imageUrl = null;
        }
    }

    if (imageUrl) {

        const img = document.createElement("img");

        img.src = imageUrl;

        img.alt = item.name;

        img.loading = "lazy";

        img.style.cssText = `
            width: 100%;
            height: 100%;
            object-fit: cover;
            border-radius: inherit;
            display: block;
        `;

        img.addEventListener("error", showEmoji, {
            once: true
        });

        container.appendChild(img);

    } else {

        showEmoji();
    }

    return container;
}

// =========================================
// 9. DISPLAY ITEM CARDS
// =========================================

function displayItems(data) {

    itemGrid.replaceChildren();

    if (data.length === 0) {

        const message = document.createElement("p");

        message.className = "empty-message";

        message.textContent = "No matching items found.";

        itemGrid.appendChild(message);

        return;
    }

    data.forEach((item, index) => {

        const card = document.createElement("article");

        card.className = "item-card";

        card.style.animationDelay = `${index * 50}ms`;

        // Display actual item photograph

        const image = createItemImage(item);

        // Display Lost or Found status

        const status = document.createElement("span");

        status.className =
            `status ${item.type === "Found" ? "found" : "lost"}`;

        // Check whether the item has been returned
        // Item return ayindha ledha check chestunnam

        if (item.status === "Returned") {

            status.textContent = "✓ Returned";

            status.style.background = "#163b2b";

            status.style.color = "#86efac";

        } else {

            status.textContent = item.type;

        }

        const title = document.createElement("h3");

        title.textContent = item.name;

        const location = document.createElement("p");

        location.textContent = `📍 ${item.location}`;

        const date = document.createElement("p");

        date.textContent =
            `Reported: ${formatDate(item.date)}`;

        const button = document.createElement("button");

        button.className = "details-btn";

        button.textContent = "View details →";

        button.addEventListener("click", () => {
            viewDetails(item.id);
        });

        card.append(
            image,
            status,
            title,
            location,
            date,
            button
        );

        itemGrid.appendChild(card);
    });
}

// =========================================
// 10. SEARCH, FILTER AND SORT
// =========================================

function filterItems() {

    if (loadFailed || loading) {
        return;
    }

    const searchText =
        searchInput.value.toLowerCase().trim();

    const category = categoryFilter.value;

    const location = locationFilter.value;

    const filteredItems = items.filter(item => {

        const matchesSearch =

            item.name.toLowerCase().includes(searchText) ||

            item.location.toLowerCase().includes(searchText) ||

            item.description.toLowerCase().includes(searchText);

        const matchesType =

            currentFilter === "All" ||

            item.type === currentFilter;

        const matchesCategory =

            category === "All" ||

            item.category === category;

        const matchesLocation =

            location === "All" ||

            item.location === location;

        return matchesSearch &&
            matchesType &&
            matchesCategory &&
            matchesLocation;
    });

    filteredItems.sort((a, b) => {

        if (sortFilter.value === "oldest") {
            return new Date(a.date) - new Date(b.date);
        }

        return new Date(b.date) - new Date(a.date);
    });

    displayItems(filteredItems);
}

searchInput.addEventListener("input", filterItems);

categoryFilter.addEventListener("change", filterItems);

locationFilter.addEventListener("change", filterItems);

sortFilter.addEventListener("change", filterItems);

filterButtons.forEach(button => {

    button.addEventListener("click", () => {

        filterButtons.forEach(btn => {
            btn.classList.remove("active");
        });

        button.classList.add("active");

        currentFilter = button.dataset.filter;

        filterItems();
    });
});

// =========================================
// 11. ANIMATED STATISTICS
// =========================================

const countAnimations = {};

function animateCount(id, target) {

    const element = document.getElementById(id);

    cancelAnimationFrame(countAnimations[id]);

    if (window.matchMedia(
        "(prefers-reduced-motion: reduce)"
    ).matches) {

        element.textContent = target;

        return;
    }

    const initial = Number(element.textContent) || 0;

    let startTime = null;

    const duration = 1000;

    function update(timestamp) {

        if (startTime === null) {
            startTime = timestamp;
        }

        const progress = Math.min(
            (timestamp - startTime) / duration,
            1
        );

        element.textContent = Math.round(
            initial + (target - initial) * progress
        );

        if (progress < 1) {

            countAnimations[id] =
                requestAnimationFrame(update);
        }
    }

    countAnimations[id] =
        requestAnimationFrame(update);
}

function updateStatistics() {

    // Count lost items
    // Lost items count chestunnam

    const lost = items.filter(
        item => item.type === "Lost"
    ).length;

    // Count found items
    // Found items count chestunnam

    const found = items.filter(
        item => item.type === "Found"
    ).length;

    // Count successfully returned items
    // Return ayina items count chestunnam

    const reunited = items.filter(
        item => item.status === "Returned"
    ).length;

    // Update all homepage statistics
    // Homepage counters update chestunnam

    animateCount("totalCount", items.length);

    animateCount("lostCount", lost);

    animateCount("foundCount", found);

    animateCount("reunitedCount", reunited);

}

// =========================================
// 12. DARK AND LIGHT MODE
// =========================================

const themeBtn = document.getElementById("themeBtn");

if (localStorage.getItem("theme") === "light") {

    document.body.classList.add("light-mode");

    themeBtn.textContent = "☾";
}

themeBtn.addEventListener("click", () => {

    document.body.classList.toggle("light-mode");

    const isLight =
        document.body.classList.contains("light-mode");

    themeBtn.textContent = isLight ? "☾" : "☀";

    localStorage.setItem(
        "theme",
        isLight ? "light" : "dark"
    );
});

// =========================================
// 13. ITEM DETAILS POPUP
// =========================================

function viewDetails(id) {

    const item = items.find(item => item.id === id);

    if (!item) {
        return;
    }

    const content =
        document.getElementById("dialogContent");

    content.replaceChildren();

    // Show actual photograph inside details popup

    const image = createItemImage(item);

    const title = document.createElement("h2");

    title.textContent = item.name;

    content.append(image, title);

    const details = [

        `Status: ${item.type}`,

        `Category: ${item.category}`,

        `Location: ${item.location}`,

        `Date: ${formatDate(item.date)}`,

        item.description
    ];

    details.forEach(detail => {

        const paragraph = document.createElement("p");

        paragraph.textContent = detail;

        content.appendChild(paragraph);
    });

    document.getElementById("claimBtn").hidden =
        item.type !== "Found";
    itemDialog.dataset.itemId = item.id;
    // Hide claim button if the item is already returned
    // Return ayina item ki claim button hide chestunnam

    document.getElementById("claimBtn").hidden =
        item.type !== "Found" ||
        item.status === "Returned";
    itemDialog.showModal();
}

document.getElementById("closeDialog")
    .addEventListener("click", () => {

        itemDialog.close();
    });

// =========================================
// 14. TOAST NOTIFICATIONS
// =========================================

let toastTimer;

function showToast(message) {

    const toast = document.getElementById("toast");

    toast.textContent = message;

    toast.classList.add("show");

    clearTimeout(toastTimer);

    toastTimer = setTimeout(() => {

        toast.classList.remove("show");

    }, 3000);
}

// =========================================
// 15. CREATE REPORT FORM WITH PHOTO UPLOAD
// =========================================

const reportDialog = document.createElement("dialog");

reportDialog.id = "reportDialog";

reportDialog.style.cssText = `
    width: min(480px, 90vw);
    max-height: 85vh;
    box-sizing: border-box;
    overflow: auto;
    padding: 30px;
    border-radius: 24px;
    background: #181a22;
    color: #f5f5f7;
    border: 1px solid #555;
    scrollbar-width: thin;
    scrollbar-color: #555 #181a22;
`;

reportDialog.innerHTML = `

    <form id="reportForm"
          enctype="multipart/form-data"
          style="display:grid;gap:15px">

        <h2>Report an item.</h2>

        <p>Help reconnect our campus community.</p>

        <label>

            Item name

            <input
                name="title"
                placeholder="Example: Apple AirPods"
                maxlength="120"
                required>

        </label>

        <label>

            Description

            <textarea
                name="description"
                placeholder="Describe the item..."
                maxlength="1000"
                rows="3"
                required></textarea>

        </label>

        <label>

            Report type

            <select name="type">

                <option value="Lost">Lost</option>

                <option value="Found">Found</option>

            </select>

        </label>

        <label>

            Category

            <select name="category">

                <option value="Electronics">
                    Electronics
                </option>

                <option value="Accessories">
                    Accessories
                </option>

                <option value="Stationery">
                    Stationery
                </option>

                <option value="Personal">
                    Personal items
                </option>

            </select>

        </label>

        <label>

            Campus location

            <input
                name="location"
                placeholder="Example: Library"
                maxlength="120"
                required>

        </label>

        <!-- PHOTO UPLOAD SECTION -->

        <label>

            Item photograph (optional)

            <div style="
                border:1px dashed #8494d8;
                border-radius:16px;
                padding:20px;
                margin-top:10px;
                text-align:center;
                background:#20232f;
            ">

                <div style="font-size:36px">
                    📷
                </div>

                <p>Choose an item photograph</p>

                <input
                    type="file"
                    id="itemPhoto"
                    name="image"
                    accept="image/jpeg,image/png,image/webp">

                <small style="color:#a0a5b5">

                    JPG, PNG or WEBP · Maximum 5 MB

                </small>

            </div>

        </label>

        <!-- IMAGE PREVIEW -->

        <div id="previewContainer" hidden>

            <img
                id="photoPreview"
                alt="Selected item photograph"
                style="
                    width:100%;
                    max-height:240px;
                    object-fit:contain;
                    border-radius:16px;
                    background:#20232f;
                ">

            <button
                type="button"
                id="removePhoto"
                class="secondary-btn"
                style="margin-top:10px;width:100%">

                Remove photograph

            </button>

        </div>

        <p id="reportError"
           role="status"
           style="color:#ff9292"></p>

        <button
            type="submit"
            class="primary-btn">

            Submit report

        </button>

        <button
            type="button"
            id="cancelReport"
            class="secondary-btn">

            Cancel

        </button>

    </form>
`;

document.body.appendChild(reportDialog);

// Apply styling to form fields

reportDialog.querySelectorAll(
    "input, textarea, select"
).forEach(field => {

    field.style.cssText = `
        display:block;
        width:100%;
        box-sizing:border-box;
        margin-top:8px;
        padding:12px;
        border:1px solid #555;
        border-radius:10px;
        background:#252833;
        color:white;
        font:inherit;
    `;
});

// =========================================
// 16. CONNECT REPORT FORM ELEMENTS
// =========================================

const reportForm =
    document.getElementById("reportForm");

const reportError =
    document.getElementById("reportError");

const itemPhoto =
    document.getElementById("itemPhoto");

const photoPreview =
    document.getElementById("photoPreview");

const previewContainer =
    document.getElementById("previewContainer");

const removePhoto =
    document.getElementById("removePhoto");

const MAX_IMAGE_SIZE = 5 * 1024 * 1024;

const allowedImageTypes = [
    "image/jpeg",
    "image/png",
    "image/webp"
];

let previewURL = null;

// =========================================
// 17. PHOTO PREVIEW AND VALIDATION
// =========================================

// Clear selected photograph
// Selected photo ni remove chestunnam

function clearPhoto() {

    itemPhoto.value = "";

    photoPreview.removeAttribute("src");

    previewContainer.hidden = true;

    if (previewURL) {

        URL.revokeObjectURL(previewURL);

        previewURL = null;
    }
}

// Display preview after selecting a photograph

itemPhoto.addEventListener("change", () => {

    reportError.textContent = "";

    const file = itemPhoto.files[0];

    if (!file) {

        clearPhoto();

        return;
    }

    // Check photograph format

    if (!allowedImageTypes.includes(file.type)) {

        clearPhoto();

        reportError.textContent =
            "Please select a JPG, PNG or WEBP image.";

        return;
    }

    // Check photograph size

    if (file.size > MAX_IMAGE_SIZE) {

        clearPhoto();

        reportError.textContent =
            "Photograph must be smaller than 5 MB.";

        return;
    }

    if (previewURL) {

        URL.revokeObjectURL(previewURL);
    }

    // Create temporary photograph preview

    previewURL = URL.createObjectURL(file);

    photoPreview.src = previewURL;

    previewContainer.hidden = false;
});

removePhoto.addEventListener("click", () => {

    clearPhoto();

    reportError.textContent = "";
});

// =========================================
// 18. OPEN AND CLOSE REPORT FORM
// =========================================

document.getElementById("reportBtn")
    .addEventListener("click", () => {

        if (!savedToken || !currentUser) {

            showToast("Please sign in to report an item.");

            setTimeout(() => {

                window.location.href = "/auth.html";

            }, 1000);

            return;
        }

        reportError.textContent = "";

        reportDialog.showModal();

        reportDialog.scrollTop = 0;
    });

document.getElementById("cancelReport")
    .addEventListener("click", () => {

        reportDialog.close();
    });

// =========================================
// 19. SAVE REPORT WITH PHOTOGRAPH
// =========================================

reportForm.addEventListener("submit", async event => {

    event.preventDefault();

    const submitButton =
        reportForm.querySelector('[type="submit"]');

    // Collect text fields and photograph
    // FormData tho photo and details send chestunnam

    const formData = new FormData(reportForm);

    const title = formData.get("title").trim();

    const description =
        formData.get("description").trim();

    const location = formData.get("location").trim();

    if (!title || !description || !location) {

        reportError.textContent =
            "Please complete every required field.";

        return;
    }

    formData.set("title", title);

    formData.set("description", description);

    formData.set("location", location);

    // Remove empty image field when no photo selected

    const file = itemPhoto.files[0];

    if (!file) {

        formData.delete("image");

    } else {

        if (
            !allowedImageTypes.includes(file.type) ||
            file.size > MAX_IMAGE_SIZE
        ) {

            reportError.textContent =
                "Please choose a valid image under 5 MB.";

            return;
        }
    }

    if (!savedToken || !currentUser) {

        window.location.href = "/auth.html";

        return;
    }

    submitButton.disabled = true;

    submitButton.textContent = "Uploading...";

    reportError.textContent = "";

    try {

        // Send photograph and report to backend
        // Do not manually set Content-Type for FormData

        const response = await fetch("/api/items", {

            method: "POST",

            headers: {

                "Authorization": `Bearer ${savedToken}`

            },

            body: formData
        });

        // Handle expired login session

        if (response.status === 401) {

            sessionStorage.removeItem("saifind_token");

            sessionStorage.removeItem("saifind_user");

            window.location.href = "/auth.html";

            return;
        }

        if (!response.ok) {

            const result = await response.json()
                .catch(() => ({}));

            throw new Error(
                result.message || "Unable to save report."
            );
        }

        // Clear form after successful submission

        reportForm.reset();

        clearPhoto();

        reportDialog.close();

        // Reset filters

        currentFilter = "All";

        searchInput.value = "";

        categoryFilter.value = "All";

        locationFilter.value = "All";

        sortFilter.value = "newest";

        filterButtons.forEach(button => {

            button.classList.toggle(
                "active",
                button.dataset.filter === "All"
            );
        });

        // Reload reports from database

        const loaded = await loadItems();

        if (loaded) {

            showToast("Report saved successfully!");

        } else {

            showToast("Report saved. Refresh the website.");
        }

    } catch (error) {

        console.error(error);

        reportError.textContent =
            error instanceof TypeError
                ? "Connection failed. Check whether the report was saved before retrying."
                : error.message;

    } finally {

        submitButton.disabled = false;

        submitButton.textContent = "Submit report";
    }
});

// =========================================
// =========================================
// 20. CLAIM SUBMISSION SYSTEM
// =========================================

// Create claim dialog
// Claim submit cheyadaniki popup create chestunnam

const claimDialog = document.createElement("dialog");

claimDialog.id = "claimDialog";

claimDialog.style.cssText = `
    width: min(450px, 90vw);
    padding: 30px;
    box-sizing: border-box;
    border-radius: 24px;
    background: #181a22;
    color: white;
    border: 1px solid #555;
`;

claimDialog.innerHTML = `

    <form id="claimForm" style="display:grid;gap:18px">

        <h2>Claim this item.</h2>

        <p id="claimItemName"></p>

        <p>
            Describe the item and provide proof
            that it belongs to you.
        </p>

        <label>Proof of ownership</label>

        <textarea
            id="claimProof"
            rows="5"
            maxlength="1000"
            placeholder="Describe unique marks, colour,
            scratches or other identifying details..."
            required
            style="
                width:100%;
                box-sizing:border-box;
                padding:15px;
                border-radius:12px;
                background:#252833;
                color:white;
                border:1px solid #555;
                font:inherit;
            "
        ></textarea>

        <p id="claimError"
           style="color:#ff9292"
           role="status"></p>

        <button
            type="submit"
            class="primary-btn"
            id="submitClaimBtn">

            Submit claim

        </button>

        <button
            type="button"
            class="secondary-btn"
            id="cancelClaim">

            Cancel

        </button>

    </form>
`;

document.body.appendChild(claimDialog);


// Store selected item
// Select chesina item ni store chestunnam

let selectedClaimItem = null;

const claimForm =
    document.getElementById("claimForm");

const claimProof =
    document.getElementById("claimProof");

const claimError =
    document.getElementById("claimError");

const submitClaimBtn =
    document.getElementById("submitClaimBtn");


// =========================================
// OPEN CLAIM FORM
// =========================================

document.getElementById("claimBtn")
    .addEventListener("click", () => {

        // Check user login

        if (!savedToken || !currentUser) {

            itemDialog.close();

            showToast("Please sign in to claim an item.");

            setTimeout(() => {

                window.location.href = "/auth.html";

            }, 1000);

            return;
        }

        // Find currently selected item

        selectedClaimItem = items.find(
            item => item.id === itemDialog.dataset.itemId
        );

        if (!selectedClaimItem) {

            showToast("Item not found.");

            return;
        }

        if (selectedClaimItem.type !== "Found") {

            showToast("Only found items can be claimed.");

            return;
        }

        document.getElementById("claimItemName")
            .textContent = selectedClaimItem.name;

        claimForm.reset();

        claimError.textContent = "";

        itemDialog.close();

        claimDialog.showModal();
    });


// =========================================
// CANCEL CLAIM
// =========================================

document.getElementById("cancelClaim")
    .addEventListener("click", () => {

        claimDialog.close();

    });


// =========================================
// SUBMIT CLAIM TO MONGODB
// =========================================

claimForm.addEventListener("submit", async event => {

    event.preventDefault();

    const proof = claimProof.value.trim();

    if (!proof || !selectedClaimItem) {

        claimError.textContent =
            "Please provide ownership proof.";

        return;
    }

    submitClaimBtn.disabled = true;

    submitClaimBtn.textContent = "Submitting...";

    claimError.textContent = "";

    try {

        // Send claim details to backend
        // Claim details backend ki send chestunnam

        const response = await fetch("/api/claims", {

            method: "POST",

            headers: {

                "Content-Type": "application/json",

                "Authorization": `Bearer ${savedToken}`

            },

            body: JSON.stringify({

                itemId: selectedClaimItem.id,

                proof: proof

            })

        });

        if (response.status === 401) {

            sessionStorage.removeItem("saifind_token");

            sessionStorage.removeItem("saifind_user");

            window.location.href = "/auth.html";

            return;
        }

        const result = await response.json();

        if (!response.ok) {

            throw new Error(
                result.message || "Unable to submit claim"
            );
        }

        // Claim submitted successfully

        claimForm.reset();

        claimDialog.close();

        showToast("Claim submitted successfully!");

    } catch (error) {

        claimError.textContent = error.message;

    } finally {

        submitClaimBtn.disabled = false;

        submitClaimBtn.textContent = "Submit claim";

    }

});

// =========================================
// 21. SCROLL REVEAL ANIMATIONS
// =========================================

if (
    "IntersectionObserver" in window &&
    !window.matchMedia(
        "(prefers-reduced-motion: reduce)"
    ).matches
) {

    const observer = new IntersectionObserver(entries => {

        entries.forEach(entry => {

            if (entry.isIntersecting) {

                entry.target.classList.add("visible");

                observer.unobserve(entry.target);
            }
        });

    }, {

        threshold: 0.1

    });

    document.querySelectorAll(".reveal")
        .forEach(element => {

            element.classList.add("pending");

            observer.observe(element);
        });
}

// =========================================
// 22. START WEBSITE
// =========================================

itemGrid.textContent = "Loading reports...";

loadItems();

// =========================================
// END OF SAIFIND JAVASCRIPT
// =========================================
