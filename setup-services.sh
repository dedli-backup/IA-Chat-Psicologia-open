#!/bin/bash

# Setup script for IA Chat Psicologia systemd services
# This script will configure your Node.js application to run automatically

echo "🚀 Setting up IA Chat Psicologia as system services..."

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Function to print colored output
print_status() {
    echo -e "${GREEN}[INFO]${NC} $1"
}

print_warning() {
    echo -e "${YELLOW}[WARNING]${NC} $1"
}

print_error() {
    echo -e "${RED}[ERROR]${NC} $1"
}

# Check if running as root
if [ "$EUID" -ne 0 ]; then
    print_error "Please run this script as root (use sudo)"
    exit 1
fi

# Check if Node.js is installed
if ! command -v node &> /dev/null; then
    print_error "Node.js is not installed. Please install Node.js first."
    exit 1
fi

print_status "Node.js version: $(node --version)"

# Get the current directory
PROJECT_DIR="/root/IA-Chat-Psicologia"

# Check if project directories exist
if [ ! -d "$PROJECT_DIR/backend" ]; then
    print_error "Backend directory not found at $PROJECT_DIR/backend"
    exit 1
fi

if [ ! -d "$PROJECT_DIR/frontend" ]; then
    print_error "Frontend directory not found at $PROJECT_DIR/frontend"
    exit 1
fi

print_status "Installing dependencies..."

# Install backend dependencies
cd "$PROJECT_DIR/backend"
npm install --production

# Build frontend
cd "$PROJECT_DIR/frontend"
npm install
npm run build

print_status "Copying service files..."

# Copy service files to systemd directory
cp "$PROJECT_DIR/ia-chat-backend.service" /etc/systemd/system/
cp "$PROJECT_DIR/ia-chat-frontend.service" /etc/systemd/system/

# Set proper permissions
chmod 644 /etc/systemd/system/ia-chat-backend.service
chmod 644 /etc/systemd/system/ia-chat-frontend.service

print_status "Reloading systemd..."
systemctl daemon-reload

print_status "Enabling services..."
systemctl enable ia-chat-backend.service
systemctl enable ia-chat-frontend.service

print_status "Starting services..."
systemctl start ia-chat-backend.service
systemctl start ia-chat-frontend.service

# Wait a moment for services to start
sleep 3

print_status "Checking service status..."
echo ""
echo "=== Backend Service Status ==="
systemctl status ia-chat-backend.service --no-pager -l
echo ""
echo "=== Frontend Service Status ==="
systemctl status ia-chat-frontend.service --no-pager -l

echo ""
print_status "Setup complete! 🎉"
echo ""
echo "Your services are now configured to start automatically on boot."
echo ""
echo "📋 Useful commands:"
echo "  • Check backend status:  systemctl status ia-chat-backend"
echo "  • Check frontend status: systemctl status ia-chat-frontend"
echo "  • View backend logs:     journalctl -u ia-chat-backend -f"
echo "  • View frontend logs:    journalctl -u ia-chat-frontend -f"
echo "  • Restart backend:       systemctl restart ia-chat-backend"
echo "  • Restart frontend:      systemctl restart ia-chat-frontend"
echo "  • Stop services:         systemctl stop ia-chat-backend ia-chat-frontend"
echo "  • Disable auto-start:    systemctl disable ia-chat-backend ia-chat-frontend"
echo ""
echo "🌐 Your application should now be accessible at:"
echo "  • Backend API: http://your-server-ip:5000"
echo "  • Frontend:    http://your-server-ip:3000"
