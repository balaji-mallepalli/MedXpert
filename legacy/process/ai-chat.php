<?php
// Enable error reporting
error_reporting(E_ALL);
ini_set('display_errors', 1);

// Log the request
error_log("AI Chat Request Received: " . print_r($_SERVER, true));

header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: POST, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');

// Handle preflight requests
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit;
}

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    $rawData = file_get_contents('php://input');
    error_log("Raw POST data: " . $rawData);
    
    $data = json_decode($rawData, true);
    error_log("Decoded data: " . print_r($data, true));
    
    $message = $data['message'] ?? '';
    error_log("Message received: " . $message);

    // Simple response logic
    $response = [
        'reply' => "I received your message: " . htmlspecialchars($message)
    ];

    error_log("Sending response: " . json_encode($response));
    echo json_encode($response);
    exit;
}

// If not a POST request, return error
http_response_code(405);
echo json_encode(['error' => 'Method not allowed']); 