<?php
session_start();

// Include database connection
include '../config/database.php';

header('Content-Type: application/json');

try {
    // Check if user is admin
    if (!isset($_SESSION['is_admin']) || $_SESSION['is_admin'] !== true) {
        throw new Exception("Unauthorized access");
    }

    // Add working hours to doctors table
    $pdo->exec("
        ALTER TABLE doctors
        ADD COLUMN IF NOT EXISTS working_hours_start TIME DEFAULT '09:00:00',
        ADD COLUMN IF NOT EXISTS working_hours_end TIME DEFAULT '17:00:00'
    ");

    // Add appointment columns to appointments table
    $pdo->exec("
        ALTER TABLE appointments
        ADD COLUMN IF NOT EXISTS appointment_date DATE NOT NULL,
        ADD COLUMN IF NOT EXISTS appointment_time TIME NOT NULL,
        ADD COLUMN IF NOT EXISTS status ENUM('scheduled', 'confirmed', 'completed', 'cancelled') DEFAULT 'scheduled',
        ADD COLUMN IF NOT EXISTS created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    ");

    echo json_encode([
        'success' => true,
        'message' => 'Tables updated successfully with required columns'
    ]);

} catch (Exception $e) {
    error_log("Error in update_doctor_table.php: " . $e->getMessage());
    echo json_encode([
        'success' => false,
        'error' => $e->getMessage()
    ]);
}
?> 