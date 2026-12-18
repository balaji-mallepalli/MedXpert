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
    <title>Symptom Checker</title>
    <link rel="stylesheet" href="CSS/styles1.css">
    <link rel="stylesheet" href="CSS/patient-portal.css">
    <link rel="stylesheet" href="CSS/symptom-checker.css">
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
                <a href="ai-assistance.php">AI Assistant</a>
                <a href="symptom-checker.php" class="active">Symptom Checker</a>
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

    <main class="main-content">
        <div class="container">
            <h1 class="page-title">Symptom Checker</h1>
            
            <!-- Progress Indicator -->
            <div class="progress-indicator">
                <div class="progress-step active" data-step="1">Select Symptoms</div>
                <div class="progress-step" data-step="2">Additional Info</div>
                <div class="progress-step" data-step="3">Analysis</div>
            </div>

            <!-- Step 1: Symptom Selection -->
            <div class="symptom-section active">
                <!-- Search Box -->
                <div class="search-container">
                    <input type="text" id="symptomSearch" class="search-input" placeholder="Type to search symptoms..." autocomplete="off">
                    <div class="search-suggestions" id="searchSuggestions"></div>
                </div>

                <!-- Selected Symptoms -->
                <div id="selectedSymptoms" class="selected-symptoms"></div>

                <!-- Category Tabs -->
                <div class="category-tabs">
                    <div class="category-tab active" data-category="general">General</div>
                    <div class="category-tab" data-category="head">Head & Neck</div>
                    <div class="category-tab" data-category="chest">Chest</div>
                    <div class="category-tab" data-category="abdomen">Abdomen</div>
                    <div class="category-tab" data-category="limbs">Limbs</div>
                </div>

                <!-- Symptom Grid -->
                <div id="symptomGrid" class="symptom-grid"></div>
            </div>

            <!-- Step 2: Additional Information -->
            <div class="symptom-section">
                <h2 class="section-title">Additional Information</h2>
                <div class="form-group">
                    <label>How long have you been experiencing these symptoms?</label>
                    <select id="duration" class="form-select">
                        <option value="hours">Few hours</option>
                        <option value="days">Few days</option>
                        <option value="weeks">Few weeks</option>
                        <option value="months">Few months or more</option>
                    </select>
                </div>
                <div class="form-group">
                    <label>Rate the severity (1-10):</label>
                    <div class="slider-container">
                        <input type="range" id="severitySlider" class="form-range" min="1" max="10" value="5">
                        <span id="severityValue" class="range-value">5</span>
                    </div>
                </div>
                <div class="form-group">
                    <label>Do you have any of these conditions?</label>
                    <div class="checkbox-group">
                        <label class="checkbox-label"><input type="checkbox" value="diabetes"> Diabetes</label>
                        <label class="checkbox-label"><input type="checkbox" value="hypertension"> Hypertension</label>
                        <label class="checkbox-label"><input type="checkbox" value="heart_disease"> Heart Disease</label>
                        <label class="checkbox-label"><input type="checkbox" value="asthma"> Asthma</label>
                    </div>
                </div>
            </div>

            <!-- Step 3: Analysis Results -->
            <div class="symptom-section">
                <h2 class="section-title">Analysis Results</h2>
                <div class="results-loading">
                    <div class="spinner"></div>
                    <p>Analyzing your symptoms...</p>
                </div>
                <div id="resultsContent" class="results-content"></div>
            </div>

            <!-- Navigation Buttons -->
            <div class="navigation-buttons">
                <button id="prevBtn" class="btn btn-secondary">Previous</button>
                <button id="nextBtn" class="btn btn-primary">Next</button>
                <button id="analyzeBtn" class="btn btn-primary">Analyze Symptoms</button>
            </div>

            <!-- Emergency Notice -->
            <div class="emergency-notice">
                <strong>Important:</strong> If you are experiencing a medical emergency, please call emergency services immediately.
            </div>
        </div>
    </main>

    <script src="JS/symptom-checker.js"></script>
</body>
</html>