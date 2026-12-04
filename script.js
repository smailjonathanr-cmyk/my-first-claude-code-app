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

// Sign-in state (filled in when you sign in, cleared when you sign out).
// accessToken: the temporary "pass" Supabase gives us after signing in.
//   It's only kept in memory, so refreshing the page signs you out.
// currentUserId: your account's ID, used to decide which names get Delete/Edit buttons.
let accessToken = null;
let currentUserId = null;

// The contacts we last loaded, and which one (if any) is being edited right now
let lastContacts = [];
let editingId = null;

// Show one line of text in the list (used for loading, empty, and error messages)
function showListMessage(text) {
  contactsList.innerHTML = "";
  const item = document.createElement("li");
  item.textContent = text;
  contactsList.appendChild(item);
}

// Ask Supabase for the contacts, oldest first, then put them on the page
async function loadContacts() {
  try {
    const response = await fetch(
      SUPABASE_URL + "/rest/v1/contacts?select=id,name,added_by&order=created_at.asc",
      { headers: { apikey: SUPABASE_PUBLISHABLE_KEY } }
    );

    if (!response.ok) {
      throw new Error("Supabase answered with status " + response.status);
    }

    lastContacts = await response.json();
    renderContacts();
  } catch (error) {
    console.error("Could not load contacts:", error);
    showListMessage("Sorry, the contacts couldn't be loaded right now.");
  }
}

// Small helper: make a button with a label, a style, and a click action
function makeButton(label, className, ariaLabel, onClick) {
  const button = document.createElement("button");
  button.type = "button";
  button.className = className;
  button.textContent = label;
  button.setAttribute("aria-label", ariaLabel);
  button.addEventListener("click", onClick);
  return button;
}

// Draw the list from lastContacts (no trip to Supabase needed)
function renderContacts() {
  if (lastContacts.length === 0) {
    showListMessage("No contacts yet.");
    return;
  }

  contactsList.innerHTML = "";
  lastContacts.forEach(function (contact) {
    const item = document.createElement("li");
    const name = contact.name.trim();

    // Only your own contacts get buttons, and only while you're signed in.
    // (Supabase's RLS rules enforce this too, on the server.)
    const isMine = currentUserId && contact.added_by === currentUserId;

    if (isMine && contact.id === editingId) {
      // EDIT MODE: a text box with Save and Cancel
      item.classList.add("editing");

      const input = document.createElement("input");
      input.type = "text";
      input.className = "edit-input";
      input.value = name;
      input.maxLength = 100;
      input.setAttribute("aria-label", "New name for " + name);
      input.addEventListener("keydown", function (event) {
        if (event.key === "Enter") saveEdit(contact, input.value);
        if (event.key === "Escape") cancelEdit();
      });

      item.appendChild(input);
      item.appendChild(makeButton("Save", "save-button", "Save new name", function () {
        saveEdit(contact, input.value);
      }));
      item.appendChild(makeButton("Cancel", "small-outline-button", "Cancel editing", cancelEdit));
      contactsList.appendChild(item);
      input.focus();
      input.select();
      return;
    }

    // NORMAL MODE: the name, plus Delete and Edit for your own contacts
    const nameText = document.createElement("span");
    nameText.className = "contact-name";
    nameText.textContent = contact.name; // textContent keeps names as plain text
    item.appendChild(nameText);

    if (isMine) {
      const actions = document.createElement("span");
      actions.className = "row-actions";
      actions.appendChild(makeButton("Delete", "delete-button", "Delete " + name, function () {
        deleteContact(contact);
      }));
      actions.appendChild(makeButton("Edit", "small-outline-button", "Edit " + name, function () {
        startEdit(contact);
      }));
      item.classList.add("has-actions");
      item.appendChild(actions);
    }

    contactsList.appendChild(item);
  });
}

// Switch one row into edit mode
function startEdit(contact) {
  editingId = contact.id;
  renderContacts();
}

// Leave edit mode without saving
function cancelEdit() {
  editingId = null;
  renderContacts();
}

// Save the new name (only works for contacts you added)
async function saveEdit(contact, newValue) {
  const oldName = contact.name.trim();
  const newName = newValue.trim(); // remove extra spaces/line breaks

  if (newName === "") {
    setStatus("Please type a name first.", true);
    return;
  }
  if (newName === contact.name) {
    cancelEdit(); // nothing changed
    return;
  }

  setStatus("Saving…", false);

  try {
    const response = await fetch(
      SUPABASE_URL + "/rest/v1/contacts?id=eq." + encodeURIComponent(contact.id),
      {
        method: "PATCH", // PATCH = change part of a row
        headers: {
          apikey: SUPABASE_PUBLISHABLE_KEY,
          Authorization: "Bearer " + accessToken, // proves who is signed in
          "Content-Type": "application/json",
          Prefer: "return=representation", // send back what was changed
        },
        body: JSON.stringify({ name: newName }), // ONLY the name is sent
      }
    );

    if (!response.ok) {
      const problem = await response.json().catch(function () { return {}; });
      console.error("Edit error:", problem);

      if (problem.code && problem.code.startsWith("PGRST3")) {
        showSignedOut();
        setStatus("Your sign-in expired. Please sign in again.", true);
      } else if (problem.code === "23514") {
        setStatus("Names must be 1 to 100 characters.", true);
      } else {
        setStatus("Couldn't save that change. Please try again.", true);
      }
      return;
    }

    // If RLS didn't allow it, Supabase changes nothing and sends back an empty list
    const changed = await response.json();
    if (changed.length === 0) {
      setStatus('"' + oldName + '" could not be edited. You can only edit contacts you added.', true);
    } else {
      setStatus('Renamed "' + oldName + '" to "' + newName + '".', false);
    }

    editingId = null;
    await loadContacts(); // refresh the list
  } catch (error) {
    console.error("Edit error:", error);
    setStatus("Couldn't reach Supabase. Please try again.", true);
  }
}

// Delete one contact (only works for contacts you added)
async function deleteContact(contact) {
  const name = contact.name.trim();
  if (!confirm('Are you sure you want to delete "' + name + '"?')) {
    return; // you clicked Cancel
  }

  setStatus("Deleting…", false);

  try {
    const response = await fetch(
      SUPABASE_URL + "/rest/v1/contacts?id=eq." + encodeURIComponent(contact.id),
      {
        method: "DELETE",
        headers: {
          apikey: SUPABASE_PUBLISHABLE_KEY,
          Authorization: "Bearer " + accessToken, // proves who is signed in
          Prefer: "return=representation", // send back what was deleted
        },
      }
    );

    if (!response.ok) {
      const problem = await response.json().catch(function () { return {}; });
      console.error("Delete error:", problem);

      if (problem.code && problem.code.startsWith("PGRST3")) {
        showSignedOut();
        setStatus("Your sign-in expired. Please sign in again.", true);
      } else {
        setStatus("Couldn't delete that contact. Please try again.", true);
      }
      return;
    }

    // If RLS didn't allow it, Supabase deletes nothing and sends back an empty list
    const deleted = await response.json();
    if (deleted.length === 0) {
      setStatus('"' + name + '" could not be deleted. You can only delete contacts you added.', true);
    } else {
      setStatus('Deleted "' + name + '".', false);
    }

    await loadContacts(); // refresh the list
  } catch (error) {
    console.error("Delete error:", error);
    setStatus("Couldn't reach Supabase. Please try again.", true);
  }
}

loadContacts();

// ---------------------------------------------------------------
// Signing in and adding a contact
// ---------------------------------------------------------------
// Only signed-in users may add (and edit or delete their own) contacts. Supabase's Row Level
// Security checks this on the server, so it can't be skipped by
// changing this file.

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
  currentUserId = null;
  editingId = null;
  signInForm.hidden = false;
  addContactForm.hidden = true;
  loadContacts(); // redraw the list without Delete/Edit buttons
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
    currentUserId = data.user.id;
    showSignedIn(data.user.email);
    loadContacts(); // redraw the list so your Delete buttons appear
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
