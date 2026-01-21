#!/usr/bin/env node
const shell = require("shelljs");

type ExtensionInfo = {
    application: string,
    extensions: Set<string>
}

function extractExtensionList(command: string): ExtensionInfo {
    let result = shell.exec(`${command} --list-extensions`, {
        silent: true
    }).slice();
    let resultArray: string[] = result.toString().split("\n");
    resultArray = resultArray.slice(0, resultArray.length - 1);
    return {
        application: command,
        extensions: new Set(resultArray)
    };
}

import * as readline from "node:readline";


async function confirmInstallation(extension: string, originalApplication: string, application: string, callback: (extension: string, application: string) => void) {
    return new Promise((resolve) => {
        const rl = readline.createInterface({input: process.stdin, output: process.stdout});
        rl.question(`[From ${originalApplication}] Install ${extension} in ${application}? (y, n) `, async (answer: string) => {
            if (answer === 'Y' || answer === 'y' || answer === 'yes') {
                callback(extension, application);
                rl.close();
                resolve("success");
            } else if (answer === 'N' || answer === 'n' || answer === 'no') {
                rl.close();
                resolve("denied");
            } else {
                console.log("Invalid input.");
                rl.close();
                const response = await confirmInstallation(extension, originalApplication, application, callback);
                resolve(response);
            }
        })
    })
    
}

function execInstallation(extension: string, application: string) {
    shell.exec(`${application} --install-extension ${extension}`);
    // console.log(`${application} --install-extension ${extension}`); // used for mocking
}

async function installExtensions(apps: ExtensionInfo[], needsConfirmation: boolean = true) {
    for (let a of apps) {
        for (let b of apps) {
            for (let extension of a.extensions.difference(b.extensions)) {
                if (needsConfirmation) {
                    await confirmInstallation(extension, a.application, b.application, execInstallation);
                } else {
                    execInstallation(extension, b.application);
                }
            }
        }
    }
}

import { program } from "commander";

program
    .option('-y, --yes', 'answer yes to all prompts')
    .argument('<string>')
    .argument('<string>');

program.parse(process.argv);

const extension_list: ExtensionInfo[] = program.args.map((argument: string) => extractExtensionList(argument));
const options = program.opts();
installExtensions(extension_list, !options.yes);
