#!/bin/bash

# IA Chat Psicologia Service Management Script
# Easy management of your Node.js application services

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Function to print colored output
print_info() {
    echo -e "${BLUE}[INFO]${NC} $1"
}

print_success() {
    echo -e "${GREEN}[SUCCESS]${NC} $1"
}

print_warning() {
    echo -e "${YELLOW}[WARNING]${NC} $1"
}

print_error() {
    echo -e "${RED}[ERROR]${NC} $1"
}

# Function to show status
show_status() {
    echo "🔍 Service Status:"
    echo "===================="
    echo ""
    echo "📱 Backend Service:"
    systemctl status ia-chat-backend --no-pager -l
    echo ""
    echo "🌐 Frontend Service:"
    systemctl status ia-chat-frontend --no-pager -l
    echo ""
    echo "🌐 Listening Ports:"
    netstat -tlnp | grep -E ":(3000|5000)" || echo "No services listening on ports 3000 or 5000"
}

# Function to start services
start_services() {
    print_info "Starting IA Chat Psicologia services..."
    systemctl start ia-chat-backend ia-chat-frontend
    sleep 2
    if systemctl is-active --quiet ia-chat-backend && systemctl is-active --quiet ia-chat-frontend; then
        print_success "Both services started successfully!"
        echo ""
        echo "🌐 Your application is now accessible at:"
        echo "  • Backend API: http://$(hostname -I | awk '{print $1}'):5000"
        echo "  • Frontend:    http://$(hostname -I | awk '{print $1}'):3000"
    else
        print_error "Some services failed to start. Check the logs."
    fi
}

# Function to stop services
stop_services() {
    print_info "Stopping IA Chat Psicologia services..."
    systemctl stop ia-chat-backend ia-chat-frontend
    print_success "Services stopped."
}

# Function to restart services
restart_services() {
    print_info "Restarting IA Chat Psicologia services..."
    systemctl restart ia-chat-backend ia-chat-frontend
    sleep 2
    if systemctl is-active --quiet ia-chat-backend && systemctl is-active --quiet ia-chat-frontend; then
        print_success "Services restarted successfully!"
    else
        print_error "Some services failed to restart. Check the logs."
    fi
}

# Function to show logs
show_logs() {
    case $1 in
        backend)
            print_info "Showing backend logs (Press Ctrl+C to exit)..."
            journalctl -u ia-chat-backend -f
            ;;
        frontend)
            print_info "Showing frontend logs (Press Ctrl+C to exit)..."
            journalctl -u ia-chat-frontend -f
            ;;
        both)
            print_info "Showing recent logs for both services..."
            echo "=== Backend Logs (last 20 lines) ==="
            journalctl -u ia-chat-backend --no-pager -n 20
            echo ""
            echo "=== Frontend Logs (last 20 lines) ==="
            journalctl -u ia-chat-frontend --no-pager -n 20
            ;;
        *)
            print_error "Invalid log option. Use: backend, frontend, or both"
            ;;
    esac
}

# Function to enable/disable auto-start
auto_start() {
    case $1 in
        enable)
            systemctl enable ia-chat-backend ia-chat-frontend
            print_success "Auto-start enabled. Services will start automatically on boot."
            ;;
        disable)
            systemctl disable ia-chat-backend ia-chat-frontend
            print_success "Auto-start disabled. Services will NOT start automatically on boot."
            ;;
        *)
            print_error "Invalid auto-start option. Use: enable or disable"
            ;;
    esac
}

# Function to update services (rebuild and restart)
update_services() {
    print_info "Updating IA Chat Psicologia services..."
    
    # Stop services
    systemctl stop ia-chat-backend ia-chat-frontend
    
    # Update backend dependencies
    print_info "Installing backend dependencies..."
    cd /root/IA-Chat-Psicologia/backend
    npm install --production
    
    # Rebuild frontend
    print_info "Building frontend..."
    cd /root/IA-Chat-Psicologia/frontend
    npm install
    npm run build
    
    # Start services
    systemctl start ia-chat-backend ia-chat-frontend
    sleep 2
    
    if systemctl is-active --quiet ia-chat-backend && systemctl is-active --quiet ia-chat-frontend; then
        print_success "Services updated and restarted successfully!"
    else
        print_error "Some services failed to start after update. Check the logs."
    fi
}

# Main script logic
case $1 in
    start)
        start_services
        ;;
    stop)
        stop_services
        ;;
    restart)
        restart_services
        ;;
    status)
        show_status
        ;;
    logs)
        show_logs $2
        ;;
    auto-start)
        auto_start $2
        ;;
    update)
        update_services
        ;;
    *)
        echo "🚀 IA Chat Psicologia Service Manager"
        echo "====================================="
        echo ""
        echo "Usage: $0 {start|stop|restart|status|logs|auto-start|update}"
        echo ""
        echo "Commands:"
        echo "  start          Start both services"
        echo "  stop           Stop both services"
        echo "  restart        Restart both services"
        echo "  status         Show service status and listening ports"
        echo "  logs <service> Show logs (backend|frontend|both)"
        echo "  auto-start <option> Enable/disable auto-start (enable|disable)"
        echo "  update         Update dependencies and restart services"
        echo ""
        echo "Examples:"
        echo "  $0 start"
        echo "  $0 logs backend"
        echo "  $0 logs both"
        echo "  $0 auto-start enable"
        echo ""
        echo "📋 Quick commands:"
        echo "  • Check status:     systemctl status ia-chat-backend ia-chat-frontend"
        echo "  • View live logs:   journalctl -u ia-chat-backend -f"
        echo "  • Check ports:      netstat -tlnp | grep -E ':(3000|5000)'"
        echo ""
        exit 1
        ;;
esac
