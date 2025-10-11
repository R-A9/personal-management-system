<?php
/**
 * Manages money allocation operations.
 */
class MoneyManagement {
    private $db;

    public function __construct(Database $db) {
        $this->db = $db;
    }

    /**
     * Get all allocations for a specific device.
     */
    public function getAllocations($deviceId) {
        return $this->db->getAllocations($deviceId);
    }

    /**
     * Create a new allocation.
     */
    public function createAllocation($data, $deviceId) {
        // Basic validation
        if (!isset($data['name'], $data['source_type'], $data['source_value'], $data['target_name'], $data['percentage'], $data['currency'])) {
            throw new Exception('Missing required allocation fields', 400);
        }
        return $this->db->upsertAllocation($data, $deviceId);
    }

    /**
     * Update an existing allocation.
     */
    public function updateAllocation($data, $deviceId) {
        if (!isset($data['id'])) {
            throw new Exception('Allocation ID is required for update', 400);
        }
        return $this->db->upsertAllocation($data, $deviceId);
    }

    /**
     * Delete an allocation.
     */
    public function deleteAllocation($id, $deviceId) {
        return $this->db->deleteAllocation($id, $deviceId);
    }
}
?>
