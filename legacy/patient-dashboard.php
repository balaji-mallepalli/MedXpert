<?php
session_start();

// Check if user is logged in
if (!isset($_SESSION['patient_id'])) {
    header("Location: /MedXpert/patient-login.html");
    exit();
}

// Get patient data from session
$patient_name = $_SESSION['patient_name'];
$patient_email = $_SESSION['patient_email'];
?>
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Patient Dashboard - MedXpert</title>
    <link rel="stylesheet" href="CSS/styles1.css">
    <link rel="stylesheet" href="CSS/patient-dashboard.css">
</head>
<body>
    <nav class="navbar">
        <div class="nav-container">
            <a href="/" class="logo">
                <img src="992249.png" alt="MedXpert" class="logo-img">
                <span>MedXpert</span>
            </a>
            <div class="nav-links">
                <a href="appointments.html">Appointments</a>
                <a href="medical-records.html">Medical Records</a>
                <a href="prescriptions.html">Prescriptions</a>
                <a href="ai-assistance.php" class="feature-link">AI Assistant</a>
                <a href="symptom-checker.php" class="feature-link">Symptom Checker</a>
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

    <main class="dashboard">
        <div class="dashboard-container">
            <div class="dashboard-header">
                <div class="welcome-section">
                    <h1>Welcome, <?php echo htmlspecialchars($patient_name); ?></h1>
                    <p class="last-visit">First time login: <span id="lastLogin">Just now</span></p>
                </div>
                <div class="header-actions">
                    <button class="primary-btn" onclick="window.location.href='appointments.html'">
                        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor">
                            <path d="M8 2v4M16 2v4M3 10h18M5 4h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z"/>
                        </svg>
                        Book Appointment
                    </button>
                </div>
            </div>

            <div class="stats-grid">
                <!-- Appointments Card -->
                <div class="stat-card">
                    <div class="stat-content">
                        <div class="stat-header">
                            <div class="stat-icon">
                                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor">
                                    <path d="M8 2v4M16 2v4M3 10h18M5 4h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z"/>
                                </svg>
                            </div>
                            <button class="stat-action" onclick="viewAppointments()">
                                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor">
                                    <path d="M5 12h14M12 5l7 7-7 7"/>
                                </svg>
                            </button>
                        </div>
                        <div class="stat-info">
                            <h3>Upcoming Appointments</h3>
                            <div class="stat-details">
                                <p class="stat-number" id="upcomingAppointments">0</p>
                                <div class="stat-meta">
                                    <span class="stat-label">Next Appointment</span>
                                    <span class="stat-time" id="nextAppointmentTime">No upcoming appointments</span>
                                </div>
                            </div>
                        </div>
                        <div class="stat-progress">
                            <div class="progress-bar" style="width: 60%"></div>
                        </div>
                    </div>
                </div>

                <!-- Prescriptions Card -->
                <div class="stat-card">
                    <div class="stat-content">
                        <div class="stat-header">
                            <div class="stat-icon">
                                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor">
                                    <path d="M12 2a3 3 0 0 0-3 3v1H6a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-3V5a3 3 0 0 0-3-3z"/>
                                </svg>
                            </div>
                            <button class="stat-action" onclick="viewPrescriptions()">
                                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor">
                                    <path d="M5 12h14M12 5l7 7-7 7"/>
                                </svg>
                            </button>
                        </div>
                        <div class="stat-info">
                            <h3>Active Prescriptions</h3>
                            <div class="stat-details">
                                <p class="stat-number" id="activePrescriptions">0</p>
                                <div class="stat-meta">
                                    <span class="stat-label">Next Renewal</span>
                                    <span class="stat-time">No prescriptions</span>
                                </div>
                            </div>
                        </div>
                        <div class="stat-progress">
                            <div class="progress-bar" style="width: 0%"></div>
                        </div>
                    </div>
                </div>

                <!-- Reports Card -->
                <div class="stat-card">
                    <div class="stat-content">
                        <div class="stat-header">
                            <div class="stat-icon">
                                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor">
                                    <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
                                    <path d="M14 2v6h6M16 13H8M16 17H8M10 9H8"/>
                                </svg>
                            </div>
                            <button class="stat-action" onclick="viewReports()">
                                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor">
                                    <path d="M5 12h14M12 5l7 7-7 7"/>
                                </svg>
                            </button>
                        </div>
                        <div class="stat-info">
                            <h3>Recent Reports</h3>
                            <div class="stat-details">
                                <p class="stat-number" id="recentReports">0</p>
                                <div class="stat-meta">
                                    <div class="stat-tags">
                                        <span class="tag">No reports yet</span>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            <div class="dashboard-grid">
                <div class="appointments-section">
                    <div class="section-header">
                        <h2>Upcoming Appointments</h2>
                        <a href="appointments.html"><button class="view-all-btn" onclick="viewAllAppointments()">View All</button></a>
                    </div>
                    <div class="appointments-list" id="appointmentsList">
                        <div class="empty-state">
                            <p>No appointments scheduled yet</p>
                            <button class="primary-btn" onclick="window.location.href='appointments.html'">Book Your First Appointment</button>
                        </div>
                    </div>
                </div>

                <div class="prescriptions-section">
                    <div class="section-header">
                        <h2>Recent Prescriptions</h2>
                        <button class="view-all-btn" onclick="viewAllPrescriptions()">View All</button>
                    </div>
                    <div class="prescriptions-list" id="prescriptionsList">
                        <div class="empty-state">
                            <p>No prescriptions yet</p>
                            <p>Your prescriptions will appear here after your first doctor visit</p>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    </main>
</body>
</html> 