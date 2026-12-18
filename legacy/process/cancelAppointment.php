<?php
session_start();
include '../db.php';

header('Content-Type: application/json');

if (!isset($_SESSION['patient_id'])) {
    echo json_encode(['success' => false, 'error' => 'Unauthorized access']);
    exit();
}

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    try {
        $data = json_decode(file_get_contents('php://input'), true);
        $appointmentId = $data['appointment_id'] ?? null;
        
        if (!$appointmentId) {
            throw new Exception('Appointment ID is required');
        }
        
        // Verify that the appointment belongs to the current patient
        $verifyQuery = "SELECT id FROM appointments 
                       WHERE id = ? AND patient_id = ? AND status = 'scheduled'";
        $verifyStmt = $conn->prepare($verifyQuery);
        if ($verifyStmt === false) {
            throw new Exception("Failed to prepare verification statement");
        }
        
        $verifyStmt->bind_param("ii", $appointmentId, $_SESSION['patient_id']);
        if (!$verifyStmt->execute()) {
            throw new Exception("Failed to verify appointment");
        }
        
        if ($verifyStmt->get_result()->num_rows === 0) {
            throw new Exception("Appointment not found or cannot be canceled");
        }
        
        // Update appointment status to canceled
        $updateQuery = "UPDATE appointments 
                       SET status = 'canceled', 
                           canceled_at = CURRENT_TIMESTAMP 
                       WHERE id = ?";
        $updateStmt = $conn->prepare($updateQuery);
        if ($updateStmt === false) {
            throw new Exception("Failed to prepare update statement");
        }
        
        $updateStmt->bind_param("i", $appointmentId);
        if (!$updateStmt->execute()) {
            throw new Exception("Failed to cancel appointment");
        }
        
        echo json_encode([
            'success' => true,
            'message' => 'Appointment canceled successfully'
        ]);
        
    } catch (Exception $e) {
        echo json_encode([
            'success' => false,
            'error' => $e->getMessage()
        ]);
    }
} else {
    echo json_encode([
        'success' => false,
        'error' => 'Invalid request method'
    ]);
}
?> 