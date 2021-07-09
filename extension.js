// The module 'vscode' contains the VS Code extensibility API
// Import the module and reference it with the alias vscode in your code below
const { exists } = require('fs');
const { stringify } = require('querystring');
const vscode = require('vscode');

// this method is called when your extension is activated
// your extension is activated the very first time the command is executed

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
		return num.toString(2);
	}
	else if (numType == "dec")
	{
		return num.toString(10);
	}
	else if (numType == "hex")
	{
		return num.toString(16).toUpperCase();
	}
	else if (numType == "ascii")
	{
		return String.fromCharCode(num);
	}
	else { return null; }
}

/**
 * @param {vscode.ExtensionContext} context
 */
function activate(context) {

	// Use the console to output diagnostic information (console.log) and errors (console.error)
	// This line of code will only be executed once when your extension is activated
	console.log('Congratulations, your extension "taylorExt" is now active!');
	
	context.subscriptions.push(vscode.commands.registerCommand('taylorExt.helloWorld', function ()
	{
		console.log("Wooo hooo taylor");
		vscode.window.showInformationMessage('Hello World from taylorExt!!! :D Woo hoo');
	}));
	
	context.subscriptions.push(vscode.commands.registerCommand('taylorExt.scrollToCursor', function ()
	{
		vscode.window.activeTextEditor.revealRange(vscode.window.activeTextEditor.selection, vscode.TextEditorRevealType.InCenter);
	}));
	
	context.subscriptions.push(vscode.commands.registerTextEditorCommand('taylorExt.convertNumber', function (textEditor, edit, args)
	{
		var arg_from = (args && args["from"]) ? String(args["from"]).toLowerCase() : "dec";
		var argh_inputSplit = (args && args["inputSplit"]) ? String(args["inputSplit"]).toLowerCase() : "";
		var arg_to = (args && args["to"]) ? String(args["to"]).toLowerCase() : "hex";
		var arg_prefix = (args && args["prefix"]) ? String(args["prefix"]).toLowerCase() : "";
		var arg_sep = (args && args["sep"]) ? String(args["sep"]).toLowerCase() : " ";
		// vscode.window.showInformationMessage("Converting " + arg_from + " to " + arg_to + (arg_prefix.length != 0 ? " ( prefix \"" + arg_prefix + "\")" : ""));
		textEditor.selections.forEach(sel => {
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
			else if (argh_inputSplit.length == 0)
			{
				//TODO: Implement me!
			}
			else
			{
				let numValue = my_parseNumber(selectedText, arg_from);
				if (numValue === null) { vscode.window.showErrorMessage("Invalid \"from\" number type \"" + arg_from + "\""); return; }
				if (isNaN(numValue)) { vscode.window.showErrorMessage("Selection \"" + selectedText + "\" is not a \"" + arg_from + "\" number"); return; }
				numbers.push(numValue);
			}
			
			//check for valid "to" argument
			let toCheckResult = my_encodeNumber(0, arg_to);
			if (toCheckResult === null) { vscode.window.showErrorMessage("Invalid \"to\" number type \"" + arg_to + "\""); return; }
			
			var resultStr = "";
			numbers.forEach(num => {
				if (resultStr.length > 0) { resultStr += arg_sep; }
				// vscode.window.showInformationMessage("Encoding " + num + " in \"" + arg_to + "\"");
				resultStr += arg_prefix + my_encodeNumber(num, arg_to);
			});
			vscode.window.showInformationMessage("Final result: \"" + resultStr + "\"");
			
			edit.replace(sel, resultStr);
		});
	}));
}

// this method is called when your extension is deactivated
function deactivate() {}

module.exports = {
	activate,
	deactivate
}
