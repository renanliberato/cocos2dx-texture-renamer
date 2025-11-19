const separator = '@';
const HexChars = '0123456789abcdef'.split('');
const _t = ['', '', '', ''];
const UuidTemplate = _t.concat(_t, '-', _t, '-', _t, '-', _t, '-', _t, _t, _t);
const Indices = UuidTemplate.map((x, i) => (x === '-' ? NaN : i)).filter(Number.isFinite);

const BASE64_KEYS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/=';
const values = new Array(123); // max char code in base64Keys
for (let i = 0; i < 123; ++i) { values[i] = 64; } // fill with placeholder('=') index
for (let i = 0; i < 64; ++i) { values[BASE64_KEYS.charCodeAt(i)] = i; }
const BASE64_VALUES = values;

function decodeUuid(base64) {
    const strs = base64.split(separator);
    const uuid = strs[0];
    if (uuid.length !== 22) {
        return base64;
    }
    UuidTemplate[0] = base64[0];
    UuidTemplate[1] = base64[1];
    for (let i = 2, j = 2; i < 22; i += 2) {
        const lhs = BASE64_VALUES[base64.charCodeAt(i)];
        const rhs = BASE64_VALUES[base64.charCodeAt(i + 1)];
        UuidTemplate[Indices[j++]] = HexChars[lhs >> 2];
        UuidTemplate[Indices[j++]] = HexChars[((lhs & 3) << 2) | rhs >> 4];
        UuidTemplate[Indices[j++]] = HexChars[rhs & 0xF];
    }
    return base64.replace(uuid, UuidTemplate.join(''));
}

function encodeUuid(uuid) {
    // Remove hyphens and convert to lowercase
    const cleanUuid = uuid.replace(/-/g, '').toLowerCase();

    // First two characters remain the same
    let result = cleanUuid.substring(0, 2);

    // Process remaining characters in groups of 3
    for (let i = 2; i < cleanUuid.length; i += 3) {
        const hex1 = parseInt(cleanUuid[i], 16);
        const hex2 = parseInt(cleanUuid[i + 1], 16);
        const hex3 = parseInt(cleanUuid[i + 2], 16);

        // Combine three hex digits into two base64 characters
        const b64char1 = (hex1 << 2) | (hex2 >> 2);
        const b64char2 = ((hex2 & 3) << 4) | hex3;

        result += BASE64_KEYS[b64char1] + BASE64_KEYS[b64char2];
    }

    return result;
}

const fs = require('fs');
const path = require('path');

function doLog(msg) {
    console.log(msg)
    fs.writeFileSync('log.txt', msg + '\n', { flag: 'a' });
}

// Function to recursively find and rename files
function findAndRenameFiles(dir, oldName, newName) {
    const files = fs.readdirSync(dir);

    for (const file of files) {
        const fullPath = path.join(dir, file);
        const stat = fs.statSync(fullPath);

        if (stat.isDirectory()) {
            findAndRenameFiles(fullPath, oldName, newName);
        } else if (file === `${oldName}.png` || file === `${oldName}.json`) {
            const extension = path.extname(file);
            const newPath = path.join(dir, `${newName}${extension}`);

            // If first two chars changed, move to appropriate subfolder
            if (oldName.substring(0, 2) !== newName.substring(0, 2)) {
                const newDir = path.join(path.dirname(dir), newName.substring(0, 2));
                if (!fs.existsSync(newDir)) {
                    fs.mkdirSync(newDir, { recursive: true });
                }
                const finalPath = path.join(newDir, `${newName}${extension}`);
                fs.renameSync(fullPath, finalPath);
                doLog(`Moved and renamed: ${fullPath} -> ${finalPath}`);
            } else {
                fs.renameSync(fullPath, newPath);
                doLog(`Renamed: ${fullPath} -> ${newPath}`);
            }
        }
    }
}

// Function to recursively search and replace in JSON files
function searchAndReplaceInJson(dir, findStr, replaceStr) {
    const files = fs.readdirSync(dir);
    const modifiedFiles = [];

    for (const file of files) {
        const fullPath = path.join(dir, file);
        const stat = fs.statSync(fullPath);

        if (stat.isDirectory()) {
            const subDirModifiedFiles = searchAndReplaceInJson(fullPath, findStr, replaceStr);
            modifiedFiles.push(...subDirModifiedFiles);
        } else if (file.endsWith('.json') || file.endsWith('.manifest')) {
            try {
                let content = fs.readFileSync(fullPath, 'utf8');
                if (content.includes(findStr)) {
                    content = content.replace(new RegExp(findStr.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'g'), replaceStr);
                    fs.writeFileSync(fullPath, content);
                    doLog(`Updated references in: ${fullPath} with ${findStr} -> ${replaceStr}`);
                    modifiedFiles.push(fullPath);
                }
            } catch (error) {
                doLog(`[ERROR] Error processing ${fullPath}:`, error);
            }
        }
    }

    return modifiedFiles;
}

function generateUUID() {
    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function (c) {
        const r = Math.random() * 16 | 0;
        const v = c === 'x' ? r : (r & 0x3 | 0x8);
        return v.toString(16);
    });
}

// Function to find all PNG files recursively
function findAllPngFiles(dir) {
    const results = [];
    const ignored = [];
    const files = fs.readdirSync(dir);

    for (const file of files) {
        const fullPath = path.join(dir, file);
        const stat = fs.statSync(fullPath);

        if (stat.isDirectory()) {
            const [subResults, subIgnored] = findAllPngFiles(fullPath);
            results.push(...subResults);
            ignored.push(...subIgnored);
        } else if (file.endsWith('.png')) {
            const baseName = path.basename(file, '.png');
            results.push(baseName);
            doLog(`[PROCESS]: ${file}`);
        }
    }

    return [results, ignored];
}

// Execute the rename operation
try {
    const rootFolder = process.argv[2];
    const option = process.argv[3];

    function processRename(oldName) {
        const wasUuid = oldName.match(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i);
        const newName = wasUuid 
            ? generateUUID() 
            : generateUUID().replace(/-/g, '').substring(0, oldName.length);

        findAndRenameFiles(rootFolder, oldName, newName);
        doLog(`running searchAndReplaceInJson with ${oldName.substring(0, 2)}/${oldName} -> ${newName.substring(0, 2)}/${newName}`);
        searchAndReplaceInJson(rootFolder, `${oldName.substring(0, 2)}/${oldName}`, `${newName.substring(0, 2)}/${newName}`);

        const encodedOldName = wasUuid ? encodeUuid(oldName) : oldName;
        const encodedNewName = wasUuid ? encodeUuid(newName) : newName;
        const modifiedFilesWithEncodedUuids = searchAndReplaceInJson(rootFolder, encodedOldName, encodedNewName);

        doLog('Files that contained the target string:', modifiedFilesWithEncodedUuids);

        // Recursively process each modified file
        modifiedFilesWithEncodedUuids.forEach(file => {
            const oldNameInner = file.split('/').pop().replace('.json', '');
            if (!oldNameInner.match(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i)) {
                doLog('Skipping non-UUID file:', oldNameInner);
                return;
            }
            processRename(oldNameInner);
        });
    }

    if (option === '-all') {
        doLog('Scanning for all PNG files...');
        const [allPngFiles, ignoredPngs] = findAllPngFiles(rootFolder);
        fs.writeFileSync('ignored_pngs.json', JSON.stringify(ignoredPngs, null, 2));
        doLog(`Found ${allPngFiles.length} PNG files to process`);

        for (const oldName of allPngFiles) {
            doLog(`Processing: ${oldName}`);
            processRename(oldName);
        }
    } else {
        const oldName = option;
        if (!oldName) {
            doLog('[ERROR] Please provide either a texture name or the -all option');
            process.exit(1);
        }
        processRename(oldName);
    }

    doLog('Rename operation completed successfully');
} catch (error) {
    doLog('[ERROR] Error during rename operation:', error);
    process.exit(1);
}
