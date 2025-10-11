<?php
/**
 * Expense Tracker Sync Server - PHP Implementation
 * Main server entry point
 */

header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type, Authorization');

// Handle preflight OPTIONS requests
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit();
}

require_once 'config.php';
require_once 'database.php';
require_once 'auth.php';
require_once 'managements.php';

// Initialize database and services
$database = new Database();
$moneyManager = new MoneyManagement($database);

// Get request method and path
$method = $_SERVER['REQUEST_METHOD'];
$request = $_SERVER['REQUEST_URI'];
$path = parse_url($request, PHP_URL_PATH);

// Debug logging (remove in production)
error_log("DEBUG: Original path: " . $path);
error_log("DEBUG: Request URI: " . $request);
error_log("DEBUG: Method: " . $method);

// Remove base path if running in subdirectory or directly
$basePaths = ['/api', '/expense-tracker-sync', '/expense-tracker-sync/index.php'];
foreach ($basePaths as $basePath) {
    if (strpos($path, $basePath) === 0) {
        $path = substr($path, strlen($basePath));
        break;
    }
}

error_log("DEBUG: Final path after basePath removal: " . $path);

// Route requests
try {
    switch ($path) {
        case '/test':
            handleTest();
            break;
            
        case '/upload':
            if ($method !== 'POST') {
                throw new Exception('Method not allowed', 405);
            }
            handleUpload($database);
            break;
            
        case '/download':
            if ($method !== 'GET') {
                throw new Exception('Method not allowed', 405);
            }
            handleDownload($database);
            break;
            
        case '/stats':
            if ($method !== 'GET') {
                throw new Exception('Method not allowed', 405);
            }
            handleStats($database);
            break;
            
        default:
            // Check for allocation routes
            if (preg_match('/^\/allocations(\/([a-zA-Z0-9_-]+))?$/', $path, $matches)) {
                $allocationId = $matches[2] ?? null;
                handleAllocations($method, $allocationId, $moneyManager);
            } else {
                throw new Exception("Endpoint not found: '$path'. Available endpoints: /test, /upload, /download, /stats, /allocations", 404);
            }
    }
} catch (Exception $e) {
    http_response_code($e->getCode() ?: 500);
    echo json_encode([
        'error' => $e->getMessage(),
        'debug_path' => $path ?? 'undefined',
        'debug_method' => $method ?? 'undefined',
        'debug_uri' => $request ?? 'undefined',
        'timestamp' => date('c')
    ]);
}

/**
 * Handle all requests related to money management/allocations
 */
function handleAllocations($method, $id, $moneyManager) {
    if (!authenticateRequest()) {
        http_response_code(401);
        echo json_encode(['error' => 'Invalid API key']);
        return;
    }

    $deviceId = $_GET['deviceId'] ?? null;
    if (!$deviceId) {
        throw new Exception('Device ID is required for allocation management', 400);
    }

    $input = file_get_contents('php://input');
    $data = json_decode($input, true);

    switch ($method) {
        case 'GET':
            $allocations = $moneyManager->getAllocations($deviceId);
            echo json_encode(['success' => true, 'data' => $allocations]);
            break;

        case 'POST':
            $newId = $moneyManager->createAllocation($data, $deviceId);
            echo json_encode(['success' => true, 'message' => 'Allocation created successfully', 'id' => $newId]);
            break;

        case 'PUT':
            if (!$id) {
                throw new Exception('Allocation ID is required for update', 400);
            }
            $data['id'] = $id;
            $moneyManager->updateAllocation($data, $deviceId);
            echo json_encode(['success' => true, 'message' => 'Allocation updated successfully']);
            break;

        case 'DELETE':
            if (!$id) {
                throw new Exception('Allocation ID is required for deletion', 400);
            }
            $moneyManager->deleteAllocation($id, $deviceId);
            echo json_encode(['success' => true, 'message' => 'Allocation deleted successfully']);
            break;

        default:
            throw new Exception('Method not allowed for this endpoint', 405);
    }
}

/**
 * Test connection endpoint
 */
function handleTest() {
    // Authenticate request
    if (!authenticateRequest()) {
        http_response_code(401);
        echo json_encode(['error' => 'Invalid API key']);
        return;
    }
    
    echo json_encode([
        'status' => 'ok',
        'message' => 'Server is ready for sync',
        'timestamp' => date('c'),
        'server' => 'PHP Expense Tracker Sync Server v1.0'
    ]);
}

/**
 * Upload data from client
 */
function handleUpload($database) {
    // Authenticate request
    if (!authenticateRequest()) {
        http_response_code(401);
        echo json_encode(['error' => 'Invalid API key']);
        return;
    }
    
    // Get JSON input
    $input = file_get_contents('php://input');
    $data = json_decode($input, true);
    
    if (!$data) {
        throw new Exception('Invalid JSON data', 400);
    }
    
    $deviceId = $data['deviceId'] ?? 'unknown';
    $timestamp = $data['timestamp'] ?? date('c');
    
    $stats = [
        'expenses_processed' => 0,
        'income_processed' => 0,
        'categories_processed' => 0
    ];
    
    // Process expenses
    if (isset($data['expenses']) && is_array($data['expenses'])) {
        foreach ($data['expenses'] as $expense) {
            $database->upsertExpense($expense, $deviceId);
            $stats['expenses_processed']++;
        }
    }
    
    // Process income
    if (isset($data['income']) && is_array($data['income'])) {
        foreach ($data['income'] as $income) {
            $database->upsertIncome($income, $deviceId);
            $stats['income_processed']++;
        }
    }
    
    // Process categories
    if (isset($data['categories']) && is_array($data['categories'])) {
        foreach ($data['categories'] as $category) {
            $database->upsertCategory($category);
            $stats['categories_processed']++;
        }
    }
    
    // Log sync activity
    $database->logSync($deviceId, 'upload', 'all', array_sum($stats));
    
    echo json_encode([
        'success' => true,
        'message' => 'Data uploaded successfully',
        'timestamp' => date('c'),
        'stats' => $stats
    ]);
}

/**
 * Download data to client
 */
function handleDownload($database) {
    // Authenticate request
    if (!authenticateRequest()) {
        http_response_code(401);
        echo json_encode(['error' => 'Invalid API key']);
        return;
    }
    
    $deviceId = $_GET['deviceId'] ?? null;
    $isNewDevice = $_GET['isNewDevice'] ?? 'false'; // Check if device has no local data
    
    if (!$deviceId) {
        throw new Exception('Device ID is required', 400);
    }
    
    // If it's a new device (no local data), include ALL data
    // Otherwise, exclude the requesting device's data to avoid conflicts
    if ($isNewDevice === 'true') {
        // New device: get ALL data from server
        $expenses = $database->getAllExpenses();
        $income = $database->getAllIncome();
    } else {
        // Existing device: exclude own data to avoid conflicts
        $expenses = $database->getAllExpenses($deviceId);
        $income = $database->getAllIncome($deviceId);
    }
    
    $categories = $database->getAllCategories();
    
    // Log sync activity
    $totalRecords = count($expenses) + count($income) + count($categories);
    $syncType = $isNewDevice === 'true' ? 'initial_download' : 'download';
    $database->logSync($deviceId, $syncType, 'all', $totalRecords);
    
    echo json_encode([
        'expenses' => $expenses,
        'income' => $income,
        'categories' => $categories,
        'timestamp' => date('c'),
        'deviceId' => 'server',
        'version' => '1.0.0'
    ]);
}

/**
 * Get server statistics
 */
function handleStats($database) {
    // Authenticate request
    if (!authenticateRequest()) {
        http_response_code(401);
        echo json_encode(['error' => 'Invalid API key']);
        return;
    }
    
    $stats = $database->getStats();
    $recentSyncs = $database->getRecentSyncs(10);
    
    echo json_encode([
        'stats' => $stats,
        'recent_syncs' => $recentSyncs,
        'timestamp' => date('c')
    ]);
}

?>
