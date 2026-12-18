document.addEventListener('DOMContentLoaded', () => {
    const chatMessages = document.getElementById('chatMessages');
    const messageInput = document.getElementById('messageInput');
    const sendButton = document.getElementById('sendMessage');

    function addMessage(content, isUser = false) {
        const messageDiv = document.createElement('div');
        messageDiv.className = `message ${isUser ? 'user' : 'ai'}`;
        const formattedContent = isUser ? content : content.replace(/\n/g, '<br>');
        messageDiv.innerHTML = `
            <div class="message-content">
                <p>${formattedContent}</p>
                <span class="time">${new Date().toLocaleTimeString()}</span>
            </div>
        `;
        chatMessages.appendChild(messageDiv);
        chatMessages.scrollTop = chatMessages.scrollHeight;
    }

    async function getAIResponse(message) {
        try {
            const res = await fetch('http://localhost:3000/chat', {
                method: 'POST',
                headers: { 
                    'Content-Type': 'application/json',
                    'Accept': 'application/json'
                },
                body: JSON.stringify({ message })
            });

            if (!res.ok) {
                throw new Error(`HTTP error! status: ${res.status}`);
            }

            const data = await res.json();
            return data.reply;
        } catch (error) {
            console.error('AI request failed:', error);
            return "Sorry, I couldn't connect to the AI server. Please make sure the server is running.";
        }
    }

    async function handleSend() {
        const message = messageInput.value.trim();
        if (!message) return;

        addMessage(message, true);
        messageInput.value = '';

        addMessage("Typing...", false); // temporary loading message

        const response = await getAIResponse(message);

        // Remove the "Typing..." message
        const typingMsg = chatMessages.querySelector('.message.ai:last-child');
        if (typingMsg) typingMsg.remove();

        addMessage(response, false);
    }

    sendButton.onclick = handleSend;
    messageInput.onkeypress = (e) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            handleSend();
        }
    };

    addMessage('Hello! How can I help you today?', false);
});
