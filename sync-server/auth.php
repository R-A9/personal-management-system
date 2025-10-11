<?php
/**
 * Authentication handler for API requests
 */

/**
 * Authenticate API requests using Bearer token
 */
function authenticateRequest() {
    // Skip authentication if not required
    if (!REQUIRE_API_KEY) {
        return true;
    }
    
    // Get authorization header
    $headers = getallheaders();
    $authHeader = $headers['Authorization'] ?? $headers['authorization'] ?? null;
    
    if (!$authHeader) {
        return false;
    }
    
    // Check if it's a Bearer token
    if (!preg_match('/Bearer\s+(.*)$/i', $authHeader, $matches)) {
        return false;
    }
    
    $token = $matches[1];
    
    // Validate token against configured API key
    return $token === API_KEY;
}

/**
 * Get all headers (fallback for servers that don't support getallheaders)
 */
if (!function_exists('getallheaders')) {
    function getallheaders() {
        $headers = [];
        foreach ($_SERVER as $name => $value) {
            if (substr($name, 0, 5) == 'HTTP_') {
                $headers[str_replace(' ', '-', ucwords(strtolower(str_replace('_', ' ', substr($name, 5)))))] = $value;
            }
        }
        return $headers;
    }
}

?>
