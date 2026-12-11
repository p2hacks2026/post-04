!include "LogicLib.nsh"
!include "StrFunc.nsh"
!include "WinMessages.nsh"

!ifdef BUILD_UNINSTALLER
  ${UnStrRep}
!else
  ${StrRep}
!endif

!define DGIT_PATH_KEY "Software\p2hacks2026\dgitOverlay"

!macro customInstall
  StrCpy $4 "$INSTDIR\resources\bin"
  ClearErrors
  ReadRegStr $0 HKCU "Environment" "Path"
  ${If} ${Errors}
    ; A missing Path can be created. An existing unreadable value stays untouched.
    StrCpy $3 0
    ${Do}
      ClearErrors
      EnumRegValue $1 HKCU "Environment" $3
      ${If} ${Errors}
        ${ExitDo}
      ${EndIf}
      ${If} $1 == "Path"
        MessageBox MB_OK|MB_ICONEXCLAMATION "Add $4 to your user PATH to use dgit." /SD IDOK
        Goto dgitPathDone
      ${EndIf}
      IntOp $3 $3 + 1
    ${Loop}
    StrCpy $0 ""
  ${EndIf}

  StrCpy $1 ";$0;"
  ${StrRep} $2 $1 ";$4;" ";"
  ${If} $2 == $1
    ${If} $0 == ""
      StrCpy $2 "$4"
    ${Else}
      StrCpy $2 "$0;$4"
    ${EndIf}
    ; Verify the new entry survived NSIS's string-length limit before writing.
    StrLen $3 $4
    IntOp $3 0 - $3
    StrCpy $1 $2 "" $3
    ${If} $1 != $4
      MessageBox MB_OK|MB_ICONEXCLAMATION "Add $4 to your user PATH to use dgit." /SD IDOK
      Goto dgitPathDone
    ${EndIf}
    ClearErrors
    WriteRegExpandStr HKCU "Environment" "Path" "$2"
    ${If} ${Errors}
      MessageBox MB_OK|MB_ICONEXCLAMATION "Add $4 to your user PATH to use dgit." /SD IDOK
      Goto dgitPathDone
    ${EndIf}
    WriteRegStr HKCU "${DGIT_PATH_KEY}" "AddedPath" "$4"
    SendMessage ${HWND_BROADCAST} ${WM_SETTINGCHANGE} 0 "STR:Environment" /TIMEOUT=5000
  ${EndIf}
  dgitPathDone:
!macroend

!macro customUnInstall
  ReadRegStr $4 HKCU "${DGIT_PATH_KEY}" "AddedPath"
  ${If} $4 == "$INSTDIR\resources\bin"
    ClearErrors
    ReadRegStr $0 HKCU "Environment" "Path"
    ${IfNot} ${Errors}
      StrCpy $1 ";$0;"
      ${UnStrRep} $2 $1 ";$4;" ";"
      ${If} $2 != $1
        StrCpy $2 $2 -1 1
        WriteRegExpandStr HKCU "Environment" "Path" "$2"
        SendMessage ${HWND_BROADCAST} ${WM_SETTINGCHANGE} 0 "STR:Environment" /TIMEOUT=5000
      ${EndIf}
    ${EndIf}
    DeleteRegValue HKCU "${DGIT_PATH_KEY}" "AddedPath"
    DeleteRegKey /ifempty HKCU "${DGIT_PATH_KEY}"
  ${EndIf}
!macroend
