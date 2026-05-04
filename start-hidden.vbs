Set shell = CreateObject("WScript.Shell")
Set fso = CreateObject("Scripting.FileSystemObject")
root = fso.GetParentFolderName(WScript.ScriptFullName)
shell.CurrentDirectory = root
shell.Run """" & "C:\Program Files\nodejs\node.exe" & """ """ & root & "\server.js" & """", 0, False
