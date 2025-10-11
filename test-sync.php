<?php
/**
 * Test script to add sample data and test sync functionality
 */

// Test data to add to server
$testExpense = [
    'id' => 'test_expense_' . time(),
    'money' => 50.75,
    'currency' => 'PHP',
    'type' => ['name' => 'Food', 'value' => 'food'],
    'description' => 'Test expense from new device',
    'date' => date('Y-m-d H:i:s'),
    'device_id' => 'test-device-1'
];

$testIncome = [
    'id' => 'test_income_' . time(),
    'money' => 1000.00,
    'currency' => 'PHP',
    'information' => 'Test income from new device',
    'date' => date('Y-m-d H:i:s'),
    'device_id' => 'test-device-1'
];

$testCategory = [
    'id' => 'cat_' . time(),
    'name' => 'Test Category',
    'value' => 'test_category'
];

// Create upload payload
$uploadData = [
    'expenses' => [$testExpense],
    'income' => [$testIncome],
    'categories' => [$testCategory],
    'timestamp' => date('c'),
    'device_id' => 'test-device-1'
];

echo "Testing sync server...\n";
echo "Upload Data: " . json_encode($uploadData, JSON_PRETTY_PRINT) . "\n\n";

// Test upload
$ch = curl_init();
curl_setopt($ch, CURLOPT_URL, 'http://localhost/expense-tracker-sync/upload');
curl_setopt($ch, CURLOPT_POST, true);
curl_setopt($ch, CURLOPT_POSTFIELDS, json_encode($uploadData));
curl_setopt($ch, CURLOPT_HTTPHEADER, [
    'Content-Type: application/json',
    'Authorization: Bearer 123456'
]);
curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);

$uploadResult = curl_exec($ch);
$uploadHttpCode = curl_getinfo($ch, CURLINFO_HTTP_CODE);
curl_close($ch);

echo "Upload Result (HTTP $uploadHttpCode): $uploadResult\n\n";

// Test download for new device
echo "Testing download for NEW device...\n";
$ch = curl_init();
curl_setopt($ch, CURLOPT_URL, 'http://localhost/expense-tracker-sync/download?deviceId=new-device&isNewDevice=true');
curl_setopt($ch, CURLOPT_HTTPHEADER, [
    'Authorization: Bearer 123456'
]);
curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);

$downloadResult = curl_exec($ch);
$downloadHttpCode = curl_getinfo($ch, CURLINFO_HTTP_CODE);
curl_close($ch);

echo "Download Result for NEW device (HTTP $downloadHttpCode): $downloadResult\n\n";

// Test download for existing device
echo "Testing download for EXISTING device...\n";
$ch = curl_init();
curl_setopt($ch, CURLOPT_URL, 'http://localhost/expense-tracker-sync/download?deviceId=test-device-1&isNewDevice=false');
curl_setopt($ch, CURLOPT_HTTPHEADER, [
    'Authorization: Bearer 123456'
]);
curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);

$downloadResult2 = curl_exec($ch);
$downloadHttpCode2 = curl_getinfo($ch, CURLINFO_HTTP_CODE);
curl_close($ch);

echo "Download Result for EXISTING device (HTTP $downloadHttpCode2): $downloadResult2\n";
?>
