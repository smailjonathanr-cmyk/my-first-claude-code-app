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
