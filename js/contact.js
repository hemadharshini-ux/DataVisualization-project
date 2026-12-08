
document.getElementById("contactForm").addEventListener("submit", function(event) {
    event.preventDefault();

    document.getElementById("formStatus").textContent =
        "Thank you! Your form was validated successfully. " +
        "This demo does not send messages to a server.";

    this.reset();
});

