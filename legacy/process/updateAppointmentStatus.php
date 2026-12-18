<?php
session_start();
include '../config/database.php';

header('Content-Type: application/json');

if (!isset($_SESSION['patient_id'])) {
    echo json_encode(['success' => false, 'error' => 'Unauthorized access']);
    exit();
}

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    echo json_encode(['success' => false, 'error' => 'Invalid request method']);
    exit();
}

try {
    $appointmentId = $_POST['appointment_id'] ?? null;
    $status = $_POST['status'] ?? null;
    
    if (!$appointmentId || !$status) {
        throw new Exception('Missing required parameters');
    }
    
    // Validate status
    $validStatuses = ['scheduled', 'in_progress', 'completed', 'cancelled'];
    if (!in_array($status, $validStatuses)) {
        throw new Exception('Invalid status');
    }
    
    // Update appointment status
    $query = "UPDATE appointments SET status = ? WHERE id = ? AND patient_id = ?";
    $stmt = $pdo->prepare($query);
    $stmt->execute([$status, $appointmentId, $_SESSION['patient_id']]);
    
    if ($stmt->rowCount() === 0) {
        throw new Exception('Appointment not found or unauthorized');
    }
    
    echo json_encode(['success' => true]);
    
} catch (Exception $e) {
    echo json_encode([
        'success' => false,
        'error' => $e->getMessage()
    ]);
}
?> 