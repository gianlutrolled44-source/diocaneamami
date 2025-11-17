import React, { useState, useEffect } from 'react';
import axios from 'axios';
import './App.css';

const API_URL = process.env.REACT_APP_BACKEND_URL || 'http://localhost:8001';

// Hazard Operation Component
function HazardOperation({ operation, onBack, userToken }) {
  const [config, setConfig] = useState({
    server_name: '',
    message: '',
    count: 50,
    bio: '',
    display_name: ''
  });
  const [operationId, setOperationId] = useState(null);
  const [status, setStatus] = useState(null);
  const [isRunning, setIsRunning] = useState(false);

  useEffect(() => {
    let interval;
    if (operationId && isRunning) {
      interval = setInterval(async () => {
        try {
          const response = await axios.get(`${API_URL}/api/hazard/operation/${operationId}`);
          if (response.data.success) {
            setStatus(response.data.status);
            if (response.data.status.status === 'completed' || response.data.status.status === 'failed') {
              setIsRunning(false);
            }
          }
        } catch (error) {
          console.error('Error fetching status:', error);
        }
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [operationId, isRunning]);

  const startOperation = async () => {
    try {
      if (!userToken) {
        setStatus({
          status: 'failed',
          message: 'User token is required',
          progress: 0,
          total: 0
        });
        return;
      }
      
      let response;
      const endpoint = operation.endpoint;
      const payload = operation.getPayload(config, userToken);

      response = await axios.post(`${API_URL}/api/hazard/${endpoint}`, payload);

      if (response.data.success && response.data.operation_id) {
        setOperationId(response.data.operation_id);
        setIsRunning(true);
        setStatus({
          status: 'running',
          message: 'Operation started...',
          progress: 0,
          total: 0
        });
      }
    } catch (error) {
      setStatus({
        status: 'failed',
        message: error.response?.data?.detail || error.message,
        progress: 0,
        total: 0
      });
    }
  };

  const stopOperation = async () => {
    if (operationId) {
      try {
        await axios.post(`${API_URL}/api/hazard/operation/${operationId}/stop`);
        setStatus(prev => ({
          ...prev,
          message: 'Stop signal sent...'
        }));
      } catch (error) {
        console.error('Error stopping operation:', error);
      }
    }
  };

  const resetOperation = () => {
    setOperationId(null);
    setStatus(null);
    setIsRunning(false);
  };

  return (
    <div className="hazard-operation-screen">
      <div className="operation-header">
        <button className="btn btn-secondary" onClick={onBack}>
          ← BACK
        </button>
        <h2>{operation.name}</h2>
      </div>

      <div className="warning-box">
        ⚠️ {operation.warning}
      </div>

      {/* Configuration Section */}
      {!isRunning && !operationId && (
        <div className="operation-config">
          <h3>Configuration</h3>
          
          {operation.fields.includes('server_name') && (
            <div className="input-group">
              <label>Server Name:</label>
              <input
                type="text"
                value={config.server_name}
                onChange={(e) => setConfig({...config, server_name: e.target.value})}
                placeholder="Enter server name"
                data-testid={`${operation.id}-server-name-input`}
              />
            </div>
          )}

          {operation.fields.includes('message') && (
            <div className="input-group">
              <label>Message:</label>
              <input
                type="text"
                value={config.message}
                onChange={(e) => setConfig({...config, message: e.target.value})}
                placeholder="Enter message"
                data-testid={`${operation.id}-message-input`}
              />
            </div>
          )}

          {operation.fields.includes('count') && (
            <div className="input-group">
              <label>Count:</label>
              <input
                type="number"
                value={config.count}
                onChange={(e) => setConfig({...config, count: parseInt(e.target.value)})}
                data-testid={`${operation.id}-count-input`}
              />
            </div>
          )}

          {operation.fields.includes('bio') && (
            <div className="input-group">
              <label>Bio:</label>
              <input
                type="text"
                value={config.bio}
                onChange={(e) => setConfig({...config, bio: e.target.value})}
                placeholder="Enter bio"
                data-testid={`${operation.id}-bio-input`}
              />
            </div>
          )}

          {operation.fields.includes('display_name') && (
            <div className="input-group">
              <label>Display Name:</label>
              <input
                type="text"
                value={config.display_name}
                onChange={(e) => setConfig({...config, display_name: e.target.value})}
                placeholder="Enter display name"
                data-testid={`${operation.id}-display-name-input`}
              />
            </div>
          )}

          <button 
            className="btn btn-success"
            onClick={startOperation}
            disabled={!userToken}
            data-testid={`${operation.id}-start-button`}
          >
            ▶ START OPERATION
          </button>
        </div>
      )}

      {/* Progress Section */}
      {status && (
        <div className="operation-progress">
          <h3>Operation Status</h3>
          
          <div className="status-box">
            <div className="status-line">
              Status: <span className={`status-${status.status}`}>
                {status.status.toUpperCase()}
              </span>
            </div>
            <div className="status-line">
              Message: {status.message}
            </div>
          </div>

          {status.total > 0 && (
            <div className="progress-section">
              <div className="progress-bar">
                <div 
                  className="progress-fill"
                  style={{width: `${(status.progress / status.total) * 100}%`}}
                ></div>
              </div>
              <div className="progress-text">
                {status.progress} / {status.total}
              </div>
            </div>
          )}

          <div className="button-group">
            {isRunning && (
              <button 
                className="btn btn-danger"
                onClick={stopOperation}
                data-testid={`${operation.id}-stop-button`}
              >
                ■ STOP OPERATION
              </button>
            )}
            {!isRunning && (
              <button 
                className="btn btn-secondary"
                onClick={resetOperation}
                data-testid={`${operation.id}-reset-button`}
              >
                🔄 NEW OPERATION
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function App() {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [selectedHazardOp, setSelectedHazardOp] = useState(null);
  const [botStatus, setBotStatus] = useState({ is_running: false, config: {} });
  const [dashboardStats, setDashboardStats] = useState({});
  
  // BOT TOKEN - Used ONLY for Bot Manager
  const [botToken, setBotToken] = useState('');
  const [botConfig, setBotConfig] = useState({
    channel_name: 'testata',
    channel_count: 50,
    reminder_message: '⚠️ **TESTATA REMINDER** ⚠️'
  });
  
  // USER TOKEN - Used ONLY for Hazard and Bulk operations
  const [userToken, setUserToken] = useState('');
  
  const [bulkConfig, setBulkConfig] = useState({
    tokens: '',
    operation_type: 'unfriend-all'
  });
  const [logs, setLogs] = useState([]);
  const [operationHistory, setOperationHistory] = useState([]);

  // Hazard Operations Configuration
  const hazardOperations = [
    {
      id: 'nuke',
      name: 'Nuke Account',
      warning: 'ATTENZIONE: Questa operazione distruggerà completamente l\'account!',
      endpoint: 'nuke-account',
      fields: ['server_name', 'message'],
      getPayload: (config, token) => ({
        token: token,
        server_name: config.server_name,
        message: config.message
      })
    },
    {
      id: 'unfriend',
      name: 'Unfriend All',
      warning: 'Rimuoverà tutti gli amici dalla lista.',
      endpoint: 'unfriend-all',
      fields: [],
      getPayload: (config, token) => ({ token: token })
    },
    {
      id: 'delete-servers',
      name: 'Delete/Leave Servers',
      warning: 'Eliminerà o abbandonerà tutti i server.',
      endpoint: 'delete-leave-servers',
      fields: [],
      getPayload: (config, token) => ({ token: token })
    },
    {
      id: 'spam-servers',
      name: 'Spam Create Servers',
      warning: 'Creerà multipli server. Potrebbe violare i ToS di Discord.',
      endpoint: 'spam-create-servers',
      fields: ['server_name', 'count'],
      getPayload: (config, token) => ({
        token: token,
        server_name: config.server_name,
        count: config.count
      })
    },
    {
      id: 'delete-dms',
      name: 'Delete DMs',
      warning: 'Eliminerà tutti i messaggi DM. Irreversibile!',
      endpoint: 'delete-dms',
      fields: [],
      getPayload: (config, token) => ({ token: token })
    },
    {
      id: 'mass-dm',
      name: 'Mass DM',
      warning: 'Invierà messaggi a tutti gli amici. Potrebbe causare ban.',
      endpoint: 'mass-dm',
      fields: ['message'],
      getPayload: (config, token) => ({
        token: token,
        message: config.message
      })
    },
    {
      id: 'block-friends',
      name: 'Block Friends',
      warning: 'Bloccherà tutti gli amici.',
      endpoint: 'block-friends',
      fields: [],
      getPayload: (config, token) => ({ token: token })
    },
    {
      id: 'profile-changer',
      name: 'Profile Changer',
      warning: 'Modificherà le impostazioni del profilo.',
      endpoint: 'profile-changer',
      fields: ['bio', 'display_name'],
      getPayload: (config, token) => ({
        token: token,
        bio: config.bio || undefined,
        display_name: config.display_name || undefined
      })
    }
  ];

  const addLog = (message, type = 'info') => {
    const timestamp = new Date().toLocaleTimeString();
    setLogs(prev => [...prev, { time: timestamp, message, type }]);
  };

  useEffect(() => {
    fetchBotStatus();
    fetchDashboardStats();
    fetchOperationHistory();
    
    const interval = setInterval(() => {
      fetchBotStatus();
      fetchDashboardStats();
    }, 5000);
    
    return () => clearInterval(interval);
  }, []);

  const fetchBotStatus = async () => {
    try {
      const response = await axios.get(`${API_URL}/api/bot/status`);
      setBotStatus(response.data);
    } catch (error) {
      console.error('Error fetching bot status:', error);
    }
  };

  const fetchDashboardStats = async () => {
    try {
      const response = await axios.get(`${API_URL}/api/dashboard/stats`);
      setDashboardStats(response.data);
    } catch (error) {
      console.error('Error fetching dashboard stats:', error);
    }
  };

  const fetchOperationHistory = async () => {
    try {
      const response = await axios.get(`${API_URL}/api/logs/operations?limit=20`);
      setOperationHistory(response.data.logs || []);
    } catch (error) {
      console.error('Error fetching operation history:', error);
    }
  };

  const startBot = async () => {
    try {
      if (!botToken) {
        addLog('Errore: Bot token richiesto', 'error');
        return;
      }
      addLog('Avvio bot...', 'info');
      const payload = {
        token: botToken,
        ...botConfig
      };
      await axios.post(`${API_URL}/api/bot/start`, payload);
      addLog('Bot avviato con successo', 'success');
      setTimeout(fetchBotStatus, 1000);
    } catch (error) {
      addLog(`Errore: ${error.response?.data?.detail || error.message}`, 'error');
    }
  };

  const stopBot = async () => {
    try {
      addLog('Arresto bot...', 'info');
      await axios.post(`${API_URL}/api/bot/stop`);
      addLog('Bot arrestato', 'success');
      setTimeout(fetchBotStatus, 1000);
    } catch (error) {
      addLog(`Errore: ${error.response?.data?.detail || error.message}`, 'error');
    }
  };

  const executeBulkOperation = async () => {
    try {
      const tokens = bulkConfig.tokens.split('\n').filter(t => t.trim());
      if (tokens.length === 0) {
        addLog('Inserisci almeno un token', 'error');
        return;
      }

      addLog(`Esecuzione bulk operation su ${tokens.length} token...`, 'info');
      const response = await axios.post(`${API_URL}/api/bulk/execute`, {
        tokens: tokens,
        operation_type: bulkConfig.operation_type
      });

      if (response.data.success) {
        addLog(`Bulk operation avviata per ${response.data.tokens_count} token`, 'success');
        fetchOperationHistory();
      } else {
        addLog(`Errore: ${response.data.error}`, 'error');
      }
    } catch (error) {
      addLog(`Errore: ${error.response?.data?.detail || error.message}`, 'error');
    }
  };

  return (
    <div className="App">
      <div className="terminal-header">
        <div className="ascii-art">
          <pre>{`
 ██████╗  █████╗ ███████╗██╗  ██╗██████╗  ██████╗  █████╗ ██████╗ ██████╗ 
 ██╔══██╗██╔══██╗██╔════╝██║  ██║██╔══██╗██╔═══██╗██╔══██╗██╔══██╗██╔══██╗
 ██║  ██║███████║███████╗███████║██████╔╝██║   ██║███████║██████╔╝██║  ██║
 ██║  ██║██╔══██║╚════██║██╔══██║██╔══██╗██║   ██║██╔══██║██╔══██╗██║  ██║
 ██████╔╝██║  ██║███████║██║  ██║██████╔╝╚██████╔╝██║  ██║██║  ██║██████╔╝
 ╚═════╝ ╚═╝  ╚═╝╚══════╝╚═╝  ╚═╝╚═════╝  ╚═════╝ ╚═╝  ╚═╝╚═╝  ╚═╝╚═════╝ 
          `}</pre>
          <div className="subtitle">Unified Control Center v2.0</div>
        </div>
      </div>

      <div className="terminal-tabs">
        <button 
          className={activeTab === 'dashboard' ? 'tab active' : 'tab'}
          onClick={() => { setActiveTab('dashboard'); setSelectedHazardOp(null); }}
          data-testid="dashboard-tab"
        >
          [📊] Dashboard
        </button>
        <button 
          className={activeTab === 'bot' ? 'tab active' : 'tab'}
          onClick={() => { setActiveTab('bot'); setSelectedHazardOp(null); }}
          data-testid="bot-tab"
        >
          [🤖] Bot Manager
        </button>
        <button 
          className={activeTab === 'hazard' ? 'tab active' : 'tab'}
          onClick={() => { setActiveTab('hazard'); setSelectedHazardOp(null); }}
          data-testid="hazard-tab"
        >
          [⚠️] Hazard Nuker
        </button>
        <button 
          className={activeTab === 'bulk' ? 'tab active' : 'tab'}
          onClick={() => { setActiveTab('bulk'); setSelectedHazardOp(null); }}
          data-testid="bulk-tab"
        >
          [🔧] Bulk Ops
        </button>
        <button 
          className={activeTab === 'history' ? 'tab active' : 'tab'}
          onClick={() => { setActiveTab('history'); setSelectedHazardOp(null); }}
          data-testid="history-tab"
        >
          [📜] History
        </button>
        <button 
          className={activeTab === 'logs' ? 'tab active' : 'tab'}
          onClick={() => { setActiveTab('logs'); setSelectedHazardOp(null); }}
          data-testid="logs-tab"
        >
          [📋] Logs
        </button>
      </div>

      <div className="terminal-content">
        {/* DASHBOARD TAB */}
        {activeTab === 'dashboard' && (
          <div className="section">
            <h2>📊 System Dashboard</h2>
            
            <div className="stats-grid">
              <div className="stat-card">
                <div className="stat-icon">🤖</div>
                <div className="stat-content">
                  <div className="stat-label">Bot Status</div>
                  <div className={`stat-value ${botStatus.is_running ? 'status-running' : 'status-stopped'}`}>
                    {botStatus.is_running ? 'RUNNING' : 'STOPPED'}
                  </div>
                </div>
              </div>

              <div className="stat-card">
                <div className="stat-icon">✅</div>
                <div className="stat-content">
                  <div className="stat-label">Successful Ops</div>
                  <div className="stat-value">{dashboardStats.successful_operations || 0}</div>
                </div>
              </div>

              <div className="stat-card">
                <div className="stat-icon">❌</div>
                <div className="stat-content">
                  <div className="stat-label">Failed Ops</div>
                  <div className="stat-value">{dashboardStats.failed_operations || 0}</div>
                </div>
              </div>

              <div className="stat-card">
                <div className="stat-icon">📈</div>
                <div className="stat-content">
                  <div className="stat-label">Total Operations</div>
                  <div className="stat-value">{dashboardStats.total_operations || 0}</div>
                </div>
              </div>

              <div className="stat-card">
                <div className="stat-icon">⏰</div>
                <div className="stat-content">
                  <div className="stat-label">Scheduled Tasks</div>
                  <div className="stat-value">{dashboardStats.pending_scheduled_tasks || 0}</div>
                </div>
              </div>

              <div className="stat-card">
                <div className="stat-icon">🎯</div>
                <div className="stat-content">
                  <div className="stat-label">Success Rate</div>
                  <div className="stat-value">
                    {dashboardStats.total_operations > 0 
                      ? Math.round((dashboardStats.successful_operations / dashboardStats.total_operations) * 100) 
                      : 0}%
                  </div>
                </div>
              </div>
            </div>

            <div className="recent-activity">
              <h3>🔥 Recent Activity</h3>
              {dashboardStats.recent_activity && dashboardStats.recent_activity.length > 0 ? (
                <div className="activity-list">
                  {dashboardStats.recent_activity.slice(0, 5).map((activity, index) => (
                    <div key={index} className="activity-item">
                      <span className={`activity-status ${activity.status}`}>
                        {activity.status === 'success' ? '✅' : '❌'}
                      </span>
                      <span className="activity-type">{activity.operation_type}</span>
                      <span className="activity-time">
                        {new Date(activity.timestamp).toLocaleTimeString()}
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="empty-state">No recent activity</div>
              )}
            </div>
          </div>
        )}

        {/* BOT TAB */}
        {activeTab === 'bot' && (
          <div className="section">
            <h2>🤖 Discord Bot Control</h2>
            <div className="info-box" style={{marginBottom: '15px'}}>
              ℹ️ Usa il <strong>BOT TOKEN</strong> (non il tuo user token personale)
            </div>
            <div className="status-box">
              <div className="status-line">
                Status: <span className={botStatus.is_running ? 'status-running' : 'status-stopped'}>
                  {botStatus.is_running ? '● RUNNING' : '○ STOPPED'}
                </span>
              </div>
            </div>

            <div className="input-group">
              <label>Bot Token (Solo Bot):</label>
              <input
                type="password"
                value={botToken}
                onChange={(e) => setBotToken(e.target.value)}
                placeholder="MTExOTU4... (Bot Token)"
                data-testid="bot-token-input"
              />
            </div>

            <div className="input-group">
              <label>Nome Canali:</label>
              <input
                type="text"
                value={botConfig.channel_name}
                onChange={(e) => setBotConfig({...botConfig, channel_name: e.target.value})}
                data-testid="bot-channel-name-input"
              />
            </div>

            <div className="input-group">
              <label>Quantità Canali:</label>
              <input
                type="number"
                value={botConfig.channel_count}
                onChange={(e) => setBotConfig({...botConfig, channel_count: parseInt(e.target.value)})}
                data-testid="bot-channel-count-input"
              />
            </div>

            <div className="input-group">
              <label>Messaggio Reminder:</label>
              <input
                type="text"
                value={botConfig.reminder_message}
                onChange={(e) => setBotConfig({...botConfig, reminder_message: e.target.value})}
                data-testid="bot-reminder-message-input"
              />
            </div>

            <div className="button-group">
              <button 
                className="btn btn-success" 
                onClick={startBot} 
                disabled={botStatus.is_running || !botToken}
                data-testid="bot-start-button"
              >
                ▶ START BOT
              </button>
              <button 
                className="btn btn-danger" 
                onClick={stopBot} 
                disabled={!botStatus.is_running}
                data-testid="bot-stop-button"
              >
                ■ STOP BOT
              </button>
            </div>
          </div>
        )}

        {/* HAZARD TAB */}
        {activeTab === 'hazard' && (
          <div className="section">
            {!selectedHazardOp ? (
              <>
                <h2>⚠️ Hazard Nuker Operations</h2>
                <div className="warning-box">
                  ⚠️ ATTENZIONE: Seleziona un'operazione. Tutte le operazioni sono IRREVERSIBILI!
                </div>

                <div className="info-box" style={{marginBottom: '15px'}}>
                  ℹ️ Usa il tuo <strong>USER TOKEN</strong> (non il bot token)
                </div>

                <div className="input-group">
                  <label>User Token:</label>
                  <input
                    type="password"
                    value={userToken}
                    onChange={(e) => setUserToken(e.target.value)}
                    placeholder="MTExOTU4... (User Token)"
                    data-testid="hazard-user-token-input"
                  />
                </div>

                <div className="hazard-operations-grid">
                  {hazardOperations.map((op) => (
                    <button
                      key={op.id}
                      className="btn btn-hazard hazard-op-card"
                      onClick={() => setSelectedHazardOp(op)}
                      data-testid={`hazard-op-${op.id}`}
                      disabled={!userToken}
                    >
                      <div className="hazard-op-name">{op.name}</div>
                      <div className="hazard-op-desc">Click to configure</div>
                    </button>
                  ))}
                </div>
              </>
            ) : (
              <HazardOperation
                operation={selectedHazardOp}
                onBack={() => setSelectedHazardOp(null)}
                userToken={userToken}
              />
            )}
          </div>
        )}

        {/* BULK OPERATIONS TAB */}
        {activeTab === 'bulk' && (
          <div className="section">
            <h2>🔧 Bulk Operations</h2>
            <div className="info-box">
              ℹ️ Esegui la stessa operazione su più USER TOKEN contemporaneamente
            </div>

            <div className="input-group">
              <label>User Tokens (uno per linea):</label>
              <textarea
                rows="6"
                value={bulkConfig.tokens}
                onChange={(e) => setBulkConfig({...bulkConfig, tokens: e.target.value})}
                placeholder="MTExOTU4... (User Token)&#10;MTIzNDU2... (User Token)&#10;MTc4OTAx... (User Token)"
                style={{fontFamily: 'monospace', fontSize: '12px'}}
                data-testid="bulk-tokens-input"
              />
            </div>

            <div className="input-group">
              <label>Operazione:</label>
              <select
                value={bulkConfig.operation_type}
                onChange={(e) => setBulkConfig({...bulkConfig, operation_type: e.target.value})}
                data-testid="bulk-operation-select"
              >
                <option value="unfriend-all">Unfriend All</option>
                <option value="delete-servers">Delete/Leave Servers</option>
                <option value="block-friends">Block Friends</option>
              </select>
            </div>

            <button 
              className="btn btn-primary" 
              onClick={executeBulkOperation}
              data-testid="bulk-execute-button"
            >
              🚀 Execute Bulk Operation
            </button>

            <div className="info-box" style={{marginTop: '20px'}}>
              <strong>Note:</strong> L'operazione verrà eseguita in background.
              Controlla la tab History per vedere i risultati.
            </div>
          </div>
        )}

        {/* HISTORY TAB */}
        {activeTab === 'history' && (
          <div className="section">
            <h2>📜 Operation History</h2>
            <button 
              className="btn btn-secondary" 
              onClick={fetchOperationHistory}
              style={{marginBottom: '15px'}}
              data-testid="history-refresh-button"
            >
              🔄 Refresh
            </button>

            <div className="history-container">
              {operationHistory.length === 0 ? (
                <div className="empty-state">Nessuna operazione registrata</div>
              ) : (
                <table className="history-table">
                  <thead>
                    <tr>
                      <th>Status</th>
                      <th>Operation</th>
                      <th>Token</th>
                      <th>Time</th>
                      <th>Details</th>
                    </tr>
                  </thead>
                  <tbody>
                    {operationHistory.map((op, index) => (
                      <tr key={index}>
                        <td>
                          <span className={`status-badge ${op.status}`}>
                            {op.status === 'success' ? '✅' : '❌'}
                          </span>
                        </td>
                        <td>{op.operation_type}</td>
                        <td className="token-cell">{op.token_masked}</td>
                        <td>{new Date(op.timestamp).toLocaleString()}</td>
                        <td>
                          <button 
                            className="btn-small"
                            onClick={() => alert(JSON.stringify(op.details, null, 2))}
                          >
                            View
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        )}

        {/* LOGS TAB */}
        {activeTab === 'logs' && (
          <div className="section">
            <h2>📋 System Logs</h2>
            <div className="logs-container">
              {logs.length === 0 ? (
                <div className="log-empty">Nessun log disponibile...</div>
              ) : (
                logs.map((log, index) => (
                  <div key={index} className={`log-line log-${log.type}`}>
                    <span className="log-time">[{log.time}]</span>
                    <span className="log-message">{log.message}</span>
                  </div>
                ))
              )}
            </div>
            <button 
              className="btn btn-clear" 
              onClick={() => setLogs([])}
              data-testid="logs-clear-button"
            >
              Cancella Logs
            </button>
          </div>
        )}
      </div>

      <div className="terminal-footer">
        <div className="footer-text">
          © Unified Dashboard v2.0 | {dashboardStats.total_operations || 0} operations executed
        </div>
      </div>
    </div>
  );
}

export default App;
