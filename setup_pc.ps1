Set-Location -LiteralPath $PSScriptRoot

if (-not (Test-Path -LiteralPath ".\ml\.venv\Scripts\python.exe")) {
    python -m venv ".\ml\.venv"
}

& ".\ml\.venv\Scripts\python.exe" -m pip install --upgrade pip
& ".\ml\.venv\Scripts\python.exe" -m pip install -r ".\ml\requirements.txt"

Set-Location -LiteralPath ".\web"
& npm.cmd install
