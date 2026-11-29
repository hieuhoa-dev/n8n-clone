- VS Code 
```json
  {
    "servers": {
      "nodebase": {
          "url": "http://localhost:3000/api/mcp",
          "type": "http"
      }
    }
}
```

- Cursor
```json
  {
    "mcpServers": {
      "nodebase": {
          "url": "http://localhost:3000/api/mcp",
          "type": "http"
      }
    }
}
```

- Claude Desktop

```json
  {
    "mcpServers": {
      "nodebase": {
          "command": "npx",
           "args": ["-y", "mcp-remote", "http://localhost:3000/api/mcp"]
      }
    }
}
```s