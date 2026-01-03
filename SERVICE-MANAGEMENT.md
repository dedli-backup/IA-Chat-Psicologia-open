# IA Chat Psicología - Service Management

## 🎉 Your Node.js application is now running as a background service!

Both your backend and frontend are configured to:
- ✅ Start automatically when the server boots
- ✅ Restart automatically if they crash
- ✅ Run in the background without manual intervention
- ✅ Log all output for debugging

## 🌐 Access Your Application

Your application is now accessible at:
- **Backend API**: http://72.60.66.201:5000
- **Frontend**: http://72.60.66.201:3000

## 📋 Service Management

### Quick Management Script
Use the included management script for easy control:

```bash
# Show service status
./manage-services.sh status

# Start services
./manage-services.sh start

# Stop services
./manage-services.sh stop

# Restart services
./manage-services.sh restart

# View logs
./manage-services.sh logs both
./manage-services.sh logs backend
./manage-services.sh logs frontend

# Enable/disable auto-start
./manage-services.sh auto-start enable
./manage-services.sh auto-start disable

# Update and restart (after code changes)
./manage-services.sh update
```

### Direct systemctl Commands
```bash
# Check status
systemctl status ia-chat-backend
systemctl status ia-chat-frontend

# Start/stop/restart
systemctl start ia-chat-backend ia-chat-frontend
systemctl stop ia-chat-backend ia-chat-frontend
systemctl restart ia-chat-backend ia-chat-frontend

# View live logs
journalctl -u ia-chat-backend -f
journalctl -u ia-chat-frontend -f

# Check what ports are listening
netstat -tlnp | grep -E ":(3000|5000)"
```

## 🔧 Service Configuration

The services are configured with:
- **Backend**: Node.js server on port 5000
- **Frontend**: Vite preview server on port 3000
- **Auto-restart**: Services restart automatically if they crash
- **Boot startup**: Services start automatically when server boots
- **Logging**: All output is logged to systemd journal

## 📁 Service Files Location

The systemd service files are located at:
- `/etc/systemd/system/ia-chat-backend.service`
- `/etc/systemd/system/ia-chat-frontend.service`

## 🚀 What Happens on Server Restart

1. Server boots up
2. systemd automatically starts both services
3. Backend starts on port 5000
4. Frontend starts on port 3000
5. Your application is immediately available

## 🔍 Troubleshooting

### Check if services are running:
```bash
./manage-services.sh status
```

### View recent logs:
```bash
./manage-services.sh logs both
```

### If services fail to start:
1. Check the logs for error messages
2. Ensure all dependencies are installed
3. Verify the .env file exists in the backend directory
4. Check if ports 3000 and 5000 are available

### Manual restart:
```bash
./manage-services.sh restart
```

## 📝 Notes

- The services run as the `root` user
- Environment is set to `production`
- Services use the NVM-installed Node.js version (v22.18.0)
- Frontend is built and served using Vite's preview mode
- CORS is configured to allow frontend access to backend


