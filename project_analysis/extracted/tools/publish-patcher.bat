@echo off
setlocal
cd /d "%~dp0\.."
php tools\publish-patcher.php
pause
