@echo off
"%~dp0..\cli\node.exe" "%~dp0..\cli\index.js" %*
exit /b %errorlevel%
