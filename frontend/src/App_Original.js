import React, { useState, useEffect } from 'react';
import axios from 'axios';
import './App.css';

const API_URL = process.env.REACT_APP_BACKEND_URL || 'http://localhost:8001';

function App() {
  const [activeTab, setActiveTab] = useState('bot');
  const [botStatus, setBotStatus] = useState({ is_running: false, config: {} });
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
  const [logs, setLogs] = useState([]);

  const addLog = (message, type = 'info') => {
    const timestamp = new Date().toLocaleTimeString();
    setLogs(prev => [...prev, { time: timestamp, message, type }]);
  };

  useEffect(() => {
    fetchBotStatus();
  }, []);

  const fetchBotStatus = async () => {
    try {
      const response = await axios.get(`${API_URL}/api/bot/status`);
      setBotStatus(response.data);
      addLog('Status bot aggiornato', 'success');
    } catch (error) {
      addLog('Errore nel recupero status bot', 'error');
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
        default:
          addLog('Azione non riconosciuta', 'error');
          return;
      }
      
      if (response.data.success) {
        addLog(`${action} completato con successo`, 'success');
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
 ██╗   ██╗███████╗███╗   ██╗██╗   ██╗██╗  ██╗██╗  ██╗
 ██║   ██║██╔════╝████╗  ██║██║   ██║╚██╗██╔╝╚██╗██╔╝
 ██║   ██║█████╗  ██╔██╗ ██║██║   ██║ ╚████╔╝  ╚███╔╝ 
 ╚██╗ ██╔╝██╔══╝  ██║╚██╗██║╚██╗ ██╔╝  ╚██╔╝   ██╔██╗ 
  ╚████╔╝ ███████╗██║ ╚████║ ╚████╔╝    ██║   ██╔╝ ██╗
   ╚═══╝  ╚══════╝╚═╝  ╚═══╝  ╚═══╝     ╚═╝   ╚═╝  ╚═╝
          `}</pre>
          <div className="subtitle">Discord Bot Dashboard v1.0</div>
        </div>
      </div>

      <div className="terminal-tabs">
        <button 
          className={activeTab === 'bot' ? 'tab active' : 'tab'}
          onClick={() => setActiveTab('bot')}
        >
          [1] Discord Bot
        </button>
        <button 
          className={activeTab === 'hazard' ? 'tab active' : 'tab'}
          onClick={() => setActiveTab('hazard')}
        >
          [2] Hazard Nuker
        </button>
        <button 
          className={activeTab === 'logs' ? 'tab active' : 'tab'}
          onClick={() => setActiveTab('logs')}
        >
          [3] Logs
        </button>
      </div>

      <div className="terminal-content">
        {activeTab === 'bot' && (
          <div className="section">
            <h2>⚡ Discord Bot Control</h2>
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

        {activeTab === 'hazard' && (
          <div className="section">
            <h2>☢️ Hazard Nuker Operations</h2>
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
              <label>Nome Server:</label>
              <input
                type="text"
                value={hazardConfig.server_name}
                onChange={(e) => setHazardConfig({...hazardConfig, server_name: e.target.value})}
                placeholder="Server Name"
              />
            </div>

            <div className="input-group">
              <label>Messaggio:</label>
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
            </div>
          </div>
        )}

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
          © VENUXX Discord Bot Dashboard | Ready for commands...
        </div>
      </div>
    </div>
  );
}

export default App;
