@echo off
rem Cift tiklayinca uygulamayi (notlar ve yedekler dahil) bir ustteki ZIP klasorune zipler. Isi ziple.ps1 yapar.
cd /d "%~dp0"
echo Takvim zipleniyor...
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0ziple.ps1"
if errorlevel 1 echo.& echo Zipleme basarisiz oldu. Yukaridaki hata yazisina bak.
echo.
pause
