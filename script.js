// Find the button and the empty message spot on the page
const button = document.getElementById("click-button");
const message = document.getElementById("message");

// When the button is clicked, show the congratulations text
button.addEventListener("click", function () {
  message.textContent = "Jon, you've learned enough...now head to bed.";
});

// ---------------------------------------------------------------
// Supabase: show the names from the "contacts" table
// ---------------------------------------------------------------

// Your Supabase project's address and its PUBLISHABLE key.
// The publishable key is meant to be public. Row Level Security
// in Supabase only lets it READ the contacts table.
// Never put a secret key or your database password in this file.
const SUPABASE_URL = "https://hqucmavevbdbtqsloojz.supabase.co";
const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_Ai7bUIbpIZEvLaZMG_vcDw_b8-QQ0uW";

const contactsList = document.getElementById("contacts-list");

// Show one line of text in the list (used for loading, empty, and error messages)
function showListMessage(text) {
  contactsList.innerHTML = "";
  const item = document.createElement("li");
  item.textContent = text;
  contactsList.appendChild(item);
}

// Ask Supabase for the names, oldest first, then put them on the page
async function loadContacts() {
  try {
    const response = await fetch(
      SUPABASE_URL + "/rest/v1/contacts?select=name&order=created_at.asc",
      { headers: { apikey: SUPABASE_PUBLISHABLE_KEY } }
    );

    if (!response.ok) {
      throw new Error("Supabase answered with status " + response.status);
    }

    const contacts = await response.json();

    if (contacts.length === 0) {
      showListMessage("No contacts yet.");
      return;
    }

    contactsList.innerHTML = "";
    contacts.forEach(function (contact) {
      const item = document.createElement("li");
      item.textContent = contact.name; // textContent keeps names as plain text
      contactsList.appendChild(item);
    });
  } catch (error) {
    console.error("Could not load contacts:", error);
    showListMessage("Sorry, the contacts couldn't be loaded right now.");
  }
}

loadContacts();

// ---------------------------------------------------------------
// Signing in and adding a contact
// ---------------------------------------------------------------
// Only signed-in users may add contacts. Supabase's Row Level
// Security checks this on the server, so it can't be skipped by
// changing this file.

// The temporary "pass" Supabase gives us after signing in.
// It's only kept in memory, so refreshing the page signs you out.
let accessToken = null;

const signInForm = document.getElementById("sign-in-form");
const emailInput = document.getElementById("email");
const passwordInput = document.getElementById("password");
const addContactForm = document.getElementById("add-contact-form");
const contactNameInput = document.getElementById("contact-name");
const signedInEmail = document.getElementById("signed-in-email");
const signOutButton = document.getElementById("sign-out-button");
const formStatus = document.getElementById("form-status");

// Show a success (pink) or error (red) message under the forms
function setStatus(text, isError) {
  formStatus.textContent = text;
  formStatus.className = "form-status " + (isError ? "error" : "success");
}

// Switch which form is visible
function showSignedIn(email) {
  signInForm.hidden = true;
  addContactForm.hidden = false;
  signedInEmail.textContent = email;
}

function showSignedOut() {
  accessToken = null;
  signInForm.hidden = false;
  addContactForm.hidden = true;
}

// 1. Sign in: send email + password to Supabase, get back an access token
signInForm.addEventListener("submit", async function (event) {
  event.preventDefault(); // stop the browser from reloading the page
  setStatus("Signing in…", false);

  try {
    const response = await fetch(SUPABASE_URL + "/auth/v1/token?grant_type=password", {
      method: "POST",
      headers: {
        apikey: SUPABASE_PUBLISHABLE_KEY,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ email: emailInput.value, password: passwordInput.value }),
    });

    passwordInput.value = ""; // never keep the password around

    if (!response.ok) {
      setStatus("Sign-in failed. Check your email and password.", true);
      return;
    }

    const data = await response.json();
    accessToken = data.access_token;
    showSignedIn(data.user.email);
    setStatus("Signed in. You can add contacts now.", false);
    contactNameInput.focus();
  } catch (error) {
    console.error("Sign-in error:", error);
    setStatus("Couldn't reach Supabase. Please try again.", true);
  }
});

// 2. Add a contact: send the name, with our access token, to Supabase
addContactForm.addEventListener("submit", async function (event) {
  event.preventDefault();

  const name = contactNameInput.value.trim(); // remove extra spaces/line breaks
  if (name === "") {
    setStatus("Please type a name first.", true);
    return;
  }

  setStatus("Saving…", false);

  try {
    const response = await fetch(SUPABASE_URL + "/rest/v1/contacts", {
      method: "POST",
      headers: {
        apikey: SUPABASE_PUBLISHABLE_KEY,
        Authorization: "Bearer " + accessToken, // proves who is signed in
        "Content-Type": "application/json",
        Prefer: "return=minimal",
      },
      body: JSON.stringify({ name: name }),
    });

    if (!response.ok) {
      const problem = await response.json().catch(function () { return {}; });
      console.error("Save error:", problem);

      if (problem.code && problem.code.startsWith("PGRST3")) {
        // The access token expired (they last about an hour)
        showSignedOut();
        setStatus("Your sign-in expired. Please sign in again.", true);
      } else if (problem.code === "23514") {
        setStatus("Names must be 1 to 100 characters.", true);
      } else {
        setStatus("Couldn't save that name. Please try again.", true);
      }
      return;
    }

    contactNameInput.value = "";
    setStatus('Saved "' + name + '"!', false);
    await loadContacts(); // 3. refresh the list so the new name shows up
  } catch (error) {
    console.error("Save error:", error);
    setStatus("Couldn't reach Supabase. Please try again.", true);
  }
});

// Sign out: tell Supabase, then forget the access token
signOutButton.addEventListener("click", async function () {
  try {
    await fetch(SUPABASE_URL + "/auth/v1/logout", {
      method: "POST",
      headers: {
        apikey: SUPABASE_PUBLISHABLE_KEY,
        Authorization: "Bearer " + accessToken,
      },
    });
  } catch (error) {
    console.error("Sign-out error:", error);
  }
  showSignedOut();
  setStatus("Signed out.", false);
});
