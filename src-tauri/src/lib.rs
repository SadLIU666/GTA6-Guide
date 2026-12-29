use serde_json::Value;
use sha2::{Digest, Sha256};
use std::fs;
use std::io::Read;
use std::path::PathBuf;
use std::process::Command;
use tauri::{AppHandle, Manager, WebviewUrl, WebviewWindowBuilder};
use tauri_plugin_dialog::DialogExt;
use tauri_plugin_global_shortcut::{Code, GlobalShortcutExt, Modifiers, Shortcut, ShortcutState};

fn state_path(app: &AppHandle) -> Result<PathBuf, String> {
    let dir = app
        .path()
        .app_data_dir()
        .map_err(|e| format!("无法定位应用数据目录: {e}"))?;
    fs::create_dir_all(&dir).map_err(|e| format!("无法创建应用数据目录: {e}"))?;
    Ok(dir.join("state.json"))
}

fn atomic_write(path: &PathBuf, content: &str) -> Result<(), String> {
    let tmp = path.with_extension("json.tmp");
    fs::write(&tmp, content).map_err(|e| format!("写入失败: {e}"))?;
    // Windows 上 rename 不能覆盖已存在文件，先删旧文件再改名
    if path.exists() {
        let _ = fs::remove_file(path);
    }
    fs::rename(&tmp, path).map_err(|e| format!("保存失败: {e}"))
}

#[tauri::command]
fn load_state(app: AppHandle) -> Result<Value, String> {
    let path = state_path(&app)?;
    if !path.exists() {
        return Ok(serde_json::json!({}));
    }
    let text = fs::read_to_string(&path).map_err(|e| format!("读取进度失败: {e}"))?;
    if text.trim().is_empty() {
        return Ok(serde_json::json!({}));
    }
    serde_json::from_str(&text).map_err(|e| format!("进度文件损坏: {e}"))
}

#[tauri::command]
fn save_state(app: AppHandle, state: Value) -> Result<(), String> {
    let path = state_path(&app)?;
    let text = serde_json::to_string_pretty(&state).map_err(|e| e.to_string())?;
    atomic_write(&path, &text)
}

#[tauri::command]
async fn export_progress(app: AppHandle, state: Value) -> Result<Option<String>, String> {
    let text = serde_json::to_string_pretty(&state).map_err(|e| e.to_string())?;
    let picked = app
        .dialog()
        .file()
        .set_title("导出 GTA6 攻略进度")
        .set_file_name("gta6-guide-progress.json")
        .add_filter("JSON 进度文件", &["json"])
        .blocking_save_file();
    match picked {
        Some(file_path) => {
            let path = file_path
                .into_path()
                .map_err(|e| format!("路径无效: {e}"))?;
            fs::write(&path, text).map_err(|e| format!("导出失败: {e}"))?;
            Ok(Some(path.display().to_string()))
        }
        None => Ok(None),
    }
}

/// 只读取并返回进度文件内容，合并策略由前端决定，合并后前端调用 save_state 落盘。
#[tauri::command]
async fn import_progress(app: AppHandle) -> Result<Option<Value>, String> {
    let picked = app
        .dialog()
        .file()
        .set_title("导入 GTA6 攻略进度")
        .add_filter("JSON 进度文件", &["json"])
        .blocking_pick_file();
    match picked {
        Some(file_path) => {
            let path = file_path
                .into_path()
                .map_err(|e| format!("路径无效: {e}"))?;
            let text = fs::read_to_string(&path).map_err(|e| format!("读取失败: {e}"))?;
            let value: Value =
                serde_json::from_str(&text).map_err(|e| format!("不是有效的进度文件: {e}"))?;
            if !value.is_object() {
                return Err("不是有效的进度文件".into());
            }
            Ok(Some(value))
        }
        None => Ok(None),
    }
}

#[tauri::command]
fn app_info(app: AppHandle) -> Value {
    let dir = app
        .path()
        .app_data_dir()
        .map(|p| p.display().to_string())
        .unwrap_or_default();
    serde_json::json!({
        "version": env!("CARGO_PKG_VERSION"),
        "dataDir": dir,
    })
}

/// 小窗陪玩模式：第二窗口，置顶 380x520。已存在则显示并聚焦。
fn show_mini(app: &AppHandle) -> Result<(), String> {
    if let Some(win) = app.get_webview_window("mini") {
        win.show().map_err(|e| e.to_string())?;
        win.set_focus().map_err(|e| e.to_string())?;
        return Ok(());
    }
    WebviewWindowBuilder::new(app, "mini", WebviewUrl::App("mini.html".into()))
        .title("GTA6 攻略 · 陪玩小窗")
        .inner_size(380.0, 520.0)
        .min_inner_size(320.0, 420.0)
        .always_on_top(true)
        .decorations(false)
        .resizable(true)
        .build()
        .map_err(|e| format!("打开小窗失败: {e}"))?;
    Ok(())
}

fn toggle_mini(app: &AppHandle) {
    if let Some(win) = app.get_webview_window("mini") {
        if win.is_visible().unwrap_or(false) {
            let _ = win.hide();
            return;
        }
    }
    let _ = show_mini(app);
}

#[tauri::command]
fn open_mini(app: AppHandle) -> Result<(), String> {
    show_mini(&app)
}

#[tauri::command]
fn show_main(app: AppHandle) -> Result<(), String> {
    if let Some(win) = app.get_webview_window("main") {
        win.show().map_err(|e| e.to_string())?;
        win.set_focus().map_err(|e| e.to_string())?;
    }
    Ok(())
}

fn check_url(url: &str) -> Result<(), String> {
    if url.starts_with("https://") || url.starts_with("http://") {
        Ok(())
    } else {
        Err("更新地址必须是 http/https 链接".into())
    }
}

/// 拉取更新清单 JSON（系统自带 curl，Win10+ 内置 curl.exe），避免前端跨域问题。
#[tauri::command]
async fn fetch_text(url: String) -> Result<String, String> {
    check_url(&url)?;
    let out = Command::new("curl")
        .args(["-sL", "--fail", "--max-time", "20", &url])
        .output()
        .map_err(|e| format!("无法运行 curl: {e}"))?;
    if !out.status.success() {
        return Err(format!(
            "拉取更新清单失败（curl 退出码 {:?}），请检查地址与网络",
            out.status.code()
        ));
    }
    String::from_utf8(out.stdout).map_err(|_| "更新清单不是有效文本".to_string())
}

/// 下载更新包到应用数据目录 updates/，校验 SHA256 后返回本地路径，不自动安装。
#[tauri::command]
async fn download_update(
    app: AppHandle,
    url: String,
    sha256: String,
    filename: String,
) -> Result<String, String> {
    check_url(&url)?;
    let safe_name: String = filename
        .chars()
        .filter(|c| c.is_alphanumeric() || matches!(c, '.' | '-' | '_' | ' '))
        .collect();
    if safe_name.trim().is_empty() || !safe_name.to_lowercase().ends_with(".exe") {
        return Err("更新包文件名无效（须为 .exe）".into());
    }
    let dir = app
        .path()
        .app_data_dir()
        .map_err(|e| format!("无法定位应用数据目录: {e}"))?
        .join("updates");
    fs::create_dir_all(&dir).map_err(|e| format!("无法创建更新目录: {e}"))?;
    let dest = dir.join(safe_name.trim());
    let status = Command::new("curl")
        .args(["-sL", "--fail", "--max-time", "900", "-o"])
        .arg(&dest)
        .arg(&url)
        .status()
        .map_err(|e| format!("无法运行 curl: {e}"))?;
    if !status.success() {
        let _ = fs::remove_file(&dest);
        return Err(format!("下载更新包失败（curl 退出码 {:?}）", status.code()));
    }
    // SHA256 校验
    let mut file = fs::File::open(&dest).map_err(|e| format!("读取更新包失败: {e}"))?;
    let mut hasher = Sha256::new();
    let mut buf = [0u8; 65536];
    loop {
        let n = file.read(&mut buf).map_err(|e| e.to_string())?;
        if n == 0 {
            break;
        }
        hasher.update(&buf[..n]);
    }
    let got = format!("{:x}", hasher.finalize());
    if !got.eq_ignore_ascii_case(sha256.trim()) {
        let _ = fs::remove_file(&dest);
        return Err(format!(
            "SHA256 校验不通过，已删除下载文件。期望 {}，实际 {}",
            sha256.trim().to_lowercase(),
            got
        ));
    }
    Ok(dest.display().to_string())
}

/// 用系统默认方式打开本地文件（更新包安装程序）。
#[tauri::command]
fn open_path(path: String) -> Result<(), String> {
    #[cfg(target_os = "windows")]
    {
        Command::new("cmd")
            .args(["/C", "start", "", &path])
            .spawn()
            .map_err(|e| format!("打开失败: {e}"))?;
    }
    #[cfg(not(target_os = "windows"))]
    {
        Command::new("xdg-open")
            .arg(&path)
            .spawn()
            .map_err(|e| format!("打开失败: {e}"))?;
    }
    Ok(())
}

pub fn run() {
    // 全局快捷键 Ctrl+Alt+G 呼出/隐藏陪玩小窗
    let shortcut = Shortcut::new(Some(Modifiers::CONTROL | Modifiers::ALT), Code::KeyG);
    tauri::Builder::default()
        .plugin(tauri_plugin_dialog::init())
        .plugin(
            tauri_plugin_global_shortcut::Builder::new()
                .with_handler(move |app, sc, event| {
                    if sc == &shortcut && event.state() == ShortcutState::Pressed {
                        toggle_mini(app);
                    }
                })
                .build(),
        )
        .setup(move |app| {
            // 注册失败（如被其他软件占用）不阻塞启动，界面里仍可按钮呼出
            let _ = app.global_shortcut().register(shortcut);
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            load_state,
            save_state,
            export_progress,
            import_progress,
            app_info,
            open_mini,
            show_main,
            fetch_text,
            download_update,
            open_path
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
