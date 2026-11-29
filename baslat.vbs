' Takvim'i pencere gostermeden acar: sunucu kapaliysa gizli baslatir, sonra tarayicida acar.
' Masaustu kisayolu bunu calistirir. Hata ayiklamak icin baslat.bat (siyah pencereli) kullanilabilir.
Option Explicit
Dim kabuk, klasor, adres, i
Set kabuk = CreateObject("WScript.Shell")
klasor = CreateObject("Scripting.FileSystemObject").GetParentFolderName(WScript.ScriptFullName)
adres = "http://localhost:8080/"

Function Acik()
  Dim istek
  Acik = False
  On Error Resume Next
  Set istek = CreateObject("MSXML2.ServerXMLHTTP")
  istek.setTimeouts 500, 500, 500, 500
  istek.Open "GET", adres, False
  istek.Send
  If Err.Number = 0 Then If istek.Status = 200 Then Acik = True
  On Error GoTo 0
End Function

If Not Acik() Then
  kabuk.CurrentDirectory = klasor
  kabuk.Run "node sunucu.js", 0, False
  For i = 1 To 40
    WScript.Sleep 250
    If Acik() Then Exit For
  Next
  If Not Acik() Then
    MsgBox "Takvim baslatilamadi. Node.js kurulu mu? Ayrinti icin baslat.bat dosyasini ac.", 48, "Takvim"
    WScript.Quit 1
  End If
End If
kabuk.Run adres
