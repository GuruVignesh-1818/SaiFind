// Get HTML elements
// HTML elements ni JavaScript loki teesukuntunnam

const authForm = document.getElementById("authForm");
const formTitle = document.getElementById("formTitle");
const formSubtitle = document.getElementById("formSubtitle");
const registerFields = document.getElementById("registerFields");

const nameInput = document.getElementById("name");
const usernameInput = document.getElementById("username");
const identifier = document.getElementById("identifier");
const identifierLabel = document.getElementById("identifierLabel");

const password = document.getElementById("password");
const showPassword = document.getElementById("showPassword");

const submitBtn = document.getElementById("submitBtn");
const switchBtn = document.getElementById("switchBtn");
const switchText = document.getElementById("switchText");
const message = document.getElementById("message");


// Initially display login form
// Starting lo login form display chestunnam

let isRegister = false;


// ================= SWITCH FORM =================

function updateForm() {

    message.textContent = "";

    registerFields.hidden = !isRegister;

    nameInput.required = isRegister;
    usernameInput.required = isRegister;

    if (isRegister) {

        formTitle.textContent = "Create your account.";

        formSubtitle.textContent =
            "Join your campus community.";

        identifierLabel.textContent = "Email address";

        identifier.placeholder = "Enter your email";

        identifier.type = "email";

        password.minLength = 8;

        submitBtn.textContent = "Create account";

        switchText.textContent = "Already have an account?";

        switchBtn.textContent = "Sign in";

    } else {

        formTitle.textContent = "Welcome back.";

        formSubtitle.textContent =
            "Sign in to your SaiFind account.";

        identifierLabel.textContent = "Email or username";

        identifier.placeholder = "Enter email or username";

        identifier.type = "text";

        password.removeAttribute("minlength");

        submitBtn.textContent = "Sign in";

        switchText.textContent = "Don't have an account?";

        switchBtn.textContent = "Create account";
    }
}


// Switch between login and signup

switchBtn.addEventListener("click", () => {

    isRegister = !isRegister;

    updateForm();
});


// ================= SHOW PASSWORD =================

showPassword.addEventListener("click", () => {

    if (password.type === "password") {

        password.type = "text";

        showPassword.textContent = "Hide";

    } else {

        password.type = "password";

        showPassword.textContent = "Show";
    }
});


// ================= FORM SUBMISSION =================

authForm.addEventListener("submit", async (event) => {

    // Prevent page refresh
    event.preventDefault();

    message.textContent = "";

    submitBtn.disabled = true;
    switchBtn.disabled = true;

    submitBtn.textContent = "Please wait...";

    try {

        let url;
        let data;

        // Registration request

        if (isRegister) {

            url = "/api/auth/register";

            data = {
                name: nameInput.value.trim(),
                username: usernameInput.value.trim(),
                email: identifier.value.trim(),
                password: password.value
            };

        } else {

            // Login request

            url = "/api/auth/login";

            data = {
                identifier: identifier.value.trim(),
                password: password.value
            };
        }

        // Send request to backend
        // Backend API ki details send chestunnam

        const response = await fetch(url, {

            method: "POST",

            headers: {
                "Content-Type": "application/json"
            },

            body: JSON.stringify(data)
        });

        const result = await response.json();

        // Handle failed request

        if (!response.ok) {

            throw new Error(
                result.message || "Something went wrong"
            );
        }

        // Registration successful

        if (isRegister) {

            isRegister = false;

            updateForm();

            password.value = "";

            message.className = "success";

            message.textContent =
                "Account created! You can now sign in.";

        } else {

            // Store temporary login session
            // Browser session lo token store chestunnam

            sessionStorage.setItem(
                "saifind_token",
                result.token
            );

            sessionStorage.setItem(
                "saifind_user",
                JSON.stringify(result.user)
            );

            message.className = "success";

            message.textContent = "Login successful!";

            // Redirect to homepage

            window.location.href = "/";
        }

    } catch (error) {

        message.className = "error";

        message.textContent = error.message;

    } finally {

        submitBtn.disabled = false;
        switchBtn.disabled = false;

        submitBtn.textContent = isRegister
            ? "Create account"
            : "Sign in";
    }

});

updateForm();
