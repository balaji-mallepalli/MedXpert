<?php
// Start session
session_start();

// Include database connection
require_once 'db_connect.php';

// Check if form is submitted
if ($_SERVER["REQUEST_METHOD"] == "POST") {
    // Get form data
    $full_name = $_POST['full_name'];
    $email = $_POST['email'];
    $phone = $_POST['phone'];
    $specialization = $_POST['specialization'];
    $license_number = $_POST['license_number'];
    $experience_years = $_POST['experience_years'];
    $password = $_POST['password'];
    $confirm_password = $_POST['confirm_password'];
    
    // Validate passwords match
    if ($password !== $confirm_password) {
        $_SESSION['error'] = "Passwords do not match";
        header("Location: ../doctor-signup.html");
        exit();
    }
    
    // Validate email format
    if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
        $_SESSION['error'] = "Invalid email format";
        header("Location: ../doctor-signup.html");
        exit();
    }
    
    // Hash the password
    $hashed_password = password_hash($password, PASSWORD_DEFAULT);
    
    try {
        // Check if email already exists
        $stmt = $conn->prepare("SELECT id FROM doctors WHERE email = ?");
        $stmt->execute([$email]);
        
        if ($stmt->rowCount() > 0) {
            $_SESSION['error'] = "Email already registered";
            header("Location: ../doctor-signup.html");
            exit();
        }

        // Check if license number already exists
        $stmt = $conn->prepare("SELECT id FROM doctors WHERE license_number = ?");
        $stmt->execute([$license_number]);
        
        if ($stmt->rowCount() > 0) {
            $_SESSION['error'] = "License number already registered";
            header("Location: ../doctor-signup.html");
            exit();
        }
        
        // Insert new doctor
        $stmt = $conn->prepare("INSERT INTO doctors (full_name, email, phone, specialization, license_number, experience_years, password) 
                               VALUES (?, ?, ?, ?, ?, ?, ?)");
        $stmt->execute([$full_name, $email, $phone, $specialization, $license_number, $experience_years, $hashed_password]);
        
        // Set success message
        $_SESSION['success'] = "Registration successful! Please login with your credentials.";
        
        // Redirect to login page
        header("Location: ../doctor-login.html");
        exit();
        
    } catch (PDOException $e) {
        $_SESSION['error'] = "Registration failed: " . $e->getMessage();
        header("Location: ../doctor-signup.html");
        exit();
    }
} else {
    // If not a POST request, redirect to signup page
    header("Location: ../doctor-signup.html");
    exit();
}
?> 