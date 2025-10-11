<?php
/**
 * Test script to verify server functionality
 * Run this to test your sync server setup
 */

require_once 'config.php';
require_once 'database.php';
require_once 'auth.php';

echo "<h1>Expense Tracker Sync Server Test</h1>";

// Test 1: Database Connection
echo "<h2>1. Database Connection Test</h2>";
try {
    $database = new Database();
    echo "✅ <strong>SUCCESS:</strong> Database connected successfully<br>";
    
    // Test database stats
    $stats = $database->getStats();
    echo "📊 <strong>Database Stats:</strong><br>";
    echo "- Expenses: " . $stats['expense_count'] . "<br>";
    echo "- Income: " . $stats['income_count'] . "<br>";
    echo "- Categories: " . $stats['category_count'] . "<br>";
    echo "- Devices: " . $stats['device_count'] . "<br>";
    echo "- Syncs (24h): " . $stats['syncs_last_24h'] . "<br>";
    
} catch (Exception $e) {
    echo "❌ <strong>ERROR:</strong> " . $e->getMessage() . "<br>";
}

// Test 2: Configuration
echo "<h2>2. Configuration Test</h2>";
echo "🔑 <strong>API Key Required:</strong> " . (REQUIRE_API_KEY ? 'Yes' : 'No') . "<br>";
echo "🌏 <strong>Timezone:</strong> " . TIMEZONE . "<br>";
echo "📅 <strong>Current Time:</strong> " . date('c') . "<br>";

// Test 3: Authentication
echo "<h2>3. Authentication Test</h2>";
$_SERVER['HTTP_AUTHORIZATION'] = 'Bearer ' . API_KEY;
if (authenticateRequest()) {
    echo "✅ <strong>SUCCESS:</strong> API key authentication working<br>";
} else {
    echo "❌ <strong>ERROR:</strong> API key authentication failed<br>";
}

// Test 4: Sample Data Insert
echo "<h2>4. Sample Data Test</h2>";
try {
    // Insert test expense
    $testExpense = [
        'id' => 'test_expense_' . time(),
        'money' => 100.50,
        'currency' => 'PHP',
        'type' => [
            'name' => 'Test Category',
            'value' => 'test'
        ],
        'description' => 'Test expense from server test',
        'date' => date('Y-m-d H:i:s'),
        'paymentMethod' => 'Cash',
        'deleted' => false
    ];
    
    $database->upsertExpense($testExpense, 'test_device');
    echo "✅ <strong>SUCCESS:</strong> Test expense created<br>";
    
    // Insert test income
    $testIncome = [
        'id' => 'test_income_' . time(),
        'amount' => 5000.00,
        'currency' => 'PHP',
        'source' => 'Test Income Source',
        'description' => 'Test income from server test',
        'date' => date('Y-m-d H:i:s'),
        'deleted' => false
    ];
    
    $database->upsertIncome($testIncome, 'test_device');
    echo "✅ <strong>SUCCESS:</strong> Test income created<br>";
    
    // Insert test category
    $testCategory = [
        'name' => 'Test Category',
        'value' => 'test',
        'icon' => '🧪',
        'color' => '#007bff'
    ];
    
    $database->upsertCategory($testCategory);
    echo "✅ <strong>SUCCESS:</strong> Test category created<br>";
    
} catch (Exception $e) {
    echo "❌ <strong>ERROR:</strong> " . $e->getMessage() . "<br>";
}

// Test 5: API Endpoints
echo "<h2>5. API Endpoints Test</h2>";
$baseUrl = 'http' . (isset($_SERVER['HTTPS']) ? 's' : '') . '://' . $_SERVER['HTTP_HOST'] . dirname($_SERVER['PHP_SELF']);

echo "🔗 <strong>Test these endpoints:</strong><br>";
echo "- Test: <a href='{$baseUrl}/test'>{$baseUrl}/test</a><br>";
echo "- Stats: <a href='{$baseUrl}/stats'>{$baseUrl}/stats</a><br>";
echo "- Upload: {$baseUrl}/upload (POST)<br>";
echo "- Download: {$baseUrl}/download?deviceId=test (GET)<br>";

echo "<h2>✅ Server Test Complete</h2>";
echo "<p><strong>If all tests passed, your sync server is ready!</strong></p>";
echo "<p>Configure your mobile app with:</p>";
echo "<ul>";
echo "<li><strong>Server URL:</strong> {$baseUrl}</li>";
echo "<li><strong>API Key:</strong> " . API_KEY . "</li>";
echo "</ul>";

?>
