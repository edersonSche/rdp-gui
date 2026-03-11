use std::process::Command;
use std::thread;

#[derive(serde::Deserialize)]
pub struct ConnectionParams {
    #[serde(rename = "type")]
    pub conn_type: String,
    pub group: String,
    pub name: String,
    pub host: String,
    pub user: String,
    pub password: String,
    pub port: i32,
    pub drive_path: String,
}

pub fn notify_error(title: &str, message: &str) {
    let _ = Command::new("notify-send")
        .args(["--urgency=critical", "--icon=dialog-error", title, message])
        .spawn();
}

pub fn launch_rdp(group: &str, name: &str, host: &str, user: &str, password: &str, port: i64, drive_path: &str) {
    let mut args = vec![
        format!("/v:{}:{}", host, port),
        format!("/u:{}", user),
        format!("/p:{}", password),
        format!("/t:{} - {}", group, name),
        "/cert-ignore".to_string(),
        "/dynamic-resolution".to_string(),
        "+auto-reconnect".to_string(),
        "/auto-reconnect-max-retries:20".to_string(),
    ];
    if !drive_path.is_empty() {
        args.push(format!("/drive:TSClient,{}", drive_path));
    }
    let child = Command::new("xfreerdp")
        .args(&args)
        .stderr(std::process::Stdio::piped())
        .spawn();

    match child {
        Ok(child) => {
            let conn_label = format!("{} - {}", group, name);
            let host = host.to_string();
            thread::spawn(move || {
                let output = child.wait_with_output();
                match output {
                    Ok(out) if !out.status.success() => {
                        let stderr = String::from_utf8_lossy(&out.stderr);
                        let error_detail = stderr.lines()
                            .filter(|l| l.contains("[ERROR]"))
                            .last()
                            .unwrap_or("Connection refused or timed out")
                            .to_string();
                        notify_error(
                            "RDP Connection Failed",
                            &format!("'{}' ({}): {}", conn_label, host, error_detail),
                        );
                    }
                    Err(e) => {
                        notify_error(
                            "RDP Connection Failed",
                            &format!("'{}' ({}): {}", conn_label, host, e),
                        );
                    }
                    _ => {}
                }
            });
        }
        Err(e) => {
            notify_error("RDP Connection Failed", &format!("Failed to launch xfreerdp: {}", e));
        }
    }
}

pub fn launch_ssh(user: &str, host: &str, password: &str, port: i64) {
    let ssh_cmd = format!(
        "sshpass -p '{}' ssh -o StrictHostKeyChecking=no {}@{} -p {}; exec bash",
        password, user, host, port
    );
    if let Err(e) = Command::new("gnome-terminal")
        .args(["--", "bash", "-c", &ssh_cmd])
        .spawn()
    {
        notify_error("SSH Connection Failed", &format!("Failed to launch terminal: {}", e));
    }
}

pub fn launch_tunnel(user: &str, host: &str, password: &str, port: i64) {
    let tunnel_cmd = format!(
        "sshpass -p '{}' ssh -o StrictHostKeyChecking=no -L {}:localhost:{} {}@{}; exec bash",
        password, port, port, user, host
    );
    if let Err(e) = Command::new("gnome-terminal")
        .args(["--", "bash", "-c", &tunnel_cmd])
        .spawn()
    {
        notify_error("Tunnel Connection Failed", &format!("Failed to launch terminal: {}", e));
    }
}

#[tauri::command]
pub fn execute_connection(params: ConnectionParams) -> Result<String, String> {
    match params.conn_type.as_str() {
        "RDP" => {
            launch_rdp(&params.group, &params.name, &params.host, &params.user, &params.password, params.port as i64, &params.drive_path);
            Ok("RDP connection launched".to_string())
        }
        "SSH" => {
            launch_ssh(&params.user, &params.host, &params.password, params.port as i64);
            Ok("SSH connection launched".to_string())
        }
        "Tunnel" => {
            launch_tunnel(&params.user, &params.host, &params.password, params.port as i64);
            Ok("Tunnel connection launched".to_string())
        }
        _ => Err(format!("Unknown connection type: {}", params.conn_type)),
    }
}

#[tauri::command]
pub fn get_system_theme() -> String {
    let output = Command::new("gsettings")
        .args(["get", "org.gnome.desktop.interface", "gtk-theme"])
        .output();

    match output {
        Ok(o) => {
            let theme = String::from_utf8_lossy(&o.stdout).trim().to_lowercase();
            if theme.contains("dark") { "dark".to_string() } else { "light".to_string() }
        }
        Err(_) => "light".to_string(),
    }
}
