<?php
session_start();

// Include database connection
require_once 'db_connect.php';

if ($_SERVER["REQUEST_METHOD"] == "POST") {
    // Get form data
    $email = $_POST['email'];
    $password = $_POST['password'];
    
    // Validate email format
    if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
        $_SESSION['error'] = "Invalid email format";
        header("Location: ../patient-login.html");
        exit();
    }
    
    try {
        // Check if user exists in patients table
        $stmt = $conn->prepare("SELECT id, full_name, email, password FROM patients WHERE email = ?");
        $stmt->execute([$email]);
        
        if ($stmt->rowCount() == 1) {
            $user = $stmt->fetch(PDO::FETCH_ASSOC);
            
            // Verify password
            if (password_verify($password, $user['password'])) {
                // Set session variables
                $_SESSION['patient_id'] = $user['id'];
                $_SESSION['patient_name'] = $user['full_name'];
                $_SESSION['patient_email'] = $user['email'];
                $_SESSION['success'] = "Welcome back, " . $user['full_name'] . "!";
                
                // Redirect to dashboard
                header("Location: ../patient-dashboard.php");
                exit();
            } else {
                $_SESSION['error'] = "Invalid password. Please try again.";
                header("Location: ../patient-login.html");
                exit();
            }
        } else {
            $_SESSION['error'] = "No account found with this email. Please register first.";
            header("Location: ../patient-login.html");
            exit();
        }
        
    } catch (PDOException $e) {
        $_SESSION['error'] = "Login failed. Please try again later.";
        header("Location: ../patient-login.html");
        exit();
    }
} else {
    // If not a POST request, redirect to login page
    header("Location: ../patient-login.html");
    exit();
}
?> 