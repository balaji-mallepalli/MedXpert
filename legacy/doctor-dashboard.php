<?php
session_start();

// Check if user is logged in
if (!isset($_SESSION['doctor_id'])) {
    header("Location: /MedXpert/doctor-login.html");
    exit();
}

// Get doctor data from session
$doctor_name = $_SESSION['doctor_name'];
$doctor_email = $_SESSION['doctor_email'];
?>
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Doctor Dashboard - MedXpert</title>
    <link rel="stylesheet" href="CSS/styles1.css">
    <link rel="stylesheet" href="CSS/doctor-dashboard.css">
</head>
<body>
    <nav class="navbar">
        <div class="nav-container">
            <a href="/" class="logo">
                <img src="992249.png" alt="MedXpert" class="logo-img">
                <span>MedXpert</span>
            </a>
            <div class="nav-links">
                <a href="doctor-appointments.html">Appointments</a>
                <a href="doctor-prescriptions.html">Prescriptions</a>
                <a href="patient-records.html">Patient Records</a>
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
                    <h1>Welcome, Dr. <?php echo htmlspecialchars($doctor_name); ?></h1>
                    <p class="last-visit">First time login: <span id="lastLogin">Just now</span></p>
                </div>
                <div class="header-actions">
                    <button class="primary-btn" onclick="window.location.href='doctor-appointments.html'">
                        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor">
                            <path d="M8 2v4M16 2v4M3 10h18M5 4h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z"/>
                        </svg>
                        View Schedule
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
                            <button class="stat-action" onclick="window.location.href='doctor-appointments.html'">
                                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor">
                                    <path d="M5 12h14M12 5l7 7-7 7"/>
                                </svg>
                            </button>
                        </div>
                        <div class="stat-info">
                            <h3>Today's Appointments</h3>
                            <div class="stat-details">
                                <p class="stat-number" id="todayAppointments">0</p>
                                <div class="stat-meta">
                                    <span class="stat-label">Next Appointment</span>
                                    <span class="stat-time" id="nextAppointmentTime">No appointments today</span>
                                </div>
                            </div>
                        </div>
                        <div class="stat-progress">
                            <div class="progress-bar" style="width: 60%"></div>
                        </div>
                    </div>
                </div>

                <!-- Patients Card -->
                <div class="stat-card">
                    <div class="stat-content">
                        <div class="stat-header">
                            <div class="stat-icon">
                                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor">
                                    <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/>
                                    <circle cx="9" cy="7" r="4"/>
                                    <path d="M23 21v-2a4 4 0 0 0-3-3.87"/>
                                    <path d="M16 3.13a4 4 0 0 1 0 7.75"/>
                                </svg>
                            </div>
                            <button class="stat-action" onclick="window.location.href='patient-records.html'">
                                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor">
                                    <path d="M5 12h14M12 5l7 7-7 7"/>
                                </svg>
                            </button>
                        </div>
                        <div class="stat-info">
                            <h3>Total Patients</h3>
                            <div class="stat-details">
                                <p class="stat-number" id="totalPatients">0</p>
                                <div class="stat-meta">
                                    <span class="stat-label">Active Patients</span>
                                    <span class="stat-time" id="activePatients">0</span>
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
                                    <path d="M12 2v20M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/>
                                </svg>
                            </div>
                            <button class="stat-action" onclick="window.location.href='doctor-prescriptions.html'">
                                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor">
                                    <path d="M5 12h14M12 5l7 7-7 7"/>
                                </svg>
                            </button>
                        </div>
                        <div class="stat-info">
                            <h3>Prescriptions</h3>
                            <div class="stat-details">
                                <p class="stat-number" id="totalPrescriptions">0</p>
                                <div class="stat-meta">
                                    <span class="stat-label">Today's Prescriptions</span>
                                    <span class="stat-time" id="todayPrescriptions">0</span>
                                </div>
                            </div>
                        </div>
                        <div class="stat-progress">
                            <div class="progress-bar" style="width: 60%"></div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    </main>

    <script src="JS/doctor-dashboard.js"></script>
</body>
</html> 