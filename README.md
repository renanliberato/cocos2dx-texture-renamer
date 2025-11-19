# Cocos2d-x Texture Renamer

A powerful tool for renaming texture names in reverse-engineered cocos2d-x games while maintaining full game functionality.

## 🚀 Usage

```bash
# Rename a single texture
node rename-texture.js /path/to/game/assets texture-name

# Process all textures in the asset folder
node rename-texture.js /path/to/game/assets -all
```

## 🔧 How It Works

1. **Texture Renaming** - Generates new UUID names for texture files
2. **File Organization** - Moves files to appropriate subdirectories based on new name prefix
3. **Reference Updates** - Scans and updates all JSON/manifest files with old→new name mappings
4. **Encoding Handling** - Processes both regular and base64-encoded UUID references
5. **Recursive Processing** - Handles dependent files that get modified during the process

## ⚠️ Disclaimer

This tool is intended for:
- Educational purposes and reverse engineering research
- Security research and analysis

Please respect intellectual property rights and applicable laws in your jurisdiction.

## 🔍 Technical Details

- **UUID Generation**: Uses cryptographically secure random UUIDs
- **Base64 Encoding**: Handles cocos2d-x's base64 UUID encoding scheme
- **File System**: Recursive directory traversal with proper error handling
- **Reference Mapping**: Maintains bidirectional mappings between old and new names
