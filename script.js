// Find the button and the empty message spot on the page
const button = document.getElementById("click-button");
const message = document.getElementById("message");

// When the button is clicked, show the congratulations text
button.addEventListener("click", function () {
  message.textContent = "Congratulations! You've successfully updated and published your website using Claude Code!";
});
