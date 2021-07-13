// The module 'vscode' contains the VS Code extensibility API
// Import the module and reference it with the alias vscode in your code below
const { exists } = require('fs');
const { stringify } = require('querystring');
const vscode = require('vscode');

// +--------------------------------------------------------------------------------------+
// |                                   Helper Functions                                   |
// +--------------------------------------------------------------------------------------+
//TODO: Do we need to explicitely handle stuff like 0x## or 0b##?
function my_parseNumber(numStr, numType)
{
	if (numType == "bin")
	{
		return parseInt(numStr, 2);
	}
	else if (numType == "dec")
	{
		return parseInt(numStr, 10);
	}
	else if (numType == "hex")
	{
		return parseInt(numStr, 16);
	}
	else if (numType == "ascii")
	{
		return numStr.codePointAt(0);
	}
	else { return null; }
}
function my_encodeNumber(num, numType)
{
	if (numType == "bin")
	{
		var result = num.toString(2);
		// Pad to whole byte's worth
		let numZerosToAdd = (8 - (result.length % 8));
		if (numZerosToAdd < 8) { result = "0".repeat(numZerosToAdd) + result; }
		return result;
	}
	else if (numType == "dec")
	{
		return num.toString(10);
	}
	else if (numType == "hex")
	{
		var result = num.toString(16).toUpperCase();
		// Pad to whole byte's worth
		let numZerosToAdd = (2 - (result.length % 2));
		if (numZerosToAdd < 2) { result = "0".repeat(numZerosToAdd) + result; }
		return result;
	}
	else if (numType == "ascii")
	{
		return String.fromCharCode(num);
	}
	else { return null; }
}

function getSelectedText()
{
	const documentText = vscode.window.activeTextEditor.document.getText();
	if (!documentText) { return ""; }
	const activeSelection = vscode.window.activeTextEditor.selection;
	if (activeSelection.isEmpty) { return ""; }
	const selStartoffset = vscode.window.activeTextEditor.document.offsetAt(activeSelection.start);
	const selEndOffset = vscode.window.activeTextEditor.document.offsetAt(activeSelection.end);
	let selectedText = documentText.slice(selStartoffset, selEndOffset).trim();
	return selectedText.replace(/\s\s+/g, " "); //TODO: Do we need this replace??
}

function getFormatGeneratedNum(format, numIndex)
{
	var startStr = format;
	var incrementStr = "1";
	if (format.includes(":"))
	{
		let formatParts = format.split(":");
		if (formatParts.length != 2) { return null; }
		startStr = formatParts[0];
		incrementStr = formatParts[1];
	}
	
	var generatingChars = false;
	var startNum = my_parseNumber(startStr, "dec");
	if (startNum === null || isNaN(startNum)) { startNum = my_parseNumber(startStr, "ascii"); generatingChars = true; }
	if (startNum === null || isNaN(startNum)) { return null; }
	
	var incrementNum = my_parseNumber(incrementStr, "dec");
	if (incrementNum === null || isNaN(startNum)) { incrementNum = my_parseNumber(startStr, "ascii"); }
	if (incrementNum === null || isNaN(startNum)) { return null; }
	
	let resultNum = startNum + incrementNum * numIndex;
	if (generatingChars)
	{
		return my_encodeNumber(resultNum, "ascii");
	}
	else
	{
		return my_encodeNumber(resultNum, "dec");
	}
}

function getColumnNumberForIndex(tabSize, lineStr, charIndex)
{
	var currColumn = 0;
	for (var cIndex = 0; cIndex < lineStr.length && cIndex < charIndex; cIndex++)
	{
		if (lineStr[cIndex] == '\t')
		{
			let actualTabSize = tabSize - (cIndex % tabSize);
			currColumn += actualTabSize;
		}
		else { currColumn++; }
	}
	return currColumn;
}

// +--------------------------------------------------------------------------------------+
// |                                       Commands                                       |
// +--------------------------------------------------------------------------------------+
// this method is called when your extension is activated
// your extension is activated the very first time the command is executed
/**
 * @param {vscode.ExtensionContext} context
 */
function activate(context) {

	// Use the console to output diagnostic information (console.log) and errors (console.error)
	// This line of code will only be executed once when your extension is activated
	console.log('Congratulations, your extension "taylorExt" is now active!');
	
	// +--------------------------------------------------------------+
	// |                        taylorExt.test                        |
	// +--------------------------------------------------------------+
	context.subscriptions.push(vscode.commands.registerCommand('taylorExt.test', function ()
	{
		console.log("Wooo hooo taylor");
		console.error("Oh no taylor!");
		vscode.window.showInformationMessage('Hello World from taylorExt!!! :D Woo hoo');
		vscode.debug.activeDebugConsole.append("This is a debug console message :O");
	}));
	
	// +--------------------------------------------------------------+
	// |                   taylorExt.scrollToCursor                   |
	// +--------------------------------------------------------------+
	context.subscriptions.push(vscode.commands.registerCommand('taylorExt.scrollToCursor', function ()
	{
		vscode.window.activeTextEditor.revealRange(vscode.window.activeTextEditor.selection, vscode.TextEditorRevealType.InCenter);
	}));
	
	// +--------------------------------------------------------------+
	// |                   taylorExt.convertNumber                    |
	// +--------------------------------------------------------------+
	context.subscriptions.push(vscode.commands.registerTextEditorCommand('taylorExt.convertNumber', function (textEditor, edit, args)
	{
		var arg_from =     (args && args["from"]     !== undefined) ? String(args["from"]).toLowerCase() : "dec";
		var arg_to =       (args && args["to"]       !== undefined) ? String(args["to"]).toLowerCase() : "hex";
		var arg_splitter = (args && args["splitter"] !== undefined) ? String(args["splitter"]) : "";
		var arg_prefix =   (args && args["prefix"]   !== undefined) ? String(args["prefix"]) : "";
		var arg_joiner =   (args && args["joiner"]   !== undefined) ? String(args["joiner"]) : " ";
		// vscode.window.showInformationMessage("Converting " + arg_from + " to " + arg_to + (arg_prefix.length != 0 ? " ( prefix \"" + arg_prefix + "\")" : ""));
		textEditor.selections.forEach(sel =>
		{
			// vscode.window.showInformationMessage("sel: " + JSON.stringify(sel));
			let selectedText = textEditor.document.getText(sel);
			var numbers = [];
			if (arg_from == "ascii")
			{
				for (var cIndex = 0; cIndex < selectedText.length; cIndex++)
				{
					let charValue = my_parseNumber(selectedText.charAt(cIndex), arg_from);
					if (charValue === null) { vscode.window.showErrorMessage("Invalid \"from\" number type \"" + arg_from + "\""); return; }
					if (isNaN(charValue)) { vscode.window.showErrorMessage("Selection \"" + selectedText.charAt(cIndex) + "\" is not a \"" + arg_from + "\" number"); return; }
					numbers.push(charValue);
				}
			}
			else if (arg_splitter.length == 0)
			{
				let numValue = my_parseNumber(selectedText, arg_from);
				if (numValue === null) { vscode.window.showErrorMessage("Invalid \"from\" number type \"" + arg_from + "\""); return; }
				if (isNaN(numValue)) { vscode.window.showErrorMessage("Selection \"" + selectedText + "\" is not a \"" + arg_from + "\" number"); return; }
				numbers.push(numValue);
			}
			else
			{
				let selectedParts = selectedText.split(arg_splitter);
				selectedParts.forEach(selectedPart =>
				{
					let numValue = my_parseNumber(selectedPart, arg_from);
					if (numValue === null) { vscode.window.showErrorMessage("Invalid \"from\" number type \"" + arg_from + "\""); return; }
					if (isNaN(numValue)) { vscode.window.showErrorMessage("Selection \"" + selectedPart + "\" is not a \"" + arg_from + "\" number"); return; }
					numbers.push(numValue);
				});
			}
			
			if (numbers.length == 0) { vscode.window.showErrorMessage("No numbers found to convert"); return; }
			// if (numbers.length > 1) { vscode.window.showInformationMessage("Joiner: \"" + arg_joiner + "\""); }
			
			//check for valid "to" argument
			let toCheckResult = my_encodeNumber(0, arg_to);
			if (toCheckResult === null) { vscode.window.showErrorMessage("Invalid \"to\" number type \"" + arg_to + "\""); return; }
			
			var resultStr = "";
			numbers.forEach(num =>
			{
				if (resultStr.length > 0) { resultStr += arg_joiner; }
				// vscode.window.showInformationMessage("Encoding " + num + " in \"" + arg_to + "\"");
				resultStr += arg_prefix + my_encodeNumber(num, arg_to);
			});
			// vscode.window.showInformationMessage("Final result: \"" + resultStr + "\"");
			
			edit.replace(sel, resultStr);
		});
	}));
	
	// +--------------------------------------------------------------+
	// |                    taylorExt.googleSearch                    |
	// +--------------------------------------------------------------+
	context.subscriptions.push(vscode.commands.registerTextEditorCommand('taylorExt.googleSearch', function (textEditor, edit, args)
	{
		var arg_kill = (args && args["kill"]) ? Boolean(args["kill"]) : false;
		let selectedText = getSelectedText(); //TODO: Make the aggregate all selections together with spaces inserted in-between
		if (!selectedText) { vscode.window.showErrorMessage("Nothing is selected for google search"); return; }
		const uriText = encodeURI(selectedText);
		// const googleSearchCfg = vscode.workspace.getConfiguration(CFG_SECTION);
		// const queryTemplate = googleSearchCfg.get(CFG_QUERY);
		// const query = queryTemplate.replace("%SELECTION%", uriText);
		var searchString = selectedText.replace(" ", "+");
		//TODO: More URL escaping!
		let query = "https://www.google.com/search?q=" + searchString;
		vscode.commands.executeCommand("vscode.open", vscode.Uri.parse(query));
		if (arg_kill)
		{
			vscode.window.activeTextEditor.selections.forEach(sel => edit.delete(sel));
		}
	}));
	
	// +--------------------------------------------------------------+
	// |                    taylorExt.generateNums                    |
	// +--------------------------------------------------------------+
	context.subscriptions.push(vscode.commands.registerTextEditorCommand('taylorExt.generateNums', function (textEditor, edit, args)
	{
		//TODO: Maybe we want to always make numbers generate from first (topmost) selection down towards the bottom of the file.
		//      Right now looping over selections seems to respect the order in which the selections were made
		var arg_format = (args && args["format"]) ? String(args["format"]).toLowerCase() : "";
		if (arg_format.length > 0)
		{
			var testFormat = getFormatGeneratedNum(arg_format, 0);
			if (testFormat === null) { vscode.window.showErrorMessage("Invalid generation format \"" + arg_format + "\""); return; }
			
			for (var sIndex = 0; sIndex < vscode.window.activeTextEditor.selections.length; sIndex++)
			{
				let sel = vscode.window.activeTextEditor.selections[sIndex];
				edit.replace(sel, getFormatGeneratedNum(arg_format, sIndex));
			}
		}
		else
		{
			vscode.window.showInputBox({ignoreFocusOut: true, placeHolder: "format (like 0:2 or A:1) [start]:[increment]", prompt: "Format:"})
				.then(function(formatStr)
			{
				vscode.window.showInformationMessage("Generating numbers based off format \"" + formatStr + "\"");
				
				var testFormat = getFormatGeneratedNum(formatStr, 0);
				if (testFormat === null) { vscode.window.showErrorMessage("Invalid generation format \"" + formatStr + "\""); return; }
				
				vscode.window.activeTextEditor.edit(function(editBuilder)
				{
					for (var sIndex = 0; sIndex < vscode.window.activeTextEditor.selections.length; sIndex++)
					{
						let sel = vscode.window.activeTextEditor.selections[sIndex];
						editBuilder.replace(sel, getFormatGeneratedNum(formatStr, sIndex));
					}
				});
			});
		}
	}));
	
	// +--------------------------------------------------------------+
	// |                    taylorExt.alignCursors                    |
	// +--------------------------------------------------------------+
	context.subscriptions.push(vscode.commands.registerTextEditorCommand('taylorExt.alignCursors', function (textEditor, edit, args)
	{
		let tabSize = vscode.workspace.getConfiguration().get("editor.tabSize");
		var maxColumn = 0;
		vscode.window.activeTextEditor.selections.forEach(sel =>
		{
			let selLineStr = vscode.window.activeTextEditor.document.lineAt(sel.active.line).text;
			let columnNum = getColumnNumberForIndex(tabSize, selLineStr, sel.active.character);
			if (maxColumn < columnNum) { maxColumn = columnNum; }
		});
		// vscode.window.showInformationMessage("Aligning " + vscode.window.activeTextEditor.selections.length + " selections to column " + maxColumn);
		vscode.window.activeTextEditor.selections.forEach(sel =>
		{
			let selLineStr = vscode.window.activeTextEditor.document.lineAt(sel.active.line).text;
			let columnNum = getColumnNumberForIndex(tabSize, selLineStr, sel.active.character);
			if (columnNum < maxColumn)
			{
				let numSpacesToAdd = maxColumn - columnNum;
				// vscode.window.showInformationMessage("Adding " + numSpacesToAdd + " spaces to line " + sel.active.line);
				edit.insert(sel.active, " ".repeat(numSpacesToAdd));
			}
		});
	}));
	
	// +--------------------------------------------------------------+
	// |                   taylorExt.gotoEmptyLine                    |
	// +--------------------------------------------------------------+
	context.subscriptions.push(vscode.commands.registerTextEditorCommand('taylorExt.gotoEmptyLine', function (textEditor, edit, args)
	{
		var arg_forward = (args && args["forward"] !== undefined) ? Boolean(args["forward"]) : true;
		var arg_select = (args && args["select"] !== undefined) ? Boolean(args["select"]) : false;
		
		var newSelections = [];
		var revealRangeMin = null;
		var revealRangeMax = null;
		for (var sIndex = 0; sIndex < textEditor.selections.length; sIndex++)
		{
			let sel = textEditor.selections[sIndex];
			var currLineNum = sel.active.line;
			var currLineStr = textEditor.document.lineAt(currLineNum);
			do
			{
				currLineNum += (arg_forward ? 1 : -1);
				if (currLineNum >= textEditor.document.lineCount) { vscode.window.showInformationMessage("Hit end of file"); currLineStr = null; break; }
				if (currLineNum < 0) { vscode.window.showInformationMessage("Hit beginning of file"); currLineStr = null; break; }
				currLineStr = textEditor.document.lineAt(currLineNum);
			} while (!currLineStr.isEmptyOrWhitespace);
			
			if (currLineStr === null) //we reached the beginning/end of the file
			{
				if (currLineNum < 0) { currLineNum = 0; }
				else { currLineNum = textEditor.document.lineCount-1; }
				currLineStr = textEditor.document.lineAt(currLineNum);
			}
			if (arg_select) { newSelections.push(new vscode.Selection(sel.anchor, currLineStr.range.end)); }
			else { newSelections.push(new vscode.Selection(currLineStr.range.end, currLineStr.range.end)); }
			if (revealRangeMin == null || currLineStr.range.end.isBefore(revealRangeMin)) { revealRangeMin = currLineStr.range.end; }
			if (revealRangeMax == null || currLineStr.range.end.isAfter(revealRangeMax))  { revealRangeMax = currLineStr.range.end; }
		}
		// vscode.window.showInformationMessage("Selections: " + JSON.stringify(newSelections));
		textEditor.selections = newSelections;
		if (revealRangeMin !== null) { textEditor.revealRange(new vscode.Range(revealRangeMin, revealRangeMax)); }
	}));
}

// this method is called when your extension is deactivated
function deactivate() {}

module.exports = {
	activate,
	deactivate
}
