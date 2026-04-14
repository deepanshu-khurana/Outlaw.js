# Outlaw.js — Command Bridge

A real-time scanning and command coordination application built with modern web technologies.

## Overview

Outlaw.js is an advanced full-stack security scanning and vulnerability detection platform designed for real-time network and database vulnerability assessment. It provides comprehensive security scanning capabilities with emphasis on detecting and analyzing SQL injection vulnerabilities and other critical security threats.

### Key Features

**Security Scanning:**
- Real-time scanning of web applications and databases for vulnerabilities
- Automated detection of SQL injection attack vectors and patterns
- Network-level scanning and monitoring capabilities
- Comprehensive vulnerability assessment and reporting

**SQL Injection Detection:**
- Advanced SQL injection vulnerability detection and analysis
- Pattern matching and behavioral analysis for identifying potential injection points
- Real-time alerts and vulnerability notifications
- Detailed payload testing and response analysis

**Real-Time Coordination:**
- Live command execution and coordination between client and server
- Real-time status updates and scan progress monitoring
- Room-based event system for targeted result delivery
- Bidirectional communication via Socket.io for instant feedback

The application features a responsive React frontend and a robust Express.js backend with Socket.io for instant communication between client and server, enabling security teams to identify and respond to vulnerabilities in real-time.

### Tech Stack

**Server:**
- Node.js with Express.js
- Socket.io for real-time communication
- MongoDB with Mongoose for data persistence
- CORS enabled for cross-origin requests

**Client:**
- React 18
- Vite for fast development and building
- Tailwind CSS for styling
- Socket.io Client for real-time updates

## Project Structure

```
Outlaw.js/
├── server/          # Express.js backend
├── client/          # React frontend
├── scanner.py       # Python scanning utility
├── requirements.txt # Python dependencies
└── README.md        # This file
```

## Prerequisites

Before running the project, ensure you have the following installed:
- **Node.js** (v14 or higher)
- **npm** (comes with Node.js)
- **MongoDB** (running locally or provide connection string via .env)

## Installation

### 1. Clone the Repository

```bash
git clone <repository-url>
```

### 2. Install Server Dependencies

```bash
cd server
npm install
```

### 3. Install Client Dependencies

```bash
cd ../client
npm install
```

## Configuration

### Server Setup

1. Navigate to the `server` directory
2. Create a `.env` file in the server directory with the following variables:

```env
MONGODB_URI=mongodb://localhost:27017/outlaw
PORT=3000
```

Adjust the values according to your MongoDB setup and preferred port.

## Running the Project

### Start the Server

Open a terminal in the `server` directory and run:

```bash
node index.js
```

The server will start on `http://localhost:3000` (or the port specified in your `.env` file).

### Start the Client

Open another terminal in the `client` directory and run:

```bash
npx vite --port 5173 --host
```

The client will be available at `http://localhost:5173`.

### Development Mode

For development with hot reload:

**Server:**
```bash
npm run dev
```

**Client:**
```bash
npm run dev
```

## Usage

1. Start the server first using `node index.js`
2. Start the client using `npx vite --port 5173 --host`
3. Open your browser and navigate to `http://localhost:5173`
4. The client will automatically connect to the server via Socket.io
5. Use the application to execute scans and view real-time results

## API Endpoints

The server provides RESTful endpoints for scanning and command operations accessible at `http://localhost:3000/api/*`.

## Real-Time Communication

The application uses Socket.io for real-time bidirectional communication:
- Clients can join room-specific events using `scan:join` with a scanId
- Real-time updates are pushed to clients as they occur
- Automatic reconnection with fallback transport

## Building for Production

### Client Build

```bash
cd client
npm run build
```

This generates optimized production files in the `dist/` directory.

### Server

The server runs Node.js directly. For production, consider using a process manager like PM2:

```bash
npm install -g pm2
pm2 start server/index.js
```

## Troubleshooting

### Server won't start
- Ensure MongoDB is running
- Check that port 3000 (or configured port) is not in use
- Verify `.env` file configuration

### Client can't connect to server
- Ensure the server is running on the expected port
- Check that Socket.io CORS settings allow the client origin
- Verify firewall settings

### Port already in use
- Change the port in `.env` (server) or `npx vite --port <new-port>` (client)

## License

See LICENSE file for details.

## Support

For issues or questions, please refer to the project's issue tracker or documentation.
