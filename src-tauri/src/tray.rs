use std::collections::BTreeMap;
use tauri::{
    menu::{MenuBuilder, MenuItemBuilder, SubmenuBuilder},
    tray::TrayIconBuilder,
    AppHandle, Manager,
};
use crate::commands;

#[derive(Debug, serde::Deserialize)]
struct ConnectionRow {
    id: i64,
    group: String,
    name: String,
    #[serde(rename = "type")]
    conn_type: String,
    host: String,
    user: String,
    password: String,
    port: i64,
    drive_path: String,
}

fn get_db_path(app: &AppHandle) -> String {
    let app_dir = app
        .path()
        .app_config_dir()
        .expect("failed to get app config dir");
    let db_path = app_dir.join("connections.db");
    db_path.to_string_lossy().to_string()
}

fn query_connections(db_path: &str) -> Result<Vec<ConnectionRow>, String> {
    let conn = rusqlite::Connection::open(db_path)
        .map_err(|e| format!("Failed to open DB: {}", e))?;
    let mut stmt = conn
        .prepare("SELECT id, \"group\", name, type, host, user, password, port, drive_path FROM connection ORDER BY \"group\", name")
        .map_err(|e| format!("Failed to prepare query: {}", e))?;
    let rows = stmt
        .query_map([], |row| {
            Ok(ConnectionRow {
                id: row.get(0)?,
                group: row.get(1)?,
                name: row.get(2)?,
                conn_type: row.get(3)?,
                host: row.get(4)?,
                user: row.get(5)?,
                password: row.get(6)?,
                port: row.get(7)?,
                drive_path: row.get(8)?,
            })
        })
        .map_err(|e| format!("Failed to query: {}", e))?;
    rows.collect::<Result<Vec<_>, _>>()
        .map_err(|e| format!("Failed to read row: {}", e))
}

fn launch_connection(conn: &ConnectionRow) {
    match conn.conn_type.as_str() {
        "RDP" => commands::launch_rdp(&conn.group, &conn.name, &conn.host, &conn.user, &conn.password, conn.port, &conn.drive_path),
        "SSH" => commands::launch_ssh(&conn.user, &conn.host, &conn.password, conn.port),
        "Tunnel" => commands::launch_tunnel(&conn.user, &conn.host, &conn.password, conn.port),
        _ => {}
    }
}

pub fn create_tray(app: &tauri::App) -> Result<(), Box<dyn std::error::Error>> {
    let handle = app.handle().clone();
    // Build tray with empty connections initially — DB migrations haven't run yet.
    // The frontend calls refresh_tray after the DB is ready.
    build_tray_menu(&handle, vec![])?;
    Ok(())
}

fn build_tray_menu(app: &AppHandle, connections: Vec<ConnectionRow>) -> Result<(), Box<dyn std::error::Error>> {

    let mut grouped: BTreeMap<String, Vec<ConnectionRow>> = BTreeMap::new();
    for conn in connections {
        grouped.entry(conn.group.clone()).or_default().push(conn);
    }

    let mut menu_builder = MenuBuilder::new(app);

    for (group_name, conns) in &grouped {
        let mut submenu = SubmenuBuilder::new(app, group_name);
        for conn in conns {
            let item_id = format!("conn_{}", conn.id);
            let label = format!("{} ({})", conn.name, conn.conn_type);
            let item = MenuItemBuilder::with_id(&item_id, &label).build(app)?;
            submenu = submenu.item(&item);
        }
        let submenu = submenu.build()?;
        menu_builder = menu_builder.item(&submenu);
    }

    let sep = tauri::menu::PredefinedMenuItem::separator(app)?;
    let config_item = MenuItemBuilder::with_id("config", "Configuration").build(app)?;
    let exit_item = MenuItemBuilder::with_id("exit", "Exit").build(app)?;

    let menu = menu_builder
        .item(&sep)
        .item(&config_item)
        .item(&exit_item)
        .build()?;

    // Remove existing tray icon if any
    if let Some(existing) = app.tray_by_id("main-tray") {
        existing.set_menu(Some(menu.clone()))?;
    } else {
        let app_clone = app.clone();
        let db_path_clone = get_db_path(app);
        TrayIconBuilder::with_id("main-tray")
            .icon(app.default_window_icon().unwrap().clone())
            .menu(&menu)
            .on_menu_event(move |app_handle, event| {
                let id = event.id().as_ref();
                if id.starts_with("conn_") {
                    let conn_id: i64 = id.strip_prefix("conn_").unwrap().parse().unwrap_or(0);
                    let conns = query_connections(&db_path_clone).unwrap_or_default();
                    if let Some(conn) = conns.into_iter().find(|c| c.id == conn_id) {
                        launch_connection(&conn);
                    }
                } else if id == "config" {
                    if let Some(window) = app_handle.get_webview_window("main") {
                        let _ = window.show();
                        let _ = window.set_focus();
                    }
                } else if id == "exit" {
                    let app_clone_inner = app_clone.clone();
                    app_clone_inner.exit(0);
                }
            })
            .build(app)?;
    }

    Ok(())
}

#[tauri::command]
pub fn refresh_tray(app: AppHandle) -> Result<(), String> {
    let db_path = get_db_path(&app);
    eprintln!("[refresh_tray] DB path: {}", db_path);
    match query_connections(&db_path) {
        Ok(connections) => {
            eprintln!("[refresh_tray] Found {} connections", connections.len());
            for c in &connections {
                eprintln!("[refresh_tray]   - {} / {} ({})", c.group, c.name, c.conn_type);
            }
            build_tray_menu(&app, connections).map_err(|e| e.to_string())
        }
        Err(e) => {
            eprintln!("[refresh_tray] query error: {}", e);
            Err(e)
        }
    }
}
