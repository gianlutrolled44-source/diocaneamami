import React, { useState, useEffect } from 'react';
import axios from 'axios';
import './App.css';

const API_URL = process.env.REACT_APP_BACKEND_URL || 'http://localhost:8001';

function App() {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [botStatus, setBotStatus] = useState({ is_running: false, config: {} });
  const [dashboardStats, setDashboardStats] = useState({});
  const [botConfig, setBotConfig] = useState({
    token: '',
    channel_name: 'testata',
    channel_count: 50,
    reminder_message: '⚠️ **TESTATA REMINDER** ⚠️'
  });
  const [hazardConfig, setHazardConfig] = useState({
    token: '',
    server_name: '',
    message: '',
    count: 50
  });
  const [bulkConfig, setBulkConfig] = useState({
    tokens: '',
    operation_type: 'unfriend-all'
  });
  const [logs, setLogs] = useState([]);
  const [operationHistory, setOperationHistory] = useState([]);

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
      addLog('Avvio bot...', 'info');
      await axios.post(`${API_URL}/api/bot/start`, botConfig);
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

  const executeHazardAction = async (action) => {
    try {
      addLog(`Esecuzione ${action}...`, 'info');
      let response;
      
      switch(action) {
        case 'nuke':
          response = await axios.post(`${API_URL}/api/hazard/nuke-account`, {
            token: hazardConfig.token,
            server_name: hazardConfig.server_name,
            message: hazardConfig.message
          });
          break;
        case 'unfriend':
          response = await axios.post(`${API_URL}/api/hazard/unfriend-all`, {
            token: hazardConfig.token
          });
          break;
        case 'delete-servers':
          response = await axios.post(`${API_URL}/api/hazard/delete-leave-servers`, {
            token: hazardConfig.token
          });
          break;
        case 'spam-servers':
          response = await axios.post(`${API_URL}/api/hazard/spam-create-servers`, {
            token: hazardConfig.token,
            server_name: hazardConfig.server_name,
            count: hazardConfig.count
          });
          break;
        case 'delete-dms':
          response = await axios.post(`${API_URL}/api/hazard/delete-dms`, {
            token: hazardConfig.token
          });
          break;
        case 'mass-dm':
          response = await axios.post(`${API_URL}/api/hazard/mass-dm`, {
            token: hazardConfig.token,
            message: hazardConfig.message
          });
          break;
        case 'block-friends':
          response = await axios.post(`${API_URL}/api/hazard/block-friends`, {
            token: hazardConfig.token
          });
          break;
        case 'profile-changer':
          response = await axios.post(`${API_URL}/api/hazard/profile-changer`, {
            token: hazardConfig.token,
            bio: hazardConfig.message,
            display_name: hazardConfig.server_name
          });
          break;
        default:
          addLog('Azione non riconosciuta', 'error');
          return;
      }
      
      if (response.data.success) {
        addLog(`${action} completato con successo`, 'success');
        fetchOperationHistory();
      } else {
        addLog(`Errore: ${response.data.error}`, 'error');
      }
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
          onClick={() => setActiveTab('dashboard')}
        >
          [📊] Dashboard
        </button>
        <button 
          className={activeTab === 'bot' ? 'tab active' : 'tab'}
          onClick={() => setActiveTab('bot')}
        >
          [🤖] Bot Manager
        </button>
        <button 
          className={activeTab === 'hazard' ? 'tab active' : 'tab'}
          onClick={() => setActiveTab('hazard')}
        >
          [⚠️] Hazard Nuker
        </button>
        <button 
          className={activeTab === 'bulk' ? 'tab active' : 'tab'}
          onClick={() => setActiveTab('bulk')}
        >
          [🔧] Bulk Ops
        </button>
        <button 
          className={activeTab === 'history' ? 'tab active' : 'tab'}
          onClick={() => setActiveTab('history')}
        >
          [📜] History
        </button>
        <button 
          className={activeTab === 'logs' ? 'tab active' : 'tab'}
          onClick={() => setActiveTab('logs')}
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
            <div className="status-box">
              <div className="status-line">
                Status: <span className={botStatus.is_running ? 'status-running' : 'status-stopped'}>
                  {botStatus.is_running ? '● RUNNING' : '○ STOPPED'}
                </span>
              </div>
            </div>

            <div className="input-group">
              <label>Token Discord:</label>
              <input
                type="password"
                value={botConfig.token}
                onChange={(e) => setBotConfig({...botConfig, token: e.target.value})}
                placeholder="MTExOTU4..."
              />
            </div>

            <div className="input-group">
              <label>Nome Canali:</label>
              <input
                type="text"
                value={botConfig.channel_name}
                onChange={(e) => setBotConfig({...botConfig, channel_name: e.target.value})}
              />
            </div>

            <div className="input-group">
              <label>Quantità Canali:</label>
              <input
                type="number"
                value={botConfig.channel_count}
                onChange={(e) => setBotConfig({...botConfig, channel_count: parseInt(e.target.value)})}
              />
            </div>

            <div className="input-group">
              <label>Messaggio Reminder:</label>
              <input
                type="text"
                value={botConfig.reminder_message}
                onChange={(e) => setBotConfig({...botConfig, reminder_message: e.target.value})}
              />
            </div>

            <div className="button-group">
              <button className="btn btn-success" onClick={startBot} disabled={botStatus.is_running}>
                ▶ START BOT
              </button>
              <button className="btn btn-danger" onClick={stopBot} disabled={!botStatus.is_running}>
                ■ STOP BOT
              </button>
            </div>
          </div>
        )}

        {/* HAZARD TAB */}
        {activeTab === 'hazard' && (
          <div className="section">
            <h2>⚠️ Hazard Nuker Operations</h2>
            <div className="warning-box">
              ⚠️ ATTENZIONE: Queste operazioni sono IRREVERSIBILI!
            </div>

            <div className="input-group">
              <label>Token Discord:</label>
              <input
                type="password"
                value={hazardConfig.token}
                onChange={(e) => setHazardConfig({...hazardConfig, token: e.target.value})}
                placeholder="MTExOTU4..."
              />
            </div>

            <div className="input-group">
              <label>Nome Server / Display Name:</label>
              <input
                type="text"
                value={hazardConfig.server_name}
                onChange={(e) => setHazardConfig({...hazardConfig, server_name: e.target.value})}
                placeholder="Server Name"
              />
            </div>

            <div className="input-group">
              <label>Messaggio / Bio:</label>
              <input
                type="text"
                value={hazardConfig.message}
                onChange={(e) => setHazardConfig({...hazardConfig, message: e.target.value})}
                placeholder="Message content"
              />
            </div>

            <div className="input-group">
              <label>Count:</label>
              <input
                type="number"
                value={hazardConfig.count}
                onChange={(e) => setHazardConfig({...hazardConfig, count: parseInt(e.target.value)})}
              />
            </div>

            <div className="hazard-actions">
              <button className="btn btn-hazard" onClick={() => executeHazardAction('nuke')}>
                [1] Nuke Account
              </button>
              <button className="btn btn-hazard" onClick={() => executeHazardAction('unfriend')}>
                [2] Unfriend All
              </button>
              <button className="btn btn-hazard" onClick={() => executeHazardAction('delete-servers')}>
                [3] Delete/Leave Servers
              </button>
              <button className="btn btn-hazard" onClick={() => executeHazardAction('spam-servers')}>
                [4] Spam Create Servers
              </button>
              <button className="btn btn-hazard" onClick={() => executeHazardAction('delete-dms')}>
                [5] Delete DMs
              </button>
              <button className="btn btn-hazard" onClick={() => executeHazardAction('mass-dm')}>
                [6] Mass DM
              </button>
              <button className="btn btn-hazard" onClick={() => executeHazardAction('block-friends')}>
                [10] Block Friends
              </button>
              <button className="btn btn-hazard" onClick={() => executeHazardAction('profile-changer')}>
                [11] Profile Changer
              </button>
            </div>
          </div>
        )}

        {/* BULK OPERATIONS TAB */}
        {activeTab === 'bulk' && (
          <div className="section">
            <h2>🔧 Bulk Operations</h2>
            <div className="info-box">
              ℹ️ Esegui la stessa operazione su più token contemporaneamente
            </div>

            <div className="input-group">
              <label>Tokens (uno per linea):</label>
              <textarea
                rows="6"
                value={bulkConfig.tokens}
                onChange={(e) => setBulkConfig({...bulkConfig, tokens: e.target.value})}
                placeholder="MTExOTU4...&#10;MTIzNDU2...&#10;MTc4OTAx..."
                style={{fontFamily: 'monospace', fontSize: '12px'}}
              />
            </div>

            <div className="input-group">
              <label>Operazione:</label>
              <select
                value={bulkConfig.operation_type}
                onChange={(e) => setBulkConfig({...bulkConfig, operation_type: e.target.value})}
              >
                <option value="unfriend-all">Unfriend All</option>
                <option value="delete-servers">Delete/Leave Servers</option>
                <option value="block-friends">Block Friends</option>
              </select>
            </div>

            <button className="btn btn-primary" onClick={executeBulkOperation}>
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
            <button className="btn btn-clear" onClick={() => setLogs([])}>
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
