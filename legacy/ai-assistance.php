<?php
session_start();

// Check if user is logged in
if (!isset($_SESSION['patient_id'])) {
    header("Location: patient-login.html");
    exit();
}

// Get patient data from session
$patient_name = $_SESSION['patient_name'];
?>
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>AI Assistance - MedXpert</title>
    <link rel="stylesheet" href="CSS/styles1.css">
</head>
<body>
    <nav class="navbar">
        <div class="nav-container">
            <a href="/" class="logo">
                <img src="992249.png" alt="MedXpert" class="logo-img pulse-effect">
                <span>MedXpert</span>
            </a>
            <div class="nav-links">
                <a href="appointments.html">Appointments</a>
                <a href="medical-records.html">Medical Records</a>
                <a href="prescriptions.html">Prescriptions</a>
                <a href="ai-assistance.php" class="active">AI Assistant</a>
                <a href="symptom-checker.php">Symptom Checker</a>
            </div>
            <div class="user-menu">
                <a href="process/logout.php">
                    <button class="sign-in-btn">
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                            <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/>
                            <polyline points="16 17 21 12 16 7"/>
                            <line x1="21" y1="12" x2="9" y2="12"/>
                        </svg>
                        Sign Out
                    </button>
                </a>
            </div>
        </div>
    </nav>

    <main class="ai-chat">
        <div class="chat-container">
            <div class="chat-header">
                <h1>AI Health Assistant</h1>
                <p>Get instant health guidance from our AI assistant</p>
                <div class="ai-status">
                    <span class="status-dot pulse-effect"></span>
                    AI Assistant Online
                </div>
            </div>
            
            <div class="chat-messages" id="chatMessages">
                <!-- Welcome message will be added by JavaScript -->
            </div>
            
            <div class="chat-input">
                <div class="input-wrapper">
                    <textarea 
                        placeholder="Type your health-related question..." 
                        id="messageInput"
                        rows="3"
                    ></textarea>
                    <button id="sendMessage" class="send-btn">
                        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                            <path d="M22 2L11 13M22 2l-7 20-4-9-9-4 20-7z"/>
                        </svg>
                    </button>
                </div>
            </div>
        </div>
    </main>

    <script src="JS/ai-assistance.js"></script>
    <script src="JS/server.js"></script>
</body>
</html>