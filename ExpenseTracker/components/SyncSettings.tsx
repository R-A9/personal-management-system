import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TextInput,
  TouchableOpacity,
  Switch,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { SyncService, SyncConfig, SyncStatus } from '@/services/syncService';
import { useThemeColor } from '@/hooks/useThemeColor';

export default function SyncSettings() {
  const [config, setConfig] = useState<SyncConfig>({
    serverUrl: '',
    syncInterval: 30,
    enabled: false,
    autoSync: false,
    conflictResolution: 'newest',
  });
  
  const [status, setStatus] = useState<SyncStatus>({
    isRunning: false,
    totalRecords: 0,
    syncedRecords: 0,
    failedRecords: 0,
  });

  const [loading, setLoading] = useState(false);
  const [testing, setTesting] = useState(false);
  const [apiKey, setApiKey] = useState('');

  // Theme colors
  const backgroundColor = useThemeColor({}, 'background');
  const textColor = useThemeColor({}, 'text');
  const textColorLight = useThemeColor({}, 'icon');
  const cardBg = backgroundColor === '#000000' ? '#1C1C1E' : '#FFFFFF';
  const tintColor = useThemeColor({}, 'tint');

  useEffect(() => {
    loadSyncData();
  }, []);

  const loadSyncData = async () => {
    try {
      const [syncConfig, syncStatus] = await Promise.all([
        SyncService.getConfig(),
        SyncService.getStatus(),
      ]);
      
      setConfig(syncConfig);
      setStatus(syncStatus);
      setApiKey(syncConfig.apiKey || '');
    } catch (error) {
      console.error('Error loading sync data:', error);
    }
  };

  const handleSaveConfig = async () => {
    try {
      setLoading(true);
      
      const newConfig = {
        ...config,
        apiKey: apiKey || undefined,
      };
      
      await SyncService.updateConfig(newConfig);
      await loadSyncData();
      
      Alert.alert('Success', 'Sync settings saved successfully');
    } catch (error) {
      console.error('Error saving config:', error);
      Alert.alert('Error', 'Failed to save sync settings');
    } finally {
      setLoading(false);
    }
  };

  const handleTestConnection = async () => {
    if (!config.serverUrl) {
      Alert.alert('Error', 'Please enter a server URL');
      return;
    }

    try {
      setTesting(true);
      const success = await SyncService.testConnection(config.serverUrl, apiKey);
      
      if (success) {
        Alert.alert('Success', 'Connection test successful!');
      } else {
        Alert.alert('Error', 'Connection test failed. Please check your server URL and API key.');
      }
    } catch (error) {
      console.error('Connection test error:', error);
      Alert.alert('Error', 'Connection test failed');
    } finally {
      setTesting(false);
    }
  };

  const handleManualSync = async () => {
    if (!config.enabled) {
      Alert.alert('Error', 'Sync is disabled. Please enable sync first.');
      return;
    }

    try {
      setLoading(true);
      const success = await SyncService.performSync(true);
      
      if (success) {
        Alert.alert('Success', 'Manual sync completed successfully');
        await loadSyncData();
      } else {
        Alert.alert('Error', 'Manual sync failed');
      }
    } catch (error) {
      console.error('Manual sync error:', error);
      Alert.alert('Error', 'Manual sync failed');
    } finally {
      setLoading(false);
    }
  };

  const handleForceSync = async () => {
    Alert.alert(
      'Force Full Sync',
      'This will force a complete sync with the server. Continue?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Continue',
          style: 'destructive',
          onPress: async () => {
            try {
              setLoading(true);
              const success = await SyncService.forceFullSync();
              
              if (success) {
                Alert.alert('Success', 'Force sync completed successfully');
                await loadSyncData();
              } else {
                Alert.alert('Error', 'Force sync failed');
              }
            } catch (error) {
              console.error('Force sync error:', error);
              Alert.alert('Error', 'Force sync failed');
            } finally {
              setLoading(false);
            }
          },
        },
      ]
    );
  };

  const handleResetSync = async () => {
    Alert.alert(
      'Reset Sync',
      'This will reset all sync settings and stop automatic sync. Continue?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Reset',
          style: 'destructive',
          onPress: async () => {
            try {
              setLoading(true);
              await SyncService.reset();
              await loadSyncData();
              Alert.alert('Success', 'Sync settings reset successfully');
            } catch (error) {
              console.error('Reset sync error:', error);
              Alert.alert('Error', 'Failed to reset sync settings');
            } finally {
              setLoading(false);
            }
          },
        },
      ]
    );
  };

  return (
    <ScrollView style={[styles.container, { backgroundColor }]}>
      <View style={styles.content}>
        {/* Header */}
        <View style={styles.header}>
          <Text style={[styles.title, { color: textColor }]}>
            Sync Settings
          </Text>
          <Text style={[styles.subtitle, { color: textColorLight }]}>
            Configure cloud synchronization for your expense data
          </Text>
        </View>

        {/* Basic Configuration */}
        <View style={[styles.section, { backgroundColor: cardBg }]}>
          <Text style={[styles.sectionTitle, { color: textColor }]}>
            Server Configuration
          </Text>
          
          <View style={styles.inputGroup}>
            <Text style={[styles.label, { color: textColor }]}>Server URL *</Text>
            <TextInput
              style={[styles.input, { 
                borderColor: textColorLight + '40',
                color: textColor,
                backgroundColor: backgroundColor 
              }]}
              value={config.serverUrl}
              onChangeText={(text) => setConfig({ ...config, serverUrl: text })}
              placeholder="https://your-server.com"
              placeholderTextColor={textColorLight}
              autoCapitalize="none"
              autoCorrect={false}
            />
          </View>

          <View style={styles.inputGroup}>
            <Text style={[styles.label, { color: textColor }]}>API Key (Optional)</Text>
            <TextInput
              style={[styles.input, { 
                borderColor: textColorLight + '40',
                color: textColor,
                backgroundColor: backgroundColor 
              }]}
              value={apiKey}
              onChangeText={setApiKey}
              placeholder="Enter your API key"
              placeholderTextColor={textColorLight}
              secureTextEntry
              autoCapitalize="none"
              autoCorrect={false}
            />
          </View>

          <TouchableOpacity
            style={[styles.testButton, { backgroundColor: tintColor }]}
            onPress={handleTestConnection}
            disabled={testing}
          >
            {testing ? (
              <ActivityIndicator color="white" size="small" />
            ) : (
              <Ionicons name="wifi" size={20} color="white" />
            )}
            <Text style={styles.testButtonText}>
              {testing ? 'Testing...' : 'Test Connection'}
            </Text>
          </TouchableOpacity>
        </View>

        {/* Sync Settings */}
        <View style={[styles.section, { backgroundColor: cardBg }]}>
          <Text style={[styles.sectionTitle, { color: textColor }]}>
            Sync Settings
          </Text>

          <View style={styles.settingRow}>
            <View>
              <Text style={[styles.settingLabel, { color: textColor }]}>
                Enable Sync
              </Text>
              <Text style={[styles.settingDescription, { color: textColorLight }]}>
                Allow data synchronization with the server
              </Text>
            </View>
            <Switch
              value={config.enabled}
              onValueChange={(value) => setConfig({ ...config, enabled: value })}
              trackColor={{ false: textColorLight + '40', true: tintColor + '60' }}
              thumbColor={config.enabled ? tintColor : textColorLight}
            />
          </View>

          <View style={styles.settingRow}>
            <View>
              <Text style={[styles.settingLabel, { color: textColor }]}>
                Auto Sync
              </Text>
              <Text style={[styles.settingDescription, { color: textColorLight }]}>
                Automatically sync at regular intervals
              </Text>
            </View>
            <Switch
              value={config.autoSync}
              onValueChange={(value) => setConfig({ ...config, autoSync: value })}
              disabled={!config.enabled}
              trackColor={{ false: textColorLight + '40', true: tintColor + '60' }}
              thumbColor={config.autoSync ? tintColor : textColorLight}
            />
          </View>

          <View style={styles.inputGroup}>
            <Text style={[styles.label, { color: textColor }]}>
              Sync Interval (minutes)
            </Text>
            <TextInput
              style={[styles.input, { 
                borderColor: textColorLight + '40',
                color: textColor,
                backgroundColor: backgroundColor 
              }]}
              value={config.syncInterval.toString()}
              onChangeText={(text) => {
                const interval = parseInt(text) || 30;
                setConfig({ ...config, syncInterval: interval });
              }}
              keyboardType="numeric"
              editable={config.enabled && config.autoSync}
            />
          </View>

          <View style={styles.inputGroup}>
            <Text style={[styles.label, { color: textColor }]}>
              Conflict Resolution
            </Text>
            <View style={styles.conflictOptions}>
              {['local', 'remote', 'newest'].map((option) => (
                <TouchableOpacity
                  key={option}
                  style={[
                    styles.conflictOption,
                    { borderColor: textColorLight + '40' },
                    config.conflictResolution === option && {
                      backgroundColor: tintColor + '20',
                      borderColor: tintColor,
                    }
                  ]}
                  onPress={() => setConfig({ 
                    ...config, 
                    conflictResolution: option as 'local' | 'remote' | 'newest' 
                  })}
                >
                  <Text style={[
                    styles.conflictOptionText,
                    { color: textColor },
                    config.conflictResolution === option && { color: tintColor }
                  ]}>
                    {option.charAt(0).toUpperCase() + option.slice(1)}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        </View>

        {/* Sync Status */}
        <View style={[styles.section, { backgroundColor: cardBg }]}>
          <Text style={[styles.sectionTitle, { color: textColor }]}>
            Sync Status
          </Text>
          
          <View style={styles.statusRow}>
            <Text style={[styles.statusLabel, { color: textColorLight }]}>
              Status:
            </Text>
            <Text style={[styles.statusValue, { 
              color: status.isRunning ? '#FF9500' : 
                     status.lastError ? '#FF3B30' : '#34C759' 
            }]}>
              {status.isRunning ? 'Syncing...' : 
               status.lastError ? 'Error' : 'Ready'}
            </Text>
          </View>

          {status.lastSync && (
            <View style={styles.statusRow}>
              <Text style={[styles.statusLabel, { color: textColorLight }]}>
                Last Sync:
              </Text>
              <Text style={[styles.statusValue, { color: textColor }]}>
                {status.lastSync.toLocaleString()}
              </Text>
            </View>
          )}

          <View style={styles.statusRow}>
            <Text style={[styles.statusLabel, { color: textColorLight }]}>
              Total Records:
            </Text>
            <Text style={[styles.statusValue, { color: textColor }]}>
              {status.totalRecords}
            </Text>
          </View>

          {status.lastError && (
            <View style={styles.errorContainer}>
              <Ionicons name="warning" size={16} color="#FF3B30" />
              <Text style={[styles.errorText, { color: '#FF3B30' }]}>
                {status.lastError}
              </Text>
            </View>
          )}
        </View>

        {/* Action Buttons */}
        <View style={styles.actions}>
          <TouchableOpacity
            style={[styles.actionButton, { backgroundColor: tintColor }]}
            onPress={handleSaveConfig}
            disabled={loading}
          >
            {loading ? (
              <ActivityIndicator color="white" size="small" />
            ) : (
              <Ionicons name="checkmark" size={20} color="white" />
            )}
            <Text style={styles.actionButtonText}>Save Settings</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.actionButton, { backgroundColor: '#007AFF' }]}
            onPress={handleManualSync}
            disabled={loading || !config.enabled}
          >
            <Ionicons name="sync" size={20} color="white" />
            <Text style={styles.actionButtonText}>Manual Sync</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.actionButton, { backgroundColor: '#FF9500' }]}
            onPress={handleForceSync}
            disabled={loading || !config.enabled}
          >
            <Ionicons name="refresh" size={20} color="white" />
            <Text style={styles.actionButtonText}>Force Sync</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.actionButton, { backgroundColor: '#FF3B30' }]}
            onPress={handleResetSync}
            disabled={loading}
          >
            <Ionicons name="trash" size={20} color="white" />
            <Text style={styles.actionButtonText}>Reset Sync</Text>
          </TouchableOpacity>
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    padding: 16,
  },
  header: {
    marginBottom: 24,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 16,
    opacity: 0.7,
  },
  section: {
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 16,
  },
  inputGroup: {
    marginBottom: 16,
  },
  label: {
    fontSize: 14,
    fontWeight: '500',
    marginBottom: 8,
  },
  input: {
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 12,
    fontSize: 16,
  },
  testButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    borderRadius: 8,
    gap: 8,
  },
  testButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '500',
  },
  settingRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#E0E0E0',
  },
  settingLabel: {
    fontSize: 16,
    fontWeight: '500',
  },
  settingDescription: {
    fontSize: 14,
    marginTop: 2,
  },
  conflictOptions: {
    flexDirection: 'row',
    gap: 8,
  },
  conflictOption: {
    flex: 1,
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderWidth: 1,
    borderRadius: 8,
    alignItems: 'center',
  },
  conflictOptionText: {
    fontSize: 14,
    fontWeight: '500',
  },
  statusRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
  },
  statusLabel: {
    fontSize: 14,
    fontWeight: '500',
  },
  statusValue: {
    fontSize: 14,
    fontWeight: '600',
  },
  errorContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 8,
    padding: 12,
    backgroundColor: '#FF3B3020',
    borderRadius: 8,
  },
  errorText: {
    fontSize: 14,
    flex: 1,
  },
  actions: {
    gap: 12,
    marginTop: 16,
  },
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    borderRadius: 12,
    gap: 8,
  },
  actionButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
  },
});
