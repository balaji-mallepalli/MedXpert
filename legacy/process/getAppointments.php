<?php
session_start();
include '../config/database.php';

header('Content-Type: application/json');

if (!isset($_SESSION['patient_id'])) {
    echo json_encode(['success' => false, 'error' => 'Unauthorized access']);
    exit();
}

try {
    $patientId = $_SESSION['patient_id'];
    
    // Get pagination parameters
    $page = isset($_GET['page']) ? (int)$_GET['page'] : 1;
    $limit = isset($_GET['limit']) ? (int)$_GET['limit'] : 10;
    $offset = ($page - 1) * $limit;
    
    // Get total count for pagination
    $countQuery = "SELECT COUNT(*) as total FROM appointments WHERE patient_id = ?";
    $countStmt = $pdo->prepare($countQuery);
    $countStmt->execute([$patientId]);
    $totalCount = $countStmt->fetch(PDO::FETCH_ASSOC)['total'];
    
    // Get appointments with dynamic status based on time
    $query = "SELECT 
                a.id, 
                a.appointment_date, 
                a.appointment_time,
                CASE 
                    WHEN a.status = 'cancelled' THEN 'cancelled'
                    WHEN a.status = 'scheduled' AND 
                         CONCAT(a.appointment_date, ' ', a.appointment_time) <= NOW() AND 
                         CONCAT(a.appointment_date, ' ', a.appointment_time) > DATE_SUB(NOW(), INTERVAL 30 MINUTE) THEN 'in_progress'
                    WHEN a.status = 'scheduled' AND 
                         CONCAT(a.appointment_date, ' ', a.appointment_time) <= DATE_SUB(NOW(), INTERVAL 30 MINUTE) THEN 'completed'
                    ELSE a.status
                END as status,
                d.full_name AS doctor_name,
                d.specialization,
                d.email AS doctor_email,
                d.phone AS doctor_phone
              FROM appointments a
              JOIN doctors d ON a.doctor_id = d.id
              WHERE a.patient_id = ?
              ORDER BY 
                CASE 
                    WHEN a.status = 'cancelled' OR 
                         (a.status = 'scheduled' AND 
                          CONCAT(a.appointment_date, ' ', a.appointment_time) <= DATE_SUB(NOW(), INTERVAL 30 MINUTE)) THEN 2
                    ELSE 1
                END,
                a.appointment_date DESC, 
                a.appointment_time DESC
              LIMIT ? OFFSET ?";

    $stmt = $pdo->prepare($query);
    $stmt->bindValue(1, $patientId, PDO::PARAM_INT);
    $stmt->bindValue(2, $limit, PDO::PARAM_INT);
    $stmt->bindValue(3, $offset, PDO::PARAM_INT);
    $stmt->execute();
    $appointments = $stmt->fetchAll(PDO::FETCH_ASSOC);
    
    // Calculate total pages
    $totalPages = ceil($totalCount / $limit);
    
    echo json_encode([
        'success' => true,
        'data' => $appointments,
        'pagination' => [
            'current_page' => $page,
            'total_pages' => $totalPages,
            'total_items' => $totalCount,
            'items_per_page' => $limit
        ]
    ]);

} catch (Exception $e) {
    echo json_encode([
        'success' => false,
        'error' => $e->getMessage()
    ]);
}
?>
