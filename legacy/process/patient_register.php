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
    $date_of_birth = $_POST['date_of_birth'];
    $gender = $_POST['gender'];
    $password = $_POST['password'];
    $confirm_password = $_POST['confirm_password'];
    
    // Validate passwords match
    if ($password !== $confirm_password) {
        $_SESSION['error'] = "Passwords do not match";
        header("Location: ../patient-signup.html");
        exit();
    }
    
    // Validate email format
    if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
        $_SESSION['error'] = "Invalid email format";
        header("Location: ../patient-signup.html");
        exit();
    }
    
    // Hash the password
    $hashed_password = password_hash($password, PASSWORD_DEFAULT);
    
    try {
        // Check if email already exists
        $stmt = $conn->prepare("SELECT id FROM patients WHERE email = ?");
        $stmt->execute([$email]);
        
        if ($stmt->rowCount() > 0) {
            $_SESSION['error'] = "Email already registered";
            header("Location: ../patient-signup.html");
            exit();
        }
        
        // Insert new patient
        $stmt = $conn->prepare("INSERT INTO patients (full_name, email, phone, date_of_birth, gender, password) VALUES (?, ?, ?, ?, ?, ?)");
        $stmt->execute([$full_name, $email, $phone, $date_of_birth, $gender, $hashed_password]);
        
        // Set success message
        $_SESSION['success'] = "Registration successful! Please login with your credentials.";
        
        // Redirect to login page
        header("Location: ../patient-login.html");
        exit();
        
    } catch (PDOException $e) {
        $_SESSION['error'] = "Registration failed: " . $e->getMessage();
        header("Location: ../patient-signup.html");
        exit();
    }
} else {
    // If not a POST request, redirect to signup page
    header("Location: ../patient-signup.html");
    exit();
}
?> 