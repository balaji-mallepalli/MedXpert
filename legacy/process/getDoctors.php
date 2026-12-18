<?php
session_start();

// Enable error reporting for debugging
error_reporting(E_ALL);
ini_set('display_errors', 1);

// Include database connection
$db_path = __DIR__ . '/../config/database.php';
if (!file_exists($db_path)) {
    die(json_encode([
        'success' => false,
        'error' => 'Database configuration file not found'
    ]));
}

include $db_path;

header('Content-Type: application/json');

try {
    // Get all doctors with their specialization
    $query = "SELECT id, full_name, specialization, experience_years 
              FROM doctors 
              ORDER BY full_name ASC";
    
    $stmt = $pdo->prepare($query);
    $stmt->execute();
    
    $doctors = $stmt->fetchAll(PDO::FETCH_ASSOC);
    
    echo json_encode([
        'success' => true,
        'data' => $doctors
    ]);

} catch (Exception $e) {
    error_log("Error in getDoctors.php: " . $e->getMessage());
    echo json_encode([
        'success' => false,
        'error' => $e->getMessage()
    ]);
}
?> 