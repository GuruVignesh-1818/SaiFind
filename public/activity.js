// =========================================
// 1. CHECK STUDENT LOGIN
// =========================================

// Get saved login token
// Login token ni retrieve chestunnam

const token = sessionStorage.getItem("saifind_token");

if (!token) {
    window.location.replace("/auth.html");
}


// =========================================
// 2. GET HTML ELEMENTS
// =========================================

const activityList = document.getElementById("activityList");

const activityMessage = document.getElementById("activityMessage");

const totalClaims = document.getElementById("totalClaims");

const pendingClaims = document.getElementById("pendingClaims");

const approvedClaims = document.getElementById("approvedClaims");

const tabs = document.querySelectorAll(".tab");

let currentTab = "my";

let myClaims = [];

let receivedClaims = [];


// =========================================
// 3. DISPLAY STUDENT NAME
// =========================================

try {

    const user = JSON.parse(
        sessionStorage.getItem("saifind_user")
    );

    if (user && user.name) {

        document.getElementById("welcomeMessage")
            .textContent =
            `Welcome, ${user.name}. Manage your campus activity.`;

    }

} catch (error) {

    console.error("Unable to read student details");

}


// =========================================
// 4. SEND REQUESTS TO BACKEND
// =========================================

// Connect frontend to backend
// Frontend ni backend ki connect chestunnam

async function apiRequest(url, options = {}) {

    const response = await fetch(url, {

        ...options,

        headers: {

            "Content-Type": "application/json",

            "Authorization": `Bearer ${token}`,

            ...options.headers

        }

    });

    // Redirect if login session expired

    if (response.status === 401) {

        sessionStorage.removeItem("saifind_token");

        sessionStorage.removeItem("saifind_user");

        window.location.replace("/auth.html");

        throw new Error("Please sign in again");

    }

    const contentType =
        response.headers.get("content-type") || "";

    if (!contentType.includes("application/json")) {

        throw new Error(
            "Server returned an invalid response"
        );

    }

    const result = await response.json();

    if (!response.ok) {

        throw new Error(
            result.message || "Request failed"
        );

    }

    return result;

}


// =========================================
// 5. LOAD ALL CLAIMS
// =========================================

// Retrieve claims from MongoDB
// Database nunchi claims retrieve chestunnam

async function loadClaims() {

    activityList.textContent = "Loading your activity...";

    try {

        const results = await Promise.all([

            apiRequest("/api/claims/my"),

            apiRequest("/api/claims/received")

        ]);

        myClaims = results[0];

        receivedClaims = results[1];

        updateStatistics();

        renderClaims();

    } catch (error) {

        activityList.textContent = error.message;

    }

}


// =========================================
// 6. UPDATE STATISTICS
// =========================================

function updateStatistics() {

    totalClaims.textContent = myClaims.length;

    pendingClaims.textContent = myClaims.filter(

        claim => claim.status === "Pending"

    ).length;

    approvedClaims.textContent = myClaims.filter(

        claim => claim.status === "Approved"

    ).length;

}


// =========================================
// 7. CREATE HTML ELEMENT SAFELY
// =========================================

// Use textContent to prevent unsafe HTML
// User data ni safe ga display chestunnam

function createElement(tag, className, text) {

    const element = document.createElement(tag);

    if (className) {

        element.className = className;

    }

    if (text !== undefined) {

        element.textContent = text;

    }

    return element;

}


// =========================================
// 8. CREATE CLAIM CARD
// =========================================

function createClaimCard(claim) {

    const item = claim.item || {};

    const card = createElement(
        "article",
        "claim-card"
    );

    const header = createElement(
        "div",
        "claim-header"
    );


    // Display item photograph

    if (
        typeof item.image === "string" &&
        /^\/uploads\/[\w.-]+$/.test(item.image)
    ) {

        const image = createElement(
            "img",
            "claim-image"
        );

        image.src = item.image;

        image.alt = item.title || "Reported item";

        header.appendChild(image);

    } else {

        const icon = createElement(
            "div",
            "claim-icon",
            "📦"
        );

        header.appendChild(icon);

    }


    // Display item information

    const info = createElement(
        "div",
        "claim-info"
    );

    info.appendChild(

        createElement(
            "h3",
            "",
            item.title || "Unavailable item"
        )

    );

    info.appendChild(

        createElement(
            "p",
            "",
            item.location || "Unknown location"
        )

    );


    // Display reporter or claimant name

    const person = currentTab === "received"
        ? claim.claimant
        : claim.reporter;

    const personLabel = currentTab === "received"
        ? "Claimed by: "
        : "Reported by: ";

    info.appendChild(

        createElement(
            "p",
            "",
            personLabel +
            (person?.name || "Campus student")
        )

    );

    header.appendChild(info);


    // Display claim status

    const status = claim.status || "Pending";

    const statusBadge = createElement(

        "span",

        "status " + status.toLowerCase(),

        status

    );

    header.appendChild(statusBadge);

    card.appendChild(header);


    // Display ownership proof

    const proofBox = createElement(
        "div",
        "proof-box"
    );

    proofBox.appendChild(

        createElement(
            "h4",
            "",
            "Proof of ownership"
        )

    );

    proofBox.appendChild(

        createElement(
            "p",
            "",
            claim.proof || "No proof provided"
        )

    );

    card.appendChild(proofBox);


    // Display approval buttons only to reporter

    if (

        currentTab === "received" &&

        status === "Pending"

    ) {

        const actions = createElement(
            "div",
            "claim-actions"
        );

        const approveButton = createElement(

            "button",

            "approve-btn",

            "Approve claim"

        );

        const rejectButton = createElement(

            "button",

            "reject-btn",

            "Reject claim"

        );

        approveButton.addEventListener("click", () => {

            updateClaim(
                claim._id,
                "Approved",
                actions
            );

        });

        rejectButton.addEventListener("click", () => {

            updateClaim(
                claim._id,
                "Rejected",
                actions
            );

        });

        actions.appendChild(approveButton);

        actions.appendChild(rejectButton);

        card.appendChild(actions);

    }
    // =========================================
    // ITEM RECOVERY BUTTON
    // =========================================

    // Check whether the item is already returned
    // Item already return ayyindo ledo check chestunnam

    if (item.status === "Returned") {

        const returnedMessage = createElement(
            "div",
            "returned-message",
            "✓ Successfully reunited with its owner"
        );

        card.appendChild(returnedMessage);

    }

    // Allow reporter to confirm physical handover
    // Reporter item return chesaka confirm cheyachu

    else if (
        currentTab === "received" &&
        status === "Approved"
    ) {

        const returnButton = createElement(
            "button",
            "return-btn",
            "Mark as returned ✓"
        );

        returnButton.addEventListener("click", () => {

            markAsReturned(claim._id, returnButton);

        });

        card.appendChild(returnButton);

    }
    return card;

}


// =========================================
// 9. DISPLAY CLAIMS
// =========================================

function renderClaims() {

    activityList.replaceChildren();

    const claims = currentTab === "my"

        ? myClaims

        : receivedClaims;


    // Display empty state when no claims exist

    if (claims.length === 0) {

        const empty = createElement(
            "div",
            "empty-state"
        );

        empty.appendChild(

            createElement(
                "h3",
                "",
                "Nothing here yet."
            )

        );

        empty.appendChild(

            createElement(

                "p",

                "",

                currentTab === "my"

                    ? "Your submitted claims will appear here."

                    : "Claims received for your items will appear here."

            )

        );

        activityList.appendChild(empty);

        return;

    }


    // Display every claim

    claims.forEach(claim => {

        activityList.appendChild(

            createClaimCard(claim)

        );

    });

}


// =========================================
// 10. SWITCH BETWEEN TABS
// =========================================

tabs.forEach(tab => {

    tab.addEventListener("click", () => {

        tabs.forEach(button => {

            button.classList.remove("active");

        });

        tab.classList.add("active");

        currentTab = tab.dataset.tab;

        activityMessage.textContent = "";

        renderClaims();

    });

});


// =========================================
// 11. APPROVE OR REJECT CLAIM
// =========================================

// Update claim status in MongoDB
// Database lo claim status update chestunnam

async function updateClaim(claimId, status, actions) {

    const confirmed = window.confirm(

        status === "Approved"

            ? "Are you sure you want to approve this claim?"

            : "Are you sure you want to reject this claim?"

    );

    if (!confirmed) {

        return;

    }

    const buttons = actions.querySelectorAll("button");

    buttons.forEach(button => {

        button.disabled = true;

    });

    activityMessage.textContent = "Updating claim...";

    try {

        const result = await apiRequest(

            `/api/claims/${claimId}`,

            {

                method: "PATCH",

                body: JSON.stringify({

                    status: status

                })

            }

        );

        activityMessage.textContent = result.message;

        await loadClaims();

    } catch (error) {

        activityMessage.textContent = error.message;

    } finally {

        buttons.forEach(button => {

            button.disabled = false;

        });

    }

}


// =========================================
// 12. INITIALIZE ACTIVITY PAGE
// =========================================

if (token) {

    loadClaims();

}
// =========================================
// MARK ITEM AS RETURNED
// =========================================

async function markAsReturned(claimId, button) {

    // Confirm physical handover
    // Item return chesaro confirm chestunnam

    const confirmed = window.confirm(
        "Have you physically returned this item to its owner?"
    );

    if (!confirmed) {
        return;
    }

    button.disabled = true;

    button.textContent = "Updating...";

    try {

        // Send request to backend
        // Backend ki request send chestunnam

        const result = await apiRequest(

            `/api/claims/${claimId}/return`,

            {
                method: "PATCH"
            }

        );

        activityMessage.textContent = result.message;

        // Refresh activity page data

        await loadClaims();

    } catch (error) {

        activityMessage.textContent = error.message;

        button.disabled = false;

        button.textContent = "Mark as returned ✓";

    }

}