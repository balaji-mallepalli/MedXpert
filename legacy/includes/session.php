<?php
session_start();

// Function to check if user is logged in
function isLoggedIn() {
    return isset($_SESSION['user_id']) && isset($_SESSION['user_type']);
}

// Function to check if user is a doctor
function isDoctor() {
    return isLoggedIn() && $_SESSION['user_type'] === 'doctor';
}

// Function to check if user is a patient
function isPatient() {
    return isLoggedIn() && $_SESSION['user_type'] === 'patient';
}

// Function to redirect to appropriate dashboard
function redirectToDashboard() {
    if (isDoctor()) {
        header("Location: ../doctor-dashboard.php");
    } elseif (isPatient()) {
        header("Location: ../patient-dashboard.php");
    } else {
        header("Location: ../index1.html");
    }
    exit();
}

// Function to redirect if not logged in
function requireLogin() {
    if (!isLoggedIn()) {
        header("Location: ../index1.html");
        exit();
    }
}

// Function to redirect if not a doctor
function requireDoctor() {
    if (!isDoctor()) {
        header("Location: ../index1.html");
        exit();
    }
}

// Function to redirect if not a patient
function requirePatient() {
    if (!isPatient()) {
        header("Location: ../index1.html");
        exit();
    }
}

// Function to get current user ID
function getCurrentUserId() {
    return $_SESSION['user_id'] ?? null;
}

// Function to get current user type
function getCurrentUserType() {
    return $_SESSION['user_type'] ?? null;
}

// Function to get current user name
function getCurrentUserName() {
    return $_SESSION['name'] ?? null;
}

// Function to logout
function logout() {
    session_unset();
    session_destroy();
    header("Location: ../index1.html");
    exit();
}
?> 