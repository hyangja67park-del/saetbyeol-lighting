@echo off
cd /d "%~dp0" || exit /b 1
setlocal
set "SAETBYEOL_CHANGE_KEY="
if /i "%~1"=="--change-key" set "SAETBYEOL_CHANGE_KEY=1"
powershell.exe -NoProfile -STA -Command ^
  "$ErrorActionPreference = 'Stop';" ^
  "Get-Command node -ErrorAction Stop | Out-Null;" ^
  "$changeKey = $env:SAETBYEOL_CHANGE_KEY -eq '1';" ^
  "$studioURL = 'http://127.0.0.1:3387';" ^
  "if ([Net.NetworkInformation.IPGlobalProperties]::GetIPGlobalProperties().GetActiveTcpListeners().Port -contains 3387) {" ^
  "  if ($changeKey) { Write-Host 'Close the running studio before changing its key.'; exit 1 };" ^
  "  try { $running = Invoke-RestMethod -Uri ($studioURL + '/api/studio') -TimeoutSec 2; if ($running.aiAvailable) { Start-Process ($studioURL + '/#studio-form'); exit 0 } } catch {};" ^
  "  Write-Host 'Port 3387 is already in use. Close the running studio and try again.'; exit 1;" ^
  "};" ^
  "Add-Type -AssemblyName System.Security;" ^
  "$keyFolder = Join-Path $env:LOCALAPPDATA 'SaetbyeolLighting';" ^
  "$keyFile = Join-Path $keyFolder 'studio-key.dpapi';" ^
  "$scope = [Security.Cryptography.DataProtectionScope]::CurrentUser;" ^
  "$sessionKey = $null;" ^
  "if (!$changeKey -and [IO.File]::Exists($keyFile)) {" ^
  "  try { $plain = [Security.Cryptography.ProtectedData]::Unprotect([IO.File]::ReadAllBytes($keyFile), $null, $scope); try { $sessionKey = [Text.Encoding]::UTF8.GetString($plain) } finally { [Array]::Clear($plain, 0, $plain.Length) } }" ^
  "  catch { Write-Warning 'The saved key could not be opened. Enter the API key again.' };" ^
  "};" ^
  "if ($sessionKey -notmatch '^sk-[A-Za-z0-9_-]{16,}$') {" ^
  "Add-Type -AssemblyName System.Windows.Forms;" ^
  "Add-Type -AssemblyName System.Drawing;" ^
  "[Windows.Forms.Application]::EnableVisualStyles();" ^
  "$dialog = [Windows.Forms.Form]::new();" ^
  "$dialog.Text = 'Saetbyeol Lighting - AI Studio';" ^
  "$dialog.ClientSize = [Drawing.Size]::new(458, 176);" ^
  "$dialog.StartPosition = 'CenterScreen'; $dialog.FormBorderStyle = 'FixedDialog';" ^
  "$dialog.MaximizeBox = $false; $dialog.MinimizeBox = $false; $dialog.TopMost = $true;" ^
  "$label = [Windows.Forms.Label]::new();" ^
  "$label.Text = 'OpenAI API key'; $label.AutoSize = $true; $label.Location = [Drawing.Point]::new(16, 16);" ^
  "$keyField = [Windows.Forms.TextBox]::new();" ^
  "$keyField.Location = [Drawing.Point]::new(16, 43); $keyField.Width = 426; $keyField.UseSystemPasswordChar = $true; $keyField.MaxLength = 2048;" ^
  "$notice = [Windows.Forms.Label]::new();" ^
  "$notice.Location = [Drawing.Point]::new(16, 76); $notice.Size = [Drawing.Size]::new(426, 28);" ^
  "$notice.Text = 'Paste your key once to save it for this Windows account.';" ^
  "$paste = [Windows.Forms.Button]::new();" ^
  "$paste.Text = 'Paste'; $paste.Bounds = [Drawing.Rectangle]::new(16, 119, 110, 36);" ^
  "$paste.Add_Click({ try { if ([Windows.Forms.Clipboard]::ContainsText()) { $keyField.Text = [Windows.Forms.Clipboard]::GetText().Trim(); $notice.Text = 'Key pasted. Click Connect to save and start.'; $keyField.Focus() } else { $notice.Text = 'Copy your API key first.' } } catch { $notice.Text = 'Paste with Ctrl+V, or copy the key again.' } });" ^
  "$connect = [Windows.Forms.Button]::new();" ^
  "$connect.Text = 'Connect'; $connect.Bounds = [Drawing.Rectangle]::new(222, 119, 110, 36);" ^
  "$connect.Add_Click({ if ($keyField.Text.Trim() -notmatch '^sk-[A-Za-z0-9_-]{16,}$') { $notice.Text = 'Paste the complete OpenAI key starting with sk-.'; $keyField.Focus(); return }; $dialog.DialogResult = 'OK'; $dialog.Close() });" ^
  "$cancel = [Windows.Forms.Button]::new();" ^
  "$cancel.Text = 'Cancel'; $cancel.DialogResult = 'Cancel'; $cancel.Bounds = [Drawing.Rectangle]::new(342, 119, 100, 36);" ^
  "$dialog.Controls.AddRange(@($label, $keyField, $notice, $paste, $connect, $cancel));" ^
  "$dialog.AcceptButton = $connect; $dialog.CancelButton = $cancel;" ^
  "$dialog.Add_Shown({ $dialog.Activate(); $keyField.Focus() });" ^
  "$sessionKey = $null;" ^
  "try { if ($dialog.ShowDialog() -eq 'OK') { $sessionKey = $keyField.Text.Trim() } }" ^
  "finally { $keyField.Clear(); $dialog.Dispose() }" ^
  "if (!$sessionKey) { exit 0 };" ^
  "  $plain = [Text.Encoding]::UTF8.GetBytes($sessionKey);" ^
  "  $staged = $null;" ^
  "  try {" ^
  "    $cipher = [Security.Cryptography.ProtectedData]::Protect($plain, $null, $scope);" ^
  "    [IO.Directory]::CreateDirectory($keyFolder) | Out-Null;" ^
  "    $staged = Join-Path $keyFolder ([Guid]::NewGuid().ToString('N') + '.tmp');" ^
  "    [IO.File]::WriteAllBytes($staged, $cipher);" ^
  "    if ([IO.File]::Exists($keyFile)) { [IO.File]::Replace($staged, $keyFile, ($staged + '.bak')) } else { [IO.File]::Move($staged, $keyFile) };" ^
  "  } catch { [void][Windows.Forms.MessageBox]::Show('Windows could not save the key. It will be used for this session. Open the launcher directly from File Explorer to try saving again.', 'Saetbyeol Lighting - Key not saved', 'OK', 'Warning') }" ^
  "  finally {" ^
  "    [Array]::Clear($plain, 0, $plain.Length);" ^
  "    if ($staged) { foreach ($path in @($staged, ($staged + '.bak'))) { try { [IO.File]::Delete($path) } catch {} } };" ^
  "  };" ^
  "};" ^
  "$env:OPENAI_API_KEY = $sessionKey; $sessionKey = $null;" ^
  "try { & node showroom-server.cjs --local --open; $launcherCode = $LASTEXITCODE; }" ^
  "finally { Remove-Item Env:OPENAI_API_KEY -ErrorAction SilentlyContinue; }" ^
  "exit $launcherCode;"
set "launcherCode=%errorlevel%"
if not "%launcherCode%"=="0" pause
exit /b %launcherCode%
