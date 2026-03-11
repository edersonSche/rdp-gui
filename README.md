# RDP GUI

A lightweight desktop application for managing remote connections (RDP, SSH, SSH Tunnels) with system tray integration. Built with Tauri 2, React 19, and Rust.

![Version](https://img.shields.io/badge/version-0.2.0-blue)

## Features

- **Multi-protocol support** — RDP, SSH, and SSH Tunnel connections
- **System tray** — Quick-launch connections from the tray menu without opening the window
- **Group management** — Organize connections into groups with rename/delete support
- **Dark/Light theme** — Automatic system theme detection or manual override
- **RDP drive sharing** — Optionally share a local folder with the remote desktop
- **Duplicate connections** — Quickly clone existing connections
- **Copy password** — One-click password copy to clipboard

## Prerequisites

- **Node.js** v22.16.0 (recommended via [nvm](https://github.com/nvm-sh/nvm))
- **Rust** toolchain ([rustup](https://rustup.rs/))
- **Linux system packages:**
  - `xfreerdp` — FreeRDP client for RDP connections
  - `sshpass` — Non-interactive SSH password authentication
  - `gnome-terminal` — Terminal emulator for SSH sessions
  - `libnotify` (`notify-send`) — Desktop notifications

### Installing system dependencies (Debian/Ubuntu)

```bash
sudo apt install freerdp2-x11 sshpass gnome-terminal libnotify-bin
```

### Installing system dependencies (Fedora)

```bash
sudo dnf install freerdp sshpass gnome-terminal libnotify
```

### Installing system dependencies (Arch)

```bash
sudo pacman -S freerdp sshpass gnome-terminal libnotify
```

## Getting Started

```bash
# Clone the repository
git clone https://github.com/your-username/rdp-gui.git
cd rdp-gui

# Use the correct Node.js version
nvm use v22.16.0

# Install frontend dependencies
npm install

# Run in development mode (launches Tauri with hot reload)
npm run tauri dev
```

## Development Commands

| Command              | Description                                      |
| -------------------- | ------------------------------------------------ |
| `npm run tauri dev`  | Full app with hot reload (frontend + backend)    |
| `npm run dev`        | Frontend only dev server (port 1420)             |
| `npm run build`      | TypeScript type-check + Vite bundle              |
| `npm run tauri build`| Production build (generates native binary)       |

## Architecture

```
rdp-gui/
├── src/                          # React frontend
│   ├── main.tsx                  # Entry point
│   ├── App.tsx                   # Root component + state management
│   ├── styles.css                # Tailwind CSS + theme variables
│   ├── components/
│   │   ├── GroupList.tsx          # Sidebar with group navigation
│   │   ├── ConnectionList.tsx    # Connection table with actions
│   │   ├── ConnectionForm.tsx    # Create/edit connection dialog
│   │   └── ui/                   # shadcn/ui components
│   ├── services/
│   │   └── db.ts                 # SQLite database layer
│   └── hooks/
│       └── useTheme.ts           # Theme management hook
├── src-tauri/                    # Rust backend
│   ├── src/
│   │   ├── lib.rs                # App setup, migrations, plugins
│   │   ├── commands.rs           # Connection execution (xfreerdp, ssh)
│   │   └── tray.rs               # System tray menu + global shortcut
│   ├── Cargo.toml                # Rust dependencies
│   └── tauri.conf.json           # Tauri app configuration
├── package.json                  # npm scripts & dependencies
├── vite.config.ts                # Vite bundler config
└── tsconfig.json                 # TypeScript strict mode config
```

### Frontend

- **React 19** with TypeScript 5.8 (strict mode)
- **Tailwind CSS 4** for styling
- **shadcn/ui** (new-york style) for UI components
- **Tauri SQL plugin** for SQLite access from the frontend
- **Sonner** for toast notifications
- **Lucide React** for icons

### Backend

- **Tauri 2** — Bridges frontend and system-level operations
- **SQLx + Rusqlite** — SQLite database access
- **Serde** — JSON serialization for IPC

### Database

Single `connection` table in SQLite (`~/.config/com.ederson.rdp-gui/connections.db` on Linux):

| Column       | Type    | Description                           |
| ------------ | ------- | ------------------------------------- |
| `id`         | INTEGER | Primary key (auto-increment)          |
| `group`      | TEXT    | Group name for organizing connections |
| `name`       | TEXT    | Display name                          |
| `type`       | TEXT    | `RDP`, `SSH`, or `Tunnel`             |
| `host`       | TEXT    | Hostname or IP address                |
| `user`       | TEXT    | Username                              |
| `password`   | TEXT    | Password                              |
| `port`       | INTEGER | Port number                           |
| `drive_path` | TEXT    | Shared folder path (RDP only)         |

Groups are derived from the `group` column — there is no separate groups table.

## Connection Types

### RDP

Launches `xfreerdp` with:
- Dynamic resolution and auto-reconnect
- Certificate auto-accept
- Optional drive sharing (`/drive:TSClient,<path>`)

### SSH

Opens `gnome-terminal` with an SSH session via `sshpass` for password authentication.

### SSH Tunnel

Same as SSH but with local port forwarding (`-L port:localhost:port`).

## How It Works

1. The app starts **hidden** — only the system tray icon is visible
2. Press **Ctrl+Shift+S** or click the tray icon to open the configuration window
3. Create connection groups and add connections within them
4. Launch connections from:
   - The **connection table** (Connect button)
   - The **system tray menu** (grouped submenus)
5. Closing the window **hides it to tray** instead of quitting — use "Exit" from the tray menu to quit

## Tech Stack

| Layer    | Technology                        |
| -------- | --------------------------------- |
| Runtime  | Tauri 2                           |
| Frontend | React 19, TypeScript 5.8, Vite 7  |
| Styling  | Tailwind CSS 4, shadcn/ui         |
| Backend  | Rust (2021 edition)               |
| Database | SQLite (via tauri-plugin-sql)      |
| Icons    | Lucide React                      |


