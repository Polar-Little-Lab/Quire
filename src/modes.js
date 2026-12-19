import { StreamLanguage } from "@codemirror/language";
import { sql, MSSQL } from "@codemirror/lang-sql";
import { asn1 } from "@codemirror/legacy-modes/mode/asn1";
import { gas } from "@codemirror/legacy-modes/mode/gas";
import { coffeeScript } from "@codemirror/legacy-modes/mode/coffeescript";
import { d } from "@codemirror/legacy-modes/mode/d";
import { forth } from "@codemirror/legacy-modes/mode/forth";
import { oCaml } from "@codemirror/legacy-modes/mode/mllike";
import { commonLisp } from "@codemirror/legacy-modes/mode/commonlisp";
import { nsis } from "@codemirror/legacy-modes/mode/nsis";
import { sas } from "@codemirror/legacy-modes/mode/sas";
import { smalltalk } from "@codemirror/legacy-modes/mode/smalltalk";
import { verilog } from "@codemirror/legacy-modes/mode/verilog";
import { vhdl } from "@codemirror/legacy-modes/mode/vhdl";
import { fortran } from "@codemirror/legacy-modes/mode/fortran";
import { octave } from "@codemirror/legacy-modes/mode/octave";
export const specs = [
  [
    "FLASH",
    "ActionScript",
    "as",
    "//",
    "class package function public private extends var import static return trace new implements override",
  ],
  [
    "ADA",
    "Ada",
    "adb ads ada",
    "--",
    "procedure function begin end is use with loop then return if declare package exception record task type",
  ],
  ["ASN1", "ASN.1", "asn asn1", asn1({})],
  [
    "ASP",
    "ASP",
    "asp asa",
    "'",
    "Response Request Write Server Execute Dim Set End If Then Else function sub",
  ],
  ["ASM", "Assembly", "asm s", gas],
  [
    "AU3",
    "AutoIt",
    "au3",
    ";",
    "Func EndFunc Local Global If Then EndIf While WEnd Return Exit Run MsgBox Include",
  ],
  [
    "AVS",
    "AviSynth",
    "avs avsi",
    "#",
    "AviSource DirectShowSource Trim Crop BlankClip AudioDub function return ConvertToYV12 Subtitle Import",
  ],
  [
    "BAANC",
    "BaanC",
    "bc baan",
    "|",
    "function extern domain table long string select from where endselect declarations before program",
  ],
  [
    "BATCH",
    "Batch",
    "cmd bat",
    "::",
    "echo rem if else goto call set setlocal endlocal for in do exit copy pushd popd pause start",
  ],
  [
    "BLITZBASIC",
    "BlitzBasic",
    "bb",
    ";",
    "Function End Type Method Field Local Global Return If Then Repeat Until For Next Dim Print",
  ],
  ["CAML", "OCaml", "ml mli", oCaml],
  [
    "CSOUND",
    "Csound",
    "csd orc sco",
    ";",
    "instr endin opcode endop sr ksmps nchnls outs oscil oscili linseg init ftgen",
  ],
  ["COFFEESCRIPT", "CoffeeScript", "coffee", coffeeScript],
  ["D", "D", "d di", d],
  [
    "ERRORLIST",
    "Error list",
    "err log",
    "",
    "Error Warning Fatal Exception Info Debug Trace Failed Success",
  ],
  ["ESCSEQ", "ANSI escape", "ans ansi", "", "ESC CSI SGR"],
  [
    "ESCRIPT",
    "Escript",
    "escript src",
    "//",
    "program endprogram function endfunction var const use include foreach endforeach return",
  ],
  ["FORTH", "Forth", "forth fth fs", forth],
  ["FORTRAN_77", "Fortran 77", "for f77", fortran],
  [
    "FREEBASIC",
    "FreeBASIC",
    "bas bi",
    "'",
    "Sub End Function Dim As Integer String If Then Return Print Scope Declare Byref",
  ],
  [
    "GDSCRIPT",
    "GDScript",
    "gd",
    "#",
    "extends class_name func var const export signal await if else return pass match for in preload self",
  ],
  [
    "GUI4CLI",
    "Gui4Cli",
    "gc gui",
    ";",
    "Window Button Text ListView Slider CheckBox GuiOpen GuiClose Event SetVar",
  ],
  [
    "HOLLYWOOD",
    "Hollywood",
    "hws",
    ";",
    "Function EndFunction Local Global If Then Else EndIf Print Wait Display Brush",
  ],
  [
    "INNO",
    "Inno Setup",
    "iss",
    ";",
    "Setup Files Icons Tasks Run Languages AppName AppVersion Source DestDir Flags",
  ],
  ["IHEX", "Intel HEX", "hex ihex", "", "EOF"],
  ["JSON5", "JSON5", "json5 jsonc", "//", "true false null Infinity NaN"],
  [
    "JSP",
    "JSP",
    "jsp jspx",
    "//",
    "page import include request response session out public class String return for if else new",
  ],
  [
    "KIX",
    "KiXtart",
    "kix",
    ";",
    "If Endif Else Select Case EndSelect Function EndFunction Dim Global Return Exit",
  ],
  ["LISP", "Common Lisp", "lisp lsp cl", commonLisp],
  [
    "MAKEFILE",
    "Makefile",
    "makefile mk mak",
    "#",
    "include define endef ifeq ifneq else endif export override PHONY all clean install",
  ],
  ["MATLAB", "MATLAB", "matlab", octave],
  ["MSSQL", "MS SQL", "tsql", () => sql({ dialect: MSSQL })],
  [
    "MMIXAL",
    "MMIXAL",
    "mms",
    "%",
    "LOC GREG IS OCTA TETRA BYTE ADD SUB LDO STO TRAP JMP PUSHJ POP",
  ],
  ["ASCII", "ASCII", "nfo asc", "", "ASCII"],
  [
    "NIM",
    "Nim",
    "nim nims",
    "#",
    "proc func var let const import type object ref echo template macro when if else for in return",
  ],
  [
    "NNCRONTAB",
    "nnCron",
    "tab spf",
    "\\",
    "Task Time Action WatchFile WatchDir StartIn RunAs User Priority Rule",
  ],
  ["NSIS", "NSIS", "nsi nsh", nsis],
  [
    "OSCRIPT",
    "OScript",
    "os es",
    "//",
    "function end if else return String Integer Dynamic Object List Assoc Boolean",
  ],
  [
    "PS",
    "PostScript",
    "ps eps",
    "%",
    "def bind newpath moveto lineto closepath stroke fill show showpage setfont gsave grestore",
  ],
  [
    "PUREBASIC",
    "PureBasic",
    "pb pbi",
    ";",
    "Procedure EndProcedure Define Global If Else EndIf Repeat Until PrintN Debug",
  ],
  [
    "RAKU",
    "Raku",
    "raku rakumod p6",
    "#",
    "my our sub class module role use has say given when multi method token grammar",
  ],
  [
    "REBOL",
    "Rebol",
    "reb rebol",
    ";",
    "Rebol func function does make if either foreach reduce print read write return",
  ],
  [
    "REGISTRY",
    "Registry",
    "reg",
    ";",
    "Windows Registry Editor Version HKEY_LOCAL_MACHINE HKEY_CURRENT_USER HKEY_CLASSES_ROOT dword hex",
  ],
  [
    "RC",
    "Resource script",
    "rc rc2",
    "//",
    "DIALOG DIALOGEX BEGIN END ICON MENU POPUP VERSIONINFO STRINGTABLE CAPTION STYLE CONTROL",
  ],
  ["SAS", "SAS", "sas", sas],
  ["SMALLTALK", "Smalltalk", "st", smalltalk],
  [
    "SPICE",
    "SPICE",
    "cir sp spice",
    "*",
    "subckt ends model param tran dc ac plot print include end pulse sin",
  ],
  [
    "STTXT",
    "Structured Text",
    "sttxt scl",
    "//",
    "PROGRAM END_PROGRAM VAR END_VAR FUNCTION_BLOCK END_FUNCTION_BLOCK IF THEN ELSE END_IF BOOL INT REAL",
  ],
  [
    "SREC",
    "Motorola S-record",
    "srec s19 s28 s37",
    "",
    "S0 S1 S2 S3 S5 S6 S7 S8 S9",
  ],
  ["TEHEX", "Tektronix HEX", "tek tehex", "", "HEX"],
  [
    "TXT2TAGS",
    "Txt2tags",
    "t2t",
    "%",
    "include toc title encoding options target",
  ],
  ["VERILOG", "Verilog", "v sv vh", verilog],
  ["VHDL", "VHDL", "vhd vhdl", vhdl],
  [
    "VISUALPROLOG",
    "Visual Prolog",
    "pro clpr i",
    "%",
    "class implement interface predicates clauses domains facts end if then else goal open inherits",
  ],
];
export function modeFor([id, name, ext, mode, keywords]) {
  if (typeof mode === "function") return mode;
  const words = new Set((keywords || "").toLowerCase().split(" "));
  const parser =
    typeof mode === "object"
      ? mode
      : {
          token(s) {
            if (s.eatSpace()) return null;
            if (mode && s.match(mode)) {
              s.skipToEnd();
              return "comment";
            }
            if (id === "ESCSEQ" && s.match(/^\x1b\[[0-9;?]*[A-Za-z]/))
              return "keyword";
            if (["IHEX", "TEHEX", "SREC"].includes(id)) {
              if (s.sol() && s.match(/^(?::|%|S\d)/)) return "keyword";
              if (s.match(/^[0-9a-fA-F]{2}/)) return "number";
            }
            if (id === "TXT2TAGS" && s.sol() && s.match(/^[+=-].*/))
              return "heading";
            if (id === "ASCII" && s.match(/^[^\x20-\x7e]+/)) return "invalid";
            if (s.match(/^(?:"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*')/))
              return "string";
            if (s.match(/^(?:0x[\da-fA-F]+|\d+(?:\.\d+)?)/)) return "number";
            if (s.match(/^(?:<%[=!@]?|%>|:=|[=+*/<>-])/)) return "operator";
            const word = s.match(/^[\w$]+/);
            if (word)
              return words.has(word[0].toLowerCase())
                ? "keyword"
                : s.match(/^\s*\(/, false)
                  ? "variableName.function"
                  : null;
            s.next();
            return null;
          },
        };
  const lang = StreamLanguage.define(parser);
  return () => lang;
}
