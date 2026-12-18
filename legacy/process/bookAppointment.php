<?php
session_start();

// Include database connection
include '../config/database.php';

header('Content-Type: application/json');

try {
    // Check if user is logged in
    if (!isset($_SESSION['patient_id'])) {
        throw new Exception("You must be logged in to book an appointment");
    }

    // Get form data
    $doctor_id = $_POST['doctor_id'] ?? null;
    $date = $_POST['date'] ?? null;
    $time = $_POST['time'] ?? null;

    // Validate inputs
    if (!$doctor_id || !$date || !$time) {
        throw new Exception("All fields are required");
    }

    // Validate date is not in the past
    $appointment_datetime = new DateTime("$date $time");
    $now = new DateTime();
    if ($appointment_datetime < $now) {
        throw new Exception("Appointment date and time must be in the future");
    }

    // Check if doctor exists and get their working hours
    $stmt = $pdo->prepare("
        SELECT id, working_hours_start, working_hours_end 
        FROM doctors 
        WHERE id = ?
    ");
    $stmt->execute([$doctor_id]);
    $doctor = $stmt->fetch(PDO::FETCH_ASSOC);
    
    if (!$doctor) {
        throw new Exception("Selected doctor not found");
    }

    // Check if appointment time is within doctor's working hours
    $appointment_time = strtotime($time);
    $working_start = strtotime($doctor['working_hours_start']);
    $working_end = strtotime($doctor['working_hours_end']);
    
    if ($appointment_time < $working_start || $appointment_time > $working_end) {
        throw new Exception("Appointment time must be within doctor's working hours");
    }

    // Check for existing appointments at the same time
    $stmt = $pdo->prepare("
        SELECT id FROM appointments 
        WHERE doctor_id = ? 
        AND appointment_date = ? 
        AND appointment_time = ? 
        AND status IN ('scheduled', 'confirmed')
    ");
    $stmt->execute([$doctor_id, $date, $time]);
    if ($stmt->rowCount() > 0) {
        throw new Exception("This time slot is already booked");
    }

    // Insert new appointment
    $stmt = $pdo->prepare("
        INSERT INTO appointments (
            patient_id, 
            doctor_id, 
            appointment_date, 
            appointment_time, 
            status,
            created_at
        ) VALUES (?, ?, ?, ?, 'scheduled', NOW())
    ");
    $stmt->execute([
        $_SESSION['patient_id'],
        $doctor_id,
        $date,
        $time
    ]);

    $appointment_id = $pdo->lastInsertId();

    // Get doctor details for confirmation
    $stmt = $pdo->prepare("
        SELECT d.full_name, d.specialization, d.working_hours_start, d.working_hours_end
        FROM doctors d
        WHERE d.id = ?
    ");
    $stmt->execute([$doctor_id]);
    $doctor = $stmt->fetch(PDO::FETCH_ASSOC);

    echo json_encode([
        'success' => true,
        'message' => 'Appointment booked successfully',
        'appointment_id' => $appointment_id,
        'doctor' => $doctor
    ]);

} catch (Exception $e) {
    error_log("Error in bookAppointment.php: " . $e->getMessage());
    echo json_encode([
        'success' => false,
        'error' => $e->getMessage()
    ]);
}
?>

